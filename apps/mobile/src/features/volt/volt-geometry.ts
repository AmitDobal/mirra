/**
 * Pose -> SVG geometry in the spec's 120 u box, mirroring motion/_shared/volt-draw.js.
 * Worklets: the UI thread builds the path strings, so Volt animates with zero JS per frame.
 * Arcs are cubic beziers, so the body/eye transform (translate, rotate, scale) is exact.
 */
import type { Pose } from "./volt-pose";
import { VOLT_SPEC } from "./volt-spec";

const G = VOLT_SPEC.geometry;
const B = G.body;
const E = G.eyes;
const H = G.happyEye;
const F = G.focusEye;
const K = 0.5523;

/** Rendered body height in pt per size (arch §4.3: quiz spot md, centre spot lg). */
export const VOLT_SIZES = { sm: 32, md: 60, lg: 120 } as const;
export type VoltSize = keyof typeof VOLT_SIZES;

/** Square box (pt) that holds a body of `bodyH` pt plus rings, glow and props. */
export const voltBox = (bodyH: number): number => (bodyH * G.box.h) / B.h;

/** Where the body sits inside its box, in pt. Hosts align this rect to a spot. */
export const voltBodyFrame = (bodyH: number) => {
  const k = voltBox(bodyH) / G.box.w;
  return { left: (B.cx - B.w / 2) * k, top: (B.baseY - B.h) * k, width: B.w * k, height: B.h * k };
};

export const smooth = (a: number, b: number, x: number): number => {
  "worklet";
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Body-local point -> box coords: translate(cx, baseY + y) rotate(rot) scale(sx, sy). */
const mapper = (p: Pose) => {
  "worklet";
  const a = (p.rot * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const oy = B.baseY + p.y;
  return (x: number, y: number) => {
    const lx = x * p.sx;
    const ly = y * p.sy;
    return `${(B.cx + lx * c - ly * s).toFixed(2)} ${(oy + lx * s + ly * c).toFixed(2)}`;
  };
};

/** Body silhouette; `grow` scales it about its middle first (strength pulse). */
export const bodyPath = (p: Pose, grow = 1): string => {
  "worklet";
  const m = mapper(p);
  const mid = -B.h / 2;
  const P = (x: number, y: number) => m(x * grow, mid + (y - mid) * grow);
  const x1 = B.w / 2;
  const x0 = -x1;
  const top = -B.h;
  const rB = B.rBottom;
  const rT = B.rTop;
  return (
    `M${P(0, 0)}L${P(x1 - rB, 0)}C${P(x1 - rB + K * rB, 0)} ${P(x1, -rB + K * rB)} ${P(x1, -rB)}` +
    `L${P(x1, top + rT)}C${P(x1, top + rT - K * rT)} ${P(K * rT, top)} ${P(0, top)}` +
    `C${P(-K * rT, top)} ${P(x0, top + rT - K * rT)} ${P(x0, top + rT)}` +
    `L${P(x0, -rB)}C${P(x0, -rB + K * rB)} ${P(x0 + rB - K * rB, 0)} ${P(x0 + rB, 0)}Z`
  );
};

/** Eye capsule height scale and the alphas of capsules vs happy arcs. */
export const eyeLook = (p: Pose) => {
  "worklet";
  const open = 1 - p.lid * (1 - E.closedScale);
  const happyClose = 1 - smooth(0, 0.6, p.happy) * (1 - E.closedScale);
  return {
    scale: Math.max(E.closedScale, open * happyClose),
    capsules: 1 - smooth(0.5, 0.85, p.happy),
    arcs: smooth(0.3, 0.75, p.happy),
  };
};

/** Both eye capsules in one path; the top edge is cut toward the centre by `focus`. */
export const eyesPath = (p: Pose, scale: number): string => {
  "worklet";
  const m = mapper(p);
  const h = E.h * scale;
  const r = Math.min(E.r, h / 2);
  const rt = r * (1 - p.focus);
  let d = "";
  for (const side of [-1, 1]) {
    const ex = side * (E.gap / 2) + p.lookX;
    const top = E.y + p.lookY - h / 2;
    const x0 = ex - E.w / 2;
    const x1 = ex + E.w / 2;
    const cutL = h * (side < 0 ? F.outer : F.inner) * p.focus;
    const cutR = h * (side < 0 ? F.inner : F.outer) * p.focus;
    const yl = top + cutL;
    const yr = top + cutR;
    const yb = top + h;
    d +=
      `M${m(x0, yl + rt)}C${m(x0, yl + rt - K * rt)} ${m(x0 + rt - K * rt, yl)} ${m(x0 + rt, yl)}` +
      `L${m(x1 - rt, yr)}C${m(x1 - rt + K * rt, yr)} ${m(x1, yr + rt - K * rt)} ${m(x1, yr + rt)}` +
      `L${m(x1, yb - r)}C${m(x1, yb - r + K * r)} ${m(x1 - r + K * r, yb)} ${m(x1 - r, yb)}` +
      `L${m(x0 + r, yb)}C${m(x0 + r - K * r, yb)} ${m(x0, yb - r + K * r)} ${m(x0, yb - r)}Z`;
  }
  return d;
};

/** Happy `^ ^` arcs (stroked). */
export const arcsPath = (p: Pose): string => {
  "worklet";
  const m = mapper(p);
  const rise = H.rise * smooth(0.2, 1, p.happy);
  let d = "";
  for (const side of [-1, 1]) {
    const ex = side * (E.gap / 2) + p.lookX;
    const ey = E.y + p.lookY;
    d += `M${m(ex - H.halfW, ey + rise / 2)}Q${m(ex, ey - rise * 1.5)} ${m(ex + H.halfW, ey + rise / 2)}`;
  }
  return d;
};

/** Ring as a path from 12 o'clock, clockwise (dir 1) or counter-clockwise (dir -1). */
export const ringPath = (ring: { cy: number; r: number; dir?: number }): string => {
  const cy = B.baseY + ring.cy;
  const sweep = (ring.dir ?? 1) > 0 ? 1 : 0;
  const a = `A${ring.r} ${ring.r} 0 1 ${sweep}`;
  return `M${B.cx} ${cy - ring.r}${a} ${B.cx} ${cy + ring.r}${a} ${B.cx} ${cy - ring.r}`;
};

/** Nudge arrow: slides in, pushes once. */
export const arrowPath = (p: Pose): string => {
  "worklet";
  const A = G.arrow;
  const x = A.x - A.slideIn * (1 - p.arrow) + A.push * p.arrowPush;
  const tip = x + A.len;
  return `M${x} ${A.y}L${tip} ${A.y}M${tip - A.head} ${A.y - A.head}L${tip} ${A.y}L${tip - A.head} ${A.y + A.head}`;
};

/** Strength floor shock line. */
export const shockPath = (p: Pose): string => {
  "worklet";
  const S = G.shock;
  const half = S.halfFrom + (S.halfTo - S.halfFrom) * p.shock;
  const y = B.baseY + S.dy;
  return `M${B.cx - half} ${y}L${B.cx + half} ${y}`;
};
