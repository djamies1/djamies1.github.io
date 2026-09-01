/* Dev-only verification driver.  node node-atlas/shot.mjs
   Asserts behaviour, screenshots each state, and proves the page is
   offline-safe (zero external requests). */
import { createRequire } from 'module';
const require = createRequire('C:/Users/prawn/OneDrive/Documents/djamies1.github.io/package.json');
const { chromium } = require('playwright');

const OUT = 'C:/Users/prawn/OneDrive/Documents/djamies1.github.io/node-atlas/_shots';
const URL = 'http://localhost:8123/node-atlas/';

const errors = [], warnings = [], requests = [];
const checks = [];
const ok = (name, pass, extra = '') =>
  checks.push(`${pass ? 'PASS' : 'FAIL'}  ${name}${extra ? '  → ' + extra : ''}`);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });

page.on('console', m => {
  if (m.type() === 'error') errors.push(m.text());
  if (m.type() === 'warning') warnings.push(m.text());
});
page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
page.on('request', r => requests.push(r.url()));

await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__atlas, null, { timeout: 15000 });
await page.waitForTimeout(1400);

// ── world view ───────────────────────────────────────────────────────
const total = await page.evaluate(() => window.__atlas.sites.length);
const drawn = await page.locator('.node:not(.is-off)').count();
ok('all sites rendered', drawn === total, `${drawn}/${total}`);

const labels = await page.locator('.label').count();
ok('labels placed and some dropped', labels > 8 && labels < total, `${labels}/${total} placed`);

// Labels must not overlap each other — the whole point of the solver.
const overlaps = await page.evaluate(() => {
  const r = [...document.querySelectorAll('.label')].map(e => e.getBoundingClientRect());
  let n = 0;
  for (let i = 0; i < r.length; i++)
    for (let j = i + 1; j < r.length; j++)
      if (r[i].left < r[j].right && r[i].right > r[j].left &&
          r[i].top < r[j].bottom && r[i].bottom > r[j].top) n++;
  return n;
});
ok('zero label overlaps', overlaps === 0, `${overlaps} collisions`);

// …nor sit under the HUD panels.
const underHud = await page.evaluate(() => {
  const panels = ['#statRow', '#legend', '#filterBar']
    .map(s => document.querySelector(s)?.getBoundingClientRect()).filter(Boolean);
  return [...document.querySelectorAll('.label')].filter(l => {
    const b = l.getBoundingClientRect();
    return panels.some(p => b.left < p.right && b.right > p.left && b.top < p.bottom && b.bottom > p.top);
  }).length;
});
ok('no labels under HUD', underHud === 0, `${underHud} hidden`);

await page.screenshot({ path: `${OUT}/01-world.png` });

// ── hover tooltip ────────────────────────────────────────────────────
await page.locator('.node:not(.is-off) .node__hit').first().hover();
await page.waitForTimeout(320);
ok('tooltip shows on hover', await page.locator('#tooltip.is-on').count() === 1);

// ── select a site ────────────────────────────────────────────────────
await page.evaluate(() => {
  const s = window.__atlas.sites.find(x => x.id === 'EU-FRA-01');
  window.__atlas.state.select(s);
});
await page.waitForTimeout(1500);
ok('detail card opens', await page.locator('#card.is-on').count() === 1);
ok('card shows the right site',
  (await page.locator('.card__name').textContent()).includes('Hessen'));
ok('selected node highlighted', await page.locator('.node.is-selected').count() === 1);
await page.screenshot({ path: `${OUT}/02-detail.png` });

// ── ESC restores ─────────────────────────────────────────────────────
await page.keyboard.press('Escape');
await page.waitForTimeout(1300);
ok('ESC closes card', await page.locator('#card.is-on').count() === 0);
ok('camera returned to world', Math.abs(await page.evaluate(
  () => window.__atlas.map.transform.k) - 1) < 0.01);

// ── region filter ────────────────────────────────────────────────────
await page.locator('.chip[data-value="APAC"]').click();
await page.waitForTimeout(1500);
const apacExpected = await page.evaluate(
  () => window.__atlas.sites.filter(s => s.region === 'APAC').length);
