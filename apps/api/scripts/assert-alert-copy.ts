/**
 * AMI-212: every server alert template fits the caps (title ≤5 words, body ≤10) and passes the
 * shame guard; the `rank_volt` tier reads "Surge" in alerts (PM decision D1). Offline.
 *   npm run test:alert-copy -w @mirra/api
 */
import { rankDisplayTitle, rankUnlockAlert } from "../src/services/badges";
import { ALERT_BODY_MAX_WORDS, ALERT_TITLE_MAX_WORDS, WELCOME, type NewNotification } from "../src/services/notifications";
import { findShameHits } from "../src/services/tone-guard";

let failures = 0;
const check = (ok: boolean, label: string) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) failures += 1;
};

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

/** Seeded kinetic ladder (migration 0017): DB titles, Volt still stored as "Volt". */
const LADDER = [
  { id: "rank_spark", title: "Spark", thresholdDays: 7 },
  { id: "rank_ember", title: "Ember", thresholdDays: 14 },
  { id: "rank_forge", title: "Forge", thresholdDays: 30 },
  { id: "rank_volt", title: "Volt", thresholdDays: 60 },
  { id: "rank_apex", title: "Apex", thresholdDays: 100 },
];

const templates: readonly [string, NewNotification][] = [
  ["welcome", WELCOME],
  ...LADDER.map((def): [string, NewNotification] => [`rank ${def.id}`, rankUnlockAlert(def)]),
];

for (const [name, t] of templates) {
  check(words(t.title) <= ALERT_TITLE_MAX_WORDS, `${name}: title "${t.title}" ≤${ALERT_TITLE_MAX_WORDS} words`);
  check(words(t.body) <= ALERT_BODY_MAX_WORDS, `${name}: body "${t.body}" ≤${ALERT_BODY_MAX_WORDS} words`);
  check(findShameHits(`${t.title} ${t.body}`).length === 0, `${name}: no shame hits`);
  const label = t.payload?.label;
  check(label === undefined || words(label) <= 2, `${name}: pill label ≤2 words`);
  const route = t.payload?.route;
  check(route === undefined || (route.startsWith("/") && !route.startsWith("//")), `${name}: in-app route`);
}

const volt = rankUnlockAlert(LADDER[3]!);
check(rankDisplayTitle(LADDER[3]!) === "Surge", "rank_volt displays as Surge");
check(volt.title === "Surge unlocked", "Volt tier alert title says Surge");
check(volt.payload?.chip === "Surge", "Volt tier alert chip says Surge");
check(
  templates.every(([, t]) => !/\bVolt\b/.test(`${t.title} ${t.body} ${t.payload?.chip ?? ""}`)),
  "no alert template says Volt",
);
check(rankUnlockAlert(LADDER[0]!).title === "Spark unlocked", "other tiers keep their DB title");

if (failures > 0) {
  console.error(`${failures} FAILED`);
  process.exit(1);
}
console.log("PASS alert copy");
