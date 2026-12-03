# AMI-237 My workouts (mobile): break-proof list

Spec: `r6-discoverability.md` §6, `docs/03-engineering/workout-templates.md` (final contract in
its Build notes). Code: `apps/mobile/src/features/templates/`, routes `apps/mobile/app/templates/`.

Test names: `editor-model.test.ts`, `template-view.test.ts` (both in `features/templates`),
`start-target.test.ts` (`features/workout`), e2e `templates.yaml` and `templates-free.yaml`.

## Existing flows this change touches

| Flow | What changed | Guard |
|---|---|---|
| Live workout start (`workout-store.start`) | `openSession` takes a target: `{workoutId}` or `{templateId}`. Plan workouts send the same body as before. | `start-target.test.ts`; `smoke-core.yaml` (plan start, log, finish) |
| Workout store | Type and idle state moved to `workout-state.ts` (store 296 → 225 lines). No behaviour change. | full unit suite; `smoke-core.yaml` |
| Workout complete | `Save as my workout` ghost button under `Done`. | `templates.yaml` step 09–11; `smoke-core.yaml` still taps `Done` |
| Exercise tab | `My workouts` rail above today's session, browsing only. | `templates.yaml` 01, 06; `exercise-hub.yaml` updated (library starts lower) |
| `ExerciseRow` | New `check` action; `plus`, `swap`, `add` untouched. | `exercise-hub.yaml` |
| Plan chat | A reply may carry `action.kind = "template_draft"`; rendered as the draft card. Replies without it are unchanged. | `template-view.test.ts` (draft rules); chat flows in `smoke-core.yaml` |
| Root stack | `templates` group registered. | `templates.yaml` |

## Cases

