# Workout templates, "My workouts" (AMI-236)

**Status:** T1 built on `feat/ami-236-templates-api` (API + contracts) and
`feat/ami-236-admin-templates` (mirra-web admin). See "Build notes (T1)" at the end. **Owner request:** 2026-12-03.
**Related:** `ai-paywall.md` (hard AI paywall, `withAiCredits`, dedupe 0025), `d1-schema.md`,
`account-deletion.md`, `admin-ops.md`, `integrations.md`, `exercise-hub-today-ux.md`.

Users keep their own workouts next to the weekly plan. They can:

- create a template by hand: name, then exercises from the catalog with sets, rep range, rest and an optional note
- edit, duplicate or delete a template
- start a live workout from a template
- save a finished workout as a template
- ask the coach to draft one. This is Pro only, costs credits and runs only on an explicit tap. It returns a draft, and the user saves it.

## 1. What changed vs the designer's assumed contract

The designer assumed `template {id, name, exercises:[{exerciseId, sets, repsMin, repsMax, restSec, note?}], source: manual|ai, createdAt, updatedAt}`, plus CRUD, `POST /v1/templates/ai` and start-from-template. The changes:

| # | Change | Why |
| --- | --- | --- |
| 1 | `source` adds `session` (saved from a finished workout) | Different empty states and badges in the list. Admin sees where templates come from. |
| 2 | Each exercise row gets a server `id` (`tx_…`), plus a catalog `name`, `scoring` and a `missing` flag (read-only) | `id` gives stable React keys and HUD identity, and the same lift can appear twice. `name` means the app needs no second catalog fetch. `missing` covers a lift removed from the catalog. |
| 3 | Template adds `version`, `exerciseCount`, `timesUsed` and `lastUsedAt` | `version` gives optimistic concurrency (two devices). `lastUsedAt` gives the "Recent" sort and admin stats. |
| 4 | `PUT /v1/templates/:id` (full replace with `version`), not PATCH | The editor always holds the whole template, so one code path covers reorder, add and remove. |
| 5 | Start uses the existing `POST /v1/workouts/sessions` with `{ templateId }`. There is no `/start` route. | The HUD already opens its session in the background with this call (`openSession`). See §5. |
| 6 | `POST /v1/templates/from-session` and `POST /v1/templates/:id/duplicate` added | Save-as-template and duplicate run on the server, so limits and ids stay in one place. |
| 7 | `POST /v1/templates/ai` returns `{ draft, generator, adjusted }` and saves nothing. The user saves with `POST /v1/templates { source: "ai" }`. | The draft is reviewed and edited before save. A draft the user throws away leaves no rows. |
| 8 | Timestamps are epoch **ms** integers | Same as every other Mirra response (`msToUnix` returns ms). |
| 9 | For catalog lifts with `scoring: "time"` (plank, carries), `repsMin` / `repsMax` mean **seconds** | The catalog already has time lifts. The app shows "30–45 s" for them. |

## 2. Data model: migration `0026_workout_templates.sql`

```sql
-- AMI-236: user workout templates ("My workouts"). Additive only.
-- FK cascade: account deletion (DELETE users) removes templates; sessions keep a title snapshot.
CREATE TABLE workout_templates (
  id text PRIMARY KEY NOT NULL,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  source text NOT NULL DEFAULT 'manual',          -- manual | ai | session
  exercises_json text NOT NULL,                    -- StoredTemplateExercise[] (1..20)
  exercise_count integer NOT NULL,
  version integer NOT NULL DEFAULT 1,
  client_key text,                                 -- Idempotency-Key of the creating request
  times_used integer NOT NULL DEFAULT 0,
  last_used_at integer,
  created_at integer NOT NULL DEFAULT (unixepoch() * 1000),
  updated_at integer NOT NULL DEFAULT (unixepoch() * 1000)
);
--> statement-breakpoint
CREATE INDEX workout_templates_user_updated_idx ON workout_templates (user_id, updated_at);
--> statement-breakpoint
CREATE UNIQUE INDEX workout_templates_user_client_key_uq
  ON workout_templates (user_id, client_key) WHERE client_key IS NOT NULL;
--> statement-breakpoint
-- Start-from-template: a session can point at a template instead of a plan workout.
ALTER TABLE workout_sessions ADD COLUMN template_id text REFERENCES workout_templates(id) ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE workout_sessions ADD COLUMN title text;   -- snapshot; survives template edit / delete
--> statement-breakpoint
CREATE INDEX workout_sessions_template_idx ON workout_sessions (template_id);
```

