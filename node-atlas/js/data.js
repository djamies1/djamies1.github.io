/* ═══════════════════════════════════════════════════════════════════════
   DUMMY DATA — fictional hardware fleet.

   ⚠️  Every record below is invented. The cities are real (you need real
   coordinates for the map to mean anything) but no hardware described here
   exists at any of them. This repo is PUBLIC — if you wire in a real fleet,
   do it in a private codebase and never push the result back here.

   Schema is deliberately generic: `id`, a location, a status, and a bag of
   `metrics`. Which of those drive size/colour/labels is declared in
   config.js, so swapping in a real dataset means editing this file and the
   ENCODING block — nothing else.
   ═══════════════════════════════════════════════════════════════════════ */

export const SITES = [
  // ── AMERICAS ─────────────────────────────────────────────────────────
  { id: 'NA-PDX-01', name: 'Columbia North',   city: 'Umatilla',      country: 'United States', region: 'AMERICAS', lat: 45.918,  lng: -119.289, status: 'ACTIVE',      metrics: { capacityGbps: 340, units: 24, uptime: 99.98, peers: 12 }, tags: ['anchor', 'fiber-dual'], commissioned: '2024-03' },
  { id: 'NA-PDX-02', name: 'Gorge Relay',      city: 'Goldendale',    country: 'United States', region: 'AMERICAS', lat: 45.820,  lng: -120.822, status: 'ACTIVE',      metrics: { capacityGbps: 210, units: 16, uptime: 99.95, peers: 8  }, tags: ['fiber-dual'],           commissioned: '2024-05' },
  { id: 'NA-DFW-01', name: 'Llano Node',       city: 'Amarillo',      country: 'United States', region: 'AMERICAS', lat: 35.199,  lng: -101.845, status: 'ACTIVE',      metrics: { capacityGbps: 180, units: 14, uptime: 99.91, peers: 7  }, tags: [],                       commissioned: '2024-08' },
  { id: 'NA-ATL-01', name: 'Cumberland',       city: 'Woodbine',      country: 'United States', region: 'AMERICAS', lat: 30.965,  lng: -81.725,  status: 'DEGRADED',    metrics: { capacityGbps: 155, units: 12, uptime: 97.40, peers: 6  }, tags: ['storm-hardened'],       commissioned: '2024-09' },
  { id: 'NA-IAD-01', name: 'Piedmont East',    city: 'Manassas',      country: 'United States', region: 'AMERICAS', lat: 38.751,  lng: -77.475,  status: 'ACTIVE',      metrics: { capacityGbps: 400, units: 30, uptime: 99.99, peers: 16 }, tags: ['anchor', 'ix-peering'], commissioned: '2023-11' },
  { id: 'NA-DEN-01', name: 'Front Range',      city: 'Pueblo',        country: 'United States', region: 'AMERICAS', lat: 38.254,  lng: -104.609, status: 'ACTIVE',      metrics: { capacityGbps: 165, units: 12, uptime: 99.88, peers: 6  }, tags: [],                       commissioned: '2025-02' },
  { id: 'NA-PHX-01', name: 'Sonoran',          city: 'Casa Grande',   country: 'United States', region: 'AMERICAS', lat: 32.879,  lng: -111.757, status: 'MAINTENANCE', metrics: { capacityGbps: 145, units: 11, uptime: 99.20, peers: 5  }, tags: ['thermal-derate'],       commissioned: '2025-01' },
  { id: 'NA-HNL-01', name: 'Mid-Pacific',      city: 'Waimea',        country: 'United States', region: 'AMERICAS', lat: 20.023,  lng: -155.669, status: 'PLANNED',     metrics: { capacityGbps: 90,  units: 6,  uptime: 0,     peers: 0  }, tags: ['infill'],               commissioned: '2027-Q1' },
  { id: 'NA-YVR-01', name: 'Thompson Valley',  city: 'Kamloops',      country: 'Canada',        region: 'AMERICAS', lat: 50.676,  lng: -120.341, status: 'ACTIVE',      metrics: { capacityGbps: 130, units: 10, uptime: 99.93, peers: 5  }, tags: ['dry-belt'],             commissioned: '2025-03' },
  { id: 'NA-YWG-01', name: 'Prairie Cross',    city: 'Winnipeg',      country: 'Canada',        region: 'AMERICAS', lat: 49.895,  lng: -97.138,  status: 'PLANNED',     metrics: { capacityGbps: 110, units: 8,  uptime: 0,     peers: 0  }, tags: ['infill'],               commissioned: '2027-Q3' },
  { id: 'NA-YQB-01', name: 'Laurentide',       city: 'Québec City',   country: 'Canada',        region: 'AMERICAS', lat: 46.814,  lng: -71.208,  status: 'ACTIVE',      metrics: { capacityGbps: 120, units: 9,  uptime: 99.86, peers: 5  }, tags: [],                       commissioned: '2025-06' },
  { id: 'LA-MEX-01', name: 'Bajío Plateau',    city: 'Querétaro',     country: 'Mexico',        region: 'AMERICAS', lat: 20.588,  lng: -100.390, status: 'ACTIVE',      metrics: { capacityGbps: 175, units: 13, uptime: 99.82, peers: 7  }, tags: ['dc-adjacent'],          commissioned: '2025-04' },
  { id: 'LA-BOG-01', name: 'Andes North',      city: 'Bogotá',        country: 'Colombia',      region: 'AMERICAS', lat: 4.711,   lng: -74.072,  status: 'ACTIVE',      metrics: { capacityGbps: 125, units: 9,  uptime: 99.71, peers: 5  }, tags: ['high-altitude'],        commissioned: '2025-08' },
  { id: 'LA-FOR-01', name: 'Atlantic Landing', city: 'Fortaleza',     country: 'Brazil',        region: 'AMERICAS', lat: -3.732,  lng: -38.527,  status: 'ACTIVE',      metrics: { capacityGbps: 260, units: 19, uptime: 99.94, peers: 11 }, tags: ['anchor', 'cable-landing'], commissioned: '2024-12' },
  { id: 'LA-BSB-01', name: 'Planalto',         city: 'Brasília',      country: 'Brazil',        region: 'AMERICAS', lat: -15.794, lng: -47.882,  status: 'PLANNED',     metrics: { capacityGbps: 140, units: 10, uptime: 0,     peers: 0  }, tags: [],                       commissioned: '2027-Q2' },
  { id: 'LA-SCL-01', name: 'Southern Cone',    city: 'Colina',        country: 'Chile',         region: 'AMERICAS', lat: -33.204, lng: -70.675,  status: 'ACTIVE',      metrics: { capacityGbps: 150, units: 11, uptime: 99.90, peers: 6  }, tags: ['low-rain-fade'],        commissioned: '2025-05' },
  { id: 'LA-NQN-01', name: 'Patagonia Gate',   city: 'Neuquén',       country: 'Argentina',     region: 'AMERICAS', lat: -38.952, lng: -68.059,  status: 'PLANNED',     metrics: { capacityGbps: 95,  units: 7,  uptime: 0,     peers: 0  }, tags: ['remote'],               commissioned: '2028-Q1' },

  // ── EMEA ─────────────────────────────────────────────────────────────
  { id: 'EU-LON-01', name: 'Lizard Point',     city: 'Helston',       country: 'United Kingdom', region: 'EMEA', lat: 50.048,  lng: -5.181,  status: 'ACTIVE',      metrics: { capacityGbps: 290, units: 21, uptime: 99.96, peers: 13 }, tags: ['anchor', 'heritage-site'], commissioned: '2024-06' },
  { id: 'EU-DUB-01', name: 'Meath Campus',     city: 'Clonee',        country: 'Ireland',        region: 'EMEA', lat: 53.414,  lng: -6.444,  status: 'ACTIVE',      metrics: { capacityGbps: 245, units: 18, uptime: 99.97, peers: 10 }, tags: ['dc-adjacent'],             commissioned: '2024-07' },
  { id: 'EU-PAR-01', name: 'Beauce Plain',     city: 'Chartres',      country: 'France',         region: 'EMEA', lat: 48.456,  lng: 1.484,   status: 'ACTIVE',      metrics: { capacityGbps: 200, units: 15, uptime: 99.89, peers: 8  }, tags: [],                          commissioned: '2025-01' },
  { id: 'EU-FRA-01', name: 'Hessen Central',   city: 'Fulda',         country: 'Germany',        region: 'EMEA', lat: 50.555,  lng: 9.681,   status: 'ACTIVE',      metrics: { capacityGbps: 310, units: 23, uptime: 99.98, peers: 14 }, tags: ['anchor', 'ix-peering'],    commissioned: '2024-04' },
  { id: 'EU-MAD-01', name: 'Meseta Sur',       city: 'Cáceres',       country: 'Spain',          region: 'EMEA', lat: 39.476,  lng: -6.371,  status: 'DEGRADED',    metrics: { capacityGbps: 160, units: 12, uptime: 96.80, peers: 6  }, tags: ['thermal-derate'],          commissioned: '2025-03' },
  { id: 'EU-MIL-01', name: 'Po Valley',        city: 'Piacenza',      country: 'Italy',          region: 'EMEA', lat: 45.052,  lng: 9.693,   status: 'ACTIVE',      metrics: { capacityGbps: 185, units: 14, uptime: 99.84, peers: 7  }, tags: [],                          commissioned: '2025-05' },
  { id: 'EU-STO-01', name: 'Norrland',         city: 'Luleå',         country: 'Sweden',         region: 'EMEA', lat: 65.584,  lng: 22.157,  status: 'ACTIVE',      metrics: { capacityGbps: 170, units: 13, uptime: 99.92, peers: 6  }, tags: ['free-cooling'],            commissioned: '2025-02' },
  { id: 'EU-OSL-01', name: 'Arctic Reach',     city: 'Tromsø',        country: 'Norway',         region: 'EMEA', lat: 69.649,  lng: 18.956,  status: 'ACTIVE',      metrics: { capacityGbps: 205, units: 15, uptime: 99.87, peers: 8  }, tags: ['polar-pass'],              commissioned: '2024-10' },
  { id: 'EU-WAW-01', name: 'Mazovia',          city: 'Płock',         country: 'Poland',         region: 'EMEA', lat: 52.546,  lng: 19.706,  status: 'MAINTENANCE', metrics: { capacityGbps: 135, units: 10, uptime: 98.90, peers: 5  }, tags: [],                          commissioned: '2025-07' },
  { id: 'EU-IST-01', name: 'Anatolia West',    city: 'Eskişehir',     country: 'Turkey',         region: 'EMEA', lat: 39.776,  lng: 30.520,  status: 'PLANNED',     metrics: { capacityGbps: 150, units: 11, uptime: 0,     peers: 0  }, tags: [],                          commissioned: '2027-Q1' },
  { id: 'ME-DXB-01', name: 'Gulf Cross',       city: 'Al Ain',        country: 'United Arab Emirates', region: 'EMEA', lat: 24.208, lng: 55.745, status: 'ACTIVE', metrics: { capacityGbps: 230, units: 17, uptime: 99.90, peers: 10 }, tags: ['anchor'],                  commissioned: '2025-04' },
  { id: 'ME-RUH-01', name: 'Najd Plateau',     city: 'Buraydah',      country: 'Saudi Arabia',   region: 'EMEA', lat: 26.326,  lng: 43.975,  status: 'PLANNED',     metrics: { capacityGbps: 165, units: 12, uptime: 0,     peers: 0  }, tags: [],                          commissioned: '2027-Q2' },
  { id: 'AF-LOS-01', name: 'Bight Landing',    city: 'Lagos',         country: 'Nigeria',        region: 'EMEA', lat: 6.524,   lng: 3.379,   status: 'ACTIVE',      metrics: { capacityGbps: 145, units: 11, uptime: 99.55, peers: 6  }, tags: ['cable-landing'],           commissioned: '2025-09' },
  { id: 'AF-NBO-01', name: 'Rift Valley',      city: 'Nakuru',        country: 'Kenya',          region: 'EMEA', lat: -0.303,  lng: 36.080,  status: 'ACTIVE',      metrics: { capacityGbps: 120, units: 9,  uptime: 99.60, peers: 5  }, tags: ['equatorial'],              commissioned: '2025-10' },
  { id: 'AF-CPT-01', name: 'Cape Reach',       city: 'Cape Town',     country: 'South Africa',   region: 'EMEA', lat: -33.925, lng: 18.424,  status: 'ACTIVE',      metrics: { capacityGbps: 195, units: 14, uptime: 99.81, peers: 8  }, tags: ['anchor', 'cable-landing'], commissioned: '2025-06' },
  { id: 'AF-ACC-01', name: 'Guinea Coast',     city: 'Accra',         country: 'Ghana',          region: 'EMEA', lat: 5.604,   lng: -0.187,  status: 'PLANNED',     metrics: { capacityGbps: 105, units: 8,  uptime: 0,     peers: 0  }, tags: [],                          commissioned: '2027-Q4' },

  // ── APAC ─────────────────────────────────────────────────────────────
  { id: 'AP-TYO-01', name: 'Kantō East',       city: 'Ibaraki',       country: 'Japan',          region: 'APAC', lat: 36.341,  lng: 140.447, status: 'ACTIVE',      metrics: { capacityGbps: 315, units: 23, uptime: 99.97, peers: 14 }, tags: ['anchor', 'ix-peering'],    commissioned: '2024-08' },
  { id: 'AP-OSA-01', name: 'Kansai South',     city: 'Wakayama',      country: 'Japan',          region: 'APAC', lat: 34.226,  lng: 135.167, status: 'ACTIVE',      metrics: { capacityGbps: 190, units: 14, uptime: 99.93, peers: 7  }, tags: ['seismic-iso'],             commissioned: '2025-01' },
  { id: 'AP-SEL-01', name: 'Honam',            city: 'Gwangju',       country: 'South Korea',    region: 'APAC', lat: 35.160,  lng: 126.851, status: 'ACTIVE',      metrics: { capacityGbps: 225, units: 17, uptime: 99.95, peers: 9  }, tags: [],                          commissioned: '2025-02' },
  { id: 'AP-SIN-01', name: 'Malacca Gate',     city: 'Singapore',     country: 'Singapore',      region: 'APAC', lat: 1.352,   lng: 103.820, status: 'ACTIVE',      metrics: { capacityGbps: 380, units: 28, uptime: 99.99, peers: 18 }, tags: ['anchor', 'cable-landing'], commissioned: '2024-02' },
  { id: 'AP-KUL-01', name: 'Selangor',         city: 'Kuala Lumpur',  country: 'Malaysia',       region: 'APAC', lat: 3.139,   lng: 101.687, status: 'DEGRADED',    metrics: { capacityGbps: 165, units: 12, uptime: 97.10, peers: 6  }, tags: ['rain-fade'],               commissioned: '2025-07' },
  { id: 'AP-JKT-01', name: 'Java West',        city: 'Bandung',       country: 'Indonesia',      region: 'APAC', lat: -6.917,  lng: 107.619, status: 'ACTIVE',      metrics: { capacityGbps: 155, units: 11, uptime: 99.62, peers: 6  }, tags: [],                          commissioned: '2025-08' },
  { id: 'AP-BOM-01', name: 'Deccan West',      city: 'Pune',          country: 'India',          region: 'APAC', lat: 18.520,  lng: 73.857,  status: 'ACTIVE',      metrics: { capacityGbps: 270, units: 20, uptime: 99.88, peers: 11 }, tags: ['anchor'],                  commissioned: '2024-11' },
  { id: 'AP-MAA-01', name: 'Coromandel',       city: 'Chennai',       country: 'India',          region: 'APAC', lat: 13.083,  lng: 80.271,  status: 'ACTIVE',      metrics: { capacityGbps: 210, units: 16, uptime: 99.79, peers: 9  }, tags: ['cable-landing'],           commissioned: '2025-03' },
  { id: 'AP-DEL-01', name: 'Gangetic North',   city: 'Jaipur',        country: 'India',          region: 'APAC', lat: 26.912,  lng: 75.787,  status: 'MAINTENANCE', metrics: { capacityGbps: 175, units: 13, uptime: 98.40, peers: 7  }, tags: ['dust-mitigation'],         commissioned: '2025-05' },
  { id: 'AP-SYD-01', name: 'Illawarra',        city: 'Wollongong',    country: 'Australia',      region: 'APAC', lat: -34.425, lng: 150.893, status: 'ACTIVE',      metrics: { capacityGbps: 240, units: 18, uptime: 99.94, peers: 10 }, tags: ['anchor'],                  commissioned: '2024-09' },
  { id: 'AP-PER-01', name: 'Swan Reach',       city: 'Perth',         country: 'Australia',      region: 'APAC', lat: -31.953, lng: 115.857, status: 'ACTIVE',      metrics: { capacityGbps: 160, units: 12, uptime: 99.85, peers: 6  }, tags: ['cable-landing'],           commissioned: '2025-04' },
  { id: 'AP-ASP-01', name: 'Central Desert',   city: 'Alice Springs', country: 'Australia',      region: 'APAC', lat: -23.698, lng: 133.881, status: 'PLANNED',     metrics: { capacityGbps: 100, units: 7,  uptime: 0,     peers: 0  }, tags: ['remote', 'infill'],        commissioned: '2027-Q3' },
  { id: 'AP-AKL-01', name: 'Waikato',          city: 'Hamilton',      country: 'New Zealand',    region: 'APAC', lat: -37.787, lng: 175.279, status: 'ACTIVE',      metrics: { capacityGbps: 115, units: 9,  uptime: 99.83, peers: 5  }, tags: [],                          commissioned: '2025-11' },
  { id: 'AP-MNL-01', name: 'Luzon Central',    city: 'Clark',         country: 'Philippines',    region: 'APAC', lat: 15.186,  lng: 120.560, status: 'PLANNED',     metrics: { capacityGbps: 130, units: 10, uptime: 0,     peers: 0  }, tags: [],                          commissioned: '2027-Q2' },
  { id: 'AP-BKK-01', name: 'Chao Phraya',      city: 'Nakhon Ratchasima', country: 'Thailand',   region: 'APAC', lat: 14.979, lng: 102.098, status: 'ACTIVE',      metrics: { capacityGbps: 140, units: 10, uptime: 99.70, peers: 6  }, tags: [],                          commissioned: '2025-09' },
];

