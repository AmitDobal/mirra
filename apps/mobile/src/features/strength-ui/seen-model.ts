/**
 * "Changed since last visit" for the strength badge pop and the Kinetic Rank node pulse
 * (spec §5). Levels are ordinal: overall tier step, or earned rank index. Pure, unit-tested.
 */

/** Stored level → number. Missing, garbage or negative → null (first visit). */
export const parseSeen = (raw: string | null | undefined): number | null => {
  if (raw === null || raw === undefined || raw.trim() === "") return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? n : null;
};

/** Pop only on a real climb: never on a first visit, an unranked state or a drop. */
export const shouldPop = (seen: number | null, current: number | null): boolean =>
  seen !== null && current !== null && current > seen;