SQLite allows `ADD COLUMN ... REFERENCES` when the column default is NULL, which it is here. The child index keeps `ON DELETE SET NULL` cheap. Add `_journal.json` entry idx 25.

Stored exercise row (`exercises_json`):
`{ id: "tx_<nanoid>", exerciseId: "bench_press", name: "Barbell Bench Press", sets, repsMin, repsMax, restSec, note: string|null }`.
`name` is a snapshot. On read it is replaced by the current catalog name when the id still exists.

**Drizzle:** new `db/schema/templates.ts` holds `workoutTemplates`, with the index, plus the partial unique index through `uniqueIndex(...).on(t.userId, t.clientKey).where(sql\`client_key IS NOT NULL\`)`. Add `templateId` and `title` to `workoutSessions` in `activity.ts`, and export from `schema/index.ts`. The admin repo picks these up through `pnpm sync:schema`.

### JSON column vs child table: JSON

- A template is always read and written whole, and it is small: at most 20 rows of about 120 bytes.
- No query ever filters by an exercise inside a template. History and strength read `set_logs`, not templates.
- One row means one statement per write. That gives atomic replace and reorder with no batch, no orphan rows and no sort-order bookkeeping. D1 has no interactive transactions.
- There is nothing to FK to: the catalog is static code (`lib/exercise-library`), not a table, so a child table gains no integrity.
- The cost: no SQL "which templates use X". If that is ever needed, it is a JSON scan over at most 50 rows per user, done offline.

## 3. Limits (`apps/api/src/lib/template-limits.ts`, vendored into admin)

| Limit | Value | Enforced |
| --- | --- | --- |
| Templates per user | 50 (env `TEMPLATES_MAX_PER_USER` overrides) | Atomic `INSERT … SELECT … WHERE (SELECT count(*) …) < ?`. On failure: `409 limit_reached { limit, kind: "templates" }`. |
| Exercises per template | 1–20 | Zod |
| Name | 1–60 chars, trimmed, no control chars. Duplicate names are allowed. | Zod |
| Exercise note | ≤ 200 chars, trimmed | Zod |
| Sets | 1–10 | Zod |
| Reps | 1–50 with `repsMin ≤ repsMax`. Seconds 5–300 for `scoring: "time"`. | Zod (1–300) plus a service check against catalog `scoring` |
| Rest | 0–600 s, default 90 | Zod |
| `exerciseId` | Must be a library id (`libraryEntry(id)`). One exception: an unknown id is kept on PUT only when it is carried over unchanged (same row `id` and `exerciseId`) from the stored version (see §9). | Service: `400 validation_error { unknownExerciseIds }` |
| Body size | ≤ 16 KB (`Content-Length` check on `/v1/templates*`) | Route |
| Writes (create, update, duplicate, from-session, delete) | 60 per hour per user (`hitRateLimit` key `tpl_write:<userId>`) | `429 rate_limited` |

New `ApiErrorCode` `limit_reached`, 409, with details `{ limit, kind }`.

## 4. Endpoints (Zod in `packages/contracts/src/templates.ts`)

Every route uses `requireAuth`. Every query filters by `user_id`. Another user's id returns 404, never 403.
Manual templates are open to **all** users, free and Pro. Only `/ai` is Pro (see open question 1).

