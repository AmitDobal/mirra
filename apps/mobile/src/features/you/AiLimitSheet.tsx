import { router } from "expo-router";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { create } from "zustand";

import { sx } from "@/theme/sx";
import { CapsLabel } from "@/ui/CapsLabel";
import { LimeCta } from "@/ui/LimeCta";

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

/** Global upsell sheet (credits / Pro). Mount once near root. */
export const useAiLimitStore = create<LimitState>((set) => ({
  visible: false,
  kind: "credits",
  resetsAt: null,
  open: (resetsAt = null, kind = "credits") => set({ visible: true, resetsAt, kind }),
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

/** Bottom sheet: out of AI credits / Pro-only feature → paywall. Clear English only. */
export const AiLimitSheet = () => {
  const visible = useAiLimitStore((s) => s.visible);
  const resetsAt = useAiLimitStore((s) => s.resetsAt);
  const kind = useAiLimitStore((s) => s.kind);
  const close = useAiLimitStore((s) => s.close);
  const gate = kind === "pro" ? PRO : kind === "activating" ? ACTIVATING : null;

  const handleUpgrade = () => {
    close();
    router.push("/(onboarding)/paywall");
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      {/* Backdrop beside the sheet, not around it: an accessible parent hides the sheet from VoiceOver. */}
      <View style={sx("flex-1 justify-end")}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss credits notice"
          onPress={close}
          style={[StyleSheet.absoluteFill, sx("bg-black/40")]}
        />
        <View style={sx("rounded-t-lg bg-surface-container-low p-space-md pb-space-lg")}>
          <CapsLabel>{gate ? gate.eyebrow : "AI credits"}</CapsLabel>
          <Text style={sx("mt-space-sm font-headline-semi text-headline-sm text-on-surface")}>
            {gate ? gate.title : "You're out of AI credits"}
          </Text>
          <Text style={sx("mt-space-sm font-body text-body-md text-on-surface-variant")}>
            {gate
              ? gate.body
              : `Credits refill on ${formatReset(resetsAt)}. Free tips and manual edits still work. Upgrade for a larger monthly pool.`}
          </Text>
          <View style={sx("mt-space-md gap-space-sm")}>
            <LimeCta label={gate?.cta ?? PRO.cta} onPress={handleUpgrade} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Not now"
              onPress={close}
              style={sx("items-center py-space-sm")}
            >
              <Text style={sx("font-label text-label-md text-on-surface-variant")}>Not now</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
