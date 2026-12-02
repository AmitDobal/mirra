import assert from "node:assert/strict";
import { test } from "node:test";

import { ALERTS, ALERTS_COPY } from "@/content/alerts";
import { countWords } from "@/content/onboarding-v3/budget";
import { VISUAL_BUDGET, visualWords } from "@/content/visual-budget";

import {
  displayText,
  emptyKind,
  FILTER_IDS,
  groupByDay,
  markAllIn,
  markReadIn,
  matchesFilter,
  rowPill,
  safeRoute,
  shortAgo,
  tileFor,
  unreadLabel,
} from "./alert-model";

const NOW = new Date(2026, 11, 3, 15, 0, 0).getTime();
const MIN = 60_000;
const HOUR = 60 * MIN;

const row = (id: string, kind: string, ageMs: number, read = false) => ({
  id,
  kind,
  readAt: read ? NOW - 1 : null,
  createdAt: NOW - ageMs,
});

test("unknown kind from a newer server: bell tile, All/Unread only, no crash", () => {
  assert.deepEqual(tileFor("weekly_report"), { tone: "neutral", icon: "bell" });
  assert.deepEqual(tileFor("toString"), { tone: "neutral", icon: "bell" });
  const n = row("x", "weekly_report", 0);
  assert.equal(matchesFilter("all", n), true);
  assert.equal(matchesFilter("unread", n), true);
  for (const f of ["workouts", "coach", "nutrition"] as const) assert.equal(matchesFilter(f, n), false);
});

test("kind tiles follow spec colours", () => {
  assert.equal(tileFor("streak_at_risk").tone, "crimson");
  assert.equal(tileFor("badge_unlock").tone, "lime");
  assert.equal(tileFor("nutrition").tone, "lilac");
  assert.equal(tileFor("system").tone, "neutral");
});

test("filters: unread, workouts, coach, food", () => {
  assert.equal(matchesFilter("unread", row("a", "coach", 0, true)), false);
  assert.equal(matchesFilter("workouts", row("a", "streak_at_risk", 0)), true);
  assert.equal(matchesFilter("workouts", row("a", "badge_unlock", 0)), true);
  assert.equal(matchesFilter("coach", row("a", "coach", 0)), true);
  assert.equal(matchesFilter("nutrition", row("a", "nutrition", 0)), true);
  assert.equal(matchesFilter("nutrition", row("a", "workout", 0)), false);
  assert.equal(FILTER_IDS.length, Object.keys(ALERTS.filters).length);
});

test("Today / Earlier groups keep order and drop empty groups", () => {
  const items = [row("a", "coach", 18 * MIN), row("b", "system", 2 * HOUR), row("c", "system", 26 * HOUR)];
  const groups = groupByDay(items, NOW);
  assert.deepEqual(groups.map((g) => [g.id, g.items.map((i) => i.id)]), [
    ["today", ["a", "b"]],
    ["earlier", ["c"]],
  ]);
  assert.deepEqual(groupByDay([], NOW), []);
  assert.deepEqual(groupByDay([row("c", "system", 30 * HOUR)], NOW).map((g) => g.id), ["earlier"]);
});

test("many alerts: groups hold every row, unread chip caps at 99+", () => {
  const many = Array.from({ length: 250 }, (_, i) => row(`n${i}`, "coach", i * 10 * MIN));
  const groups = groupByDay(many, NOW);
  assert.equal(groups.reduce((n, g) => n + g.items.length, 0), 250);
  assert.equal(unreadLabel(3), "3");
  assert.equal(unreadLabel(100), "99+");
});

test("short times match s69 (18m, 2h, 1d)", () => {
  assert.equal(shortAgo(NOW - 20_000, NOW), "now");
  assert.equal(shortAgo(NOW - 18 * MIN, NOW), "18m");
  assert.equal(shortAgo(NOW - 2 * HOUR, NOW), "2h");
  assert.equal(shortAgo(NOW - 25 * HOUR, NOW), "1d");
  assert.equal(shortAgo(NOW + 5 * MIN, NOW), "now");
});

test("deep links: in-app paths only, pill needs label + route", () => {
  assert.equal(safeRoute("/kinetic-rank"), "/kinetic-rank");
  assert.equal(safeRoute("https://evil.example"), null);
  assert.equal(safeRoute("//evil.example"), null);
  assert.equal(safeRoute("mirra://x"), null);
  assert.equal(safeRoute(42), null);
  assert.equal(safeRoute(undefined), null);
  assert.deepEqual(rowPill({ route: "/workout/live", label: "Start" }), { route: "/workout/live", label: "Start" });
  assert.equal(rowPill({ route: "/workout/live" }), null);
  assert.equal(rowPill({ label: "Start" }), null);
  assert.equal(rowPill(null), null);
});

test("D1: old Volt badge rows display as Surge, other kinds untouched", () => {
  assert.equal(displayText("badge_unlock", "Volt unlocked"), "Surge unlocked");
  assert.equal(displayText("badge_unlock", "Voltage"), "Voltage");
  assert.equal(displayText("coach", "Volt says hi"), "Volt says hi");
});

test("mark read / mark all are optimistic and idempotent", () => {
  const items = [row("a", "coach", 0), row("b", "coach", 0, true)];
  const once = markReadIn(items, "a", NOW);
  assert.equal(once.find((n) => n.id === "a")?.readAt, NOW);
  assert.equal(markReadIn(once, "a", NOW + 1), once, "already read: same array, no double decrement");
  assert.equal(markReadIn(items, "missing", NOW), items, "deleted / unknown id: no change");
  const all = markAllIn(items, NOW);
  assert.ok(all.every((n) => n.readAt != null));
  assert.equal(all[1]?.readAt, items[1]?.readAt, "read rows keep their time");
  assert.deepEqual(markAllIn([], NOW), []);
});

test("empty states: error, empty inbox, caught up, empty filter", () => {
  assert.equal(emptyKind(true, false, "all"), "failed");
  assert.equal(emptyKind(true, true, "coach"), "filter", "offline with cached rows keeps the rows");
  assert.equal(emptyKind(false, false, "unread"), "none");
  assert.equal(emptyKind(false, true, "unread"), "unread");
  assert.equal(emptyKind(false, true, "nutrition"), "filter");
});

test("copy: empty lines ≤6 words, chips ≤2 words, screen within budget", () => {
  for (const line of [ALERTS.emptyNone, ALERTS.emptyUnread, ALERTS.emptyFilter, ALERTS.failed]) {
    assert.ok(countWords(line) <= 6, line);
  }
  for (const chip of Object.values(ALERTS.filters)) assert.ok(countWords(chip) <= 2, chip);
  assert.ok(countWords(ALERTS.softAskInfo) <= 12);
  assert.ok(visualWords(ALERTS_COPY) <= VISUAL_BUDGET.alerts);
});
