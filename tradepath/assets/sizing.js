// Sizing practice — "bring your own book". TradePath ships NO code-book values.
// The learner types numbers from their own UPC; drills are graded against those.
const KEY = 'tp:sizing:book:v1';
const root = document.getElementById('sizing-app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const FIXTURES = [
  ['wc', 'WC', 'Water closet'], ['lav', 'LAV', 'Lavatory'], ['tub', 'TUB', 'Bathtub'], ['sh', 'SHWR', 'Shower'],
  ['ks', 'KS', 'Kitchen sink'], ['dw', 'DW', 'Dishwasher'], ['cw', 'CW', 'Clothes washer'], ['lt', 'LT', 'Laundry tub'],
  ['fd', 'FD', 'Floor drain'], ['ur', 'UR', 'Urinal'],
];
const SIZES = ['1-1/4', '1-1/2', '2', '2-1/2', '3', '4', '5', '6'];
// Deliberately NOT code values. Only for trying the tool; flagged loudly while in use.
const DEMO = { demo: true, dfu: { wc: 5, lav: 2, tub: 3, sh: 3, ks: 3, dw: 2, cw: 4, lt: 2, fd: 1, ur: 4 }, wsfu: { wc: 3, lav: 2, tub: 3, sh: 3, ks: 2, dw: 2, cw: 4, lt: 2, fd: 0, ur: 5 }, max: { '1-1/4': 1, '1-1/2': 2, '2': 7, '2-1/2': 11, '3': 30, '4': 150, '5': 400, '6': 700 } };

let book = null;
try { book = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { book = null; }
const params = new URLSearchParams(location.search);
let mode = params.get('mode') === 'water' ? 'water' : 'drain';
let drill = null;
let editing = !book;

const saveBook = () => { try { localStorage.setItem(KEY, JSON.stringify(book)); } catch { /* ignore */ } };
const ready = () => book && FIXTURES.some(([k]) => book.dfu[k] > 0) && Object.values(book.max).some((v) => v > 0);
const readyWater = () => book && FIXTURES.some(([k]) => book.wsfu[k] > 0);
const units = () => (mode === 'water' ? book.wsfu : book.dfu);
const usable = () => FIXTURES.filter(([k]) => units()[k] > 0);
const rnd = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rnd(a.length)];