| Case | Expected | Covered by |
|---|---|---|
| Free | List, editor, start, save-from-session all work. `Ask Volt` row has a `Pro` tag; tap opens the Pro sheet; no request. `/templates/ask` by link shows the Pro explainer, no form. | `templates-free.yaml`; `template-view.test.ts` "free, expired…" |
| Expired | Same as free (`useIsPro()` false). | same |
| Trial / Pro | `Ask Volt` opens the form; `Build it` is the only AI call. | `templates.yaml` 16–18 |
| Pro lapses mid-session | Client still reads Pro until `/v1/me` refreshes; the server answers 403 → `handleAiGateError` → Pro sheet. Saved AI workouts stay usable. | reason: reuses the gate tested in `ai-gate.test.ts`; server side in `test:templates` |
| Activating (late webhook) | 403 with a local receipt → `activating` sheet + one sync. | reason: same shared gate (`ai-gate.test.ts`) |
| Pro, 0 credits | 402 → out-of-credits sheet, form stays. | reason: one branch on the shared `isOutOfCredits`; not reachable in e2e (no paid provider) |
| 0 workouts | Volt `idle`, `No workouts yet`, `Build your first workout`; `Ask Volt` row above; sticky `New workout`. Rail shows only `New workout`. | `templates.yaml` 01; `templates-free.yaml` 01 |
| 1 workout | Card in list and on the rail. | `templates.yaml` 06, 12 |
| 49 workouts | Can add. | `template-view.test.ts` "cap…" |
| 50 workouts | `New workout`, duplicate: limit line, no request. Server `409 limit_reached` (race, second device, save-from-session, draft save) → same line. | `template-view.test.ts` "cap…", "errors…" |
| Missing lift | Row dimmed, `Not available`; sheet offers `Swap lift` (picker in swap mode) and the row can be removed. Start skips it; all lifts missing → notice, no start. Unchanged missing rows are sent back with their id (server accepts). | `template-view.test.ts` "start: a lift that left…"; `editor-model.test.ts` "swapping a missing lift…" |
| Offline: open list | Saved copy (SQLite cache, per user) + `You're offline…` line. No cache → Volt `sad` + `Try again`. No retry loop. | reason: store I/O, no pure seam; manual pass |
| Offline: create / edit / rename / duplicate | Clear error, everything stays on screen, user retries. Nothing is queued (spec: no outbox in v1). | `template-view.test.ts` "errors…" (`offline` kind) |
| Offline: delete | Card leaves, comes back with the error line. | reason: store I/O; kind mapping tested |
| Offline: start | Local SQLite session with no plan workout, as plan workouts do. | `start-target.test.ts` |
| Offline: save from session | Button hidden for a local-only session. API session + network loss → `Couldn't save. Try again`. | `template-view.test.ts` "save from a session…" |
| Duplicate tap: `Save workout` | `saving` flag blocks the second tap; one Idempotency-Key per new workout, reused on retry. | reason: guard is two lines in `editor-store.save`; server replay in `test:templates` |
| Duplicate tap: `Build it` | In-flight ref blocks it; each tap has its own `tpl-ai:` key; server 409 → `Volt is still building`. | `template-view.test.ts` "Ask Volt errors…" |
| Duplicate tap: draft `Save workout`, `Save as my workout`, `Duplicate`, `Delete` | One key per draft / session / tap, busy flag; delete 404 = done. | `template-view.test.ts` "errors…" (`deleteSucceeded`) |
| Conflict (`409 conflict`, two devices) | Editor: error line + `Reload` (takes the server copy). Rename: line under the header, list refetched. | `template-view.test.ts` "errors…" |
| Deleted on another device (404 on save) | Line says so; the editor turns into a new workout so `Save` keeps the work. | reason: branch in `editor-store.save`; kind mapping tested |
| AI fallback (`generator: heuristic`) | No `Volt made` tag; line `Built from your settings, without AI. No credits used`; saved as a plain workout. | `templates.yaml` 17; `template-view.test.ts` "draft: a model draft…" |
| AI swapped lifts (`adjusted > 0`) | One line on the card. | `template-view.test.ts` |
| Empty / nameless draft | Treated as a failure (`Couldn't build it`); chat card not rendered. | `template-view.test.ts` "draft: an empty…" |
| No AI on mount or focus | `generateTemplateDraft` is called only from `useAskVolt.build` (`Build it`, `Try again`). List, rail, editor and chat card make no AI call. | reason: single call site; `templates.yaml` asserts the form before the tap |
| Male / female / prefer-not | Thumbs use `PersonThumb` (`personArt`); picker body maps use the profile sex. | `person-art.test.ts` (existing); screenshots |
| Reduced motion | No entrance, no card fade or layout move, no digit roll, no hop; sheets fade; `Saved` leaves at once. Drag still follows the finger (direct manipulation). | reason: every motion reads `useReducedMotion`; kit hooks tested in `motion-model.test.ts` |
| iPhone SE | Sticky action stays above the keyboard; sheets scroll at 85%; 20 rows scroll. | `templates.yaml` on `mirra-e2e-se` |
| Bounds | Name 1–60, 1–20 lifts, sets 1–10, reps 1–50 (seconds 5–300 for timed), rest 0–600 in 15 s steps, note ≤ 200. Range never inverts. | `editor-model.test.ts` |
| Long name (60) | One line, shrinks to fit, then clips. | reason: `Txt fit`; kit behaviour |
| Same lift twice | Allowed; rows have their own keys. | `editor-model.test.ts` "new rows have unique keys…" |
| Unsaved changes | Back asks `Discard changes?`; swipe-back is off while dirty. | `editor-model.test.ts` "dirty check…" |
| Live workout already open | Alert `Finish your current workout first` → `Resume` / `Cancel`. | `template-view.test.ts` "start guard…" |
| Edit or delete while its session runs | Session keeps its title and lifts (server snapshot); HUD holds its own copy. | server `test:templates` |
| Account switch on one phone | Store clears when the user id changes; cache is keyed per user. | reason: three lines in `templates-store.load`; manual pass |
| Copy | Never says "template" or "unlock"; no trailing full stop. | `template-view.test.ts` "copy…" |

## Not built / deviations

- Reorder: drag handle (finger-follow, reorder on release) plus `Move up` / `Move down` in the
  row sheet. Other rows do not part while dragging; they move on release.
- Rail thumbnails: none on rail cards (AMI-239 owns exercise images).
- `Add 3` count changes without a digit roll (kit `Button` label is plain text).
- Limits follow the shipped API (50 workouts, name 60, note 200, rest 600), not the earlier
  numbers in r6 §6.2.
