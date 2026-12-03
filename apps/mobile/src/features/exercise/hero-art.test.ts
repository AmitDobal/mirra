/** Exercise detail hero pose (AMI-239): every lift resolves to a sexed cutout slot. */
import assert from "node:assert/strict";
import { test } from "node:test";

import raw from "@/content/exercise-catalog.json";
import { ART_SEXES, PERSON_SLOTS, personArtFile } from "@/ui/kit/person-art";

import { DEFAULT_HERO_SLOT, heroSlot } from "./hero-art";

type Row = { readonly name: string; readonly thumb: string; readonly pattern: string };
const CATALOG = raw as unknown as readonly Row[];

test("seeded catalog lifts get the pose of their movement", () => {
  const want: Record<string, string> = {
    "Barbell Bench Press": "bench",
    "Flat Dumbbell Press": "dbpress",
    "Incline Dumbbell Press": "incline",
    "Plate-Loaded Chest Press": "machine",
    "Deficit Weighted Push-Up": "pushup",
    "Forearm Plank": "plank",
    "Standing Cable Chest Fly": "fly",
    "DB Overhead Shoulder Press": "press",
    "Standing Barbell Press": "press",
    "Cable Triceps Pushdown": "pushdown",
    "Cable Crunch": "plank",
    "Barbell Bent-Over Row": "row",
    "Seated Cable Row": "row",
    "One-Arm Dumbbell Row": "row",
    "Lat Pulldown": "pullup",
    "Pull-Up": "pullup",
    "Romanian Deadlift": "deadlift",
    "Barbell Back Squat": "squat",
    "Goblet Squat": "squat",
    "Leg Press": "squat",
  };
  assert.equal(CATALOG.length, Object.keys(want).length, "a catalog lift has no expected pose in this test");
  for (const e of CATALOG) assert.equal(heroSlot(e), want[e.name], e.name);
});

test("library lifts: the name wins over the catalog hint", () => {
  assert.equal(heroSlot({ name: "Dumbbell Curl", thumb: "row", pattern: "pull" }), "curl");
  assert.equal(heroSlot({ name: "Leg Curl", thumb: "rdl", pattern: "legs" }), "deadlift");
  assert.equal(heroSlot({ name: "Bulgarian Split Squat", thumb: "rdl", pattern: "legs" }), "squat");
  assert.equal(heroSlot({ name: "Hanging Leg Raise", thumb: "hero", pattern: "core" }), "plank");
  assert.equal(heroSlot({ name: "Dumbbell Lateral Raise", thumb: "ohp", pattern: "push" }), "press");
  assert.equal(heroSlot({ name: "Skull Crusher", thumb: "pushdown", pattern: "push" }), "pushdown");
  assert.equal(heroSlot({ name: "Dumbbell Bench Press", thumb: "dbPress", pattern: "push" }), "dbpress");
  assert.equal(heroSlot({ name: "Sprint", thumb: "hero", pattern: "legs" }), "run");
});

test("a lift with no name match falls back to its hint, then its pattern, then the default", () => {
  assert.equal(heroSlot({ name: "Zercher Thing", thumb: "cableFly", pattern: "push" }), "fly");
  assert.equal(heroSlot({ name: "Mystery", thumb: "hero", pattern: "push" }), "press");
  assert.equal(heroSlot({ name: "Mystery", thumb: "hero", pattern: "pull" }), "row");
  assert.equal(heroSlot({ name: "Mystery", thumb: "hero", pattern: "legs" }), "squat");
  assert.equal(heroSlot({ name: "Mystery", thumb: "hero", pattern: "core" }), "plank");
  assert.equal(heroSlot({ name: "Mystery" }), DEFAULT_HERO_SLOT);
  assert.equal(heroSlot({ name: "", thumb: null, pattern: null }), DEFAULT_HERO_SLOT);
  assert.equal(heroSlot({ name: "Mystery", thumb: "toString", pattern: "constructor" }), DEFAULT_HERO_SLOT);
  // Junk from a plan row never throws.
  assert.equal(heroSlot({ name: undefined as unknown as string, pattern: "nope" }), DEFAULT_HERO_SLOT);
});

test("every pose × every sex value resolves to a file of the right sex", () => {
  const names = [...CATALOG.map((e) => e.name), "Mystery", "", "Dumbbell Curl", "Sprint"];
  for (const name of names) {
    const slot = heroSlot({ name, thumb: "hero", pattern: "push" });
    assert.ok(PERSON_SLOTS.includes(slot), name);
    assert.equal(personArtFile(slot, "female"), `${slot}-female.webp`);
    for (const v of ["male", "prefer_not", "unspecified", null, undefined, "junk"]) {
      assert.equal(personArtFile(slot, v), `${slot}-male.webp`, `${name} / ${String(v)}`);
    }
  }
  assert.equal(ART_SEXES.length, 2);
});
