# AMI-228 break-proof list

Screens: Today, tab dock, live workout, complete, exercise hub and detail, check-in, result,
rebuild, plan chat, alerts. Each case has a test or one line that says why not.

| Case | What happens | Covered by |
| --- | --- | --- |
| Free user taps an AI action (rebuild, week preview, typed plan chat) | Pro sheet opens; no AI call | Server gate tests from AMI-224 (API `test:*`). The client gate is a router call with no unit test; this ticket adds no AI call |
| Pro user | Same screens; AI only after an explicit tap | No automatic call added; `today-store` does not load insights any more |
| Empty plan | Today shows the notice and no start button; hub shows `EmptyState` | `today-model.test.ts`, `today-coach.test.ts` |
| Rest day | Volt `rest`, one line, no workout card | `today-coach.test.ts` |
| Missed yesterday | Volt `sad` + `Missed yesterday. Rest, then we go`; only when the user looks at today | API `test:missed-day` (planned, done, rest day, new account); `today-coach.test.ts` |
| Old API without `missedYesterday` | Field defaults to false | Zod default in `packages/contracts`; optional in mobile types |
| Workout finished | Complete screen; Today hero shows done | `live-model.test.ts`; e2e `smoke-core` |
| Live workout interrupted or app backgrounded | Session clock reads from the start time, so it is right on return; rest timer owned by `LiveCoach` | `live-model.test.ts` (`formatClock`, `livePose`); background resume is OS behaviour, checked by hand in e2e only |
| Offline | Today, alerts and plan chat keep cached rows and show one line + `Try again` | `alerts.test.ts` (`emptyKind`), `plan-chat-errors.test.ts` |
| AI provider down | Rebuild shows `EmptyState` (Volt `sad`) + retry; plan chat shows the error row + retry; plan is unchanged | `plan-chat-errors.test.ts`. The rebuild error state is one render branch with no unit test |
| Reduced motion | `Enter`, press scale, cross-fades and Volt pose swaps render the end state | `motion-model.test.ts`, `micro-model.test.ts`; every new animation reads `useReducedMotion` |
| Small screen (320 pt wide, < 700 pt tall) | Rail card width clamps, ring shrinks, dock row height is the same math | `today-model.test.ts` (`railCardWidth`), `live-model.test.ts` (`ringSize`), `layout-model.test.ts` (`dockZone`) |
| Long text (exercise name, alert body) | One or two lines, then cut; fixed parts never shrink | Layout rule L-9; checked in e2e screenshots |
| Duplicate tap on Apply / Update my day / Done | Button is `loading` and ignores taps | Store guards (`busy`, `applying`) unchanged; no new test |
| Dock over content | Not possible: dock is a row in flow | `layout-model.test.ts` |
