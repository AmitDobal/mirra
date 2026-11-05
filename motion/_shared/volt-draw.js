// Volt painter: draws one pose (from VoltRig) onto a canvas in the spec's
// 120 u design box. Colours come from Kinetic tokens only (tokens.js).
// place = { scale: px per u, x, y: canvas px of the box's top-left }; default
// fills the canvas width (scale = width / 120, box at 0,0).
(function () {
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (a, b, x) => {
    const k = clamp((x - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  const mix = (c1, c2, k) => [0, 1, 2].map((i) => lerp(c1[i], c2[i], k));

  function painter(canvas, S, place = {}) {
    const K = window.Kinetic;
    const ctx = canvas.getContext("2d");
    const G = S.geometry;
    const B = G.body;
    const px = place.scale || canvas.width / G.box.w;
    const ox = place.x || 0;
    const oy = place.y || 0;
    const col = (name) => K.rgb(S.colors[name].css);
    const C = {
      body: col("body"), low: col("bodyLow"), high: col("bodyHigh"), eye: col("eye"),
      glow: col("glow"), accent: col("accent"), shadow: col("shadow"), spark: col("spark"), slot: col("slot"),
    };
    const rgba = K.rgba;
    const outline = window.VoltRig.outline(B);

    function bodyPath() {
      const x1 = B.w / 2, x0 = -x1, top = -B.h, rB = B.rBottom, rT = B.rTop;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(x1 - rB, -rB, rB, Math.PI / 2, 0, true);
      ctx.lineTo(x1, top + rT);
      ctx.arc(0, top + rT, rT, 0, -Math.PI, true);
      ctx.lineTo(x0, -rB);
      ctx.arc(x0 + rB, -rB, rB, Math.PI, Math.PI / 2, true);
      ctx.closePath();
    }

    function ellipseGlow(x, y, rx, ry, c, a, mid = 0.45) {
      if (a <= 0.001) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(rx, ry);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, rgba(c, a));
      g.addColorStop(mid, rgba(c, a * 0.42));
      g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function spark(x, y, r, a) {
      if (a <= 0.001) return;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(C.spark, a));
      g.addColorStop(0.35, rgba(mix(C.spark, C.body, 0.4), a * 0.6));
      g.addColorStop(1, rgba(C.body, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // glow: blur radius in u, drawn as a canvas shadow (no CSS filter, so no render flicker)
    function stroke(c, a, w, glow = 0) {
      ctx.strokeStyle = rgba(c, a);
      ctx.lineWidth = w;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (glow > 0) {
        ctx.shadowColor = rgba(c, Math.min(1, a * 0.9));
        ctx.shadowBlur = glow * px;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.shadowColor = rgba(c, 0);
    }

    function floor(p) {
      const hop = Math.max(0, -p.y) / 8;
      const fx = B.cx, fy = B.baseY + G.shadow.dy;
      const glowA = G.floorGlow.alpha * p.glow * p.shadowOn;
      ellipseGlow(fx, B.baseY + G.floorGlow.dy, G.floorGlow.rx, G.floorGlow.ry, C.glow, glowA);
      const s = 1 - G.shadow.hopShrink * hop;
      const a = G.shadow.alpha * (1 - G.shadow.hopFade * hop) * p.shadowOn;
      ellipseGlow(fx, fy, G.shadow.rx * s * Math.max(p.sx, 1), G.shadow.ry * s, C.shadow, a, 0.6);
    }

    function rings(p) {
      const draw = (R, prog, c, alpha, w) => {
        if (prog <= 0) return;
        const a0 = (R.startDeg * Math.PI) / 180;
        const dir = R.dir || 1;
        const a1 = a0 + dir * prog * Math.PI * 2;
        const cy = B.baseY + R.cy;
        ctx.beginPath();
        ctx.arc(B.cx, cy, R.r, a0, a1, dir < 0);
        stroke(c, alpha, w, w * 2.2);
        const head = smooth(0, 0.08, prog) * (1 - smooth(0.88, 1, prog));
        spark(B.cx + R.r * Math.cos(a1), cy + R.r * Math.sin(a1), w * 2.6, head * 0.95);
      };
      // ringFade 0..1 fades both rings out and thins them (celebrate settles back to idle)
      const keep = 1 - p.ringFade;
      if (keep <= 0.001) return;
      const thin = lerp(0.55, 1, keep);
      draw(G.ring2, p.ring2, C.accent, G.ring2.alpha * keep, G.ring2.stroke * p.ringW * thin);
      draw(G.ring, p.ring, C.body, keep, G.ring.stroke * p.ringW * thin);
    }

    function energyLine(p) {
      if (p.line <= 0) return;
      const L = G.line;
      const half = L.halfLen * p.lineHalf * p.line;
      const a = 1 - smooth(0.6, 1, p.outline);
      if (a <= 0 || half <= 0.01) return;
      const y = B.baseY;
      const seg = () => {
        ctx.beginPath();
        ctx.moveTo(B.cx - half, y);
        ctx.lineTo(B.cx + half, y);
      };
      seg();
      stroke(C.body, a, L.thick, 4 + 3 * p.lineHeat);
      seg();
      stroke(C.spark, p.lineHeat * a * 0.9, L.thick * 0.45);
    }

    function face(p) {
      const E = G.eyes;
      const H = G.happyEye;
      const open = 1 - p.lid * (1 - E.closedScale);
      const happyClose = 1 - smooth(0, 0.6, p.happy) * (1 - E.closedScale);
      const capS = Math.max(E.closedScale, open * happyClose);
      const capA = p.eyesOn * (1 - smooth(0.5, 0.85, p.happy));
      const arcA = p.eyesOn * smooth(0.3, 0.75, p.happy);
      const rise = H.rise * smooth(0.2, 1, p.happy);
      for (const side of [-1, 1]) {
        const ex = side * (E.gap / 2) + p.lookX;
        const ey = E.y + p.lookY;
        if (capA > 0.001) {
          const h = E.h * capS;
          const top = ey - h / 2;
          ctx.save();
          if (p.focus > 0) {
            // determined: cut the eye top along a line sloping down toward the centre
            const F = G.focusEye;
            const xo = ex + side * (E.w / 2 + 1), xi = ex - side * (E.w / 2 + 1);
            ctx.beginPath();
            ctx.moveTo(xo, top + h * F.outer * p.focus);
            ctx.lineTo(xi, top + h * F.inner * p.focus);
            ctx.lineTo(xi, ey + h);
            ctx.lineTo(xo, ey + h);
            ctx.closePath();
            ctx.clip();
          }
          ctx.fillStyle = rgba(C.eye, capA);
          ctx.beginPath();
          ctx.roundRect(ex - E.w / 2, top, E.w, h, Math.min(E.r, h / 2));
          ctx.fill();
          ctx.restore();
        }
        if (arcA > 0.001) {
          ctx.beginPath();
          ctx.moveTo(ex - H.halfW, ey + rise / 2);
          ctx.quadraticCurveTo(ex, ey - rise * 1.5, ex + H.halfW, ey + rise / 2);
          stroke(C.eye, arcA, H.stroke);
        }
      }
    }

    function body(p) {
      const lightK = p.light;
      const g = ctx.createLinearGradient(0, -B.h, 0, 0);
      g.addColorStop(0, rgba(mix(C.body, C.high, S.colors.bodyHigh.mix + lightK * 0.3), 1));
      g.addColorStop(G.bodyShade.midStop, rgba(mix(C.body, C.high, lightK * 0.22), 1));
      g.addColorStop(1, rgba(mix(mix(C.body, C.low, G.bodyShade.lowAlpha), C.high, lightK * 0.15), 1));
      if (p.fill > 0) {
        ctx.save();
        bodyPath();
        ctx.clip();
        const level = -B.h * p.fill - 1;
        ctx.fillStyle = g;
        ctx.fillRect(-B.w, level, B.w * 2, -level + 1);
        if (p.rim) {
          const side = Math.sign(p.rim), edge = side * (B.w / 2);
          const rg = ctx.createLinearGradient(edge, 0, edge - side * B.w * 0.5 * G.rim.reach, 0);
          const ra = G.rim.alpha * Math.abs(p.rim);
          for (const [at, c, a] of G.rim.stops) rg.addColorStop(at, rgba(C[c], ra * a));
          ctx.fillStyle = rg;
          ctx.fillRect(-B.w, -B.h - 1, B.w * 2, B.h + 2);
        }
        if (p.fill < 1) {
          ctx.fillStyle = rgba(C.spark, 0.75 * (1 - p.fill));
          ctx.fillRect(-B.w, level, B.w * 2, 1.2);
        }
        ctx.restore();
      }
      if (p.outline > 0 && p.outlineFade < 1) {
        const a = 1 - p.outlineFade;
        const heads = drawOutline(p.outline);
        stroke(C.body, a, G.outline.stroke, 4);
        const live = smooth(0, 0.06, p.outline) * (1 - smooth(0.92, 1, p.outline));
        for (const [hx, hy] of heads) spark(hx, hy, 4.5, live);
        spark(0, -B.h, 9, smooth(0.94, 1, p.outline) * (1 - smooth(0.2, 0.9, p.outlineFade)));
      }
      if (p.pulse > 0 && p.pulse < 1) {
        const s = lerp(1, G.pulse.scaleTo, p.pulse);
        ctx.save();
        ctx.translate(0, -B.h / 2);
        ctx.scale(s, s);
        ctx.translate(0, B.h / 2);
        bodyPath();
        stroke(C.body, 0.85 * (1 - p.pulse) * smooth(0, 0.1, p.pulse), G.pulse.stroke / s);
        ctx.restore();
      }
      face(p);
    }

    function drawOutline(f) {
      const n = Math.max(1, Math.round(f * (outline.length - 1)));
      ctx.beginPath();
      for (const side of [-1, 1]) {
        ctx.moveTo(0, 0);
        for (let i = 1; i <= n; i++) ctx.lineTo(side * outline[i][0], outline[i][1]);
      }
      const [hx, hy] = outline[n];
      return [[-hx, hy], [hx, hy]];
    }

    function props(p) {
      if (p.dotLevels && p.dots > 0) {
        const D = G.dots;
        D.points.forEach(([x, y], i) => {
          const l = p.dotLevels[i];
          ctx.fillStyle = rgba(C.accent, p.dots * lerp(D.minAlpha, 1, l));
          ctx.beginPath();
          ctx.arc(x, y, D.r * lerp(D.minScale, D.maxScale, l), 0, Math.PI * 2);
          ctx.fill();
        });
      }
      if (p.arrow > 0) {
        const A = G.arrow;
        const x = A.x - A.slideIn * (1 - p.arrow) + A.push * p.arrowPush;
        ctx.beginPath();
        ctx.moveTo(x, A.y);
        ctx.lineTo(x + A.len, A.y);
        ctx.moveTo(x + A.len - A.head, A.y - A.head);
        ctx.lineTo(x + A.len, A.y);
        ctx.lineTo(x + A.len - A.head, A.y + A.head);
        stroke(C.accent, p.arrow, A.stroke);
      }
      if (p.shock > 0 && p.shock < 1) {
        const Sh = G.shock;
        const half = lerp(Sh.halfFrom, Sh.halfTo, p.shock);
        ctx.beginPath();
        ctx.moveTo(B.cx - half, B.baseY + Sh.dy);
        ctx.lineTo(B.cx + half, B.baseY + Sh.dy);
        stroke(C.body, 0.8 * (1 - p.shock) * smooth(0, 0.08, p.shock), Sh.stroke);
      }
    }

    return function paint(p) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = rgba(C.slot, 1);
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(px, 0, 0, px, ox, oy);
      floor(p);
      // body-centred glow rides with the hop
      ellipseGlow(B.cx, B.baseY + p.y + G.glow.cy, G.glow.r, G.glow.r, C.glow, G.glow.alpha * p.glow, 0.4);
      rings(p);
      energyLine(p);
      ctx.save();
      ctx.translate(B.cx, B.baseY + p.y);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.scale(p.sx, p.sy);
      body(p);
      ctx.restore();
      props(p);
    };
  }

  window.VoltDraw = { painter };
})();