| Method + path | Body | Response |
| --- | --- | --- |
| `GET /v1/templates` | – | `200 { items: WorkoutTemplate[], limits: { maxTemplates, maxExercises } }`. Sorted by `updated_at` desc. No pagination: the cap is 50, about 60 KB worst case. |
| `GET /v1/templates/:id` | – | `200 WorkoutTemplate` / 404 |
| `POST /v1/templates` | `CreateTemplateBody`. The `Idempotency-Key` header is optional. | `201 WorkoutTemplate`. A replayed key returns `200` and the existing row. |
| `PUT /v1/templates/:id` | `UpdateTemplateBody` (includes `version`) | `200 WorkoutTemplate` with `version + 1`. A stale version returns `409 conflict`. |
| `DELETE /v1/templates/:id` | – | `200 { ok: true }`. Deleting again returns 404, and the app treats that as done. |
| `POST /v1/templates/:id/duplicate` | `{ name? }` + `Idempotency-Key` | `201 WorkoutTemplate`. Name defaults to "`<name>` (copy)", trimmed to 60. Source is kept. |
| `POST /v1/templates/from-session` | `{ sessionId, name? }` + `Idempotency-Key` | `201 { template, skipped: string[] }` |
| `POST /v1/templates/ai` | `AiTemplateBody` + `Idempotency-Key` | `200 { draft, generator, adjusted }` (§7) |
| `POST /v1/workouts/sessions` (changed) | `{ workoutId }` **or** `{ templateId }` | `201 WorkoutSessionResponse` + `templateId`, `title` |

```ts
const TemplateNameSchema = z.string().trim().min(1).max(60).regex(/^[^\p{Cc}]+$/u);
export const TemplateSourceSchema = z.enum(["manual", "ai", "session"]);

export const TemplateExerciseInputSchema = z.object({
  id: z.string().max(40).optional(),            // existing row id on PUT; server assigns when absent
  exerciseId: z.string().trim().min(1).max(80),
  sets: z.number().int().min(1).max(10),
  repsMin: z.number().int().min(1).max(300),
  repsMax: z.number().int().min(1).max(300),
  restSec: z.number().int().min(0).max(600).default(90),
  note: z.string().trim().max(200).nullable().optional(),
}).refine((e) => e.repsMin <= e.repsMax, { message: "repsMin must be ≤ repsMax" });

const ExercisesSchema = z.array(TemplateExerciseInputSchema).min(1).max(20);
export const CreateTemplateBodySchema = z.object({
  name: TemplateNameSchema, exercises: ExercisesSchema, source: TemplateSourceSchema.default("manual"),
});
export const UpdateTemplateBodySchema = z.object({
  name: TemplateNameSchema, exercises: ExercisesSchema, version: z.number().int().min(1),
});

export const TemplateExerciseSchema = z.object({
  id: z.string(), exerciseId: z.string(), name: z.string(),
  sets: z.number().int(), repsMin: z.number().int(), repsMax: z.number().int(), restSec: z.number().int(),
  note: z.string().nullable(), scoring: ExerciseScoringSchema, missing: z.boolean(),
});
export const WorkoutTemplateSchema = z.object({
  id: z.string(), name: z.string(), source: TemplateSourceSchema,
  exercises: z.array(TemplateExerciseSchema), exerciseCount: z.number().int(), version: z.number().int(),
  timesUsed: z.number().int(), lastUsedAt: z.number().int().nullable(),
  createdAt: z.number().int(), updatedAt: z.number().int(),
});
export const TemplateListResponseSchema = z.object({
  items: z.array(WorkoutTemplateSchema),
  limits: z.object({ maxTemplates: z.number().int(), maxExercises: z.number().int() }),
});
export const TemplateFromSessionBodySchema = z.object({ sessionId: z.string().min(1), name: TemplateNameSchema.optional() });
export const DuplicateTemplateBodySchema = z.object({ name: TemplateNameSchema.optional() });

// workouts.ts: exactly one of the two (old builds keep sending workoutId)
export const CreateWorkoutSessionBodySchema = z.object({
  workoutId: z.string().min(1).optional(), templateId: z.string().min(1).optional(),
}).refine((b) => Boolean(b.workoutId) !== Boolean(b.templateId), { message: "Send workoutId or templateId" });
// WorkoutSessionResponseSchema gains: templateId: z.string().nullable().optional(), title: z.string().nullable().optional()
```

`source: "ai"` on create is a **label**. Anyone can send it, and nothing is unlocked by it. Admin "AI template usage" comes from the AI usage tables (`template_gen`), not from this column.

Shared pure helper `templateToPlanWorkout(t)` in contracts, used by the app and by tests, returns the `PlanWorkout` shape the HUD already takes:
`{ id: "tpl:<id>", title: name, durationMin: est, exercises: [{ id: row.id, name, targetSets: sets, targetReps: "8-12" | "8" | "30-45s", restSec, canonicalId: exerciseId }] }`.
`est` = Σ sets × (40 s + rest) / 60, rounded to 5 min.

