import { RANK_PERK, RANK_TITLE, RANK_UNLOCK_COPY, rankCopy } from "@/content/rank";
import type { BadgeDefinition, BadgesResponse } from "@/lib/api/badges";

export type RankIcon = "bolt" | "flame" | "forge" | "volt" | "apex";

export type RankVisual = {
  readonly icon: RankIcon;
  readonly blurb: string;
};

const ICONS: Record<string, RankIcon> = {
  rank_spark: "bolt",
  rank_ember: "flame",
  rank_forge: "forge",
  rank_volt: "volt",
  rank_apex: "apex",
};

export const rankVisualFor = (id: string): RankVisual => ({
  icon: ICONS[id] ?? "bolt",
  blurb: RANK_UNLOCK_COPY[id] ?? RANK_UNLOCK_COPY.rank_spark,
});

/** Display title (D1: `rank_volt` shows as Surge). Ids and server titles are untouched. */
export const rankTitle = (def: Pick<BadgeDefinition, "id" | "title">): string => RANK_TITLE[def.id] ?? def.title;

export const titleForRank = (defs: readonly BadgeDefinition[], id: string | null): string | null => {
  if (!id) return null;
  const def = defs.find((d) => d.id === id);
  return def ? rankTitle(def) : null;
};

export const unlockedSet = (unlocked: readonly { badgeId: string }[]): Set<string> =>
  new Set(unlocked.map((u) => u.badgeId));

const byTier = (defs: readonly BadgeDefinition[]) => [...defs].sort((a, b) => a.tier - b.tier);

/**
 * Highest tier the server has awarded (`user_badges`). The server's unlocked set is the source
 * of truth (AMI-171): `bestStreak` can cross a threshold without a badge row (the award is
 * best-effort and only retried on the next streak write), so tiers never derive from it.
 */
export const earnedRankId = (defs: readonly BadgeDefinition[], unlocked: ReadonlySet<string>): string | null =>
  byTier(defs).filter((d) => unlocked.has(d.id)).at(-1)?.id ?? null;

/**
 * S33 row states, from the server's unlocked set: every awarded tier is `unlocked`; the first
 * tier not yet awarded is `active` (the one being worked through), the next one `progress`,
 * the rest `locked`. When every tier is unlocked the top one stays `active`.
 */
export type TierState = "unlocked" | "active" | "progress" | "locked";

export type LadderRow = {
  readonly def: BadgeDefinition;
  readonly state: TierState;
  /** Highest tier on the ladder (Apex). */
  readonly isTop: boolean;
};

export const ladderRows = (defs: readonly BadgeDefinition[], unlocked: ReadonlySet<string>): LadderRow[] => {
  const sorted = byTier(defs);
  const open = sorted.filter((d) => !unlocked.has(d.id)).map((d) => d.id);
  return sorted.map((def, i) => {
    const isTop = i === sorted.length - 1;
    let state: TierState = "locked";
    if (open.length === 0) state = isTop ? "active" : "unlocked";
    else if (unlocked.has(def.id)) state = "unlocked";
    else if (def.id === open[0]) state = "active";
    else if (def.id === open[1]) state = "progress";
    return { def, state, isTop };
  });
};

/** Tier being worked through (first not yet awarded), or null when the ladder is complete. */
export const activeTier = (defs: readonly BadgeDefinition[], unlocked: ReadonlySet<string>) => {
  const sorted = byTier(defs);
  const i = sorted.findIndex((d) => !unlocked.has(d.id));
  if (i === -1) return null;
  return { def: sorted[i], index: i, clearedDay: i > 0 ? sorted[i - 1].thresholdDays : 0 };
};

/** S40 Today rank chip: earned title, or the locked first tier with progress ("Spark 3/7"). */
export type RankChipModel = { readonly label: string; readonly locked: boolean; readonly icon: RankIcon };

