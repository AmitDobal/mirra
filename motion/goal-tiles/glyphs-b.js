// Goal glyphs: recomp (mirrored comets on an infinity track) and strength (a
// turning bumper plate with one impact per loop). See goal-kit.js.
(function () {
  const { D, C, TAU, T, rgba, mix, frac, smooth, glow, clear } = window.GoalKit;

  // ---------- recomp: mirrored comets, balance flash at centre ----------
  function recomp(ctx) {
    const A = 250; // wide tile: the infinity uses the extra width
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
      ctx.fillStyle = rgba(mix(col, T.WHITE, 0.35), 1);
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
      glow(ctx, hl[0], hl[1], 130, T.LIME, 0.07);
      glow(ctx, hv[0], hv[1], 130, T.LAV, 0.08);
      ctx.globalCompositeOperation = "source-over";
      // track
      ctx.strokeStyle = rgba(T.HIGHEST, 1);
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const p = pt((TAU * i) / 200);
        i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
      }
      ctx.closePath();
      ctx.stroke();
      comet(th + Math.PI, T.LAV);
      comet(th, T.LIME);
      // balance flash each time the comets cross the centre (u = 0.25, 0.75)
      const c = frac(u * 2 - 0.5 + 0.02);
      ctx.globalCompositeOperation = "lighter";
      const gate = 1 - smooth(0.35, 0.55, c);
      ctx.strokeStyle = rgba(T.WHITE, 0.6 * Math.pow(1 - c, 4) * gate);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(C, C, 8 + 46 * (1 - Math.pow(1 - c, 3)), 0, TAU);
      ctx.stroke();
      glow(ctx, C, C, 40, T.WHITE, 0.35 * Math.pow(1 - c, 3) * gate);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = rgba(T.WHITE, 0.9);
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
      glow(ctx, C, C, 230, T.LIME, 0.04 + 0.08 * flare);
      ctx.globalCompositeOperation = "source-over";

      // shockwaves
      for (const w of [
        { d: 0, to: 58, col: T.LIME, a: 0.75 },
        { d: 0.14, to: 44, col: T.LAV, a: 0.45 },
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
      body.addColorStop(0, rgba(T.HIGHEST, 1));
      body.addColorStop(1, rgba(T.HIGH, 1));
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba(T.HIGHEST, 1);
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, R - 8, 0, TAU);
      ctx.stroke();
      ctx.rotate(rot);
      ctx.strokeStyle = rgba(T.CARD, 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, R - 26, 0, TAU);
      ctx.stroke();
      // grip slots
      ctx.strokeStyle = rgba(T.CARD, 1);
      ctx.lineCap = "round";
      ctx.lineWidth = 24;
      for (let i = 0; i < 3; i++) {
        const a = (TAU * i) / 3 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(0, 0, 90, a - 0.32, a + 0.32);
        ctx.stroke();
      }
      // hub
      ctx.fillStyle = rgba(T.HIGHEST, 1);
      ctx.beginPath();
      ctx.arc(0, 0, 50, 0, TAU);
      ctx.fill();
      ctx.restore();

      // lime collar glows, flares on impact (unrotated)
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, C, C, 80 * sc, T.LIME, 0.18 + 0.4 * flare);
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = rgba(mix(T.LIME, T.WHITE, 0.4 * flare), 1);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(C, C, 40 * sc, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = rgba(T.CARD, 1);
      ctx.beginPath();
      ctx.arc(C, C, 26 * sc, 0, TAU);
      ctx.fill();
    };
  }

  window.GoalKit.register("recomp", recomp);
  window.GoalKit.register("strength", strength);
})();
