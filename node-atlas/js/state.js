/* ═══════════════════════════════════════════════════════════════════════
   STATE — one machine owns the camera, the filter and the selection.

     WORLD → REGION_FOCUS, and SITE_DETAIL reachable from either
     (it snapshots the prior state and restores it on close).

   Every transition bumps `camToken`. Any delayed callback checks the token
   before acting, so a burst of rapid filter clicks can't have three stale
   timers fighting over the camera. This pattern is carried over from the
   leo-gateways globe, where it was what made filter-spam safe.
   ═══════════════════════════════════════════════════════════════════════ */

import { REGIONS } from './config.js';
import { applyFilter } from './ui.js';
import { deriveLinks } from './data.js';

export function createState(sites, map, overlay, ui) {
  let mode = 'WORLD';
  let filter = { region: null, status: null };
  let selected = null;
  let prior = null;
  let camToken = 0;
  let links = [];

  function visible() { return applyFilter(sites, filter); }

  function syncChrome() {
    const list = visible();
    ui.renderStats(list);
    ui.renderLegend(list, overlay.sizeScale);
    overlay.setVisible(list);
    // Links are derived from the FILTERED set, so filtering to one region
    // shows that region's topology rather than arcs trailing off to
    // anchors that are no longer on screen.
    links = deriveLinks(list);
    map.setLinks(links);
    // Panels have just resized, so refresh the label keep-out rects before
    // the next layout pass.
    overlay.setObstacles(ui.obstacles());
  }

  async function setFilter(next) {
    const token = ++camToken;
    filter = next;

    if (selected) {
      selected = null;
      overlay.setSelected(null);
      map.setLinkFocus(null);
      ui.closeCard();
    }

    syncChrome();

    if (filter.region) {
      mode = 'REGION_FOCUS';
      const r = REGIONS[filter.region];
      await map.easeTo(r.center, r.scale, { ms: 850 });
    } else {
      mode = 'WORLD';
      await map.reset(850);
    }
    if (token !== camToken) return;      // superseded mid-flight
    overlay.refresh();
  }

  async function select(site) {
    const token = ++camToken;
    if (mode !== 'SITE_DETAIL') prior = { mode, k: map.transform.k };

    mode = 'SITE_DETAIL';
    selected = site;
    overlay.setSelected(site);
    map.setLinkFocus(site);
    ui.hideTooltip();
    ui.openCard(site);
    overlay.setObstacles(ui.obstacles());

    // Park the site left of centre on desktop so the 336px card can't cover
    // it; on mobile the card is a bottom sheet, so bias upward instead.
    const { width, height } = map.size;
    const narrow = width < 760;
    const screen = narrow ? [width / 2, height * 0.34] : [width * 0.38, height / 2];
    const k = Math.max(map.transform.k, narrow ? 2.4 : 3.2);

    await map.easeTo([site.lng, site.lat], k, { ms: 900, screen });
    if (token !== camToken) return;
    overlay.refresh();
  }

  async function deselect() {
    if (mode !== 'SITE_DETAIL') return;
    const token = ++camToken;

    selected = null;
    overlay.setSelected(null);
    map.setLinkFocus(null);
    ui.closeCard();
    overlay.setObstacles(ui.obstacles());

    mode = prior?.mode || 'WORLD';
    if (mode === 'REGION_FOCUS' && filter.region) {
      const r = REGIONS[filter.region];
      await map.easeTo(r.center, r.scale, { ms: 800 });
    } else {
      await map.reset(800);
    }
    if (token !== camToken) return;
    overlay.refresh();
  }

  return {
    get mode() { return mode; },
    get selected() { return selected; },
    get filter() { return filter; },
    get links() { return links; },
    visible,
    setFilter, select, deselect, syncChrome,
  };
}
