/* ═══════════════════════════════════════════════════════════════════════
   FX — the per-frame layer.

   Sits between the static basemap canvas and the SVG overlay, and is the
   reason the basemap can stay expensive: hillshade, 50m coastlines and
   relief are painted once on settle, while everything that MOVES lives
   here and repaints at 60fps over the top.

   Layers (bottom → top):
     1 day/night terminator      3 marker bloom
     2 arc traffic + glow        4 limb glow (globe only)

   Everything luminous is composited with 'lighter' (additive). That is
   what separates light from paint: two overlapping glows get BRIGHTER and
   shift toward white, exactly like real light, instead of averaging into a
   flat wash the way normal alpha blending does.
   ═══════════════════════════════════════════════════════════════════════ */

import { THEME, STATUS, VIEW, PROJECTIONS, FX } from './config.js';

export function createFx(canvas, map, { getSites, getLinks, getFocus, getRadius } = {}) {
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0, height = 0;
  let raf = 0;
  let t0 = performance.now();
  let running = false;

  // Cache one radial-gradient sprite per colour+radius. Building a gradient
  // is far more expensive than stamping one, and with ~50 markers × 60fps
  // the allocation churn alone would drop frames.
  const sprites = new Map();

  function sprite(color, radius) {
    const key = `${color}@${Math.round(radius)}`;
    let s = sprites.get(key);
    if (s) return s;

    const r = Math.max(2, Math.round(radius));
    const c = document.createElement('canvas');
    c.width = c.height = r * 2;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    // Quadratic-ish falloff reads as a light source; a linear ramp reads as
    // a flat disc with a soft edge.
    grad.addColorStop(0.00, hexA(color, 0.95));
    grad.addColorStop(0.18, hexA(color, 0.55));
    grad.addColorStop(0.45, hexA(color, 0.18));
    grad.addColorStop(1.00, hexA(color, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, r * 2, r * 2);

    sprites.set(key, c);
    return c;
  }

  function stamp(img, x, y, scale = 1) {
    const w = img.width * scale, h = img.height * scale;
    ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, VIEW.maxPixelRatio);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* ── 1 · day/night terminator ────────────────────────────────────────
     The night side is a 90° spherical cap centred on the antipode of the
     subsolar point. Drawing several concentric caps of decreasing radius
     stacks alpha toward local midnight, which produces a soft twilight
     falloff at the terminator for free — no gradient needed, and it stays
     correct under any projection because geoPath does the work. */
  function drawTerminator(now) {
    const [lng, lat] = subsolar(now);
    const path = d3.geoPath(map.projection, ctx);
    const anti = [lng + 180, -lat];
    const circle = d3.geoCircle().center(anti);

    ctx.globalCompositeOperation = 'source-over';
    for (const [radius, alpha] of FX.twilightBands) {
      ctx.beginPath();
      path(circle.radius(radius)());
      ctx.fillStyle = `rgba(1, 4, 12, ${alpha})`;
      ctx.fill();
    }

    // Darkening alone is nearly invisible on a map that is already dark, so
    // the terminator gets an explicit edge: a warm dawn/dusk line right at
    // the 90° boundary. This is the part that actually reads.
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    path(circle.radius(90)());
    ctx.lineWidth = 7;
    ctx.strokeStyle = FX.terminatorGlow;
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = FX.terminatorLine;
    ctx.stroke();
  }

  /* How deep into night a point is: 0 in daylight, 1 at local midnight.
     Used to burn night-side sites brighter — it ties the atmospheric layer
     to the data instead of leaving it as unrelated decoration. */
  function nightFactor(lngLat, now) {
    const [lng, lat] = subsolar(now);
    const d = d3.geoDistance(lngLat, [lng + 180, -lat]) * 180 / Math.PI;
    if (d >= 90) return 0;
    return Math.min(1, (90 - d) / 55);
  }

  /* ── 2 · arc traffic ─────────────────────────────────────────────────
     Particles ride the great circle from site to anchor. Position comes
     from geoInterpolate then projection, so a particle follows the drawn
     curve exactly rather than a straight screen line between endpoints. */
  function drawTraffic(elapsed) {
    const links = getLinks?.() || [];
    if (!links.length) return;
    const focus = getFocus?.();

    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < links.length; i++) {
      const l = links[i];
      const lit = !focus || l.from.id === focus.id || l.to.id === focus.id;
      if (focus && !lit) continue;

      const interp = l.__interp ||
        (l.__interp = d3.geoInterpolate([l.from.lng, l.from.lat], [l.to.lng, l.to.lat]));

      // Busier links carry more, faster traffic — the flow itself encodes
      // capacity rather than being decoration.
      const cap = l.from.metrics?.capacityGbps || 100;
      const count = lit && focus ? FX.particlesFocus : FX.particles;
      const speed = FX.baseSpeed * (0.6 + Math.min(cap, 400) / 400 * 0.8);
      const size = (lit && focus ? 6.5 : 4.6) * map.uiScale;
      const color = focus && lit ? THEME.particleLit : THEME.particle;

      for (let p = 0; p < count; p++) {
        // Offset per particle AND per link so the fleet doesn't pulse in lockstep.
        const t = ((elapsed * speed) + p / count + (i * 0.137)) % 1;
        const pt = map.project(interp(t));
        if (!pt || Number.isNaN(pt[0])) continue;
        if (pt[0] < -60 || pt[0] > width + 60 || pt[1] < -60 || pt[1] > height + 60) continue;
        if (!map.isVisible(interp(t))) continue;

        // Fade in and out at the ends so particles emerge from the source
        // and are absorbed by the target instead of popping.
        const fade = Math.min(1, Math.sin(t * Math.PI) * 2.2);
        ctx.globalAlpha = fade;
        stamp(sprite(color, size * 3), pt[0], pt[1]);
        ctx.globalAlpha = fade * 0.9;
        stamp(sprite('#EAFDFF', size * 0.85), pt[0], pt[1]);
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ── 3 · marker bloom ────────────────────────────────────────────────
     The crisp dot itself is an SVG element above this canvas; what lives
     here is the light it throws. Separating them is what lets the marker
     stay a sharp, hit-testable, accessible DOM node while still appearing
     to emit light. */
  function drawMarkerBloom(elapsed) {
    const sites = getSites?.() || [];
    const focus = getFocus?.();
    const now = new Date();

    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < sites.length; i++) {
      const s = sites[i];
      if (!map.isVisible([s.lng, s.lat])) continue;

      const st = STATUS[s.status];
      if (!st?.glow) continue;

      const pt = map.project([s.lng, s.lat]);
      if (!pt) continue;

      const dim = focus && focus.id !== s.id ? 0.22 : 1;
      // Slow breathing, desynchronised per site.
      const breath = st.pulse && !reduced
        ? 0.78 + 0.22 * Math.sin(elapsed * 1.5 + i * 0.9)
        : 1;

      // Radius comes from the actual marker so the glow is always sized
      // from its source. The dot must stay the brightest point — a core
      // wider than the marker blows out around it and the marker reads as
      // a hole in its own glow.
      const r = getRadius?.(s.id) ?? 4;
      // Sites on the night side burn brighter, the way lit infrastructure
      // actually does.
      const night = 1 + nightFactor([s.lng, s.lat], now) * FX.nightBoost;

      ctx.globalAlpha = Math.min(1, FX.bloomAlpha * dim * breath * night);
      stamp(sprite(st.color, r * FX.haloRatio * (0.9 + night * 0.15)), pt[0], pt[1]);

      ctx.globalAlpha = Math.min(1, FX.coreAlpha * dim * breath * night);
      stamp(sprite(st.color, r * FX.coreRatio), pt[0], pt[1]);
    }
    ctx.globalAlpha = 1;
  }

  /* ── 4 · limb glow ───────────────────────────────────────────────────
     Atmosphere on the globe: a ring of light just outside the sphere edge.
     Flat projections get a soft wash along the plate edge instead. */
  function drawLimb() {
    if (PROJECTIONS[map.projectionKey].kind !== 'globe') return;

    const p = map.projection;
    const c = p.translate();
    const r = p.scale();

    const g = ctx.createRadialGradient(c[0], c[1], r * 0.985, c[0], c[1], r * 1.13);
    g.addColorStop(0, 'rgba(56, 190, 240, 0.30)');
    g.addColorStop(0.45, 'rgba(40, 150, 220, 0.10)');
    g.addColorStop(1, 'rgba(30, 110, 200, 0)');

    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    ctx.arc(c[0], c[1], r * 1.13, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  }

  /* ── frame ───────────────────────────────────────────────────────────*/
  function frame(now) {
    const elapsed = (now - t0) / 1000;
    ctx.clearRect(0, 0, width, height);

    if (map.projection) {
      // Limb glow is the one layer that belongs OUTSIDE the plate — it is
      // atmosphere beyond the edge of the globe.
      drawLimb();

      ctx.save();
      ctx.beginPath();
      d3.geoPath(map.projection, ctx)(map.clipShape());
      ctx.clip();

      if (FX.terminator) drawTerminator(new Date());
      if (!reduced) drawTraffic(elapsed);
      drawMarkerBloom(elapsed);

      ctx.restore();
    }

    ctx.globalCompositeOperation = 'source-over';
    if (running) raf = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    // Reduced motion still gets the bloom and terminator — just painted
    // once per view change instead of continuously.
    if (reduced) { frame(performance.now()); running = false; return; }
    raf = requestAnimationFrame(frame);
  }

  function stop() { running = false; cancelAnimationFrame(raf); }

  resize();

  return {
    start, stop,
    resize() { resize(); if (reduced) frame(performance.now()); },
    redraw() { if (!running) frame(performance.now()); },
    get reduced() { return reduced; },
  };
}

/* Approximate subsolar point — accurate to well under a degree, which is
   far finer than a terminator drawn at world scale can show. */
function subsolar(date) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = (date.getTime() - start) / 86400000;
  const decl = -23.44 * Math.cos((2 * Math.PI / 365) * (dayOfYear + 10));
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60;
  return [-15 * (utcHours - 12), decl];
}

/* '#RRGGBB' → 'rgba(r,g,b,a)'. Gradient stops need per-stop alpha and the
   palette is authored as hex. */
function hexA(hex, a) {
  if (hex.startsWith('rgba')) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
