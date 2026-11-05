/** Small process helpers shared by the drivers and the orchestrator. */
import { execFile, spawn } from "node:child_process";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Run a command, resolve stdout (string or Buffer). Rejects with stderr on non-zero exit. */
export const run = (cmd, args, { timeout = 60_000, encoding = "utf8", env, cwd } = {}) =>
  new Promise((resolve, reject) => {
    execFile(
      cmd,
      args,
      { timeout, encoding, cwd, maxBuffer: 64 * 1024 * 1024, env: env ?? process.env },
      (err, stdout, stderr) => {
        if (err) {
          const msg = String(stderr || err.message).trim().split("\n").slice(-3).join(" | ");
          reject(new Error(`${cmd} ${args.slice(0, 4).join(" ")} failed: ${msg}`));
        } else resolve(stdout);
      },
    );
  });

/** Like run() but never throws; returns { ok, out }. */
export const tryRun = async (cmd, args, opts) => {
  try {
    return { ok: true, out: await run(cmd, args, opts) };
  } catch (e) {
    return { ok: false, out: String(e.message) };
  }
};

/** Start a long-running child (own process group so teardown kills the whole tree). */
export const start = (cmd, args, { cwd, env, logStream } = {}) => {
  const child = spawn(cmd, args, {
    cwd,
    env: env ?? process.env,
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (logStream) {
    child.stdout.pipe(logStream, { end: false });
    child.stderr.pipe(logStream, { end: false });
  } else {
    child.stdout.resume();
    child.stderr.resume();
  }
  return child;
};

/** SIGTERM the process group, then SIGKILL after a grace period. */
export const stop = async (child, graceMs = 4000) => {
  if (!child || child.exitCode !== null || child.signalCode) return;
  const kill = (sig) => {
    try {
      process.kill(-child.pid, sig);
    } catch {
      try {
        child.kill(sig);
      } catch {
        /* already gone */
      }
    }
  };
  kill("SIGTERM");
  const done = new Promise((r) => child.once("exit", r));
  const timer = sleep(graceMs).then(() => "timeout");
  if ((await Promise.race([done, timer])) === "timeout") kill("SIGKILL");
};

/** Poll fn() until it returns truthy or the timeout elapses. */
export const waitFor = async (fn, { timeout = 60_000, interval = 1000, label = "condition" } = {}) => {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    try {
      last = await fn();
      if (last) return last;
    } catch (e) {
      last = e;
    }
    await sleep(interval);
  }
  throw new Error(`Timed out after ${timeout}ms waiting for ${label}${last instanceof Error ? `: ${last.message}` : ""}`);
};