function setupView() {
  const b = book || { dfu: {}, wsfu: {}, max: {} };
  return `
  <section class="tool-section">
    <h2>Step 1 · Enter your book's numbers</h2>
    <p>Open your 2015 UPC with Washington amendments. Use the values for the kind of building your practice problems use (most homework uses private/dwelling use). Leave blank anything you don't need.</p>
    <form id="setup" class="book-form">
      <fieldset>
        <legend>Fixture units — drainage (Table 702.1) and water supply (Table 610.3)</legend>
        <div class="table-wrap"><table class="book">
          <thead><tr><th scope="col">Fixture</th><th scope="col">DFU</th><th scope="col">WSFU</th></tr></thead>
          <tbody>${FIXTURES.map(([k, ab, name]) => `<tr><th scope="row">${esc(name)} <span class="ab">${ab}</span></th>
            <td><input type="number" inputmode="decimal" step="0.5" min="0" name="dfu-${k}" value="${b.dfu[k] ?? ''}" aria-label="${esc(name)} drainage fixture units"></td>
            <td><input type="number" inputmode="decimal" step="0.5" min="0" name="wsfu-${k}" value="${b.wsfu[k] ?? ''}" aria-label="${esc(name)} water supply fixture units"></td></tr>`).join('')}</tbody>
        </table></div>
      </fieldset>
      <fieldset>
        <legend>Most DFU allowed on a <em>horizontal</em> drain, by pipe size (Table 703.2)</legend>
        <p class="fine">This is the table the test doesn't give you — typing it in is good practice for memorizing it.</p>
        <div class="sizes">${SIZES.map((sz) => `<label>${sz}" <input type="number" inputmode="numeric" min="0" name="max-${sz}" value="${b.max[sz] ?? ''}"></label>`).join('')}</div>
      </fieldset>
      <p class="btn-row"><button class="btn" type="submit">Save my numbers</button>${book ? ' <button class="btn ghost" type="button" id="cancel">Cancel</button>' : ''}</p>
      <p class="fine">Just want to see how it works? <button type="button" class="linkish" id="demo">Fill in made-up practice numbers</button> — they are <strong>not</strong> code values, so don't learn them.</p>
    </form>
  </section>`;
}

function newDrill() {
  const fx = usable();
  const nBranch = 3 + rnd(3);
  const branches = [];
  for (let i = 0; i < nBranch; i++) {
    const count = 1 + rnd(i === 0 ? 2 : 3);
    branches.push(Array.from({ length: count }, () => pick(fx)[0]));
  }
  drill = { branches, answered: false };
}

function solve() {
  const u = units();
  let run = 0;
  return drill.branches.map((br, i) => {
    const add = br.reduce((a, k) => a + u[k], 0);
    run += add;
    const size = SIZES.find((sz) => book.max[sz] > 0 && book.max[sz] >= run) || null;
    return { label: String.fromCharCode(65 + i), add, total: run, size, br };
  });
}

function drawing(sol) {
  const n = drill.branches.length;
  const gap = 150, x0 = 40, W = x0 + n * gap + 90;
  const ab = Object.fromEntries(FIXTURES.map(([k, a]) => [k, a]));
  let s = `<svg class="iso" viewBox="0 0 ${W} 230" role="img" aria-label="Practice drawing: a horizontal ${mode === 'water' ? 'water supply line' : 'drain'} with ${n} branches. Branch fixtures, from the far end: ${drill.branches.map((b, i) => `branch ${i + 1}: ${b.map((k) => ab[k]).join(', ')}`).join('; ')}.">`;
  s += `<line class="main" x1="${x0}" y1="60" x2="${W - 20}" y2="60"/>`;
  s += `<text class="end" x="${W - 22}" y="44" text-anchor="end">${mode === 'water' ? 'to meter →' : 'to building drain →'}</text>`;
  drill.branches.forEach((br, i) => {
    const bx = x0 + 20 + i * gap;
    s += `<line class="br" x1="${bx}" y1="60" x2="${bx}" y2="120"/><circle class="joint" cx="${bx}" cy="60" r="4"/>`;
    br.forEach((k, j) => {
      const fx = bx + (j - (br.length - 1) / 2) * 44;
      s += `<line class="br thin" x1="${bx}" y1="120" x2="${fx}" y2="150"/><rect class="fx" x="${fx - 20}" y="150" width="40" height="26" rx="4"/><text class="fxl" x="${fx}" y="168" text-anchor="middle">${ab[k]}</text>`;
    });
    const sx = bx + gap / 2;
    s += `<rect class="sec-bg" x="${sx - 14}" y="70" width="28" height="24" rx="4"/><text class="sec" x="${sx}" y="88" text-anchor="middle">${sol[i].label}</text>`;
  });
  s += '</svg>';
  return s;
}

function drillView() {
  if (!drill) newDrill();
  const sol = solve();
  const water = mode === 'water';
  return `
  ${book.demo ? '<div class="warn demo-flag"><h3>Made-up practice numbers</h3><p>These are NOT code values. Enter your own book\'s numbers before you study for real.</p></div>' : ''}
  <section class="tool-section">
    <div class="seg" role="radiogroup" aria-label="Practice type">
      <label><input type="radio" name="mode" value="drain" ${!water ? 'checked' : ''}><span>Drainage (DFU + size)</span></label>
      <label><input type="radio" name="mode" value="water" ${water ? 'checked' : ''} ${readyWater() ? '' : 'disabled'}><span>Water (WSFU)</span></label>
    </div>
    <h2>Step 2 · Work the drawing</h2>
    <p>Each lettered section of the ${water ? 'line' : 'drain'} carries everything upstream of it (to its left). For each section, add up the ${water ? 'water supply' : 'drainage'} fixture units${water ? '' : ' and pick the smallest pipe that can carry them'}.</p>
    <div class="drawing">${drawing(sol)}</div>
    <form id="answers">
      <div class="table-wrap"><table class="answers">
        <thead><tr><th scope="col">Section</th><th scope="col">${water ? 'WSFU' : 'DFU'} total</th>${water ? '' : '<th scope="col">Min. size</th>'}<th scope="col"><span class="sr">Result</span></th></tr></thead>
        <tbody>${sol.map((r, i) => `<tr data-row="${i}">
          <th scope="row">${r.label}</th>
          <td><input type="number" inputmode="decimal" step="0.5" min="0" name="u${i}" aria-label="Section ${r.label} fixture units"></td>
          ${water ? '' : `<td><select name="s${i}" aria-label="Section ${r.label} minimum size"><option value="">—</option>${SIZES.filter((sz) => book.max[sz] > 0).map((sz) => `<option>${sz}"</option>`).join('')}</select></td>`}
          <td class="res"></td></tr>`).join('')}</tbody>
      </table></div>
      <p class="btn-row"><button class="btn" type="submit">Check</button> <button class="btn ghost" type="button" id="next">New drawing</button> <button class="linkish" type="button" id="edit">Edit my numbers</button></p>
    </form>
    <div id="work" aria-live="polite"></div>
  </section>`;
}

function render() {
  if (editing || !ready()) { root.innerHTML = setupView(); wireSetup(); return; }
  if (mode === 'water' && !readyWater()) mode = 'drain';
  root.innerHTML = drillView();
  wireDrill();
}

function wireSetup() {
  const form = root.querySelector('#setup');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const nb = { demo: false, dfu: {}, wsfu: {}, max: {} };
    FIXTURES.forEach(([k]) => { nb.dfu[k] = +f.get('dfu-' + k) || 0; nb.wsfu[k] = +f.get('wsfu-' + k) || 0; });
    SIZES.forEach((sz) => { nb.max[sz] = +f.get('max-' + sz) || 0; });
    if (!FIXTURES.some(([k]) => nb.dfu[k] > 0) || !SIZES.some((sz) => nb.max[sz] > 0)) {
      alert('Enter at least one fixture\'s DFU and at least one pipe size.');
      return;
    }
    book = nb; saveBook(); editing = false; drill = null; render();
  });
  root.querySelector('#demo').addEventListener('click', () => { book = JSON.parse(JSON.stringify(DEMO)); saveBook(); editing = false; drill = null; render(); });
  root.querySelector('#cancel')?.addEventListener('click', () => { editing = false; render(); });
}

function wireDrill() {
  root.querySelectorAll('input[name=mode]').forEach((r) => r.addEventListener('change', () => { mode = r.value; drill = null; render(); }));
  root.querySelector('#next').addEventListener('click', () => { drill = null; render(); root.querySelector('.drawing')?.scrollIntoView({ block: 'nearest' }); });
  root.querySelector('#edit').addEventListener('click', () => { editing = true; render(); });
  root.querySelector('#answers').addEventListener('submit', (e) => {
    e.preventDefault();
    const sol = solve();
    const f = new FormData(e.target);
    const ab = Object.fromEntries(FIXTURES.map(([k, a]) => [k, a]));
    let right = 0, total = 0;
    sol.forEach((r, i) => {
      const uOk = +f.get('u' + i) === r.total;
      const sOk = mode === 'water' || f.get('s' + i) === (r.size ? r.size + '"' : '');
      total += mode === 'water' ? 1 : 2; right += (uOk ? 1 : 0) + (mode !== 'water' && sOk ? 1 : 0);
      const cell = root.querySelector(`tr[data-row="${i}"] .res`);
      cell.innerHTML = uOk && sOk ? '<span class="good">✓</span>' : `<span class="bad">✗</span> <span class="fix">${r.total}${mode === 'water' ? '' : ' → ' + (r.size ? r.size + '"' : 'too big for your table')}</span>`;
    });
    const u = units();
    root.querySelector('#work').innerHTML = `
      <h3>${right} of ${total} right</h3>
      <ol class="workings">${sol.map((r, i) => `<li><b>${r.label}:</b> ${i ? `${sol[i - 1].total} from upstream + ` : ''}${r.br.map((k) => `${ab[k]} ${u[k]}`).join(' + ')} = <b>${r.total}</b>${mode === 'water' ? '' : ` → smallest size that takes ${r.total}: <b>${r.size ? r.size + '"' : 'none in your table'}</b>`}</li>`).join('')}</ol>
      ${mode === 'water' ? '' : '<p class="fine">On the real test also check your book\'s minimum sizes (some fixtures need a bigger pipe than their units say), length limits, and venting.</p>'}`;
  });
}

render();
