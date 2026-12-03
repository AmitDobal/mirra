#!/usr/bin/env node
// Cutout pipeline for shipped art (AMI-225, spec docs/02-design/r5-revamp.md §5).
//
//   node scripts/cutout/cutout.mjs <in.png> <out.webp> [--size 512] [--trim] [--pad 6]
//        [--erode 2] [--quality 84] [--preview <out.png>]
//
// Source PNGs (ChatGPT, transparent) stay in ~/Downloads/chatgpt-images/, never in git.
// Steps: clear alpha speckle (< 40) -> erode the alpha edge (removes the light fringe)
// -> optional trim + pad -> resize (lanczos3) -> WebP with alpha.
// Default keeps the source framing, so a set of poses keeps one scale and one floor line.
// --preview writes the result on lime, near-black and lilac side by side for an eye check.
import { statSync } from "node:fs";

import sharp from "sharp";

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const [input, output] = args;
if (!input || !output) {
  console.error("usage: cutout.mjs <in.png> <out.webp> [--size 512] [--trim] [--pad 6] [--erode 2] [--quality 84] [--preview out.png]");
  process.exit(1);
}
const size = Number(flag("size", 512));
const pad = Number(flag("pad", 6)) / 100;
const erode = Number(flag("erode", 2));
const quality = Number(flag("quality", 84));
const trim = args.includes("--trim");
const preview = flag("preview", null);

const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;

let alpha = new Uint8Array(w * h);
for (let i = 0; i < w * h; i += 1) alpha[i] = data[i * 4 + 3] < 40 ? 0 : data[i * 4 + 3];
for (let pass = 0; pass < erode; pass += 1) {
  const next = new Uint8Array(alpha);
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const i = y * w + x;
      next[i] = Math.min(alpha[i], alpha[i - 1], alpha[i + 1], alpha[i - w], alpha[i + w]);
    }
  }
  alpha = next;
}
for (let i = 0; i < w * h; i += 1) data[i * 4 + 3] = alpha[i];

let img = sharp(data, { raw: info }).png();
if (trim) {
  const trimmed = await sharp(await img.toBuffer()).trim({ threshold: 1 }).toBuffer();
  const inner = Math.round(size * (1 - 2 * pad));
  const fitted = await sharp(trimmed)
    .resize(inner, inner, { fit: "contain", kernel: "lanczos3", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();
  const off = Math.floor((size - inner) / 2);
  img = sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([
    { input: fitted, left: off, top: off },
  ]);
} else {
  img = sharp(await img.toBuffer()).resize(size, size, { fit: "contain", kernel: "lanczos3", background: { r: 0, g: 0, b: 0, alpha: 0 } });
}
await img.webp({ quality, alphaQuality: 92, effort: 6, smartSubsample: true }).toFile(output);

const meta = await sharp(output).metadata();
console.log(output, `${meta.width}x${meta.height}`, `${(statSync(output).size / 1024).toFixed(1)} KB`, "alpha", meta.hasAlpha);

if (preview) {
  // Brand backgrounds: lime, near-black, lilac (apps/mobile/src/theme/tokens.ts).
  const bgs = ["#cbf150", "#131313", "#d1beef"];
  const tiles = await Promise.all(
    bgs.map((background) => sharp(output).flatten({ background }).png().toBuffer()),
  );
  await sharp({ create: { width: meta.width * bgs.length, height: meta.height, channels: 3, background: "#000000" } })
    .composite(tiles.map((tile, i) => ({ input: tile, left: i * meta.width, top: 0 })))
    .png()
    .toFile(preview);
  console.log("preview", preview);
}