## 5. Start from template

**Today's live workout.** `useWorkoutStore.start(workout: PlanWorkout)` renders the HUD at once. `openSession(workoutId)` then opens the session in the background, through the API with an 8 s timeout, falling back to local SQLite. Sets go to `POST /v1/workouts/sessions/:id/sets` with `exerciseId = PlanExercise.id`. Complete runs attendance, nutrition rollup, strength recompute and goal refresh.

**With templates:**

1. The app maps the cached template through `templateToPlanWorkout` and calls `start()`. The HUD needs no change.
2. `openSession` takes `{ workoutId } | { templateId }`. The server checks ownership (404 otherwise) and inserts `workout_sessions { workout_id: null, template_id, title: name }`. In the same batch it runs `UPDATE workout_templates SET times_used = times_used + 1, last_used_at = now`.
3. Set logs are unchanged. `exerciseId` is the template row id, which does not join `workout_exercises`, so strength recompute falls back to `resolveExerciseNames` on the catalog name. The name is an exact library name, so it always resolves. No `LogSetBody` change.
4. Offline: the local SQLite session starts with `workoutId: null`, which is already allowed. It behaves exactly like an offline plan session today.
5. Completing a template session uses the same `completeSession`, so every side effect runs.

**Rule vs the weekly plan (simplest correct):** a template session never changes the plan. Any completed session on a local date counts as that day's workout done. That is already true: attendance `workoutDone`, `personal-context.completedToday`, Today's flame, the missed-day check and streaks are all **day-level** and ignore which workout ran. So:

- a template on a planned lift day: today shows done. The planned workout is not moved or replaced. It is simply skipped.
- a template on a rest day: the day becomes active and counts toward the streak. The plan is untouched.

No "replace today" step and no plan writes. Plan chat and rebuild keep seeing the plan as it is.

**Read paths to patch so titles show:**

- `workout-stats.loadSessionStats`: `title = workouts.title ?? workout_sessions.title`
- `day-history.loadDayHistory`: `doneWorkout` title falls back to the session `title`

Old builds read `title: string | null` already, so they show it too.

## 6. Save a finished workout as a template

`POST /v1/templates/from-session { sessionId, name? }`:

- The session must be owned and ended. Otherwise 404, or 400 "Finish the workout first".
- Group the session's completed `set_logs` by `canonical_id ?? normalized exercise_name`, ordered by first `logged_at`.
- For each group:
  - Resolve `exerciseId`: a library `canonical_id`, else `matchExerciseName(name)`. A `tag:*` id or no match goes into `skipped[]` by name. The catalog-only rule is open question 3.
  - `sets` = completed sets, clamped to 1–10.
  - When the set joins a plan `workout_exercises` row, take `targetReps` (parsed range) and `rest_sec` from it.
  - Otherwise use min/max logged reps, clamped, and rest 90.
- Name defaults to the session title, else the plan workout title, else "Workout <Mon 3 Dec>".
- Zero resolvable exercises returns 400 "Nothing in this workout can be saved as a template".
- Cap and `Idempotency-Key` work as on create. `source: "session"`.
- A local-only offline session has no server row. The app hides "Save as template" until the session id is an API id.

## 7. AI template (`POST /v1/templates/ai`)

**Gate order:** `requireAuth`, then `requireAiAccess(db, userId, "template_gen")` (`403 pro_required`, paywall), then Zod, then `withAiDedupe`, then `withAiCredits({ feature: "template_gen", paid: provider === "openai", wasPaid: r => r.generator === "openai" })`, then the generator. All three paywall layers apply: L3 `canSpend` sits inside the OpenAI adapter, as in the plan generator.

**Request** (`AiTemplateBodySchema`). Every field is optional and defaults to `preferences`:

```ts
{ focus?: TemplateFocus[] (≤4; full_body|upper|lower|push|pull|legs|core|chest|back|shoulders|arms|glutes),
  durationMin?: 15..120 (default prefs.sessionMinutes),
  equipment?: LibraryEquipmentId[] (default prefs.equipment + trainingLocation),
  experience?: beginner|intermediate|advanced (default prefs.experience),
  goal?: strength|muscle|fat_loss|general (default prefs.primaryGoal),
  daysPerWeek?: 1..7 (volume hint only; default trainDays.length),
  avoid?: string ≤200 (injuries / "no overhead"), avoidExerciseIds?: string[] ≤20,
  request?: string ≤200 (free text, "quick hotel-room leg day") }
```

