/**
 * Per-user flags kept on the device (SecureStore) outside SQLite. They must go on sign-out,
 * account switch and account delete, or the next user inherits them (AMI-213).
 * Pure: the deleter is injected so this file runs under `tsx --test`.
 */

/** AMI-207 "seen" levels: the strength badge pop and the rank node pulse fire once per climb. */
export const SEEN_KEYS = ["mirra.strength_overall_seen", "mirra.rank_earned_seen"] as const;

/** Deletes every per-user device key; one failing key never blocks the others. */
export const clearDeviceKeys = async (
  del: (key: string) => Promise<void>,
  onError: (key: string, err: unknown) => void = () => undefined,
): Promise<void> => {
  await Promise.all(
    SEEN_KEYS.map(async (key) => {
      try {
        await del(key);
      } catch (err) {
        onError(key, err);
      }
    }),
  );
};
