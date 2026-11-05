/**
 * Spec tracks -> pose at time t. Same maths as the HyperFrames rig
 * (motion/_shared/volt-rig.js): cubic-bezier eases, hold before the first and after the
 * last key, loops wrap at duration. Every function is a worklet so the UI thread
 * evaluates poses itself; no JS runs per frame. Pure: Node tests import it directly.
 */
import { VOLT_SPEC } from "./volt-spec";

/** Clips the app plays (form is splash-only and lives in the HF clip). */
export const VOLT_CLIPS = [
  "idle",
  "cheer",
  "think",
  "celebrate",
  "nudge",
  "goal-lose-fat",
  "goal-build-muscle",
  "goal-recomp",
  "goal-strength",
  "goal-consistency",
] as const;
export type VoltClip = (typeof VOLT_CLIPS)[number];

export const CHANNELS = [
  "y", "sx", "sy", "rot", "lookX", "lookY", "lid", "happy", "focus", "glow",
  "light", "rim", "ring", "ring2", "ringW", "ringFade", "arrow", "arrowPush", "pulse", "shock", "dots",
] as const;
export type Channel = (typeof CHANNELS)[number];

/** Channel values plus the three procedural think-dot levels. */
export type Pose = Record<Channel, number> & { d0: number; d1: number; d2: number };

type Compiled = {
  rest: number[];
  eases: number[][];
  clips: { duration: number; loop: boolean; tracks: { ch: number; keys: number[] }[]; dots: number[] | null }[];
};

const compile = (): Compiled => {
  const easeNames = Object.keys(VOLT_SPEC.eases);
  const easeIdx = (name?: string) => easeNames.indexOf(name ?? VOLT_SPEC.defaultEase);
  return {
    rest: CHANNELS.map((c) => VOLT_SPEC.rest[c] ?? 0),
    eases: easeNames.map((n) => [...VOLT_SPEC.eases[n]]),
    clips: VOLT_CLIPS.map((id) => {
      const st = VOLT_SPEC.states[id];
      const tracks = Object.entries(st.tracks)
        .filter(([ch]) => (CHANNELS as readonly string[]).includes(ch))
        .map(([ch, keys]) => ({
          ch: (CHANNELS as readonly string[]).indexOf(ch),
          keys: keys.flatMap(([t, v, e]) => [t, v, easeIdx(e)]),
        }));
      const d = st.procedural?.dots;
      return { duration: st.duration, loop: st.loop, tracks, dots: d ? [d.period, d.stagger] : null };
    }),
  };
};

const C = compile();

export const clipIndex = (clip: VoltClip): number => VOLT_CLIPS.indexOf(clip);
export const clipDuration = (clip: VoltClip): number => C.clips[clipIndex(clip)].duration;

/** cubic-bezier(x1, y1, x2, y2) evaluated at progress x (Newton, then bisection). */
export const bezierAt = (p: number[], x: number): number => {
  "worklet";
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const cx = 3 * p[0];
  const bx = 3 * (p[2] - p[0]) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * p[1];
  const by = 3 * (p[3] - p[1]) - cy;
  const ay = 1 - cy - by;
  let u = x;
  for (let i = 0; i < 8; i++) {
    const e = ((ax * u + bx) * u + cx) * u - x;
    if (Math.abs(e) < 1e-6) return ((ay * u + by) * u + cy) * u;
    const d = (3 * ax * u + 2 * bx) * u + cx;
    if (Math.abs(d) < 1e-6) break;
    u -= e / d;
  }
  let lo = 0;
  let hi = 1;
  u = x;
  for (let i = 0; i < 30; i++) {
    const v = ((ax * u + bx) * u + cx) * u;
    if (Math.abs(v - x) < 1e-6) break;
    if (v < x) lo = u;
    else hi = u;
    u = (lo + hi) / 2;
  }
  return ((ay * u + by) * u + cy) * u;
};

/** Value of one flat [t, v, ease, ...] track at time t. */
export const sampleKeys = (keys: number[], t: number, eases: number[][]): number => {
  "worklet";
  if (t <= keys[0]) return keys[1];
  for (let i = 3; i < keys.length; i += 3) {
    const t1 = keys[i];
    if (t <= t1) {
      const t0 = keys[i - 3];
      const v0 = keys[i - 2];
      const v1 = keys[i + 1];
      if (t1 <= t0) return v1;
      return v0 + (v1 - v0) * bezierAt(eases[keys[i + 2]], (t - t0) / (t1 - t0));
    }
  }
  return keys[keys.length - 2];
};

/** Pose of clip `idx` at `t` seconds (loops wrap, one-shots hold their last pose). */
export const poseAt = (idx: number, t: number): Pose => {
  "worklet";
  const clip = C.clips[idx] ?? C.clips[0];
  const d = clip.duration;
  const time = clip.loop ? ((t % d) + d) % d : Math.min(Math.max(t, 0), d);
  const v = C.rest.slice();
  for (const tr of clip.tracks) v[tr.ch] = sampleKeys(tr.keys, time, C.eases);
  const p = {} as Pose;
  for (let i = 0; i < CHANNELS.length; i++) p[CHANNELS[i]] = v[i];
  const lvl = (i: number) =>
    clip.dots ? 0.5 - 0.5 * Math.cos(2 * Math.PI * (time / clip.dots[0] - i * clip.dots[1])) : 0;
  p.d0 = lvl(0);
  p.d1 = lvl(1);
  p.d2 = lvl(2);
  return p;
};

/** Crossfade: a -> b by k (0..1). */
export const mixPose = (a: Pose, b: Pose, k: number): Pose => {
  "worklet";
  if (k >= 1) return b;
  const out = {} as Pose;
  for (const key of Object.keys(b) as (keyof Pose)[]) out[key] = a[key] + (b[key] - a[key]) * k;
  return out;
};
