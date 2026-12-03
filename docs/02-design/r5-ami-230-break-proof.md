# AMI-230 break-proof list: r5 final polish

Scope: `apps/mobile` only. No API change, no deploy, no new AI call (`docs/03-engineering/ai-paywall.md`).
Each case has a test or one line that says why not.

Existing flows touched: onboarding physique step, You (trainer row, Details, reminder switches),
Today week strip and streak row, Rank, exercise detail, swap / add sheet, workout complete,
goal chart (onboarding timeline, Goal screen), dev Volt preview.

## 1. One goal label

| Case | What happens | Covered by |
| --- | --- | --- |
| Stored value `recomp` (old and new accounts) | Enum is unchanged; only the label map changed | `content/goal-label.test.ts` (five label maps agree on `Tone up`) |
| Unknown goal id from the server | `profileCopy` / `goalLabel` fall back as before | `you/profile-format.test.ts`, unchanged fallback code |
| Banned word on screen | `Recomp` is not in any shown string | `features/r5-breakproof.test.ts` (C-4) |

## 2. Trainer faces

| Case | What happens | Covered by |
| --- | --- | --- |
| Unknown persona id | Falls back to the default coach | `trainer/persona-assets.test.ts` |
| Asset missing, opaque or heavy | Build fails on `require`; alpha and 30 KB budget tested | `trainer/persona-assets.test.ts` |
| Picked vs not picked | Same 64 pt box in both states (ring colour only), so the row never shifts | Layout constant; SE and 16 Pro screenshots `17-you` |
| Saving a new coach (slow network) | Other faces dim and ignore taps, as before | Unchanged `disabled` logic; no new test |
| VoiceOver | The picture is hidden; the button reads `Name. Active. Play voice` | `decorative` prop; label text unchanged |
| Old photo portraits, `AiBadge` | Deleted; nothing imports them | `theme/r5-migration.test.ts`, typecheck |

## 3. Old Volt and clips

| Case | What happens | Covered by |
| --- | --- | --- |
| A screen still imports the SVG Volt | Typecheck fails; folder is gone | `theme/r5-migration.test.ts`, `tsc` |
| Bundle still requires a removed clip | Manifest test fails | `motion/clips.manifest.test.ts` (retired ids gone from disk and from `clips.generated.ts`) |
| `npm run motion:render` later | Renders only `tier-sweep`; Volt rows removed from `clips.config.mjs` | Config change; the render is a manual job, not run here |
| Tier-up sweep on workout complete | Unchanged (`tier-sweep` still ships) | `clips.manifest.test.ts` |
| Plan chat welcome line cap | Constant moved to `plan-chat-view.ts`, same value 15 | `coach/chat/plan-chat-view.test.ts` |
| Dev Volt preview in a release build | Redirects home (`__DEV__` guard kept) | One-line guard in `app/dev/volt.tsx`; no test |

## 4. Components moved to r5 tokens

| Case | What happens | Covered by |
| --- | --- | --- |
| Palette step, hex or gradient returns | Guard test fails | `theme/r5-migration.test.ts` |
| Streak 0 (cold flame) | Flat muted flame, no gradient id needed | `FlameIcon` prop branch; screenshots `17-you`, `23-rank` |
| Day gains its flame mid-session | Marker fades in 160 ms; reduced motion = instant | `DayMarker` reads `useReducedMotion`; no unit test (one opacity value) |
| Swap sheet: open, close, reopen fast | One shared value retargets; last mode stays mounted until the exit ends | Same pattern as kit `Sheet`; e2e `exercise-hub` opens and closes it |
| Swap sheet: reduced motion | Fade only | `useReducedMotion` branch |
| Swap sheet: small screen, keyboard | 85% height cap; list scrolls; close button always visible | SE run of `exercise-hub` |
| Swap sheet: no session / offline search | Unchanged logic (`use-exercise-sheet`, `use-exercise-search`) | `exercise/search-state.test.ts` |
| Tier row: unranked, loading, ranked | Same three branches; bar is `ProgressFill` (clamps 0–100) | `exercise/detail-model.test.ts`, `motion-tokens.test.ts` (`fillFraction`) |
| Anatomy legend: many muscles, narrow phone | Legend wraps; one line per item | Flex wrap; SE screenshot of exercise detail |
| Reminder switches: prefs not loaded / offline | Renders nothing until prefs exist; a failed save rolls back in the store | `alerts/alerts.test.ts` (store), unchanged logic |

## 5. Physique cutouts

| Case | What happens | Covered by |
| --- | --- | --- |
| Sex female / male / prefer not / not answered | Female set, male set, alternating set; never icons mixed with photos | `v3/you/you-models.test.ts` (`physiqueArt`) |
| Asset missing, opaque or heavy | Build fails on `require`; alpha and byte budget tested | `v3/you/physique-assets.test.ts` |
| Long label, 320 pt width | Label is one line + fit | `Txt fit`; SE onboarding run |
| Picked tile | Card turns lime, check badge; stored value unchanged | e2e `onboarding-v3-you` picks a physique and checks `/v1/me` |
| Reduced motion | `PickPressable` renders the end state | Existing `PickPressable` rule |

## 6. Details as a route

| Case | What happens | Covered by |
| --- | --- | --- |
| Sheet after Details + its editor | Reads normally: no Modal inside a Modal | e2e `visual-you` taps `Close Goal options` by label |
| Cold deep link to `/details` | Hydrates `/v1/me` and SQLite itself; Back goes to You | `DetailsRoute` (`goBack`); no unit test (router call) |
| Offline | Local profile paints; a save fails with the same alert | Unchanged `useProfileEdit.save` |
| Plan-affecting edit saved on Details | Rebuild prompt still shows on You (flag is shared, not per screen) | Shared `useRebuildFlag`; `you/profile-format.test.ts` (`affectsPlan`) |
| Back to You after an edit | You reloads SQLite on focus; server values come from the me-store | `useFocusEffect` in `YouScreen`; e2e `visual-you` |
| lb / kg switch | Same `UnitsTile` and save path | `you/you-view.test.ts` |
| Free vs Pro | No gate on Details; nothing AI | Not applicable |
| Tab dock | Hidden: `/details` is a root stack screen like `/goal` | Screenshot `18-personalDetails` |

## 7. Small details

| Case | What happens | Covered by |
| --- | --- | --- |
| Effort tiles on a 320 pt phone | Ten tiles ≥ 21 pt wide; `10` at 12 pt fits | SE run of `smoke-core` (`Effort 8 of 10`) |
| Effort number contrast | White on the dim lime steps, ink on full lime and lilac, muted on the track | `INK` map next to `FILL`; no test (colour pairs from the spec) |
| No effort picked, then changed | Same `rpeTone` model | `workout/complete-model.test.ts` |
| Chart month labels | `Nov`, not `NOV`; clamped inside the right edge | `goal/chart/goal-chart-model.test.ts` |
| `types.ts` split | Every old export still comes from `@/lib/api/types` (`export type *`) | `tsc --noEmit` |

## 8. Small screen

See the per-screen list in section 10 of this file once the SE sweep has run.

## 9. Motion pass

Every new animation uses transform or opacity only and reads `useReducedMotion`.
