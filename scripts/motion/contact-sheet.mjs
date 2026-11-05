#!/usr/bin/env node
// Contact sheet per clip: frames at 0 / 25 / 50 / 75 / 100 % side by side.
//   node scripts/motion/contact-sheet.mjs <out-dir> [clip-id ...]
// Reads apps/mobile/assets/motion/<id>.mp4 (the shipped encode, not the master).
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { CLIPS, FPS } from "./clips.config.mjs";
import { ffmpeg } from "./lib/media.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const [outDir, ...only] = process.argv.slice(2);
if (!outDir) {
  console.error("usage: contact-sheet.mjs <out-dir> [clip-id ...]");
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

for (const clip of CLIPS.filter((c) => !only.length || only.includes(c.id))) {
  const n = Math.round(clip.seconds * FPS);
  const picks = [0, 0.25, 0.5, 0.75, 1].map((k) => Math.min(n - 1, Math.round(k * (n - 1))));
  const select = picks.map((i) => `eq(n\\,${i})`).join("+");
  const out = join(outDir, `${clip.id}.jpg`);
  ffmpeg([
    "-i", join(ROOT, "apps/mobile/assets/motion", `${clip.id}.mp4`),
    "-vf", `select='${select}',scale=360:-2,pad=iw+8:ih+8:4:4:color=black,tile=5x1`,
    "-frames:v", "1", "-q:v", "4", out,
  ]);
  console.log(out);
}
