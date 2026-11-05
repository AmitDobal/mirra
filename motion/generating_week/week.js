// Generating week: 6 s seamless loop. Build (scan L->R), hold, clear, rest.
// Every element ends exactly in its frame-0 state, so frame(6) === frame(0).
(function () {
  const D = 6;
  const SETS = [5, 2, 4, 0, 5, 3, 1];
  const KIND = ["lift", "rec", "lift", "rest", "lift", "lift", "rec"];
  const LIME = "#cbf150"; // primary-fixed
  const LAV = "#d1beef"; // secondary
  const REST_DOT = "#c5c9b0"; // on-surface-variant
  const IDLE_DOT = "#454936"; // outline-variant
  const COL_BG = "#201f1f"; // surface-container
  const COL_BG_ON = "#2a2a2a"; // surface-container-high
  const COL_LINE = "#2a2a2a";
  const LINE_ON = { lift: "rgba(203,241,80,0.38)", rec: "rgba(209,190,239,0.42)", rest: "#353534" };
  const DOT_ON = { lift: LIME, rec: LAV, rest: REST_DOT };
  const GLOW_ON = {
    lift: "0 0 10px 2px rgba(203,241,80,0.6)",
    rec: "0 0 10px 2px rgba(209,190,239,0.55)",
    rest: "0 0 0px 0px rgba(0,0,0,0)",
  };
  const GLOW_OFF = "0 0 0px 0px rgba(0,0,0,0)";

  const BEAM_START = 0.35;
  const BEAM_DUR = 3.0;
  const BEAM_X0 = 24;
  const BEAM_X1 = 700;
  const speed = (BEAM_X1 - BEAM_X0) / BEAM_DUR;
  const CLEAR = 4.85;

  const tl = gsap.timeline({ paused: true });

  // ambient pools drift and return
  tl.fromTo("#amb-lime", { x: 0, y: 0 }, { x: -40, y: 24, duration: D / 2, ease: "sine.inOut" }, 0);
  tl.to("#amb-lime", { x: 0, y: 0, duration: D / 2, ease: "sine.inOut" }, D / 2);
  tl.fromTo("#amb-lav", { x: 0, y: 0 }, { x: 36, y: -20, duration: D / 2, ease: "sine.inOut" }, 0);
  tl.to("#amb-lav", { x: 0, y: 0, duration: D / 2, ease: "sine.inOut" }, D / 2);

  // scan beam
  tl.fromTo("#beam", { x: BEAM_X0 }, { x: BEAM_X1, duration: BEAM_DUR, ease: "none" }, BEAM_START);
  tl.fromTo("#beam", { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "power1.out" }, BEAM_START - 0.05);
  tl.to("#beam", { opacity: 0, duration: 0.3, ease: "power1.in" }, BEAM_START + BEAM_DUR - 0.3);

  for (let i = 0; i < 7; i++) {
    const cx = 96 + 88 * i;
    const k = KIND[i];
    const ti = BEAM_START + (cx - BEAM_X0) / speed;
    const tc = CLEAR + i * 0.05;

    // activate
    tl.fromTo(
      `#col-${i}`,
      { backgroundColor: COL_BG, borderColor: COL_LINE },
      { backgroundColor: COL_BG_ON, borderColor: LINE_ON[k], duration: 0.4, ease: "power2.out" },
      ti,
    );
    tl.fromTo(`#cap-${i}`, { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.45, ease: "expo.out" }, ti);
    tl.fromTo(
      `#dot-${i}`,
      { backgroundColor: IDLE_DOT, boxShadow: GLOW_OFF, scale: 1 },
      { backgroundColor: DOT_ON[k], boxShadow: GLOW_ON[k], scale: 1.25, duration: 0.35, ease: "expo.out" },
      ti,
    );
    for (let j = 0; j < SETS[i]; j++) {
      tl.fromTo(
        `#set-${i}-${j}`,
        { opacity: 0, y: -54, scaleX: 0.55 },
        { opacity: 1, y: 0, scaleX: 1, duration: 0.55, ease: "expo.out" },
        ti + 0.06 + j * 0.07,
      );
    }
    if (SETS[i] === 0) {
      tl.fromTo(`#rest-${i}`, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power2.out" }, ti + 0.06);
    }

    // clear back to the idle frame-0 state
    tl.to(`#col-${i}`, { backgroundColor: COL_BG, borderColor: COL_LINE, duration: 0.45, ease: "power2.inOut" }, tc);
    tl.to(`#cap-${i}`, { opacity: 0, scale: 0.5, duration: 0.35, ease: "power2.in" }, tc);
    tl.to(
      `#dot-${i}`,
      { backgroundColor: IDLE_DOT, boxShadow: GLOW_OFF, scale: 1, duration: 0.4, ease: "power2.inOut" },
      tc,
    );
    for (let j = SETS[i] - 1; j >= 0; j--) {
      tl.to(
        `#set-${i}-${j}`,
        { opacity: 0, y: 10, scaleX: 0.7, duration: 0.32, ease: "power2.in" },
        tc + (SETS[i] - 1 - j) * 0.03,
      );
    }
    if (SETS[i] === 0) {
      tl.to(`#rest-${i}`, { opacity: 0, duration: 0.3, ease: "power2.in" }, tc);
    }
  }

  tl.set({}, {}, D);
  window.__timelines["main"] = tl;
  tl.seek(0);
})();
