# Headless E2E smoke (iOS + Android, no host mouse)

One command per platform boots a **windowless** device, starts the local stack on free ports,
runs the smoke flows, saves screenshots + video, and tears everything down.

```bash
npm run e2e:ios        # headless iOS simulator, idb driver
npm run e2e:android    # headless Android emulator, Maestro
```

Artifacts land in `e2e/artifacts/<platform>-<timestamp>/` (gitignored):
`summary.json`, `api.log`, `metro.log`, `<flow>.mp4` (Android: `<flow>-N.mp4` chunks),
screenshots (iOS: `<flow>/NN-*.png`; Android/Maestro: `<flow>/<time>/<flow>/takeScreenshot/NN-*.png`
plus Maestro's `commands.json`, `report.xml`, `maestro.log`), and on native-runner failure
`FAIL-stepN.png` + `FAIL-stepN-hierarchy.json`.

## Rule: never automate the host mouse or keyboard

Smoke tests must not take over the developer's screen.

- **Forbidden:** `osascript` clicks/keystrokes, `cliclick`, AppleScript "System Events",
  opening `Simulator.app` or an emulator window to click in it.
- **Allowed:** input injected *inside* the device: idb (simulator HID), Maestro, `adb shell input`.
- iOS simulators are booted with `xcrun simctl boot` only; Android with
  `emulator -no-window -no-audio -no-snapshot-load -memory 4096`.

## What runs

| Flow | File | Covers |
|---|---|---|
| `onboarding-fresh` | `e2e/maestro/onboarding-fresh.yaml` | splash → welcome → v3 quiz (lose fat / female / 29: 20 questions, give-backs R0–R5, Back skips a give-back, cycle info button) → generating → week reveal → **timeline**. Header selector: progressbar label `Question n of N, Section` (no visible counter). |
| `onboarding-v3-plan` | `e2e/maestro/onboarding-v3-plan.yaml` | AMI-196: get stronger / male / 1–2 yrs (18 questions): strength baseline (one lift), no cycle, session auto-advance, R4 `days × min`, lifestyle chip + typed text, exclusive `Anything` diet, avoid `Pork`/`Beef` (diet guard words), R5 echo, cuisine tiles, trainer cards, mirror Skip → week reveal. Run on its own (`--flows onboarding-v3-plan`): needs an un-onboarded user. |
| `smoke-core` | `e2e/maestro/smoke-core.yaml` | Dev Tester sign-in → Today → exercise detail → start workout → log a set → complete (RPE) → You → Goal → plan chat message → **proposal card** |
| `exercise-hub` | `e2e/maestro/exercise-hub.yaml` | AMI-200 hub v2 on the seeded user: search "row" → **Back** chip → **Legs** chip + scroll to a cursor page-2 lift → detail → **Add to session** → For today card → **Swap** sheet results |

Flows are Maestro YAML. Android runs them with the real Maestro CLI. iOS runs the **same files**
with `e2e/runner/` (a small interpreter for the Maestro subset we use, driving idb). Selectors are
visible text / accessibility labels; no testIDs were needed.

Orchestrator (`e2e/scripts/e2e.mjs`) per run:

1. Picks free ports (prefers API 8899, Metro 8199; override with `E2E_API_PORT` / `E2E_METRO_PORT`).
2. `wrangler d1 migrations apply --local --persist-to e2e/.state/<runId>` (fresh DB every run),
   then `wrangler dev` with `AI_PROVIDER=heuristic` (offline, deterministic, no OpenAI key).
3. Metro: `expo start --go` with `EXPO_PUBLIC_API_BASE_URL`, `EXPO_PUBLIC_MIRRA_USER_ID=<runId>`,
   `EXPO_PUBLIC_ALLOW_DEV_AUTH=true`; prewarms the JS bundle.
4. Boots the device headless (creates simulator `mirra-e2e` on the newest iOS runtime if missing;
   reuses a running emulator for the AVD, else boots one on a free console port).
5. For each flow: fresh Expo Go state, start video, open `exp://127.0.0.1:<metro>`, run flow.
   `onboarding-fresh` runs first (un-onboarded user); then `e2e/scripts/seed.mjs` seeds the same
   user (onboarding with all 7 train days, dev entitlement, alerts soft-ask dismissed, plan) for
   `smoke-core` and `exercise-hub`.
6. Teardown: stop Metro/wrangler, stop video, kill idb companion, remove `adb reverse`, shut down
   the simulator / kill the emulator **only if this run booted it** (`--keep` leaves it up).

Options: `node e2e/scripts/e2e.mjs --platform ios|android [--driver maestro|native]
[--flows onboarding-fresh,smoke-core,exercise-hub] [--sim mirra-e2e] [--avd Medium_Phone_API_36] [--keep]`.

## One-time setup (macOS)

| Need | Install |
|---|---|
| Node deps | `npm install` (real install in the worktree; never symlink `node_modules`) |
| Xcode + iOS simulator runtime | Xcode > Settings > Components |
| idb CLI | `pipx install fb-idb` (tested 1.7.8) |
| idb_companion | `brew install facebook/fb/idb-companion`; if Homebrew refuses (see below), unpack the GitHub release `idb-companion.macos-arm64.tar.gz` (v1.7.8) to `~/.local/opt/idb-<ver>/companion/` and symlink `idb_companion` into a `PATH` dir |
| Android SDK + AVD | Android Studio; default AVD `Medium_Phone_API_36` (`--avd` / `E2E_AVD` to change) |
| Maestro | `curl -Ls https://get.maestro.mobile.dev \| bash` (tested 2.12.0) |
| JDK 17 or 21 (GA) | For Maestro. The script pins `JAVA_HOME` via `/usr/libexec/java_home -v 21` (`E2E_JAVA_HOME` to override) |
| Expo Go | Auto: iOS uses `~/.expo/ios-simulator-app-cache/Expo-Go-<sdk>.*.app` or downloads it from `api.expo.dev`; Android installs the matching APK if missing |

Env overrides: `E2E_API_PORT` / `E2E_METRO_PORT` (preferred ports, default 8899 / 8199), `E2E_IOS_SIM`, `E2E_AVD`, `E2E_EXPO_GO_APP`, `E2E_EXPO_GO_APK`, `E2E_IDB_BIN`,
`E2E_MAESTRO_BIN`, `E2E_JAVA_HOME`, `E2E_LOOKUP_TIMEOUT_MS` (default 10000), `E2E_EMULATOR_READ_ONLY=1`
(boot a second instance of an AVD that is already in use).

## Debugging a flow

```bash
# Print what the driver sees (labels + tap centers) on a running device
node e2e/runner/run-flow.mjs --platform ios --device <UDID> --dump
node e2e/runner/run-flow.mjs --platform android --device emulator-5560 --dump

# Run one flow against an already-running stack (servers + app open)
node e2e/runner/run-flow.mjs --platform ios --device <UDID> --out /tmp/e2e \
  -e APP_ID=host.exp.Exponent e2e/maestro/smoke-core.yaml
```

Supported commands in the native runner: `openLink`, `tapOn` (text / id / index / point /
optional / retryTapIfNoChange), `assertVisible`, `assertNotVisible`, `extendedWaitUntil`,
`inputText`, `eraseText`, `hideKeyboard`, `pressKey`, `back`, `scroll`, `swipe`,
`scrollUntilVisible`, `takeScreenshot`, `waitForAnimationToEnd`, `runFlow` (file / commands /
`when: platform|visible|notVisible`). `launchApp` and recording are owned by the orchestrator.
Text selectors follow Maestro: exact string **or** full-match regex (escape `?`, `.`, `(`).

## Troubleshooting

**Maestro iOS: "driver timeout" / `The test runner hung before establishing connection`.**
Root cause on this Mac: Xcode **26.6** on **macOS 27**. `xcodebuild test-without-building` of the
Maestro XCUITest driver logs `DTServiceHubClient failed to bless service hub for simulator` and the
runner never pairs with `testmanagerd`, so Maestro polls `127.0.0.1:<port>` until it gives up.
The runner app itself installs and launches fine; any XCUITest-based tool fails the same way.
Not caused by Expo Go's bundle id or Java (same failure with JDK 21); Maestro 2.12.1's changelog
has no related fix.
Homebrew confirms the mismatch (`Your Xcode (26.6) … is too outdated. Please update to Xcode 27.0`).
Fix: install Xcode 27, then `npm run e2e:ios -- --driver maestro` should work. Until then iOS uses
idb, which talks to the simulator through CoreSimulator HID/AX, not XCTest.

**Maestro launcher: `For input string: "25-loom"`.** The default `java` is an early-access JDK the
launcher can't parse (it logs `Java Version: 0`). Use a GA JDK 17/21; the script does this for you.

**Expo Go app ids differ:** iOS `host.exp.Exponent`, Android `host.exp.exponent`.

**"Open in “Expo Go”?" prompt (iOS) / developer-menu intro sheet.** iOS: the idb driver taps
"Open" after `simctl openurl`; the orchestrator pre-writes Expo Go defaults
(`EXDevMenuIsOnboardingFinished`, …). Android: `subflows/wait-for-app.yaml` dismisses the sheet.

**Signed in after "fresh" install (iOS).** SecureStore lives in the simulator keychain, which
survives uninstall; reset runs `simctl keychain <udid> reset`.

**Today blocked by the alerts sheet.** `SoftAskSheet`'s backdrop `Pressable` hides the sheet's
buttons from accessibility (VoiceOver can't reach "Enable"/"Not now"). Seed dismisses it via
`PATCH /v1/notification-prefs {softAskDismissed:true}`; the flow also taps the backdrop.

**"Tap did nothing" on onboarding chips.** Step 9 (diet) preselects "High protein" for a
build-muscle goal, so tapping it *deselects* it and disables Continue. The flow asserts
`Continue →` is enabled instead of tapping the chip. In general the native runner waits for the
target's frame to stop moving (scroll momentum, slide-in), then re-taps once if the visible
hierarchy (labels, values, positions, `Selected`/`NotEnabled` traits) did not change within 1.2 s.
Opt out per step with `retryTapIfNoChange: false`.

**Typed text truncated or garbled (iOS).** Seen: "Shorter session" arriving as "Shorter sess"
or "Setee session". React Native controlled inputs drop/reorder fast HID bursts, and simulator
autocorrect rewrites words. The run turns off keyboard autocorrect/prediction in the simulator,
the idb driver types in 3-character chunks, checks the edited field's value, and if it doesn't
end with the text, erases and retypes one character at a time (3 attempts).

**`npm install` warns about blocked install scripts (workerd, esbuild).** wrangler still works
because the platform binaries come from optional dependencies.

## Verified (2026-11-05, Mac on macOS 27.2, Xcode 26.6, iOS 18.3 runtime, AVD API 36)

| Command | onboarding-fresh | smoke-core | Wall time |
|---|---|---|---|
| `npm run e2e:ios` (idb 1.7.8), 3 consecutive green runs | PASS 54–58s | PASS 59–68s | ~3 min incl. sim boot + bundle |
| `npm run e2e:android` (Maestro 2.12.0) | PASS 84.5s | PASS 83.7s | 3m28s incl. cold emulator boot |
| `… --platform android --driver native` (adb fallback) | PASS 267.7s | FAIL at live workout | see limitations |

## Limitations

- iOS uses the native runner, not Maestro, until Xcode matches macOS (see above).
- Plan chat uses the heuristic AI adapter; OpenAI copy/quality is not covered.
- Expo Go, not a dev/production build: native-module and store-purchase paths are out of scope.
- Exercise names on Today depend on the weekday's split; flows use static library entries.
- Android `--driver native` (adb + `uiautomator dump`) is a slow emergency fallback (~2 s per
  dump) and cannot read the live-workout screen: its running timers keep the UI from going idle,
  so `uiautomator dump` returns nothing. Use Maestro on Android.
