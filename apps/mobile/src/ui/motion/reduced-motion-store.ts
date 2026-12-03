/**
 * AMI-231: one shared Reduce Motion source for the whole app. Every `Enter`, `Sheet` and Volt used
 * to add its own AccessibilityInfo + AppState listener pair; now the first subscriber starts one
 * pair and the last one stops it. No React Native imports: unit-tested in node.
 */
export type ReducedMotionSources = {
  /** Current OS setting (async). */
  readonly read: () => Promise<boolean>;
  /** Live changes. Returns the unsubscribe. */
  readonly onChange: (cb: (value: boolean) => void) => () => void;
  /** App came to the foreground (user may have flipped the setting). Returns the unsubscribe. */
  readonly onForeground: (cb: () => void) => () => void;
};

export const createReducedMotionStore = (sources: ReducedMotionSources) => {
  let value: boolean | null = null;
  const subs = new Set<() => void>();
  let stop: (() => void) | null = null;

  const set = (next: boolean) => {
    if (next === value) return;
    value = next;
    for (const cb of [...subs]) cb();
  };
  const read = () => {
    sources
      .read()
      .then((v) => {
        if (stop) set(v);
      })
      .catch(() => undefined);
  };
  const start = () => {
    const offChange = sources.onChange(set);
    const offForeground = sources.onForeground(read);
    stop = () => {
      offChange();
      offForeground();
    };
    read();
  };

  return {
    subscribe: (cb: () => void): (() => void) => {
      subs.add(cb);
      if (subs.size === 1 && !stop) start();
      return () => {
        subs.delete(cb);
        if (subs.size === 0 && stop) {
          stop();
          stop = null;
        }
      };
    },
    /** Last known OS value, or `fallback` before the first read lands. */
    get: (fallback: boolean): boolean => value ?? fallback,
  };
};
