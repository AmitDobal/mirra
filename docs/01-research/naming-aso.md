# AMI-226 — Naming, ASO and SEO research

Date: 2026-12-03. Scope: display/brand name only. Bundle id stays `ai.mirra.app`.
Method: Google autocomplete (US), iTunes Search API (US store), Verisign/rdap.org RDAP, web search, page fetches. No purchases, no forms.
Limits: no paid keyword tool. Volume and competition are relative estimates from autocomplete depth, number of apps/sites with the term, and rating counts. Treat as directional. Trademark column is an App Store/Google conflict screen, not legal clearance; run a USPTO TESS search (classes 9, 41, 42, 44) before committing.

## 1. Findings that drive the decision

1. The fitness name space is saturated. Almost every short, fitness-sounding coined word (Repwise, Liftly, Lifto, Setly, Gainly, LiftWise, RepForge, RepCoach, Torq, Ironwise, Sinew, Brawnly) already has 1-6 App Store apps with that exact or near name, plus the `.com` is registered. Most are tiny (0-20 ratings), so the practical risk is low but real, and a clean ASO name is impossible.
2. "Volt" is taken: "Volt: Strength Training Plans" has about 17k ratings and ranks for "volt trainer". Do not make Volt part of the brand name. Keep Volt as the mascot only.
3. "Mirra" is comparatively clean in strength fitness. Existing "Mirra" apps are not in the gym category: "Mirra: Affirmation & Gratitude" (Health & Fitness, 3 ratings), "Mirra - AI Skincare Assistant" (0), "Mirra: Meet, Build, Ship" (Productivity, 10), "Mirra Frisco". No trainer app called Mirra.
4. Weakness of Mirra: sounds like "mirror". Google autocomplete for "ai personal trainer" and "ai workout" both suggest "... mirror" (Lululemon Mirror, mirror-based workouts). Expect some wrong-intent search overlap and voice-search confusion. Mitigated by always pairing with "AI Personal Trainer" in the name field.
5. `mirra.com` is registered since 2000, parked ("This domain may be for sale"), expires 2027-09-26. `mirra.fit` is a registered Webflow template site. `mirra.app` and `mirra.ai` are registered (mirra.ai sits behind Cloudflare challenge). Free `.com` fallbacks exist (below).
6. Competitor naming pattern: brand + category phrase wins ASO ("Fitbod Workout & Gym Planner", "Volt: Strength Training Plans", "Flex AI Workout Trainer & Log", "Workout Trainer AI"). Pure brand-only titles (JuggernautAI, Hevy, Strong) rely on brand pull. A new app has no pull, so the name field must carry keywords.

## 2. Keyword planner (US)

Volume: H/M/L relative. Competition (Comp): H/M/L = how hard to rank in App Store/Google.

| Keyword | Intent | Vol | Comp | Use |
|---|---|---|---|---|
| ai personal trainer | download app | H | H | app name, site H1 |
| workout planner | download app | H | H | subtitle, site H1, blog |
| workout tracker | download app | H | H | subtitle or keyword field, blog |
| gym log / gym log app | download app | M | M | subtitle, blog |
| ai workout planner / generator | download or tool | M-H | M | keyword field, blog, free tool |
| workout app | broad | H | H | keyword field |
| strength training app | download app | M | M | keyword field, blog |
| macro tracker (app) | download app | H | H | subtitle, keyword field |
| meal scanner / calorie counter photo | download app | M | M | keyword field, site feature page |
| ai calorie counter | download app | M-H | H | keyword field, blog |
| ai workout coach / ai gym coach | download app | M | M | Play short description, blog |
| progressive overload tracker | learn+app | M | L-M | blog, site, keyword field |
| lifting log / weightlifting app | download app | M | M | keyword field |
| workout plan for beginners | learn | H | H | blog pillar |
| gym workout planner | download app | M | M | keyword field |
| exercise library / how to [lift] | learn | H | H | programmatic SEO pages (310+ lifts) |
| strength standards / lifting ranks | learn | M | L-M | site tool, blog, differentiator |
| missed workout what to do | learn | L-M | L | blog, in-app story |
| mirror workout (misspelling pull) | wrong intent | M | n/a | avoid; do not target |

