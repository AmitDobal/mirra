import * as Haptics from "expo-haptics";

/**
 * One haptics vocabulary (arch onboarding-v2-motion §5). Fire-and-forget: every call swallows
 * errors (web, simulators, devices without a Taptic Engine). The OS "System Haptics" switch
 * still governs; Mirra has no in-app haptics setting. Nothing on scroll or typing.
 */
const fire = (run: () => Promise<void>): void => {
  try {
    void run().catch(() => undefined);
  } catch {
    // Native module missing: stay silent.
  }
};

/** Option row, chip, or day toggle picked. */
export const select = (): void => fire(() => Haptics.selectionAsync());

/** Continue / next step. */
export const step = (): void => fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));

/** Week-reveal arrival, commit, purchase done. */
export const success = (): void =>
  fire(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));

export const haptics = { select, step, success } as const;
