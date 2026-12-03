import type { AiTemplateBody, AiTemplateResponse, TemplateDraft, TemplateGenerator } from "@mirra/contracts";
import { useCallback, useRef, useState } from "react";

import { ASK } from "@/content/templates";
import { openAiLimitSheet, openProUpsell } from "@/features/you/AiLimitSheet";
import { handleAiGateError } from "@/features/you/ai-gate-ui";
import { isOutOfCredits } from "@/lib/api/credits";
import { createTemplate, generateTemplateDraft, newTemplateKey } from "@/lib/api/templates";
import { errorMessage, logger } from "@/lib/logger";
import { useCreditsStore } from "@/stores/credits-store";
import { isProNow } from "@/stores/pro-access";

import { askErrorLine, draftCreateBody } from "./ask-model";
import { templateErrorKind, templateErrorText } from "./template-errors";
import { draftUsable } from "./template-view";
import { useTemplatesStore } from "./templates-store";

export type AskPhase = "form" | "building" | "draft" | "error";

/** Credits one AI workout costs, from `GET /v1/credits` (never hard-coded in the UI); 2 until it loads. */
export const useTemplateCost = (): number =>
  useCreditsStore((s) => (s.credits ?? s.cachedCredits)?.costs?.template_gen) ?? 2;

/**
 * `POST /v1/templates/ai`: one request per tap, each with its own Idempotency-Key. A free
 * account never reaches the network (Pro sheet instead); a 403 from the server still goes
 * through the same gate. Nothing is stored: the result is a draft.
 */
export const useAskVolt = () => {
  const [phase, setPhase] = useState<AskPhase>("form");
  const [result, setResult] = useState<AiTemplateResponse | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const busy = useRef(false);

  const build = useCallback(async (body: AiTemplateBody) => {
    if (busy.current) return;
    if (!isProNow()) {
      openProUpsell();
      return;
    }
    busy.current = true;
    setPhase("building");
    setMessage(null);
    try {
      const res = await generateTemplateDraft(body, newTemplateKey("tpl-ai"));
      if (!draftUsable(res.draft)) throw new Error("empty draft");
      setResult(res);
      setPhase("draft");
      if (res.generator === "openai") useCreditsStore.getState().refreshInBackground();
    } catch (err) {
      logger.warn("templates.ai.failed", { message: errorMessage(err) });
      if (handleAiGateError(err, "templates.ai")) setPhase("form");
      else if (isOutOfCredits(err)) {
        openAiLimitSheet(useCreditsStore.getState().credits?.resetsAt);
        setPhase("form");
      } else {
        setMessage(askErrorLine(err));
        setPhase("error");
      }
    } finally {
      busy.current = false;
    }
  }, []);

  return { phase, result, message, build, back: () => setPhase("form") };
};

export type DraftSave = {
  readonly state: "idle" | "saving" | "saved";
  readonly error: string | null;
  readonly save: () => Promise<void>;
};

/**
 * `Save workout` on a draft card (Ask Volt screen and the chat action). One Idempotency-Key per
 * draft: a double tap or a retry after a timeout stores one workout.
 */
export const useDraftSave = (draft: TemplateDraft, generator: TemplateGenerator): DraftSave => {
  const [state, setState] = useState<DraftSave["state"]>("idle");
  const [error, setError] = useState<string | null>(null);
  const key = useRef(newTemplateKey());
  const busy = useRef(false);

  const save = useCallback(async () => {
    if (busy.current || state === "saved") return;
    const store = useTemplatesStore.getState();
    busy.current = true;
    setState("saving");
    setError(null);
    try {
      store.put(await createTemplate(draftCreateBody(draft, generator), key.current));
      setState("saved");
    } catch (err) {
      const kind = templateErrorKind(err);
      logger.warn("templates.draft.save_failed", { kind, message: errorMessage(err) });
      setError(kind === "unknown" ? ASK.saveFailed : templateErrorText(kind, store.limits.maxTemplates));
      setState("idle");
    } finally {
      busy.current = false;
    }
  }, [draft, generator, state]);

  return { state, error, save };
};
