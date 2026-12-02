/**
 * iOS driver: Meta idb against a headless simulator (booted with `simctl boot`, no Simulator.app).
 * Touches/keys go through idb_companion's simulator HID channel, never the host mouse.
 */
import { run, sleep, tryRun } from "./exec.mjs";

const IDB = process.env.E2E_IDB_BIN ?? "idb";

export const createIdbDriver = ({ udid }) => {
  const idb = async (args, opts) => {
    try {
      return await run(IDB, [...args, "--udid", udid], opts);
    } catch (e) {
      // Stale companion (died, or bound to a previous boot of this simulator): drop it so idb
      // spawns a fresh one, then retry once.
      if (!/Failed to connect to companion|Mach port invalid|device disconnected/.test(e.message)) throw e;
      await tryRun(IDB, ["disconnect", udid]);
      await tryRun("pkill", ["-f", `idb_companion --udid ${udid}`]);
      await sleep(500);
      return run(IDB, [...args, "--udid", udid], opts);
    }
  };
  let screen = { w: 402, h: 874 };

  const hierarchy = async () => {
    const raw = await idb(["ui", "describe-all"], { timeout: 30_000 });
    const nodes = JSON.parse(raw);
    const els = [];
    for (const n of nodes) {
      const f = n.frame ?? {};
      if (n.type === "Application") {
        if (f.width > 0) screen = { w: f.width, h: f.height };
        continue;
      }
      els.push({
        label: n.AXLabel ?? "",
        value: n.AXValue ?? "",
        id: n.AXUniqueId ?? "",
        type: n.type ?? "",
        x: f.x ?? 0,
        y: f.y ?? 0,
        w: f.width ?? 0,
        h: f.height ?? 0,
        enabled: n.enabled !== false,
        state: (n.traits ?? []).join(","),
      });
    }
    return { els, screen };
  };

  const tap = (x, y) => idb(["ui", "tap", String(Math.round(x)), String(Math.round(y))]);

  const swipe = (x1, y1, x2, y2, durationSec = 0.35) =>
    idb([
      "ui",
      "swipe",
      String(Math.round(x1)),
      String(Math.round(y1)),
      String(Math.round(x2)),
      String(Math.round(y2)),
      "--duration",
      String(durationSec),
    ]);

  const isInput = (e) => /TextField|TextArea|SearchField|TextView/.test(e.type);
  const inputValues = async () => new Map((await hierarchy()).els.filter(isInput).map((e) => [`${e.label}@${Math.round(e.y)}`, e.value]));

  const eraseText = async (n = 50) => {
    for (let i = 0; i < n; i++) {
      await idb(["ui", "key", "42"]); // HID backspace
      await sleep(40);
    }
  };

  /**
   * React Native controlled inputs drop or reorder fast HID bursts, and the first keys can land
   * before focus settles. Type in small chunks, read back the field that changed (empty fields
   * report their placeholder as the value), and if the typed part isn't exactly `text`, erase it
   * and retype one character at a time.
   */
  const inputText = async (text) => {
    await sleep(400);
    const before = await inputValues();
    for (let attempt = 0; attempt < 3; attempt++) {
      const chunk = attempt === 0 ? 3 : 1;
      for (let i = 0; i < text.length; i += chunk) {
        await idb(["ui", "text", text.slice(i, i + chunk)]);
        await sleep(attempt === 0 ? 100 : 180);
      }
      await sleep(300);
      const after = await inputValues();
      const changed = [...after].find(([k, v]) => before.get(k) !== v);
      if (!changed) return; // field not exposed to a11y; nothing to verify
      const prev = before.get(changed[0]) ?? "";
      const typed = changed[1].startsWith(prev) ? changed[1].slice(prev.length) : changed[1];
      if (typed === text) return;
      await eraseText(typed.length + 1);
      await sleep(300);
    }
    throw new Error(`inputText: field never showed "${text}"`);
  };

  const pressKey = async (key) => {
    const codes = { enter: "40", backspace: "42", tab: "43", escape: "41" };
    const code = codes[String(key).toLowerCase()];
    if (code) await idb(["ui", "key", code]);
    else if (String(key).toLowerCase() === "home") await idb(["ui", "button", "HOME"]);
    else throw new Error(`pressKey ${key} not supported on iOS`);
  };

  /** iOS has no system back: try a "Back"/"Go back" control, else an edge swipe. */
  const back = async () => {
    const { els } = await hierarchy();
    const b = els.find((e) => /^(back|go back|close)$/i.test(e.label) && e.y < 160);
    if (b) await tap(b.x + b.w / 2, b.y + b.h / 2);
    else await swipe(2, screen.h / 2, screen.w * 0.7, screen.h / 2, 0.25);
  };

  const screenshot = (file) => run("xcrun", ["simctl", "io", udid, "screenshot", file], { timeout: 30_000 });

  /** Opens a URL; auto-accepts SpringBoard's "Open in “Expo Go”?" prompt if it shows. */
  const openLink = async (url) => {
    await run("xcrun", ["simctl", "openurl", udid, url]);
    for (let i = 0; i < 6; i++) {
      await sleep(700);
      const r = await idb(["ui", "describe-all"], { timeout: 20_000 }).catch(() => null);
      if (!r) continue;
      const nodes = JSON.parse(r);
      if (!nodes.some((n) => /^Open in /.test(n.AXLabel ?? ""))) continue;
      const open = nodes.find((n) => n.AXLabel === "Open" && n.type === "Button");
      if (open) {
        const f = open.frame;
        await tap(f.x + f.width / 2, f.y + f.height / 2);
        return;
      }
    }
  };

  const hideKeyboard = async () => {
    /* Simulator runs with the hardware keyboard; the soft keyboard never covers the UI. */
  };

  return {
    platform: "ios",
    hierarchy,
    tap,
    swipe,
    inputText,
    eraseText,
    pressKey,
    back,
    screenshot,
    openLink,
    hideKeyboard,
    get screen() {
      return screen;
    },
  };
};
