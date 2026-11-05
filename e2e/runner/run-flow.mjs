#!/usr/bin/env node
/**
 * Headless flow runner (no host mouse). Runs Maestro-format flows through idb (iOS) or adb (Android).
 *
 *   node e2e/runner/run-flow.mjs --platform ios --device <UDID> --out e2e/artifacts/x -e EXPO_URL=exp://... flow.yaml
 *   node e2e/runner/run-flow.mjs --platform android --device emulator-5554 --dump   # print visible elements
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { createInterpreter, loadFlow } from "./commands.mjs";
import { createAdbDriver } from "./driver-adb.mjs";
import { createIdbDriver } from "./driver-idb.mjs";
import { onScreen } from "./match.mjs";

export const createDriver = (platform, device) =>
  platform === "ios" ? createIdbDriver({ udid: device }) : createAdbDriver({ serial: device });

/** Run flows sequentially; returns [{ flow, ok, ms, error }]. */
export const runFlows = async ({ platform, device, files, env = {}, outDir, log = console.log }) => {
  mkdirSync(outDir, { recursive: true });
  const driver = createDriver(platform, device);
  const results = [];
  for (const file of files) {
    const flow = loadFlow(file);
    const name = flow.config.name ?? path.basename(file, ".yaml");
    const flowOut = path.join(outDir, path.basename(file, ".yaml"));
    mkdirSync(flowOut, { recursive: true });
    const interp = createInterpreter({ driver, outDir: flowOut, log });
    log(`▶ ${name} (${platform}, native driver)`);
    const t0 = Date.now();
    try {
      await interp.runFlow(flow, env);
      results.push({ flow: name, ok: true, ms: Date.now() - t0 });
      log(`✔ ${name} passed in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    } catch (e) {
      results.push({ flow: name, ok: false, ms: Date.now() - t0, error: e.message });
      log(`✘ ${name} failed: ${e.message}`);
    }
  }
  return results;
};

const main = async () => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      platform: { type: "string" },
      device: { type: "string" },
      out: { type: "string", default: "e2e/artifacts/manual" },
      env: { type: "string", short: "e", multiple: true, default: [] },
      dump: { type: "boolean", default: false },
    },
  });
  if (!values.platform || !values.device) {
    console.error("usage: run-flow.mjs --platform ios|android --device <id> [--dump] [-e K=V] flow.yaml...");
    process.exit(2);
  }
  if (values.dump) {
    const t = await createDriver(values.platform, values.device).hierarchy();
    for (const e of t.els.filter((x) => onScreen(x, t.screen) && (x.label || x.value || x.id)))
      console.log(`${e.type.padEnd(14).slice(0, 14)} ${String(Math.round(e.x + e.w / 2)).padStart(4)},${String(Math.round(e.y + e.h / 2)).padStart(4)}  ${JSON.stringify(e.label)}${e.value ? ` value=${JSON.stringify(e.value)}` : ""}${e.id ? ` id=${e.id}` : ""}`);
    return;
  }
  const env = Object.fromEntries(values.env.map((kv) => [kv.slice(0, kv.indexOf("=")), kv.slice(kv.indexOf("=") + 1)]));
  const results = await runFlows({ platform: values.platform, device: values.device, files: positionals, env, outDir: values.out });
  process.exit(results.every((r) => r.ok) ? 0 : 1);
};

if (import.meta.url === `file://${process.argv[1]}`) await main();
