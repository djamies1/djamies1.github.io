# node-atlas — Engineering Handoff

An art-directed **flat map** for plotting hardware (or any object) at fixed
locations: dark "mission-ops" cartography with vector shaded relief, collision-
resolved labels, derived topology arcs, status/region filters and a detail card.
Four projections including a globe, all from one renderer.

Written to be consumed by an engineer or AI assistant porting it into another
web app.

- **Live demo:** https://djamies1.github.io/node-atlas/
- **Source:** https://github.com/djamies1/djamies1.github.io/tree/main/node-atlas
- **Data:** 100% fictional. Cities are real (you need real coordinates); no
  hardware described exists at any of them. ⚠️ **This repo is public.** Wire a
  real fleet in only inside a private codebase.

## The one decision that shapes everything

**There are no map tiles.** The zoom ceiling is country level, so a vector
basemap (MapLibre + Protomaps/OSM) would mean carrying ~100 MB of `.pmtiles`
purely to draw coastlines. Instead the map is drawn directly from Natural Earth
geometry with d3-geo.

Consequences, all of them good for this use case:

| | |
|---|---|
| **Total weight** | ~1.5 MB, all committed to the repo |
| **Network** | **Zero requests after load.** No API keys, no tile server, no third party learns which locations you look at |
| **Art direction** | Every pixel is ours. Tile styles limit you to what the style spec exposes; this doesn't |
| **Cost** | No usage limits, nothing to bill, nothing to rate-limit |

The tradeoff: you cannot zoom to street level. If you ever need that, this is
the wrong architecture — switch to MapLibre + a self-hosted `.pmtiles` extract.

## Files

| File | Purpose |
|---|---|
| `index.html` | Shell: canvas + SVG + HUD containers, vendored script tags |
| `styles.css` | Design tokens, HUD chrome, marker/label/card styles, responsive, reduced-motion |
| `js/config.js` | **Port surface.** Encoding, status vocabulary, palette, projections, frame, regions |
| `js/data.js` | Site schema + 48 dummy sites, `deriveLinks()`, field helpers |
| `js/geo.js` | Loads vendored TopoJSON/hillshade, builds meshes, audits country names |
| `js/map.js` | Static canvas renderer: basemap layers, projection, zoom, globe rotation, camera |
| `js/fx.js` | **Per-frame canvas**: bloom, arc traffic, day/night terminator, limb glow |
| `js/labels.js` | Greedy label collision solver |
| `js/overlay.js` | SVG markers + labels, hit-target sizing |
| `js/ui.js` | Stat row, filters, projection picker, legend, tooltip, detail card |
| `js/state.js` | State machine + camera choreography |
| `js/main.js` | Boot and wiring |
| `shot.mjs` | Playwright verification driver (24 checks) |

## Stack

Vanilla ES modules, **no build step**. Three libraries vendored into `vendor/`
as UMD globals (`d3`, `topojson`, plus `d3-geo-projection` extending `d3`).
They are vendored rather than loaded from a CDN specifically to satisfy the
offline requirement — swapping them back to jsDelivr would silently reintroduce
external requests.

