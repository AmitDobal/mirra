import type { LibraryExerciseResponse, MuscleId } from "@mirra/contracts";
import { ExerciseListQuerySchema, ExercisePatternSchema, ExerciseScoringSchema } from "@mirra/contracts";
import { Hono } from "hono";

import { createDb } from "../db";
import type { MirraEnv } from "../env";
import { libraryEntry, libraryResponse, listPage, searchIndex, withRoles } from "../lib/exercise-library";
import { notFound, validationError } from "../lib/errors";
import { parseJson } from "../lib/json";
import type { AuthVars } from "../middleware/auth";
import { requireAuth } from "../middleware/auth";
import { loadTagEntry } from "../services/exercise-resolve";

export const exerciseRoutes = new Hono<{
  Bindings: MirraEnv;
  Variables: AuthVars;
}>();

/** Library list: auth-scoped but identical for every user, so private caching is safe. */
const LIST_CACHE = "private, max-age=300, stale-while-revalidate=86400";

/**
 * AMI-200 `GET /v1/exercises?query=&muscle=&equipment=&pattern=&level=&cursor=&limit=`.
 * Server-side search + filters over the static library, offset cursors signed by the query
 * and library version, weak ETag (304 on If-None-Match).
 */
exerciseRoutes.get("/v1/exercises", requireAuth, (c) => {
  const parsed = ExerciseListQuerySchema.safeParse(c.req.query());
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw validationError(`${first?.path.join(".") || "query"}: ${first?.message ?? "Invalid"}`);
  }
  const index = searchIndex();
  const page = listPage(index, parsed.data);
  if ("error" in page) throw validationError("Invalid cursor");
  const etag = `W/"ex-${index.version}-${page.sig}-${page.offset}-${parsed.data.limit}"`;
  c.header("ETag", etag);
  c.header("Cache-Control", LIST_CACHE);
  c.header("Vary", "Authorization, Cookie");
  if (c.req.header("If-None-Match") === etag) return c.body(null, 304);
  return c.json(page.body);
});

const titleCase = (s: string): string => s.replace(/\b[a-z]/g, (c) => c.toUpperCase());

/** Library entry (no standards numbers), or a cached `tag:*` entry for an AI-tagged lift. */
exerciseRoutes.get("/v1/exercises/:canonicalId", requireAuth, async (c) => {
  const id = c.req.param("canonicalId").trim();
  const entry = libraryEntry(id);
  if (entry) return c.json(libraryResponse(entry));

  const row = await loadTagEntry(createDb(c.env.DB), id);
  if (!row) throw notFound("Exercise not found");
  const body: LibraryExerciseResponse = {
    canonicalId: row.canonicalId,
    name: titleCase(row.normalizedName),
    aliases: [],
    equipment: [],
    pattern: ExercisePatternSchema.catch("core").parse(row.pattern),
    muscles: withRoles(parseJson<{ id: MuscleId; pct: number }[]>(row.musclesJson, [])),
    scoring: ExerciseScoringSchema.catch("reps").parse(row.scoring),
    bwFactor: null,
    ranked: false,
    loadPerHand: false,
    source: row.source === "ai" ? "ai" : "heuristic",
  };
  return c.json(body);
});
