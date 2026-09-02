/* ═══════════════════════════════════════════════════════════════════════
   OVERLAY — SVG layer for sites and labels.

   Sits above the canvas basemap and shares its projection. SVG rather than
   canvas up here buys CSS transitions, :hover, keyboard focus and real
   accessibility semantics on the markers — all things that would have to
   be hand-rolled against a canvas hit-test.
   ═══════════════════════════════════════════════════════════════════════ */

import { ENCODING, STATUS, VIEW } from './config.js';
import { readField } from './data.js';
import { layoutLabels } from './labels.js';

const NS = 'http://www.w3.org/2000/svg';
const LABEL_FONT = '600 11px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';

export function createOverlay(svg, map, sites, handlers = {}) {
  const { onHover, onLeave, onSelect } = handlers;

  // Layer order matters: rings behind dots, labels above both.
  const gRings  = document.createElementNS(NS, 'g');
  const gDots   = document.createElementNS(NS, 'g');
  const gLabels = document.createElementNS(NS, 'g');
  gLabels.setAttribute('class', 'labels');
  svg.append(gRings, gDots, gLabels);

  let visible = sites;          // after filtering
  let selected = null;
  let obstacles = [];           // HUD rects labels must avoid

  /* Radius: sqrt so AREA tracks the metric. Mapping a value to radius
     linearly inflates big sites quadratically and silently lies. */
  const sizeScale = (() => {
    const vals = sites.map(s => readField(s, ENCODING.sizeBy.field) || 0);
    return d3.scaleSqrt()
      .domain([0, d3.max(vals) || 1])
      .range(ENCODING.sizeBy.range)
      .clamp(true);
  })();

  const nodes = new Map();      // id → { site, root, dot, ring }

  // West→east so the reveal sweeps across the map like a terminator line
  // rather than everything appearing at once.
  [...sites].sort((a, b) => a.lng - b.lng).forEach((site, i) => {
    const st = STATUS[site.status] || STATUS.PLANNED;
    const r = sizeScale(readField(site, ENCODING.sizeBy.field) || 0);

    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', `node node--${site.status.toLowerCase()}`);
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'listitem');
    g.setAttribute('aria-label',
      `${site.name}, ${site.city}, ${site.country}. Status ${st.label}.`);
    // Desynchronise the ambient pulse so the fleet breathes instead of
    // blinking in unison. Irrational multiplier → no visible grouping.
    g.style.setProperty('--delay', `${((i * 0.618) % 1 * 3.4).toFixed(2)}s`);
    // Reveal order sweeps west→east so the fleet appears to come online
    // across the map rather than all at once.
    g.style.setProperty('--i', String(i));

    // Pulse and halo are SEPARATE elements on purpose. Sharing one circle
    // means the keyframes own its opacity, so :hover can never brighten it —
    // the animation always wins the cascade.
    const pulse = document.createElementNS(NS, 'circle');
    pulse.setAttribute('class', 'node__pulse');
    pulse.setAttribute('r', r * 1.6);

    // Static glow. An SVG blur filter per marker is far too expensive to
    // composite every frame; flat fill at low alpha reads the same here.
    const halo = document.createElementNS(NS, 'circle');
    halo.setAttribute('class', 'node__halo');
    halo.setAttribute('r', r * 1.9);

    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('class', 'node__dot');
    dot.setAttribute('r', r);

    // Generous invisible hit target — the visible dot can be 3px. This is
    // the ONLY element in the marker that takes pointer events; the halo
    // and pulse would otherwise swallow hovers meant for their neighbours.
    const hit = document.createElementNS(NS, 'circle');
    hit.setAttribute('class', 'node__hit');
    hit.setAttribute('r', Math.max(r + 7, 12));

    g.append(pulse, halo, dot, hit);
    gDots.append(g);

    g.addEventListener('pointerenter', e => onHover?.(site, e));
    g.addEventListener('pointerleave', () => onLeave?.(site));
    g.addEventListener('click', e => { e.stopPropagation(); onSelect?.(site); });
    g.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect?.(site); }
    });
    g.addEventListener('focus', e => onHover?.(site, e));
    g.addEventListener('blur', () => onLeave?.(site));

    nodes.set(site.id, { site, root: g, dot, halo, pulse, hit, r, baseR: r });
  });

  /* ── position pass ───────────────────────────────────────────────────
     Runs on every zoom frame, so it does the cheap thing only: move each
     marker and toggle a class. Labels are deliberately NOT laid out here. */
  /* Marker geometry is stored at reference size and rewritten only when the
     viewport scale actually changes — not every zoom frame. */
  let appliedScale = null;
  function rescale() {
    const k = map.uiScale;
    if (k === appliedScale) return;
    appliedScale = k;
    for (const n of nodes.values()) {
      n.r = n.baseR * k;
      n.dot.setAttribute('r', n.r.toFixed(2));
      n.halo.setAttribute('r', (n.r * 1.9).toFixed(2));
      n.pulse.setAttribute('r', (n.r * 1.6).toFixed(2));
    }
  }

  function position() {
    rescale();
    const shown = new Set(visible.map(s => s.id));
    const live = [];

    for (const [id, n] of nodes) {
      const on = shown.has(id) && map.isVisible([n.site.lng, n.site.lat]);
      n.root.classList.toggle('is-off', !on);
      if (!on) continue;
      const p = map.project([n.site.lng, n.site.lat]);
      n.root.setAttribute('transform', `translate(${p[0].toFixed(1)},${p[1].toFixed(1)})`);
      live.push({ x: p[0], y: p[1], n });
    }

    sizeHitTargets(live);
  }

  /* Two sites 120km apart are ~3px apart on a world map. With a fixed
     generous hit radius their targets overlap completely and whichever is
     drawn last steals every hover — the other site becomes permanently
     unreachable, silently.

     The fix is to cap each hit target at half the distance to its nearest
     neighbour, so no two ever overlap and every site stays individually
     reachable at every zoom. Dots keep their true coordinates: displacing
     them would be the other common fix, but on a hardware map a marker that
     isn't where the hardware is, is a lie. Zooming in grows the targets back.

     Quadtree rather than O(n²) so this stays cheap on a real fleet. */
  function sizeHitTargets(live) {
    if (!live.length) return;
    const tree = d3.quadtree().x(d => d.x).y(d => d.y).addAll(live);

    for (const d of live) {
      tree.remove(d);
      const near = tree.find(d.x, d.y);
      tree.add(d);

      const base = Math.max(d.n.r + 7, 12);
      const gap = near ? Math.hypot(near.x - d.x, near.y - d.y) / 2 : Infinity;
      d.n.hit.setAttribute('r', Math.max(4, Math.min(base, gap)).toFixed(1));
    }
  }

  /* ── label pass ──────────────────────────────────────────────────────
     Expensive (measure + collision), so it runs only on a settled view,
     never mid-drag. Labels popping in after the gesture reads as the map
     resolving; labels reflowing during it reads as jitter. */
  function relabel() {
    const { width, height } = map.size;
    const shown = new Set(visible.map(s => s.id));

    const items = [];
    for (const [id, n] of nodes) {
      if (!shown.has(id) || !map.isVisible([n.site.lng, n.site.lat])) continue;
      const p = map.project([n.site.lng, n.site.lat]);
      items.push({
        id, x: p[0], y: p[1], r: n.r,
        text: readField(n.site, ENCODING.labelBy),
        weight: readField(n.site, ENCODING.sizeBy.field) || 0,
      });
    }

    const placed = layoutLabels(items, {
      font: LABEL_FONT,
      lineHeight: 11,
      bounds: { w: width, h: height },
      obstacles,
      max: map.isNarrow ? VIEW.maxLabelsNarrow : VIEW.maxLabels,
    });

    gLabels.textContent = '';
    for (const p of placed) {
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('class', 'label');
      t.setAttribute('x', p.x.toFixed(1));
      t.setAttribute('y', p.y.toFixed(1));
      t.setAttribute('text-anchor', p.anchor);
      t.textContent = p.text;
      if (selected && p.id === selected.id) t.classList.add('is-selected');
      gLabels.append(t);
    }
  }

  return {
    position,
    relabel,
    refresh() { position(); relabel(); },

    setVisible(list) { visible = list; position(); relabel(); },

    /* Rects (in screen space) that labels must not collide with — the HUD
       panels. Without this, labels happily place themselves underneath the
       legend and stat row, where they are invisible but still "placed",
       which blocks the slot for a label that could have been readable. */
    setObstacles(rects) { obstacles = rects; },

    setSelected(site) {
      selected = site;
      // Labels dim with their dots — otherwise the unselected names stay at
      // full brightness over faded markers and out-shout the selection.
      gLabels.classList.toggle('is-focused', !!site);
      for (const [id, n] of nodes) {
        n.root.classList.toggle('is-selected', !!site && id === site.id);
        n.root.classList.toggle('is-dimmed', !!site && id !== site.id);
      }
      relabel();
    },

    sizeScale,
    /* Current on-screen radius, including the viewport scale. The FX bloom
       reads this so the glow is sized FROM the marker; deriving it
       separately let the "core" grow to 2.4× the dot, which blew out around
       it and made the marker read as a hollow ring. */
    radiusOf: id => nodes.get(id)?.r ?? 4,
    nodeCount: () => nodes.size,
  };
}
