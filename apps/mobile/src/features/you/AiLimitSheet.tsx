import { router } from "expo-router";
import { useRef } from "react";
import { create } from "zustand";

import { Button, Sheet, Tag, Txt } from "@/ui/kit";
import { sheetStack } from "@/ui/kit/sheet-stack";

/**
 * `credits`: AI 402 / exhausted pool. `pro`: AI is Pro-only (AMI-224 hard paywall, 403 `pro_required`).
 * `activating`: the app holds a Pro receipt but the server has not confirmed it yet (webhook late).
 */
type LimitKind = "credits" | "pro" | "activating";

type LimitState = {
  readonly visible: boolean;
  readonly kind: LimitKind;
  readonly resetsAt: string | null;
  readonly open: (resetsAt?: string | null, kind?: LimitKind) => void;
  readonly close: () => void;
};

/**
 * Global upsell sheet (credits / Pro). Mount once near root. AMI-231: opened from inside another
 * sheet (Chef, food prefs), it first closes that sheet and shows after its slide-out, because
 * iOS drops a modal presented over or during another modal's dismissal.
 */
export const useAiLimitStore = create<LimitState>((set, get) => ({
  visible: false,
  kind: "credits",
  resetsAt: null,
  open: (resetsAt = null, kind = "credits") => {
    const show = () => set({ visible: true, resetsAt, kind });
    if (get().visible) show();
    else sheetStack.presentAfterSheets(show);
  },
  // `kind` stays as it was so the copy does not change while the sheet slides out.
  close: () => set({ visible: false, resetsAt: null }),
}));

export const openAiLimitSheet = (resetsAt?: string | null) =>
  useAiLimitStore.getState().open(resetsAt);

/** Free user hit a Pro-only feature: same sheet, Pro copy, "See plans" → paywall. */
export const openProUpsell = () => useAiLimitStore.getState().open(null, "pro");

/** AMI-224: paid in the store, server not confirmed yet. Restore lives on the paywall. */
export const openProActivating = () => useAiLimitStore.getState().open(null, "activating");

const formatReset = (iso: string | null): string => {
  if (!iso) return "next month";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "next month";
  return d.toLocaleDateString(undefined, { month: "long", day: "numeric" });
};

const PRO = {
  eyebrow: "Mirra Pro",
  title: "AI coaching is part of Pro",
  // AMI-220: no trial promise; this Apple ID may not be eligible for one.
  body: "Go Pro for meal scans, Chef, plan chat and rebuilds around missed days. Your current plan stays as it is.",
  cta: "See plans",
} as const;

const ACTIVATING = {
  eyebrow: "Mirra Pro",
  title: "Turning on your Pro",
  body: "Your purchase went through. AI unlocks in a moment. Try again shortly, or restore your purchase.",
  cta: "Restore purchase",
} as const;

/**
 * Out of AI credits / Pro-only feature → paywall, on the r5 `Sheet`. Copy and routing are
 * AMI-224's; only the shell changed. The sheet never grants anything: the server decides.
 */
export const AiLimitSheet = () => {
  const visible = useAiLimitStore((s) => s.visible);
  const resetsAt = useAiLimitStore((s) => s.resetsAt);
  const kind = useAiLimitStore((s) => s.kind);
  const close = useAiLimitStore((s) => s.close);
  const gate = kind === "pro" ? PRO : kind === "activating" ? ACTIVATING : null;

  // Open the paywall only after the sheet is gone (kit `Sheet.onClosed`): a push while the
  // Modal is still closing breaks the next sheet for VoiceOver.
  const toPaywall = useRef(false);
  const handleUpgrade = () => {
    toPaywall.current = true;
    close();
  };
  const handleClosed = () => {
    if (!toPaywall.current) return;
    toPaywall.current = false;
    router.push("/(onboarding)/paywall");
  };

  return (
    <Sheet
      visible={visible}
      title={gate ? gate.title : "You're out of AI credits"}
      onClose={close}
      onClosed={handleClosed}
      footer={
        <>
          <Button label={gate?.cta ?? PRO.cta} onPress={handleUpgrade} />
          <Button label="Not now" variant="ghost" onPress={close} />
        </>
      }
    >
      <Tag tone="lilac" label={gate ? gate.eyebrow : "AI credits"} />
      <Txt role="body">
        {gate
          ? gate.body
          : `Credits refill on ${formatReset(resetsAt)}. Free tips and manual edits still work. Upgrade for a larger monthly pool.`}
      </Txt>
    </Sheet>
  );
};
