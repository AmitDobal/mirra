/**
 * Interpreter for the Maestro YAML subset used by e2e/maestro/*.yaml.
 * Same flow files run under real Maestro (Android) and under this runner (iOS idb / Android adb).
 */
import { appendFileSync, readFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { parseAllDocuments } from "yaml";

import { sleep } from "./exec.mjs";
import {
  center,
  describeSelector,
  findVisible,
  fingerprint,
  fullyOnScreen,
  elementMatches,
  normalizeSelector,
  onScreen,
  parsePoint,
} from "./match.mjs";

const LOOKUP_MS = Number(process.env.E2E_LOOKUP_TIMEOUT_MS ?? 10_000);

export const loadFlow = (file) => {
  const docs = parseAllDocuments(readFileSync(file, "utf8")).map((d) => d.toJS());
  const [config, commands] = docs.length > 1 ? docs : [{}, docs[0]];
  if (!Array.isArray(commands)) throw new Error(`${file}: expected a command list`);
  return { config: config ?? {}, commands, file };
};

const interpolate = (v, env) => {
  if (typeof v === "string") return v.replace(/\$\{([A-Za-z0-9_]+)\}/g, (_, k) => env[k] ?? "");
  if (Array.isArray(v)) return v.map((x) => interpolate(x, env));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, interpolate(x, env)]));
  return v;
};

