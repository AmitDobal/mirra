// Loop seam gate. A loop is seamless when the frame at t = D (one frame past the
// end) equals frame 0. HyperFrames hides clips at t >= D, so we stage a copy of
// the project with every duration stretched by 0.5 s, snapshot it at exactly
// t = D, and compare with master frame 0 (doc §4.1: SSIM(first, last+1) >= 0.98).
// We also check the wrap step (last -> first) is no rougher than a normal step.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { FPS } from "../clips.config.mjs";

export function snapshotAtEnd(root, outDir, clip) {
  const stage = join(outDir, "stage", clip.id);
  rmSync(stage, { recursive: true, force: true });
  cpSync(join(root, "motion", clip.project), stage, { recursive: true, dereference: true });
  const html = join(stage, "index.html");
  let src = readFileSync(html, "utf8");
  const d = String(clip.seconds);
  src = src.replaceAll(`data-duration="${d}"`, `data-duration="${clip.seconds + 0.5}"`);
  for (const [key, value] of Object.entries(clip.variables ?? {})) {
    // snapshot has no --variables: bake the row's value in as the default
    const re = new RegExp(`("id":"${key}"[^\\]]*?"default":")[^"]*"`);
    if (!re.test(src)) throw new Error(`${clip.id}: variable ${key} not declared`);
    src = src.replace(re, `$1${value}"`);
  }
  writeFileSync(html, src);
  const shots = join(outDir, "seam", clip.id);
  rmSync(shots, { recursive: true, force: true });
  execFileSync("npx", ["hyperframes", "snapshot", stage, "--at", d, "--no-end", "-o", shots], {
    cwd: root,
    stdio: ["ignore", "ignore", "inherit"],
  });
  const png = readdirSync(shots).find((f) => f.startsWith("frame-") && f.endsWith(".png"));
  if (!png) throw new Error(`${clip.id}: snapshot at t=${d} produced no frame`);
  return join(shots, png);
}

/** SSIM per consecutive master frame pair; returns the worst (lowest) one. */
export function minStepSsimFrames(frameDir) {
  const pattern = join(frameDir, "frame_%06d.png");
  const res = spawnSync(
    "ffmpeg",
    [
      "-hide_banner", "-nostdin",
      "-framerate", String(FPS), "-start_number", "1", "-i", pattern,
      "-framerate", String(FPS), "-start_number", "2", "-i", pattern,
      "-lavfi", "[1:v][0:v]ssim=stats_file=-", "-f", "null", "-",
    ],
    { encoding: "utf8", maxBuffer: 1 << 26 },
  );
  const vals = [...res.stdout.matchAll(/All:([0-9.]+)/g)].map((m) => Number(m[1]));
  if (!vals.length) throw new Error(`no per-frame SSIM for ${frameDir}: ${res.stderr.slice(-300)}`);
  return Math.min(...vals);
}