**Port + adapters** (integrations rule): `ports/template-generator.ts` (`TemplateGenerator.generate(input): Promise<TemplateDraftResult>`), `adapters/openai-template-generator.ts`, `adapters/heuristic-template-generator.ts`, and the factory `lib/template-generator.ts` (`getTemplateGenerator(env, { db, userId, forceHeuristic })`, switch on `AI_PROVIDER`). The route never touches OpenAI.

**Candidates first.** The server filters the library before any call:

- equipment fits (`entry.equipment ⊆ user kit ∪ bodyweight`)
- level ≤ experience
- not in `avoidExerciseIds`
- name and aliases do not hit `avoid` keyword rules (knee → drop deep knee-flexion lunges and jumps, shoulder → drop overhead press, and so on, in a small keyword table)

The filtered list is ranked by focus-muscle match and capped at **80**: `{ id, name, movement, primaryMuscle }`, about 1.5 k input tokens.

**OpenAI call:**

- Structured output. JSON schema: `{ name ≤60, exercises: [{ exerciseId: enum(candidateIds), sets, repsMin, repsMax, restSec, note ≤120 }] (3..12) }`.
- `request` and `avoid` go in as quoted JSON data, never as instructions.
- `maxOutputTokens: 900` (`AI_CALL_CONFIG.template_gen`, model `OPENAI_MODEL_TEMPLATE_GEN` → `OPENAI_MODEL`), temperature 0.4.

**Validation (always, both adapters):**

1. Zod-parse the output.
2. An id not in the candidates is replaced by the best unused candidate with the same primary muscle. If there is none, the row is dropped. `adjusted` counts both.
3. Clamp sets, reps and rest to §3, and convert reps to seconds for time lifts.
4. Strip control characters from name and notes. Name fallback: "Upper body · 45 min".
5. Fewer than 3 valid rows: discard and use the heuristic draft (`generator: "heuristic"`, hold released, no charge).

**Heuristic fallback.** Deterministic, $0. It runs when the provider is down, there is no key, `canSpend` is false, or the output is invalid:

- Order by focus pattern: compound first, one per movement (squat/hinge/push/pull/core), then isolation for the focus muscles.
- Count = clamp(round(duration / 8), 4, 8).
- Sets and reps by goal: strength 5 × 3–5, rest 150. Muscle 3–4 × 8–12, rest 90. Fat loss 3 × 12–15, rest 60. General 3 × 8–12, rest 75.

**Response:** `{ draft: { name, source: "ai", exercises: TemplateExercise[] (temp ids, missing false) }, generator: "openai" | "heuristic", adjusted }`. Nothing is written except dedupe, credits and usage rows.

**Cost and caps.** Add to the tables in `lib/ai-quotas.ts`, `lib/ai-credits.ts`, `lib/ai/feature-config.ts` and `env.ts`:

| Feature | Credits | Pro daily calls | Pro monthly action cap | Free | Max output tokens |
| --- | --- | --- | --- | --- | --- |
| `template_gen` | **2** | 20 | 60 | 0 / 403 | 900 |

`ai-budget.dailyUsed` needs a `template_gen` case. About $0.001 per call on gpt-4o-mini (1.8 k in, 0.6 k out).

**Dedupe:** feature `template_gen`. Key = `Idempotency-Key` (the app sends `tpl-ai:<uuid per tap>`), else a body hash with `stateToken = preferences.updated_at`, because the defaults come from prefs. A retry replays within 60 s. A duplicate while the first is running gets 409. "Try again" in the app is a new tap with a new key, and it is charged on purpose.

## 8. Abuse and cost

