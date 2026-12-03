# AMI-227 break-proof list: onboarding, auth, paywall on r5

Scope: `apps/mobile/app/(onboarding)/*`, `src/features/onboarding/**`, `src/features/trainer/**`.
No API change. No AI call was added before purchase (`docs/03-engineering/ai-paywall.md`).

Existing flows touched: cold start (splash sting gate), every quiz step, give-backs, generating,
week reveal, timeline commit, auth (Apple, Google, dev tester), paywall (purchase, restore, close).

| Screen | Case | What happens | Covered by |
| --- | --- | --- | --- |
| Splash | Returning user | Sting never holds routing; `SPLASH_STING_MS` ≤ returning cap | `motion/brand-motion.test.ts` |
| Splash | Reduced motion | Volt and wordmark in place at once; gate does not wait | `brand-motion.test.ts` (`stingDeadlineMs`), `SplashSting` branch |
| Quiz | Fresh / mid / finished onboarding | Header index and total come from the route name and answers, not from history | `quiz-v2-model.test.ts`, e2e `onboarding-fresh`, `onboarding-v3-you` (back ×10) |
| Quiz | Sex / cycle variants (14, 18, 20 steps) | Progress label and milestone follow the variant | e2e `Question n of N` asserts in 4 flows |
| Quiz | lb / kg, ft / cm | Ruler and give-back numbers follow the unit | e2e `height: 5 feet 6 inches`, `weight: 158 pounds`; `you-models.test.ts` |
| Quiz | Fast double pick | Volt hops again, one timer, nothing queues | `v3/r5-quiz.test.ts` |
| Quiz | Back mid-cheer | `settle()` cancels the cheer | `v3/r5-quiz.test.ts` |
| Quiz | Long question, 320–375 pt | Question wraps beside Volt; info button keeps 44 pt | e2e screenshot `08-cycle-info` (2 lines) |
| Quiz | Long option label | One word shrinks to fit, phrases wrap to 2 lines | `TileGrid` rule; screenshot `11-cuisine` |
| Give-back | Number vs text line | Only whole numbers count up; dates and ranges render as written | `v3/r5-quiz.test.ts` (`leadingNumber`) |
| Give-back | Short phone | Volt 120 pt, 72 pt beside a figure | `v3/r5-quiz.test.ts` (`giveBackVolt`) |
| Coach picker | Unknown persona id | Falls back to the default coach | `trainer/persona-assets.test.ts` (unknown id falls back) |
| Coach picker | Asset missing or opaque | Build fails on `require`; alpha and 30 KB budget tested | `trainer/persona-assets.test.ts` |
| Generating | Submit skipped / plan failed | Unchanged AMI-177 guard and local fallback; UI only reads `ready` | No unit test (logic untouched); e2e reaches week reveal in 3 flows |
| Week reveal | No plan loaded | Day discs from picked days, no invented workout cards | `week-reveal-view.test.ts` |
| Week reveal | Long workout title | Hero title 2 lines + fit; row title 1 line; tag never shrinks | Kit `Tag` rule; screenshot `week-reveal` |
| Timeline | Leave mid-celebration | Commitment is saved before the beat; run guard drops the late timer | `timeline-mode.test.ts` (`createRunGuard`), `r5-quiz.test.ts` (beat length) |
| Timeline | Hold released early | Lime wipe returns in 160 ms, nothing saved | Manual reason: gesture timing, e2e holds 1.8 s and passes |
| Timeline | Screen reader | `activate` action commits without holding | Unchanged a11y action |
| Auth | Session exists on mount | Routes from `/v1/me` once | Unchanged logic (`lib/auth/post-auth-intent.test.ts`); e2e `smoke-core` signs in |
| Auth | Apple / Google fail or cancel | Alert, buttons re-enabled, overlay closed | Unchanged logic; overlay is display only |
| Paywall | Trial eligible / not / unknown | CTA and legal line from `paywallLabels` (AMI-220), untouched | `paywall-prices.test.ts`, `paywall-eligibility.test.ts` |
| Paywall | Purchase cancel / fail | Error text above the CTA, CTA re-enabled | `paywall-flow.test.ts` |
| Paywall | Restore none / error / pro | One Restore (footer); alerts unchanged | `lib/purchases/restore-flow.test.ts` |
| Paywall | Webhook late | `usePurchases` waits for server confirm; UI shows the CTA spinner | `lib/purchases/server-confirm.test.ts` |
| Paywall | One plan unavailable | The other card renders alone; tag room stays | Conditional render, no test (store config case) |
| Paywall | iPhone 15 Pro height | Hero, 4 benefits, 2 plans, CTA, legal on one screen | e2e visual `24-paywall` |
| Paywall | iPhone SE height | `short` layout: 88 pt cutout, heading role, 48 pt tiles, 8 pt gaps; CTA and legal are in the sticky footer | SE simulator run (see ticket report) |
| Paywall | Large text | Body scrolls; CTA, Restore and legal stay in the footer | `ui/kit/layout-model.test.ts` |
| All | Reduced motion | `Enter`, `Volt`, `PickPressable`, `ProgressFill`, reveal plans return static state | `motion-tokens.test.ts`, `timeline-mode.test.ts` (reveal plans), `volt-poses.test.ts` |
| All | Copy budgets | ≤ 15 words a screen, ≤ 2 words an option, paywall ≤ 40 | `copy-budget.test.ts`, `visual-budget.test.ts` |
