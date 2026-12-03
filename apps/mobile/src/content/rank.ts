/**
 * Kinetic Rank copy (s61 rank screen, S40 Today chip, You teaser). Visual-first r4 (spec §4.9).
 * Honest lines only: a tier unlocks a badge, the Today chip title and an alert. Nothing else.
 */
import type { VisualCopy } from "./visual-budget";

/**
 * Display titles by badge id (PM decision D1): the `rank_volt` tier shows as **Surge** so it never
 * clashes with Volt the coach. Ids and server titles stay unchanged (no data migration).
 */
export const RANK_TITLE: Readonly<Record<string, string>> = {
  rank_volt: "Surge",
};

/** Short perk line for the s61 next-perk row (≤4 words). */
export const RANK_PERK: Readonly<Record<string, string>> = {
  rank_spark: "Spark badge on Today",
  rank_ember: "Ember badge on Today",
  rank_forge: "Forge badge",
  rank_volt: "Surge badge and chip",
  rank_apex: "Apex badge",
};

/** One-sentence blurb behind the perk row (perk sheet). */
export const RANK_UNLOCK_COPY: Readonly<Record<string, string>> = {
  rank_spark: "Your first 7-day streak. Spark goes on your Today header.",
  rank_ember: "Two straight weeks. Your Today chip turns Ember.",
  rank_forge: "A full month without a miss. Earns the Forge badge.",
  rank_volt: "Sixty days locked in. Earns the Surge badge and chip.",
  rank_apex: "One hundred days. The top of the ladder.",
};

export const rankCopy = {
  headerTitle: "Rank",
  dayStreak: "Day streak",
  unranked: "No rank yet",
  nextPerk: "Next reward",
  unlocked: (title: string) => `${title} unlocked`,
  /** "12/30 to Forge". */
  toNext: (have: number, need: number, title: string) => `${have}/${need} to ${title}`,
  topRank: "Top rank",
  /** "7d" under a path node. */
  nodeDays: (days: number) => `${days} d`,
  cta: "Train today",
  shareA11y: "Share rank",

  /** You tab teaser. */
  teaserEyebrow: "Kinetic rank",
  teaserEmpty: "Start your ladder",
  teaserLine: (best: number) => `Best streak ${best} · Spark → Apex`,

  /** Share sheet (header share button, text only). */
  shareTitle: "My Kinetic Rank",
  shareRank: (title: string | null) => (title ? `Kinetic Rank: ${title}` : "Kinetic Rank: climbing to Spark"),
  shareStreak: (current: number, best: number) =>
    `${current}-day check-in streak (best ${best}) on Mirra.`,
  shareNext: (title: string, left: number) => `${left} ${left === 1 ? "day" : "days"} to ${title}.`,
  shareFailed: "Couldn't open the share sheet.",
};

/**
 * s61 worst case on screen: title, ring caption, current tier + chip, five node names, the
 * longest perk line and the CTA. Numbers and `d` suffixes are not counted; the perk blurb is behind a tap.
 */
export const RANK_COPY: VisualCopy = [
  rankCopy.headerTitle,
  rankCopy.dayStreak,
  rankCopy.nextPerk,
  rankCopy.toNext(0, 0, "Spark"),
  "Spark",
  "Ember",
  "Forge",
  RANK_TITLE.rank_volt ?? "Volt",
  "Apex",
  RANK_PERK.rank_volt ?? "",
  rankCopy.cta,
];