Competitor reference (US App Store titles, via iTunes API/web search): Fitbod Workout & Gym Planner; JuggernautAI (A.I. strength system); Volt: Strength Training Plans; Flex AI Workout Trainer & Log; Workout Trainer AI; Stronger - Gym Workout Planner; Liftoff - Ranked Gym Workouts (105k ratings, closest to the ranks angle); Lyfta: Gym & Workout Tracker; Hevy and Strong (loggers); Future and Caliber (human coaching); MacroFactor and Cal AI (nutrition side). Subtitles were not retrievable via the API; verify live before final copy.

White space: "AI personal trainer" + "gym log" + "macros" together in one app. Fitbod owns planner, Hevy/Strong own logging, Cal AI/MacroFactor own food. Combined positioning is the claim.

## 3. Name candidates (30)

Scores 1-5, 5 best. TM = conflict safety (5 = no same-name app found, 1 = several). Total = sum of six. "Hits" = same/near-name apps in the US App Store top results.

| # | Name | Mem | Pron | Fit | TM | ASO | SEO | Total | Notes |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Mirra (keep) | 4 | 4 | 3 | 4 | 3 | 3 | 21 | no gym-category clash; "mirror" echo; mascot unrelated |
| 2 | Repcast | 4 | 4 | 3 | 5 | 3 | 3 | 22 | no fitness app by name; "rep" signals lifting |
| 3 | Ripd | 4 | 3 | 4 | 4 | 3 | 2 | 20 | spelling risk (ripped); bodybuilder slang |
| 4 | RepCoach | 3 | 5 | 5 | 1 | 5 | 4 | 23 | 3 same-name apps; descriptive, best ASO |
| 5 | Volt Trainer | 3 | 5 | 5 | 1 | 4 | 3 | 21 | collides with Volt (17k ratings) |
| 6 | VoltFit | 3 | 5 | 4 | 2 | 3 | 3 | 20 | Volt.fit app exists |
| 7 | Voltly | 3 | 4 | 3 | 3 | 2 | 2 | 17 | no fitness hit; "Volt" crowding |
| 8 | Repwise | 3 | 4 | 4 | 1 | 3 | 3 | 18 | 4+ same-name apps |
| 9 | Liftly | 3 | 5 | 4 | 1 | 3 | 3 | 19 | 5+ same-name apps, one with 1k ratings |
| 10 | Lifto | 3 | 5 | 4 | 1 | 3 | 3 | 19 | Lifto apps; near Liftoff (105k) |
| 11 | Setly | 3 | 4 | 3 | 1 | 2 | 2 | 15 | lifting tracker exists |
| 12 | Gymly | 2 | 5 | 3 | 1 | 3 | 3 | 17 | many Gymly |
| 13 | Coachly | 2 | 5 | 3 | 1 | 3 | 3 | 17 | Coachly: Your Personal Trainer exists |
| 14 | Gainly | 3 | 5 | 4 | 1 | 3 | 3 | 19 | 4 Gainly fitness apps |
| 15 | LiftWise | 3 | 5 | 4 | 1 | 3 | 3 | 19 | 2 same-name |
| 16 | IronWise | 3 | 5 | 4 | 1 | 3 | 3 | 19 | "Ironwise: AI Personal Trainer" exists |
| 17 | RepForge | 3 | 4 | 4 | 1 | 3 | 3 | 18 | 5 same-name |
| 18 | Torq | 3 | 4 | 3 | 1 | 3 | 3 | 17 | "TorQ: AI Personal Trainer" exists |
| 19 | Sinew | 3 | 3 | 3 | 1 | 2 | 2 | 14 | gym log app exists |
| 20 | Brawnly | 3 | 4 | 4 | 1 | 3 | 2 | 17 | Brawnly strength app exists |
| 21 | Kinetiq | 3 | 3 | 3 | 1 | 3 | 2 | 15 | AI sports coach exists |
| 22 | Gainsmith | 3 | 4 | 4 | 3 | 3 | 3 | 20 | no hit found; .com taken |
| 23 | Repsmith | 3 | 4 | 4 | 3 | 3 | 3 | 20 | no hit found; .com taken |
| 24 | Liftsmith | 3 | 4 | 4 | 3 | 3 | 3 | 20 | not searched App Store; .com taken |
| 25 | Ironbolt | 3 | 5 | 4 | 3 | 3 | 2 | 20 | bolt nods to Volt; .com taken |
| 26 | Liftbolt | 3 | 5 | 4 | 3 | 3 | 2 | 20 | .com taken |
| 27 | Repvolta | 3 | 3 | 3 | 5 | 2 | 2 | 18 | free .com, no hits, awkward |
| 28 | Bracer | 2 | 4 | 3 | 3 | 2 | 2 | 16 | orthodontic app clash |
| 29 | Ferro | 3 | 4 | 3 | 2 | 2 | 2 | 16 | gym focus app exists |
| 30 | GymBro | 4 | 5 | 3 | 1 | 3 | 3 | 19 | macro tracker named GymBro |

