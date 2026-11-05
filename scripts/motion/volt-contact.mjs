#!/usr/bin/env node
// Volt contact sheet: one row per Volt clip, frames at 0/20/40/60/80/100 %.
//   node scripts/motion/volt-contact.mjs [out.png]   (default docs/smoke/volt/contact.png)
// Shipped rows read apps/mobile/assets/motion/<id>.mp4 (the real encode). Preview
// rows render spec-only states (live in the app, not shipped as video) from
// motion/volt-goal into .motion-out/preview so spec tweaks can be reviewed.
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { CLIPS, FPS } from "./clips.config.mjs";
import { ffmpeg } from "./lib/media.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = resolve(process.argv[2] ?? join(ROOT, "docs/smoke/volt/contact.png"));
const TMP = join(ROOT, ".motion-out/contact");
const PREVIEW = join(ROOT, ".motion-out/preview");
const CELL = 240;
const LABEL = 220;
const PAD = 6;
const PICKS = [0, 0.2, 0.4, 0.6, 0.8, 1];
// colours of the sheet chrome only (not a clip); the sheet is a review artefact
const INK = { bg: "rgb(28,27,27)", cell: "rgb(19,19,19)", id: "rgb(203,241,80)", meta: "rgb(197,201,176)" };

mkdirSync(TMP, { recursive: true });
mkdirSync(PREVIEW, { recursive: true });
mkdirSync(dirname(OUT), { recursive: true });

const rows = CLIPS.filter((c) => c.id.startsWith("volt-")).map((c) => ({
  id: c.id,
  mp4: join(ROOT, "apps/mobile/assets/motion", `${c.id}.mp4`),
  seconds: c.seconds,
  meta: `${c.seconds}s ${c.loop ? "loop" : "once"} ${c.w}x${c.h}`,
  shipped: true,
}));
for (const goal of ["strength", "recomp"]) {
  const mp4 = join(PREVIEW, `volt-goal-${goal}.mp4`);
  execFileSync(
    "npx",
    ["hyperframes", "render", join(ROOT, "motion/volt-goal"), "--variables", JSON.stringify({ goal }),
      "--strict-variables", "--fps", String(FPS), "-o", mp4, "--quiet"],
    { cwd: ROOT, stdio: ["ignore", "ignore", "inherit"] },
  );
  rows.push({ id: `goal-${goal}`, mp4, seconds: 1.4, meta: "1.4s once, live in app", shipped: false });
}

const sharp = (await import("sharp")).default;
const W = LABEL + PICKS.length * (CELL + PAD) + PAD;
const HEAD = 40;
const H = HEAD + rows.length * (CELL + PAD) + PAD;
const layers = [];
const text = [];
rows.forEach((r, ri) => {
  const y = HEAD + PAD + ri * (CELL + PAD);
  const n = Math.round(r.seconds * FPS);
  const kb = r.shipped ? `${(statSync(r.mp4).size / 1024).toFixed(1)} KB` : "preview (spec only)";
  text.push(`<text x="12" y="${y + 28}" fill="${INK.id}" font-size="17">${r.id}</text>`);
  text.push(`<text x="12" y="${y + 50}" fill="${INK.meta}" font-size="13">${r.meta}</text>`);
  text.push(`<text x="12" y="${y + 68}" fill="${INK.meta}" font-size="13">${kb}</text>`);
  PICKS.forEach((k, ci) => {
    const frame = join(TMP, `${r.id}-${ci}.png`);
    const idx = Math.min(n - 1, Math.round(k * (n - 1)));
    ffmpeg(["-i", r.mp4, "-vf", `select='eq(n\\,${idx})',scale=${CELL}:${CELL}:force_original_aspect_ratio=decrease`,
      "-frames:v", "1", frame]);
    layers.push({ input: frame, left: LABEL + PAD + ci * (CELL + PAD), top: y, gravity: "centre" });
  });
});
const cells = rows.flatMap((_, ri) => PICKS.map((__, ci) =>
  `<rect x="${LABEL + PAD + ci * (CELL + PAD)}" y="${HEAD + PAD + ri * (CELL + PAD)}" width="${CELL}" height="${CELL}" fill="${INK.cell}"/>`));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Menlo, monospace">
<rect width="100%" height="100%" fill="${INK.bg}"/>
<text x="12" y="26" fill="${INK.meta}" font-size="15">Volt clips: MP4 frames at 0/20/40/60/80/100 % (motion/volt/volt-spec.json). Shipped: brand clips (arch v3 §5). Preview: spec tweaks, live in app.</text>
${cells.join("\n")}
${text.join("\n")}
</svg>`;
// non-square frames are centred in their cell
const placed = await Promise.all(layers.map(async (l) => {
  const m = await sharp(l.input).metadata();
  return { input: l.input, left: l.left + Math.round((CELL - m.width) / 2), top: l.top + Math.round((CELL - m.height) / 2) };
}));
await sharp(Buffer.from(svg)).composite(placed).png({ compressionLevel: 9 }).toFile(OUT);
console.log(OUT);
