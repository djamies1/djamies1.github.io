/* ═══════════════════════════════════════════════════════════════════════
   CONFIG — the port surface.

   To use this map with a real fleet you should only ever need to touch
   this file and `data.js`. Everything downstream reads from here.
   ═══════════════════════════════════════════════════════════════════════ */

/* ── Which fields drive the visuals ─────────────────────────────────────
   `field` accepts dotted paths ('metrics.capacityGbps') resolved by
   `readField()` in data.js. */
export const ENCODING = {
  // Radius is sqrt-scaled so AREA is proportional to value. Never map a
  // metric to radius linearly — it exaggerates large values quadratically.
  sizeBy: {
    field: 'metrics.capacityGbps',
    scale: 'sqrt',
    // Keep the top of this range tight. Large dots turn the map into a
    // bubble chart: the markers start competing with the cartography
    // instead of sitting on it, and in dense regions their glows merge into
    // one blob. Small dots + a legend read as precision.
    range: [2.6, 8.5],         // px radius at zoom 1
  },
  colorBy: {
    field: 'status',
    domain: ['ACTIVE', 'DEGRADED', 'MAINTENANCE', 'PLANNED'],
  },
  labelBy: 'city',
  groupBy: 'region',
  idBy: 'id',
};

/* ── Status vocabulary ──────────────────────────────────────────────────
   Kept to four. Beyond ~4 categorical colours a map stops being readable
   and the legend starts doing the work the map should be doing. */
export const STATUS = {
  ACTIVE:      { label: 'Active',      color: '#22D3EE', glow: true,  pulse: true  },
  DEGRADED:    { label: 'Degraded',    color: '#F5A524', glow: true,  pulse: true  },
  MAINTENANCE: { label: 'Maintenance', color: '#A78BFA', glow: true,  pulse: false },
  PLANNED:     { label: 'Planned',     color: '#64809E', glow: false, pulse: false, hollow: true },
};

/* ── Projections ────────────────────────────────────────────────────────
   Equal Earth is the default deliberately: it is equal-area (a site in
   Norway and a site in Kenya read at the same visual weight) and its
   continental proportions are correct, unlike Web Mercator. */
export const PROJECTIONS = {
  equalEarth:   { label: 'Equal Earth',      make: () => d3.geoEqualEarth(),          kind: 'flat' },
  naturalEarth: { label: 'Natural Earth II', make: () => d3.geoNaturalEarth1(),       kind: 'flat' },
  robinson:     { label: 'Robinson',         make: () => d3.geoRobinson(),            kind: 'flat' },
  orthographic: { label: 'Globe',            make: () => d3.geoOrthographic().clipAngle(90), kind: 'globe' },
};
export const DEFAULT_PROJECTION = 'equalEarth';

/* ── Cartographic style ─────────────────────────────────────────────────
   Canvas can't read CSS custom properties, so the palette lives here and
   styles.css mirrors the same values for the DOM chrome. One source of
   truth per surface; keep them in sync when restyling. */
export const THEME = {
  oceanInner:   '#0B1728',   // radial gradient centre
  oceanOuter:   '#040810',   // …and rim. A flat ocean is the #1 tell of a
                             // dashboard map; depth costs 4 lines of code.
  land:         '#101D33',
  landRim:      '#16273F',

  // Hillshade bands, painted lightest → darkest. On a DARK basemap these
  // are HIGHLIGHTS composited with 'screen', not multiply shadows — see
  // the note in map.js.
  shade:        '#5E96CE',
  shadeAlpha:   [0.10, 0.13, 0.17],

  borderInner:  'rgba(120, 168, 214, 0.15)',   // country ↔ country
  coast:        'rgba(94, 214, 235, 0.34)',    // land ↔ ocean
  coastGlow:    'rgba(34, 211, 238, 0.055)',   // wide bloom pass
  coastMid:     'rgba(34, 211, 238, 0.10)',    // narrow bloom pass

  graticuleFine:   'rgba(120, 168, 214, 0.052)',   // 10°
  graticuleCoarse: 'rgba(120, 168, 214, 0.088)',   // 30°
  graticuleAxis:   'rgba(120, 168, 214, 0.15)',    // equator + prime meridian
  sphereEdge:      'rgba(94, 214, 235, 0.22)',

  link:            'rgba(94, 214, 235, 0.20)',     // ambient topology
  linkLit:         'rgba(34, 211, 238, 0.62)',     // links touching the selection

  highlightFill:   'rgba(34, 211, 238, 0.09)',     // selected country
  highlightStroke: 'rgba(34, 211, 238, 0.45)',
};

/* ── The map frame ──────────────────────────────────────────────────────
   Flat projections are fitted and clipped to this latitude band rather than
   to the full sphere. Two reasons, both cartographic:

     · Antarctica occupies roughly the bottom third of an un-clipped world
       map and holds no fleet. Cutting it lets every other continent render
       ~35% larger in the same viewport.
     · Equal Earth is pseudocylindrical — its parallels are straight — so a
       latitude clip produces clean horizontal top and bottom edges and
       curved sides. It reads as a deliberate atlas plate, not a crop.

   Widen `south` if you ever plot Antarctic sites. */
export const FRAME = { north: 84, south: -58, step: 2 };

/* ── Interaction ────────────────────────────────────────────────────────*/
export const VIEW = {
  padding: 30,             // px inset when fitting the frame to the viewport
  paddingNarrow: 10,       // …below `narrowWidth`, where every pixel counts
  narrowWidth: 760,

  /* Markers are sized in screen pixels, so a dot tuned for a 1600px-wide
     map is enormous on a 390px one — the fleet ends up swamping the
     cartography it is supposed to sit on. Scale marker geometry with the
     viewport, floored so dots never vanish. */
  markerScale: { refWidth: 1280, min: 0.58, max: 1 },

  /* Label budget. The solver already refuses to overlap, but on a small
     viewport the map occupies a fraction of the screen while the empty
     space around it is still "free" — so the solver happily places 20
     labels in the margins around a postage-stamp map. Cap the count and
     the biggest sites win. */
  maxLabels: 40,
  maxLabelsNarrow: 9,
  zoomExtent: [1, 14],
  // Above this zoom factor the settled render swaps 110m → 50m geometry.
  detailThreshold: 1.7,
  // Relief is 1:50m data — it reads as terrain at world scale and as
  // polygon blobs past ~2.5×. Fade it out instead of letting it degrade.
  hillshadeFade: { fadeFrom: 2.2, fadeTo: 4.5 },
  settleDelay: 130,        // ms of quiet before the crisp re-render
  maxPixelRatio: 1.75,     // single biggest GPU saving on high-DPI laptops
};

/* ── Regions ────────────────────────────────────────────────────────────
   Hand-tuned framings, not computed centroids. APAC's arithmetic centroid
   lands in the wrong ocean because the region straddles the antimeridian,
   and EMEA's spans Tromsø→Cape Town so its centroid frames nothing useful. */
export const REGIONS = {
  AMERICAS: { label: 'Americas', center: [-88, 14],  scale: 2.6 },
  EMEA:     { label: 'EMEA',     center: [18, 30],   scale: 2.7 },
  APAC:     { label: 'APAC',     center: [122, 8],   scale: 2.6 },
};
export const REGION_LIST = ['AMERICAS', 'EMEA', 'APAC'];

/* Display name → world-atlas `properties.name`, only where they differ. */
export const ATLAS_NAME_MAP = {
  'United States': 'United States of America',
  'South Korea':   'South Korea',
  'Czechia':       'Czechia',
};