export const rankChipModel = (data: BadgesResponse | null): RankChipModel | null => {
  if (!data || data.definitions.length === 0) return null;
  const earned = earnedRankId(data.definitions, unlockedSet(data.unlocked));
  const title = titleForRank(data.definitions, earned);
  if (title && earned) return { label: title, locked: false, icon: rankVisualFor(earned).icon };
  const first = byTier(data.definitions)[0];
  const best = Math.min(data.bestStreak, first.thresholdDays);
  return { label: `${rankTitle(first)} ${best}/${first.thresholdDays}`, locked: true, icon: "bolt" };
};

/** Plain-text share message: earned rank, streak, next tier. */
export const rankShareMessage = (input: {
  readonly currentTitle: string | null;
  readonly streak: number;
  readonly bestStreak: number;
  readonly next: { readonly title: string; readonly thresholdDays: number } | null;
}): string => {
  const lines = [rankCopy.shareRank(input.currentTitle), rankCopy.shareStreak(input.streak, input.bestStreak)];
  if (input.next) {
    const left = Math.max(0, input.next.thresholdDays - input.bestStreak);
    if (left > 0) lines.push(rankCopy.shareNext(input.next.title, left));
  }
  return lines.join("\n");
};

/** s61 path node: earned (check), your current tier (lime ring + glyph), or locked. */
export type NodeState = "done" | "current" | "locked";

export type RankNode = {
  readonly id: string;
  readonly title: string;
  readonly days: number;
  readonly state: NodeState;
  readonly icon: RankIcon;
};

export type RankScreenView = {
  /** Highest earned title, or "Unranked". */
  readonly title: string;
  /** "12/30 to Forge", or "Top rank" once every tier is earned. */
  readonly chip: string;
  /** Ring fill 0..100: current streak toward the next tier's threshold. */
  readonly ringPct: number;
  readonly nodes: readonly RankNode[];
  /** Next tier's perk (the top tier's once complete). Null with no definitions. */
  readonly perk: { readonly line: string; readonly blurb: string } | null;
  /** 0 = nothing earned, n = tier n earned (drives the once-per-unlock pulse). */
  readonly earnedLevel: number;
};

/**
 * s61 model. Tiers come from the server's unlocked set (AMI-171). The award fires when the best
 * streak crosses a threshold, and the best only moves while the current streak climbs, so the
 * days still needed for the next tier are measured on the current streak.
 */
export const rankScreenView = (
  defs: readonly BadgeDefinition[],
  unlocked: ReadonlySet<string>,
  currentStreak: number,
): RankScreenView => {
  const sorted = byTier(defs);
  const earnedId = earnedRankId(sorted, unlocked);
  const earnedIndex = earnedId ? sorted.findIndex((d) => d.id === earnedId) : -1;
  const active = activeTier(sorted, unlocked);
  const streak = Math.max(0, Math.floor(currentStreak));
  const nodes = sorted.map((d, i): RankNode => ({
    id: d.id,
    title: rankTitle(d),
    days: d.thresholdDays,
    state: i === earnedIndex ? "current" : unlocked.has(d.id) ? "done" : "locked",
    icon: rankVisualFor(d.id).icon,
  }));
  const perkDef = active?.def ?? sorted.at(-1) ?? null;
  const need = active?.def.thresholdDays ?? 0;
  const have = Math.min(streak, need);
  return {
    title: earnedId ? rankTitle(sorted[earnedIndex]) : rankCopy.unranked,
    chip: active ? rankCopy.toNext(have, need, rankTitle(active.def)) : rankCopy.topRank,
    ringPct: active ? (need > 0 ? Math.round((have / need) * 100) : 0) : 100,
    nodes,
    perk: perkDef
      ? {
          line: RANK_PERK[perkDef.id] ?? rankTitle(perkDef),
          blurb: RANK_UNLOCK_COPY[perkDef.id] ?? RANK_UNLOCK_COPY.rank_spark ?? "",
        }
      : null,
    earnedLevel: earnedIndex + 1,
  };
};
