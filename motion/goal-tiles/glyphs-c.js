// Goal glyph: consistency ("Get consistent"). A week ring of seven day
// segments, starting at 12 o'clock. Train days (M W F S) are thick pills, rest
// days thin lavender hairlines. One lime comet runs the ring once per loop and
// fills each day as it passes; filled days cool slowly, so a chain is always
// building behind the head. When the head closes the week at the top, a check
// draws in the hub. Design space 480x480; see goal-kit.js.
(function () {
  const { C, TAU, T, rgba, mix, frac, smooth, glow, clear } = window.GoalKit;

  function consistency(ctx) {
    const R = 150;
    const DAYS = 7;
    const SPAN = 1 / DAYS;
    const GAP = 0.3; // radians between segments (round caps eat into it)
    const TRAIN = [true, false, true, false, true, true, false];
    const TOP = -Math.PI / 2;
    const segA = (i) => TOP + TAU * i * SPAN + GAP / 2;
    const segB = (i) => TOP + TAU * (i + 1) * SPAN - GAP / 2;

    function arc(a0, a1, w, style) {
      if (a1 <= a0) return;
      ctx.strokeStyle = style;
      ctx.lineWidth = w;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(C, C, R, a0, a1);
      ctx.stroke();
    }

    function comet(th) {
      const STEPS = 60;
      const TAIL = 0.95;
      ctx.lineCap = "butt";
      for (let i = STEPS - 1; i >= 0; i--) {
        const k = 1 - i / STEPS;
        ctx.strokeStyle = rgba(mix(T.LIME, T.WHITE, 0.3 * k), Math.pow(k, 1.8) * 0.9);
        ctx.lineWidth = 1.5 + 5 * k;
        ctx.beginPath();
        ctx.arc(C, C, R, th - (TAIL * (i + 1)) / STEPS, th - (TAIL * i) / STEPS);
        ctx.stroke();
      }
      const hx = C + R * Math.cos(th);
      const hy = C + R * Math.sin(th);
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, hx, hy, 36, T.LIME, 0.5);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = rgba(mix(T.LIME, T.WHITE, 0.4), 1);
      ctx.beginPath();
      ctx.arc(hx, hy, 7, 0, TAU);
      ctx.fill();
    }

    function check(q) {
      // q: loop phase measured from just before the head reaches the top
      const draw = smooth(0.0, 0.14, q);
      const fade = 1 - smooth(0.32, 0.5, q);
      const a = draw > 0 ? fade : 0;
      if (a <= 0) return;
      const P = [
        [C - 30, C + 2],
        [C - 8, C + 24],
        [C + 34, C - 22],
      ];
      const l1 = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]);
      const l2 = Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]);
      const len = (l1 + l2) * draw;
      ctx.strokeStyle = rgba(T.LAV_HI, 0.92 * a);
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(P[0][0], P[0][1]);
      if (len <= l1) {
        const k = len / l1;
        ctx.lineTo(P[0][0] + (P[1][0] - P[0][0]) * k, P[0][1] + (P[1][1] - P[0][1]) * k);
      } else {
        const k = (len - l1) / l2;
        ctx.lineTo(P[1][0], P[1][1]);
        ctx.lineTo(P[1][0] + (P[2][0] - P[1][0]) * k, P[1][1] + (P[2][1] - P[1][1]) * k);
      }
      ctx.stroke();
    }

    return function (u0) {
      // phase offset: frame 0 (the poster) shows the week just closed, check drawn
      const u = frac(u0 + 0.1);
      clear(ctx);
      const th = TOP + TAU * u;
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, C, C, 230, T.LIME, 0.045);
      glow(ctx, C + 150 * Math.cos(th), C + 150 * Math.sin(th), 150, T.LAV, 0.05);
      ctx.globalCompositeOperation = "source-over";

      // hub structure
      ctx.fillStyle = rgba(T.HIGH, 1);
      ctx.beginPath();
      ctx.arc(C, C, 64, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba(T.HIGHEST, 1);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(C, C, 98, 0, TAU);
      ctx.stroke();

      for (let i = 0; i < DAYS; i++) {
        const a0 = segA(i);
        const a1 = segB(i);
        const w = TRAIN[i] ? 22 : 8;
        // track, plus a constant low lime floor so the plan always reads
        arc(a0, a1, w, rgba(TRAIN[i] ? T.HIGH : T.HIGHEST, 1));
        if (TRAIN[i]) arc(a0, a1, w, rgba(T.LIME, 0.14));
        // fill: grows with the head inside the day, then cools over the loop.
        // At p -> 1 the envelope is 0, at p = 0 the length is 0: no seam.
        const p = frac(u - i * SPAN);
        const head = TOP + TAU * (i * SPAN + p);
        const end = Math.min(a1, head);
        const env = p < SPAN ? 1 : 0.5 + 0.5 * Math.cos((Math.PI * (p - SPAN)) / (1 - SPAN));
        if (end > a0 && env > 0) {
          if (TRAIN[i]) {
            ctx.globalCompositeOperation = "lighter";
            arc(a0, end, w + 18, rgba(T.LIME, 0.1 * env));
            ctx.globalCompositeOperation = "source-over";
            arc(a0, end, w, rgba(mix(T.LIME_DIM, T.LIME, env), 0.25 + 0.75 * env));
          } else {
            arc(a0, end, w, rgba(T.LAV, 0.85 * env));
          }
        }
      }

      comet(th);
      check(frac(u + 0.06));
    };
  }

  window.GoalKit.register("consistency", consistency);
})();
