#!/usr/bin/env node
/**
 * One-command headless E2E smoke. Never opens Simulator.app / an emulator window and never
 * drives the host mouse or keyboard (no osascript, no cliclick).
 *
 *   npm run e2e:ios                     # idb driver on a headless simulator
 *   npm run e2e:android                 # Maestro on a -no-window emulator
 *   node e2e/scripts/e2e.mjs --platform android --driver native --flows smoke-core
 *   npm run e2e:visual:se               # same sweep on the small phone (`--device mirra-e2e-se`)
 *   npm run e2e:visual:female           # same sweep, seeded user is female (`--seed-sex female`)
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { stop } from "../runner/exec.mjs";
import { createDriver, runFlows } from "../runner/run-flow.mjs";
import * as android from "./lib/android.mjs";
import { androidExpoGo, iosExpoGo } from "./lib/expo-go.mjs";
import * as ios from "./lib/ios.mjs";
import { runMaestro } from "./lib/maestro.mjs";
import { freePort, prewarmBundle, startApi, startMetro } from "./lib/servers.mjs";
import { seed } from "./seed.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const FLOW_DIR = path.join(ROOT, "e2e/maestro");
// onboarding flows need the un-seeded user; the rest run on the seeded user.
const FLOW_ORDER = [
  "onboarding-fresh",
  "onboarding-v3-you",
  "onboarding-v3-plan",
  "onboarding-persona-consistent",
  "smoke-core",
  "exercise-hub",
  "templates",
  "smoke-visual",
  // AMI-237: runs last, on the same seeded user with the entitlement taken away.
  "templates-free",
];
// smoke-visual (AMI-215) runs via `npm run e2e:visual`; the default run keeps the functional flows.
const DEFAULT_FLOWS = FLOW_ORDER.filter((f) => f !== "smoke-visual");
const SEEDED_FLOWS = new Set(["smoke-core", "exercise-hub", "templates", "smoke-visual", "templates-free"]);
// AMI-237: seeded and onboarded, but free (dev entitlement `expired`).
const FREE_TEMPLATE_FLOWS = new Set(["templates-free"]);

/** `<flow>.expect.json`: dotted paths in GET /v1/me that must equal the given values. */
const expectMe = async (api, user, flow) => {
  const file = path.join(FLOW_DIR, `${flow}.expect.json`);
  if (!existsSync(file)) return null;
  const me = await (await fetch(`${api}/v1/me`, { headers: { "x-mirra-user-id": user } })).json();
  for (const [k, want] of Object.entries(JSON.parse(readFileSync(file, "utf8")))) {
    const got = k.split(".").reduce((o, key) => o?.[key], me);
    if (got !== want) return `GET /v1/me ${k}: want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`;
  }
  log(`  /v1/me matches ${flow}.expect.json`);
  return null;
};

const { values } = parseArgs({
  options: {
    platform: { type: "string" },
    driver: { type: "string" }, // maestro | native
    flows: { type: "string", default: DEFAULT_FLOWS.join(",") },
    sim: { type: "string", default: process.env.E2E_IOS_SIM ?? "mirra-e2e" },
    // iOS simulator name; same as --sim and wins over it (`--device mirra-e2e-se` = iPhone SE).
    device: { type: "string" },
    avd: { type: "string", default: process.env.E2E_AVD ?? "Medium_Phone_API_36" },
    keep: { type: "boolean", default: false }, // leave device booted
    // Dev-only EXPO_PUBLIC_FORCE_REDUCED_MOTION=1 (AMI-202) for the Metro bundle; never via host UI.
    "reduced-motion": { type: "boolean", default: false },
    // Profile sex of the seeded user: male | female | unspecified (AMI-233 sex-aware imagery).
    "seed-sex": { type: "string", default: "male" },
  },
});
if (values.device) values.sim = values.device;
const platform = values.platform;
if (!["ios", "android"].includes(platform)) {
  console.error("usage: e2e.mjs --platform ios|android [--driver maestro|native] [--flows a,b] [--device <sim name>] [--keep]");
  process.exit(2);
}
const driverKind = values.driver ?? (platform === "ios" ? "native" : "maestro");
const flows = FLOW_ORDER.filter((f) => values.flows.split(",").includes(f));
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const runId = `e2e-${platform}-${Date.now().toString(36)}`;
if (values["reduced-motion"]) process.env.EXPO_PUBLIC_FORCE_REDUCED_MOTION = "1";
const simTag = platform === "ios" && values.sim !== "mirra-e2e" ? `-${values.sim.replace(/[^a-z0-9-]/gi, "")}` : "";
const deviceTag = `${simTag}${values["seed-sex"] === "male" ? "" : `-${values["seed-sex"].replace(/[^a-z]/gi, "")}`}`;
const outDir = path.join(ROOT, "e2e/artifacts", `${platform}-${stamp}${deviceTag}${values["reduced-motion"] ? "-rm" : ""}`);
mkdirSync(outDir, { recursive: true });
const log = (m) => console.log(`[e2e] ${m}`);

const cleanups = [];
let tornDown = false;
const teardown = async () => {
  if (tornDown) return;
  tornDown = true;
  log("teardown…");
  for (const fn of cleanups.reverse()) await fn().catch((e) => log(`cleanup: ${e.message}`));
};
process.on("SIGINT", () => void teardown().then(() => process.exit(130)));
process.on("SIGTERM", () => void teardown().then(() => process.exit(143)));

