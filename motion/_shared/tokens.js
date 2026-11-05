// Reads Kinetic Performance tokens from kinetic.css custom properties so canvas
// and GSAP code never hard-code a colour. Load after kinetic.css.
(function () {
  const css = getComputedStyle(document.documentElement);
  const cache = {};
  function rgb(name) {
    if (cache[name]) return cache[name];
    const raw = css.getPropertyValue(`--${name}`).trim().replace("#", "");
    if (raw.length !== 6) throw new Error(`token --${name} missing or not #rrggbb`);
    const v = [0, 2, 4].map((i) => parseInt(raw.slice(i, i + 2), 16));
    cache[name] = v;
    return v;
  }
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp01(a)})`;
  window.Kinetic = {
    rgb,
    rgba,
    /** CSS colour string for a token at an alpha (default opaque). */
    color: (name, a = 1) => rgba(rgb(name), a),
  };
})();
