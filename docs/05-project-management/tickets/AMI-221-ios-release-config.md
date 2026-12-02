# AMI-221 — iOS release config for the first App Store submission

**Go-live P0** · **Depends:** AMI-217 (Sign in with Apple), AMI-218 (RevenueCat live) · **No feature UI changes.**

## Gap today

- No iOS permission purpose strings (camera, photo library, microphone). App Review rejects a build that requests a permission without one, and the app crashes on the request.
- No export-compliance flag → every TestFlight build asks the encryption question by hand.
- No app privacy manifest (`PrivacyInfo.xcprivacy`) entries of our own; no tracking / collected-data declaration.
- `version` is `0.1.0`; `runtimeVersion` policy is `sdkVersion`, which lets an OTA land on a binary with different native modules.
- Privacy / terms / support URLs are hardcoded `https://adtechservices.in/...` in several files.
- `eas.json` production has no `autoIncrement`, no submit profile placeholders, no documented env.
- No App Store submission runbook.

## Scope

1. Config-plugin purpose strings for every permission the code requests (grep `request*Permission*`, `launchCamera*`, `launchImageLibrary*`, recording APIs, notifications). Option names from the installed SDK 58 plugin sources, not guessed. Unused permissions disabled, not left with a default string.
2. `ios.config.usesNonExemptEncryption: false` (HTTPS only).
3. `ios.privacyManifests`: `NSPrivacyTracking: false`, no tracking domains, `NSPrivacyCollectedDataTypes` matching the privacy policy (`mirra-web/apps/site/src/app/privacy/page.tsx`), `NSPrivacyAccessedAPITypes` reasons for the app + RN/Expo deps (checked against what the SDK 58 pods already ship).
4. `version: 1.0.0`; `runtimeVersion` policy `appVersion` so a production OTA only reaches binaries built from the same native set. Document OTA vs new build.
5. One links module `src/lib/config/links.ts` reading `EXPO_PUBLIC_SITE_URL` (fallback: current adtechservices URLs). All callers import from it.
6. `eas.json` production: `autoIncrement: true`, `environment: production`, `submit.production.ios` placeholders (`ascAppId`, `appleTeamId`) documented; RevenueCat env per AMI-218.
7. Runbook `docs/09-runbooks/app-store-submission.md`.

## What can break

| Case | Handling |
| --- | --- |
| Permission string missing for an API the code calls | Grep every request site; resolved Info.plist keys pasted in the report |
| Plugin adds a permission we never use (e.g. image picker mic) | Set that option to `false` so the key is not added |
| Runtime policy change strands existing builds | Only preview / day-test builds exist; Expo Go day-test uses `--branch day-test` on SDK runtime. Documented in runbook |
| Links module env unset in a build | Falls back to the current adtechservices URLs (behaviour unchanged) |
| Privacy manifest disagrees with policy / ASC questionnaire | Runbook questionnaire answers derived from the same list |
| `autoIncrement` with `appVersionSource: remote` | EAS owns build numbers; no local `buildNumber` key |

## Acceptance criteria

- `npx expo config --type public` shows the purpose strings, encryption flag, privacy manifest, version, runtime policy.
- `npm run typecheck -w @mirra/mobile` clean; link module covered by a `node --test` unit test.
- No `adtechservices.in` literal left outside `src/lib/config/links.ts`.
- Runbook covers enrollment → ASC record → capabilities → privacy questionnaire → age rating → screenshots → review notes → export compliance → build/submit → TestFlight.

## Build notes (builder, 2026-12-03)

- Permissions grep: camera + photo library only (`use-meal-snap.ts`, `checkin/pick-photo.ts`, `progress/use-add-photo.ts`, `onboarding/v3/plan/use-mirror-capture.ts`). No recording, notifications, location or tracking calls. `expo-audio` / `expo-speech` play only.
- `expo-image-picker` plugin was auto-applied (legacy list) with generic "Allow $(PRODUCT_NAME)…" strings; now explicit with specific strings.
- Microphone: Mirra never records, but `expo-audio` links `AVAudioRecorder` / `requestRecordPermission` (Apple static scan → ITMS-90683). `NSMicrophoneUsageDescription` therefore says plainly that Mirra does not record. `expo-audio` plugin set with background playback/recording off (no `UIBackgroundModes`); Android `RECORD_AUDIO` blocked.
- Privacy manifest: SDK 58 prebuild template ships no app `PrivacyInfo.xcprivacy`; `ios.privacyManifests` creates it. Pod manifests (RN, expo-file-system/constants/application/system-ui/eas-client, RevenueCat) are aggregated at `pod install`, so only the app-level reasons are declared.
- Runtime: `appVersion` (store builds) with `MIRRA_EXPO_GO=1` → `sdkVersion` override in `app.config.ts` for the Expo Go day-test publish (`update:day-test` script + `ios-day-test.md`).
- Verified with a throwaway `expo prebuild --no-install` copy (deleted): Info.plist keys, entitlements, `PrivacyInfo.xcprivacy`, `EXUpdatesRuntimeVersion = 1.0.0`, ATS `NSAllowsArbitraryLoads false`.
- Tests: `npx tsx --test src/lib/config/links.test.ts` (3 pass); `npm run typecheck -w @mirra/mobile` clean.
- Runbook: `docs/09-runbooks/app-store-submission.md`.
