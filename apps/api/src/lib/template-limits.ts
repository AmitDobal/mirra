/**
 * AMI-236 workout template limits. Code + env only (no DB row); vendored into the admin console
 * (`mirra-web/apps/admin`, `scripts/sync-product-schema.mjs` LIB_FILES) for the config page.
 * Field bounds (sets, reps, rest, note, name) are enforced by Zod in `@mirra/contracts`.
 */
export const TEMPLATE_LIMITS = {
  /** Templates per user. Env `TEMPLATES_MAX_PER_USER` overrides. */
  maxTemplatesPerUser: 50,
  maxExercisesPerTemplate: 20,
  maxNameLength: 60,
  maxNoteLength: 200,
  maxSets: 10,
  /** Reps 1–50; seconds 5–300 for catalog lifts with `scoring: "time"`. */
  repsMin: 1,
  repsMax: 50,
  secondsMin: 5,
  secondsMax: 300,
  restMaxSec: 600,
  defaultRestSec: 90,
  /** `Content-Length` cap on `/v1/templates*` bodies. */
  maxBodyBytes: 16 * 1024,
  /** Writes (create, update, duplicate, from-session, delete) per user per window. */
  writesPerWindow: 60,
  writeWindowMs: 60 * 60 * 1000,
} as const;

/** Live per-user cap: env override (positive integer) else the default. */
export const templatesMaxPerUser = (env: { TEMPLATES_MAX_PER_USER?: string }): number => {
  const n = Number.parseInt(env.TEMPLATES_MAX_PER_USER ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : TEMPLATE_LIMITS.maxTemplatesPerUser;
};
