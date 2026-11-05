// Mirra goal-card loops. 480x480, 4 s, seamless: every term is periodic in the
// loop phase u = t / D (integer cycles), or an envelope that is exactly zero at
// both ends of the loop. Colours are Kinetic Performance tokens only.
(function () {
  const D = 4;
  const S = 480;
  const C = S / 2;
  const TAU = Math.PI * 2;
  const CARD = [28, 27, 27]; // surface-container-low #1c1b1b
  const HIGH = [42, 42, 42]; // surface-container-high #2a2a2a
  const HIGHEST = [53, 53, 52]; // surface-container-highest #353534
  const LIME = [203, 241, 80]; // primary-fixed #cbf150
  const LIME_DIM = [176, 212, 52]; // primary-fixed-dim #b0d434
  const LAV = [209, 190, 239]; // secondary #d1beef
  const LAV_HI = [235, 220, 255]; // secondary-fixed #ebdcff
  const WHITE = [255, 255, 255]; // primary #ffffff

  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${Math.max(0, Math.min(1, a))})`;
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const frac = (x) => x - Math.floor(x);
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (a, b, x) => {
    const k = clamp01((x - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function glow(ctx, x, y, r, col, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, a));
    g.addColorStop(0.45, rgba(col, a * 0.4));
    g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function clear(ctx) {
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = rgba(CARD, 1);
    ctx.fillRect(0, 0, S, S);
  }

  // ---------- lose_fat: descending curve, embers cooling lime -> lavender ----------
  function loseFat(ctx) {
    const P = [
      [108, 168],
      [168, 280],
      [262, 340],
      [372, 352],
    ];
    const N = 240;
    const pts = [];
    let len = 0;
    for (let i = 0; i <= N; i++) {
      const s = i / N;
      const m = 1 - s;
      const x = m * m * m * P[0][0] + 3 * m * m * s * P[1][0] + 3 * m * s * s * P[2][0] + s * s * s * P[3][0];
      const y = m * m * m * P[0][1] + 3 * m * m * s * P[1][1] + 3 * m * s * s * P[2][1] + s * s * s * P[3][1];
      if (i) len += Math.hypot(x - pts[i - 1].x, y - pts[i - 1].y);
      pts.push({ x, y, d: len });
    }
    const at = (k) => pts[Math.round(clamp01(k) * N)];
    const rand = mulberry32(7);
    const embers = [];
    for (let i = 0; i < 24; i++) {
      embers.push({
        s: 0.06 + rand() * 0.9,
        p0: rand(),
        c: rand() < 0.6 ? 1 : 2,
        rise: 50 + rand() * 55,
        sway: 6 + rand() * 10,
        ph: rand() * TAU,
        r: 1.6 + rand() * 1.8,
        a: 0.5 + rand() * 0.4,
      });
    }
    const grad = ctx.createLinearGradient(P[0][0], P[0][1], P[3][0], P[3][1]);
    grad.addColorStop(0, rgba(LIME, 1));
    grad.addColorStop(0.55, rgba(mix(LIME, LAV, 0.6), 1));
    grad.addColorStop(1, rgba(LAV, 1));

    function stroke(w, style, alpha) {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = style;
      ctx.lineWidth = w;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    return function (u) {
      clear(ctx);
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, 200, 230, 200, LIME, 0.05);
      glow(ctx, 330, 320, 170, LAV, 0.06);
      ctx.globalCompositeOperation = "source-over";
      // embers drift up and cool
      ctx.globalCompositeOperation = "lighter";
      for (const e of embers) {
        const p = frac(e.p0 + e.c * u);
        const base = at(e.s);
        const x = base.x + e.sway * Math.sin(TAU * p * 1.0 + e.ph) * p;
        const y = base.y - e.rise * p - 6;
        const col = mix(mix(LIME, LAV, e.s * 0.45), LAV_HI, smooth(0.1, 0.8, p));
        const a = e.a * Math.pow(Math.sin(Math.PI * p), 1.3);
        const r = e.r * (1 - 0.45 * p);
        glow(ctx, x, y, r * 3.2, col, a);
      }
      ctx.globalCompositeOperation = "source-over";
      stroke(24, grad, 0.08);
      stroke(8, grad, 1);
      // two light pulses travel down the curve
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      for (let k = 0; k < 2; k++) {
        const pos = frac(u * 2 + k * 0.5);
        const head = pos * len;
        const edge = Math.sin(Math.PI * pos);
        for (let i = 0; i < N; i++) {
          const dd = pts[i].d - head;
          if (dd > 8 || dd < -70) continue;
          const g = dd > 0 ? Math.exp(-(dd * dd) / 20) : Math.exp(-(dd * dd) / 900);
          ctx.strokeStyle = rgba(WHITE, 0.85 * g * edge);
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
          ctx.stroke();
        }
        const hp = at(pos);
        glow(ctx, hp.x, hp.y, 26, mix(LIME, LAV, pos), 0.5 * edge);
      }
      ctx.globalCompositeOperation = "source-over";
      // start: lime dot (today); end: lavender ring (goal) — as in Stitch s43
      glow(ctx, P[0][0], P[0][1], 30, LIME, 0.35);
      ctx.fillStyle = rgba(LIME, 1);
      ctx.beginPath();
      ctx.arc(P[0][0], P[0][1], 10, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba(CARD, 1);
      ctx.beginPath();
      ctx.arc(P[3][0], P[3][1], 10, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba(LAV, 1);
      ctx.lineWidth = 4;
      ctx.stroke();
    };
  }

  // ---------- build_muscle: rising bars with firing fibres ----------
  function buildMuscle(ctx) {
    const xs = [150, 195, 240, 285, 330];
    const base = [0.36, 0.5, 0.64, 0.78, 0.92];
    const W = 28;
    const TOP = 128;
    const BOT = 352;
    const TH = BOT - TOP;
    function pill(x, y0, y1) {
      ctx.beginPath();
      ctx.roundRect(x - W / 2, y0, W, y1 - y0, W / 2);
    }
    return function (u) {
      clear(ctx);
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, 300, 200, 200, LIME, 0.07);
      glow(ctx, 170, 320, 160, LAV, 0.05);
      ctx.globalCompositeOperation = "source-over";
      xs.forEach((x, i) => {
        // tracks
        ctx.fillStyle = rgba(HIGH, 1);
        pill(x, TOP, BOT);
        ctx.fill();
        // fill rises in a left-to-right wave
        const f = base[i] + 0.07 * Math.sin(TAU * u - i * 0.9);
        const y0 = BOT - TH * f;
        const g = ctx.createLinearGradient(0, y0, 0, BOT);
        const strength = 0.55 + 0.45 * (i / 4);
        g.addColorStop(0, rgba(LIME, 1));
        g.addColorStop(1, rgba(LIME_DIM, 1));
        ctx.save();
        pill(x, y0, BOT);
        ctx.clip();
        ctx.fillStyle = g;
        ctx.fillRect(x - W / 2, y0, W, BOT - y0);
        // fibres
        ctx.strokeStyle = rgba(LIME_DIM, 0.9);
        ctx.lineWidth = 1.5;
        for (const dx of [-6, 0, 6]) {
          ctx.beginPath();
          ctx.moveTo(x + dx, y0 + 12);
          ctx.lineTo(x + dx, BOT - 10);
          ctx.stroke();
        }
        // a pulse fires up each fibre bundle
        const q = frac(u * 2 + i * 0.17);
        const py = BOT - q * (BOT - y0);
        const pg = ctx.createLinearGradient(0, py - 26, 0, py + 26);
        pg.addColorStop(0, rgba(WHITE, 0));
        pg.addColorStop(0.5, rgba(WHITE, 0.55 * Math.sin(Math.PI * q)));
        pg.addColorStop(1, rgba(WHITE, 0));
        ctx.fillStyle = pg;
        ctx.fillRect(x - W / 2, py - 26, W, 52);
        ctx.restore();
        // crisp cap
        ctx.fillStyle = rgba(WHITE, 0.55 * strength);
        ctx.fillRect(x - W / 2 + 7, y0 + 5, W - 14, 2);
      });
      ctx.globalCompositeOperation = "lighter";
      const f4 = base[4] + 0.07 * Math.sin(TAU * u - 3.6);
      glow(ctx, xs[4], BOT - TH * f4, 46, LIME, 0.28);
      ctx.globalCompositeOperation = "source-over";
    };
  }

  // ---------- recomp: mirrored comets on a lemniscate, balance flash at centre ----------
  function recomp(ctx) {
    const A = 168;
    const pt = (th) => {
      const s = Math.sin(th);
      const c = Math.cos(th);
      const k = 1 + s * s;
      return [C + (A * c) / k, C + (A * s * c) / k];
    };
    function comet(th, col) {
      const STEPS = 90;
      const SPAN = 1.7;
      ctx.lineCap = "butt";
      for (let i = STEPS - 1; i >= 0; i--) {
        const a0 = th - (SPAN * (i + 1)) / STEPS;
        const a1 = th - (SPAN * i) / STEPS;
        const k = 1 - i / STEPS;
        const p0 = pt(a0);
        const p1 = pt(a1);
        ctx.strokeStyle = rgba(col, Math.pow(k, 1.6));
        ctx.lineWidth = 1.5 + 6 * k;
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.stroke();
      }
      const h = pt(th);
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, h[0], h[1], 34, col, 0.45);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = rgba(mix(col, WHITE, 0.35), 1);
      ctx.beginPath();
      ctx.arc(h[0], h[1], 6.5, 0, TAU);
      ctx.fill();
    }
    return function (u) {
      clear(ctx);
      const th = TAU * u;
      const hl = pt(th);
      const hv = pt(th + Math.PI);
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, hl[0], hl[1], 130, LIME, 0.07);
      glow(ctx, hv[0], hv[1], 130, LAV, 0.08);
      ctx.globalCompositeOperation = "source-over";
      // track
      ctx.strokeStyle = rgba(HIGHEST, 1);
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const p = pt((TAU * i) / 200);
        i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
      }
      ctx.closePath();
      ctx.stroke();
      comet(th + Math.PI, LAV);
      comet(th, LIME);
      // balance flash each time the comets cross the centre (u = 0.25, 0.75)
      const c = frac(u * 2 - 0.5 + 0.02);
      ctx.globalCompositeOperation = "lighter";
      const gate = 1 - smooth(0.35, 0.55, c);
      ctx.strokeStyle = rgba(WHITE, 0.6 * Math.pow(1 - c, 4) * gate);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(C, C, 8 + 46 * (1 - Math.pow(1 - c, 3)), 0, TAU);
      ctx.stroke();
      glow(ctx, C, C, 40, WHITE, 0.35 * Math.pow(1 - c, 3) * gate);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = rgba(WHITE, 0.9);
      ctx.beginPath();
      ctx.arc(C, C, 3.5, 0, TAU);
      ctx.fill();
    };
  }

  // ---------- strength: heavy plate, one impact pulse per loop ----------
  function strength(ctx) {
    const R = 150;
    const HIT = 0.55; // seconds into the loop
    return function (u) {
      clear(ctx);
      const t = u * D;
      const tau = t - HIT;
      const live = tau >= 0 ? smooth(0, 0.06, tau) * (1 - smooth(2.0, 2.8, tau)) : 0;
      const squash = tau >= 0 ? -0.05 * Math.exp(-5 * tau) * Math.cos(TAU * 2.1 * tau) * live : 0;
      const flare = tau >= 0 ? Math.exp(-3.2 * tau) * live : 0;
      const sc = 1 + squash;
      const rot = (TAU / 3) * u; // three slots: 120 deg per loop closes the loop

      ctx.globalCompositeOperation = "lighter";
      glow(ctx, C, C, 230, LIME, 0.04 + 0.08 * flare);
      ctx.globalCompositeOperation = "source-over";

      // shockwaves
      for (const w of [
        { d: 0, to: 58, col: LIME, a: 0.75 },
        { d: 0.14, to: 44, col: LAV, a: 0.45 },
      ]) {
        const k = (tau - w.d) / 1.1;
        if (k > 0 && k < 1) {
          const e = 1 - Math.pow(1 - k, 3);
          ctx.strokeStyle = rgba(w.col, w.a * Math.pow(1 - k, 2));
          ctx.lineWidth = 1 + 4 * (1 - k);
          ctx.beginPath();
          ctx.arc(C, C, R + 4 + w.to * e, 0, TAU);
          ctx.stroke();
        }
      }

      ctx.save();
      ctx.translate(C, C);
      ctx.scale(sc, sc);
      // plate body: light source stays fixed while the plate turns
      const body = ctx.createRadialGradient(-50, -60, 10, 0, 0, R);
      body.addColorStop(0, rgba(HIGHEST, 1));
      body.addColorStop(1, rgba(HIGH, 1));
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba(HIGHEST, 1);
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, R - 8, 0, TAU);
      ctx.stroke();
      ctx.rotate(rot);
      ctx.strokeStyle = rgba(CARD, 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, R - 26, 0, TAU);
      ctx.stroke();
      // grip slots
      ctx.strokeStyle = rgba(CARD, 1);
      ctx.lineCap = "round";
      ctx.lineWidth = 24;
      for (let i = 0; i < 3; i++) {
        const a = (TAU * i) / 3 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(0, 0, 90, a - 0.32, a + 0.32);
        ctx.stroke();
      }
      // hub
      ctx.fillStyle = rgba(HIGHEST, 1);
      ctx.beginPath();
      ctx.arc(0, 0, 50, 0, TAU);
      ctx.fill();
      ctx.restore();

      // lime collar glows, flares on impact (unrotated)
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, C, C, 80 * sc, LIME, 0.18 + 0.4 * flare);
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = rgba(mix(LIME, WHITE, 0.4 * flare), 1);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(C, C, 40 * sc, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = rgba(CARD, 1);
      ctx.beginPath();
      ctx.arc(C, C, 26 * sc, 0, TAU);
      ctx.fill();
    };
  }

  const MAKERS = { lose_fat: loseFat, build_muscle: buildMuscle, recomp: recomp, strength: strength };

  window.MirraGoals = {
    make(canvas, goal) {
      const ctx = canvas.getContext("2d");
      const f = (MAKERS[goal] || loseFat)(ctx);
      return (t) => f(frac(t / D));
    },
  };
})();
