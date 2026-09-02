/* ═══════════════════════════════════════════════════════════════════════
   MAP — canvas basemap renderer.

   One d3 projection drives both this canvas and the SVG overlay, so the
   two surfaces stay in perfect register at every zoom level. d3.geoPath()
   renders to a canvas context or to an SVG path string from that same
   projection — that duality is the whole reason this architecture is cheap.

   Draw order (bottom → top):
     1 ocean (radial gradient)   4 hillshade
     2 graticule                 5 internal borders
     3 land                      6 coastline (+ glow pass)
                                 7 country highlight
   ═══════════════════════════════════════════════════════════════════════ */

import { THEME, VIEW, PROJECTIONS, FRAME } from './config.js';

/* The clip frame as a densified GeoJSON ring.

   Two things here are load-bearing and both fail silently if you get them
   wrong — no exception, just a wrong-looking map:

   1. DENSIFY. A corner-to-corner edge in lon/lat is a straight line only in
      the DATA, not on the projected page. A 4-point rectangle would draw
      straight edges where the projection wants curves and slice through
      the map.

   2. WINDING. d3-geo polygons are SPHERICAL: winding order alone decides
      which side is inside, and a band spanning all 360° of longitude is
      just two circles of latitude with no other cue. Wound the other way
      this exact ring selects the two polar caps instead — d3.geoArea
      returns 0.989 sr rather than the correct 11.577. Verify with
      `d3.geoArea(frame)` ≈ 2π(sin(north) − sin(south)) if you change it. */
function makeFrame({ north, south, step }) {
  const ring = [];
  for (let y = south; y <= north; y += step) ring.push([-180, y]);   // W meridian, S→N
  for (let x = -180; x <= 180; x += step) ring.push([x, north]);     // N edge, W→E
  for (let y = north; y >= south; y -= step) ring.push([180, y]);    // E meridian, N→S
  for (let x = 180; x >= -180; x -= step) ring.push([x, south]);     // S edge, E→W
  ring.push([-180, south]);
  return { type: 'Polygon', coordinates: [ring] };
}

