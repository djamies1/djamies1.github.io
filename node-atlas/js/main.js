/* ═══════════════════════════════════════════════════════════════════════
   MAIN — boot sequence.
   ═══════════════════════════════════════════════════════════════════════ */

import { SITES } from './data.js';
import { ATLAS_NAME_MAP } from './config.js';
import { loadGeo, auditNames } from './geo.js';
import { createMap } from './map.js';

const canvas = document.getElementById('basemap');
const veil = document.getElementById('veil');

const map = createMap(canvas);
map.resize();
map.attachZoom(canvas);

window.addEventListener('resize', () => map.resize());

(async function boot() {
  const geo = await loadGeo();
  map.setGeo(geo);
  veil.classList.add('is-gone');

  // The 50m tier and hillshade arrive behind the first paint; re-render
  // once so the settled view picks them up.
  await geo.ready;
  map.render();
  auditNames(geo, SITES, ATLAS_NAME_MAP);

  window.__atlas = { map, geo, sites: SITES };   // test hook
})();
