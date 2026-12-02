// Volt rig: evaluates motion/volt/volt-spec.json (window.VoltSpec, generated
// volt-spec.js) into a pose at time t, then hands it to VoltDraw. Pure function
// of t: no timers, no randomness. Load after tokens.js, volt-spec.js, volt-draw.js.
(function () {
  const S = window.VoltSpec;
  if (!S) throw new Error("VoltSpec missing: run node scripts/motion/volt-spec.mjs");

  // cubic-bezier(x1, y1, x2, y2) solved for y at progress x (same curve RN Easing.bezier uses)
  function bezier([x1, y1, x2, y2]) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (u) => ((ax * u + bx) * u + cx) * u;
    const sy = (u) => ((ay * u + by) * u + cy) * u;
    const dx = (u) => (3 * ax * u + 2 * bx) * u + cx;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let u = x;
      for (let i = 0; i < 8; i++) {
        const e = sx(u) - x;
        const d = dx(u);
        if (Math.abs(e) < 1e-7) return sy(u);
        if (Math.abs(d) < 1e-6) break;
        u -= e / d;
      }
      let lo = 0, hi = 1;
      u = x;
      for (let i = 0; i < 40; i++) {
        const v = sx(u);
        if (Math.abs(v - x) < 1e-7) break;
        if (v < x) lo = u;
        else hi = u;
        u = (lo + hi) / 2;
      }
      return sy(u);
    };
  }
  const EASE = {};
  for (const [name, pts] of Object.entries(S.eases)) EASE[name] = bezier(pts);

  function sample(keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1, ease] = keys[i];
      if (t <= t1) {
        const [t0, v0] = keys[i - 1];
        if (t1 <= t0) return v1;
        const k = EASE[ease || S.defaultEase]((t - t0) / (t1 - t0));
        return v0 + (v1 - v0) * k;
      }
    }
    return keys[keys.length - 1][1];
  }

  /** Pose for a state at time t (seconds). Loops wrap at duration. */
  function pose(stateId, t) {
    const st = S.states[stateId];
    if (!st) throw new Error(`unknown Volt state ${stateId}`);
    const time = st.loop ? ((t % st.duration) + st.duration) % st.duration : Math.min(t, st.duration);
    const p = { ...S.rest, t: time };
    for (const [ch, keys] of Object.entries(st.tracks)) p[ch] = sample(keys, time);
    const dots = st.procedural && st.procedural.dots;
    p.dotLevels = dots
      ? S.geometry.dots.points.map((_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * (time / dots.period - i * dots.stagger)))
      : null;
    return p;
  }

  const mixv = (a, b, k) => a + (b - a) * k;

  // Right half of the silhouette as a polyline from bottom-centre to top-centre.
  function buildOutline(B) {
    const pts = [[0, 0]];
    const x1 = B.w / 2, rB = B.rBottom, rT = B.rTop, top = -B.h;
    const push = (x, y) => pts.push([x, y]);
    const steps = 24;
    for (let i = 1; i <= steps; i++) push(((x1 - rB) * i) / steps, 0);
    for (let i = 1; i <= steps; i++) {
      const a = Math.PI / 2 - (Math.PI / 2) * (i / steps);
      push(x1 - rB + rB * Math.cos(a), -rB + rB * Math.sin(a));
    }
    for (let i = 1; i <= steps; i++) push(x1, mixv(-rB, top + rT, i / steps));
    for (let i = 1; i <= steps * 2; i++) {
      const a = -(Math.PI / 2) * (i / (steps * 2));
      push(rT * Math.cos(a), top + rT + rT * Math.sin(a));
    }
    // resample to even arc length so the draw speed is constant
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = len[len.length - 1];
    const out = [];
    const N = 160;
    let j = 1;
    for (let i = 0; i <= N; i++) {
      const d = (total * i) / N;
      while (j < len.length - 1 && len[j] < d) j++;
      const k = (d - len[j - 1]) / (len[j] - len[j - 1] || 1);
      out.push([mixv(pts[j - 1][0], pts[j][0], k), mixv(pts[j - 1][1], pts[j][1], k)]);
    }
    return out;
  }

  /** Bind a canvas to a state; returns draw(t). place: see VoltDraw.painter. */
  function mount(canvas, stateId, place) {
    const paint = window.VoltDraw.painter(canvas, S, place);
    return (t) => paint(pose(stateId, t));
  }

  window.VoltRig = { pose, mount, outline: buildOutline, spec: S, duration: (id) => S.states[id].duration };
})();