- **Spam creation:** 50-template cap (atomic), 60 writes per hour, Zod bounds, 16 KB body, and `client_key` dedupe for double taps. The worst case is about 50 × 4 KB = 200 KB per user in D1.
- **Huge payloads:** rejected by `Content-Length` before parse. Zod caps every array and string.
- **AI loops:** Pro only. Dedupe, 20 per day, 60 per month, 2 credits each, the monthly token soft cap and the USD cap all apply. The app never calls `/ai` on mount or focus, only from the Generate button. Every call is logged in `ai_usage_events` with feature `template_gen`.
- **Prompt injection via `request` / `avoid`:** 200 chars each, passed as data, output limited to the candidate enum and validated. The worst outcome is an odd but valid template.
- **Enumeration:** ids are random and every query is scoped by `user_id`, so another user's id returns 404.

## 9. What can break (break-proof)

| Case | Expected | Test |
| --- | --- | --- |
| Free user: CRUD, start, from-session | All allowed (no AI) | `test:templates` |
| Free / expired / refunded user calls `/ai` | `403 pro_required`, zero provider calls, no reserve | `test:templates` (+ add row to `test:ai-paywall` matrix) |
| Trial / active / grace calls `/ai` | Draft, 2 credits settled | `test:templates` |
| Pro lapses after saving AI templates | Templates stay usable and editable (manual features) | `test:templates` |
| No templates | `items: []`, limits returned | `test:templates` |
| At 50 templates: create / duplicate / from-session | `409 limit_reached`; 2 concurrent creates at 49 → exactly one wins | `test:templates` (parallel requests) |
| 20 exercises / 21 exercises / 0 exercises | 201 / 400 / 400 | `test:templates` |
| Bad bounds: reps 0, repsMin > repsMax, rest 601, name 61, control chars, 17 KB body | 400 | `test:templates` |
| Unknown `exerciseId` on create | `400 { unknownExerciseIds }` | `test:templates` |
| Catalog later drops an id (stub `libraryEntry`) | Read: `missing: true`, snapshot name. PUT keeping that row unchanged: OK. Changing it to another unknown id: 400. Start: HUD shows snapshot name, sets log, strength skips the unresolved lift. | `test:templates` |
| Duplicate submit (same `Idempotency-Key`) on create, duplicate, from-session | One row; second returns same template (200) | `test:templates` |
| Duplicate `/ai` tap | Replay, charged once; parallel → 409 | `test:templates` |
| Stale `version` on PUT (two devices) | 409; app refetches | `test:templates` |
| Edit or delete a template mid-session | Session keeps `title`; delete sets `template_id` NULL; complete still works | `test:templates` |
| Another user's template id (GET, PUT, DELETE, start) | 404 | `test:templates` |
| Start with both / neither `workoutId` and `templateId` | 400; old `{ workoutId }` body unchanged | `test:templates` + existing `test:workout-edit` |
| Template session completed on a planned day / rest day | Attendance `workoutDone`; plan rows unchanged; history and day title = template name | `test:templates` |
| from-session: not ended / not owned / only custom `tag:*` lifts / mixed | 400 / 404 / 400 / 201 with `skipped` | `test:templates` |
| AI provider down / invalid JSON / ids outside candidates | Heuristic draft or replaced rows, `adjusted > 0`, hold released when heuristic | `test:templates` (stubbed fetch) |
| AI with empty candidate set (no kit plus avoid everything) | Bodyweight fallback list; never an empty draft | `test:templates` |
| Account deletion | `workout_templates` rows gone (cascade) | `test:account-delete` (add assertion) |
| Offline create or edit (mobile) | Save disabled with "You're offline" copy; the draft stays on screen. No outbox in v1. | mobile `template-editor-model.test.ts` |
| Offline start | Local SQLite session (`workoutId: null`), same as a plan session today | mobile `workout-persist` test |
| Old app builds | They never call `/v1/templates*`; session start body unchanged; history shows template sessions with a title | `test:templates` (old body), contract type check |
| Rate limit: 61st write in an hour | 429 | `test:templates` |

**Existing flows touched:** session start (`routes/workouts.ts`), history list and summary titles (`workout-stats`), day history (`day-history`), strength recompute (name fallback only, unchanged code), AI credits tables, the paywall endpoint matrix, account deletion, admin user page and config page. Mobile: HUD start/openSession, workout complete screen, and the AI gate sheet.

## 10. Admin console parity (`mirra-web/apps/admin`)

These are direct D1 reads through the vendored Drizzle schema. No AdminOps write is needed: limits are code and env, the same pattern as the credit caps.

