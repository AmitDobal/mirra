import assert from "node:assert/strict";
import { test } from "node:test";

import type { ExerciseListItem } from "@mirra/contracts";

import { entryFromLibrary, equipmentLabel, recallItem, rememberItems, thumbFor } from "./library-item.ts";
import {
  CACHE_TTL_MS,
  createPageCache,
  mergePage,
  ownedEquipment,
  parseRecent,
  pushRecent,
  searchKey,
} from "./search-state.ts";

const item = (id: string, over: Partial<ExerciseListItem> = {}): ExerciseListItem => ({
  canonicalId: id,
  name: id.replace(/_/g, " "),
  pattern: "push",
  movement: "horizontal_push",
  level: "intermediate",
  primaryMuscle: "chest",
  muscles: [{ id: "chest", pct: 60, role: "primary" }, { id: "triceps", pct: 40, role: "primary" }],
  equipment: ["dumbbells", "bench"],
  scoring: "load",
  bodyweight: false,
  loadPerHand: true,
  ranked: false,
  cue: "Press up and in.",
  ...over,
});

test("searchKey ignores chip order, case and spacing", () => {
  const a = searchKey({ query: " Bench  Press ", muscle: ["chest", "arms"], equipment: ["barbell"] });
  const b = searchKey({ query: "bench press", muscle: ["arms", "chest"], equipment: ["barbell"] });
  assert.equal(a, b);
  assert.notEqual(a, searchKey({ query: "bench press", muscle: ["chest"], equipment: ["barbell"] }));
});

test("mergePage appends without duplicates and keeps the latest cursor", () => {
  const p1 = mergePage(null, { items: [item("a"), item("b")], nextCursor: "c1", total: 3 }, 1);
  const p2 = mergePage(p1, { items: [item("b"), item("c")], nextCursor: null, total: 3 }, 2);
  assert.deepEqual(p2.items.map((i) => i.canonicalId), ["a", "b", "c"]);
  assert.equal(p2.nextCursor, null);
  assert.equal(p2.total, 3);
});

test("page cache expires and evicts", () => {
  const cache = createPageCache();
  const pages = { items: [], nextCursor: null, total: 0, at: 0 };
  cache.set("k", pages);
  assert.equal(cache.get("k", 10), pages);
  assert.equal(cache.get("k", CACHE_TTL_MS + 1), null);
  for (let i = 0; i < 40; i++) cache.set(`k${i}`, { ...pages, at: 1000 });
  assert.equal(cache.get("k0", 1000), null);
  assert.ok(cache.get("k39", 1000));
});

test("recent searches: newest first, deduped, capped, tolerant parse", () => {
  let list: string[] = [];
  for (const q of ["bench", "squat", "Bench", "x", "row", "curl", "deadlift", "dip", "lunge"]) list = pushRecent(list, q);
  assert.deepEqual(list, ["lunge", "dip", "deadlift", "curl", "row", "Bench"]);
  assert.deepEqual(parseRecent("not json"), []);
  assert.deepEqual(parseRecent('["a",1,"b"]'), ["a", "b"]);
});

test("ownedEquipment maps onboarding ids", () => {
  assert.ok(ownedEquipment(["full_gym"]).includes("kettlebell"));
  assert.deepEqual(ownedEquipment([]).sort(), ["bodyweight"]);
  assert.deepEqual(ownedEquipment(["home_minimal"]).sort(), ["bands", "bodyweight", "dumbbells"]);
});

test("entryFromLibrary builds an S26 entry from a list row", () => {
  const e = entryFromLibrary(item("dumbbell_squeeze_press"), [{ title: "Brace", body: "Brace." }]);
  assert.equal(e.id, "lib:dumbbell_squeeze_press");
  assert.equal(e.canonicalId, "dumbbell_squeeze_press");
  assert.equal(e.muscle, "Chest");
  assert.equal(e.equipment, "Dumbbells");
  assert.equal(e.level, "Intermediate");
  assert.equal(e.steps[0]?.body, "Press up and in.");
  assert.equal(e.sets, 3);
  assert.equal(e.thumb, "dbPress");
  assert.equal(equipmentLabel(["bench"]), "Bodyweight");
  assert.equal(thumbFor(item("x", { primaryMuscle: "hamstrings", pattern: "legs" })), "rdl");
});

test("item cache recalls remembered rows", () => {
  rememberItems([item("kroc_row")]);
  assert.equal(recallItem("kroc_row")?.canonicalId, "kroc_row");
  assert.equal(recallItem("nope"), undefined);
});
