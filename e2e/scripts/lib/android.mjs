/**
 * Headless Android emulator lifecycle: `-no-window -no-audio -no-snapshot-load`.
 * Input stays inside the emulator (Maestro / adb), never the host mouse.
 */
import { createWriteStream, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { run, sleep, start, stop, tryRun, waitFor } from "../../runner/exec.mjs";

export const SDK = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT ?? path.join(os.homedir(), "Library/Android/sdk");
export const ADB = path.join(SDK, "platform-tools/adb");
const EMULATOR = path.join(SDK, "emulator/emulator");
export const APP_ID = "host.exp.exponent";

const adb = (serial, args, opts) => run(ADB, ["-s", serial, ...args], opts);

const runningEmulators = async () => {
  const out = await run(ADB, ["devices"]);
  return [...out.matchAll(/^(emulator-\d+)\s+device$/gm)].map((m) => m[1]);
};

const avdOf = async (serial) => {
  const r = await tryRun(ADB, ["-s", serial, "emu", "avd", "name"]);
  return r.ok ? r.out.split("\n")[0].trim() : "";
};

/**
 * Reuse a running emulator for the AVD, else boot one headless on a free console port.
 * Returns { serial, child } — child is set only when this run started it.
 */
export const ensureEmulator = async (avd, logFile) => {
  if (!existsSync(EMULATOR)) throw new Error(`Android emulator not found at ${EMULATOR} (set ANDROID_HOME)`);
  for (const s of await runningEmulators()) if ((await avdOf(s)) === avd) return { serial: s, child: null };
  const used = new Set((await runningEmulators()).map((s) => Number(s.split("-")[1])));
  let port = 5560;
  while (used.has(port)) port += 2;
  const serial = `emulator-${port}`;
  const args = ["-avd", avd, "-port", String(port), "-no-window", "-no-audio", "-no-snapshot-load", "-no-snapshot-save", "-no-boot-anim", "-memory", "4096"];
  if (process.env.E2E_EMULATOR_READ_ONLY === "1") args.push("-read-only");
  console.log(`[e2e] booting ${avd} headless as ${serial}`);
  const child = start(EMULATOR, args, { logStream: createWriteStream(logFile, { flags: "a" }) });
  await waitFor(async () => (await runningEmulators()).includes(serial), { timeout: 120_000, label: "emulator on adb" });
  await waitFor(async () => (await adb(serial, ["shell", "getprop", "sys.boot_completed"])).trim() === "1", {
    timeout: 300_000,
    interval: 2000,
    label: "sys.boot_completed",
  });
  return { serial, child };
};

/** Animations off = faster, deterministic hierarchy dumps. */
export const prepareDevice = async (serial, ports) => {
  for (const k of ["window_animation_scale", "transition_animation_scale", "animator_duration_scale"])
    await adb(serial, ["shell", "settings", "put", "global", k, "0"]);
  for (const p of ports) await adb(serial, ["reverse", `tcp:${p}`, `tcp:${p}`]);
};

export const ensureExpoGo = async (serial, apkInfo) => {
  const out = await adb(serial, ["shell", "dumpsys", "package", APP_ID]);
  const have = out.match(/versionName=(\S+)/)?.[1];
  if (have) return have;
  const { apk, version } = await apkInfo();
  await adb(serial, ["install", "-r", apk], { timeout: 300_000 });
  return version;
};

/** Fresh Expo Go state (AsyncStorage + SecureStore) and pre-granted notification permission. */
export const resetExpoGo = async (serial) => {
  await adb(serial, ["shell", "pm", "clear", APP_ID]);
  await tryRun(ADB, ["-s", serial, "shell", "pm", "grant", APP_ID, "android.permission.POST_NOTIFICATIONS"]);
};

export const openUrl = (serial, url) =>
  adb(serial, ["shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", url, APP_ID]);

/** Chunked `screenrecord` (3 min cap per file). Returns stop() that pulls the mp4s into dir. */
export const startVideo = (serial, dir, prefix) => {
  let alive = true;
  let n = 0;
  let child = null;
  const files = [];
  const loop = (async () => {
    while (alive) {
      const remote = `/sdcard/e2e-${prefix}-${n++}.mp4`;
      files.push(remote);
      child = start(ADB, ["-s", serial, "shell", "screenrecord", "--bit-rate", "4000000", "--time-limit", "180", remote]);
      await new Promise((r) => child.once("exit", r));
    }
  })();
  return async () => {
    alive = false;
    await tryRun(ADB, ["-s", serial, "shell", "pkill", "-INT", "screenrecord"]);
    await sleep(1500);
    await stop(child, 2000);
    await loop;
    for (const [i, remote] of files.entries()) {
      await tryRun(ADB, ["-s", serial, "pull", remote, path.join(dir, `${prefix}-${i}.mp4`)], { timeout: 120_000 });
      await tryRun(ADB, ["-s", serial, "shell", "rm", "-f", remote]);
    }
  };
};

export const teardown = async (serial, child, ports) => {
  for (const p of ports) await tryRun(ADB, ["-s", serial, "reverse", "--remove", `tcp:${p}`]);
  if (child) {
    await tryRun(ADB, ["-s", serial, "emu", "kill"]);
    await stop(child, 15_000);
  }
};