const results = [];
try {
  // 1. Ports + local stack
  // E2E_API_PORT / E2E_METRO_PORT pin ports when parallel runs share the machine.
  const apiPort = await freePort(Number(process.env.E2E_API_PORT) || 8899);
  const metroPort = await freePort(Number(process.env.E2E_METRO_PORT) || 8199);
  const inspectorPort = await freePort(0);
  const apiUrl = `http://127.0.0.1:${apiPort}`;
  log(`run ${runId} → ${path.relative(ROOT, outDir)} (api :${apiPort}, metro :${metroPort}, driver ${driverKind})`);

  const stateDir = path.join(ROOT, "e2e/.state", runId);
  cleanups.push(async () => rmSync(stateDir, { recursive: true, force: true }));
  const api = await startApi({ root: ROOT, port: apiPort, inspectorPort, stateDir, logFile: path.join(outDir, "api.log") });
  cleanups.push(() => stop(api));
  log("API ready");

  const metro = await startMetro({ root: ROOT, port: metroPort, apiUrl, userId: runId, logFile: path.join(outDir, "metro.log") });
  cleanups.push(() => stop(metro));
  log("Metro ready");

  // 2. Headless device
  let device;
  let reset;
  let openApp;
  let video;
  let appId;
  if (platform === "ios") {
    const appPath = await iosExpoGo(ROOT);
    const sim = await ios.ensureSimulator(values.sim);
    const booted = await ios.bootHeadless(sim.udid, sim.state);
    device = sim.udid;
    if (booted && !values.keep) cleanups.push(() => ios.shutdown(device));
    await ios.killIdbCompanion(device); // never reuse a companion from an earlier boot
    cleanups.push(() => ios.killIdbCompanion(device));
    appId = ios.APP_ID;
    const drv = createDriver("ios", device);
    reset = () => ios.resetExpoGo(device, appPath);
    openApp = (url) => drv.openLink(url);
    video = (name) => ios.startVideo(device, path.join(outDir, `${name}.mp4`), path.join(outDir, "video.log"));
    log(`simulator ${values.sim} ${device} (headless, ${booted ? "booted now" : "already booted"})`);
  } else {
    const emu = await android.ensureEmulator(values.avd, path.join(outDir, "emulator.log"));
    device = emu.serial;
    cleanups.push(() => android.teardown(device, values.keep ? null : emu.child, [apiPort, metroPort]));
    await android.prepareDevice(device, [apiPort, metroPort]);
    log(`emulator ${values.avd} ${device} (Expo Go ${await android.ensureExpoGo(device, () => androidExpoGo(ROOT))})`);
    appId = android.APP_ID;
    reset = () => android.resetExpoGo(device);
    openApp = (url) => android.openUrl(device, url);
    video = (name) => android.startVideo(device, outDir, name);
  }

  log("prewarming JS bundle…");
  await prewarmBundle(metroPort, platform).catch((e) => log(`prewarm skipped: ${e.message}`));

  // 3. Flows
  const expoUrl = `exp://127.0.0.1:${metroPort}`;
  const env = { APP_ID: appId, EXPO_URL: expoUrl, API_URL: apiUrl, USER_ID: runId };
  let seeded = false;
  for (const flow of flows) {
    if (SEEDED_FLOWS.has(flow) && !seeded) {
      await seed({ api: apiUrl, user: runId, sex: values["seed-sex"], log: (m) => log(m) });
      seeded = true;
    }
    if (FREE_TEMPLATE_FLOWS.has(flow)) {
      const res = await fetch(`${apiUrl}/v1/credits/dev/entitlement`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-mirra-user-id": runId },
        body: JSON.stringify({ status: "expired" }),
      });
      if (!res.ok) throw new Error(`could not make ${runId} free: ${res.status}`);
      log(`${runId} is now free`);
    }
    if (flow.startsWith("onboarding") && flow !== flows[0]) {
      // PUT /v1/onboarding is 409 for an onboarded user: hard-delete the account so the next persona starts fresh.
      await fetch(`${apiUrl}/v1/me`, { method: "DELETE", headers: { "x-mirra-user-id": runId } });
    }
    await reset();
    const stopVideo = video(flow);
    await openApp(expoUrl);
    const file = path.join(FLOW_DIR, `${flow}.yaml`);
    const t0 = Date.now();
    const res =
      driverKind === "maestro"
        ? await runMaestro({ device, file, env, outDir: path.join(outDir, flow), log })
        : (await runFlows({ platform, device, files: [file], env, outDir }))[0];
    await stopVideo();
    const check = res.ok ? await expectMe(apiUrl, runId, flow) : null;
    results.push({ ...res, ...(check ? { ok: false, error: check } : {}), flow, ms: Date.now() - t0 });
  }
} catch (e) {
  log(`ERROR ${e.message}`);
  results.push({ flow: "setup", ok: false, error: e.message });
} finally {
  await teardown();
}

writeFileSync(path.join(outDir, "summary.json"), JSON.stringify({ platform, driver: driverKind, runId, results }, null, 2));
console.log(`\n== E2E ${platform} (${driverKind}) ==`);
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.flow.padEnd(18)} ${r.ms ? `${(r.ms / 1000).toFixed(1)}s` : ""}${r.error ? `  ${r.error}` : ""}`);
console.log(`artifacts: ${path.relative(ROOT, outDir)}`);
process.exit(results.length > 0 && results.every((r) => r.ok) ? 0 : 1);
