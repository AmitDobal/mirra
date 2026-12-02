// Shared kit for the goal-tile glyphs. Every glyph is drawn in a 480x480 design
// space (centre 240,240) and placed centred in the 720x336 tile at scale 0.7.
// Loops are seamless: each term is periodic in the loop phase u = t / D with an
// integer number of cycles, or an envelope that is exactly zero at both ends.
// Colours come from kinetic.css via window.Kinetic; nothing here is a literal.
(function () {
  const K = window.Kinetic;
  const D = 4;
  const S = 480;
  const TW = 720;
  const TH = 336;
  const SCALE = TH / S;
  const T = {
    CARD: K.rgb("surface-container-low"),
    HIGH: K.rgb("surface-container-high"),
    HIGHEST: K.rgb("surface-container-highest"),
    LIME: K.rgb("primary-fixed"),
    LIME_DIM: K.rgb("primary-fixed-dim"),
    LAV: K.rgb("secondary"),
    LAV_HI: K.rgb("secondary-fixed"),
    WHITE: K.rgb("primary"),
  };
  const rgba = K.rgba;
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const frac = (x) => x - Math.floor(x);
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (a, b, x) => {
    const k = clamp01((x - a) / (b - a));
    return k * k * (3 - 2 * k);
  };

  function glow(ctx, x, y, r, col, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, a));
    g.addColorStop(0.45, rgba(col, a * 0.4));
    g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /** Paint the whole tile in the card token, then enter glyph space. */
  function clear(ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = rgba(T.CARD, 1);
    ctx.fillRect(0, 0, TW, TH);
    ctx.setTransform(SCALE, 0, 0, SCALE, (TW - S * SCALE) / 2, (TH - S * SCALE) / 2);
  }

  const MAKERS = {};
  window.GoalKit = {
    D,
    S,
    C: S / 2,
    TAU: Math.PI * 2,
    T,
    rgba,
    mix,
    frac,
    clamp01,
    smooth,
    glow,
    clear,
    register(id, maker) {
      MAKERS[id] = maker;
    },
    make(canvas, goal) {
      const maker = MAKERS[goal];
      if (!maker) throw new Error(`unknown goal glyph: ${goal}`);
      const f = maker(canvas.getContext("2d"));
      return (t) => f(frac(t / D));
    },
  };
})();
