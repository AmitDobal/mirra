#!/usr/bin/env node
// Split one transparent PNG that holds N figures in a row into N PNGs (AMI-230 physique tiles).
//
//   node scripts/cutout/slice-row.mjs <sheet.png> <out-dir> <name1,name2,...>
//
// Cuts at the emptiest column near each k / N boundary, then keeps the largest blob per slice.
// Each slice keeps the full sheet height, so a set keeps one scale and one floor line.
// Run each slice through cutout.mjs afterwards (defringe, resize, WebP).
import { mkdirSync } from "node:fs";
import path from "node:path";

import sharp from "sharp";

const [sheet, outDir, namesArg] = process.argv.slice(2);
if (!sheet || !outDir || !namesArg) {
  console.error("usage: slice-row.mjs <sheet.png> <out-dir> <name1,name2,...>");
  process.exit(1);
}
const names = namesArg.split(",");
const { data, info } = await sharp(sheet).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;

// Opaque pixels per column. Figures may brush hands, so cut at the emptiest column near
// each expected boundary (k / N of the width, +-8%), not only at fully empty gaps.
const density = new Array(w).fill(0);
for (let x = 0; x < w; x += 1) {
  for (let y = 0; y < h; y += 1) if (data[(y * w + x) * 4 + 3] > 60) density[x] += 1;
}
const cuts = [0];
for (let k = 1; k < names.length; k += 1) {
  const mid = Math.round((k * w) / names.length);
  const reach = Math.round(w * 0.08);
  let best = mid;
  for (let x = mid - reach; x <= mid + reach; x += 1) if (density[x] < density[best]) best = x;
  cuts.push(best);
}
cuts.push(w);

/** Keep the largest connected blob: drops a neighbour's fingers left at the slice edge. */
const keepLargest = (buf, sw, sh) => {
  const label = new Int32Array(sw * sh);
  let bestId = 0;
  let bestSize = 0;
  let id = 0;
  const stack = [];
  for (let i = 0; i < sw * sh; i += 1) {
    if (label[i] || buf[i * 4 + 3] <= 60) continue;
    id += 1;
    let size = 0;
    stack.push(i);
    label[i] = id;
    while (stack.length) {
      const p = stack.pop();
      size += 1;
      const x = p % sw;
      for (const q of [p - sw, p + sw, x > 0 ? p - 1 : -1, x < sw - 1 ? p + 1 : -1]) {
        if (q < 0 || q >= sw * sh || label[q] || buf[q * 4 + 3] <= 60) continue;
        label[q] = id;
        stack.push(q);
      }
    }
    if (size > bestSize) [bestSize, bestId] = [size, id];
  }
  // Soft edge pixels (alpha <= 60) stay only next to the kept blob.
  for (let i = 0; i < sw * sh; i += 1) {
    if (label[i] === bestId) continue;
    const x = i % sw;
    const near = [i - sw, i + sw, x > 0 ? i - 1 : -1, x < sw - 1 ? i + 1 : -1].some((q) => q >= 0 && q < sw * sh && label[q] === bestId);
    if (!near) buf[i * 4 + 3] = 0;
  }
};

mkdirSync(outDir, { recursive: true });
for (const [i, name] of names.entries()) {
  const left = cuts[i];
  const width = cuts[i + 1] - left;
  const slice = await sharp(sheet).ensureAlpha().extract({ left, top: 0, width, height: h }).raw().toBuffer();
  keepLargest(slice, width, h);
  const file = path.join(outDir, `${name}.png`);
  await sharp(slice, { raw: { width, height: h, channels: 4 } }).png().toFile(file);
  console.log(file, `${width}x${h}`);
}
