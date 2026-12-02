#!/usr/bin/env node
// Motion pipeline (AMI-185, arch docs/03-engineering/onboarding-v2-motion.md §4).
//
//   node scripts/motion/render.mjs [clip-id ...] [--reuse-frames] [--check] [--manifest-only]
//
// --manifest-only renders nothing: it re-gates the shipped assets (budgets) and rewrites
// the manifest from clips.config.mjs, and deletes shipped assets of clips no longer listed.
//
// For every clip in clips.config.mjs: HyperFrames PNG master -> H.264 MP4 ->
// WebP poster -> gates -> apps/mobile/assets/motion/<id>.{mp4,poster.webp}.
// Then writes the typed manifest apps/mobile/src/motion/clips.generated.ts.
// Gates (any failure exits 1 and the failing clip is not copied):
//   no hex colour outside motion/_shared/kinetic.css · per-clip and total byte
//   budgets · poster budget · loop seam SSIM · corner colour vs slot token.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  CLIPS,
  CORNER_TOLERANCE,
  FPS,
  POSTER_BUDGET_BYTES,
  SEAM_SSIM_MIN,
  TOTAL_BUDGET_BYTES,
} from "./clips.config.mjs";
import { checkProjects } from "./lib/check.mjs";
import { scanHex } from "./lib/hex-gate.mjs";
import { writeClipsTs, writeManifestJson } from "./lib/manifest.mjs";
import { cornerPixels, cssToken, encodeMp4, posterCorners, ssimStill, writePoster } from "./lib/media.mjs";
import { minStepSsimFrames, snapshotAtEnd } from "./lib/seam.mjs";
import { syncSpec } from "./volt-spec.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const MOTION = join(ROOT, "motion");
const KINETIC = join(MOTION, "_shared/kinetic.css");
const OUT = join(ROOT, ".motion-out");
const ASSETS = join(ROOT, "apps/mobile/assets/motion");
const MANIFEST_JSON = join(ASSETS, "manifest.json");
const CLIPS_TS = join(ROOT, "apps/mobile/src/motion/clips.generated.ts");

const args = process.argv.slice(2);
const reuse = args.includes("--reuse-frames");
const only = args.filter((a) => !a.startsWith("--"));
const unknown = only.filter((id) => !CLIPS.some((c) => c.id === id));
if (unknown.length) fail(`unknown clip id(s): ${unknown.join(", ")}`);
const manifestOnly = args.includes("--manifest-only");
const selected = manifestOnly ? [] : only.length ? CLIPS.filter((c) => only.includes(c.id)) : CLIPS;

const failures = [];
function fail(msg) {
  console.error(`motion:render: ${msg}`);
  process.exit(1);
}

// ---- gate 0: Volt spec valid + motion/_shared/volt-spec.js in sync --------
const specErrs = syncSpec();
if (specErrs.length) {
  for (const e of specErrs) console.error(`  volt-spec: ${e}`);
  fail(`${specErrs.length} problem(s) in motion/volt/volt-spec.json`);
}

// ---- gate 0b: tokens only ------------------------------------------------
const hexHits = scanHex(MOTION, KINETIC);
if (hexHits.length) {
  for (const h of hexHits) console.error(`  hex outside kinetic.css: ${h}`);
  fail(`${hexHits.length} hex colour(s) outside motion/_shared/kinetic.css`);
}

if (args.includes("--check")) {
  const bad = checkProjects(ROOT, [...new Set(selected.map((c) => c.project))]);
  process.exit(bad ? 1 : 0);
}

mkdirSync(join(OUT, "frames"), { recursive: true });
mkdirSync(ASSETS, { recursive: true });
mkdirSync(dirname(CLIPS_TS), { recursive: true });

const prev = existsSync(MANIFEST_JSON) ? JSON.parse(readFileSync(MANIFEST_JSON, "utf8")) : { clips: [] };
const gateById = new Map(prev.clips.map((c) => [c.id, c]));

for (const clip of selected) {
  const frames = renderFrames(clip);
  const n = frames.length;
  const want = Math.round(clip.seconds * FPS);
  if (n !== want) failures.push(`${clip.id}: ${n} frames, expected ${want}`);

  const mp4 = join(OUT, `${clip.id}.mp4`);
  const poster = join(OUT, `${clip.id}.poster.webp`);
  const bytes = encodeMp4(join(OUT, "frames", clip.id), mp4, clip);
  const posterSrc = clip.loop ? frames[0] : frames[n - 1];
  const p = await writePoster(posterSrc, poster, { w: clip.w, h: clip.h, budget: POSTER_BUDGET_BYTES });

  const errs = [];
  if (bytes > clip.budgetKB * 1024) errs.push(`mp4 ${kb(bytes)} KB > budget ${clip.budgetKB} KB`);
  if (p.bytes > POSTER_BUDGET_BYTES) errs.push(`poster ${kb(p.bytes)} KB > ${kb(POSTER_BUDGET_BYTES)} KB`);

  const token = cssToken(KINETIC, clip.cssToken);
  // first + last decoded video frame and the poster must all sit on the slot colour
  const corners = [
    ...cornerPixels(mp4, { w: clip.w, h: clip.h, index: 0 }),
    ...cornerPixels(mp4, { w: clip.w, h: clip.h, index: n - 1 }),
    ...(await posterCorners(poster)),
  ];
  const cornerDelta = Math.max(...corners.flatMap((px) => px.map((v, i) => Math.abs(v - token[i]))));
  if (cornerDelta > CORNER_TOLERANCE) errs.push(`corner colour off slot token by ${cornerDelta}`);

  let seamSsim = null;
  if (clip.loop) {
    // frame at t = D must equal frame 0; the wrap step must look like any other step
    seamSsim = round4(ssimStill(snapshotAtEnd(ROOT, OUT, clip), frames[0]));
    const wrap = ssimStill(frames[n - 1], frames[0]);
    const step = minStepSsimFrames(join(OUT, "frames", clip.id));
    if (seamSsim < SEAM_SSIM_MIN) errs.push(`loop seam SSIM(first, t=D) ${seamSsim} < ${SEAM_SSIM_MIN}`);
    if (wrap < step - 0.01) errs.push(`wrap step SSIM ${round4(wrap)} pops vs worst normal step ${round4(step)}`);
  }

  if (errs.length) {
    failures.push(...errs.map((e) => `${clip.id}: ${e}`));
    continue;
  }
  copyFileSync(mp4, join(ASSETS, `${clip.id}.mp4`));
  copyFileSync(poster, join(ASSETS, `${clip.id}.poster.webp`));
  gateById.set(clip.id, { id: clip.id, seamSsim, cornerDelta, crf: clip.crf, posterQuality: p.quality });
}

