// Pure page renderers: data in, HTML string out. Used by build.mjs.
import { TRADES, STATES, LIVE, WA_PLUMBING as WA, SOURCES, CONTACTS, LAST_CHECKED } from './data.js';

export const BASE = '/tradepath/';
export const SITE = 'https://djamies1.github.io';
const u = (p = '') => BASE + p;
const W = (p = '') => u('plumbing/wa/' + p);

// ---------- helpers ----------
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '$' + n.toFixed(2);
const num = (n) => n.toLocaleString('en-US');
const tel = (p) => `<a class="tel" href="tel:+1${p.replace(/\D/g, '')}">${esc(p)}</a>`;
const stateName = (code) => (STATES.find(([c]) => c.toLowerCase() === code) || [, code.toUpperCase()])[1];
const checked = new Date(LAST_CHECKED + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const cert = (id) => WA.certs.find((c) => c.id === id);
const certHref = (c) => W(c.slug + '/');
const arrow = '<span class="arrow" aria-hidden="true">→</span>';
const list = (items, cls = 'plain') => `<ul class="${cls}">${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;

function contactBlock(key) {
  const c = CONTACTS[key];
  if (!c) return '';
  return `<div class="contact">
    <span class="contact-name">${esc(c.name)}</span>
    ${tel(c.phone)}
    ${c.email ? `<a class="mail" href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : ''}
    ${c.hours ? `<span class="contact-note">${esc(c.hours)}</span>` : ''}
  </div>`;
}
function linkOut(key, text) {
  const s = SOURCES[key];
  return s ? `<a class="out" href="${s.url}" target="_blank" rel="noopener">${esc(text || s.label)}<span class="sr"> (opens official site)</span><span aria-hidden="true"> ↗</span></a>` : '';
}
function sourcesBlock(keys) {
  return `<footer class="sources">
    <p class="checked">Last checked <strong>${checked}</strong> against the official sources below. Rules and fees change — confirm with L&amp;I before you pay.</p>
    <ul>${keys.map((k) => `<li>${linkOut(k)}</li>`).join('')}</ul>
    <p><button type="button" class="btn ghost share" data-share hidden>Send this page to someone</button></p>
    <p class="report">Something wrong or out of date? <a href="${u('about/#report')}">Tell us</a>.</p>
  </footer>`;
}
function steps(items) {
  return `<ol class="steps">${items.map((s) => `
    <li>
      <h3>${esc(s.title)}</h3>
      <p>${esc(s.body)}</p>
      ${s.link ? `<p>${linkOut(s.link)}</p>` : ''}
      ${s.href ? `<p><a class="more" href="${W(s.href.includes('#') ? s.href.replace('#', '/#') : s.href + '/')}">Read more ${arrow}</a></p>` : ''}
      ${s.contact ? contactBlock(s.contact) : ''}
    </li>`).join('')}</ol>`;
}
function costTable(rows, title = 'What it costs', note) {
  const hasOr = rows.some((r) => String(r[0]).startsWith('or '));
  const total = rows.reduce((a, r) => a + r[1], 0);
  return `<div class="cost">
    <h3>${esc(title)}</h3>
    <table><tbody>
      ${rows.map((r) => `<tr><th scope="row">${esc(r[0])}${r[2] ? ` <span class="payee">paid to ${esc(r[2])}</span>` : ''}</th><td>${money(r[1])}</td></tr>`).join('')}
    </tbody>
    ${rows.length > 1 && !hasOr ? `<tfoot><tr><th scope="row">Total</th><td>${money(total)}</td></tr></tfoot>` : ''}
    </table>
    ${note ? `<p class="fine">${esc(note)}</p>` : ''}
  </div>`;
}
function stepper(active, links = []) {
  const labels = ['Trade', 'State', 'Path', 'Details'];
  return `<nav class="stepper" aria-label="Your progress"><ol>
    ${labels.map((l, i) => {
      const n = i + 1;
      const st = n < active ? 'done' : n === active ? 'now' : 'todo';
      const inner = `<span class="step-n">${n}</span><span class="step-l">${l}</span>`;
      return `<li class="${st}"${st === 'now' ? ' aria-current="step"' : ''}>${st === 'done' && links[i] ? `<a href="${links[i]}">${inner}</a>` : `<span>${inner}</span>`}</li>`;
    }).join('')}
  </ol></nav>`;
}
const waSteps = (n) => stepper(n, [u(), u('plumbing/'), W()]);
function crumb(href, text) { return `<p class="crumb"><a href="${href}">← ${esc(text)}</a></p>`; }

function stuckList(items) {
  return `<ul class="stuck-list">${items.map((h) => `<li><a href="${h.href}"><span class="q">${esc(h.q)}</span><span class="a">${esc(h.a)}</span>${arrow}</a></li>`).join('')}</ul>`;
}
const helpItems = (ids) => (ids ? ids.map((id) => WA.help.find((h) => h.id === id)) : WA.help).map((h) => ({ href: W(`help/${h.id}/`), q: h.q, a: h.short }));

// ---------- layout ----------
const SUBNAV = [
  ['', 'Overview'], ['start/', 'Get started'], ['hours/', 'Hours'], ['classes/', 'Classes'],
  ['exam/', 'The exam'], ['study/', 'Study'], ['tools/', 'Tools'], ['help/', 'Help'],
];

export function layout({ path, title, description, body, wa = false, noindex = false, scripts = [], jsonld = null }) {
  const canonical = SITE + u(path);
  const subnav = wa ? `<nav class="subnav" aria-label="Washington plumbing"><div class="subnav-in">
      <span class="subnav-label">WA Plumbing</span>
      ${SUBNAV.map(([p, l]) => {
        const href = W(p);
        const cur = u(path) === href || (p && u(path).startsWith(href) && p !== '');
        return `<a href="${href}"${cur ? ' aria-current="page"' : ''}>${l}</a>`;
      }).join('')}
    </div></nav>` : '';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  ${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">`}
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${canonical}">
  <meta name="theme-color" content="#f4efe6">
  <link rel="manifest" href="${u('manifest.webmanifest')}">
  <link rel="icon" href="${u('assets/icon.svg')}" type="image/svg+xml">
  <link rel="apple-touch-icon" href="${u('assets/icon-192.png')}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,500..900&family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${u('assets/styles.css')}">
  ${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\u003c')}</script>` : ''}
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="masthead">
    <a class="brand" href="${u()}" aria-label="TradePath home">
      <svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="6"/><path d="M6 22h20M10 22v-5M14 22v-8M18 22v-5M22 22v-11"/></svg>
      <span>TradePath</span>
    </a>
    <nav class="top-nav" aria-label="Main">
      <a href="${W()}"${wa ? ' aria-current="true"' : ''}>WA Plumbing</a>
      <a href="${u('about/')}"${path === 'about/' ? ' aria-current="page"' : ''}>About</a>
    </nav>
  </header>
  ${subnav}
  <main id="main" tabindex="-1"><div class="view">
${body}
  </div></main>
  <footer class="site-foot">
    <div class="foot-in">
      <p><strong>TradePath</strong> is a free, plain-English guide to trade licenses. It is not part of, or endorsed by, Washington L&amp;I, PSI, or any government agency. Not legal advice — always confirm with the agency before you pay or schedule.</p>
      <p class="foot-links"><a href="${W('words/')}">Plain-English dictionary</a> <a href="${u('about/')}">How we check facts</a> <a href="${u('about/#report')}">Report a mistake</a></p>
    </div>
  </footer>
  <script type="module" src="${u('assets/app.js')}"></script>
  ${scripts.map((s) => `<script type="module" src="${u('assets/' + s)}"></script>`).join('\n  ')}
</body>
</html>
`;
}

// ---------- hours tape ----------
function hoursTape({ you = false } = {}) {
  const groups = {};
  WA.certs.filter((c) => c.hours !== null).forEach((c) => (groups[c.hours] ||= []).push(c));
  const max = 8000;
  const ticks = [];
  for (let h = 0; h <= max; h += 500) ticks.push(h);
  return `<figure class="tape" aria-label="Hours of experience needed for each Washington plumbing card">
    <div class="tape-marks">
      ${Object.entries(groups).map(([h, cs]) => `<div class="mark${cs.some((c) => c.featured) ? ' featured' : ''}" style="--x:${(h / max) * 100}%">
        ${cs.map((c) => `<a href="${certHref(c)}" title="${esc(c.name)} — ${num(c.hours)} hours">${esc(c.code)}</a>`).join('')}
      </div>`).join('')}
    </div>
    <div class="tape-band">
      ${ticks.map((h) => `<span class="tick${h % 2000 === 0 ? ' major' : ''}" style="--x:${(h / max) * 100}%">${h % 2000 === 0 ? `<b>${h === 0 ? '0' : num(h)}</b>` : ''}</span>`).join('')}
      ${you ? '<span class="you" hidden><span class="you-fill"></span></span>' : ''}
    </div>
    <figcaption>Hours of work experience needed. Every 2,000 hours = 1 year.${you ? ' <span class="you-label" hidden></span>' : ''}</figcaption>
  </figure>`;
}

// ===========================================================================
// Pages
// ===========================================================================

export function pageHome() {
  const body = `
  <section class="hero">
    <p class="kicker">Trade licenses, minus the runaround</p>
    <h1>Get your card.<br><span>Know every step.</span></h1>
    <p class="lede">What you need, what's on the test, how to actually sign up, and what to do when it goes sideways. Plain English. Free.</p>
  </section>

  <section class="stuck" aria-labelledby="stuck-h">
    <h2 id="stuck-h">Already on the path and stuck?</h2>
    <p class="sub">Washington plumbing</p>
    ${stuckList(helpItems(['failed-a-part', 'no-help-at-work', 'hours-missing', 'card-expired']))}
    <p class="more-row"><a class="more" href="${W('help/')}">All help topics ${arrow}</a></p>
  </section>

  <section class="pick" aria-labelledby="pick-h">
    ${stepper(1)}
    <h2 id="pick-h">Pick your trade</h2>
    <ul class="trade-list">
      ${TRADES.map((t) => t.live
        ? `<li class="live"><a href="${u(t.id + '/')}"><span class="t-name">${esc(t.name)}</span><span class="t-blurb">${esc(t.blurb)}</span><span class="tag tag-live">Ready</span></a></li>`
        : `<li class="soon"><a href="${u('soon/' + t.id + '/')}"><span class="t-name">${esc(t.name)}</span><span class="t-blurb">${esc(t.blurb || '')}</span><span class="tag">Coming soon</span></a></li>`).join('')}
    </ul>
  </section>`;
  return layout({ path: '', title: 'TradePath — trade licenses, minus the runaround', description: 'Plain-English, step-by-step guide to getting your trade license: what you need, what\'s on the test, how to sign up, and what to do if you fail. Starting with Washington plumbing.', body });
}

export function pageStates() {
  const live = LIVE.plumbing;
  const body = `
  ${stepper(2, [u()])}
  <h1 class="page-h">Plumbing: where do you work?</h1>
  <p class="lede">Licenses are issued by each state — and in some places, by the city. The rules are different everywhere.</p>
  <ul class="state-live">
    ${live.map((s) => `<li><a href="${u(`plumbing/${s}/`)}"><span class="st-code">${s.toUpperCase()}</span><span class="st-name">${esc(stateName(s))}</span><span class="tag tag-live">Ready</span>${arrow}</a></li>`).join('')}
  </ul>
  <h2 class="minor-h">Other states</h2>
  <p>We're building these one at a time, checking every step against the official source. Pick yours to see where to look in the meantime.</p>
  <ul class="state-grid">
    ${STATES.filter(([c]) => !live.includes(c.toLowerCase())).map(([c, n]) => `<li><a href="${u('plumbing/coming-soon/')}?state=${c}" title="${esc(n)}"><abbr title="${esc(n)}">${c}</abbr></a></li>`).join('')}
  </ul>`;
  return layout({ path: 'plumbing/', title: 'Plumbing license by state · TradePath', description: 'Pick your state to see how to get a plumbing license there, step by step.', body });
}

export function pageSoon(trade) {
  const t = TRADES.find((x) => x.id === trade);
  const name = t ? t.name : 'This state';
  const body = `
  ${stepper(trade ? 1 : 2, [u(), u('plumbing/')])}
  <h1 class="page-h"><span data-soon-name>${esc(name)}</span> isn't ready yet.</h1>
  <p class="lede">We'd rather do it right than fast — every step checked against the official source. Washington plumbing is first.</p>
  <div class="panel">
    <h2>In the meantime</h2>
    <p>The U.S. Department of Labor keeps a basic list of who issues each license, by state. It won't walk you through signing up for the test, but it'll tell you who to call.</p>
    <p>${linkOut('careerOneStop')}</p>
  </div>
  <div class="panel">
    <h2>Want yours next?</h2>
    <p>Tell us your trade and state. The most-asked-for go first.</p>
    <p><a class="btn ghost" href="${u('about/#report')}">Ask for your state ${arrow}</a></p>
  </div>`;
  return layout({ path: trade ? `soon/${trade}/` : 'plumbing/coming-soon/', title: `${name} — coming soon · TradePath`, description: 'This trade or state is coming soon to TradePath.', body, noindex: true });
}

export function pageOverview() {
  const row = (c) => `<li class="cert-row${c.featured ? ' featured' : ''} tier-${c.tier}">
    <a href="${certHref(c)}">
      <span class="c-code">${esc(c.code)}</span>
      <span class="c-main"><span class="c-name">${esc(c.name)}</span><span class="c-one">${esc(c.oneLine)}</span></span>
      <span class="c-hours">${c.hours === null ? (c.tier === 'addon' ? 'Add-on' : 'No hours') : c.hours === 0 ? 'Start here' : num(c.hours) + ' hrs'}</span>
      ${arrow}
    </a></li>`;
  const body = `
  ${waSteps(3)}
  <h1 class="page-h">Washington plumbing: pick your path</h1>
  <p class="lede">Everyone starts with a trainee card and banks hours. Where you stop depends on the work you want to do.</p>
  <section class="finder" aria-labelledby="finder-h">
    <h2 id="finder-h">Where are you right now?</h2>
    <ul class="finder-list">
      ${[
        ['start/', 'Not in the trade yet'],
        ['hours/', 'Trainee, banking hours'],
        ['exam/#signup', 'Ready to sign up for the test'],
        ['help/failed-a-part/', 'Failed part of the test'],
        ['help/passed/', 'Just passed'],
        ['beyond/', 'Licensed — what&#39;s next?'],
        ['help/moving-to-wa/', 'Licensed in another state'],
      ].map(([h, l]) => `<li><a href="${W(h)}">${l}${arrow}</a></li>`).join('')}
    </ul>
  </section>
  <h2 class="minor-h">Every card, by hours</h2>
  ${hoursTape()}
  <p class="tape-cta"><a class="more" href="${W('tools/hours-tracker/')}">Track your own hours on this tape ${arrow}</a></p>

  <h2 class="minor-h">The main ladder</h2>
  <ol class="cert-list">${['pt00', 'pl04', 'pl02', 'pl01'].map((id) => row(cert(id))).join('')}</ol>

  <h2 class="minor-h">Specialties &amp; add-ons</h2>
  <ul class="cert-list">${['pl03a', 'pl03', 'pl30', 'mg01'].map((id) => row(cert(id))).join('')}</ul>

  <section class="road" aria-labelledby="road-h">
    <h2 id="road-h" class="minor-h">The whole road, start to finish</h2>
    <ol class="road-list">
      ${WA.journey.map((j, i) => `<li><a href="${W(j.href.includes('#') ? j.href.replace('#', '/#') : j.href + '/')}"><span class="r-n">${i + 1}</span><span class="r-main"><span class="r-name">${esc(j.n)}</span><span class="r-d">${esc(j.d)}</span></span>${arrow}</a></li>`).join('')}
    </ol>
  </section>

  <section class="beyond-teaser">
    <h2>Is there anything above journey level?</h2>
    <p>Not in Washington — there's no master plumber license here. After journey level you can add medical gas, start your own company, or add a second trade.</p>
    <p><a class="more" href="${W('beyond/')}">What comes after journey level ${arrow}</a></p>
  </section>

  <aside class="heads">
    <h2>Good to know</h2>
    ${list(WA.heads)}
  </aside>

  <section class="stuck compact">
    <h2>Stuck?</h2>
    ${stuckList([...helpItems(['failed-a-part', 'no-help-at-work', 'hours-missing', 'card-expired', 'moving-to-wa']),
      { href: W('test-centers/'), q: 'Where can I take the test?', a: `${WA.centers.west.length + WA.centers.east.length} PSI test centers in Washington.` }])}
  </section>
  ${sourcesBlock(['lniCert', 'wac', 'rcw', 'essb6197'])}`;
  return layout({ path: 'plumbing/wa/', wa: true, title: 'Washington plumbing license: every path, step by step · TradePath', description: 'Every Washington plumbing certificate — trainee to journey level (PL01) and specialties — with hours, tests, costs, and how to sign up.', body });
}

export function pageCert(c) {
  const nexts = (c.next || []).map(cert).filter(Boolean);
  const hasExam = !!c.exam;
  const isThreePart = hasExam && c.exam.parts.length === 3;
  const toc = [
    ['what', 'What it is'], ['need', 'What you need'],
    hasExam && ['test', 'The test'],
    c.studyLink && ['study', 'What to study'],
    hasExam && ['signup', 'How to sign up'],
    c.apply && ['apply', 'How to get it'],
    c.cost && ['cost', 'Cost'],
    c.keep && ['keep', 'Keeping it'],
  ].filter(Boolean);

  const body = `
  ${waSteps(4)}
  <header class="cert-head">
    <p class="kicker">Washington · ${esc(c.code)}</p>
    <h1>${esc(c.name)}</h1>
    <p class="lede">${esc(c.oneLine)}</p>
    <dl class="facts">
      <div><dt>Hours</dt><dd>${c.hours === null ? '—' : c.hours === 0 ? 'None' : num(c.hours)}</dd></div>
      ${c.years ? `<div><dt>Min. years</dt><dd>${c.years}</dd></div>` : ''}
      <div><dt>Test</dt><dd>${hasExam ? `${c.exam.parts.length} part${c.exam.parts.length > 1 ? 's' : ''}` : 'No test'}</dd></div>
      ${hasExam ? `<div><dt>To pass</dt><dd>${c.exam.pass}%</dd></div>` : ''}
    </dl>
    <nav class="toc" aria-label="On this page">${toc.map(([a, l]) => `<a href="#${a}">${l}</a>`).join('')}</nav>
  </header>

  <section id="what" class="block">
    <h2>What it lets you do</h2>
    <p class="big">${esc(c.lets)}</p>
  </section>

  <section id="need" class="block">
    <h2>What you need</h2>
    ${hasExam ? `<p class="sub">Tick off what you've got. It saves on this device.</p>
    <ul class="checklist" data-key="tp:wa:${c.id}">
      ${c.needs.map((n, i) => `<li><label><input type="checkbox" data-i="${i}"><span>${esc(n)}</span></label></li>`).join('')}
    </ul>
    <p class="check-status" aria-live="polite"></p>` : list(c.needs)}
    ${c.hours ? `<p><a class="more" href="${W('tools/hours-tracker/')}">Check your hours with the tracker ${arrow}</a></p>` : ''}
    ${c.notCount ? `<div class="warn"><h3>These hours DON'T count</h3>${list(c.notCount, '')}</div>` : ''}
  </section>

  ${hasExam ? `<section id="test" class="block">
    <h2>The test</h2>
    <p class="sub">Run by ${esc(WA.examVendor)} on a computer, at a PSI test center in Washington. Based on the ${esc(WA.codeBook)}.</p>
    <ol class="parts">
      ${c.exam.parts.map((p, i) => `<li>
        ${c.exam.parts.length > 1 ? `<span class="p-n">Part ${i + 1}</span>` : ''}
        <h3>${esc(p.name)}</h3>
        <p class="p-meta"><span>${p.questions} questions</span><span>${p.minutes} min</span><span>${esc(p.book)}</span><span>${c.exam.pass}% to pass</span></p>
        ${p.what ? `<p>${esc(p.what)}</p>` : ''}
        <p class="p-math">Pass = at least ${Math.ceil(p.questions * c.exam.pass / 100)} right. You can miss ${p.questions - Math.ceil(p.questions * c.exam.pass / 100)}.</p>
      </li>`).join('')}
    </ol>
    ${c.exam.provided ? `<p class="tables">They give you Tables <strong>${c.exam.provided.join(', ')}</strong>. They do <strong>not</strong> give you Table <strong>${c.exam.notProvided.join(', ')}</strong>.</p>` : ''}
    ${c.exam.allParts ? `<div class="note">${esc(c.exam.allParts)}</div>` : ''}
  </section>` : ''}

  ${c.studyLink ? `<section id="study" class="block">
    <h2>What to study</h2>
    <ul class="study-short">
      <li><strong>The right book:</strong> 2015 UPC with Washington amendments — not the newer code you may use on the job. Confirm with L&amp;I before you buy.</li>
      <li><strong>Closed book:</strong> you can't bring it in. You have to know it.</li>
      <li><strong>Table 703.2 isn't given to you.</strong> Know it cold for the waste &amp; vent drawing.</li>
      <li><strong>Drill the drawings.</strong> 25 questions each — miss 8 and you fail that part.</li>
    </ul>
    <p class="btn-row"><a class="btn" href="${W('study/')}">Full study guide ${arrow}</a> <a class="btn ghost" href="${W('study/sizing-practice/')}">Sizing practice</a></p>
  </section>` : ''}

  ${hasExam ? `<section id="signup" class="block">
    <h2>How to sign up for the test</h2>
    ${c.signup ? steps(c.signup) : `<p class="sub">The same steps for every Washington plumbing exam. You can do every one of them yourself.</p>
    ${steps(WA.signup)}`}
    <p class="btn-row"><a class="btn ghost" href="${W('exam/#day')}">Exam-day checklist</a> <a class="btn ghost" href="${W('test-centers/')}">Test center towns</a></p>
    ${isThreePart ? `<p class="sub">Failed before? <a href="${W('help/failed-a-part/')}">Here's how retakes work ${arrow}</a></p>` : ''}
  </section>` : ''}

  ${c.apply ? `<section id="apply" class="block"><h2>How to get it</h2>${list(c.apply)}<p>${linkOut('traineeForm')}</p></section>` : ''}

  ${c.cost ? `<section id="cost" class="block">${costTable(c.cost, hasExam ? 'What it costs (first try)' : 'What it costs', c.costNote)}
    ${c.id === 'pl01' ? costTable([['Trainee card, 4 years at $60', WA.fees.trainee * 4, 'L&I'], ['L&I exam application', WA.fees.examApp, 'L&I'], ['PSI exam (all 3 parts)', WA.fees.psiFull, 'PSI'], ['Journey level certificate', WA.fees.cert, 'L&I']], 'The whole road, trainee to card', 'Minimum fees at current rates. Plus your classes (8 hours a year, 16 before the test, prices vary by provider), the code book, and any retakes. L&I fees change each July 1.') : ''}
  </section>` : ''}

  ${c.keep ? `<section id="keep" class="block"><h2>Keeping it</h2>${list(c.keep)}</section>` : ''}

  ${nexts.length ? `<section class="block next">
    <h2>Where it leads</h2>
    <ul class="next-list">${nexts.map((n) => `<li><a href="${certHref(n)}"><span class="c-code">${esc(n.code)}</span> ${esc(n.name)}${arrow}</a></li>`).join('')}</ul>
  </section>` : ''}
  ${c.id === 'pl01' ? `<section class="beyond-teaser"><h2>What's above journey level?</h2><p>In Washington, nothing — it's the top certificate. Here's what you can do next.</p><p><a class="more" href="${W('beyond/')}">Beyond journey level ${arrow}</a></p></section>` : ''}

  ${sourcesBlock(c.sources)}`;
  return layout({ path: `plumbing/wa/${c.slug}/`, wa: true, title: `${c.name} (${c.code}) — Washington · TradePath`, description: `${c.name} in Washington: ${c.oneLine} Hours, test, cost, and how to sign up.`, body });
}

export function pageStart() {
  const s = WA.start;
  const body = `
  ${crumb(W(), 'Washington plumbing')}
  <header class="help-head">
    <p class="kicker">Step 1</p>
    <h1>Becoming a plumber in Washington</h1>
    <p class="lede">${esc(s.intro)}</p>
  </header>
  <section class="block">
    <h2>Get your trainee card first</h2>
    <p class="big">$60, no test, 16 or older. Hours you work before it's approved don't count.</p>
    <p><a class="btn" href="${certHref(cert('pt00'))}">Trainee card: how to get it ${arrow}</a></p>
  </section>
  <section class="block">
    <h2>Two ways in</h2>
    <div class="routes">
      ${s.routes.map((r) => `<div class="route">
        <h3>${esc(r.name)}</h3>
        <p>${esc(r.body)}</p>
        <div class="pc"><div><h4>Good</h4>${list(r.pros, 'pros')}</div><div><h4>Watch for</h4>${list(r.cons, 'cons')}</div></div>
      </div>`).join('')}
    </div>
  </section>
  <section class="block">
    <h2>Finding work</h2>
    ${list(s.findWork)}
    <p class="link-row">${linkOut('lniVerify', 'L&I Verify — look up registered contractors')} ${linkOut('arts', 'ARTS — search apprenticeship programs')} ${linkOut('apprenticePrep', 'Apprenticeship prep programs')}</p>
    <div class="warn"><h3>Watch out</h3><p>${esc(s.warn)}</p></div>
  </section>
  <section class="block">
    <h2>Then: bank your hours</h2>
    <p>From your first day, keep a log and get your hours signed every year. It's the part that trips up the most people.</p>
    <p><a class="btn" href="${W('hours/')}">How hours work ${arrow}</a></p>
  </section>
  ${sourcesBlock(['lniTrainee', 'apprentice', 'apprenticePrep', 'arts', 'rcw'])}`;
  return layout({ path: 'plumbing/wa/start/', wa: true, title: 'How to become a plumber in Washington · TradePath', description: 'Start as a plumber in Washington: get your trainee card, find a registered employer or apprenticeship, and start banking hours.', body });
}

export function pageHours() {
  const h = WA.hoursRules;
  const body = `
  ${crumb(W(), 'Washington plumbing')}
  <header class="help-head">
    <p class="kicker">The part that trips people up</p>
    <h1>Your hours &amp; affidavits</h1>
    <p class="lede">Hours are everything. They only count if they're worked the right way and written down the right way.</p>
  </header>
  <section class="block">
    <h2>An hour counts when it's…</h2>
    <ol class="ticks">${h.count.map((c) => `<li>${esc(c)}</li>`).join('')}</ol>
    <div class="warn"><h3>These hours DON'T count</h3>${list(cert('pl01').notCount, '')}</div>
  </section>
  <section class="block" id="affidavits">
    <h2>Affidavits of Experience</h2>
    <p class="big">The only proof of hours L&amp;I accepts. Get them right and on time.</p>
    ${list(h.affidavit)}
    <p class="link-row">${linkOut('affidavitForm')} ${linkOut('serviceAffidavitForm')}</p>
    ${contactBlock('lni')}
  </section>
  <section class="block">
    <h2>Habits that save you later</h2>
    ${list(h.tips)}
    <p><a class="btn" href="${W('tools/hours-tracker/')}">Use the hours tracker ${arrow}</a></p>
  </section>
  <section class="block">
    <h2>Supervision &amp; ratios</h2>
    ${list(h.ratio)}
  </section>
  <section class="stuck compact"><h2>Problems with hours?</h2>${stuckList(helpItems(['hours-missing', 'no-help-at-work', 'card-expired']))}</section>
  ${sourcesBlock(['lniTrainee', 'affidavitForm', 'serviceAffidavitForm', 'wac', 'rcw'])}`;
  return layout({ path: 'plumbing/wa/hours/', wa: true, title: 'Plumber hours & affidavits of experience in Washington · TradePath', description: 'How Washington plumbing hours count, how to fill out and file notarized affidavits of experience, and what to do when hours are missing.', body });
}

export function pageClasses() {
  const c = WA.classes;
  const body = `
  ${crumb(W(), 'Washington plumbing')}
  <header class="help-head">
    <p class="kicker">Continuing education</p>
    <h1>Required classes</h1>
    <p class="lede">You need approved classes to keep your card and before you can test. Here's how many, and how to make sure they count.</p>
  </header>
  <section class="block">
    <table class="rules"><thead><tr><th scope="col">Who</th><th scope="col">What you need</th></tr></thead><tbody>
      ${c.rules.map((r) => `<tr><th scope="row">${esc(r.who)}</th><td>${esc(r.what)}</td></tr>`).join('')}
    </tbody></table>
  </section>
  <section class="block">
    <h2>Making sure they count</h2>
    ${list(c.tips)}
    <p>${linkOut('lniCE', 'L&I continuing education page (approved course lists)')}</p>
    ${contactBlock('lni')}
  </section>
  ${sourcesBlock(['lniCE', 'lniTrainee', 'wac', 'rcw'])}`;
  return layout({ path: 'plumbing/wa/classes/', wa: true, title: 'Plumbing continuing education (CE) requirements in Washington · TradePath', description: 'How many class hours Washington plumbers and trainees need, the 16 hours before the exam, and how to make sure courses count.', body });
}

export function pageExam() {
  const d = WA.examDay;
  const body = `
  ${crumb(W(), 'Washington plumbing')}
  <header class="help-head">
    <p class="kicker">From application to card</p>
    <h1>The exam: sign up, show up, pass</h1>
    <p class="lede">L&amp;I approves you. PSI runs the test. You can do every step yourself — no employer needed.</p>
    <nav class="toc" aria-label="On this page"><a href="#signup">Sign up</a><a href="#day">Exam day</a><a href="#scores">Scores &amp; retakes</a><a href="#after">After you pass</a></nav>
  </header>
  <section class="block" id="signup">
    <h2>How to sign up</h2>
    ${steps(WA.signup)}
  </section>
  <section class="block" id="day">
    <h2>Exam-day checklist</h2>
    <p class="sub">Print this or screenshot it.</p>
    <div class="day">
      <div><h3>Bring</h3><ul class="checklist" data-key="tp:wa:examday">${d.bring.map((b, i) => `<li><label><input type="checkbox" data-i="${i}"><span>${esc(b)}</span></label></li>`).join('')}</ul></div>
      <div><h3>Leave at home</h3>${list(d.leave)}</div>
      <div><h3>Know</h3>${list(d.know)}</div>
    </div>
    <p class="btn-row"><button class="btn ghost" type="button" data-print>Print checklist</button> <a class="btn ghost" href="${W('test-centers/')}">Test center towns</a></p>
  </section>
  <section class="block" id="scores">
    <h2>Scores &amp; retakes</h2>
    ${list([
      'You get your score before you leave.',
      'Journey and residential: you must pass all 3 parts, 70% each.',
      'Fail any part and PSI says you retake all 3 — unless L&I waives the parts you passed. Ask them.',
      'Wait 14 days after a fail. No limit on attempts.',
      'Each retake needs a new L&I application ($202.10) plus PSI ($52 per part or $84 for all 3).',
    ])}
    <p class="btn-row"><a class="btn" href="${W('help/failed-a-part/')}">Retake step by step ${arrow}</a> <a class="btn ghost" href="${W('tools/retake-planner/')}">Retake planner</a></p>
  </section>
  <section class="block" id="after">
    <h2>After you pass</h2>
    <p class="big">Pay the $242.70 certificate fee within 90 days — or you have to take the test again.</p>
    <p><a class="more" href="${W('help/passed/')}">What else to do after you pass ${arrow}</a></p>
  </section>
  ${sourcesBlock(['lniExam', 'examForm', 'psiBulletin', 'psiSchedule', 'wac', 'wacFees'])}`;
  return layout({ path: 'plumbing/wa/exam/', wa: true, title: 'How to sign up for the Washington plumbing exam (PSI) · TradePath', description: 'Step-by-step: apply to L&I, book with PSI, what to bring on exam day, scores, retakes, and paying for your card.', body });
}

export function pageCenters() {
  const c = WA.centers;
  const body = `
  ${crumb(W('exam/'), 'The exam')}
  <h1 class="page-h">Where to take the test</h1>
  <p class="lede">Washington plumbing exams are only given at PSI test centers in Washington. You pick one when you book.</p>
  <div class="centers">
    <div><h2>West side</h2>${list(c.west, '')}</div>
    <div><h2>East side</h2>${list(c.east, '')}</div>
  </div>
  <div class="note">${esc(c.note)}</div>
  <div class="panel">
    <h2>Open dates</h2>
    <p>PSI doesn't publish open seats — you see them when you log in to book, after L&amp;I approves you.</p>
    <p>${linkOut('psiSchedule', 'Book with PSI')}</p>
    ${contactBlock('psi')}
    ${contactBlock('psiCancel')}
  </div>
  ${sourcesBlock(['psiBulletin', 'psiSchedule'])}`;
  return layout({ path: 'plumbing/wa/test-centers/', wa: true, title: 'Washington plumbing exam test centers (PSI) · TradePath', description: 'The 15 PSI test centers where Washington plumbing exams are given, and how to book a date.', body });
}

export function pageHelpIndex() {
  const body = `
  ${crumb(W(), 'Washington plumbing')}
  <h1 class="page-h">Stuck? Start here.</h1>
  <p class="lede">The most common ways people get stuck on the way to their card — and exactly what to do.</p>
  ${stuckList(helpItems())}
  ${sourcesBlock(['lniCert', 'lniExam', 'psiBulletin'])}`;
  return layout({ path: 'plumbing/wa/help/', wa: true, title: 'Washington plumbing license help · TradePath', description: 'Failed part of the exam? Hours missing? Card expired? Step-by-step fixes for Washington plumbers.', body });
}

export function pageHelp(h) {
  const body = `
  ${crumb(W('help/'), 'All help topics')}
  <header class="help-head">
    <p class="kicker">Stuck?</p>
    <h1>${esc(h.q)}</h1>
    <p class="lede">${esc(h.intro)}</p>
  </header>
  ${h.callPrep ? `<div class="callprep">
    <div><h2>Before you call L&amp;I, have:</h2>${list(h.callPrep)}</div>
    <div><h2>Ask them:</h2><ol class="asks">${h.callAsk.map((a) => `<li>${esc(a)}</li>`).join('')}</ol></div>
    ${contactBlock('lni')}
  </div>` : ''}
  <h2 class="steps-h">What to do</h2>
  ${steps(h.steps)}
  ${h.watch ? `<div class="warn"><h3>Watch out</h3>${list(h.watch, '')}</div>` : ''}
  ${h.cost ? costTable(h.cost, 'What a retake costs') : ''}
  ${h.tool ? `<div class="panel tool-cta"><h2>Plan your retake</h2><p>Put in your test date and get your earliest retake date, deadlines, and cost — plus a calendar reminder.</p><p><a class="btn" href="${W('tools/' + h.tool + '/')}">Open the retake planner ${arrow}</a></p></div>` : ''}
  ${h.id === 'no-help-at-work' ? `<section class="block"><h2>The sign-up steps</h2>${steps(WA.signup)}</section>` : ''}
  ${sourcesBlock(h.sources)}`;
  const jsonld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: `${h.q} (Washington plumbing)`, acceptedAnswer: { '@type': 'Answer', text: `${h.intro} ${h.steps.map((st, i) => `${i + 1}. ${st.title}: ${st.body}`).join(' ')}` } }] };
  return layout({ path: `plumbing/wa/help/${h.id}/`, wa: true, title: `${h.q} — Washington plumbing · TradePath`, description: `${h.short} ${h.intro}`.slice(0, 300), body, jsonld });
}

export function pageBeyond() {
  const b = WA.beyond;
  const body = `
  ${crumb(W(), 'Washington plumbing')}
  <header class="help-head">
    <p class="kicker">After journey level</p>
    <h1>What's above journey level?</h1>
  </header>
  <section class="block">
    <h2>Is there a master plumber license in Washington?</h2>
    <p class="big">${esc(b.master)}</p>
  </section>
  <section class="block">
    <h2>Where you can go from here</h2>
    <ul class="next-list rich">
      ${b.paths.map((p) => {
        const href = p.href ? W(p.href + '/') : p.src ? SOURCES[p.src].url : null;
        const ext = !p.href && p.src;
        const inner = `<span class="nl-main"><span class="nl-name">${esc(p.name)}</span><span class="nl-d">${esc(p.body)}</span></span>`;
        return `<li>${href ? `<a href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}>${inner}${ext ? '<span aria-hidden="true">↗</span>' : arrow}</a>` : `<div class="nl-static">${inner}</div>`}</li>`;
      }).join('')}
    </ul>
  </section>
  <section class="block" id="renew">
    <h2>Keeping your card</h2>
    ${list(cert('pl01').keep)}
  </section>
  ${sourcesBlock(['lniCert', 'lniCombo', 'lniContractor', 'wac'])}`;
  return layout({ path: 'plumbing/wa/beyond/', wa: true, title: 'Is there a master plumber license in Washington? · TradePath', description: 'Washington has no master plumber license — journey level is the top. Here\'s what comes after: medical gas, your own contractor license, and more.', body });
}

export function pageBusiness() {
  const b = WA.business;
  const body = `
  ${crumb(W('beyond/'), 'Beyond journey level')}
  <header class="help-head">
    <p class="kicker">Your own company</p>
    <h1>Start your own plumbing business</h1>
    <p class="lede">${esc(b.intro)}</p>
  </header>
  <h2 class="steps-h">The steps</h2>
  ${steps(b.steps)}
  <div class="note">${esc(b.note)}</div>
  ${costTable([['Plumbing contractor license (2 years)', WA.fees.contractor, 'L&I']], 'L&I fee', 'Plus your bond and insurance premiums, which vary.')}
  <p>${linkOut('lniContractor')}</p>
  ${sourcesBlock(['lniContractor', 'lniContractorFaq', 'wacFees', 'rcw'])}`;
  return layout({ path: 'plumbing/wa/own-business/', wa: true, title: 'How to get a plumbing contractor license in Washington · TradePath', description: 'Washington plumbing contractor license: $6,000 bond, $250,000 liability insurance, a designated certified plumber, and the L&I application.', body });
}

export function pageWords() {
  const body = `
  ${crumb(W(), 'Washington plumbing')}
  <h1 class="page-h">Plain-English dictionary</h1>
  <p class="lede">The words and letters you'll run into, explained like a person would.</p>
  <dl class="words">${WA.glossary.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
  ${sourcesBlock(['lniCert', 'wac'])}`;
  return layout({ path: 'plumbing/wa/words/', wa: true, title: 'Plumbing license terms explained · TradePath', description: 'L&I, PSI, affidavit, DFU, WSFU, journey level, and more — plumbing license words explained in plain English.', body });
}

export function pageStudy() {
  const body = `
  ${crumb(W(), 'Washington plumbing')}
  <header class="help-head">
    <p class="kicker">Journey level &amp; residential</p>
    <h1>Study guide</h1>
    <p class="lede">Three parts, each graded on its own. Here's what each one is really testing and how to get ready for it.</p>
    <nav class="toc" aria-label="On this page"><a href="#book">The book</a><a href="#p1">Part 1</a><a href="#p2">Part 2</a><a href="#p3">Part 3</a><a href="#plan">6-week plan</a></nav>
  </header>

  <section class="block" id="book">
    <h2>Get the right book</h2>
    <p class="big">The test is on the <strong>2015 Uniform Plumbing Code with Washington amendments.</strong> That's older than the code in force on job sites, so don't grab the newest one by mistake — call L&amp;I and confirm before you buy.</p>
    <p>WABO sells the books.</p>
    ${contactBlock('wabo')}
    <p>${linkOut('wabo')}</p>
    <div class="note">The journey and residential tests are <strong>closed book</strong>. You study from the book, but you can't bring it in. Scratch paper, a pencil, and a basic calculator are allowed.</div>
  </section>

  <section class="block" id="p1">
    <p class="p-n">Part 1 · 100 questions · 90 min · need 70</p>
    <h2>Code &amp; trade knowledge</h2>
    <p>Covers UPC chapters 1–10, 15, 16 and 17, plus the Washington amendments. That's a lot of book — but you can miss 30.</p>
    ${list([
      'Read the chapters in order once, fast, so you know where things live.',
      'Then go slow on the chapters you use least on the job. If you only do residential, commercial-only rules are where you\'ll lose points.',
      'Read the Washington amendments separately — they change the base code and questions love them.',
      'Write your own flashcards in your own words. Writing them is half the studying.',
      '90 minutes for 100 questions is under a minute each. Skip anything that stalls you and come back.',
    ])}
    <h3 class="method-h">Your chapter checklist</h3>
    <p class="sub">Tick each one off when you've studied it. Saves on this device.</p>
    <ul class="checklist cols" data-key="tp:wa:chapters" data-done="Every chapter done. Now practice timed.">
      ${['1 · Administration', '2 · Definitions', '3 · General regulations', '4 · Plumbing fixtures & fittings', '5 · Water heaters', '6 · Water supply & distribution', '7 · Sanitary drainage', '8 · Indirect wastes', '9 · Vents', '10 · Traps & interceptors', '15', '16', '17', 'Washington amendments'].map((c, i) => `<li><label><input type="checkbox" data-i="${i}"><span>${/^\d/.test(c) ? 'Chapter ' + c : c}</span></label></li>`).join('')}
    </ul>
    <p class="check-status" aria-live="polite"></p>
  </section>

  <section class="block" id="p2">
    <p class="p-n">Part 2 · 25 questions · 90 min · need 18</p>
    <h2>Waste &amp; vent sizing (drawing)</h2>
    <p>You get a drawing of a drainage system. You work out fixture units and the smallest legal pipe size for each section, including vents. Every question is worth 4% — miss 8 and you fail the part.</p>
    <h3 class="method-h">The method, every time</h3>
    <ol class="method">
      <li><strong>Label every fixture</strong> on the drawing with its drainage fixture units (DFU). Table 702.1 is given to you.</li>
      <li><strong>Start at the far end</strong> — the fixture farthest upstream — and work toward the building drain.</li>
      <li><strong>Add as you go.</strong> Each section carries the DFUs of everything upstream of it. Write the running total on each section.</li>
      <li><strong>Size each section</strong> with Table 703.2 — which is <em>not</em> given to you. Know which column applies (horizontal or vertical) and the length limits.</li>
      <li><strong>Check minimums.</strong> Some fixtures need a bigger pipe than their units alone would say. Your book's footnotes and fixture rules matter here.</li>
      <li><strong>Size the vents</strong> and check the aggregate venting rule in chapter 9.</li>
    </ol>
    <p><a class="btn" href="${W('study/sizing-practice/')}">Practice adding and sizing ${arrow}</a></p>
  </section>

  <section class="block" id="p3">
    <p class="p-n">Part 3 · 25 questions · 90 min · need 18</p>
    <h2>Water pipe sizing (drawing)</h2>
    <p>You get a drawing of a water supply system. You work out fixture units and the minimum water pipe size for each section.</p>
    <h3 class="method-h">The method, every time</h3>
    <ol class="method">
      <li><strong>Label every fixture</strong> with its water supply fixture units (WSFU). Table 610.3 is given to you.</li>
      <li><strong>Add from the farthest fixture</strong> back toward the meter, the same way as drainage.</li>
      <li><strong>Note the pressure and developed length</strong> the problem gives you — they pick which part of the sizing table you use.</li>
      <li><strong>Size each section</strong> with Table 610.4 (given).</li>
      <li><strong>Check the minimum fixture branch sizes</strong> with Table 610.10 (given).</li>
    </ol>
    <p><a class="btn ghost" href="${W('study/sizing-practice/')}?mode=water">Practice water fixture units ${arrow}</a></p>
  </section>

  <section class="block" id="plan">
    <h2>A 6-week plan</h2>
    <p class="sub">About an hour a night, 5 nights a week. Retaking one part? Spend all 6 weeks on it.</p>
    <ol class="weeks">
      <li><span>Week 1</span>Get the 2015 UPC + WA amendments. Skim chapters 1–10. Start flashcards.</li>
      <li><span>Week 2</span>Chapters 15, 16, 17 and the amendments. Learn the drainage method on easy drawings.</li>
      <li><span>Week 3</span>Memorize Table 703.2. Drainage drawings every night.</li>
      <li><span>Week 4</span>Water sizing method. Water drawings every night. Keep up 703.2.</li>
      <li><span>Week 5</span>Timed practice: 25 drawing questions in under 90 minutes. Review your weak chapters.</li>
      <li><span>Week 6</span>Mix of everything, timed. Light the last two days. Check your exam-day list.</li>
    </ol>
  </section>
  <div class="note">We don't copy code-book text or real exam questions. Use your own book with this guide — that's what the test rewards.</div>
  ${sourcesBlock(['lniExam', 'psiBulletin'])}`;
  return layout({ path: 'plumbing/wa/study/', wa: true, title: 'Washington journey level plumbing exam study guide · TradePath', description: 'How to study for the Washington journey level plumbing exam: the 2015 UPC, the 100-question code part, and the waste & vent and water sizing drawing parts.', body });
}

export function pageSizing() {
  const body = `
  ${crumb(W('study/'), 'Study guide')}
  <header class="help-head">
    <p class="kicker">Practice · bring your own book</p>
    <h1>Sizing practice</h1>
    <p class="lede">Endless practice drawings for adding up fixture units and picking pipe sizes. You type in the numbers from <strong>your</strong> code book once — looking them up is part of studying — and the drills use them.</p>
  </header>
  <div id="sizing-app" class="tool" data-tool="sizing">
    <noscript><p class="note">This practice tool needs JavaScript turned on.</p></noscript>
  </div>
  <div class="note">TradePath doesn't include code-book values. Everything this tool checks comes from the numbers you enter. It checks your adding and table reading — the footnotes, minimum sizes and venting rules in your book still apply on the real test.</div>
  ${sourcesBlock(['lniExam', 'psiBulletin'])}`;
  return layout({ path: 'plumbing/wa/study/sizing-practice/', wa: true, title: 'Plumbing fixture unit sizing practice · TradePath', description: 'Free practice drawings for adding drainage and water supply fixture units and sizing pipe, using the numbers from your own code book.', body, scripts: ['sizing.js'] });
}

export function pageTools() {
  const tools = [
    { href: 'tools/hours-tracker/', n: 'Hours tracker', d: 'Log each affidavit. See how close you are to every card, and catch problems before L&I does.' },
    { href: 'tools/retake-planner/', n: 'Retake planner', d: 'Your earliest retake date, deadlines, cost, and a calendar reminder.' },
    { href: 'study/sizing-practice/', n: 'Sizing practice', d: 'Endless fixture-unit and pipe-sizing drills using your own code book.' },
    { href: 'exam/#day', n: 'Exam-day checklist', d: 'What to bring, what to leave, what to know. Printable.' },
  ];
  const body = `
  ${crumb(W(), 'Washington plumbing')}
  <h1 class="page-h">Tools</h1>
  <p class="lede">Free. Nothing to sign up for. Everything you enter stays on your phone or computer.</p>
  <ul class="next-list rich">${tools.map((t) => `<li><a href="${W(t.href.includes('#') ? t.href.replace('#', '#') : t.href)}"><span class="nl-main"><span class="nl-name">${esc(t.n)}</span><span class="nl-d">${esc(t.d)}</span></span>${arrow}</a></li>`).join('')}</ul>`;
  return layout({ path: 'plumbing/wa/tools/', wa: true, title: 'Free tools for Washington plumbers · TradePath', description: 'Free hours tracker, retake planner, and sizing practice for Washington plumbers.', body });
}

export function pageTracker() {
  const body = `
  ${crumb(W('tools/'), 'Tools')}
  <header class="help-head">
    <p class="kicker">Tool</p>
    <h1>Hours tracker</h1>
    <p class="lede">Add one line per affidavit (one employer, 12 months or less). See how close you are to each card. Saved on this device only.</p>
  </header>
  ${hoursTape({ you: true })}
  <div id="tracker-app" class="tool" data-tool="tracker">
    <noscript><p class="note">The tracker needs JavaScript turned on.</p></noscript>
  </div>
  <div class="note">This is a planning tool, not your official record. L&amp;I's count is the one that matters — call 360-902-5207 to check it.</div>
  ${sourcesBlock(['lniTrainee', 'lniCert', 'wac'])}`;
  return layout({ path: 'plumbing/wa/tools/hours-tracker/', wa: true, title: 'Washington plumber hours tracker · TradePath', description: 'Track your plumbing trainee hours and affidavits, and see how close you are to journey level, residential, and every Washington plumbing card.', body, scripts: ['tracker.js'] });
}

export function pageRetake() {
  const body = `
  ${crumb(W('help/failed-a-part/'), 'Failed part of the exam')}
  <header class="help-head">
    <p class="kicker">Tool</p>
    <h1>Retake planner</h1>
    <p class="lede">Put in your dates. Get your earliest retake, your deadlines, your cost, and a calendar reminder.</p>
  </header>
  <div id="retake-app" class="tool" data-tool="retake">
    <noscript><p class="note">The planner needs JavaScript turned on.</p></noscript>
  </div>
  ${sourcesBlock(['psiBulletin', 'lniExam', 'wac', 'wacFees'])}`;
  return layout({ path: 'plumbing/wa/tools/retake-planner/', wa: true, title: 'Washington plumbing exam retake planner · TradePath', description: 'Failed part of the Washington plumbing exam? Get your earliest retake date, deadlines, and cost.', body, scripts: ['retake.js'] });
}

export function pageAbout() {
  const body = `
  <h1 class="page-h">About TradePath</h1>
  <p class="lede">Started because a plumber we know kept hitting walls just trying to sign up for a test. The information exists — it's just scattered across the state, the testing company, and whoever at your shop used to know.</p>
  <div class="panel">
    <h2>How we check facts</h2>
    <p>Every page is checked against the state law, the state agency's rules and pages, and the testing company's candidate bulletin — and shows the date we last checked and links to those sources. Where official sources disagree, we say so.</p>
    <p>We never copy code-book text or real exam questions.</p>
  </div>
  <div class="panel" id="report">
    <h2>Report a mistake or ask for your state</h2>
    <p>Spotted something wrong or out of date? Want your trade or state next? We want to hear it — especially from people who've just been through it.</p>
    <p><a class="btn" href="https://github.com/djamies1/djamies1.github.io/issues/new?title=TradePath%3A%20" target="_blank" rel="noopener">Send us a note ${arrow}</a></p>
    <p class="fine">Opens a simple form on GitHub (free account needed). A no-account option is coming.</p>
  </div>
  <div class="panel">
    <h2>The fine print</h2>
    <p>TradePath is not part of, or endorsed by, Washington L&amp;I, PSI, or any government agency. This is a guide, not legal advice. Rules and fees change — always confirm with the agency before you pay or schedule anything.</p>
    <p>Anything you type into our tools stays on your device. We don't have accounts and don't collect it.</p>
  </div>
  <p><a class="btn ghost" href="${u()}">Back to start</a></p>`;
  return layout({ path: 'about/', title: 'About TradePath', description: 'Why TradePath exists and how we check every fact.', body });
}

export function page404() {
  const body = `<h1 class="page-h">Can't find that page.</h1><p class="lede">It may have moved.</p><p class="btn-row"><a class="btn" href="${u()}">Start over</a> <a class="btn ghost" href="${W()}">Washington plumbing</a></p>`;
  return layout({ path: '404.html', title: 'Page not found · TradePath', description: 'Page not found.', body, noindex: true });
}

// All pages for the build.
export function allPages() {
  const pages = [
    ['', pageHome()], ['plumbing/', pageStates()], ['plumbing/coming-soon/', pageSoon()],
    ...TRADES.filter((t) => !t.live).map((t) => [`soon/${t.id}/`, pageSoon(t.id)]),
    ['plumbing/wa/', pageOverview()],
    ...WA.certs.map((c) => [`plumbing/wa/${c.slug}/`, pageCert(c)]),
    ['plumbing/wa/start/', pageStart()], ['plumbing/wa/hours/', pageHours()], ['plumbing/wa/classes/', pageClasses()],
    ['plumbing/wa/exam/', pageExam()], ['plumbing/wa/test-centers/', pageCenters()],
    ['plumbing/wa/help/', pageHelpIndex()], ...WA.help.map((h) => [`plumbing/wa/help/${h.id}/`, pageHelp(h)]),
    ['plumbing/wa/beyond/', pageBeyond()], ['plumbing/wa/own-business/', pageBusiness()], ['plumbing/wa/words/', pageWords()],
    ['plumbing/wa/study/', pageStudy()], ['plumbing/wa/study/sizing-practice/', pageSizing()],
    ['plumbing/wa/tools/', pageTools()], ['plumbing/wa/tools/hours-tracker/', pageTracker()], ['plumbing/wa/tools/retake-planner/', pageRetake()],
    ['about/', pageAbout()], ['404.html', page404()],
  ];
  return pages;
}
