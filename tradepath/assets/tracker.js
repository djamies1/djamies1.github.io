// Hours tracker — everything stays in localStorage on this device.
const KEY = 'tp:wa:hours:v1';
const CERTS = [
  { code: 'PL03A', name: 'Domestic pump', hours: 2000, years: 1, slug: 'domestic-pump' },
  { code: 'PL04', name: 'Residential service', hours: 4000, years: 2, slug: 'residential-service' },
  { code: 'PL03', name: 'Pump & irrigation', hours: 4000, years: 2, slug: 'pump-irrigation' },
  { code: 'PL02', name: 'Residential', hours: 6000, years: 3, slug: 'residential' },
  { code: 'PL01', name: 'Journey level', hours: 8000, years: 4, commercial: 4000, slug: 'journey-level', featured: true },
];
const root = document.getElementById('tracker-app');
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = (s) => (s ? new Date(s + 'T12:00:00') : null);
const months = (a, b) => (day(b) - day(a)) / (1000 * 60 * 60 * 24 * 30.44);

let entries = [];
try { entries = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { entries = []; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(entries)); } catch { /* ignore */ } };

function problems(e) {
  const p = [];
  if (e.from && e.to && day(e.to) < day(e.from)) p.push('End date is before start date.');
  else if (e.from && e.to && months(e.from, e.to) > 12.05) p.push('Covers more than 12 months — L&I needs this split into separate affidavits.');
  if (+e.commercial > +e.total) p.push('Commercial hours are more than total hours.');
  if (e.to && day(e.to) > new Date()) p.push('End date is in the future.');
  return p;
}

function totals() {
  const t = { all: 0, filed: 0, comAll: 0, comFiled: 0, first: null, last: null };
  for (const e of entries) {
    const h = +e.total || 0, c = +e.commercial || 0;
    t.all += h; t.comAll += c;
    if (e.filed) { t.filed += h; t.comFiled += c; }
    if (e.from && (!t.first || e.from < t.first)) t.first = e.from;
    if (e.to && (!t.last || e.to > t.last)) t.last = e.to;
  }
  t.years = t.first && t.last ? Math.max(0, (day(t.last) - day(t.first)) / (1000 * 60 * 60 * 24 * 365.25)) : 0;
  return t;
}