// ---- retired clips: drop their shipped assets ------------------------------
if (manifestOnly) {
  const keep = new Set(CLIPS.flatMap((c) => [`${c.id}.mp4`, `${c.id}.poster.webp`]));
  for (const f of readdirSync(ASSETS)) {
    if (!/\.(mp4|poster\.webp)$/.test(f) || keep.has(f)) continue;
    rmSync(join(ASSETS, f));
    console.log(`removed retired asset ${f}`);
  }
}

// ---- manifest + total budget ---------------------------------------------
const rows = [];
let total = 0;
for (const clip of CLIPS) {
  const mp4 = join(ASSETS, `${clip.id}.mp4`);
  const poster = join(ASSETS, `${clip.id}.poster.webp`);
  if (!existsSync(mp4) || !existsSync(poster)) {
    failures.push(`${clip.id}: missing output (render it: node scripts/motion/render.mjs ${clip.id})`);
    continue;
  }
  const g = gateById.get(clip.id) ?? {};
  const row = {
    id: clip.id,
    w: clip.w,
    h: clip.h,
    durationMs: Math.round(clip.seconds * 1000),
    loop: clip.loop,
    bgToken: clip.bgToken,
    posterAt: clip.loop ? "first" : "last",
    bytes: statSync(mp4).size,
    posterBytes: statSync(poster).size,
    budgetBytes: clip.budgetKB * 1024,
    crf: g.crf ?? clip.crf,
    seamSsim: g.seamSsim ?? null,
    cornerDelta: g.cornerDelta ?? null,
  };
  total += row.bytes + row.posterBytes;
  rows.push(row);
}
if (total > TOTAL_BUDGET_BYTES) failures.push(`total ${mb(total)} MB > ${mb(TOTAL_BUDGET_BYTES)} MB`);

if (rows.length === CLIPS.length) {
  writeManifestJson(MANIFEST_JSON, rows, total);
  writeClipsTs(CLIPS_TS, rows);
}
printTable(rows, total);

if (failures.length) {
  for (const f of failures) console.error(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`motion:render: ${rows.length} clips OK, total ${mb(total)} MB / ${mb(TOTAL_BUDGET_BYTES)} MB`);

// ---- helpers ---------------------------------------------------------------
function renderFrames(clip) {
  const dir = join(OUT, "frames", clip.id);
  const list = () =>
    readdirSync(dir)
      .filter((f) => f.endsWith(".png"))
      .sort()
      .map((f) => join(dir, f));
  if (reuse && existsSync(dir) && list().length) return list();
  rmSync(dir, { recursive: true, force: true });
  const cli = ["hyperframes", "render", join(MOTION, clip.project), "--format", "png-sequence"];
  cli.push("--fps", String(FPS), "-o", dir, "--quiet", "--skill=hyperframes");
  if (clip.variables) cli.push("--variables", JSON.stringify(clip.variables), "--strict-variables");
  console.log(`render ${clip.id} …`);
  execFileSync("npx", cli, { cwd: ROOT, stdio: ["ignore", "ignore", "inherit"] });
  return list();
}

function printTable(list, sum) {
  const head = ["id", "px", "s", "loop", "KB", "budget", "poster KB", "SSIM seam", "corner Δ"];
  const body = list.map((r) => [
    r.id,
    `${r.w}x${r.h}`,
    (r.durationMs / 1000).toFixed(1),
    r.loop ? "loop" : "once",
    kb(r.bytes),
    String(r.budgetBytes / 1024),
    kb(r.posterBytes),
    r.seamSsim == null ? "-" : r.seamSsim.toFixed(4),
    r.cornerDelta == null ? "-" : String(r.cornerDelta),
  ]);
  const all = [head, ...body];
  const width = head.map((_, i) => Math.max(...all.map((row) => row[i].length)));
  const line = (row) => `| ${row.map((c, i) => c.padEnd(width[i])).join(" | ")} |`;
  console.log(line(head));
  console.log(`|${width.map((w) => "-".repeat(w + 2)).join("|")}|`);
  for (const row of body) console.log(line(row));
  console.log(`total (mp4 + posters): ${mb(sum)} MB`);
}

function kb(n) {
  return (n / 1024).toFixed(1);
}
function mb(n) {
  return (n / 1_000_000).toFixed(3);
}
function round4(x) {
  return Math.round(x * 10000) / 10000;
}
