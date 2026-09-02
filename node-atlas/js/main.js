/* ═══════════════════════════════════════════════════════════════════════
   MAIN — boot and wiring.
   ═══════════════════════════════════════════════════════════════════════ */

import { SITES } from './data.js';
import { ATLAS_NAME_MAP, PROJECTIONS } from './config.js';
import { loadGeo, auditNames } from './geo.js';
import { createMap } from './map.js';
import { createOverlay } from './overlay.js';
import { createUI } from './ui.js';
import { createState } from './state.js';
import { createFx } from './fx.js';

const canvas = document.getElementById('basemap');
const fxCanvas = document.getElementById('fx');
const svg = document.getElementById('overlay');
const veil = document.getElementById('veil');

let state = null;

/* Markers must follow the basemap on every zoom frame, but the label
   solver is far too expensive to run mid-gesture — it re-measures and
   re-collides everything. Cheap position pass during the drag, full
   relabel once the view settles. */
const map = createMap(canvas, {
  onViewChange: m => (m.isInteracting ? overlay.position() : overlay.refresh()),
});

const overlay = createOverlay(svg, map, SITES, {
  onHover: (site, ev) => { if (!map.isInteracting) ui.showTooltip(site, ev); },
  onLeave: () => ui.hideTooltip(),
  onSelect: site => state.select(site),
});

const ui = createUI(SITES, {
  onFilter: f => state.setFilter(f),
  onClose: () => state.deselect(),
  onProjection: async key => {
    await map.setProjection(key);
    overlay.setObstacles(ui.obstacles());
    overlay.refresh();
    document.querySelector('.foot__note').textContent =
      `${PROJECTIONS[key].label} projection · Natural Earth 1:50m`;
  },
});

/* The FX canvas repaints every frame; the basemap does not. That split is
   what lets the basemap stay expensive (hillshade, 50m coastlines) while
   bloom and arc traffic still run at 60fps. */
const fx = createFx(fxCanvas, map, {
  getSites: () => state.visible(),
  getLinks: () => state.links,
  getFocus: () => state.selected,
  getRadius: id => overlay.radiusOf(id),
});

map.resize();
map.attachZoom(canvas);

state = createState(SITES, map, overlay, ui);

/* ── input ────────────────────────────────────────────────────────────*/

// globe.gl-era lesson that applies just as well here: a drag that ends on
// empty ocean still fires a click. Treat >8px of travel as a drag and
// swallow the click so panning can't dismiss the detail card.
let downX = 0, downY = 0;
canvas.addEventListener('pointerdown', e => { downX = e.clientX; downY = e.clientY; });
canvas.addEventListener('click', e => {
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) return;
  state.deselect();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') state.deselect();
});

window.addEventListener('resize', () => {
  map.resize();
  fx.resize();
  overlay.setObstacles(ui.obstacles());
  overlay.refresh();
});

// Stop burning frames on a tab nobody is looking at.
document.addEventListener('visibilitychange', () =>
  document.hidden ? fx.stop() : fx.start());

/* ── boot ─────────────────────────────────────────────────────────────*/
(async function boot() {
  const geo = await loadGeo();
  map.setGeo(geo);

  ui.renderFilters();
  ui.renderProjections();
  state.syncChrome();
  overlay.setObstacles(ui.obstacles());
  overlay.refresh();

  veil.classList.add('is-gone');
  document.body.classList.add('is-live');
  fx.start();

  await geo.ready;
  map.render();
  overlay.refresh();
  auditNames(geo, SITES, ATLAS_NAME_MAP);

  window.__atlas = { map, overlay, ui, state, geo, sites: SITES };   // test hook
})();
