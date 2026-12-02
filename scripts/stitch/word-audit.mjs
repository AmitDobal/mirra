#!/usr/bin/env node
/**
 * Rendered-text word audit (AMI-198). Reads `screens.jsonl` written by the e2e runner (every
 * distinct set of visible accessibility labels) and fails any onboarding screen over 15 words.
 * Not counted (arch onboarding-v3-volt §0): option labels (<= 2 words), numbers/units, header
 * chrome ("Question n of N"), "Go back", the legal line, the give-back big number.
 *
 *   node scripts/stitch/word-audit.mjs e2e/artifacts/ios-<ts>   # all onboarding flows in a run
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const MAX = 15;
const UNITS = new Set(["lb", "kg", "cm", "ft", "in", "min", "kcal", "%"]);
const words = (t) =>
  t
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
    .filter((w) => /\p{L}/u.test(w) && !UNITS.has(w.toLowerCase())).length;
const CHROME = /^(Question \d+ of \d+|Go back|More info|Dismiss|Mirra$|By continuing|Continue with (Apple|Google)|YOUR PLAN|YOU$|TRAINING$|PLAN$)/;

// A11y-only labels (not rendered): chart summaries, back-button hints, long hold hints.
const A11Y_ONLY = /^(Projected weight|Back to |Day-test only:)/;
// S43b timeline rows are data, not counted copy (content/goal.ts `rowsV3`, AMI-191).
const DATA_ROWS =
  /^(Milestones|MILESTONES|Strength usually climbs first|Weeks [\d–-]+|First tier|After \d+ logged sessions?|Soon|30-day check|Two weeks in|30 days|Habit window|About 66 days, varies a lot|\d+ of \d+ sessions)$/;
// Labels whose visible text is shorter than the a11y label: map to what is drawn.
const visible = (type, label) => {
  if (label === "Hold to commit to your sessions this week") return "Hold to commit";
  const says = label.match(/^[\p{L} -]{1,24} says: (.*)$/u);
  if (says) return says[1]; // trainer sample strip draws only the line
  // Trainer card (radio, idb type GenericElement): "<Name>. <tagline>", only the name is drawn.
  const card = label.match(/^([\p{L}'-]+(?: [\p{L}'-]+)?)\. [^.]{1,40}$/u);
  if (card && /GenericElement|Radio/i.test(type)) return card[1];
  return label;
};

const countScreen = (all) => {
  // The auth sheet sits over the timeline: count the sheet alone.
  const sheet = all.findIndex((e) => e[1] === "Save your plan?");
  const els = sheet >= 0 ? all.slice(sheet) : all;
  const hdr = els.map((e) => e[1]).find((l) => /^Question \d+ of \d+, /.test(l)) ?? "";
  let n = 0;
  const counted = [];
  for (const [type, raw, y] of els) {
    if (y < 50 || CHROME.test(raw) || A11Y_ONLY.test(raw) || DATA_ROWS.test(raw)) continue; // status bar / header chrome
    const label = visible(type, raw);
    // A give-back reads "<big>. <line>": drop the big number / echo.
    const text = /^[\d±−,. \p{L}]{1,24}\.\s+\S/u.test(label) ? label.replace(/^[^.]*\.\s+/, "") : label;
    const w = words(text);
    if (w <= 2) continue; // option labels and short buttons
    n += w;
    counted.push(label);
  }
  return { hdr, n, counted };
};

const run = process.argv[2];
if (!run || !existsSync(run)) {
  console.error("usage: word-audit.mjs <e2e/artifacts/run-dir>");
  process.exit(2);
}
let failed = 0;
let screens = 0;
for (const flow of readdirSync(run, { withFileTypes: true }).filter((d) => d.isDirectory())) {
  const f = path.join(run, flow.name, "screens.jsonl");
  if (!existsSync(f) || !flow.name.startsWith("onboarding")) continue;
  const best = new Map();
  for (const line of readFileSync(f, "utf8").split("\n").filter(Boolean)) {
    const r = countScreen(JSON.parse(line));
    const key = r.hdr || r.counted[0] || "?";
    if (!best.has(key) || best.get(key).n < r.n) best.set(key, r);
  }
  for (const [key, r] of best) {
    screens += 1;
    if (r.n > MAX) {
      failed += 1;
      console.log(`FAIL ${flow.name} [${key}] ${r.n} words: ${JSON.stringify(r.counted)}`);
    }
  }
}
console.log(`word audit: ${screens} screens, ${failed} over ${MAX}`);
process.exit(failed ? 1 : 0);
