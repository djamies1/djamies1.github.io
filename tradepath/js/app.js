import { TRADES, STATES, LIVE, WA_PLUMBING, SOURCES, CONTACTS, LAST_CHECKED } from './data.js';

const app = document.getElementById('app');
const DATA = { plumbing: { wa: WA_PLUMBING } };

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '$' + n.toFixed(2);
const num = (n) => n.toLocaleString('en-US');
const tel = (p) => `<a class="tel" href="tel:+1${p.replace(/\D/g, '')}">${esc(p)}</a>`;
const stateName = (code) => (STATES.find(([c]) => c.toLowerCase() === code) || [, code.toUpperCase()])[1];
const tradeName = (id) => (TRADES.find((t) => t.id === id) || { name: id }).name;
const checked = new Date(LAST_CHECKED + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

function contactBlock(key) {
  const c = CONTACTS[key];
  if (!c) return '';
  return `<div class="contact">
    <span class="contact-name">${esc(c.name)}</span>
    ${tel(c.phone)}
    ${c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : ''}
    ${c.hours ? `<span class="contact-note">${esc(c.hours)}</span>` : ''}
  </div>`;
}
function linkOut(key, text) {
  const s = SOURCES[key];
  return s ? `<a class="out" href="${s.url}" target="_blank" rel="noopener">${esc(text || s.label)}<span aria-hidden="true"> ↗</span></a>` : '';
}
function sourcesBlock(keys) {
  return `<footer class="sources">
    <p class="checked">Last checked <strong>${checked}</strong> against the official sources below. Rules and fees change — always confirm with L&I before you pay.</p>
    <ul>${keys.map((k) => `<li>${linkOut(k)}</li>`).join('')}</ul>
  </footer>`;
}

function stepper(active, parts) {
  const labels = ['Trade', 'State', 'Path', 'Details'];
  return `<nav class="stepper" aria-label="Your progress"><ol>
    ${labels.map((l, i) => {
      const n = i + 1;
      const state = n < active ? 'done' : n === active ? 'now' : 'todo';
      const href = parts[i];
      const inner = `<span class="step-n">${n}</span><span class="step-l">${l}</span>${parts.vals?.[i] ? `<span class="step-v">${esc(parts.vals[i])}</span>` : ''}`;
      return `<li class="${state}" ${state === 'now' ? 'aria-current="step"' : ''}>${state === 'done' && href ? `<a href="${href}">${inner}</a>` : `<span>${inner}</span>`}</li>`;
    }).join('')}
  </ol></nav>`;
}

function steps(list) {
  return `<ol class="steps">${list.map((s) => `
    <li>
      <h3>${esc(s.title)}</h3>
      <p>${esc(s.body)}</p>
      ${s.link ? `<p>${linkOut(s.link)}</p>` : ''}
      ${s.contact ? contactBlock(s.contact) : ''}
    </li>`).join('')}</ol>`;
}

function costTable(rows, title = 'What it costs') {
  const total = rows.reduce((a, r) => (String(r[0]).startsWith('or ') ? a : a + r[1]), 0);
  return `<div class="cost">
    <h3>${esc(title)}</h3>
    <table><tbody>
      ${rows.map((r) => `<tr><th scope="row">${esc(r[0])}${r[2] ? ` <span class="payee">paid to ${esc(r[2])}</span>` : ''}</th><td>${money(r[1])}</td></tr>`).join('')}
    </tbody>
    ${rows.length > 1 && !rows.some((r) => String(r[0]).startsWith('or ')) ? `<tfoot><tr><th scope="row">Total</th><td>${money(total)}</td></tr></tfoot>` : ''}
    </table>
  </div>`;
}

// ---------- views ----------
function viewHome() {
  const wa = WA_PLUMBING;
  return `
  <section class="hero">
    <p class="kicker">Trade licenses, minus the runaround</p>
    <h1>Get your card.<br><span>Know every step.</span></h1>
    <p class="lede">What you need, what's on the test, how to actually sign up, and what to do if it goes sideways. Plain English. Free.</p>
  </section>

  <section class="stuck" aria-labelledby="stuck-h">
    <h2 id="stuck-h">Already on the path and stuck?</h2>
    <p class="sub">Washington plumbing</p>
    <ul class="stuck-list">
      ${wa.help.map((h) => `<li><a href="#/plumbing/wa/help/${h.id}"><span class="q">${esc(h.q)}</span><span class="a">${esc(h.short)}</span><span class="arrow" aria-hidden="true">→</span></a></li>`).join('')}
    </ul>
  </section>

  <section class="pick" aria-labelledby="pick-h">
    ${stepper(1, [])}
    <h2 id="pick-h">Pick your trade</h2>
    <ul class="trade-list">
      ${TRADES.map((t) => t.live
        ? `<li class="live"><a href="#/${t.id}"><span class="t-name">${esc(t.name)}</span><span class="t-blurb">${esc(t.blurb)}</span><span class="tag tag-live">Ready</span></a></li>`
        : `<li class="soon"><a href="#/soon/${t.id}"><span class="t-name">${esc(t.name)}</span><span class="t-blurb">${esc(t.blurb || '')}</span><span class="tag">Coming soon</span></a></li>`).join('')}
    </ul>
  </section>`;
}

function viewStates(trade) {
  const live = LIVE[trade] || [];
  return `
  ${stepper(2, ['#/', null, null, null].map((x) => x), )}
  <h1 class="page-h">${esc(tradeName(trade))}: where do you work?</h1>
  <p class="lede">Licenses are issued by each state (and in some places, by the city). Rules are different everywhere.</p>
  <ul class="state-live">
    ${live.map((s) => `<li><a href="#/${trade}/${s}"><span class="st-code">${s.toUpperCase()}</span><span class="st-name">${esc(stateName(s))}</span><span class="tag tag-live">Ready</span><span class="arrow" aria-hidden="true">→</span></a></li>`).join('')}
  </ul>
  <h2 class="minor-h">Other states</h2>
  <p>We're building these out one at a time. Pick yours to see what we know so far.</p>
  <ul class="state-grid">
    ${STATES.filter(([c]) => !live.includes(c.toLowerCase())).map(([c, n]) => `<li><a href="#/${trade}/${c.toLowerCase()}" title="${esc(n)}">${c}</a></li>`).join('')}
  </ul>`;
}

function viewSoon(trade, state) {
  const what = state ? `${tradeName(trade)} in ${stateName(state)}` : tradeName(trade);
  return `
  ${stepper(state ? 2 : 1, ['#/', `#/${trade}`])}
  <h1 class="page-h">${esc(what)} isn't ready yet.</h1>
  <p class="lede">We're doing this right instead of fast — every step checked against the official source. Washington plumbing is first.</p>
  <div class="panel">
    <h2>In the meantime</h2>
    <p>The U.S. Department of Labor keeps a basic list of who issues each license, by state. It won't tell you how to sign up for the test, but it'll tell you who to call.</p>
    <p>${linkOut('careerOneStop')}</p>
  </div>
  <p><a class="btn ghost" href="#/">← Back to start</a></p>`;
}

function hoursTape(certs, base) {
  const onTape = certs.filter((c) => c.hours !== null);
  const groups = {};
  onTape.forEach((c) => (groups[c.hours] ||= []).push(c));
  const max = 8000;
  const ticks = [];
  for (let h = 0; h <= max; h += 500) ticks.push(h);
  return `<figure class="tape" aria-label="Hours needed for each card">
    <div class="tape-marks">
      ${Object.entries(groups).map(([h, cs]) => `<div class="mark ${cs.some((c) => c.featured) ? 'featured' : ''}" style="--x:${(h / max) * 100}%">
        ${cs.map((c) => `<a href="${base}/${c.id}">${esc(c.code)}</a>`).join('')}
      </div>`).join('')}
    </div>
    <div class="tape-band">
      ${ticks.map((h) => `<span class="tick ${h % 2000 === 0 ? 'major' : ''}" style="--x:${(h / max) * 100}%">${h % 2000 === 0 ? `<b>${h === 0 ? '0' : num(h)}</b>` : ''}</span>`).join('')}
    </div>
    <figcaption>Hours of work experience needed. Every 2,000 hours = 1 year.</figcaption>
  </figure>`;
}

function viewPath(trade, state) {
  const d = DATA[trade][state];
  const base = `#/${trade}/${state}`;
  const order = ['pt00', 'pl03a', 'pl03', 'pl04', 'pl02', 'pl01', 'mg01', 'pl30'];
  const certs = order.map((id) => d.certs.find((c) => c.id === id));
  const row = (c) => `<li class="cert-row ${c.featured ? 'featured' : ''} tier-${c.tier}">
    <a href="${base}/${c.id}">
      <span class="c-code">${esc(c.code)}</span>
      <span class="c-main"><span class="c-name">${esc(c.name)}</span><span class="c-one">${esc(c.oneLine)}</span></span>
      <span class="c-hours">${c.hours === null ? (c.tier === 'addon' ? 'Add-on' : 'No hours') : c.hours === 0 ? 'Start here' : num(c.hours) + ' hrs'}</span>
      <span class="arrow" aria-hidden="true">→</span>
    </a></li>`;
  return `
  ${stepper(3, ['#/', `#/${trade}`], )}
  <h1 class="page-h">${esc(stateName(state))} ${esc(tradeName(trade).toLowerCase())}: pick your path</h1>
  <p class="lede">Everyone starts with a trainee card and banks hours. Where you stop depends on the work you want to do.</p>
  ${hoursTape(d.certs, base)}

  <h2 class="minor-h">The main ladder</h2>
  <ol class="cert-list">${['pt00', 'pl04', 'pl02', 'pl01'].map((id) => row(d.certs.find((c) => c.id === id))).join('')}</ol>

  <h2 class="minor-h">Specialties & add-ons</h2>
  <ul class="cert-list">${['pl03a', 'pl03', 'pl30', 'mg01'].map((id) => row(d.certs.find((c) => c.id === id))).join('')}</ul>

  <aside class="heads">
    <h2>Good to know</h2>
    <ul>${d.heads.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
  </aside>

  <section class="stuck compact">
    <h2>Stuck?</h2>
    <ul class="stuck-list">
      ${d.help.map((h) => `<li><a href="${base}/help/${h.id}"><span class="q">${esc(h.q)}</span><span class="a">${esc(h.short)}</span><span class="arrow" aria-hidden="true">→</span></a></li>`).join('')}
      <li><a href="${base}/test-centers"><span class="q">Where can I take the test?</span><span class="a">${d.centers.west.length + d.centers.east.length} PSI test centers in Washington.</span><span class="arrow" aria-hidden="true">→</span></a></li>
    </ul>
  </section>
  ${sourcesBlock(['lniCert', 'wac', 'rule2027'])}`;
}

function readyChecklist(cert, key) {
  const saved = JSON.parse(localStorage.getItem(key) || '{}');
  return `<ul class="checklist" data-key="${key}">
    ${cert.needs.map((n, i) => `<li><label><input type="checkbox" data-i="${i}" ${saved[i] ? 'checked' : ''}><span>${esc(n)}</span></label></li>`).join('')}
  </ul>
  <p class="check-status" aria-live="polite"></p>`;
}

function viewCert(trade, state, id) {
  const d = DATA[trade][state];
  const c = d.certs.find((x) => x.id === id);
  if (!c) return viewNotFound();
  const base = `#/${trade}/${state}`;
  const nexts = (c.next || []).map((n) => d.certs.find((x) => x.id === n)).filter(Boolean);
  const hasExam = !!c.exam;
  const toc = [
    ['what', 'What it is'],
    ['need', 'What you need'],
    hasExam && ['test', 'The test'],
    c.study && ['study', 'What to study'],
    hasExam && ['signup', 'How to sign up'],
    c.apply && ['apply', 'How to get it'],
    c.cost && ['cost', 'Cost'],
    c.keep && ['keep', 'Keeping it'],
  ].filter(Boolean);

  return `
  ${stepper(4, ['#/', `#/${trade}`, base], )}
  <header class="cert-head">
    <p class="kicker">${esc(stateName(state))} · ${esc(c.code)}</p>
    <h1>${esc(c.name)}</h1>
    <p class="lede">${esc(c.oneLine)}</p>
    <dl class="facts">
      <div><dt>Hours</dt><dd>${c.hours === null ? '—' : c.hours === 0 ? 'None' : num(c.hours)}</dd></div>
      ${c.years ? `<div><dt>Min. years</dt><dd>${c.years}</dd></div>` : ''}
      <div><dt>Test</dt><dd>${hasExam ? `${c.exam.parts.length} part${c.exam.parts.length > 1 ? 's' : ''}` : 'No test'}</dd></div>
      ${hasExam ? `<div><dt>To pass</dt><dd>${c.exam.pass}%</dd></div>` : ''}
    </dl>
    <nav class="toc" aria-label="On this page">${toc.map(([a, l]) => `<a href="#${a}" data-jump>${l}</a>`).join('')}</nav>
  </header>

  <section id="what" class="block">
    <h2>What it is</h2>
    <p class="big">${esc(c.lets)}</p>
  </section>

  <section id="need" class="block">
    <h2>What you need</h2>
    ${hasExam ? '<p class="sub">Tick off what you\'ve got. It saves on this phone.</p>' + readyChecklist(c, `tp:${state}:${c.id}`) : `<ul class="plain">${c.needs.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>`}
    ${c.notCount ? `<div class="warn"><h3>These hours DON'T count</h3><ul>${c.notCount.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}
  </section>

  ${hasExam ? `<section id="test" class="block">
    <h2>The test</h2>
    <p class="sub">Run by ${esc(d.examVendor)} on a computer. ${esc(d.codeBook)}.</p>
    <ol class="parts">
      ${c.exam.parts.map((p, i) => `<li>
        <span class="p-n">Part ${i + 1}</span>
        <h3>${esc(p.name)}</h3>
        <p class="p-meta"><span>${p.questions} questions</span><span>${p.minutes} min</span><span>${esc(p.book)}</span><span>${c.exam.pass}% to pass</span></p>
        ${p.what ? `<p>${esc(p.what)}</p>` : ''}
      </li>`).join('')}
    </ol>
    ${c.exam.provided ? `<p class="tables">They give you Tables <strong>${c.exam.provided.join(', ')}</strong>. They do <strong>not</strong> give you Table <strong>${c.exam.notProvided.join(', ')}</strong>.</p>` : ''}
    ${c.exam.allParts ? `<div class="note">${esc(c.exam.allParts)}</div>` : ''}
    ${c.exam.covers ? `<p>${esc(c.exam.covers)}</p>` : ''}
  </section>` : ''}

  ${c.study ? `<section id="study" class="block">
    <h2>What to study</h2>
    <div class="study">${c.study.map((s) => `<div><h3>${esc(s.title)}</h3><p>${esc(s.body)}</p></div>`).join('')}</div>
    <p class="sub">Practice drills for the drawing parts are on our list. They'll be free.</p>
  </section>` : ''}

  ${hasExam ? `<section id="signup" class="block">
    <h2>How to sign up for the test</h2>
    <p class="sub">Same steps for every Washington plumbing exam. You can do every one of these yourself.</p>
    ${steps(d.signup)}
    <p><a class="btn" href="${base}/test-centers">See test center towns →</a></p>
    <p class="sub">Failed before? <a href="${base}/help/failed-a-part">Here's how retakes work →</a></p>
  </section>` : ''}

  ${c.apply ? `<section id="apply" class="block"><h2>How to get it</h2><ul class="plain">${c.apply.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>` : ''}

  ${c.cost ? `<section id="cost" class="block">${costTable(c.cost, 'What it costs (first try)')}</section>` : ''}

  ${c.keep ? `<section id="keep" class="block"><h2>Keeping it</h2><ul class="plain">${c.keep.map((k) => `<li>${esc(k)}</li>`).join('')}</ul></section>` : ''}

  ${nexts.length ? `<section class="block next">
    <h2>Where it leads</h2>
    <ul class="next-list">${nexts.map((n) => `<li><a href="${base}/${n.id}"><span class="c-code">${esc(n.code)}</span> ${esc(n.name)}<span class="arrow" aria-hidden="true">→</span></a></li>`).join('')}</ul>
  </section>` : ''}

  ${sourcesBlock(c.sources)}`;
}

function viewHelp(trade, state, id) {
  const d = DATA[trade][state];
  const h = d.help.find((x) => x.id === id);
  if (!h) return viewNotFound();
  const base = `#/${trade}/${state}`;
  return `
  <p class="crumb"><a href="${base}">← ${esc(stateName(state))} ${esc(tradeName(trade).toLowerCase())}</a></p>
  <header class="help-head">
    <p class="kicker">Stuck?</p>
    <h1>${esc(h.q)}</h1>
    <p class="lede">${esc(h.intro)}</p>
  </header>
  ${steps(h.steps)}
  ${h.watch ? `<div class="warn"><h3>Watch out</h3><ul>${h.watch.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>` : ''}
  ${h.cost ? costTable(h.cost, 'What a retake costs') : ''}
  ${id === 'no-help-at-work' ? `<section class="block"><h2>The sign-up steps</h2>${steps(d.signup)}</section>` : ''}
  ${sourcesBlock(h.sources)}`;
}

function viewCenters(trade, state) {
  const d = DATA[trade][state];
  const base = `#/${trade}/${state}`;
  return `
  <p class="crumb"><a href="${base}">← ${esc(stateName(state))} ${esc(tradeName(trade).toLowerCase())}</a></p>
  <h1 class="page-h">Where to take the test</h1>
  <p class="lede">Washington plumbing exams are only given at PSI test centers in Washington. You pick the center when you book.</p>
  <div class="centers">
    <div><h2>West side</h2><ul>${d.centers.west.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></div>
    <div><h2>East side</h2><ul>${d.centers.east.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></div>
  </div>
  <p class="note">${esc(d.centers.note)}</p>
  <div class="panel">
    <h2>Open dates</h2>
    <p>PSI doesn't publish open seats publicly — you see them once you log in to book. You need your L&I approval first.</p>
    <p>${linkOut('psiSchedule', 'Book with PSI')}</p>
    ${contactBlock('psi')}
    ${contactBlock('psiCancel')}
    <p class="contact-note">${esc(CONTACTS.psiCancel.note)}</p>
  </div>
  ${sourcesBlock(['psiBulletin', 'psiSchedule'])}`;
}

function viewAbout() {
  return `
  <h1 class="page-h">About TradePath</h1>
  <p class="lede">Started because a plumber we know kept hitting walls just trying to sign up for a test. The information exists — it's just scattered across the state, the testing company, and whoever at your shop used to know.</p>
  <div class="panel">
    <h2>How we check facts</h2>
    <p>Every page is checked against the official state rules, the state agency's pages, and the testing company's candidate bulletin, and shows the date we last checked. We never copy code-book text or real exam questions.</p>
  </div>
  <div class="panel">
    <h2>The fine print</h2>
    <p>TradePath is not part of, or endorsed by, Washington L&I, PSI, or any state agency. This is a guide, not legal advice. Rules and fees change — always confirm with the agency before you pay or schedule anything.</p>
  </div>
  <p><a class="btn" href="#/">Start →</a></p>`;
}

function viewNotFound() {
  return `<h1 class="page-h">Can't find that page.</h1><p><a class="btn" href="#/">Back to start →</a></p>`;
}

// ---------- router ----------
function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [a, b, c, d] = parts;
  let html;
  if (!a) html = viewHome();
  else if (a === 'about') html = viewAbout();
  else if (a === 'soon') html = viewSoon(b);
  else if (!TRADES.find((t) => t.id === a)) html = viewNotFound();
  else if (!TRADES.find((t) => t.id === a).live) html = viewSoon(a);
  else if (!b) html = viewStates(a);
  else if (!(LIVE[a] || []).includes(b)) html = viewSoon(a, b);
  else if (!c) html = viewPath(a, b);
  else if (c === 'help') html = viewHelp(a, b, d);
  else if (c === 'test-centers') html = viewCenters(a, b);
  else html = viewCert(a, b, c);

  app.innerHTML = `<div class="view">${html}</div>`;
  const h1 = app.querySelector('h1');
  document.title = h1 ? `${h1.textContent.trim()} · TradePath` : 'TradePath';
  window.scrollTo(0, 0);
  if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  wireChecklists();
}

function wireChecklists() {
  app.querySelectorAll('.checklist').forEach((ul) => {
    const key = ul.dataset.key;
    const status = ul.nextElementSibling;
    const update = () => {
      const boxes = [...ul.querySelectorAll('input')];
      const done = boxes.filter((b) => b.checked).length;
      status.textContent = done === boxes.length ? 'All set — you\'re ready to send in the exam application. Steps are below.' : `${done} of ${boxes.length} done.`;
      status.classList.toggle('ready', done === boxes.length);
    };
    ul.addEventListener('change', (e) => {
      const saved = JSON.parse(localStorage.getItem(key) || '{}');
      saved[e.target.dataset.i] = e.target.checked;
      localStorage.setItem(key, JSON.stringify(saved));
      update();
    });
    update();
  });
}

// In-page jump links (the router owns the hash).
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-jump]');
  if (!a) return;
  e.preventDefault();
  const el = document.getElementById(a.getAttribute('href').slice(1));
  if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});

window.addEventListener('hashchange', route);
route();