export function createMap(canvas, { onViewChange } = {}) {
  const ctx = canvas.getContext('2d');
  const frame = makeFrame(FRAME);

  let geo = null;
  let projKey = null;
  let projection = null;
  let path = null;
  let width = 0, height = 0;

  // Baseline scale/translate from fitExtent; d3.zoom transforms multiply in.
  let k0 = 1, t0 = [0, 0];
  let transform = d3.zoomIdentity;

  let interacting = false;      // true mid-gesture → cheap render
  let settleTimer = 0;
  let highlight = new Set();    // atlas country names to tint
  let links = [];               // [{ from, to }] site pairs
  let linkFocus = null;         // when set, only its links stay lit
  let rotation = [-10, -12, 0]; // globe mode only

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── sizing ──────────────────────────────────────────────────────────*/
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    // Clamping DPR is the single biggest GPU saving on high-DPI laptops.
    const dpr = Math.min(window.devicePixelRatio || 1, VIEW.maxPixelRatio);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fit();
  }

  // What the map is fitted and clipped to: the latitude band on flat
  // projections, the whole sphere on the globe.
  function extentShape() {
    return PROJECTIONS[projKey].kind === 'globe' ? { type: 'Sphere' } : frame;
  }

  function fit() {
    if (!projection) return;
    const p = width < VIEW.narrowWidth ? VIEW.paddingNarrow : VIEW.padding;
    projection.fitExtent([[p, p], [width - p, height - p]], extentShape());
    k0 = projection.scale();
    t0 = projection.translate();
    applyTransform();
  }

  function isGlobe() { return PROJECTIONS[projKey].kind === 'globe'; }

  function applyTransform() {
    if (isGlobe()) {
      // On a globe, dragging must SPIN the earth, not slide it around the
      // page. So the zoom transform contributes scale only, the projection
      // stays centred, and rotation comes from its own drag handler.
      projection
        .scale(k0 * transform.k)
        .translate([width / 2, height / 2])
        .rotate(rotation);
      return;
    }
    projection
      .scale(k0 * transform.k)
      .translate([transform.x + t0[0] * transform.k, transform.y + t0[1] * transform.k]);
  }

  /* ── projection ──────────────────────────────────────────────────────*/
  function setProjection(key) {
    projKey = key;
    projection = PROJECTIONS[key].make();
    path = d3.geoPath(projection, ctx);
    fit();
  }

  /* ── zoom ────────────────────────────────────────────────────────────*/
  const zoom = d3.zoom()
    .scaleExtent(VIEW.zoomExtent)
    // In globe mode let the wheel through for scale but keep pointer drags
    // for the rotation handler — otherwise both gestures fire at once and
    // the globe slides and spins simultaneously.
    .filter(ev => (isGlobe() ? ev.type === 'wheel' : !ev.button))
    .on('start', () => { interacting = true; })
    .on('zoom', ev => {
      transform = ev.transform;
      applyTransform();
      render();
      onViewChange?.(api);
    })
    .on('end', () => {
      interacting = false;
      scheduleSettle();
    });

  /* Globe rotation. Two-axis (yaw/pitch) rather than full versor dragging:
     versor keeps the grabbed point exactly under the cursor, which matters
     for a globe you explore, but this is a flat-map-first tool where the
     globe is an alternate view. Latitude is clamped so the pole can't roll
     past vertical and leave the map upside down. */
  const rotateDrag = d3.drag()
    .on('start', () => { interacting = true; })
    .on('drag', ev => {
      if (!isGlobe()) return;
      const k = 90 / (k0 * transform.k);      // degrees per pixel at this scale
      rotation = [
        rotation[0] + ev.dx * k,
        Math.max(-88, Math.min(88, rotation[1] - ev.dy * k)),
        0,
      ];
      applyTransform();
      render();
      onViewChange?.(api);
    })
    .on('end', () => { interacting = false; scheduleSettle(); });

  function scheduleSettle() {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => { render(); onViewChange?.(api); }, VIEW.settleDelay);
  }

  /* ── which geometry tier to draw ─────────────────────────────────────
     Mid-gesture we always drop to 110m and skip the hillshade; reprojecting
     ~950 hillshade polygons plus 50m coastlines every frame will not hold
     60fps. The crisp tier lands on the settle timer ~130ms later, which
     reads as the map sharpening rather than as a stutter. */
  function tier() {
    if (!geo) return null;
    const wantFine = !interacting && transform.k >= VIEW.detailThreshold && geo.fine;
    return wantFine ? geo.fine : geo.coarse;
  }

  /* ── render ──────────────────────────────────────────────────────────*/
  function render() {
    if (!projection) return;
    ctx.clearRect(0, 0, width, height);
    const t = tier();

    drawOcean();

    // Everything above the ocean is clipped to the frame, so Antarctica and
    // any geometry outside the latitude band is cut at the plate edge
    // instead of spilling past it.
    ctx.save();
    ctx.beginPath(); path(extentShape());
    ctx.clip();

    drawGraticule();

    if (t) {
      // 3 · land base
      ctx.beginPath(); path(t.land);
      ctx.fillStyle = THEME.land;
      ctx.fill();

      if (!interacting) drawHillshade(t);

      // 5 · internal borders — hairline, well below the coastline in weight
      ctx.beginPath(); path(t.borders);
      ctx.lineWidth = 0.55;
      ctx.strokeStyle = THEME.borderInner;
      ctx.stroke();

      drawHighlight(t);
      drawCoast(t);
      drawLinks();
    }
    ctx.restore();

    // Plate edge drawn last so the clip can't shave it to half-width.
    ctx.beginPath(); path(extentShape());
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = THEME.sphereEdge;
    ctx.stroke();
  }

  /* 1 · ocean — a radial gradient, never a flat fill. A single-colour ocean
     is the most obvious tell of a dashboard map; depth costs four lines. */
  function drawOcean() {
    const shape = extentShape();
    const b = d3.geoPath(projection).bounds(shape);
    const cx = (b[0][0] + b[1][0]) / 2;
    const cy = (b[0][1] + b[1][1]) / 2;
    const r = Math.max(b[1][0] - b[0][0], b[1][1] - b[0][1]) * 0.62;

    const g = ctx.createRadialGradient(cx, cy - r * 0.10, r * 0.04, cx, cy, r);
    g.addColorStop(0, THEME.oceanInner);
    g.addColorStop(1, THEME.oceanOuter);

    ctx.beginPath(); path(shape);
    ctx.fillStyle = g;
    ctx.fill();
  }

  /* 2 · graticule — two tiers plus brighter axes. One uniform grid reads as
     noise; a hierarchy reads as a coordinate system. */
  function drawGraticule() {
    ctx.beginPath(); path(d3.geoGraticule().step([10, 10])());
    ctx.lineWidth = 0.4;
    ctx.strokeStyle = THEME.graticuleFine;
    ctx.stroke();

    ctx.beginPath(); path(d3.geoGraticule().step([30, 30])());
    ctx.lineWidth = 0.5;
    ctx.strokeStyle = THEME.graticuleCoarse;
    ctx.stroke();

    ctx.beginPath();
    path({ type: 'LineString', coordinates: d3.range(-180, 181, 2).map(x => [x, 0]) });
    path({ type: 'LineString', coordinates: d3.range(-89, 90, 2).map(y => [0, y]) });
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = THEME.graticuleAxis;
    ctx.stroke();
  }

  /* 4 · hillshade — the layer that turns flat continents into terrain.

     GOTCHA: the upstream hillshade.json guidance is `multiply` at
     0.2/0.3/0.4, which is correct on a LIGHT basemap. Multiplied against
     navy #101D33 the shadows collapse to near-black and the relief simply
     disappears. On a dark theme the bands have to be inverted: paint them
     as faint HIGHLIGHTS with 'screen' so ridges catch light instead of
     casting shadow. The published alpha values do not transfer either —
     these are hand-tuned an order of magnitude lower. */
  /* Relief is a 1:50m asset — it is terrain at world and continent scale and
     nothing at closer range. Past ~2.5× its three bands stop reading as
     mountains and start reading as chunky polygon blobs, so fade it out
     rather than letting it degrade on screen. */
  function shadeOpacity() {
    const { fadeFrom, fadeTo } = VIEW.hillshadeFade;
    if (transform.k <= fadeFrom) return 1;
    if (transform.k >= fadeTo) return 0;
    return 1 - (transform.k - fadeFrom) / (fadeTo - fadeFrom);
  }

  function drawHillshade(t) {
    if (!geo.hillshade) return;
    const fade = shadeOpacity();
    if (fade <= 0.01) return;

    ctx.save();
    // Clip to land so any band geometry that overruns the coast can't bleed
    // into the ocean gradient.
    ctx.beginPath(); path(t.land);
    ctx.clip();

    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = THEME.shade;
    geo.hillshade.forEach((f, i) => {
      ctx.globalAlpha = (THEME.shadeAlpha[i] ?? 0.05) * fade;
      ctx.beginPath(); path(f);
      ctx.fill();
    });
    ctx.restore();
  }

  /* 6 · coastline — drawn twice. A wide, low-alpha pass first reads as a
     bloom around the landmass (the "backlit continent" look), then the
     crisp hairline on top. Canvas has no blur filter that is cheap enough
     to run per-frame, so stacked strokes stand in for one. */
  function drawCoast(t) {
    ctx.beginPath(); path(t.coast);
    ctx.lineJoin = 'round';

    ctx.lineWidth = 5;
    ctx.strokeStyle = THEME.coastGlow;
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.strokeStyle = THEME.coastMid;
    ctx.stroke();

    ctx.lineWidth = 0.7;
    ctx.strokeStyle = THEME.coast;
    ctx.stroke();
  }

  /* 8 · links — great circles, not straight screen lines.

     A straight line between two projected points is wrong twice over: it is
     not the path anything actually takes, and on a pseudocylindrical
     projection it visibly diverges from the true route at high latitudes.
     Feeding a LineString of interpolated waypoints through geoPath gets the
     correct curve AND correct antimeridian clipping for free — a link from
     Tokyo to Seattle breaks cleanly at the page edge instead of drawing a
     wrong-way line straight across the map. */
  function drawLinks() {
    if (!links.length) return;

    const dim = linkFocus ? 0.25 : 1;
    for (const l of links) {
      const lit = !linkFocus ||
        l.from.id === linkFocus.id || l.to.id === linkFocus.id;

      ctx.beginPath();
      path({
        type: 'LineString',
        coordinates: d3.range(0, 1.0001, 1 / 24).map(
          d3.geoInterpolate([l.from.lng, l.from.lat], [l.to.lng, l.to.lat])),
      });
      ctx.lineWidth = lit && linkFocus ? 1.2 : 0.75;
      ctx.strokeStyle = lit
        ? (linkFocus ? THEME.linkLit : THEME.link)
        : `rgba(94, 214, 235, ${(0.05 * dim).toFixed(3)})`;
      ctx.stroke();
    }
  }

  /* 7 · country highlight */
  function drawHighlight(t) {
    if (!highlight.size) return;
    for (const f of t.features) {
      if (!highlight.has(f.properties?.name)) continue;
      ctx.beginPath(); path(f);
      ctx.fillStyle = THEME.highlightFill;
      ctx.fill();
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = THEME.highlightStroke;
      ctx.stroke();
    }
  }

  /* ── camera ──────────────────────────────────────────────────────────
     Eases the d3.zoom transform so a site (or region) lands at a chosen
     screen point. Everything goes through d3.zoom's own transform rather
     than mutating the projection directly, so the gesture state stays
     consistent with whatever the user does next. */
  function easeTo(lngLat, targetK, { ms = 900, screen } = {}) {
    const sel = d3.select(canvas);
    const k = Math.max(VIEW.zoomExtent[0], Math.min(VIEW.zoomExtent[1], targetK));

    // On a globe, "go to a place" means spin it under the viewer, not slide
    // the page. Rotation and scale are tweened together, then d3.zoom's own
    // state is resynced so the next wheel event starts from the right place.
    if (isGlobe()) {
      const ri = d3.interpolate(rotation, [-lngLat[0], -lngLat[1], 0]);
      const ki = d3.interpolate(transform.k, k);
      return sel.transition()
        .duration(reduced ? 0 : ms)
        .ease(d3.easeCubicInOut)
        .tween('globe', () => t => {
          rotation = ri(t);
          transform = d3.zoomIdentity.scale(ki(t));
          applyTransform(); render(); onViewChange?.(api);
        })
        .end()
        .then(() => { sel.call(zoom.transform, d3.zoomIdentity.scale(k)); })
        .catch(() => {});
    }

    // Where the point sits under the identity transform…
    const saveT = transform;
    transform = d3.zoomIdentity;
    applyTransform();
    const p = projection(lngLat);
    transform = saveT;
    applyTransform();
    if (!p) return Promise.resolve();

    const [sx, sy] = screen || [width / 2, height / 2];
    const target = d3.zoomIdentity.translate(sx - p[0] * k, sy - p[1] * k).scale(k);

    return sel.transition()
      .duration(reduced ? 0 : ms)
      .ease(d3.easeCubicInOut)
      .call(zoom.transform, target)
      .end()
      .catch(() => {});   // interrupted by a newer transition — expected
  }

  const HOME_ROTATION = [-10, -12, 0];

  function reset(ms = 900) {
    const sel = d3.select(canvas);
    if (isGlobe()) {
      const ri = d3.interpolate(rotation, HOME_ROTATION);
      const ki = d3.interpolate(transform.k, 1);
      return sel.transition()
        .duration(reduced ? 0 : ms)
        .ease(d3.easeCubicInOut)
        .tween('globe', () => t => {
          rotation = ri(t);
          transform = d3.zoomIdentity.scale(ki(t));
          applyTransform(); render(); onViewChange?.(api);
        })
        .end()
        .then(() => { sel.call(zoom.transform, d3.zoomIdentity); })
        .catch(() => {});
    }
    return sel.transition()
      .duration(reduced ? 0 : ms)
      .ease(d3.easeCubicInOut)
      .call(zoom.transform, d3.zoomIdentity)
      .end()
      .catch(() => {});
  }

  /* ── public surface ──────────────────────────────────────────────────*/
  const api = {
    get projection() { return projection; },
    get projectionKey() { return projKey; },
    get transform() { return transform; },
    get size() { return { width, height }; },
    get isInteracting() { return interacting; },
    get isNarrow() { return width < VIEW.narrowWidth; },
    /* The map plate. The FX canvas clips to this too — without it the
       terminator circle, which is a full 90° spherical cap, draws happily
       across the empty background outside the map. */
    clipShape: () => extentShape(),
    /* One factor everything screen-sized multiplies by, so markers, hit
       targets and label budget all shrink together on a small viewport. */
    get uiScale() {
      const { refWidth, min, max } = VIEW.markerScale;
      return Math.max(min, Math.min(max, width / refWidth));
    },
    get reduced() { return reduced; },

    project: lngLat => projection(lngLat),

    /* Screen-space visibility test. On a globe projection the far side of
       the sphere still projects to valid coordinates, so a plain in-bounds
       check would happily draw markers through the Earth. */
    isVisible(lngLat) {
      const p = projection(lngLat);
      if (!p || Number.isNaN(p[0])) return false;
      if (PROJECTIONS[projKey].kind === 'globe') {
        const c = projection.invert([width / 2, height / 2]);
        if (c && d3.geoDistance(lngLat, c) > Math.PI / 2) return false;
      }
      return p[0] >= -40 && p[0] <= width + 40 && p[1] >= -40 && p[1] <= height + 40;
    },

    setGeo(g) { geo = g; render(); },

    /* Switching projection re-lays-out the entire map, so there is no
       meaningful in-between frame to animate toward. Interpolating
       projection parameters is possible but fiddly and looks like a bug
       mid-morph; a short dip to black reads as a deliberate cut. */
    async setProjection(key) {
      if (key === projKey) return;
      if (!reduced) {
        canvas.style.transition = 'opacity 170ms ease';
        canvas.style.opacity = '0';
        await new Promise(r => setTimeout(r, 175));
      }
      transform = d3.zoomIdentity;
      rotation = HOME_ROTATION.slice();
      d3.select(canvas).call(zoom.transform, d3.zoomIdentity);
      setProjection(key);
      render();
      onViewChange?.(api);
      canvas.style.opacity = '1';
    },
    setHighlight(names) { highlight = new Set(names || []); render(); },
    setLinks(list) { links = list || []; render(); },
    setLinkFocus(site) { linkFocus = site; render(); },
    resize() { resize(); render(); },
    render,
    easeTo,
    reset,
    attachZoom(target) {
      d3.select(target).call(zoom).call(rotateDrag).on('dblclick.zoom', null);
    },
  };

  setProjection('equalEarth');
  return api;
}
