import assert from "node:assert/strict";
import { test } from "node:test";

import { HISTORY } from "../../content/history.ts";

import {
  checkInRows,
  isMissingRoute,
  listState,
  mergePages,
  paddedRange,
  sessionLine,
  toAnchor,
  toHubTab,
  weightRows,
  weightTrend,
  workoutRows,
  workoutTiles,
  type SessionItem,
} from "./hub-model.ts";

const WEEK = { from: "2026-11-30", to: "2026-12-06" };
/** Local noon of a calendar day, so the test holds in any time zone. */
const at = (iso: string, hour = 12) => new Date(`${iso}T${String(hour).padStart(2, "0")}:00:00`).getTime();

const session = (id: string, iso: string, extra: Partial<SessionItem> = {}): SessionItem => ({
  id,
  title: "Push day",
  startedAt: at(iso),
  endedAt: at(iso, 13),
  minutes: 45,
  setsCompleted: 11,
  ...extra,
});

test("hub tab from a link: Fuel's `meals`, loose spellings, junk → Workouts", () => {
  assert.equal(toHubTab("meals"), "meals");
  assert.equal(toHubTab("Weight"), "weight");
  assert.equal(toHubTab("check-ins"), "checkIns");
  assert.equal(toHubTab("checkIns"), "checkIns");
  assert.equal(toHubTab(["meals", "weight"]), "meals");
  for (const junk of [undefined, null, "", "nutrition", "../x"]) assert.equal(toHubTab(junk), "workouts");
});

test("hub anchor from a link: a real past date, else today; never the future", () => {
  assert.equal(toAnchor("2026-12-01", "2026-12-03"), "2026-12-01");
  assert.equal(toAnchor("2026-12-09", "2026-12-03"), "2026-12-03");
  for (const junk of [undefined, null, "", "yesterday", "2026-13-40x", "12/01/2026"]) {
    assert.equal(toAnchor(junk, "2026-12-03"), "2026-12-03");
  }
});

test("workouts: empty list → no rows and tiles without a lone 0", () => {
  assert.deepEqual(workoutRows([], WEEK), []);
  assert.deepEqual(workoutTiles([], WEEK), {
    count: { value: "—", unit: "none yet" },
    sets: { value: "—", unit: "none yet" },
  });
});

test("workouts: one row with date tile, name, numbers and Done", () => {
  const [row] = workoutRows([session("s1", "2026-12-03")], WEEK);
  assert.deepEqual(row, {
    id: "s1",
    date: "2026-12-03",
    weekday: "Thu",
    day: "3",
    title: "Push day",
    line: "45 min · 11 sets",
    done: true,
  });
  assert.deepEqual(workoutTiles([session("s1", "2026-12-03")], WEEK).count, { value: 1, unit: "session" });
});

test("workouts: newest first, cut to the window, hand-made name kept, open session not Done", () => {
  const rows = workoutRows(
    [
      session("old", "2026-11-29"),
      session("a", "2026-12-01"),
      session("b", "2026-12-04", { title: "My leg day", endedAt: null, minutes: 0, setsCompleted: 0 }),
      session("next", "2026-12-07"),
      session("bad", "2026-12-02", { startedAt: Number.NaN }),
    ],
    WEEK,
  );
  assert.deepEqual(rows.map((r) => r.id), ["b", "a"]);
  assert.equal(rows[0]?.title, "My leg day");
  assert.equal(rows[0]?.done, false);
  assert.equal(rows[0]?.line, "Started");
  assert.equal(workoutRows([session("x", "2026-12-02", { title: "  " })], WEEK)[0]?.title, "Workout");
});

test("workouts: session line never prints NaN or a zero part", () => {
  assert.equal(sessionLine(45, 1), "45 min · 1 set");
  assert.equal(sessionLine(0, 9), "9 sets");
  assert.equal(sessionLine(Number.NaN, Number.NaN), "Started");
});

test("workouts: max window (a month of daily sessions) keeps every row and the totals", () => {
  const month = { from: "2026-12-01", to: "2026-12-31" };
  const all = Array.from({ length: 31 }, (_, i) => session(`s${i}`, `2026-12-${String(i + 1).padStart(2, "0")}`));
  assert.equal(workoutRows(all, month).length, 31);
  assert.deepEqual(workoutTiles(all, month).sets, { value: 341, unit: "sets" });
});

test("pagination: the next page appends and a repeated row is not added twice", () => {
  const p1 = [session("a", "2026-12-04"), session("b", "2026-12-03")];
  const p2 = [session("b", "2026-12-03"), session("c", "2026-12-02")];
  assert.deepEqual(mergePages(p1, p2).map((s) => s.id), ["a", "b", "c"]);
  assert.deepEqual(mergePages([], p1).map((s) => s.id), ["a", "b"]);
  assert.deepEqual(mergePages(p1, []).length, 2);
});

