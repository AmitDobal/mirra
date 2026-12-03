import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// Guards the AMI-185 motion pipeline output (scripts/motion/render.mjs).
const HERE = dirname(fileURLToPath(import.meta.url));
const ASSETS = join(HERE, "../../assets/motion");
const GENERATED = join(HERE, "clips.generated.ts");

/**
 * Clip ids still shipped: only tier-sweep (S38). The v2 brand clips were retired by AMI-197
 * and the four Volt clips by AMI-230 (the app draws Volt with `<Volt pose />`).
 */
const DOC_IDS = ["tier-sweep"];
/** Retired clips (AMI-197 v2 set, AMI-230 Volt set): no asset on disk, no require in the bundle. */
const RETIRED_IDS = [
  "splash-sting",
  "welcome-hero",
  "goal-lose-fat",
  "goal-build-muscle",
  "goal-recomp",
  "goal-strength",
  "goal-consistency",
  "generating-blueprint",
  "volt-splash",
  "volt-welcome",
  "volt-think",
  "volt-celebrate",
];
const TOTAL_BUDGET = 2_500_000;
const POSTER_BUDGET = 35 * 1024;

type Row = {
  id: string;
  w: number;
  h: number;
  durationMs: number;
  loop: boolean;
  bgToken: string;
  posterAt: "first" | "last";
  bytes: number;
  posterBytes: number;
  budgetBytes: number;
  seamSsim: number | null;
  cornerDelta: number | null;
};
const manifest = JSON.parse(readFileSync(join(ASSETS, "manifest.json"), "utf8")) as {
  totalBytes: number;
  clips: Row[];
};
const generated = readFileSync(GENERATED, "utf8");

test("manifest lists exactly the clips the motion doc requires", () => {
  assert.deepEqual(
    manifest.clips.map((c) => c.id),
    DOC_IDS,
  );
});

test("every clip and poster exists on disk with the recorded size", () => {
  for (const c of manifest.clips) {
    const mp4 = join(ASSETS, `${c.id}.mp4`);
    const poster = join(ASSETS, `${c.id}.poster.webp`);
    assert.ok(existsSync(mp4), `${c.id}.mp4 missing`);
    assert.ok(existsSync(poster), `${c.id}.poster.webp missing`);
    assert.equal(statSync(mp4).size, c.bytes, `${c.id}.mp4 size drifted; re-run npm run motion:render`);
    assert.equal(statSync(poster).size, c.posterBytes, `${c.id} poster size drifted`);
  }
});

test("budgets: per clip, per poster, and 2.5 MB total", () => {
  let total = 0;
  for (const c of manifest.clips) {
    assert.ok(c.bytes <= c.budgetBytes, `${c.id} ${c.bytes} B > ${c.budgetBytes} B`);
    assert.ok(c.posterBytes <= POSTER_BUDGET, `${c.id} poster ${c.posterBytes} B`);
    total += c.bytes + c.posterBytes;
  }
  assert.equal(manifest.totalBytes, total);
  assert.ok(total <= TOTAL_BUDGET, `total ${total} B > ${TOTAL_BUDGET} B`);
});

test("spec: 720 px wide, dims multiple of 16, loops seamless, edges on slot colour", () => {
  for (const c of manifest.clips) {
    assert.equal(c.w, 720, c.id);
    assert.equal(c.h % 16, 0, `${c.id} height ${c.h}`);
    assert.equal(c.posterAt, c.loop ? "first" : "last", c.id);
    assert.ok(["surface", "surfaceContainerLow"].includes(c.bgToken), c.id);
    assert.ok(c.cornerDelta !== null && c.cornerDelta <= 2, `${c.id} corner Δ ${c.cornerDelta}`);
    if (c.loop) assert.ok(c.seamSsim !== null && c.seamSsim >= 0.98, `${c.id} seam ${c.seamSsim}`);
  }
  assert.ok(manifest.clips.find((c) => c.id === "tier-sweep")!.durationMs <= 1500);
});

test("clips.generated.ts has a literal require for every mp4 and poster", () => {
  for (const id of DOC_IDS) {
    assert.ok(generated.includes(`| "${id}"`), `${id} missing from MotionClipId`);
    assert.ok(generated.includes(`require("../../assets/motion/${id}.mp4")`), `${id} mp4 require`);
    assert.ok(generated.includes(`require("../../assets/motion/${id}.poster.webp")`), `${id} poster require`);
  }
});

test("retired clips are gone from disk and from the bundle", () => {
  for (const id of RETIRED_IDS) {
    assert.ok(!existsSync(join(ASSETS, `${id}.mp4`)), `${id}.mp4 still shipped`);
    assert.ok(!existsSync(join(ASSETS, `${id}.poster.webp`)), `${id} poster still shipped`);
    assert.ok(!generated.includes(`"${id}"`), `${id} still in clips.generated.ts`);
  }
});
