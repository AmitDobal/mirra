#!/usr/bin/env node
/**
 * Rendered-text word audit for the r4 visual sweep (AMI-215, spec visual-first-r4.md §2).
 * Reads the `NN-<screenId>.labels.json` files the e2e runner writes next to each screenshot and
 * counts visible words on the first 844 pt like `content/onboarding-v3/budget.ts`: tokens with a
 * letter, minus units, numbers, dates, the status bar, the tab dock, icon-only chrome
 * ("Back", "Close", …) and legal lines. Budgets come from `src/content/visual-budget.ts`.
 *
 *   node scripts/copy/word-audit.mjs e2e/artifacts/ios-<ts>            # table, exit 1 if over
 *   node scripts/copy/word-audit.mjs e2e/artifacts/ios-<ts> --verbose  # plus counted strings
 *
 * Caveat: a11y labels can differ from the drawn text. Icon-only controls, VoiceOver hints and
 * chart summaries are dropped by pattern; anything left over budget is a lead to check against
 * the screenshot, not proof on its own.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const FOLD = 844;
const STATUS_BAR = 54;
const UNITS = new Set([
  "lb", "lbs", "kg", "cm", "ft", "in", "min", "kcal", "cal", "g", "%", "h", "s", "wk", "x",
  "kilograms", "grams", "pounds", "millilitres", "milliliters",
]);
const DATES = /^(mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*$/i;
const CHROME = new Set([
  "Back", "Go back", "Close", "Close result", "Cancel scan", "Close workout", "Close check-in",
  "Close paywall", "Notifications", "Open profile", "More", "Settings",
]);
const TABS = new Set(["Today", "Exercise", "Fuel", "Progress", "You"]);
// Icon-only controls (label is VoiceOver text, nothing drawn) and SF Symbol names.
const ICON_ONLY =
  /^(Increase|Decrease|Less|More) \w+$|^(More info|About .+|Dictate a message|Send message|Pause|Previous day|Next day|Open nutrition history|Dismiss.*|Notifications.*|Open profile|More goal options|Tier rules|Jump to today|Previous period|Next period|What the .+ means?)$|\.fill$|^[MTWFS]$/;
// VoiceOver hints appended to a drawn label: count only the drawn part.
const HINT = /(, tap to (type|edit)|, skip rest|\. Adjust portion|\. Open [\w ]+|\. (Choose and )?[Pp]lay voice|\. Tap adds .*|\. Edit)$/;
// Pure a11y summaries (charts, rings) and catalog / user content (food chips, ingredients,
// number chips read as "RPE n"): not counted by §2.
const SUMMARY =
  /^(Projected weight from|Muscles worked: |Water [\d.]+ \/|RPE \d+$|Energy \d of 5$|(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday) [a-z ]+, |.+, \d+ days, locked$|Daily calories|N\/A$|[A-Z][\w ]*, (unranked|[a-z]+( [ivx]+)?)$|(Add|Remove) .+, [\d.]+ grams protein$|.+, [\d.]+ grams\. Adjust portion$)/;
// Drawn text is shorter than the label: set chips draw only the numbers, action icons one word.
const DRAWN = [
  [/^Set \d+, ([\d–-]+) reps$/, "$1"], // upcoming chip draws the range only
  [/^Set \d+, /, ""],
  [/^(KG|REPS|LB) .*$/, "$1"], // stepper: caps label + number

  [/^(Swap|Skip) exercise$/, "$1"],
  [/^Finish workout$/, "Finish"],
  [/^(Day|Week|Month) history$/, "$1"], // segmented range control
  [/^(Protein|Carbs|Fat) .+$/, "$1"], // macro row: label + value
  [/^(Sex|Age|Height|Weight|Goal|Pace), .+$/, "$1"], // details tile: label + user value
  [/^(Chest|Back|Shoulders|Arms|Legs|Core), .+$/, "$1"], // strength tile: group + tier caption
  [/^Overall .+$/, "Overall"], // strength hero: eyebrow + tier caption
  [/^Division [IVX]+$/, ""], // tier ladder draws a roman numeral, not a word
  [/^Add (note|photo)$/, "$1"], // check-in action pills draw one word
];
const LEGAL = /^(By continuing|Terms|Privacy|Restore purchases)|Auto-renews until cancelled/i;

export const countWords = (text) =>
  String(text)
    .split(/\s+/)
    .map((t) => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
    .filter((t) => /\p{L}/u.test(t) && !/^\d/.test(t) && !UNITS.has(t.toLowerCase()) && !DATES.test(t)).length;

const budgets = () => {
  const src = readFileSync(path.join(ROOT, "apps/mobile/src/content/visual-budget.ts"), "utf8");
  const block = src.slice(src.indexOf("VISUAL_BUDGET = {"), src.indexOf("} as const"));
  return Object.fromEntries([...block.matchAll(/(\w+):\s*(\d+)/g)].map((m) => [m[1], Number(m[2])]));
};

export const countScreen = ({ els }) => {
  const counted = [];
  let n = 0;
  for (const e of els) {
    const mid = e.y + e.h / 2;
    if (mid < STATUS_BAR || mid > FOLD) continue;
    if (/TextField|TextView|SearchField/.test(e.type)) continue; // user input
    const raw = e.label || "";
    if (!raw || CHROME.has(raw) || LEGAL.test(raw) || ICON_ONLY.test(raw) || SUMMARY.test(raw)) continue;
    const label = DRAWN.reduce((t, [re, to]) => t.replace(re, to), raw.replace(HINT, ""));
    if (TABS.has(label) && mid > FOLD - 140) continue;
    const w = countWords(label);
    if (!w) continue;
    n += w;
    counted.push(`${label} (${w})`);
  }
  return { n, counted };
};

const main = () => {
  const run = process.argv[2];
  const verbose = process.argv.includes("--verbose");
  if (!run || !existsSync(run)) {
    console.error("usage: word-audit.mjs <e2e/artifacts/run-dir> [--verbose]");
    process.exit(2);
  }
  const max = budgets();
  let failed = 0;
  let screens = 0;
  for (const flow of readdirSync(run, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const dir = path.join(run, flow.name);
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".labels.json")).sort()) {
      const id = f.replace(/\.labels\.json$/, "").replace(/^\d+-/, "");
      const r = countScreen(JSON.parse(readFileSync(path.join(dir, f), "utf8")));
      const budget = max[id];
      const verdict = budget == null ? "info" : r.n > budget ? "FAIL" : "PASS";
      if (budget != null) screens += 1;
      if (verdict === "FAIL") failed += 1;
      console.log(`${verdict.padEnd(4)} ${flow.name}/${id.padEnd(18)} ${String(r.n).padStart(3)} / ${budget ?? "-"}`);
      if (verbose || verdict === "FAIL") console.log(`     ${r.counted.join(" | ")}`);
    }
  }
  console.log(`word audit: ${screens} budgeted screens, ${failed} over budget`);
  process.exit(failed ? 1 : 0);
};

if (import.meta.url === `file://${process.argv[1]}`) main();
