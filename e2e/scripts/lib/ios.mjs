/**
 * Headless iOS simulator lifecycle. Uses `simctl boot` only — Simulator.app is never opened,
 * so nothing appears on screen and the host mouse/keyboard are never touched.
 */
import { createWriteStream } from "node:fs";

import { run, sleep, start, stop, tryRun } from "../../runner/exec.mjs";

const EXPO_GO_ID = "host.exp.Exponent";
const simctl = (args, opts) => run("xcrun", ["simctl", ...args], opts);

const listDevices = async () => JSON.parse(await simctl(["list", "devices", "-j"])).devices;

/** Find the named E2E simulator or create it on the newest iOS runtime. */
export const ensureSimulator = async (name, deviceType = "iPhone 16 Pro") => {
  for (const [runtime, devs] of Object.entries(await listDevices())) {
    const d = devs.find((x) => x.name === name && x.isAvailable !== false);
    if (d && runtime.includes("iOS")) return { udid: d.udid, state: d.state };
  }
  const runtimes = JSON.parse(await simctl(["list", "runtimes", "-j"])).runtimes.filter(
    (r) => r.platform === "iOS" && r.isAvailable,
  );
  const runtime = runtimes.sort((a, b) => a.version.localeCompare(b.version, undefined, { numeric: true })).pop();
  if (!runtime) throw new Error("No iOS simulator runtime installed (Xcode > Settings > Components).");
  const type = runtime.supportedDeviceTypes?.find((t) => t.name === deviceType) ?? runtime.supportedDeviceTypes?.find((t) => t.productFamily === "iPhone");
  const udid = (await simctl(["create", name, type?.identifier ?? deviceType, runtime.identifier])).trim();
  console.log(`[e2e] created simulator ${name} (${runtime.name}) ${udid}`);
  return { udid, state: "Shutdown" };
};

/** Boot without a window. Returns true when this run booted it (so teardown shuts it down). */
export const bootHeadless = async (udid, state) => {
  const booted = state !== "Booted";
  if (booted) {
    await simctl(["boot", udid]);
    await simctl(["bootstatus", udid, "-b"], { timeout: 300_000 });
  }
  // Autocorrect/prediction rewrite HID-typed words ("Shorter" -> "Setee"): turn them off.
  for (const key of ["KeyboardAutocorrection", "KeyboardPrediction", "KeyboardAutocapitalization", "KeyboardCheckSpelling", "KeyboardShowPredictionBar"])
    await tryRun("xcrun", ["simctl", "spawn", udid, "defaults", "write", "com.apple.Preferences", key, "-bool", "NO"]);
  return booted;
};

/**
 * Fresh Expo Go: reinstall (wipes AsyncStorage) + reset keychain (SecureStore survives uninstall)
 * + pre-answer Expo Go's own first-run prompts.
 */
export const resetExpoGo = async (udid, appPath) => {
  await tryRun("xcrun", ["simctl", "terminate", udid, EXPO_GO_ID]);
  await tryRun("xcrun", ["simctl", "uninstall", udid, EXPO_GO_ID]);
  await simctl(["keychain", udid, "reset"]);
  await simctl(["install", udid, appPath], { timeout: 180_000 });
  for (const key of ["EXDevMenuIsOnboardingFinished", "ExpoGoOnboardingFinished", "expo.go.hasGrantedNetworkPermission"])
    await simctl(["spawn", udid, "defaults", "write", EXPO_GO_ID, key, "-bool", "YES"]);
  // Expo Go's floating tools (gear) button sits over the app's top-right icons and eats taps.
  await simctl(["spawn", udid, "defaults", "write", EXPO_GO_ID, "EXDevMenuShowFloatingActionButton", "-bool", "NO"]);
};

/** `simctl io recordVideo` (headless). Returns a stop() that finalizes the mp4. */
export const startVideo = (udid, file, logFile) => {
  const child = start("xcrun", ["simctl", "io", udid, "recordVideo", "--codec", "h264", "--force", file], {
    logStream: logFile ? createWriteStream(logFile, { flags: "a" }) : undefined,
  });
  return async () => {
    if (child.exitCode !== null) return;
    try {
      process.kill(child.pid, "SIGINT");
    } catch {
      /* gone */
    }
    for (let i = 0; i < 20 && child.exitCode === null; i++) await sleep(250);
    await stop(child, 1000);
  };
};

export const shutdown = (udid) => tryRun("xcrun", ["simctl", "shutdown", udid], { timeout: 120_000 });

/** idb auto-spawns one companion per UDID; disconnect stops it and clears /tmp/idb/state. */
export const killIdbCompanion = async (udid) => {
  await tryRun(process.env.E2E_IDB_BIN ?? "idb", ["disconnect", udid]);
  await tryRun("pkill", ["-f", `idb_companion --udid ${udid}`]);
};

export const APP_ID = EXPO_GO_ID;