- **User page** (`server/services/user-templates.ts`, new, keeps `user-detail.ts` ≤300): a "Templates" card with:
  - count / cap
  - split by source (manual, ai, session)
  - total starts (`sum(times_used)`) and last updated
  - list of the newest 20: name, exercises, source, times used, updated
- **AI usage:** `template_gen` appears in the existing per-feature 30-day table (calls, tokens, cost), with the label "AI templates". Its ledger rows already show `feature`.
- **Config page:** `TEMPLATE_LIMITS` (vendored `template-limits.ts`, added to `LIB_FILES` in `scripts/sync-product-schema.mjs`), plus `template_gen` credits, daily cap, monthly cap and max tokens from the vendored registries.
- **`AdminOps.health()`** adds `templates: { maxPerUser }`, which reads `TEMPLATES_MAX_PER_USER` so the console shows the live env value.
- **Overview (optional):** total templates and users with ≥1 template.

## 11. Test plan: `npm run test:templates -w @mirra/api`

`scripts/assert-templates.ts`: local D1 through `getPlatformProxy`, OpenAI stubbed and counted, the same harness as `assert-ai-paywall.ts`. Cases are every row in §9 marked `test:templates`, grouped as:

1. CRUD + validation
2. Limits + race
3. Idempotency
4. Version conflict
5. Ownership
6. Start + plan interplay
7. from-session
8. AI gate, dedupe and credits
9. AI validation and fallback
10. Catalog-missing

Admin: a vitest for `user-templates.ts` against the product-migrations fixture.

Heavy-job rule (AGENTS 4): run alone and check `pgrep -fl "maestro|xcodebuild|Simulator|jest|vitest|next build|wrangler"` first.

## 12. Effort and build split

**T1: API + contracts + admin (Opus, about 2.5 days).** Owns:

- `apps/api/src/db/migrations/0026_workout_templates.sql` + `meta/_journal.json`
- `db/schema/templates.ts`, `db/schema/activity.ts`, `db/schema/index.ts`
- `packages/contracts/src/templates.ts`, `workouts.ts`, `errors.ts`, `index.ts`
- `lib/template-limits.ts`, `lib/errors.ts`, `lib/ai-quotas.ts`, `lib/ai-credits.ts`, `lib/ai/feature-config.ts`, `env.ts`, `services/ai-budget.ts`
- `routes/templates.ts`, `routes/templates-ai.ts`, `app.ts`, `routes/workouts.ts`
- `services/template-store.ts`, `template-validate.ts`, `template-from-session.ts`, `template-candidates.ts`
- `ports/template-generator.ts`, `adapters/openai-template-generator.ts`, `adapters/heuristic-template-generator.ts`, `lib/template-generator.ts`
- `services/workout-stats.ts`, `services/day-history.ts`, `admin-ops/entrypoint.ts`
- `scripts/assert-templates.ts`, `scripts/assert-account-deletion.ts`, `package.json`
- Docs: this file, `ai-paywall.md` (endpoint table + cost row), `d1-schema.md`, `api.md`, `api-auth-matrix.md`
- Admin: `scripts/sync-product-schema.mjs`, `server/services/user-templates.ts`, `app/(console)/users/[id]/page.tsx`, `app/(console)/config/page.tsx`, tests

Deploy order: migration 0026, then the Worker, then admin sync and deploy.

**T2: Mobile UI (Opus, about 3 days, after the designer's screens and T1's contracts merge).** Owns:

- `src/lib/api/templates.ts` + types
- `src/features/templates/*`: query/cache store, editor model, list, catalog picker (reuses `/v1/exercises`), AI sheet with Pro gate (`ai-gate` / `AiLimitSheet` on `pro_required`)
- `app/templates/*` routes per the Stitch export
- `src/features/workout/workout-persist.ts` (`openSession` target union)
- `workout-store.ts`: already 296 lines, so split out `start-target.ts` first
- `app/workout/complete.tsx` "Save as template"
- Unit tests and a Maestro flow: create, start, finish, save; and a free user tapping AI, which opens the paywall

Skills: `unslop`, `find-animation-opportunities`, `chatgpt-image` for empty-state art (AGENTS 8).

## 13. Open questions

