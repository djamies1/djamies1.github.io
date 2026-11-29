// Small enhancements shared by every page. The site works without this file.

// Old links from the first version used #/ routes. Send them to the real pages.
if (location.hash.startsWith('#/')) {
  const slugs = { pt00: 'trainee', pl01: 'journey-level', pl02: 'residential', pl03: 'pump-irrigation', pl03a: 'domestic-pump', pl04: 'residential-service', pl30: 'backflow', mg01: 'medical-gas' };
  const parts = location.hash.slice(2).split('/').filter(Boolean);
  if (parts[2] && slugs[parts[2]]) parts[2] = slugs[parts[2]];
  if (parts[0] === 'soon' || (parts[0] === 'plumbing' && parts[1] && parts[1] !== 'wa')) location.replace('/tradepath/plumbing/coming-soon/');
  else location.replace('/tradepath/' + (parts.length ? parts.join('/') + '/' : ''));
}

// Checklists that remember what you ticked.
document.querySelectorAll('.checklist[data-key]').forEach((ul) => {
  const key = ul.dataset.key;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch { /* ignore */ }
  const boxes = [...ul.querySelectorAll('input[type=checkbox]')];
  boxes.forEach((b) => { b.checked = !!saved[b.dataset.i]; });
  const status = ul.nextElementSibling?.classList.contains('check-status') ? ul.nextElementSibling : null;
  const update = () => {
    if (!status) return;
    const done = boxes.filter((b) => b.checked).length;
    const all = done === boxes.length;
    status.textContent = all ? 'All set — you\'re ready to send in the exam application. Steps are below.' : `${done} of ${boxes.length} done.`;
    status.classList.toggle('ready', all);
  };
  ul.addEventListener('change', (e) => {
    saved[e.target.dataset.i] = e.target.checked;
    try { localStorage.setItem(key, JSON.stringify(saved)); } catch { /* private mode */ }
    update();
  });
  update();
});

// Share: native share sheet on phones, copy link elsewhere.
document.querySelectorAll('[data-share]').forEach((b) => {
  b.hidden = false;
  b.addEventListener('click', async () => {
    const data = { title: document.title, url: location.href };
    if (navigator.share) { try { await navigator.share(data); } catch { /* cancelled */ } return; }
    try { await navigator.clipboard.writeText(location.href); b.textContent = 'Link copied — paste it in a text'; } catch { prompt('Copy this link:', location.href); }
  });
});

// Print buttons.
document.querySelectorAll('[data-print]').forEach((b) => b.addEventListener('click', () => window.print()));

// "Coming soon" page: show the state they picked.
const soon = document.querySelector('[data-soon-name]');
if (soon) {
  const code = new URLSearchParams(location.search).get('state');
  const names = { AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',DC:'District of Columbia',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming' };
  if (code && names[code.toUpperCase()]) {
    soon.textContent = `Plumbing in ${names[code.toUpperCase()]}`;
    document.title = `Plumbing in ${names[code.toUpperCase()]} — coming soon · TradePath`;
  }
}

// Offline support.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('/tradepath/sw.js', { scope: '/tradepath/' }).catch(() => {});
}