function render() {
  const t = totals();
  root.innerHTML = `
  <section class="tool-section">
    <h2>Add an affidavit</h2>
    <form class="tform" id="add">
      <label class="wide">Employer <input name="employer" required autocomplete="organization" placeholder="ABC Plumbing"></label>
      <label>From <input name="from" type="date" required></label>
      <label>To <input name="to" type="date" required></label>
      <label>Total hours <input name="total" type="number" inputmode="numeric" min="0" max="5000" step="1" required></label>
      <label>Commercial hours <input name="commercial" type="number" inputmode="numeric" min="0" max="5000" step="1" value="0"></label>
      <label class="check wide"><input name="filed" type="checkbox"> Signed, notarized, and filed with L&amp;I</label>
      <button class="btn" type="submit">Add</button>
    </form>
  </section>

  <section class="tool-section">
    <h2>Your affidavits</h2>
    ${entries.length ? `<div class="table-wrap"><table class="entries">
      <thead><tr><th scope="col">Employer</th><th scope="col">Dates</th><th scope="col">Hours</th><th scope="col">Commercial</th><th scope="col">Filed</th><th scope="col"><span class="sr">Remove</span></th></tr></thead>
      <tbody>${entries.map((e, i) => {
        const p = problems(e);
        return `<tr${p.length ? ' class="has-problem"' : ''}>
          <th scope="row">${esc(e.employer)}${p.map((x) => `<span class="problem">${esc(x)}</span>`).join('')}</th>
          <td>${esc(e.from)} → ${esc(e.to)}</td>
          <td>${fmt(+e.total || 0)}</td>
          <td>${fmt(+e.commercial || 0)}</td>
          <td><label class="mini"><input type="checkbox" data-filed="${i}" ${e.filed ? 'checked' : ''}><span class="sr">Filed with L&amp;I</span></label></td>
          <td><button type="button" class="x" data-del="${i}" aria-label="Remove ${esc(e.employer)}">✕</button></td>
        </tr>`;
      }).join('')}</tbody>
      <tfoot><tr><th scope="row">Total</th><td>${t.years ? t.years.toFixed(1) + ' yrs' : ''}</td><td>${fmt(t.all)}</td><td>${fmt(t.comAll)}</td><td colspan="2">${fmt(t.filed)} filed</td></tr></tfoot>
    </table></div>
    <p class="btn-row"><button type="button" class="btn ghost" id="csv">Download a copy (CSV)</button> <button type="button" class="btn ghost" data-print>Print</button> <button type="button" class="btn ghost danger" id="clear">Clear all</button></p>`
    : '<p class="empty">No affidavits yet. Add your first one above — one line per employer, per 12 months or less.</p>'}
  </section>

  <section class="tool-section" aria-live="polite">
    <h2>How close are you?</h2>
    <p class="sub">Counting only hours marked <strong>filed with L&amp;I</strong> — that's what L&amp;I counts.${t.all > t.filed ? ` You have <strong>${fmt(t.all - t.filed)}</strong> more hours not filed yet.` : ''}</p>
    <ul class="progress">
      ${CERTS.map((c) => {
        const pct = Math.min(100, (t.filed / c.hours) * 100);
        const hoursOk = t.filed >= c.hours;
        const yearsOk = t.years >= c.years - 0.01;
        const comOk = !c.commercial || t.comFiled >= c.commercial;
        const ok = hoursOk && yearsOk && comOk;
        const left = [];
        if (!hoursOk) left.push(`${fmt(c.hours - t.filed)} more hours`);
        if (c.commercial && !comOk) left.push(`${fmt(c.commercial - t.comFiled)} more commercial hours`);
        if (!yearsOk) left.push(`${(c.years - t.years).toFixed(1)} more years of time span`);
        return `<li class="${ok ? 'ok' : ''}${c.featured ? ' featured' : ''}">
          <div class="pg-head"><a href="../../${c.slug}/"><b>${c.code}</b> ${esc(c.name)}</a><span>${fmt(Math.min(t.filed, c.hours))} / ${fmt(c.hours)}</span></div>
          <div class="bar" role="img" aria-label="${Math.round(pct)} percent of hours"><span style="width:${pct}%"></span></div>
          <p class="pg-note">${ok ? '✓ Hours, time and commercial requirements met. You still need your 16 class hours before testing.' : 'Still need: ' + left.join(' · ')}</p>
        </li>`;
      }).join('')}
    </ul>
  </section>`;

  // Tape marker.
  const you = document.querySelector('.tape .you');
  const label = document.querySelector('.tape .you-label');
  if (you && label) {
    const on = t.all > 0;
    you.hidden = !on; label.hidden = !on;
    you.style.setProperty('--you', Math.min(100, (t.filed / 8000) * 100) + '%');
    you.style.setProperty('--you-all', Math.min(100, (t.all / 8000) * 100) + '%');
    label.textContent = on ? `Orange = your filed hours (${fmt(t.filed)}). Striped = not filed yet.` : '';
  }
  wire();
}

function wire() {
  root.querySelector('#add').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = new FormData(ev.target);
    entries.push({ employer: f.get('employer').trim(), from: f.get('from'), to: f.get('to'), total: +f.get('total'), commercial: +f.get('commercial') || 0, filed: f.get('filed') === 'on' });
    entries.sort((a, b) => (a.from > b.from ? 1 : -1));
    save(); render();
    root.querySelector('.entries')?.scrollIntoView({ block: 'nearest' });
  });
  root.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
    const e = entries[+b.dataset.del];
    if (confirm(`Remove ${e.employer}?`)) { entries.splice(+b.dataset.del, 1); save(); render(); }
  }));
  root.querySelectorAll('[data-filed]').forEach((b) => b.addEventListener('change', () => { entries[+b.dataset.filed].filed = b.checked; save(); render(); }));
  root.querySelector('#clear')?.addEventListener('click', () => { if (confirm('Delete every affidavit from this device?')) { entries = []; save(); render(); } });
  root.querySelector('#csv')?.addEventListener('click', () => {
    const rows = [['Employer', 'From', 'To', 'Total hours', 'Commercial hours', 'Filed with L&I'], ...entries.map((e) => [e.employer, e.from, e.to, e.total, e.commercial, e.filed ? 'yes' : 'no'])];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'my-plumbing-hours.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  root.querySelectorAll('[data-print]').forEach((b) => b.addEventListener('click', () => window.print()));
}

render();
