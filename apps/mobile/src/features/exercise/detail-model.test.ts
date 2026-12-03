import assert from "node:assert/strict";
import { test } from "node:test";

import raw from "../../content/exercise-catalog.json";
import { EXERCISE_DETAIL as T } from "../../content/exercise-detail.ts";
import type { ExerciseStrength } from "../../lib/api/strength-exercise.ts";
import {
  anatomyLegend,
  firstClause,
  howToSteps,
  MAX_STEP_WORDS,
  prescription,
  sentenceCase,
  shortStep,
  tierRow,
  trimWords,
} from "./detail-model.ts";
import { resolveMuscles } from "./exercise-muscles.ts";

const GENERIC = [
  { title: "Set Up", body: "Pick a load you can control and set your stance or seat before the first rep." },
  { title: "Brace", body: "Take a breath, brace your core, and keep your spine neutral." },
  { title: "Move With Control", body: "Lower for 2–3 seconds, pause briefly, then drive back up smoothly." },
];
const wc = (s: string) => s.split(/\s+/).filter(Boolean).length;

test("every seeded catalog lift yields 1–3 how-to cards of 1–6 words", () => {
  for (const e of raw as unknown as { name: string; steps: [string, string][] }[]) {
    const steps = howToSteps(e.steps.map(([title, body]) => ({ title, body })));
    assert.ok(steps.length >= 1 && steps.length <= 3, e.name);
    for (const s of steps) assert.ok(wc(s) >= 1 && wc(s) <= MAX_STEP_WORDS, `${e.name}: "${s}"`);
  }
});

test("how-to picks setup, working phase and finish from long protocols", () => {
  const steps = [
    { title: "Setup", body: "Lie flat with eyes beneath the bar." },
    { title: "Grip", body: "Grip just outside shoulder width and squeeze." },
    { title: "Unrack", body: "Brace and unrack with locked arms." },
    { title: "Descent", body: "Lower bar steadily (2–3 seconds) to the sternum." },
    { title: "Press", body: "Drive heels down and press explosively up." },
  ];
  assert.deepEqual(howToSteps(steps), ["Lie flat", "Lower bar steadily", "Drive heels down"]);
});

test("short body clause wins, keeps en-dash ranges, long title falls back to trim", () => {
  assert.equal(firstClause("Lower for 2–3 seconds, pause briefly."), "Lower for 2–3 seconds");
  assert.equal(shortStep(GENERIC[1]!), "Take a breath");
  assert.equal(shortStep(GENERIC[0]!), "Pick a load you can control");
  assert.equal(shortStep({ title: "Key cue", body: "Retract the scapulae hard into the bench pad firmly" }), "Retract the scapulae hard");
  assert.equal(shortStep({ title: "Key cue", body: "Retract scapulae hard against bench pad firmly always" }), "Retract scapulae hard against bench pad");
});

test("trimWords drops dangling connectors; sentenceCase keeps acronyms", () => {
  assert.equal(trimWords("Lower the bar slowly to the"), "Lower the bar slowly");
  assert.equal(trimWords("one two three four five six seven"), "one two three four five six");
  assert.equal(sentenceCase("Grip The DB Firmly"), "Grip the DB firmly");
});

test("custom / AI lifts with the generic protocol and empty steps never crash", () => {
  assert.deepEqual(howToSteps(GENERIC), ["Pick a load you can control", "Take a breath", "Lower for 2–3 seconds"]);
  assert.deepEqual(howToSteps([]), []);
  assert.deepEqual(howToSteps([{ title: "", body: "" }]), []);
});

test("library lift: cue step plus generic protocol stays ≤6 words, no duplicates", () => {
  const steps = [{ title: "Key cue", body: "Take a breath, brace hard." }, ...GENERIC];
  const out = howToSteps(steps);
  assert.deepEqual(out, ["Take a breath", "Lower for 2–3 seconds"]);
});

const base = { sets: 4, reps: "8", restSec: 90, unit: "kg" as const, bodyweight: false };

test("prescription: plan target beats best set; lb converts", () => {
  assert.deepEqual(prescription({ ...base, targetKg: 60, bestKg: 80 }).map((m) => m.value), ["4", "8", "60", "90s"]);
  assert.deepEqual(prescription({ ...base, targetKg: 60, bestKg: null })[2], { value: "60", label: "KG" });
  assert.deepEqual(prescription({ ...base, unit: "lb", targetKg: 45.36, bestKg: null })[2], { value: "100", label: "LB" });
});

