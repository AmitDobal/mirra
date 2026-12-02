/** Local stack for E2E: wrangler dev (isolated D1 state, heuristic AI) + Metro (Expo Go). */
import { createWriteStream, mkdirSync } from "node:fs";
import net from "node:net";
import path from "node:path";

import { run, start, waitFor } from "../../runner/exec.mjs";

export const freePort = (preferred = 0) =>
  new Promise((resolve) => {
    const srv = net.createServer();
    srv.once("error", () => resolve(freePort(0)));
    srv.listen(preferred, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });

const ok = async (url, match) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
  return res.ok && (!match || (await res.text()).includes(match));
};

/** Fresh D1 per run (`--persist-to`), migrations applied, AI forced to the offline heuristic adapter. */
export const startApi = async ({ root, port, inspectorPort, stateDir, logFile }) => {
  const apiDir = path.join(root, "apps/api");
  const wrangler = path.join(root, "node_modules/.bin/wrangler");
  mkdirSync(stateDir, { recursive: true });
  await run(wrangler, ["d1", "migrations", "apply", "mirra-db", "--local", "--persist-to", stateDir], {
    timeout: 180_000,
    cwd: apiDir,
    env: { ...process.env, CI: "1", WRANGLER_SEND_METRICS: "false" },
  }).catch((e) => {
    throw new Error(`D1 migrations failed: ${e.message}`);
  });
  const child = start(
    wrangler,
    [
      "dev",
      "--ip", "127.0.0.1",
      "--port", String(port),
      "--inspector-port", String(inspectorPort),
      "--persist-to", stateDir,
      "--var", "AI_PROVIDER:heuristic",
      "--var", "ALLOW_DEV_USER_HEADER:true",
      "--show-interactive-dev-session=false",
    ],
    { cwd: apiDir, env: { ...process.env, CI: "1", WRANGLER_SEND_METRICS: "false" }, logStream: createWriteStream(logFile) },
  );
  await waitFor(() => ok(`http://127.0.0.1:${port}/health`), { timeout: 120_000, label: "API /health" });
  return child;
};

export const startMetro = async ({ root, port, apiUrl, userId, logFile }) => {
  const mobileDir = path.join(root, "apps/mobile");
  const child = start(path.join(root, "node_modules/.bin/expo"), ["start", "--go", "--port", String(port), "--clear"], {
    cwd: mobileDir,
    env: {
      ...process.env,
      CI: "1",
      EXPO_NO_TELEMETRY: "1",
      EXPO_PUBLIC_API_BASE_URL: apiUrl,
      EXPO_PUBLIC_MIRRA_USER_ID: userId,
      EXPO_PUBLIC_ALLOW_DEV_AUTH: "true",
      // AMI-221: Expo Go only opens the exposdk runtime (app.config.ts switches on this).
      MIRRA_EXPO_GO: "1",
    },
    logStream: createWriteStream(logFile),
  });
  await waitFor(() => ok(`http://127.0.0.1:${port}/status`, "running"), { timeout: 180_000, label: "Metro /status" });
  return child;
};

/** Compile the bundle before the app asks for it, so the first flow step isn't a cold 2-min build. */
export const prewarmBundle = async (port, platform) => {
  const res = await fetch(`http://127.0.0.1:${port}/`, {
    headers: { "expo-platform": platform, accept: "application/expo+json,application/json" },
  });
  const manifest = await res.json().catch(() => null);
  const url = manifest?.launchAsset?.url ?? manifest?.bundleUrl;
  if (!url) return false;
  const bundle = await fetch(url.replace(/^http:\/\/[^/]+/, `http://127.0.0.1:${port}`), { signal: AbortSignal.timeout(600_000) });
  await bundle.arrayBuffer();
  return bundle.ok;
};
