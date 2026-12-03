/**
 * AMI-238 AI-gate cases (ai-paywall rule 4 + r6-discoverability §4): the new discoverability
 * surfaces only link to AI, and the screens they link to check Pro before any request.
 * Source scans, because these are React Native files that cannot run under `tsx --test`.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { ENTRY, GUIDE } from "../../content/guide.ts";

import { entryLocked } from "./guide-flag.ts";

const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

/** Every client function that reaches an AI route. */
const AI_CALL =
  /\b(postCoachRevise|postCoachAdvise|previewRebuild|applyRebuild|generateMealPlan|rebalanceMealPlan|estimateMeal|generateRecipe|sendChefMessage)\b|lib\/api\/(coach|ai)\b/;

const LINK_ONLY = [
  "today/VoltBar.tsx",
  "today/ActionRow.tsx",
  "today/DayHistorySheet.tsx",
  "guide/GuideSheet.tsx",
  "guide/GuideScreen.tsx",
  "guide/GuideRows.tsx",
  "guide/open-entry.ts",
  "guide/use-first-run-guide.ts",
  "coach/open-ask-volt.ts",
  "coach/ProOnly.tsx",
  "coach/chat/TeachChips.tsx",
  "history/HistoryScreen.tsx",
  "history/HubParts.tsx",
  "history/WorkoutsHistory.tsx",
  "history/WeightHistory.tsx",
  "history/CheckInsHistory.tsx",
  "history/use-range-list.ts",
  "you/AiTile.tsx",
  "you/CreditsSheet.tsx",
];

test("new home, guide, history and credits surfaces never call AI themselves", () => {
  for (const file of LINK_ONLY) assert.doesNotMatch(src(file), AI_CALL, file);
});

test("Ask Volt entry: the Pro check comes before the route push", () => {
  const code = src("coach/open-ask-volt.ts");
  const gate = code.indexOf("if (!isProNow())");
  assert.ok(gate > 0 && gate < code.indexOf("router.push("));
  assert.match(code, /openProUpsell\(\);\s*return;/);
});

test("chat and rebuild opened by a free account (cold link): Pro-only state, no request on mount", () => {
  const chat = src("coach/PlanChatScreen.tsx");
  assert.match(chat, /if \(pro\) void loadUsage\(\)/);
  assert.match(chat, /<ProOnly line=\{PRO_ONLY\.chat\}/);
  const rebuild = src("coach/RebuildScreen.tsx");
  assert.match(rebuild, /if \(!pro\) return;\s*void preview\(\);/);
  assert.match(rebuild, /<ProOnly line=\{PRO_ONLY\.rebuild\}/);
});

test("meal plan build: Pro check first; focus builds only from a taken chip tap", () => {
  const code = src("fuel/MealPlanSection.tsx");
  const build = code.slice(code.indexOf("const handleBuild"), code.indexOf("const handlePrefsSaved"));
  assert.ok(build.indexOf("if (!isProNow())") < build.indexOf("generate("));
  assert.match(build, /if \(mealPlanBuildIntent\.take\(\)\) buildRef\.current\(\)/);
  // The intent lives in memory: no route param can start a build.
  assert.doesNotMatch(code, /useLocalSearchParams/);
});

test("Pro tag: free sees it on the AI entries only; Pro never sees it", () => {
  assert.deepEqual(
    (["askVolt", "rebuild", "mealPlan", "myWorkouts"] as const).map((id) => entryLocked(id, false)),
    [true, true, false, false],
  );
  for (const id of ["askVolt", "rebuild", "mealPlan", "myWorkouts"] as const) assert.equal(entryLocked(id, true), false);
});

test("one name per job across Today, the guide and the chat title", () => {
  assert.deepEqual([ENTRY.askVolt, ENTRY.rebuild, ENTRY.mealPlan, ENTRY.myWorkouts], ["Ask Volt", "Rebuild week", "Meal plan", "My workouts"]);
  assert.deepEqual(GUIDE.rows.map((r) => ENTRY[r.id]), ["Ask Volt", "Rebuild week", "Meal plan", "My workouts"]);
  assert.match(src("../content/plan-chat.ts"), /title: "Ask Volt"/);
  assert.match(src("../content/rebuild.ts"), /title: "Rebuild week"/);
});
