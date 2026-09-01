/* ═══════════════════════════════════════════════════════════════════════
   UI — HUD chrome: stat row, filters, legend, tooltip, detail card.
   ═══════════════════════════════════════════════════════════════════════ */

import { STATUS, REGIONS, REGION_LIST, ENCODING, PROJECTIONS, DEFAULT_PROJECTION } from './config.js';
import { readField } from './data.js';

const fmt = new Intl.NumberFormat('en-US');

export function createUI(sites, handlers = {}) {
  const { onFilter, onSelect, onClose, onProjection } = handlers;

  const el = {
    stats:   document.getElementById('statRow'),
    filters: document.getElementById('filterBar'),
    proj:    document.getElementById('projBar'),
    legend:  document.getElementById('legend'),
    tooltip: document.getElementById('tooltip'),
    card:    document.getElementById('card'),
  };

  let filter = { region: null, status: null };
  let projection = DEFAULT_PROJECTION;

  /* ── projection picker ───────────────────────────────────────────────
     The globe is the same geoPath code path with a different projection —
     which is the point worth noting when porting: one renderer covers both
     the flat map and the globe, rather than two separate libraries. */
  function renderProjections() {
    el.proj.innerHTML = `
      <div class="filter-group" role="group" aria-label="Projection">
        ${Object.entries(PROJECTIONS).map(([k, v]) => `
          <button class="chip chip--sm" data-proj="${k}"
                  aria-pressed="${projection === k}">${v.label}</button>`).join('')}
      </div>`;

    el.proj.querySelectorAll('.chip').forEach(btn => {
      btn.addEventListener('click', () => {
        projection = btn.dataset.proj;
        renderProjections();
        onProjection?.(projection);
      });
    });
  }

  /* ── stat row ────────────────────────────────────────────────────────*/
  function renderStats(list) {
    const cap = d3.sum(list, s => readField(s, 'metrics.capacityGbps') || 0);
    const units = d3.sum(list, s => readField(s, 'metrics.units') || 0);
    const live = list.filter(s => s.status === 'ACTIVE');
    const attention = list.filter(s => s.status === 'DEGRADED' || s.status === 'MAINTENANCE');

    const stats = [
      { key: 'Sites',    val: fmt.format(list.length) },
      { key: 'Active',   val: fmt.format(live.length) },
      { key: 'Attention',val: fmt.format(attention.length), tone: attention.length ? 'warn' : null },
      { key: 'Units',    val: fmt.format(units) },
      { key: 'Capacity', val: cap >= 1000 ? `${(cap / 1000).toFixed(1)}T` : `${fmt.format(cap)}G` },
    ];

    el.stats.innerHTML = stats.map(s => `
      <div class="stat">
        <div class="stat__val"${s.tone ? ` data-tone="${s.tone}"` : ''}>${s.val}</div>
        <div class="stat__key">${s.key}</div>
      </div>`).join('');
  }

  /* ── filters ─────────────────────────────────────────────────────────*/
  function renderFilters() {
    const group = (name, items, active) => `
      <div class="filter-group" role="group" aria-label="${name}">
        ${items.map(i => `
          <button class="chip" data-kind="${i.kind}" data-value="${i.value}"
                  aria-pressed="${active === i.value}">${i.label}</button>`).join('')}
      </div>`;

    el.filters.innerHTML =
      group('Status', [
        { kind: 'status', value: '', label: 'All status' },
        ...Object.entries(STATUS).map(([k, v]) => ({ kind: 'status', value: k, label: v.label })),
      ], filter.status || '') +
      group('Region', [
        { kind: 'region', value: '', label: 'Worldwide' },
        ...REGION_LIST.map(r => ({ kind: 'region', value: r, label: REGIONS[r].label })),
      ], filter.region || '');

    el.filters.querySelectorAll('.chip').forEach(btn => {
      btn.addEventListener('click', () => {
        const { kind, value } = btn.dataset;
        filter = { ...filter, [kind]: value || null };
        renderFilters();
        onFilter?.(filter);
      });
    });
  }

  /* ── legend ──────────────────────────────────────────────────────────
     Carries both encodings. A size legend is the part most dashboards skip,
     and without it a sqrt-scaled radius is just decoration — the reader has
     no way to turn a dot back into a number. */
  function renderLegend(list, sizeScale) {
    const counts = {};
    for (const s of list) counts[s.status] = (counts[s.status] || 0) + 1;

    const rows = Object.entries(STATUS).map(([k, v]) => `
      <div class="legend__row">
        <span class="legend__swatch" style="background:${v.color};${
          v.hollow ? `background:transparent;box-shadow:inset 0 0 0 1.5px ${v.color}` : ''}"></span>
        <span class="legend__label">${v.label}</span>
        <span class="legend__count">${counts[k] || 0}</span>
      </div>`).join('');

    const vals = list.map(s => readField(s, ENCODING.sizeBy.field) || 0);
    const max = d3.max(vals) || 1;
    const ticks = [Math.round(max * 0.25), Math.round(max * 0.6), Math.round(max)];

    const sizes = ticks.map(v => {
      const r = sizeScale(v);
      return `<span class="legend__size">
        <i style="width:${r * 2}px;height:${r * 2}px"></i><span>${v}</span></span>`;
    }).join('');

    el.legend.innerHTML = `
      <div class="legend__title">Status</div>${rows}
      <div class="legend__rule"></div>
      <div class="legend__title">Capacity · Gbps</div>
      <div class="legend__sizes">${sizes}</div>`;
  }

  /* ── tooltip ─────────────────────────────────────────────────────────*/
  function showTooltip(site, ev) {
    const st = STATUS[site.status];
    el.tooltip.innerHTML = `
      <div class="tooltip__name">${site.name}</div>
      <div class="tooltip__meta">${site.city} · ${site.country}
        <span style="color:${st.color}"> ● ${st.label}</span></div>`;
    el.tooltip.style.left = `${ev.clientX}px`;
    el.tooltip.style.top = `${ev.clientY - 12}px`;
    el.tooltip.classList.add('is-on');
    el.tooltip.setAttribute('aria-hidden', 'false');
  }

  function hideTooltip() {
    el.tooltip.classList.remove('is-on');
    el.tooltip.setAttribute('aria-hidden', 'true');
  }

  /* ── detail card ─────────────────────────────────────────────────────*/
  function openCard(site) {
    const st = STATUS[site.status];
    const m = site.metrics;
    const row = (k, v) => `<div class="row"><span class="row__k">${k}</span><span class="row__v">${v}</span></div>`;

    el.card.innerHTML = `
      <button class="card__close" aria-label="Close detail">&times;</button>
      <div class="card__status" style="--s:${st.color}">${st.label}</div>
      <h2 class="card__name">${site.name}</h2>
      <div class="card__place">${site.city}, ${site.country}</div>
      <div class="card__id">${site.id}</div>
      <div class="card__rows">
        ${row('Capacity', `${fmt.format(m.capacityGbps)} Gbps`)}
        ${row('Units', fmt.format(m.units))}
        ${row('Peers', m.peers ? fmt.format(m.peers) : '—')}
        ${row('Uptime', m.uptime ? `${m.uptime.toFixed(2)}%` : '—')}
        ${row(site.status === 'PLANNED' ? 'Target' : 'Commissioned', site.commissioned)}
        ${row('Coordinates', `${site.lat.toFixed(3)}, ${site.lng.toFixed(3)}`)}
      </div>
      ${site.tags.length ? `<div class="card__tags">${
        site.tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>` : ''}`;

    el.card.querySelector('.card__close').addEventListener('click', () => onClose?.());
    el.card.classList.add('is-on');
    el.card.setAttribute('aria-hidden', 'false');
  }

  function closeCard() {
    el.card.classList.remove('is-on');
    el.card.setAttribute('aria-hidden', 'true');
  }

  /* Screen rects the label solver must treat as occupied. Read from the
     live DOM so it stays correct across breakpoints and content changes
     rather than hard-coding panel sizes. */
  function obstacles() {
    const out = [];
    for (const node of [el.stats, el.filters, el.proj, el.legend, el.card]) {
      if (!node) continue;
      if (node === el.card && !node.classList.contains('is-on')) continue;
      // Visibility is tested via the rect, NOT offsetParent: offsetParent is
      // null for every position:fixed element, which is all of the HUD. Using
      // it here silently skipped the legend and filter bar, and labels then
      // placed themselves underneath both.
      const r = node.getBoundingClientRect();
      if (r.width && r.height) out.push({ x0: r.left - 6, x1: r.right + 6, y0: r.top - 6, y1: r.bottom + 6 });
    }
    // The footer note and brand line sit outside any measured panel.
    out.push({ x0: 0, x1: 420, y0: 0, y1: 54 });
    return out;
  }

  return {
    renderStats, renderFilters, renderLegend, renderProjections,
    showTooltip, hideTooltip,
    openCard, closeCard,
    obstacles,
    get filter() { return filter; },
  };
}

/* Filter predicate shared by the state machine. */
export function applyFilter(sites, filter) {
  return sites.filter(s =>
    (!filter.region || s.region === filter.region) &&
    (!filter.status || s.status === filter.status));
}
