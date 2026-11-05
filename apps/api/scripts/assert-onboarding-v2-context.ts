/**
 * AMI-188 offline (no DB, fetch stubbed): onboarding v2 fields in AI context.
 * Envelope carries focusAreas / startingLoads only when set; the cycle line only for coach,
 * only female + flag on; plans keep train days; heuristic loads = 72.5 % e1RM to 2.5 kg.
 *   npm run test:context -w @mirra/api
 */
import type { AiContextFeature, ContextEnvelope } from "@mirra/contracts";

import { CYCLE_ASK, heuristicCoachAdvisor } from "../src/adapters/heuristic-coach-advisor";
import { coachSystemPrompt, createOpenAiCoachAdvisor } from "../src/adapters/openai-coach-advisor";
import { heuristicPlanGenerator } from "../src/adapters/heuristic-plan-generator";
import { createOpenAiPlanGenerator, planSystemPrompt } from "../src/adapters/openai-plan-generator";
import type { preferences, profiles } from "../src/db/schema";
import type { MirraEnv } from "../src/env";
import { CYCLE_COACH_LINE } from "../src/lib/onboarding-v2";
import { getPlanGenerator } from "../src/lib/plan-generator";
import { startingLoads } from "../src/lib/strength/starting-loads";
import type { PlanGenerateInput, PlanGenerateResult } from "../src/ports/plan-generator";
import { buildContextEnvelope } from "../src/services/personalization-context";
import { buildPlanPrefsJson, buildPlanProfileJson } from "../src/services/plan-input";

type PrefsRow = typeof preferences.$inferSelect;
type ProfileRow = typeof profiles.$inferSelect;

let failures = 0;
const check = (ok: boolean, label: string) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) failures += 1;
};

const basePrefs: PrefsRow = {
  userId: "u1", primaryGoal: "lose_fat", experience: "months", equipmentJson: '["full_gym"]', trainDaysJson: "[1,3,5]",
  sessionMinutes: 45, dietTagsJson: "[]", foodsAvoid: null, cuisineJson: '["american"]', units: "metric",
  trainerPersona: "honey", physiqueTarget: null, lifestyleNotes: null, trainingLocation: "gym", mealsPerDay: null,
  focusAreasJson: null, cycleAware: null, strengthBaselineJson: null, flowVersion: null, updatedAt: new Date(0),
};
const profile = (sex: string | null): ProfileRow => ({
  userId: "u1", sex, ageYears: 29, heightCm: 168, weightKg: 70, goalWeightKg: 64, pace: "steady", timezone: "UTC",
  mirrorMediaId: null, onboardingCompletedAt: new Date(0), createdAt: new Date(0), updatedAt: new Date(0),
});
const BASELINE = JSON.stringify([
  { lift: "bench_press", weightKg: 80, reps: 8 },
  { lift: "back_squat", weightKg: 100, reps: 5 },
  { lift: "deadlift", weightKg: 140, reps: 3 },
]);
const v2Female: PrefsRow = { ...basePrefs, focusAreasJson: '["glutes","legs","core"]', cycleAware: true, flowVersion: "onb-v2" };
const v2Male: PrefsRow = {
  ...basePrefs, primaryGoal: "performance", experience: "y1_2", trainDaysJson: "[1,2,4,5]", sessionMinutes: 60,
  strengthBaselineJson: BASELINE, flowVersion: "onb-v2",
};

const env = (prefs: PrefsRow, sex: string | null, feature: AiContextFeature) =>
  buildContextEnvelope({ prefs, profile: profile(sex) }, { userId: "u1", feature, localDate: "2026-11-02" });

const input = (prefs: PrefsRow, sex: string | null, context?: ContextEnvelope): PlanGenerateInput => ({
  userId: "u1", timezone: "UTC", weekStart: "2026-11-02", kind: "generate",
  prefsJson: buildPlanPrefsJson(prefs), profileJson: buildPlanProfileJson(profile(sex)), context,
});