Vendored data in `data/`: `countries-110m.json` and `countries-50m.json`
(world-atlas@2, public domain), `hillshade.json`
([tinius/hillshade-json](https://github.com/tinius/hillshade-json), MIT, derived
from Natural Earth 1:50m shaded relief).

Run locally — ES modules and `fetch` mean `file://` will not work:

```
python -m http.server 8123      # from the repo root
# → http://localhost:8123/node-atlas/
node node-atlas/shot.mjs        # 24 checks + screenshots into _shots/
```

## Porting: the two files you edit

```js
// js/data.js — your fleet
{ id, name, city, country, region, lat, lng, status,
  metrics: { capacityGbps, units, uptime, peers },   // any shape you like
  tags: [], commissioned }

// js/config.js — point the visuals at your fields
export const ENCODING = {
  sizeBy:  { field: 'metrics.capacityGbps', scale: 'sqrt', range: [2.6, 8.5] },
  colorBy: { field: 'status', domain: [...] },
  labelBy: 'city',
  groupBy: 'region',
};
```

`field` accepts dotted paths, resolved by `readField()`. Rename `STATUS` keys to
your own vocabulary and the legend, filters, marker colours and card all follow.
`deriveLinks()` in `data.js` invents a topology from `anchor` tags — if your
fleet has a real one, replace that function; the arc layer only needs
`[{ from, to }]` pairs of site objects.

## Architecture decisions worth keeping

1. **Canvas basemap + SVG overlay, one shared projection.** `d3.geoPath()`
   renders to a canvas context *or* an SVG path string from the same projection,
   which is what makes this cheap. Basemap on canvas (reprojects on zoom, no DOM
   cost); markers and labels in SVG (CSS transitions, `:hover`, keyboard focus,
   real a11y semantics — all things you'd hand-roll against a canvas hit-test).

2. **Static basemap and per-frame FX are separate canvases.** This is what
   lets the basemap stay expensive. Hillshade, 50m coastlines and relief are
   painted once on settle; bloom, arc traffic and the terminator repaint at
   60fps on a second canvas above it. Trying to run both on one canvas means
   either dropping frames or dropping the relief.

   Stacking order is `basemap → fx → svg overlay → .atmos`. Markers are SVG
   *above* the bloom that belongs to them, which is what lets a marker stay
   a sharp, hit-testable, accessible DOM node while appearing to emit light.

3. **Everything luminous composites with `'lighter'` (additive).** That is
   the difference between light and paint: overlapping glows get brighter
   and shift toward white, as real light does, instead of averaging into a
   flat wash under normal alpha. Glows are pre-rendered radial-gradient
   sprites cached per colour+radius — building a gradient per marker per
   frame is the allocation churn that would cost you the frame budget.

4. **The map is clipped to a latitude band** (`FRAME`, −58…84), not the full
   sphere. Antarctica occupies about the bottom third of an unclipped world map
   and holds no fleet; cutting it renders every other continent ~35% larger in
   the same viewport. Equal Earth is pseudocylindrical (straight parallels), so
   the clip yields clean horizontal edges and curved sides — an atlas plate, not
   a crop.

5. **Equal Earth by default.** Equal-area, so a site in Norway and a site in
   Kenya carry the same visual weight, with correct continental proportions.
   Web Mercator would be the worst available choice for a world thematic map.

6. **Line hierarchy is three separate passes** — coastline, internal borders,
   graticule — each its own weight and alpha. Coastline and borders come from
   *separate* `topojson.mesh` calls with `(a,b) => a === b` / `a !== b`. A single
   mesh strokes every shared border twice and looks muddy.

7. **Labels drop rather than overlap.** Greedy solver, six candidate slots,
   ordered by the size metric so the most significant site wins a contested
   position. If nothing is clear, the label is dropped — the dot stays and hover
   still gives the name. Deterministic, so labels never shimmer between renders.
   It runs on *settled* views only; mid-drag it would re-measure and re-collide
   everything.

8. **One state machine owns the camera.** `WORLD → REGION_FOCUS`, with
   `SITE_DETAIL` reachable from either (it snapshots the prior state and
   restores on close). Every transition bumps `camToken`; delayed callbacks
   check it before acting. This is what makes rapid filter-clicking safe, and is
   carried over from the `leo-gateways` globe.

9. **The globe is a projection swap, not a second renderer.** `geoOrthographic`
   goes through the same `geoPath`, the same layer stack, the same label solver.
   Worth knowing if you currently run globe.gl for a globe and something else
   for a flat map — this collapses both into one code path.

## Gotchas (each of these cost real time)

- **Spherical winding order.** d3-geo polygons are spherical: winding alone
  decides which side is "inside", and a band spanning all 360° of longitude has
  no other cue. Wound the wrong way, the `FRAME` ring selects the two polar caps
  instead of the middle — `d3.geoArea` returns 0.989 sr rather than 11.577, with
  no error thrown. If you change `FRAME`, assert
  `d3.geoArea(frame) ≈ 2π(sin(north) − sin(south))`.

- **Hillshade blends the other way on dark themes.** The upstream
  `hillshade.json` guidance is `multiply` at 0.2/0.3/0.4 — right for a *light*
  basemap. Multiplied against navy the shadows collapse to near-black and the
  relief vanishes. Here the bands are painted as **highlights** with
  `globalCompositeOperation = 'screen'` at roughly a quarter those alphas.

- **Relief is a 1:50m asset.** Past ~2.2× zoom its bands stop reading as
  mountains and start reading as polygon blobs, so it fades out
  (`VIEW.hillshadeFade`) rather than degrading on screen.

- **`offsetParent` is null for `position: fixed`.** Using it as a visibility
  test silently skipped every HUD panel, and labels then placed themselves
  underneath the legend and filter bar. Test `getBoundingClientRect()` instead.

- **Animated SVG elements steal pointer events.** The pulse ring grows to
  several times the dot radius; while it took pointer events it sat invisibly
  over neighbouring markers and made them unhoverable. Only `.node__hit` is
  interactive. A perpetually animating element is also never "stable", which
  blocks automated hover testing.

- **Co-located sites.** Two sites 120 km apart are ~3 px apart at world zoom;
  with a fixed hit radius their targets overlap completely and one becomes
  permanently unreachable. Each hit target is capped at half the distance to its
  nearest neighbour (quadtree, recomputed per frame). Dots keep their true
  coordinates — displacing them is the other common fix, but on a hardware map a
  marker that isn't where the hardware is, is a lie. **If your fleet has many
  sites in one metro, add clustering** — this only guarantees reachability, it
  does not merge them.

- **Reveal animation fill mode.** The halo rests at `opacity: .10`, so a reveal
  keyframe ending at `opacity: 1` with `both` leaves it stuck ten times too
  bright. Use `backwards`. And put the scale on `.node__dot`, never on `.node` —
  the group's transform carries the marker's *position*.

- **Great circles, not straight lines.** Arcs are `LineString`s of
  `geoInterpolate` waypoints. Besides being the correct path, this gets
  antimeridian clipping for free: a Tokyo→Seattle link breaks cleanly at the page
  edge instead of drawing the wrong way across the map.

- **Marker sizes are screen pixels.** A dot tuned for a 1600 px map is enormous
  on a 390 px one. `map.uiScale` scales marker geometry with the viewport, and
  the label budget drops to 9 on narrow screens — the solver won't overlap, but
  on a small viewport the empty margins around a postage-stamp map are still
  "free" space it will happily fill.

- **Bloom must never outshine its source.** Size the glow FROM the actual
  marker radius, not from a parallel formula. Deriving it independently let
  the "hot core" grow to 2.4× the dot; it blew out around the marker and the
  marker read as a hole in the middle of its own glow. Keep `FX.coreRatio`
  at or below ~1.

- **Clip the FX canvas to the map plate.** The terminator is a full 90°
  spherical cap, so unclipped it cheerfully draws across the empty
  background outside the map. `map.clipShape()` exists for this. The limb
  glow is the deliberate exception — it is atmosphere *beyond* the edge.

- **Darkening a dark map is invisible.** The night side alone barely
  registered; what makes the terminator read is the warm dawn/dusk line
  drawn at the 90° boundary.

- **Clamp `devicePixelRatio`** to ~1.75 on the canvas.

## Verification

`shot.mjs` runs 24 checks: marker count, label placement with **zero overlaps
and zero labels under HUD panels**, tooltip, detail card + camera, ESC restore,
region/status filter composition, rapid-filter-spam camera settling, 110m→50m
tier swap, all four projections, globe far-side culling and rotation, mobile
bottom sheet, plus **zero console errors and zero external requests**.

The offline check is the important one — it is the constraint the whole
architecture exists to satisfy, and it is easy to break by casually adding a
font or a CDN script.
