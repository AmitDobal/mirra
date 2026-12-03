/** Element selection with Maestro semantics: `text` is a full-match regex OR an exact string. */

export const normalizeSelector = (sel) => {
  if (sel == null) throw new Error("empty selector");
  if (typeof sel === "string" || typeof sel === "number") return { text: String(sel) };
  return sel;
};

export const textMatches = (pattern, value) => {
  if (value == null || value === "") return false;
  const s = String(value);
  if (s === pattern) return true;
  try {
    return new RegExp(`^(?:${pattern})$`, "s").test(s);
  } catch {
    return false;
  }
};

export const elementMatches = (el, sel) => {
  if (sel.text != null && !(textMatches(String(sel.text), el.label) || textMatches(String(sel.text), el.value)))
    return false;
  if (sel.id != null && !(el.id === sel.id || textMatches(String(sel.id), el.id))) return false;
  if (sel.enabled != null && el.enabled !== sel.enabled) return false;
  return sel.text != null || sel.id != null;
};

/** On screen = non-empty frame whose center lies inside the viewport. */
export const onScreen = (el, screen) => {
  if (!(el.w > 0 && el.h > 0)) return false;
  const cx = el.x + el.w / 2;
  const cy = el.y + el.h / 2;
  return cx >= 0 && cx <= screen.w && cy >= 0 && cy <= screen.h;
};

/**
 * Fully inside the viewport, ignoring the bottom 14%. The tab dock is its own row under the
 * scroll view (spec r5-revamp L-5): a row lower than that is clipped and a tap on its centre misses.
 */
export const fullyOnScreen = (el, screen) =>
  el.w > 0 && el.h > 0 && el.y >= 0 && el.x >= -1 && el.y + el.h <= screen.h * 0.86 && el.x + el.w <= screen.w + 1;

export const findVisible = (tree, sel) => {
  const hits = tree.els.filter((e) => onScreen(e, tree.screen) && elementMatches(e, sel));
  const index = sel.index ?? 0;
  return hits[index] ?? null;
};

export const center = (el) => ({ x: el.x + el.w / 2, y: el.y + el.h / 2 });

/** Stable-ish fingerprint used for "did the tap change anything" and animation settling. */
export const fingerprint = (tree) =>
  tree.els
    .filter((e) => onScreen(e, tree.screen))
    .map((e) => `${e.type}|${e.label}|${e.value}|${e.state ?? ""}|${Math.round(e.x)},${Math.round(e.y)}`)
    .join("\n");

export const describeSelector = (sel) =>
  [sel.text != null ? `text="${sel.text}"` : null, sel.id != null ? `id="${sel.id}"` : null, sel.index != null ? `index=${sel.index}` : null]
    .filter(Boolean)
    .join(" ");

/** Parse "50%,80%" or "120,400" into absolute coordinates. */
export const parsePoint = (spec, screen) => {
  const [xs, ys] = String(spec).split(",").map((s) => s.trim());
  const conv = (v, total) => (v.endsWith("%") ? (Number(v.slice(0, -1)) / 100) * total : Number(v));
  return { x: conv(xs, screen.w), y: conv(ys, screen.h) };
};
