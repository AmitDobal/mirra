import { localTodayIso } from "@/lib/datetime";
import { create } from "zustand";
import { handleAiGateError } from "@/features/you/ai-gate-ui";

import { planChatCopy } from "@/content/plan-chat";
import { useFuelStore } from "@/features/fuel/fuel-store";
import { invalidateGoal } from "@/features/goal/goal-store";
import { useMealPlanStore } from "@/features/fuel/meal-plan-store";
import { useTodayStore } from "@/features/today/today-store";
import {
  getAiUsage,
  getCurrentPlan,
  postCoachRevise,
  postCoachReviseApply,
  type CoachReviseBody,
  type CoachReviseChange,
  type CoachReviseResponse,
  type DayMealPlan,
  type GoalImpact,
  type ReviseItem,
  type UsageWindow,
} from "@/lib/api";
import { MirraApiError } from "@/lib/api/client";
import { errorMessage, logger } from "@/lib/logger";
import { usePlanStore } from "@/stores/plan-store";

import { friendlyError as mapError, isLimit, retryable, staleReply as mapStale } from "./plan-chat-errors";
import { previewReplyText } from "./proposal/proposal-model";

/** `stale`: the server refused the draft (409 plan_changed / 410 draft_gone). */
export type ProposalStatus = "pending" | "applied" | "dismissed" | "stale";

/** A dry-run revise result waiting for the user's explicit yes. Nothing is persisted until confirmed. */
export type PlanProposal = {
  readonly status: ProposalStatus;
  /** v2: "Apply" commits exactly this stored draft. Null on older APIs (legacy intent echo). */
  readonly draftId: string | null;
  /** Legacy confirm request (`dryRun:false` + echoed intent), used only when `draftId` is null. */
  readonly request: CoachReviseBody;
  /** v2 typed diff rows; the card falls back to `changes` when absent. */
  readonly items?: readonly ReviseItem[];
  readonly changes: readonly CoachReviseChange[];
  /** AMI-181: "Keeps you on track for around Feb 18" (null / absent = render nothing). */
  readonly goalImpact?: GoalImpact | null;
};

export type PlanChatMessage = {
  readonly id: string;
  readonly role: "user" | "coach";
  readonly text: string;
  readonly changes?: readonly CoachReviseChange[];
  readonly warnings?: readonly string[];
  readonly proposal?: PlanProposal;
  /** AMI-237: a workout draft the reply carries (`Save workout` on the card; nothing stored yet). */
  readonly action?: CoachReviseResponse["action"];
  /** s65: Volt cheers once on this entry (the "Done" reply after Apply). */
  readonly mood?: "cheer";
};

type PlanChatState = {
  readonly messages: readonly PlanChatMessage[];
  readonly loading: boolean;
  readonly error: string | null;
  /** Text of the last send that failed (network / timeout / 5xx); `retry` resends it. */
  readonly lastFailed: string | null;
  /** Message id of the proposal awaiting Apply / Change. Composer is locked while set. */
  readonly pendingId: string | null;
  /** True while the confirmed (dryRun: false) call is in flight. */
  readonly applying: boolean;
  /** AI (LLM) replies used today; chips/rules are free and never counted. */
  readonly reviseUsage: UsageWindow | null;
  readonly loadUsage: () => Promise<void>;
  readonly send: (text: string) => Promise<void>;
  /** Resend `lastFailed` without a second user bubble. */
  readonly retry: () => Promise<void>;
  /** "Apply" — commit the previewed draft (v2) or replay the intent (legacy), then refresh plans. */
  readonly confirm: (id: string) => Promise<void>;
  /** "Change" — drop the proposal and unlock the composer for a refinement. */
  readonly dismiss: (id: string) => void;
  readonly reset: () => void;
};

const WELCOME: PlanChatMessage = {
  id: "welcome",
  role: "coach",
  text: planChatCopy.welcome,
};

const todayIso = localTodayIso;

let seq = 0;
const nextId = (prefix: string) => `${prefix}-${Date.now()}-${(seq += 1)}`;
const friendlyError = (err: unknown) => mapError(err, planChatCopy);
const staleReply = (err: unknown) => mapStale(err, planChatCopy);

const commit = (proposal: PlanProposal): Promise<CoachReviseResponse> =>
  proposal.draftId ? postCoachReviseApply(proposal.draftId) : postCoachRevise(proposal.request);

/** Pull the edited plans into the other tabs (server is the source of truth). */
const refreshPlans = async (mealPlan: DayMealPlan | null) => {
  try {
    const plan = await getCurrentPlan();
    if (plan) usePlanStore.getState().setPlan(plan);
  } catch (err) {
    logger.warn("plan-chat.refresh.plan_failed", { message: errorMessage(err) });
  }
  if (mealPlan) useMealPlanStore.setState({ plan: mealPlan });
  invalidateGoal();
  await Promise.all([
    useTodayStore.getState().hydrate(),
    useFuelStore.getState().hydrate(),
    mealPlan ? Promise.resolve() : useMealPlanStore.getState().hydrate(),
  ]).catch(() => undefined);
};

const patchMessage = (
  messages: readonly PlanChatMessage[],
  id: string,
  patch: (m: PlanChatMessage) => PlanChatMessage,
): readonly PlanChatMessage[] => messages.map((m) => (m.id === id ? patch(m) : m));

