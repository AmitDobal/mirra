// Goal glyphs: lose-fat (descending projection curve) and build-muscle (rising
// bars). Design space 480x480; see goal-kit.js for the loop and colour rules.
(function () {
  const { TAU, T, rgba, mix, frac, clamp01, glow, clear } = window.GoalKit;

  // ---------- lose-fat: descending curve, start dot to goal ring ----------
  function loseFat(ctx) {
    const P = [
      [64, 150],
      [160, 292],
      [292, 352],
      [424, 358],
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
    const grad = ctx.createLinearGradient(P[0][0], P[0][1], P[3][0], P[3][1]);
    grad.addColorStop(0, rgba(T.LIME, 1));
    grad.addColorStop(0.55, rgba(mix(T.LIME, T.LAV, 0.6), 1));
    grad.addColorStop(1, rgba(T.LAV, 1));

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
      glow(ctx, 190, 230, 210, T.LIME, 0.05);
      glow(ctx, 340, 320, 180, T.LAV, 0.06);
      ctx.globalCompositeOperation = "source-over";
      // structure: dashed hairlines at the start level and the goal level
      ctx.strokeStyle = rgba(T.HIGHEST, 1);
      ctx.lineWidth = 2;
      ctx.setLineDash([2, 10]);
      for (const y of [P[0][1], P[3][1]]) {
        ctx.beginPath();
        ctx.moveTo(36, y);
        ctx.lineTo(452, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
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
          ctx.strokeStyle = rgba(T.WHITE, 0.85 * g * edge);
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
          ctx.stroke();
        }
        const hp = at(pos);
        glow(ctx, hp.x, hp.y, 26, mix(T.LIME, T.LAV, pos), 0.5 * edge);
      }
      ctx.globalCompositeOperation = "source-over";
      // start: lime dot (today); end: lavender ring (goal) — as in Stitch s43
      glow(ctx, P[0][0], P[0][1], 30, T.LIME, 0.35);
      ctx.fillStyle = rgba(T.LIME, 1);
      ctx.beginPath();
      ctx.arc(P[0][0], P[0][1], 10, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba(T.CARD, 1);
      ctx.beginPath();
      ctx.arc(P[3][0], P[3][1], 10, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba(T.LAV, 1);
      ctx.lineWidth = 4;
      ctx.stroke();
    };
  }

  // ---------- build-muscle: rising bars with firing fibres ----------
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
      glow(ctx, 300, 200, 200, T.LIME, 0.07);
      glow(ctx, 170, 320, 160, T.LAV, 0.05);
      ctx.globalCompositeOperation = "source-over";
      xs.forEach((x, i) => {
        // tracks
        ctx.fillStyle = rgba(T.HIGH, 1);
        pill(x, TOP, BOT);
        ctx.fill();
        // fill rises in a left-to-right wave
        const f = base[i] + 0.07 * Math.sin(TAU * u - i * 0.9);
        const y0 = BOT - TH * f;
        const g = ctx.createLinearGradient(0, y0, 0, BOT);
        const strength = 0.55 + 0.45 * (i / 4);
        g.addColorStop(0, rgba(T.LIME, 1));
        g.addColorStop(1, rgba(T.LIME_DIM, 1));
        ctx.save();
        pill(x, y0, BOT);
        ctx.clip();
        ctx.fillStyle = g;
        ctx.fillRect(x - W / 2, y0, W, BOT - y0);
        // fibres
        ctx.strokeStyle = rgba(T.LIME_DIM, 0.9);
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
        pg.addColorStop(0, rgba(T.WHITE, 0));
        pg.addColorStop(0.5, rgba(T.WHITE, 0.55 * Math.sin(Math.PI * q)));
        pg.addColorStop(1, rgba(T.WHITE, 0));
        ctx.fillStyle = pg;
        ctx.fillRect(x - W / 2, py - 26, W, 52);
        ctx.restore();
        // crisp cap
        ctx.fillStyle = rgba(T.WHITE, 0.55 * strength);
        ctx.fillRect(x - W / 2 + 7, y0 + 5, W - 14, 2);
      });
      ctx.globalCompositeOperation = "lighter";
      const f4 = base[4] + 0.07 * Math.sin(TAU * u - 3.6);
      glow(ctx, xs[4], BOT - TH * f4, 46, T.LIME, 0.28);
      ctx.globalCompositeOperation = "source-over";
    };
  }

  window.GoalKit.register("lose-fat", loseFat);
  window.GoalKit.register("build-muscle", buildMuscle);
})();
