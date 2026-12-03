import assert from "node:assert/strict";
import { test } from "node:test";

import { createReducedMotionStore } from "./reduced-motion-store.ts";

const fakeSources = (initial: boolean) => {
  let os = initial;
  const change = new Set<(v: boolean) => void>();
  const fg = new Set<() => void>();
  let reads = 0;
  return {
    sources: {
      read: async () => {
        reads += 1;
        return os;
      },
      onChange: (cb: (v: boolean) => void) => {
        change.add(cb);
        return () => void change.delete(cb);
      },
      onForeground: (cb: () => void) => {
        fg.add(cb);
        return () => void fg.delete(cb);
      },
    },
    flip: (v: boolean) => {
      os = v;
      for (const cb of change) cb(v);
    },
    setSilently: (v: boolean) => (os = v),
    foreground: () => {
      for (const cb of fg) cb();
    },
    listeners: () => change.size + fg.size,
    reads: () => reads,
  };
};

const flush = () => new Promise((r) => setTimeout(r, 0));

test("many subscribers share one listener pair; last unsubscribe removes it", async () => {
  const f = fakeSources(false);
  const store = createReducedMotionStore(f.sources);
  const offs = Array.from({ length: 30 }, () => store.subscribe(() => undefined));
  assert.equal(f.listeners(), 2, "one change + one foreground listener for 30 callers");
  assert.equal(f.reads(), 1, "one OS read");
  for (const off of offs.slice(1)) off();
  assert.equal(f.listeners(), 2);
  offs[0]!();
  assert.equal(f.listeners(), 0);
  await flush();
});

test("fallback until the first read, then the OS value; live change and foreground re-read notify", async () => {
  const f = fakeSources(true);
  const store = createReducedMotionStore(f.sources);
  let notified = 0;
  const off = store.subscribe(() => (notified += 1));
  assert.equal(store.get(false), false, "Reanimated's sync value before the async read lands");
  await flush();
  assert.equal(store.get(false), true);
  f.flip(false);
  assert.equal(store.get(true), false);
  f.setSilently(true);
  f.foreground();
  await flush();
  assert.equal(store.get(false), true, "foreground re-read picks up a change made in Settings");
  assert.equal(notified, 3);
  f.flip(true);
  assert.equal(notified, 3, "same value: no re-render");
  off();
});
