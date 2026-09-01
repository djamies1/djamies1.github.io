/* ═══════════════════════════════════════════════════════════════════════
   LABELS — greedy collision resolution.

   Overlapping labels are the single loudest tell that a map was generated
   rather than designed, and the fix is not cleverness, it's a rule:
   a label that cannot find clear space is DROPPED, never overlapped. The
   dot always stays, and hover still surfaces the name, so nothing is lost
   but noise.

   Deterministic (no randomness, no simulation), so the same view always
   produces the same layout — labels never shimmer between renders.
   ═══════════════════════════════════════════════════════════════════════ */

/* Candidate slots in preference order. East first because most Latin-script
   readers scan left-to-right off the dot, and a right-side label reads as
   attached to it. Diagonals before N/S because pure vertical placement is
   ambiguous when dots are stacked. */
const SLOTS = [
  { dx:  1, dy:  0.32, anchor: 'start'  },   // E
  { dx: -1, dy:  0.32, anchor: 'end'    },   // W
  { dx:  1, dy: -0.55, anchor: 'start'  },   // NE
  { dx: -1, dy:  1.15, anchor: 'end'    },   // SW
  { dx:  1, dy:  1.15, anchor: 'start'  },   // SE
  { dx: -1, dy: -0.55, anchor: 'end'    },   // NW
];

const GAP = 5;          // px between dot edge and label
const PAD = 2.5;        // px of breathing room added to every collision box

/* Text measurement is the hot cost in this loop, so results are cached by
   "text@font". The cache persists across renders — the same city measures
   the same forever at a given font. */
const measureCache = new Map();
let scratch = null;

function measure(text, font) {
  const key = `${text}@${font}`;
  let w = measureCache.get(key);
  if (w === undefined) {
    if (!scratch) scratch = document.createElement('canvas').getContext('2d');
    scratch.font = font;
    w = scratch.measureText(text).width;
    measureCache.set(key, w);
  }
  return w;
}

function hits(a, b) {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

/**
 * @param {Array} items  [{ id, x, y, r, text, weight }] in screen space
 * @param {Object} opts  { font, lineHeight, bounds:{w,h}, obstacles:[rect] }
 * @returns {Array} placed [{ id, x, y, anchor, text }]
 */
export function layoutLabels(items, { font, lineHeight = 11, bounds, obstacles = [], max = Infinity } = {}) {
  // Most important first: when two labels compete, the bigger site keeps its
  // name. Ties break on id so the order is stable across renders.
  const order = [...items].sort((a, b) =>
    (b.weight - a.weight) || (a.id < b.id ? -1 : 1));

  // Every dot blocks every label, including dots whose own label was dropped
  // — otherwise a label would sit on top of an unrelated marker.
  const blocked = [
    ...obstacles,
    ...items.map(d => ({
      x0: d.x - d.r - 1, x1: d.x + d.r + 1,
      y0: d.y - d.r - 1, y1: d.y + d.r + 1,
    })),
  ];

  const placed = [];

  for (const d of order) {
    // Budget exhausted. Order is weight-descending, so what gets cut here is
    // always the least significant remainder.
    if (placed.length >= max) break;

    const w = measure(d.text, font);
    const h = lineHeight;
    let chosen = null;

    for (const slot of SLOTS) {
      const off = d.r + GAP;
      const x = d.x + slot.dx * off;
      const y = d.y + slot.dy * h;

      const x0 = slot.anchor === 'start' ? x : x - w;
      const box = {
        x0: x0 - PAD, x1: x0 + w + PAD,
        y0: y - h * 0.82 - PAD, y1: y + h * 0.22 + PAD,
      };

      // Off-canvas is a rejection, not a placement: a half-clipped label
      // looks like a bug.
      if (bounds && (box.x0 < 2 || box.x1 > bounds.w - 2 ||
                     box.y0 < 2 || box.y1 > bounds.h - 2)) continue;

      if (blocked.some(b => hits(box, b))) continue;

      chosen = { id: d.id, x, y, anchor: slot.anchor, text: d.text, box };
      break;
    }

    // No clear slot → drop it. This is the rule that makes the map read as
    // designed; the name is still one hover away.
    if (chosen) {
      placed.push(chosen);
      blocked.push(chosen.box);
    }
  }

  return placed;
}

export function clearMeasureCache() { measureCache.clear(); }