Reading the table: anything scoring 4-5 on ASO/SEO scores 1 on TM, because the keyword-shaped names are exactly the ones already used. No candidate beats the status quo by a margin that justifies a rename, brand art redo and loss of work already shipped.

## 4. Domains (top 12)

`.com` checked with Verisign RDAP (200 = registered, 404 = unregistered). Other TLDs via rdap.org (200 registered; 404 treated as probably free, confirm at a registrar; some lookups were rate limited and are omitted). Nothing bought.

| Name | .com | .app | .ai | .fit | Free fallbacks (.com) |
|---|---|---|---|---|---|
| Mirra | registered, parked, "may be for sale" (since 2000, exp 2027-09-26) | registered | registered | registered (template site) | mirracoach.com, mirratrainer.com, mirrastrength.com, mirrapt.com, mirrafitapp.com, getmirrafit.com, mirratrain.com. getmirra, trymirra, mirraapp, mirraai, mirrahq, mirrafit are taken |
| Repcast | registered (2013) | registered | registered | probably free | getrepcast.com, tryrepcast.com, repcastapp.com, repcasthq.com, repcastai.com |
| Ripd | registered | probably free | probably free | registered | ripdapp.com, tryripd.com, ripdai.com |
| RepCoach | registered | registered | registered | registered | getrepcoach.com, tryrepcoach.com, repcoachhq.com |
| Volt Trainer | volttrainer.com FREE | free | free | free | also volttrainerapp.com, getvolttrainer.com |
| VoltFit | registered | registered | probably free | registered | getvoltfit.com, tryvoltfit.com |
| Repwise | registered | registered | registered | registered | none checked free (getrepwise, tryrepwise, repwiseapp taken) |
| Liftly | registered | registered | registered | probably free | none free (get/try/app variants taken) |
| Lifto | registered | registered | registered | registered | none free (getlifto taken) |
| Voltly | registered | registered | registered | probably free | none free |
| Repvolta | repvolta.com FREE | not checked | not checked | not checked | n/a |
| Gainsmith / Repsmith / Liftsmith | registered | not checked | not checked | not checked | not checked |

Also registered `.com`: repforge, ironwise, liftwise, coachly, gainly, setly, gymly, voltly, voltfit, ironbolt, liftbolt.

## 5. Recommendation

### Keep Mirra: yes, with a keyword-carrying store name

