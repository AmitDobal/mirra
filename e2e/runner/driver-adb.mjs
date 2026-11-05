/**
 * Android driver: adb + uiautomator against a windowless emulator (`emulator -no-window`).
 * Fallback for when Maestro is unavailable; input is injected inside the emulator only.
 */
import { run, sleep, tryRun } from "./exec.mjs";

const ADB = process.env.E2E_ADB_BIN ?? "adb";

const decode = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#10;/g, "\n")
    .replace(/&amp;/g, "&");

const attr = (node, name) => {
  const m = node.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? decode(m[1]) : "";
};

export const createAdbDriver = ({ serial }) => {
  const adb = (args, opts) => run(ADB, ["-s", serial, ...args], opts);
  let screen = null;

  const size = async () => {
    if (screen) return screen;
    const out = await adb(["shell", "wm", "size"]);
    const m = out.match(/(\d+)x(\d+)\s*$/m);
    screen = { w: Number(m[1]), h: Number(m[2]) };
    return screen;
  };

  const hierarchy = async () => {
    await size();
    let xml = "";
    for (let i = 0; i < 4 && !xml.includes("<hierarchy"); i++) {
      const r = await tryRun(ADB, ["-s", serial, "exec-out", "uiautomator", "dump", "/dev/tty"], {
        timeout: 30_000,
      });
      xml = r.ok ? r.out : "";
      if (!xml.includes("<hierarchy")) await sleep(500);
    }
    if (!xml.includes("<hierarchy")) throw new Error("uiautomator dump failed");
    const els = [];
    for (const m of xml.matchAll(/<node\s[^>]*?\/?>/g)) {
      const node = m[0];
      const b = attr(node, "bounds").match(/\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]/);
      if (!b) continue;
      const [x1, y1, x2, y2] = b.slice(1).map(Number);
      const text = attr(node, "text");
      const desc = attr(node, "content-desc");
      els.push({
        label: desc || text,
        value: desc && text && desc !== text ? text : "",
        id: attr(node, "resource-id"),
        type: attr(node, "class").split(".").pop(),
        x: x1,
        y: y1,
        w: x2 - x1,
        h: y2 - y1,
        enabled: attr(node, "enabled") !== "false",
        state: `${attr(node, "checked")}${attr(node, "selected")}`,
      });
    }
    return { els, screen };
  };

  const tap = (x, y) => adb(["shell", "input", "tap", String(Math.round(x)), String(Math.round(y))]);

  const swipe = (x1, y1, x2, y2, durationSec = 0.35) =>
    adb(["shell", "input", "swipe", ...[x1, y1, x2, y2].map((v) => String(Math.round(v))), String(Math.round(durationSec * 1000))]);

  const inputText = async (text) => {
    for (let i = 0; i < text.length; i += 8) {
      const chunk = text
        .slice(i, i + 8)
        .replace(/([\\'"`$&|;<>()*?!#~])/g, "\\$1")
        .replace(/ /g, "%s");
      await adb(["shell", "input", "text", `'${chunk}'`]);
      await sleep(60);
    }
  };

  const eraseText = async (n = 50) => {
    await adb(["shell", "input", "keyevent", ...Array(n).fill("67")]);
  };

  const pressKey = async (key) => {
    const codes = { enter: "66", back: "4", home: "3", backspace: "67", tab: "61", escape: "111" };
    const code = codes[String(key).toLowerCase()];
    if (!code) throw new Error(`pressKey ${key} not supported on Android`);
    await adb(["shell", "input", "keyevent", code]);
  };

  const back = () => pressKey("back");

  const screenshot = async (file) => {
    const png = await run(ADB, ["-s", serial, "exec-out", "screencap", "-p"], { encoding: "buffer", timeout: 30_000 });
    const { writeFile } = await import("node:fs/promises");
    await writeFile(file, png);
  };

  const openLink = (url) => adb(["shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", url]);

  const hideKeyboard = async () => {
    const out = await adb(["shell", "dumpsys", "input_method"]);
    if (/mInputShown=true/.test(out)) await pressKey("escape");
  };

  return {
    platform: "android",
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
