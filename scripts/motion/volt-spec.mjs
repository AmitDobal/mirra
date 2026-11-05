#!/usr/bin/env node
// Volt spec gate + bridge. motion/volt/volt-spec.json is the single source of
// Volt's geometry, colours and per-state timing (the in-app Reanimated + SVG
// component reads the same file). This script validates it and writes
// motion/_shared/volt-spec.js (window.VoltSpec) for the HyperFrames rig, with
// the reference-only `hex` fields dropped so the token gate stays clean.
//
//   node scripts/motion/volt-spec.mjs          # validate + write
//   node scripts/motion/volt-spec.mjs --check  # validate only
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const SPEC_JSON = join(ROOT, "motion/volt/volt-spec.json");
export const SPEC_JS = join(ROOT, "motion/_shared/volt-spec.js");

/** Returns a list of problems; empty when the spec is valid. */
export function validateSpec(spec) {
  const errs = [];
  const { limits, eases, states, rest } = spec;
  const rangeOf = {
    sx: [limits.scaleMin, limits.scaleMax],
    sy: [limits.scaleMin, limits.scaleMax],
    y: [-limits.hopMax, limits.hopMax],
    rot: [-limits.tiltMax, limits.tiltMax],
  };
  for (const [id, st] of Object.entries(states)) {
    if (!(st.duration > 0)) errs.push(`${id}: duration missing`);
    for (const [ch, keys] of Object.entries(st.tracks)) {
      if (!(ch in rest)) errs.push(`${id}.${ch}: unknown channel`);
      let prev = -1;
      for (const [t, v, ease] of keys) {
        if (t < prev) errs.push(`${id}.${ch}: keys out of order at t=${t}`);
        if (t > st.duration + 1e-9) errs.push(`${id}.${ch}: key t=${t} past duration ${st.duration}`);
        if (ease && !eases[ease]) errs.push(`${id}.${ch}: unknown ease ${ease}`);
        const r = rangeOf[ch];
        if (r && (v < r[0] - 1e-9 || v > r[1] + 1e-9)) errs.push(`${id}.${ch}: ${v} outside ${r[0]}..${r[1]}`);
        prev = t;
      }
      if (st.loop && keys[0][1] !== keys[keys.length - 1][1]) {
        errs.push(`${id}.${ch}: loop channel must end on its first value`);
      }
    }
  }
  return errs;
}

function stripHex(v) {
  if (Array.isArray(v)) return v.map(stripHex);
  if (v && typeof v === "object") {
    return Object.fromEntries(Object.entries(v).filter(([k]) => k !== "hex").map(([k, x]) => [k, stripHex(x)]));
  }
  return v;
}

export function syncSpec({ write = true } = {}) {
  const spec = JSON.parse(readFileSync(SPEC_JSON, "utf8"));
  const errs = validateSpec(spec);
  if (errs.length) return errs;
  if (write) {
    const body = JSON.stringify(stripHex(spec));
    const src = `// GENERATED from motion/volt/volt-spec.json by scripts/motion/volt-spec.mjs. Do not edit.\nwindow.VoltSpec = ${body};\n`;
    writeFileSync(SPEC_JS, src);
  }
  return [];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const errs = syncSpec({ write: !process.argv.includes("--check") });
  for (const e of errs) console.error(`  volt-spec: ${e}`);
  if (errs.length) process.exit(1);
  console.log("volt-spec: ok");
}
