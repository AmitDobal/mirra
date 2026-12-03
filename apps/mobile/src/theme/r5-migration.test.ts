/** AMI-230: components moved onto the r5 roles stay there (no palette steps, no gradients, no old kit). */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const SRC = path.resolve(import.meta.dirname, "..");
const read = (file: string) => readFileSync(path.join(SRC, file), "utf8");

const ON_R5 = [
  "features/today/DayMarker.tsx",
  "features/today/FlameIcon.tsx",
  "features/exercise/SwapAddSheet.tsx",
  "features/exercise/SwapAddSheet.styles.ts",
  "features/exercise/ExerciseTierCard.tsx",
  "features/exercise/ExerciseAnatomySection.tsx",
  "features/exercise/body-map/ExerciseBodyMap.tsx",
  "features/alerts/AlertsReminderPrefs.tsx",
  "features/you/TrainerFaces.tsx",
  "features/trainer/PersonaAvatar.tsx",
];

test("migrated components use r5 roles only", () => {
  for (const file of ON_R5) {
    const src = read(file);
    assert.ok(!src.includes("@/theme/tokens"), `${file} imports palette steps`);
    assert.ok(!src.includes("@/theme/sx"), `${file} uses sx classes`);
    assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(src), `${file} has a hex colour`);
    assert.ok(!/rgba?\(/.test(src), `${file} has a raw rgb colour`);
    assert.ok(!src.includes("LinearGradient"), `${file} draws a gradient`);
  }
});

test("retired code is gone: SVG Volt, rank chip, photo portraits, AI badge", () => {
  for (const gone of ["features/volt", "features/rank/KineticRankChip.tsx", "ui/AiBadge.tsx"]) {
    assert.ok(!existsSync(path.join(SRC, gone)), `${gone} still exists`);
  }
  assert.ok(!existsSync(path.join(SRC, "../assets/stitch/s09b_trainers")), "photo portraits still shipped");
});