test("prescription: library lift shows the user's best set, else BW, else no column", () => {
  assert.deepEqual(prescription({ ...base, targetKg: null, bestKg: 82.5 })[2], { value: "83", label: `${T.best} KG` });
  assert.deepEqual(prescription({ ...base, targetKg: null, bestKg: null, bodyweight: true })[2], { value: T.bodyweight, label: T.load });
  // No load known: the column is dropped, never a dash (audit W-04).
  const noLoad = prescription({ ...base, targetKg: 0, bestKg: 0 });
  assert.deepEqual(noLoad.map((m) => m.label), [T.sets, T.reps, T.rest]);
  assert.ok(noLoad.every((m) => m.value !== "—"));
  assert.deepEqual(prescription({ ...base, reps: " ", targetKg: null, bestKg: null }).map((m) => m.label), [T.sets, T.rest]);
});

test("anatomy legend: server shares with roles, max 3, highest first", () => {
  const m = resolveMuscles({
    server: [
      { id: "triceps", role: "secondary", pct: 20 },
      { id: "chest", role: "primary", pct: 70 },
      { id: "front_delts", role: "secondary", pct: 10 },
      { id: "forearms", role: "secondary", pct: 5 },
    ],
  });
  assert.deepEqual(anatomyLegend(m), [
    { label: "Chest", pct: 70, role: "primary" },
    { label: "Triceps", pct: 20, role: "secondary" },
    { label: "Front delts", pct: 10, role: "secondary" },
  ]);
});

test("anatomy legend: catalog labels map to muscle names; unknown lift is empty", () => {
  const m = resolveMuscles({
    catalog: {
      muscle: "Chest",
      muscles: [
        { name: "Pectoralis Major (Sternal & Clavicular)", pct: 70 },
        { name: "Anterior Deltoids & Triceps Brachii", pct: 30 },
      ],
    },
  });
  assert.deepEqual(anatomyLegend(m), [
    { label: "Chest", pct: 70, role: "primary" },
    { label: "Front delts", pct: 30, role: "secondary" },
  ]);
  assert.deepEqual(anatomyLegend(resolveMuscles({ catalog: { muscle: "Full body", muscles: [] } })), []);
});

const strength = (over: Partial<ExerciseStrength>): ExerciseStrength => ({
  exerciseId: "bench_press",
  name: "Bench press",
  units: "metric",
  ranked: true,
  standing: { step: 7, tier: "silver", division: 3, label: "Silver III", pct: 50, progressToNext: 0.62 },
  next: null,
  bestSet: null,
  muscles: [],
  ...over,
});

test("tier row: ranked shows label, next step and bar", () => {
  const row = tierRow({ status: "ready", data: strength({}) });
  assert.equal(row.kind, "ranked");
  if (row.kind !== "ranked") return;
  assert.equal(row.label, "Silver III");
  assert.equal(row.pct, 62);
  assert.match(row.toNext, /^→ /);
  assert.equal(row.info, null);
});

test("tier row: no history, unranked lift, offline and loading", () => {
  assert.deepEqual(tierRow({ status: "ready", data: strength({ standing: null }) }), {
    kind: "unranked",
    label: T.logToRank,
    info: T.noSetInfo,
  });
  assert.deepEqual(tierRow({ status: "ready", data: strength({ ranked: false }) }), {
    kind: "unranked",
    label: T.unranked,
    info: T.unrankedInfo,
  });
  assert.equal(tierRow({ status: "none" }).kind, "unranked");
  assert.equal(tierRow({ status: "error" }).kind, "hidden");
  assert.equal(tierRow({ status: "loading" }).kind, "loading");
});

test("tier row: top tier reads Top tier; next target goes behind (i)", () => {
  const top = tierRow({
    status: "ready",
    data: strength({ standing: { step: 99, tier: "legendary", division: null, label: "Legendary", pct: 100, progressToNext: null } }),
  });
  assert.equal(top.kind === "ranked" && top.toNext, T.topTier);
  const next = tierRow({
    status: "ready",
    data: strength({
      next: { toLabel: "Silver II", exerciseId: "bench_press", exerciseName: "Bench", weightKg: 65, reps: 8, sessions: 2, display: "65 kg × 8" },
    }),
  });
  assert.equal(next.kind === "ranked" && next.info, "Next: 65 kg × 8 for 2 sessions → Silver II");
});