const setProposalStatus = (
  messages: readonly PlanChatMessage[],
  id: string,
  status: ProposalStatus,
  res?: CoachReviseResponse,
): readonly PlanChatMessage[] =>
  patchMessage(messages, id, (m) =>
    m.proposal
      ? {
          ...m,
          proposal: {
            ...m.proposal,
            status,
            changes: res?.changes ?? m.proposal.changes,
            items: res?.items && res.items.length > 0 ? res.items : m.proposal.items,
          },
        }
      : m,
  );

export const usePlanChatStore = create<PlanChatState>((set, get) => {
  /** Dry-run revise for `text`; the user bubble is already in the thread. */
  const request = async (text: string): Promise<void> => {
    set({ loading: true, error: null, lastFailed: null });
    const body: CoachReviseBody = { message: text, scope: "auto", date: todayIso(), dryRun: true };
    try {
      const res = await postCoachRevise(body);
      const id = nextId("c");
      const proposes = res.changes.length > 0 || (res.items?.length ?? 0) > 0;
      // Confirm replays the resolved intent so "Apply" applies exactly what was previewed.
      const confirmRequest: CoachReviseBody = {
        ...body,
        dryRun: false,
        ...(res.intent ? { intent: res.intent } : {}),
      };
      set((s) => ({
        messages: [
          ...s.messages,
          {
            id,
            role: "coach",
            text: previewReplyText(res.message, proposes, planChatCopy.preview),
            warnings: res.warnings,
            ...(res.action ? { action: res.action } : {}),
            ...(proposes
              ? {
                  proposal: {
                    status: "pending" as const,
                    draftId: res.draftId ?? null,
                    request: confirmRequest,
                    items: res.items,
                    changes: res.changes,
                    goalImpact: res.goalImpact ?? null,
                  },
                }
              : {}),
          },
        ],
        pendingId: proposes ? id : null,
        loading: false,
      }));
      logger.info("plan-chat.revise.preview", {
        changes: res.changes.length,
        items: res.items?.length ?? 0,
        draft: res.draftId != null,
        source: res.source,
      });
      if (res.source === "openai") await get().loadUsage();
    } catch (err) {
      logger.error("plan-chat.revise.failed", {
        message: errorMessage(err),
        status: err instanceof MirraApiError ? err.status : undefined,
      });
      if (handleAiGateError(err, "plan_chat.revise")) {
        set({ loading: false, lastFailed: null });
        return;
      }
      set({ loading: false, error: friendlyError(err), lastFailed: retryable(err) ? text : null });
      if (isLimit(err)) await get().loadUsage();
    }
  };

  return {
    messages: [WELCOME],
    loading: false,
    error: null,
    lastFailed: null,
    pendingId: null,
    applying: false,
    reviseUsage: null,

    loadUsage: async () => {
      try {
        set({ reviseUsage: (await getAiUsage()).features.revise });
      } catch (err) {
        logger.warn("plan-chat.usage_failed", { message: errorMessage(err) });
      }
    },

    reset: () =>
      set({ messages: [WELCOME], loading: false, error: null, lastFailed: null, pendingId: null, applying: false }),

    send: async (raw) => {
      const text = raw.trim();
      if (!text || get().loading || get().pendingId) return;
      set((s) => ({ messages: [...s.messages, { id: nextId("u"), role: "user", text }] }));
      await request(text);
    },

    retry: async () => {
      const text = get().lastFailed;
      if (!text || get().loading || get().pendingId) return;
      await request(text);
    },

    confirm: async (id) => {
      const proposal = get().messages.find((m) => m.id === id)?.proposal;
      if (!proposal || proposal.status !== "pending" || get().applying) return;
      set({ applying: true, error: null });
      try {
        const res = await commit(proposal);
        if (!res.applied) {
          // Plan drifted since the preview: nothing was written, so don't claim it was.
          set((s) => ({
            messages: [
              ...setProposalStatus(s.messages, id, "dismissed"),
              { id: nextId("c"), role: "coach", text: planChatCopy.reply.nothingToApply },
            ],
            pendingId: null,
            applying: false,
          }));
          return;
        }
        set((s) => ({
          messages: [
            ...setProposalStatus(s.messages, id, "applied", res),
            { id: nextId("c"), role: "coach", text: planChatCopy.reply.applied, warnings: res.warnings, mood: "cheer" },
          ],
          pendingId: null,
          applying: false,
        }));
        logger.info("plan-chat.revise.applied", { changes: res.changes.length, source: res.source });
        await refreshPlans(res.mealPlan ?? null);
        if (res.source === "openai") await get().loadUsage();
      } catch (err) {
        const status = err instanceof MirraApiError ? err.status : undefined;
        const stale = staleReply(err);
        if (stale) {
          logger.info("plan-chat.apply.stale", { status });
          // Draft is dead server-side: disable the card and unlock the composer for a resend.
          set((s) => ({
            messages: [...setProposalStatus(s.messages, id, "stale"), { id: nextId("c"), role: "coach", text: stale }],
            pendingId: null,
            applying: false,
          }));
          return;
        }
        logger.error("plan-chat.apply.failed", { message: errorMessage(err), status });
        // Keep the proposal pending so the user can retry or back out.
        set({ applying: false, error: friendlyError(err) });
      }
    },

    dismiss: (id) => {
      if (get().applying) return;
      set((s) => ({
        messages: [
          ...setProposalStatus(s.messages, id, "dismissed"),
          { id: nextId("c"), role: "coach", text: planChatCopy.reply.dismissed },
        ],
        pendingId: s.pendingId === id ? null : s.pendingId,
        error: null,
      }));
    },
  };
});