const apacShown = await page.evaluate(() => window.__atlas.state.visible().length);
ok('region filter narrows set', apacShown === apacExpected, `${apacShown}/${apacExpected}`);
ok('camera moved to region', await page.evaluate(() => window.__atlas.map.transform.k) > 1.5);
await page.screenshot({ path: `${OUT}/03-region.png` });

// ── status filter stacks on top ──────────────────────────────────────
await page.locator('.chip[data-value="ACTIVE"]').click();
await page.waitForTimeout(1200);
const both = await page.evaluate(() => window.__atlas.state.visible().length);
const bothExpected = await page.evaluate(() => window.__atlas.sites
  .filter(s => s.region === 'APAC' && s.status === 'ACTIVE').length);
ok('filters compose', both === bothExpected, `${both}/${bothExpected}`);

// ── rapid filter spam must not strand the camera ─────────────────────
for (const v of ['EMEA', 'AMERICAS', '', 'APAC', '']) {
  await page.locator(`.chip[data-kind="region"][data-value="${v}"]`).click();
  await page.waitForTimeout(90);
}
await page.waitForTimeout(1800);
ok('filter spam settles at world view',
  Math.abs(await page.evaluate(() => window.__atlas.map.transform.k) - 1) < 0.02);

// ── zoom tier swap ───────────────────────────────────────────────────
await page.locator('.chip[data-kind="status"][data-value=""]').click();
await page.waitForTimeout(600);
await page.evaluate(() => window.__atlas.map.easeTo([10, 48], 5, { ms: 0 }));
await page.waitForTimeout(900);
ok('50m tier active when zoomed',
  await page.evaluate(() => !!window.__atlas.geo.fine));
await page.screenshot({ path: `${OUT}/04-zoom.png` });


// ── projections ──────────────────────────────────────────────────────
for (const [key, label] of [['naturalEarth','Natural Earth II'],['robinson','Robinson'],['orthographic','Globe']]) {
  await page.locator(`.chip[data-proj="${key}"]`).click();
  await page.waitForTimeout(900);
  const shown = await page.locator('.node:not(.is-off)').count();
  ok(`${label} renders sites`, shown > 0, `${shown} visible`);
  await page.screenshot({ path: `${OUT}/07-proj-${key}.png` });
}
// Globe must hide the far side rather than drawing markers through the earth.
const hidden = await page.locator('.node.is-off').count();
ok('globe culls far-side sites', hidden > 5, `${hidden} culled`);
// Spin it and confirm the culled set changes.
await page.evaluate(() => window.__atlas.map.easeTo([140, 20], 1, { ms: 0 }));
await page.waitForTimeout(700);
const hidden2 = await page.locator('.node.is-off').count();
ok('globe rotation changes visibility', hidden2 !== hidden, `${hidden} -> ${hidden2}`);
await page.screenshot({ path: `${OUT}/08-globe-apac.png` });
await page.locator('.chip[data-proj="equalEarth"]').click();
await page.waitForTimeout(800);

// ── mobile ───────────────────────────────────────────────────────────
const m = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await m.goto(URL, { waitUntil: 'networkidle' });
await m.waitForFunction(() => window.__atlas, null, { timeout: 15000 });
await m.waitForTimeout(1400);
await m.screenshot({ path: `${OUT}/05-mobile.png` });
await m.evaluate(() => window.__atlas.state.select(
  window.__atlas.sites.find(x => x.id === 'AP-SIN-01')));
await m.waitForTimeout(1500);
ok('mobile card is a bottom sheet', await m.evaluate(() => {
  const c = document.querySelector('#card').getBoundingClientRect();
  return c.bottom >= window.innerHeight - 2 && c.left < 4;
}));
await m.screenshot({ path: `${OUT}/06-mobile-card.png` });

// ── report ───────────────────────────────────────────────────────────
const external = [...new Set(requests)].filter(u => !u.startsWith('http://localhost:8123'));
ok('offline-safe (no external requests)', external.length === 0, external.join(', '));
ok('no console errors', errors.length === 0, errors.join(' | '));
ok('no atlas name mismatches',
  !warnings.some(w => w.includes('[geo]')), warnings.filter(w => w.includes('[geo]')).join(' | '));

console.log('\n' + checks.join('\n'));
console.log(`\n${checks.filter(c => c.startsWith('PASS')).length}/${checks.length} passed`);

await browser.close();
process.exit(checks.some(c => c.startsWith('FAIL')) ? 1 : 0);
