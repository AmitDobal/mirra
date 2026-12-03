/** Physique cutouts (AMI-230, r5 spec §5): one transparent WebP per sex and look, inside the byte budget. */
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const DIR = path.resolve(import.meta.dirname, "../../../../../assets/physique");
const LOOKS = ["toned", "lean-cut", "athletic", "strong", "muscular"];
/** 240 px (2x the 110 pt slot); ten ship in the onboarding bundle. */
const MAX_BYTES = 16 * 1024;

test("every sex and look ships a WebP cutout with alpha, inside 16 KB", () => {
  for (const sex of ["female", "male"]) {
    for (const look of LOOKS) {
      const name = `${sex}-${look}`;
      const file = path.join(DIR, `${name}.webp`);
      const head = readFileSync(file).subarray(0, 32);
      assert.equal(head.subarray(0, 4).toString("latin1"), "RIFF", name);
      assert.equal(head.subarray(8, 12).toString("latin1"), "WEBP", name);
      // Extended format with the alpha flag: a real cutout, not a photo.
      assert.equal(head.subarray(12, 16).toString("latin1"), "VP8X", `${name} has no alpha`);
      assert.ok((head[20] ?? 0) & 0x10, `${name} has no alpha`);
      assert.ok(statSync(file).size <= MAX_BYTES, `${name} is ${statSync(file).size} bytes`);
    }
  }
});

test("the tile source maps every id to its file", () => {
  const src = readFileSync(path.resolve(import.meta.dirname, "physique-assets.ts"), "utf8");
  for (const sex of ["female", "male"]) {
    for (const look of LOOKS) assert.ok(src.includes(`assets/physique/${sex}-${look}.webp`), `${sex}-${look}`);
  }
});