const liftDays = (r: PlanGenerateResult) => r.days.filter((d) => d.kind === "lift").map((d) => d.dayIndex + 1);
const allEx = (r: PlanGenerateResult) => r.workouts.flatMap((w) => w.exercises);
const sets = (r: PlanGenerateResult) => allEx(r).reduce((s, e) => s + e.targetSets, 0);

const envelopeCases = async () => {
  const old = await env(basePrefs, "female", "workout_plan");
  check(!("focusAreas" in old.profile) && !("startingLoads" in old.profile), "old user: no focusAreas / startingLoads keys");
  const oldNoV2 = await env({ ...basePrefs, flowVersion: "onb-v2" }, "female", "workout_plan");
  check(oldNoV2.contextHash === old.contextHash, "hash unchanged when no v2 field is set");
  const f = await env(v2Female, "female", "workout_plan");
  check(JSON.stringify(f.profile.focusAreas) === '["glutes","legs","core"]', "workout: focusAreas when set");
  check(f.contextHash !== old.contextHash, "hash changes with focus areas");
  const m = await env(v2Male, "male", "workout_plan");
  check(
    JSON.stringify(m.profile.startingLoads) === '["bench_press 72.5 kg","back_squat 85 kg","deadlift 112.5 kg"]',
    `workout: startingLoads ${JSON.stringify(m.profile.startingLoads)}`,
  );
  const coachF = await env(v2Female, "female", "coach");
  check(coachF.profile.cycleNote === CYCLE_COACH_LINE, "coach: exact cycle line for female + flag");
  const coachM = await env({ ...v2Female }, "male", "coach");
  check(!("cycleNote" in coachM.profile), "coach: no cycle line when sex is not female");
  const coachOff = await env({ ...v2Female, cycleAware: false }, "female", "coach");
  check(!("cycleNote" in coachOff.profile), "coach: no cycle line when flag off");
  for (const feature of ["meal_plan", "recipe_chat", "workout_plan"] as const) {
    const e = JSON.stringify(await env(v2Female, "female", feature)).toLowerCase();
    check(!e.includes("cycle"), `${feature}: never carries the cycle line`);
  }
};

const planCases = async () => {
  check(startingLoads([{ lift: "bench_press", weightKg: 80, reps: 8 }])[0]!.kg === 72.5, "e1RM 80x8 → 72.5 kg start");

  const oldPlan = await heuristicPlanGenerator.generate(input(basePrefs, "female"));
  const focus = await heuristicPlanGenerator.generate(input(v2Female, "female"));
  check(sets(focus) - sets(oldPlan) >= 2, `focus: more weekly sets (${sets(oldPlan)} → ${sets(focus)})`);
  check(allEx(focus).some((e) => e.name === "Dead bug"), "focus core: accessory added when no core work");
  check(JSON.stringify(liftDays(focus)) === "[1,3,5]", "focus: train days unchanged");
  check(!allEx(focus).some((e) => /Start /.test(e.cue ?? "")), "focus only: no starting loads");

  const strong = await heuristicPlanGenerator.generate(input(v2Male, "male"));
  const bench = allEx(strong).find((e) => e.name === "Bench press");
  check(bench?.cue?.endsWith("Start 72.5 kg") === true, `heuristic: bench cue "${bench?.cue}"`);
  const squat = allEx(strong).find((e) => e.name === "Back squat");
  check(squat?.cue?.endsWith("Start 85 kg") === true, `heuristic: squat cue "${squat?.cue}"`);
  check(JSON.stringify(liftDays(strong)) === "[1,2,4,5]", "baseline: train days unchanged");
  const lb = await heuristicPlanGenerator.generate(input({ ...v2Male, units: "imperial" }, "male"));
  check(allEx(lb).some((e) => e.cue?.endsWith("Start 160 lb")), "imperial: load shown in lb (5 lb steps)");

  // OpenAI path: rules only when set, cue loads applied, train days still enforced by the factory.
  const oai = { OPENAI_API_KEY: "stub-key", AI_PROVIDER: "openai" } as unknown as MirraEnv;
  const ctxM = await env(v2Male, "male", "workout_plan");
  const sysM = planSystemPrompt(input(v2Male, "male", ctxM));
  check(sysM.includes("STARTING LOADS") && !sysM.includes("FOCUS AREAS"), "plan prompt: loads rule only");
  const sysOld = planSystemPrompt(input(basePrefs, "female", await env(basePrefs, "female", "workout_plan")));
  check(!sysOld.includes("STARTING LOADS") && !sysOld.includes("FOCUS AREAS"), "plan prompt: old user unchanged");
  const sysF = planSystemPrompt(input(v2Female, "female", await env(v2Female, "female", "workout_plan")));
  check(sysF.includes("FOCUS AREAS"), "plan prompt: focus rule when set");

  const reply = {
    summary: { kcalTarget: 2600, proteinG: 160, carbsG: 300, fatG: 80, outcomeLine: "Built to raise your lifts." },
    days: Array.from({ length: 7 }, (_, i) => ({ dayIndex: i, date: `2026-11-0${2 + i}`, kind: i < 4 ? "lift" : "rest", ...(i < 4 ? { workoutIndex: i } : {}) })),
    workouts: [0, 1, 2, 3].map((i) => ({ title: `W${i}`, durationMin: 60, exercises: [{ name: "Barbell Bench Press", cue: "Start 90 kg", targetSets: 4, targetReps: "5" }] })),
  };
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ model: "stub", choices: [{ message: { content: JSON.stringify(reply) } }] }), { status: 200 })) as unknown as typeof fetch;
  const raw = await createOpenAiPlanGenerator(oai).generate(input(v2Male, "male", ctxM));
  check(raw.workouts[0]!.exercises[0]!.cue === "Start 72.5 kg", `openai: cue load replaced (${raw.workouts[0]!.exercises[0]!.cue})`);
  const fitted = await getPlanGenerator(oai).generate(input(v2Male, "male", ctxM));
  check(JSON.stringify(liftDays(fitted)) === "[1,2,4,5]", `openai (factory): train days enforced ${JSON.stringify(liftDays(fitted))}`);
};