Why keep:
- Only candidate set with no same-name gym-category app. Every keyword-shaped alternative has direct collisions and an unavailable `.com`.
- Short, easy to say and spell, brandable; works with the lime/dark look.
- A rename costs brand assets, mascot copy, store history and docs, for no real ASO gain: ASO is won in the name suffix and subtitle, not the brand word.
- `mirra.com` is parked and listed as possibly for sale. A broker inquiry is an owner decision (not done here). Until then run the site on a free fallback.

Why it is not perfect: "mirror" echo (autocomplete shows "ai personal trainer mirror"), generic non-fitness Mirra apps exist, and the exact `.com`/`.app`/`.ai` are held by others. Mitigation: always ship "Mirra: AI Personal Trainer" as the store name and use "Mirra Coach" in site copy.

Best domain path: keep `mirracoach.com` (free today) as the marketing site, 301 later to `mirra.com` if acquired. Second pick `mirratrainer.com`. Register both defensively. Unverified: `mirracoach.app` returned 404 on rdap.org (probably free; confirm).

### Top 3 (ranked)

1. **Mirra** (keep). Free domains: mirracoach.com, mirratrainer.com, mirrastrength.com.
2. **Repcast**. No same-name fitness app found. `.com` registered (2013, no live site loaded). Free: getrepcast.com, repcastapp.com, tryrepcast.com, repcast.fit probably free. Weaker: meaning is unclear, no mascot link.
3. **Ripd**. No fitness app by name. `.com` registered. Free: ripdapp.com, ripd.app and ripd.ai probably free. Weaker: users will type "ripped", low SEO.

Run USPTO clearance on all three before any switch. Descriptive options (RepCoach, Volt Trainer) rejected: conflict risk and Volt clash.

### Store and web copy for Mirra (recommended, character counts verified)

- App Store name (<=30): `Mirra: AI Personal Trainer`
- Subtitle (<=30): `Workout Plans, Gym Log, Macros`
- Keyword field (<=100, no spaces after commas, no words already in name/subtitle):
  `lifting,strength,planner,tracker,calorie,meal,scan,photo,coach,fitness,muscle,routine,nutrition`
- Google Play title (<=30): `Mirra: AI Personal Trainer`
- Google Play short description (<=80): `AI workout plan that rebuilds when you miss days. Log lifts, scan meals, chat.`
- Website title tag (<=60): `Mirra: AI Personal Trainer, Workout Plans and Gym Log`
- Meta description (<=155): `Mirra builds your weekly workout plan with AI and rebuilds it when you miss days. Log 310+ lifts, scan meals for macros, and train with your coach.`
- Site H1: `Your AI personal trainer. Plans that rebuild when life happens.`
- Play long description should repeat: AI personal trainer, workout planner, gym log, workout tracker, macro tracker, meal scan, strength training, progressive overload (Play indexes the full text; Apple does not index the description).

Alternates for A/B (App Store custom product pages or later update):
- Name `Mirra: AI Workout Planner`, subtitle `Gym Log, Macro Scan, AI Coach`.
- If Repcast chosen: name `Repcast: AI Personal Trainer`, same subtitle and keyword field.

### Top 10 keywords to build around
1. ai personal trainer
2. workout planner
3. gym log
4. workout tracker
5. ai workout planner
6. macro tracker
7. meal scanner / calorie counter photo
8. strength training app
9. progressive overload tracker
10. ai gym coach

### Site SEO plan (short)
- Pillar pages: "AI personal trainer app", "workout planner", "gym log app", "macro tracker with photo scan".
- Programmatic: one page per lift (310+), strength standards by lift and bodyweight, rank/tier calculators as free tools.
- Blog: "what to do when you miss a workout", progressive overload, beginner plans.
- Avoid targeting "mirror workout" terms.

### Open items for owner
- USPTO clearance (Mirra, plus Repcast/Ripd if considered).
- Decide whether to inquire about `mirra.com` (parked, may be for sale).
- Confirm Google Play name search for "Mirra" (Play search could not be fetched here).
- Re-verify competitor subtitles live; the API does not expose them.
