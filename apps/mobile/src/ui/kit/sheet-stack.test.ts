import assert from "node:assert/strict";
import { test } from "node:test";

import { createSheetStack, SHEET_MAX_WAIT_MS, SHEET_SETTLE_MS } from "./sheet-stack.ts";

/** Manual clock: timers run only on `tick`. */
const fakeTimers = () => {
  let now = 0;
  let next = 1;
  const queue = new Map<number, { at: number; fn: () => void }>();
  return {
    timers: {
      set: (fn: () => void, ms: number) => {
        const id = next++;
        queue.set(id, { at: now + ms, fn });
        return id;
      },
      clear: (h: unknown) => void queue.delete(h as number),
    },
    tick: (ms: number) => {
      now += ms;
      for (const [id, t] of [...queue].sort((a, b) => a[1].at - b[1].at)) {
        if (t.at <= now && queue.has(id)) {
          queue.delete(id);
          t.fn();
        }
      }
    },
    pending: () => queue.size,
  };
};

/** A sheet that slides out on close and unmounts later (like the kit `Sheet`). */
const fakeSheet = (stack: ReturnType<typeof createSheetStack>) => {
  let visible = true;
  let closes = 0;
  const release = stack.register({ close: () => { visible = false; closes += 1; }, isVisible: () => visible });
  return { unmount: release, closes: () => closes, visible: () => visible };
};

test("no sheet open: the gate shows at once", () => {
  const t = fakeTimers();
  const stack = createSheetStack(t.timers);
  let shown = 0;
  stack.presentAfterSheets(() => (shown += 1));
  assert.equal(shown, 1);
  assert.equal(t.pending(), 0);
});

test("gate from inside an open sheet: closes it, shows after its slide-out + settle", () => {
  const t = fakeTimers();
  const stack = createSheetStack(t.timers);
  const parent = fakeSheet(stack);
  let shown = 0;
  stack.presentAfterSheets(() => (shown += 1));
  assert.equal(parent.closes(), 1, "parent sheet asked to close");
  assert.equal(shown, 0, "not presented over a modal");
  parent.unmount(); // slide-out finished
  t.tick(SHEET_SETTLE_MS - 1);
  assert.equal(shown, 0);
  t.tick(1);
  assert.equal(shown, 1, "presented after the settle");
  t.tick(SHEET_MAX_WAIT_MS);
  assert.equal(shown, 1, "fallback cancelled, shown once");
});

test("sheet already sliding out (prefs saved, then 403): waits, does not close it again", () => {
  const t = fakeTimers();
  const stack = createSheetStack(t.timers);
  // The prefs sheet closed itself (visible false); the 403 arrives mid slide-out.
  const unmountPrefs = stack.register({ close: () => assert.fail("must not re-close"), isVisible: () => false });
  let shown = 0;
  stack.presentAfterSheets(() => (shown += 1));
  assert.equal(shown, 0, "not presented while the prefs sheet is still on screen");
  unmountPrefs();
  t.tick(SHEET_SETTLE_MS);
  assert.equal(shown, 1);
});

test("a sheet that never closes still lets the gate through (fallback)", () => {
  const t = fakeTimers();
  const stack = createSheetStack(t.timers);
  stack.register({ close: () => undefined, isVisible: () => true });
  let shown = 0;
  stack.presentAfterSheets(() => (shown += 1));
  t.tick(SHEET_MAX_WAIT_MS);
  assert.equal(shown, 1);
});

test("two gate requests while a sheet closes: only the latest is shown, once", () => {
  const t = fakeTimers();
  const stack = createSheetStack(t.timers);
  const parent = fakeSheet(stack);
  const shown: string[] = [];
  stack.presentAfterSheets(() => shown.push("pro"));
  stack.presentAfterSheets(() => shown.push("activating"));
  parent.unmount();
  t.tick(SHEET_MAX_WAIT_MS);
  assert.deepEqual(shown, ["activating"]);
  assert.equal(stack.count(), 0);
});