1. Are manual templates free for everyone, or Pro? This design makes them free. Only AI is Pro.
2. Does "days" mean one template per AI call (this design), or should AI build an N-day split, meaning N templates in one call at N × credits?
3. Should templates allow custom `tag:*` lifts the user added? This design is catalog only, and such lifts land in `skipped[]` when saved from a session.
4. Should a template's planned load (kg) be stored per exercise? This design says no: the HUD prefills from the last logged set.
5. Should starting a template on a planned day also mark the plan workout "swapped" for plan chat context? This design leaves it as a plain skip, no plan write.


## Owner and lead decisions (2026-12-03, final)

- Free users get into the app (tabs). Non-AI features work: plan preview, live workout logging, manual meal logging, history, hand-made templates. Every AI entry (Ask Volt, AI meal plan, Rebuild week, meal scan, AI workout) shows a lilac `Pro` tag and opens the paywall on tap, with no request sent. The paywall close (X) after onboarding lands on Today as a free user. Never show `0 credits` to a free user.
- Hand-made templates are free for everyone. AI templates are Pro only, 2 credits, one template per call (a multi-day split is the plan rebuild, not a template).
- Starting a template is an extra session; the weekly plan is never changed; finishing it marks the day active.
- Typed chat requests ("make me a push workout") must work for Pro: the coach/plan-chat AI may return a template draft action, rendered as a draft card with `Save workout`. Chips teach the phrasing.
- Entry label: `Ask Volt`. Existing users see the first-run guide once after the update.
- Templates use catalog lifts only (no custom `tag:*` lifts) and store no planned weight (the live workout suggests weight from history).
- Ticket order: AMI-236 (API + contracts + admin) and AMI-238 (home IA, guide, history, free-in-tabs) build in parallel; AMI-237 (templates mobile) starts when AMI-236 contracts are merged.

## Build notes (T1, 2026-12-03)

What shipped differs from the note above only here:

- **Response extras for the app (r6 §6.3 ask 1):** each exercise row adds `primaryMuscle` (null when
  `missing`), each template adds `estimatedMin`, and `limits` adds `maxNameLength`. No `thumbKey`:
  the app picks thumbnails from `exerciseId` / `primaryMuscle`.
- **r6 asks answered by the design note, not changed:** start is `POST /v1/workouts/sessions
  { templateId }` (no `/start` route); limits are 50 templates / 20 exercises / name 60 and the app
  reads them from `GET /v1/templates` `limits`; the AI response is `{ draft, generator, adjusted }`.
- **Plan chat action (owner decision):** `POST /v1/coach/revise` detects a "make me a workout" ask
  deterministically (`services/revise/template-action.ts`: verb + workout noun or "<focus> day",
  never when the message names today / tomorrow / my plan / a weekday / swap / add / move / meals).
  It returns `action: { kind: "template_draft", draft, generator, adjusted }` (contracts
  `CoachChatActionSchema`), `items: []`, `draftId: null`, and charges `template_gen` (2 credits)
  through the same generator and validation as `/v1/templates/ai`. Focus, minutes, kit (hotel,
  bodyweight, named gear) and injury words are parsed from the message; the full text goes in as
  `request` data. The revise route's Pro gate and dedupe apply.
- **from-session:** for a template session whose template still exists, reps and rest come from
  that template's rows (matched by row id); else plan rows, else logged reps.
- **API asks (r6 §6.3 7–8):** `GET /v1/credits` already returned `costs` (now includes
  `template_gen: 2`). New `GET /v1/check-ins?from&to&limit&cursor`. `GET /v1/workouts/sessions`
  already had `from` / `to`; items gain `templateId` and the title fallback.
- **Admin:** `AdminOps.health()` returns `templates.maxPerUser`; `/v1/ai/usage` features gain `templateGen`.
- **Tests:** `test:templates` = `assert-templates.ts` (CRUD, bounds, race at 49, idempotency, version,
  ownership, rate limit), `assert-templates-flow.ts` (start vs plan, history titles, edit / delete
  mid-session, from-session, catalog-missing, Pro lapse), `assert-templates-ai.ts` (candidates,
  heuristic, chat detection, gate, dedupe, credits, fallback, chat action). `test:ai-paywall` adds
  the template endpoints to the 403 matrix and `assert-free-in-app.ts`. `test:account-delete` seeds a
  template + template session. Offline / mobile rows of §9 belong to T2 (AMI-237).
