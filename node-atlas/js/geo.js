/* ═══════════════════════════════════════════════════════════════════════
   GEO — loads the vendored Natural Earth geometry and prepares the meshes
   the renderer draws.

   Everything here is fetched from ./data/ on the same origin. No CDN, no
   tile server, no API key: once the page has loaded it makes zero network
   requests, which is the whole reason this design was chosen over a vector
   basemap.
   ═══════════════════════════════════════════════════════════════════════ */

const BASE = new URL('../data/', import.meta.url);

async function loadJSON(name) {
  const res = await fetch(new URL(name, BASE));
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  return res.json();
}

/* Split a countries TopoJSON into the three meshes we draw separately.

   Coastline and internal borders MUST be separate meshes. A single
   `topojson.mesh(topo, countries)` strokes every shared border twice — once
   from each neighbour — which reads as a muddy double-weight line and is
   the most common way a d3 map looks cheap. The a===b / a!==b filters below
   are what keep the line hierarchy clean. */
function buildTier(topo) {
  const countries = topo.objects.countries;
  return {
    land:     topojson.feature(topo, topo.objects.land),
    features: topojson.feature(topo, countries).features,
    coast:    topojson.mesh(topo, countries, (a, b) => a === b),   // land ↔ ocean
    borders:  topojson.mesh(topo, countries, (a, b) => a !== b),   // country ↔ country
  };
}

export async function loadGeo() {
  // 110m first so the map can paint as early as possible; the heavier 50m
  // tier and the hillshade stream in behind it.
  const coarseTopo = await loadJSON('countries-110m.json');
  const coarse = buildTier(coarseTopo);

  const geo = {
    coarse,
    fine: null,
    hillshade: null,
    byName: indexByName(coarse.features),
  };

  // Deliberately not awaited by the caller's critical path.
  geo.ready = Promise.all([
    loadJSON('countries-50m.json')
      .then(t => { geo.fine = buildTier(t); geo.byName = indexByName(geo.fine.features); })
      .catch(err => console.warn('[geo] 50m tier unavailable, staying at 110m:', err.message)),
    loadJSON('hillshade.json')
      .then(h => { geo.hillshade = h.features; })
      .catch(err => console.warn('[geo] hillshade unavailable, land stays flat:', err.message)),
  ]);

  return geo;
}

function indexByName(features) {
  const m = new Map();
  for (const f of features) if (f.properties?.name) m.set(f.properties.name, f);
  return m;
}

/* Warn loudly at boot if a dataset country can't be matched to the atlas —
   a silent miss means the country-highlight layer just quietly does nothing. */
export function auditNames(geo, sites, nameMap) {
  const missing = new Set();
  for (const s of sites) {
    const key = nameMap[s.country] || s.country;
    if (!geo.byName.has(key)) missing.add(`${s.country} → ${key}`);
  }
  if (missing.size) {
    console.warn('[geo] no atlas polygon for:', [...missing].join(', '),
      '\n       add an entry to ATLAS_NAME_MAP in config.js');
  }
  return [...missing];
}
