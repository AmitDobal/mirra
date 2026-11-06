/**
 * AMI-200 exercise library v2: ≥300 well-formed entries, metadata, alias uniqueness, search
 * ranking, filters, cursor paging, and `GET /v1/exercises` over HTTP (ETag / 304, 400s).
 *   npm run test:exercise-library -w @mirra/api
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  ExerciseListQuerySchema,
  ExerciseListResponseSchema,
  LIBRARY_EQUIPMENT_IDS,
  LibraryExerciseResponseSchema,
  muscleRoleOf,
  type ExerciseListQueryInput,
} from "@mirra/contracts";

import { createApp } from "../src/app";
import { EXERCISE_LIBRARY, EXERCISE_META } from "../src/data/exercises";
import type { MirraEnv } from "../src/env";
import { libraryIndex, listPage, normalize, searchIndex, searchLibrary } from "../src/lib/exercise-library";
import { createMemoryD1 } from "./lib/memory-d1";

let failures = 0;
const check = (ok: boolean, label: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures += 1;
};
const here = dirname(fileURLToPath(import.meta.url));

// ── Library integrity ──────────────────────────────────────────────────────
const lib = EXERCISE_LIBRARY;
check(lib.length >= 300, `library has ≥300 entries`, String(lib.length));
check(new Set(lib.map((e) => e.id)).size === lib.length, "ids unique");
const names = lib.map((e) => normalize(e.name));
check(new Set(names).size === lib.length, "names unique after normalize", names.filter((n, i) => names.indexOf(n) !== i).join(", "));
check(libraryIndex().collisions.length === 0, "no alias collisions across entries", libraryIndex().collisions.join("; "));
const equip = new Set<string>(LIBRARY_EQUIPMENT_IDS);
const bad: string[] = [];
for (const e of lib) {
  if (!/^[a-z0-9_]+$/.test(e.id)) bad.push(`${e.id} id`);
  if (!e.name.trim() || e.aliases.length === 0) bad.push(`${e.id} name/aliases`);
  if (e.muscles.reduce((s, m) => s + m.pct, 0) !== 100) bad.push(`${e.id} pct sum`);
  if (!e.muscles.some((m) => muscleRoleOf(m.pct) === "primary")) bad.push(`${e.id} no primary`);
  if (e.equipment.length === 0 || e.equipment.some((x) => !equip.has(x))) bad.push(`${e.id} equipment`);
  if (!e.movement || !e.level) bad.push(`${e.id} movement/level`);
  if (!e.cue || e.cue.length > 90 || !/[.!]$/.test(e.cue)) bad.push(`${e.id} cue`);
  if (e.scoring === "bodyweight" && e.bwFactor == null) bad.push(`${e.id} bwFactor`);
}
check(bad.length === 0, "every entry: id, name, aliases, pct=100, primary, equipment, movement, level, cue", bad.join("; "));
check(Object.keys(EXERCISE_META).every((id) => lib.some((e) => e.id === id)), "no orphan meta rows");
const dataDir = join(here, "../src/data/exercises");
for (const f of readdirSync(dataDir)) {
  const lines = readFileSync(join(dataDir, f), "utf8").split("\n").length;
  check(lines <= 300, `data/exercises/${f} ≤300 lines`, String(lines));
}
for (const id of ["bench_press", "back_squat", "deadlift", "pull_up", "push_up", "plank", "overhead_press", "lat_pulldown"]) {
  check(lib.some((e) => e.id === id), `stable id kept: ${id}`);
}
const detail = LibraryExerciseResponseSchema.safeParse({ ...lib[0], canonicalId: lib[0]!.id, muscles: [], bwFactor: null, ranked: true, source: "library" });
check(detail.success, "detail contract accepts AMI-200 metadata");

// ── Search ranking + filters (pure) ────────────────────────────────────────
const idx = searchIndex();
const q = (input: ExerciseListQueryInput) => ExerciseListQuerySchema.parse(input);
const top = (query: string, extra: ExerciseListQueryInput = {}) => searchLibrary(idx, query, q({ query, ...extra })).map((e) => e.id);
check(top("bench press")[0] === "bench_press", "\"bench press\" → bench_press first", top("bench press").slice(0, 3).join());
check(top("Barbell Bench Press")[0] === "bench_press", "exact name ranks first");
check(top("rdl")[0] === "romanian_deadlift", "alias abbreviation rdl → romanian_deadlift", top("rdl").slice(0, 2).join());
check(top("db press").includes("dumbbell_bench_press"), "\"db press\" expands to dumbbell");
check(top("benc").includes("bench_press"), "prefix while typing (\"benc\")");
check(top("lat pull dow").includes("lat_pulldown"), "compact match for split words (\"lat pull dow\")");
check(top("pulldown").every((id) => idx.docs.find((d) => d.entry.id === id)!.compact.some((c) => c.includes("pulldown"))), "token match is not fuzzy noise");
check(top("chest").length >= 20 && top("chest").slice(0, 10).every((id) => lib.find((e) => e.id === id)!.muscles.some((m) => m.id === "chest")),
  "muscle word search (\"chest\")");
check(top("zzqx").length === 0, "nonsense → no results");
const legs = top("", { muscle: "hamstrings" });
check(legs.length > 5 && legs.every((id) => lib.find((e) => e.id === id)!.muscles.some((m) => m.id === "hamstrings" && m.pct >= 30)),
  "muscle filter = primary mover", String(legs.length));
check(top("", { muscle: "legs" }).includes("back_squat") && !top("", { muscle: "legs" }).includes("bench_press"), "group filter (legs)");
const kb = top("", { equipment: "kettlebell" });
check(kb.length >= 10 && kb.every((id) => lib.find((e) => e.id === id)!.equipment.includes("kettlebell")), "equipment filter", String(kb.length));
check(top("squat", { equipment: "kettlebell,dumbbells" }).includes("goblet_squat"), "query + equipment any-of");
check(top("", { muscle: "chest" })[0] !== undefined && lib.find((e) => e.id === top("", { muscle: "chest" })[0])!.muscles[0]!.id === "chest",
  "no-query muscle list ranks ranked lifts, then involvement");
check(JSON.stringify(top("row")) === JSON.stringify(top("row")), "ranking deterministic");

// ── Paging ─────────────────────────────────────────────────────────────────
const all: string[] = [];
let cursor: string | undefined;
let pages = 0;
do {
  const p = listPage(idx, q({ limit: "50", ...(cursor ? { cursor } : {}) }));
  if ("error" in p) break;
  all.push(...p.body.items.map((i) => i.canonicalId));
  cursor = p.body.nextCursor ?? undefined;
  pages += 1;
} while (cursor && pages < 20);
check(all.length === lib.length && new Set(all).size === lib.length, "cursor walk covers every entry once", `${all.length} in ${pages} pages`);
const p1 = listPage(idx, q({ query: "press", limit: "5" }));
const bodyOk = !("error" in p1) && ExerciseListResponseSchema.safeParse(p1.body).success;
check(bodyOk, "page body matches ExerciseListResponseSchema");
if (!("error" in p1) && p1.body.nextCursor) {
  check("error" in listPage(idx, q({ query: "curl", cursor: p1.body.nextCursor })), "cursor from another query is rejected");
}
check("error" in listPage(idx, q({ cursor: "garbage" })), "garbage cursor rejected");
check(!ExerciseListQuerySchema.safeParse({ limit: "51" }).success, "limit > 50 rejected");
check(!ExerciseListQuerySchema.safeParse({ muscle: "wings" }).success, "unknown muscle rejected");

// ── HTTP ───────────────────────────────────────────────────────────────────
const run = async () => {
  const { d1 } = createMemoryD1();
  const app = createApp();
  const env = { DB: d1, ALLOW_DEV_USER_HEADER: "true", MIRRA_ENV: "local" } as unknown as MirraEnv;
  const get = (path: string, headers: Record<string, string> = {}) =>
    app.request(path, { headers: { "x-mirra-user-id": "ex-lib", ...headers } }, env);

  const r1 = await get("/v1/exercises?query=squat&limit=10");
  const etag = r1.headers.get("etag");
  const b1 = ExerciseListResponseSchema.safeParse(await r1.json());
  check(r1.status === 200 && b1.success && b1.data.items.length === 10 && !!b1.data.nextCursor, "GET /v1/exercises → 200 page", String(r1.status));
  check(!!etag && (r1.headers.get("cache-control") ?? "").includes("private"), "ETag + private Cache-Control", `${etag}`);
  const r304 = await get("/v1/exercises?query=squat&limit=10", { "if-none-match": etag ?? "" });
  check(r304.status === 304, "If-None-Match → 304", String(r304.status));
  if (b1.success && b1.data.nextCursor) {
    const r2 = await get(`/v1/exercises?query=squat&limit=10&cursor=${b1.data.nextCursor}`);
    const b2 = ExerciseListResponseSchema.parse(await r2.json());
    const overlap = b2.items.filter((i) => b1.data.items.some((x) => x.canonicalId === i.canonicalId));
    check(r2.status === 200 && overlap.length === 0 && r2.headers.get("etag") !== etag, "page 2: no overlap, new ETag");
  }
  check((await get("/v1/exercises?limit=500")).status === 400, "limit 500 → 400");
  check((await get("/v1/exercises?cursor=nope")).status === 400, "bad cursor → 400");
  const f = ExerciseListResponseSchema.parse(await (await get("/v1/exercises?muscle=chest&equipment=dumbbells&limit=50")).json());
  check(f.items.length > 3 && f.items.every((i) => i.equipment.includes("dumbbells") && i.muscles.some((m) => m.id === "chest" && m.role === "primary")),
    "muscle + equipment filters over HTTP", String(f.items.length));
  const d = LibraryExerciseResponseSchema.parse(await (await get("/v1/exercises/kettlebell_swing")).json());
  check(d.movement === "power" && d.level === "intermediate" && !!d.cue && d.bodyweight === false, "detail carries movement/level/cue/bodyweight");
  const unauth = await app.request("/v1/exercises", {}, { ...env, ALLOW_DEV_USER_HEADER: "false" } as unknown as MirraEnv);
  check(unauth.status === 401, "requires auth", String(unauth.status));
};

void run().then(() => {
  console.log(failures === 0 ? "\nPASS exercise-library" : `\n${failures} check(s) failed`);
  process.exit(failures === 0 ? 0 : 1);
});
