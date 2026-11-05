/**
 * Real Maestro CLI runner (Android default). Pins JAVA_HOME to a GA JDK 17/21: the maestro
 * launcher cannot parse early-access version strings such as "25-loom".
 */
import { createWriteStream, existsSync, mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { run, start } from "../../runner/exec.mjs";

const maestroBin = () => {
  if (process.env.E2E_MAESTRO_BIN) return process.env.E2E_MAESTRO_BIN;
  const home = path.join(os.homedir(), ".maestro/bin/maestro");
  return existsSync(home) ? home : "maestro";
};

const javaHome = async () => {
  if (process.env.E2E_JAVA_HOME) return process.env.E2E_JAVA_HOME;
  for (const v of ["21", "17"]) {
    try {
      const home = (await run("/usr/libexec/java_home", ["-v", v, "-F"])).trim();
      if (home) return home;
    } catch {
      /* try next */
    }
  }
  return process.env.JAVA_HOME;
};

/** Runs one flow file; resolves { ok, error } (never throws for a test failure). */
export const runMaestro = async ({ device, file, env, outDir, log }) => {
  mkdirSync(outDir, { recursive: true });
  const args = ["--device", device, "test", file, "--no-ansi", "--test-output-dir", outDir, "--format", "JUNIT", "--output", path.join(outDir, "report.xml")];
  for (const [k, v] of Object.entries(env)) args.push("-e", `${k}=${v}`);
  log(`▶ maestro ${path.basename(file)}`);
  const logFile = path.join(outDir, "maestro.log");
  const child = start(maestroBin(), args, {
    env: { ...process.env, JAVA_HOME: await javaHome(), MAESTRO_CLI_NO_ANALYTICS: "1", MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED: "true" },
    logStream: createWriteStream(logFile),
  });
  child.stdout.on("data", (d) => process.stdout.write(String(d).replace(/^/gm, "  ")));
  const code = await new Promise((r) => child.once("exit", r));
  return code === 0 ? { ok: true } : { ok: false, error: `maestro exit ${code} (see ${path.relative(process.cwd(), logFile)})` };
};