/* ── Derived topology ───────────────────────────────────────────────────
   Links every live site to the nearest 'anchor' site in its own region, by
   great-circle distance. Derived rather than hand-listed so it stays
   correct as sites are added or retired.

   If your real fleet already has an explicit topology, replace this whole
   function with a lookup over that field — the arc layer only needs
   [{ from, to }] pairs of site objects. */
export function deriveLinks(sites) {
  const anchors = sites.filter(s => s.tags.includes('anchor') && s.status !== 'PLANNED');
  const links = [];

  for (const s of sites) {
    if (s.status === 'PLANNED' || s.tags.includes('anchor')) continue;
    const pool = anchors.filter(a => a.region === s.region);
    if (!pool.length) continue;

    // Great-circle distance, not Euclidean on lat/lng — the latter is wrong
    // by up to a factor of two at high latitudes and wraps badly near ±180°.
    let best = null, bestD = Infinity;
    for (const a of pool) {
      const d = haversine(s, a);
      if (d < bestD) { bestD = d; best = a; }
    }
    if (best) links.push({ from: s, to: best });
  }
  return links;
}

function haversine(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/* ── Field access ───────────────────────────────────────────────────────
   Resolves the dotted paths used by ENCODING ('metrics.capacityGbps'). */
export function readField(obj, path) {
  return path.split('.').reduce((v, k) => (v == null ? undefined : v[k]), obj);
}

/* Sites grouped by the country name the atlas knows them by. */
export function sitesByAtlasName(sites, nameMap) {
  const out = new Map();
  for (const s of sites) {
    const key = nameMap[s.country] || s.country;
    if (!out.has(key)) out.set(key, []);
    out.get(key).push(s);
  }
  return out;
}

export function statusCounts(sites) {
  const out = {};
  for (const s of sites) out[s.status] = (out[s.status] || 0) + 1;
  return out;
}
