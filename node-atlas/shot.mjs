/* Dev-only screenshot driver. Run from anywhere:
     node node-atlas/shot.mjs [outdir]
   Playwright resolves from the repo root package.json. */
import { createRequire } from 'module';
const require = createRequire('C:/Users/prawn/OneDrive/Documents/djamies1.github.io/package.json');
const { chromium } = require('playwright');

const OUT = process.argv[2] || 'C:/Users/prawn/OneDrive/Documents/djamies1.github.io/node-atlas/_shots';
const URL = 'http://localhost:8123/node-atlas/';

const errors = [];
const requests = [];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });

page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
page.on('request', r => requests.push(r.url()));

await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__atlas, null, { timeout: 15000 });
await page.waitForTimeout(1200);

await page.screenshot({ path: `${OUT}/01-world.png` });

// zoomed: push the transform through d3.zoom so the settle tier kicks in
await page.evaluate(() => window.__atlas.map.easeTo([10, 48], 4, { ms: 0 }));
await page.waitForTimeout(900);
await page.screenshot({ path: `${OUT}/02-europe.png` });

await page.evaluate(() => window.__atlas.map.reset(0));
await page.waitForTimeout(600);

// mobile
const m = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await m.goto(URL, { waitUntil: 'networkidle' });
await m.waitForFunction(() => window.__atlas, null, { timeout: 15000 });
await m.waitForTimeout(1200);
await m.screenshot({ path: `${OUT}/03-mobile.png` });

const external = [...new Set(requests)].filter(u => !u.startsWith('http://localhost:8123'));
console.log('console errors :', errors.length ? errors : 'none');
console.log('external reqs  :', external.length ? external : 'none  ← offline-safe');

await browser.close();
