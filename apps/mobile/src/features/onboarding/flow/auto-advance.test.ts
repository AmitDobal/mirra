import assert from "node:assert/strict";
import { test } from "node:test";

import { AUTO_ADVANCE_MS, createAutoAdvance } from "./auto-advance";

/** Fake clock: `run()` fires pending timers. */
const fakeTimers = () => {
  const pending = new Map<number, { fn: () => void; ms: number }>();
  let seq = 0;
  return {
    pending,
    api: {
      set: (fn: () => void, ms: number) => {
        seq += 1;
        pending.set(seq, { fn, ms });
        return seq;
      },
      clear: (h: unknown) => {
        pending.delete(h as number);
      },
    },
    run: () => {
      for (const [id, t] of [...pending]) {
        pending.delete(id);
        t.fn();
      }
    },
  };
};

const setup = () => {
  const clock = fakeTimers();
  const calls: string[] = [];
  const ctl = createAutoAdvance({
    onPick: () => calls.push("pick"),
    onAdvance: () => calls.push("advance"),
    timers: clock.api,
  });
  return { clock, calls, ctl };
};

test("pick → haptic/Volt now, advance after 350 ms", () => {
  const { clock, calls, ctl } = setup();
  assert.equal(AUTO_ADVANCE_MS, 350);
  assert.equal(ctl.pick(true), true);
  assert.deepEqual(calls, ["pick"]);
  assert.equal([...clock.pending.values()][0]?.ms, 350);
  clock.run();
  assert.deepEqual(calls, ["pick", "advance"]);
  assert.equal(ctl.pending(), false);
});

test("a second tap inside the window is ignored (no double push)", () => {
  const { clock, calls, ctl } = setup();
  ctl.pick(true);
  assert.equal(ctl.pick(true), false);
  assert.equal(clock.pending.size, 1);
  clock.run();
  assert.deepEqual(calls, ["pick", "advance"]);
});

test("leaving the screen cancels the pending advance", () => {
  const { clock, calls, ctl } = setup();
  ctl.pick(true);
  ctl.cancel();
  clock.run();
  assert.deepEqual(calls, ["pick"]);
});

test("screen reader on: the pick selects, nothing advances (screen shows Next)", () => {
  const { clock, calls, ctl } = setup();
  assert.equal(ctl.pick(false), true);
  assert.equal(ctl.pick(false), true);
  assert.equal(clock.pending.size, 0);
  assert.deepEqual(calls, ["pick", "pick"]);
});

test("back onto the screen: tapping the old pick advances again", () => {
  const { clock, calls, ctl } = setup();
  ctl.pick(true);
  clock.run();
  ctl.pick(true);
  clock.run();
  assert.deepEqual(calls, ["pick", "advance", "pick", "advance"]);
});
