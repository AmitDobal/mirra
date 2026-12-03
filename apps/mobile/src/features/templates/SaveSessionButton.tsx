import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { EDITOR, SAVE_SESSION } from "@/content/templates";
import { movesDone } from "@/features/workout/complete-model";
import { useWorkoutStore } from "@/features/workout/workout-store";
import { newTemplateKey, saveSessionAsTemplate } from "@/lib/api/templates";
import { errorMessage, logger } from "@/lib/logger";
import { grid, layout } from "@/theme/r5";
import { Button, Field, Sheet, Txt } from "@/ui/kit";

import { SavedTag } from "./DraftCard";
import { cleanName } from "./editor-model";
import { templateErrorKind, templateErrorText } from "./template-errors";
import { canSaveSession, sessionName } from "./template-view";
import { useTemplatesStore } from "./templates-store";

/**
 * `Save as my workout` on workout complete (r6 §6.2): a sheet with the name prefilled, then
 * `POST /v1/templates/from-session`. Shown only for a session the server holds with at least
 * one logged lift (an offline, local-only session has nothing to save from). Lifts that are
 * not in the library are left out and named. One Idempotency-Key: a double tap saves once.
 */
export const SaveSessionButton = () => {
  const title = useWorkoutStore((s) => s.workoutTitle);
  const source = useWorkoutStore((s) => s.sessionSource);
  const moves = useWorkoutStore((s) => movesDone(s.logged));
  const maxName = useTemplatesStore((s) => s.limits.maxNameLength);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(() => sessionName(title));
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const [skipped, setSkipped] = useState<readonly string[]>([]);
  const key = useRef(newTemplateKey("tpl-ses"));

  if (state === "saved") {
    return (
      <View style={styles.saved} accessibilityLiveRegion="polite">
        <SavedTag label={SAVE_SESSION.saved} />
        {skipped.length > 0 ? (
          <Txt role="bodySm" ink="muted" center>
            {SAVE_SESSION.skipped(skipped)}
          </Txt>
        ) : null}
      </View>
    );
  }
  if (!canSaveSession(source, moves)) return null;

  const save = async () => {
    if (state !== "idle") return;
    setState("saving");
    setError(null);
    try {
      // The server needs the session ended and every set in: wait for the complete call.
      await useWorkoutStore.getState().finish();
      const { sessionId, sessionSource } = useWorkoutStore.getState();
      if (!sessionId || sessionSource !== "api") throw new Error("session is not on the server");
      const res = await saveSessionAsTemplate(sessionId, name.trim() || undefined, key.current);
      useTemplatesStore.getState().put(res.template);
      setSkipped(res.skipped);
      setState("saved");
      setOpen(false);
    } catch (err) {
      const kind = templateErrorKind(err);
      logger.warn("templates.from_session.failed", { kind, message: errorMessage(err) });
      setError(
        kind === "limit"
          ? templateErrorText(kind, useTemplatesStore.getState().limits.maxTemplates)
          : kind === "invalid"
            ? SAVE_SESSION.nothing
            : SAVE_SESSION.failed,
      );
      setState("idle");
    }
  };

  return (
    <>
      <Button variant="ghost" label={SAVE_SESSION.button} onPress={() => setOpen(true)} />
      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title={SAVE_SESSION.title}
        footer={<Button label={SAVE_SESSION.save} loading={state === "saving"} onPress={() => void save()} />}
      >
        <Field
          label={EDITOR.nameLabel}
          value={name}
          onChangeText={(v) => setName(cleanName(v, maxName))}
          placeholder={EDITOR.namePlaceholder}
          maxLength={maxName}
          autoCapitalize="sentences"
        />
        {error ? (
          <View accessibilityLiveRegion="polite">
            <Txt role="bodySm" ink="danger">
              {error}
            </Txt>
          </View>
        ) : null}
      </Sheet>
    </>
  );
};

const styles = StyleSheet.create({
  saved: { alignItems: "center", gap: grid.x2, minHeight: layout.cta, justifyContent: "center" },
});