test("padded range: one day each side for the server/device time-zone edge", () => {
  assert.deepEqual(paddedRange(WEEK), { from: "2026-11-29", to: "2026-12-07" });
  assert.deepEqual(paddedRange({ from: "2026-03-01", to: "2026-03-01" }), { from: "2026-02-28", to: "2026-03-02" });
});

test("weight: rows newest first with the change against the entry before", () => {
  const entries = [
    { id: "w3", kg: 79.2, loggedAt: at("2026-12-05") },
    { id: "w2", kg: 79.6, loggedAt: at("2026-12-02") },
    { id: "w1", kg: 80, loggedAt: at("2026-11-25") },
  ];
  assert.deepEqual(weightRows(entries, WEEK, "kg"), [
    { id: "w3", title: "79.2 kg", line: "Dec 5", delta: "−0.4" },
    // The entry before is outside the window; the change is still against it.
    { id: "w2", title: "79.6 kg", line: "Dec 2", delta: "−0.4" },
  ]);
  assert.deepEqual(weightTrend(entries, WEEK), [79.6, 79.2]);
});

test("weight: empty, one weigh-in (no change), no change (0), pounds", () => {
  assert.deepEqual(weightRows([], WEEK, "kg"), []);
  assert.deepEqual(weightTrend([], WEEK), []);
  const one = [{ id: "w1", kg: 80, loggedAt: at("2026-12-01") }];
  assert.equal(weightRows(one, WEEK, "kg")[0]?.delta, null);
  const same = [...one, { id: "w2", kg: 80, loggedAt: at("2026-12-02") }];
  assert.equal(weightRows(same, WEEK, "kg")[0]?.delta, "0");
  assert.equal(weightRows(one, WEEK, "lb")[0]?.title, "176 lb");
  assert.deepEqual(weightRows([{ id: "x", kg: Number.NaN, loggedAt: at("2026-12-01") }], WEEK, "kg"), []);
});

test("check-ins: verdict title and plain-word line from the status the API has today", () => {
  const rows = checkInRows(
    [
      { id: "c1", localDate: "2026-12-01", status: "done" },
      { id: "c2", localDate: "2026-12-03", status: "low_sleep" },
      { id: "c0", localDate: "2026-11-20", status: "done" },
    ],
    WEEK,
    HISTORY.checkIn,
  );
  assert.deepEqual(rows, [
    { id: "c2", title: "Lighter day", line: "Dec 3 · Slept badly" },
    { id: "c1", title: "Plan stays", line: "Dec 1 · Felt good" },
  ]);
});

test("check-ins: richer AMI-236 fields win; an unknown status still reads as a check-in", () => {
  const [rich] = checkInRows(
    [{ id: "c", localDate: "2026-12-02", status: "done", verdict: "lighter", sleep: "poor", energy: 2 }],
    WEEK,
    HISTORY.checkIn,
  );
  assert.deepEqual(rich, { id: "c", title: "Lighter day", line: "Dec 2 · Slept badly · Low energy" });
  const [odd] = checkInRows([{ id: "o", localDate: "2026-12-02", status: "new_thing", energy: 9 }], WEEK, HISTORY.checkIn);
  assert.deepEqual(odd, { id: "o", title: "Checked in", line: "Dec 2" });
  assert.deepEqual(checkInRows([], WEEK, HISTORY.checkIn), []);
});

test("list state: cached rows win over a failure (offline); sad Volt only with nothing to show", () => {
  assert.equal(listState({ rows: 0, loading: true, failed: false }), "loading");
  assert.equal(listState({ rows: 0, loading: false, failed: false }), "empty");
  assert.equal(listState({ rows: 0, loading: false, failed: true }), "error");
  assert.equal(listState({ rows: 3, loading: false, failed: true }), "rows");
  assert.equal(listState({ rows: 3, loading: true, failed: false }), "rows");
});

test("a route the API does not have yet (404) is an empty list, other errors are errors", () => {
  assert.equal(isMissingRoute(Object.assign(new Error("nf"), { status: 404 })), true);
  for (const e of [Object.assign(new Error("x"), { status: 500 }), new TypeError("Network request failed"), null, "404"]) {
    assert.equal(isMissingRoute(e), false);
  }
});

test("hub copy: four filters, four empty states with a line and a button each", () => {
  assert.deepEqual(Object.values(HISTORY.filters), ["Workouts", "Meals", "Weight", "Check-ins"]);
  assert.deepEqual(
    Object.values(HISTORY.empty).map((e) => [e.line, e.cta]),
    [
      ["No workouts yet", "Start workout"],
      ["No meals yet", "Log a meal"],
      ["No weigh-ins yet", "Log weight"],
      ["No check-ins yet", "Check in"],
    ],
  );
});