export const createInterpreter = ({ driver, outDir, log = console.log }) => {
  let step = 0;
  // Word audit input: every distinct visible-label set is appended to screens.jsonl.
  const seenScreens = new Set();
  const tree = async () => {
    const t = await driver.hierarchy();
    try {
      const els = t.els.filter((e) => onScreen(e, t.screen) && e.label).map((e) => [e.type, e.label, Math.round(e.y)]);
      const key = els.map((e) => e[1]).join("\n");
      if (els.length && !seenScreens.has(key)) {
        seenScreens.add(key);
        appendFileSync(path.join(outDir, "screens.jsonl"), `${JSON.stringify(els)}\n`);
      }
    } catch {
      /* audit capture never breaks a flow */
    }
    return t;
  };
  /** Polling reads tolerate transient driver errors (app relaunching, dump while animating). */
  const safeTree = () => tree().catch(() => ({ els: [], screen: { w: 1, h: 1 } }));

  const waitVisible = async (sel, timeout = LOOKUP_MS) => {
    const end = Date.now() + timeout;
    do {
      const t = await safeTree();
      const el = findVisible(t, sel);
      if (el) return el;
      await sleep(400);
    } while (Date.now() < end);
    return null;
  };

  const waitGone = async (sel, timeout = LOOKUP_MS) => {
    const end = Date.now() + timeout;
    do {
      const t = await safeTree();
      if (t.els.length && !findVisible(t, sel)) return true;
      await sleep(400);
    } while (Date.now() < end);
    return false;
  };

  const settle = async (timeout = 5000) => {
    const end = Date.now() + timeout;
    let prev = fingerprint(await tree());
    while (Date.now() < end) {
      await sleep(400);
      const next = fingerprint(await tree());
      if (next === prev) return;
      prev = next;
    }
  };

  const tapOn = async (raw) => {
    const sel = normalizeSelector(raw);
    if (sel.point) {
      const p = parsePoint(sel.point, (await tree()).screen);
      return driver.tap(p.x, p.y);
    }
    let el = await waitVisible(sel);
    if (!el) {
      if (sel.optional) return "skipped (not visible)";
      throw new Error(`Element not found: ${describeSelector(sel)}`);
    }
    // Screens slide in while their elements are already in the a11y tree; a tap mid-transition
    // is dropped. Wait (≤2s) until the target's frame is the same on two consecutive reads.
    let last = null;
    for (let i = 0; i < 8; i++) {
      await sleep(250);
      last = await safeTree();
      const again = findVisible(last, sel);
      if (!again) break;
      const same = Math.abs(again.x - el.x) < 1 && Math.abs(again.y - el.y) < 1;
      el = again;
      if (same) break;
    }
    const before = fingerprint(last?.els.length ? last : await tree());
    const { x, y } = center(el);
    await driver.tap(x, y);
    if (sel.retryTapIfNoChange === false) return;
    // First tap after a screen transition / keyboard focus change is sometimes swallowed.
    await sleep(1200);
    if (fingerprint(await tree()) === before) {
      await driver.tap(x, y);
      return "retapped (no UI change)";
    }
  };

  const scrollUntilVisible = async (raw) => {
    const opts = typeof raw === "string" ? { element: raw } : raw;
    const sel = normalizeSelector(opts.element);
    const dir = String(opts.direction ?? "DOWN").toUpperCase();
    const end = Date.now() + Number(opts.timeout ?? 20_000);
    let prev = null;
    while (Date.now() < end) {
      const t = await tree();
      const hits = t.els.filter((e) => onScreen(e, t.screen) && elementMatches(e, sel));
      if (hits.some((e) => fullyOnScreen(e, t.screen))) return;
      // Reached the end of the scroll view: accept a match that is on screen but clipped.
      const fp = fingerprint(t);
      if (hits.length && fp === prev) return "end of scroll";
      prev = fp;
      // Slow drag (no fling): a fast swipe's momentum can carry a clipped match past the viewport.
      // A clipped match gets a half-length nudge so it lands fully on screen.
      await swipeDir(dir === "DOWN" ? "UP" : dir === "UP" ? "DOWN" : dir === "RIGHT" ? "LEFT" : "RIGHT", t.screen, {
        duration: 0.9,
        scale: hits.length ? 0.5 : 1,
      });
      await sleep(700);
    }
    if (!opts.optional) throw new Error(`scrollUntilVisible: ${describeSelector(sel)} never became visible`);
  };

  /** Finger direction (Maestro `swipe: direction`). */
  const swipeDir = (dir, s, { duration, scale = 1 } = {}) => {
    const W = s.w;
    const H = s.h;
    const d = 0.2 * scale; // half-travel as a share of the screen
    const m = {
      UP: [W / 2, H * (0.5 + d), W / 2, H * (0.5 - d)],
      DOWN: [W / 2, H * (0.5 - d), W / 2, H * (0.5 + d)],
      LEFT: [W * (0.5 + 1.75 * d), H / 2, W * (0.5 - 1.75 * d), H / 2],
      RIGHT: [W * (0.5 - 1.75 * d), H / 2, W * (0.5 + 1.75 * d), H / 2],
    }[dir];
    if (!m) throw new Error(`bad swipe direction ${dir}`);
    return duration ? driver.swipe(...m, duration) : driver.swipe(...m);
  };

  const screenshot = async (name) => {
    const file = path.join(outDir, `${String(name).replace(/\.png$/, "")}.png`);
    await driver.screenshot(file);
    // Word audit input (scripts/copy/word-audit.mjs): visible labels next to each screenshot.
    try {
      const t = await driver.hierarchy();
      const els = t.els.filter((e) => onScreen(e, t.screen) && (e.label || e.value));
      const rows = els.map((e) => ({ type: e.type, label: e.label, value: e.value, y: Math.round(e.y), h: Math.round(e.h) }));
      await writeFile(file.replace(/\.png$/, ".labels.json"), JSON.stringify({ screen: t.screen, els: rows }));
    } catch {
      /* audit capture never breaks a flow */
    }
    return file;
  };

  const conditionHolds = async (when) => {
    if (!when) return true;
    if (when.platform && String(when.platform).toLowerCase() !== driver.platform) return false;
    if (when.visible && !(await waitVisible(normalizeSelector(when.visible), 1500))) return false;
    if (when.notVisible && findVisible(await tree(), normalizeSelector(when.notVisible))) return false;
    return true;
  };

  const exec = async (cmd, ctx) => {
    const [name, rawArg] = typeof cmd === "string" ? [cmd, null] : Object.entries(cmd)[0];
    const arg = interpolate(rawArg, ctx.env);
    switch (name) {
      case "launchApp":
      case "startRecording":
      case "stopRecording":
        return "no-op (orchestrator owns app launch + recording)";
      case "openLink":
        return driver.openLink(typeof arg === "string" ? arg : arg.link);
      case "tapOn":
        return tapOn(arg);
      case "holdOn": {
        // Stationary press (iOS: zero-length idb swipe). Not a Maestro command: iOS runner only.
        const sel = normalizeSelector(arg);
        const el = await waitVisible(sel);
        if (!el) throw new Error(`Element not found: ${describeSelector(sel)}`);
        const { x, y } = center(el);
        return driver.swipe(x, y, x, y, Number(sel.duration ?? 1800) / 1000);
      }
      case "assertVisible": {
        const sel = normalizeSelector(arg);
        if (!(await waitVisible(sel))) throw new Error(`Assertion failed: ${describeSelector(sel)} not visible`);
        return;
      }
      case "assertNotVisible": {
        const sel = normalizeSelector(arg);
        if (!(await waitGone(sel))) throw new Error(`Assertion failed: ${describeSelector(sel)} still visible`);
        return;
      }
      case "extendedWaitUntil": {
        const timeout = Number(arg.timeout ?? 30_000);
        if (arg.visible && !(await waitVisible(normalizeSelector(arg.visible), timeout)))
          throw new Error(`extendedWaitUntil: ${describeSelector(normalizeSelector(arg.visible))} not visible after ${timeout}ms`);
        if (arg.notVisible && !(await waitGone(normalizeSelector(arg.notVisible), timeout)))
          throw new Error(`extendedWaitUntil: ${describeSelector(normalizeSelector(arg.notVisible))} still visible`);
        return;
      }
      case "inputText":
        return driver.inputText(String(arg));
      case "eraseText":
        return driver.eraseText(typeof arg === "number" ? arg : (arg?.charactersToErase ?? 50));
      case "hideKeyboard":
        return driver.hideKeyboard();
      case "pressKey":
        return driver.pressKey(arg);
      case "back":
        return driver.back();
      case "scroll":
        return swipeDir("UP", (await tree()).screen);
      case "swipe": {
        const s = (await tree()).screen;
        if (arg.direction) return swipeDir(String(arg.direction).toUpperCase(), s);
        const a = parsePoint(arg.start, s);
        const b = parsePoint(arg.end, s);
        return driver.swipe(a.x, a.y, b.x, b.y, (arg.duration ?? 400) / 1000);
      }
      case "scrollUntilVisible":
        return scrollUntilVisible(arg);
      case "takeScreenshot":
        return screenshot(typeof arg === "string" ? arg : arg.path);
      case "waitForAnimationToEnd":
        return settle(Number(arg?.timeout ?? 5000));
      case "runFlow": {
        const spec = typeof arg === "string" ? { file: arg } : arg;
        if (!(await conditionHolds(spec.when))) return "skipped (condition false)";
        const env = { ...ctx.env, ...(spec.env ?? {}) };
        if (spec.commands) return runCommands(spec.commands, { ...ctx, env });
        const sub = loadFlow(path.resolve(path.dirname(ctx.file), spec.file));
        return runCommands(sub.commands, { file: sub.file, env: { ...(sub.config.env ?? {}), ...env } });
      }
      default:
        throw new Error(`Unsupported command: ${name}`);
    }
  };

  const runCommands = async (commands, ctx) => {
    for (const cmd of commands) {
      step += 1;
      const label = typeof cmd === "string" ? cmd : `${Object.keys(cmd)[0]} ${JSON.stringify(Object.values(cmd)[0])}`;
      const t0 = Date.now();
      try {
        const note = await exec(cmd, ctx);
        log(`  ✓ [${step}] ${label.slice(0, 110)} (${Date.now() - t0}ms)${typeof note === "string" && !note.startsWith("/") ? ` ${note}` : ""}`);
      } catch (e) {
        log(`  ✗ [${step}] ${label.slice(0, 110)} (${Date.now() - t0}ms)\n    ${e.message}`);
        await screenshot(`FAIL-step${step}`).catch(() => {});
        await writeFile(path.join(outDir, `FAIL-step${step}-hierarchy.json`), JSON.stringify(await tree().catch(() => ({})), null, 1)).catch(() => {});
        throw e;
      }
    }
  };

  return {
    runFlow: (flow, env) => runCommands(flow.commands, { file: flow.file, env: { ...(flow.config.env ?? {}), ...env } }),
    tree,
  };
};