const coachCases = async () => {
  const on = coachSystemPrompt({ userId: "u1", status: "done", cycleAware: true });
  const off = coachSystemPrompt({ userId: "u1", status: "done" });
  check(on.includes(CYCLE_COACH_LINE) && !off.includes("cycle"), "coach prompt: cycle line only when flag on");
  const h = await heuristicCoachAdvisor.advise({ userId: "u1", status: "done", cycleAware: true });
  const h0 = await heuristicCoachAdvisor.advise({ userId: "u1", status: "done" });
  check(h.message.endsWith(CYCLE_ASK) && !h0.message.includes(CYCLE_ASK), "heuristic coach: asks how she feels only when on");
  check(!/phase|period|ovulat|luteal|follicular|menstru|hormone/i.test(h.message), "heuristic coach: no phase or medical words");

  let reply = "Solid session today.";
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({ model: "stub", choices: [{ message: { content: JSON.stringify({ message: reply, rebuildSuggested: false }) } }] }),
      { status: 200 },
    )) as unknown as typeof fetch;
  const coach = createOpenAiCoachAdvisor({ OPENAI_API_KEY: "stub-key" } as unknown as MirraEnv);
  const asked = await coach.advise({ userId: "u1", status: "done", cycleAware: true });
  check(asked.source === "openai" && asked.message === `Solid session today. ${CYCLE_ASK}`, "openai coach: ask appended when missing");
  const plain = await coach.advise({ userId: "u1", status: "done" });
  check(plain.message === "Solid session today.", "openai coach: flag off → reply unchanged");
  reply = "Your luteal phase may slow you down, so go lighter.";
  const unsafe = await coach.advise({ userId: "u1", status: "done", cycleAware: true });
  check(unsafe.source === "heuristic", "openai coach: phase wording → heuristic fallback");
};

const main = async () => {
  await envelopeCases();
  await planCases();
  await coachCases();
  if (failures) {
    console.error(`\n${failures} failed`);
    process.exit(1);
  }
  console.log("\nonboarding v2 context: all passed");
};

void main();
