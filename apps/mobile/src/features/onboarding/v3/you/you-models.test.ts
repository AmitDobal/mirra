import assert from "node:assert/strict";
import { test } from "node:test";

import type { GoalSource } from "../../goal-preview";
import {
  areaForMuscles,
  figureSideFor,
  BODY_DEFAULTS,
  clampAge,
  focusGlance,
  glance,
  heightBig,
  heightLabel,
  heightSpec,
  heightToRuler,
  holdBand,
  paceEtas,
  physiqueArt,
  rulerClamp,
  rulerOffset,
  rulerTicks,
  rulerToHeightCm,
  rulerToWeightKg,
  rulerValueAt,
  splitUnit,
  targetDelta,
  weightSpec,
  weightToRuler,
  wheelTier,
} from "./you-models";

test("height ruler: inches for ft with Stitch labels, cm otherwise; round trips", () => {
  const ft = heightSpec("ft");
  assert.equal(ft.min, 48);
  assert.equal(ft.max, 90);
  assert.equal(heightLabel(66, "ft"), "5′ 6″");
  assert.equal(heightToRuler(rulerToHeightCm(66, "ft"), "ft"), 66);
  assert.equal(heightBig(BODY_DEFAULTS.female.heightCm, "ft"), "5′ 6″");
  assert.equal(heightLabel(175, "cm"), "175");
  assert.equal(heightToRuler(175.4, "cm"), 175);
});

test("weight ruler: whole lb / kg, 8 pt ticks, tall + label every 5", () => {
  const lb = weightSpec("lb");
  assert.equal(lb.stepPx, 8);
  assert.equal(weightToRuler(BODY_DEFAULTS.female.weightKg, "lb"), 158);
  assert.equal(weightToRuler(rulerToWeightKg(145, "lb"), "lb"), 145);
  assert.equal(rulerToWeightKg(70, "kg"), 70);
  const ticks = rulerTicks({ min: 150, max: 160, stepPx: 8, sub: 0, majorEvery: 5, labelEvery: 5 });
  assert.equal(ticks.length, 11);
  assert.deepEqual(
    ticks.filter((t) => t.label !== null).map((t) => t.label),
    [150, 155, 160],
  );
});

test("ruler offset ↔ value snaps and clamps", () => {
  const spec = weightSpec("kg");
  assert.equal(rulerValueAt(spec, rulerOffset(spec, 72)), 72);
  assert.equal(rulerValueAt(spec, rulerOffset(spec, 72) + 3), 72);
  assert.equal(rulerValueAt(spec, -100), spec.min);
  assert.equal(rulerClamp(spec, 9999), spec.max);
  // ft ruler adds two decorative sub ticks per inch.
  const ft = heightSpec("ft");
  assert.equal(rulerTicks(ft).length, (ft.max - ft.min) * 3 + 1);
});

test("wheel tiers and age clamp (minors stay ≥13)", () => {
  assert.equal(wheelTier(29, 29), 0);
  assert.equal(wheelTier(30, 29), 1);
  assert.equal(wheelTier(26, 29), 2);
  assert.equal(clampAge(8), 13);
  assert.equal(clampAge(120), 90);
});

test("Volt glances point at the moving control", () => {
  assert.deepEqual(glance(158, 159, "x"), { x: 0.8, y: 1 });
  assert.deepEqual(glance(159, 158, "x"), { x: -0.8, y: 1 });
  assert.equal(glance(29, 28, "y").y, -0.4);
  assert.equal(focusGlance(0, 7).x, -0.6);
  assert.equal(Math.round(focusGlance(6, 7).x * 10) / 10, 1);
});

test("target delta pill and hold band", () => {
  const kg158 = rulerToWeightKg(158, "lb");
  assert.equal(targetDelta(kg158, rulerToWeightKg(145, "lb"), "lb"), "−13 lb");
  assert.equal(targetDelta(kg158, kg158, "lb"), null);
  assert.match(holdBand(kg158, "lb"), /^±\d+(\.\d)? lb$/);
});

const SOURCE: GoalSource = {
  goal: "lose_fat",
  experience: "some_months",
  sex: "female",
  age: 29,
  heightCm: BODY_DEFAULTS.female.heightCm,
  weightKg: BODY_DEFAULTS.female.weightKg,
  goalWeightKg: rulerToWeightKg(145, "lb"),
  pace: "steady",
  trainingDays: [true, false, true, false, true, false, false],
  weightUnit: "lb",
};

test("pace tiles show an engine ETA per pace; faster lands first", () => {
  const etas = paceEtas(SOURCE, "2026-11-04");
  assert.ok(etas.steady && etas.aggressive);
  assert.notEqual(etas.steady, etas.aggressive);
  // No goal weight → no dated ETA.
  assert.deepEqual(paceEtas({ ...SOURCE, goalWeightKg: null }, "2026-11-04"), { steady: null, aggressive: null });
});

test("physique art: female photos; male and prefer_not fall back to icons as a set", () => {
  assert.ok(physiqueArt("female", 5).every((a) => a.kind === "photo"));
  assert.ok(physiqueArt("male", 5).every((a) => a.kind === "icon"));
  assert.ok(physiqueArt("prefer_not", 5).every((a) => a.kind === "icon"));
  assert.ok(physiqueArt(null, 5).every((a) => a.kind === "icon"));
});

test("figure taps map to focus areas; back-only areas flip the figure", () => {
  assert.equal(areaForMuscles(["quads"]), "legs");
  assert.equal(areaForMuscles(["abs", "obliques"]), "core");
  assert.equal(areaForMuscles([]), null);
  assert.equal(figureSideFor("glutes"), "back");
  assert.equal(figureSideFor("arms"), "front");
  assert.equal(figureSideFor(null), "front");
});

test("R1 big number splits its unit", () => {
  assert.deepEqual(splitUnit("1,460 kcal"), { value: "1,460", unit: "kcal" });
  assert.deepEqual(splitUnit("Steady"), { value: "Steady", unit: null });
});
