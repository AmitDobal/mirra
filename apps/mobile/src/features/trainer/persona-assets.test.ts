/** Coach cutouts (AMI-227, r5 spec §5): one transparent WebP per persona, inside the byte budget. */
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

import { TRAINER_PERSONA_OPTIONS } from "@/content/trainer-personas";

const DIR = path.resolve(import.meta.dirname, "../../../assets/trainers");
/** 320 px (2x the 160 pt slot) cutouts stay small: six of them ship in the first bundle. */
const MAX_BYTES = 30 * 1024;

test("every persona ships a WebP cutout with alpha, inside 30 KB", () => {
  for (const p of TRAINER_PERSONA_OPTIONS) {
    const file = path.join(DIR, `${p.id}.webp`);
    const head = readFileSync(file).subarray(0, 32);
    assert.equal(head.subarray(0, 4).toString("latin1"), "RIFF", p.id);
    assert.equal(head.subarray(8, 12).toString("latin1"), "WEBP", p.id);
    // Extended format with the alpha flag (bit 4 of the VP8X flags byte): a real cutout, not a photo.
    assert.equal(head.subarray(12, 16).toString("latin1"), "VP8X", `${p.id} has no alpha`);
    assert.ok((head[20] ?? 0) & 0x10, `${p.id} has no alpha`);
    assert.ok(statSync(file).size <= MAX_BYTES, `${p.id} is ${statSync(file).size} bytes`);
  }
});
