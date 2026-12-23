/* Runs the page: fills in what comes from data.js, keeps scrolling smooth, and directs the koi.
   If the water can't run on a device, sketch.js draws simpler ink koi instead. Scrolling never depends on either. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, A = window.ASSETS, WORKS = window.PAINTINGS, byId = Object.fromEntries(WORKS.map(w => [w.id, w]));
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + (b - a) * Math.random();
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;

  /* ---------- two languages. English is in the page and data.js; Chinese is in zh.js, and without that file there is only English ---------- */
  const ZH = window.ZH || null; let zh = false;
  const say = {
    title: w => zh ? ZH.works[w.id].title : w.title, name: w => zh ? ZH.say.name(ZH.works[w.id].title) : w.title, alt: w => zh ? ZH.works[w.id].alt : w.alt,
    note: w => zh ? ZH.works[w.id].note : w.note, quote: w => { const q = zh ? ZH.works[w.id].quote : w.quote; return q && (zh ? ZH.say.quote(q) : '“' + q + '”'); },
    tag: w => zh ? ZH.say.tag(ZH.works[w.id].title, w.year) : [w.title, ', ' + w.year], look: w => zh ? ZH.say.look(ZH.works[w.id].title) : 'Look closer at ' + w.title, closer: () => zh ? ZH.text.closer : 'Look closer',
    place: w => zh ? ZH.place[w.place] || w.place : w.place, spot: w => zh ? ZH.spot[w.spot] || w.spot : w.spot,
    meta: w => { const size = w.size.replace(/(\S+) × (\S+) in/, '$1\u00a0×\u00a0$2\u00a0in'); return zh ? ZH.say.meta(w, { medium: ZH.medium[w.medium] || w.medium }, ZH.say.size(w.size)) : `${w.year}. ${w.medium}, ${size}.`; },
    hangs: w => !w.place ? '' : zh ? ZH.say.hangs(say.place(w), w.town, say.spot(w)) : `Hangs at ${w.place} in ${w.town}, Washington (${w.spot}).`,
    hint: () => zh ? ZH.say[touch ? 'hintTouch' : 'hint'] : touch ? 'Double tap the painting to see the brushwork.' : 'Click the painting to see the brushwork.', copied: () => zh ? ZH.say.copied : 'Link copied', foot: () => zh ? ZH.text.foot : 'One foot', by: w => zh ? ZH.say.name(ZH.works[w.id].title) : `${w.title}, by Lucy Liu`
  };
  const spoken = [];                                                                          // everything on the page that has to be said again when the language changes
  const speak = f => { spoken.push(f); f(); };

  /* ---------- content from data.js ---------- */
  $$('.work').forEach((f, i) => {
    const w = byId[f.dataset.id], cap = $('figcaption', f), [iw, ih] = A.size[w.id];
    const img = el('img', { alt: w.alt, loading: 'lazy', decoding: 'async', width: iw, height: ih }), b = el('button', { type: 'button', className: 'paper' }, img);
    img.sizes = '(max-width:820px) 90vw, 55vw'; img.srcset = `img/${w.id}-md.webp ${iw}w, img/${w.id}-full.webp ${iw * 2}w`; img.src = `img/${w.id}-md.webp`;
    b.dataset.open = w.id; speak(() => { img.alt = say.alt(w); b.setAttribute('aria-label', say.look(w)); }); f.dataset.shape = w.w > w.h * 1.15 ? 'wide' : w.h > w.w * 1.15 ? 'tall' : 'square'; ($('.easel', f) || f).prepend(b); b.append(el('i', { className: 'veil a' }), el('i', { className: 'veil b' })); b.style.setProperty('--sx', 20 + (i * 37) % 60 + '%'); b.style.setProperty('--sy', 15 + (i * 53) % 65 + '%');
    if (cap && !('plain' in f.dataset)) { const c = el('button', { type: 'button', className: 'closer' }), b1 = el('b'), y = el('span'); c.dataset.open = w.id; cap.append(el('p', { className: 'tag' }, b1, y, c)); speak(() => { [b1.textContent, y.textContent] = say.tag(w); c.textContent = say.closer(); c.setAttribute('aria-label', say.look(w)); }); }
  });
  const list = $('.list ul'), pins = $('.pins'), peek = $('.peek'), nudge = { 'summer-gloria-2': [.008, .016], breakfast: [-.012, -.004], 'purple-attraction': [.014, .012], 'outside-the-window': [-.006, -.006] };
  const hot = (id, on) => { $$('[data-at="' + id + '"]').forEach(e => e.classList.toggle('on', on)); if (on) { $('img', peek).src = 'img/' + id + '-sm.webp'; } peek.classList.toggle('on', on); };
  WORKS.filter(w => A.map.points[w.id]).sort((a, b) => a.town.localeCompare(b.town)).forEach(w => {
    const p = A.map.points[w.id], n = nudge[w.id] || [0, 0];
    const where = el('span'), row = el('button', { type: 'button' }, el('b', { textContent: w.town }), where);
    const pin = el('button', { type: 'button', className: 'pin', tabIndex: -1 }); pin.setAttribute('aria-hidden', 'true'); pin.style.left = (p[0] + n[0]) * 100 + '%'; pin.style.top = (p[1] + n[1]) * 100 + '%';
    speak(() => { where.textContent = say.place(w) + (w.spot ? (zh ? '，' : ', ') + say.spot(w) : ''); row.setAttribute('aria-label', `${say.name(w)}, ${w.town}. ${say.look(w)}`); });
    [row, pin].forEach(b => { b.dataset.at = w.id; b.dataset.open = w.id; b.onpointerenter = b.onfocus = () => hot(w.id, true); b.onpointerleave = b.onblur = () => hot(w.id, false); });
    list.append(el('li', {}, row)); pins.append(pin);
  });
  /* ---------- the gallery ----------
     With a mouse or trackpad the section holds still while the pond slides sideways, so scrolling down walks you along the paintings.
     On touch screens it is an ordinary row that you swipe. */
  const gallery = { el: $('#all'), hall: $('.hall'), reel: $('.reel'), hand: $('.hand'), dot: $('.thread i'), on: false, top: 0, span: 1, far: 0, x: 0, held: 0, stops: [0] };
  { const f = el('div', { className: 'foot' }); gallery.hand.append(f); speak(() => { f.textContent = say.foot(); }); }
  WORKS.forEach(w => {
    const img = el('img', { src: `img/${w.id}-md.webp`, alt: w.alt, loading: 'lazy', decoding: 'async', draggable: false }), b1 = el('b'), y = el('i'), label = el('span', {}, b1, y), b = el('button', { type: 'button' }, img, label);
    label.dataset.calm = ''; b.style.setProperty('--w', w.w); b.style.setProperty('--h', w.h); b.dataset.open = w.id; gallery.hand.append(b); speak(() => { [b1.textContent, y.textContent] = say.tag(w); img.alt = say.alt(w); });
  });
  /* have every painting ready before you arrive, so nothing is unpacked mid-walk */
  new IntersectionObserver((es, io) => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); (async () => { for (const i of $$('img', gallery.hand)) { i.loading = 'eager'; await i.decode().catch(() => {}); } })(); }, { rootMargin: '250% 0px' }).observe(gallery.el);
  gallery.measure = () => {
    const g = gallery, was = g.on; g.on = !touch && !calmMotion && innerWidth > 820 && innerHeight > 520; g.el.classList.toggle('walk', g.on); g.hall.style.position = g.on ? 'relative' : ''; g.reel.style.transform = 'none'; if (was !== g.on) g.hand.scrollLeft = 0;
    const from = (g.on ? g.reel : g.hand).getBoundingClientRect().left - (g.on ? 0 : g.hand.scrollLeft), wide = g.on ? root.clientWidth : g.hand.clientWidth;
    g.far = Math.max(1, (g.on ? g.reel : g.hand).scrollWidth - wide); g.span = g.far / 1.25; g.el.style.height = g.on ? Math.round(innerHeight + g.span) + 'px' : ''; g.top = g.el.getBoundingClientRect().top + scrollY;
    g.stops = [0, ...$$('button', g.hand).map(b => { const r = b.getBoundingClientRect(); return clamp(r.left - from + r.width / 2 - wide / 2, 0, g.far); })].filter((v, i, a) => !i || v > a[i - 1] + 2);
  };
  gallery.follow = () => {
    const g = gallery; g.held = g.on ? clamp(scrollY - g.top, 0, g.span) : 0; g.x = g.on ? g.held / g.span * g.far : g.hand.scrollLeft;
    if (g.on) g.reel.style.transform = `translate3d(${-g.x.toFixed(2)}px,0,0)`; g.dot.style.left = (g.x / g.far * 100).toFixed(2) + '%';
  };
  gallery.goTo = x => { const g = gallery; if (g.on) goTo(g.top + clamp(x, 0, g.far) / g.far * g.span + .5); else g.hand.scrollTo({ left: x, behavior: calmMotion ? 'auto' : 'smooth' }); };
  gallery.step = d => { const { x, stops } = gallery, near = innerWidth * .1; gallery.goTo(d > 0 ? stops.find(s => s > x + near) ?? gallery.far : stops.filter(s => s < x - near).pop() ?? 0); };
  $('.prev').onclick = () => gallery.step(-1); $('.next').onclick = () => gallery.step(1);
  gallery.hand.onkeydown = e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); gallery.step(e.key === 'ArrowRight' ? 1 : -1); } };
  gallery.hand.addEventListener('focusin', e => { if (!gallery.on || !e.target.matches('button:focus-visible')) return; const r = e.target.getBoundingClientRect(); if (r.left < 40 || r.right > innerWidth - 40) gallery.goTo(gallery.x + r.left + r.width / 2 - innerWidth / 2); });
  /* take hold of the scroll and pull it; let go and it carries on, then settles */
  { let hold = null; const move = x => { const g = gallery, d = (hold.x - x) * (g.on ? g.span / g.far : 1); if (g.on) { glide.on = true; glide.ride = null; if (!hold.moved) glide.at = scrollY; glide.pace = 16; glide.to = clamp(hold.from + d, 0, limit()); } else g.hand.scrollLeft = hold.from + d; };
    gallery.hall.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button || e.target.closest('.thread')) return; hold = { x: e.clientX, from: gallery.on ? scrollY : gallery.hand.scrollLeft, moved: 0, trail: [[e.timeStamp, e.clientX]] }; });
    addEventListener('pointermove', e => { if (!hold) return; if (!hold.moved && Math.abs(e.clientX - hold.x) < 5) return; move(e.clientX); hold.moved = 1; gallery.hall.classList.add('drag'); hold.trail.push([e.timeStamp, e.clientX]); if (hold.trail.length > 6) hold.trail.shift(); });
    const drop = e => { if (!hold) return; const { moved, trail } = hold, [t0, x0] = trail[0], [t1, x1] = trail[trail.length - 1]; hold = null; if (!moved) return; setTimeout(() => gallery.hall.classList.remove('drag'), 30);
      const v = e.timeStamp - t1 < 70 && t1 > t0 ? (x0 - x1) / (t1 - t0) : 0; if (gallery.on) { glide.pace = 3.6; glide.to = clamp(glide.to + v * 330, 0, limit()); } };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    gallery.hall.addEventListener('click', e => { if (gallery.hall.classList.contains('drag')) { e.stopPropagation(); e.preventDefault(); } }, true);
    /* a sideways swipe on a trackpad does what it looks like it should */
    gallery.hall.addEventListener('wheel', e => { if (gallery.on && !e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); if (performance.now() - glide.beat > 140) { scrollBy(0, e.deltaX); return; } glide.ride = null; if (!glide.on) { glide.on = true; glide.at = glide.to = scrollY; } glide.pace = 15; glide.to = clamp(glide.to + e.deltaX * gallery.span / gallery.far, 0, limit()); } }, { passive: false }); }
  document.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openWork(b.dataset.open, b); });

  /* ---------- looking closely (the view itself is in viewer.js) ---------- */
  let hinted = false, hushed = false, hush = 1, leap = false, where = 'story';                                // hush: how much of the written ink is showing. leap: the page was moved under cover, so the water shouldn't notice
  const viewer = window.Viewer({
    $, works: WORKS, sizes: A.size, calm: calmMotion, touch, clamp, lerp, el, index: id => WORKS.findIndex(w => w.id === id), time: () => env.T, running: () => running,
    /* the painting as it lies on the page: a floating sheet in the story, or one of the row in the gallery */
    sheet: id => where === 'gallery' ? $(`.hand [data-open="${id}"] img`) : where === 'story' ? sheets.find(s => s.el.dataset.open === id) : null,
    lie: s => {
      const e = s.el || s; let x, y, w, h, turn = 0;
      if (s.r && running) { x = s.r[0] + s.r[2] / 2 + s.dx; y = s.r[1] + s.r[3] / 2 - scrollY + s.dy; w = s.r[2]; h = s.r[3]; turn = s.turn; }
      else { const r = e.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; w = e.offsetWidth; h = e.offsetHeight; }
      return !w || y + h / 2 < -20 || y - h / 2 > innerHeight + 20 || x + w / 2 < -20 || x - w / 2 > innerWidth + 20 ? null : { x, y, w, h, turn };
    },
    take: (s, up) => { (s.el || s).style.visibility = up ? 'hidden' : ''; if (s.live) { making.solid = 1; making.view = null; } if (s.el) { s.up = up; if (up) { s.el.classList.add('in', 'done'); s.landed = s.inked = true; } } },
    hush: on => { hushed = on; if (on) glide.stop(); },
    /* bring the page to where this painting lives, while nobody can see it move */
    goHome: id => {
      leap = true; if (where === 'gallery') { const i = WORKS.findIndex(w => w.id === id), b = $$('button', gallery.hand)[i], r = b.getBoundingClientRect(), x = clamp(gallery.x + r.left + r.width / 2 - innerWidth / 2, 0, gallery.far); if (gallery.on) scrollTo({ top: gallery.top + x / gallery.far * gallery.span + .5, behavior: 'instant' }); else gallery.hand.scrollLeft = x; }
      else if (where === 'story') toWork(id);
      gallery.follow(); making.follow(1);
    },
    /* the water feels a sheet leave it, or settle on it */
    stir: (p, k) => { if (!pond || !running) return; ring(p.x, p.y, Math.max(p.w, p.h) * .62, 2.4, .9 * k); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, c = Math.cos(a), s = Math.sin(a); pond.push(p.x + c * p.w * .5, p.y + s * p.h * .5, Math.min(p.w, p.h) * .16, c * 260 * k, s * 260 * k, .5); } env.startle = Math.max(env.startle, .5 * k); },
    hinted: () => { hinted = false; },
    caption: (w, label) => {
      const quote = say.quote(w), note = say.note(w); $('h2', label).textContent = say.title(w); $('.v-meta', label).textContent = say.meta(w); label.classList.toggle('wordy', (quote || '').length > (zh ? 60 : 190));
      $('.v-words', label).replaceChildren(...[quote && el('blockquote', { textContent: quote }), note && el('p', { textContent: note })].filter(Boolean));
      $('.v-place', label).textContent = say.hangs(w); const a = $('.v-rec', label); a.hidden = !w.rec; if (w.rec) a.href = 'https://www.arts.wa.gov/collection/artwork/?id=' + w.rec;
      $('.v-hint', label).textContent = hinted ? '' : say.hint(); hinted = true; label.classList.remove('tight'); if (innerWidth > 820 && label.scrollHeight > label.clientHeight + 4) label.classList.add('tight');
    }
  });
  /* bring the page to a painting's place in the story. Breakfast is only finished at the end of its scene */
  function toWork(id) { if (root.classList.contains('paints') && making.el.dataset.id === id) { scrollTo({ top: making.el.getBoundingClientRect().top + scrollY + $('.run').offsetHeight, behavior: 'instant' }); making.p = 1; return; } const r = $(`.work[data-id="${id}"] .paper`).getBoundingClientRect(); scrollTo({ top: r.top + scrollY + r.height / 2 - innerHeight / 2, behavior: 'instant' }); }
  const openWork = (id, from) => { where = from?.closest('.hall') ? 'gallery' : from?.closest('.list,.pins') ? 'map' : 'story'; viewer.show(id, from); };
  /* sending someone the page, or one painting. Only offered where the page has an address of its own to send */
  { const own = window.top === window && /^https?:$/.test(location.protocol), here = location.origin + location.pathname;
    const send = async (b, title, url) => { try { if (touch && navigator.share) await navigator.share({ title, url }); else { await navigator.clipboard.writeText(url); const t = b.textContent; b.textContent = say.copied(); setTimeout(() => { b.textContent = t; }, 2200); } } catch (e) { /* closed without sharing */ } };
    const one = $('.v-share'), page = $('.share-page'); one.hidden = page.hidden = !own; one.onclick = () => send(one, say.by(byId[viewer.id]), here + '#' + viewer.id); page.onclick = () => send(page, document.title, here); }
  const fromAddress = () => { const id = location.hash.slice(1); if (byId[id] && !viewer.open) { where = 'story'; leap = true; toWork(id); requestAnimationFrame(() => requestAnimationFrame(() => viewer.show(id))); } };
  addEventListener('hashchange', fromAddress);

  /* ---------- scrolling ----------
     Trackpads, touch, keys and the scrollbar are left alone. A mouse wheel moves in steps, so while the water is running the steps are
     smoothed out. If anything at all is wrong (no frames, the page not moving), the wheel goes straight back to the browser. */
  const glide = { on: false, at: 0, to: 0, stuck: 0, off: calmMotion, beat: -1e9, pace: 7.5, ride: null, stop() { this.on = false; this.ride = null; } };
  const limit = () => root.scrollHeight - innerHeight;
  addEventListener('wheel', e => {
    if (glide.off || e.defaultPrevented || e.ctrlKey || e.shiftKey || viewer.open || performance.now() - glide.beat > 140) { glide.stop(); return; }
    const notched = e.deltaMode === 1 || (Math.abs(e.deltaY) >= 50 && Math.abs(e.wheelDeltaY || 0) % 120 === 0); if (!notched || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { glide.stop(); return; }
    e.preventDefault(); glide.ride = null; if (!glide.on) { glide.on = true; glide.at = glide.to = scrollY; glide.stuck = 0; } glide.pace = 7.5;
    glide.to = clamp(glide.to + e.deltaY * (e.deltaMode === 1 ? 36 : 1) * 1.1, 0, limit());
  }, { passive: false });
  const goTo = t => { const aim = () => clamp(typeof t === 'number' ? t : t.id === 'top' ? 0 : t.getBoundingClientRect().top + scrollY, 0, limit()), y = aim(); if (glide.off || performance.now() - glide.beat > 140) { scrollTo({ top: y, behavior: calmMotion ? 'auto' : 'smooth' }); return; } glide.on = false; glide.ride = { from: scrollY, aim, t: 0, dur: clamp(Math.abs(y - scrollY) / innerHeight * .28 + .9, 1, 2.6) }; };
  function glideStep(dt) {
    if (glide.ride) { const r = glide.ride; r.t += dt / r.dur; scrollTo({ top: lerp(r.from, r.aim(), ease(clamp(r.t))), behavior: 'instant' }); if (r.t >= 1) { glide.ride = null; away = 0; root.classList.remove('away'); } return; }
    if (!glide.on) return; if (Math.abs(scrollY - glide.at) > 3) { glide.on = false; return; }                      // something else is scrolling: get out of its way
    const was = scrollY, gap = glide.to - glide.at; if (Math.abs(gap) < .6) { glide.on = false; return; }
    glide.at += Math.sign(gap) * Math.max(Math.abs(gap) * (1 - Math.exp(-dt * glide.pace)), Math.min(Math.abs(gap), .8)); scrollTo({ top: glide.at, behavior: 'instant' });
    if (Math.abs(scrollY - was) < .01 && Math.abs(gap) > 8) { if (++glide.stuck > 12) { glide.off = true; glide.on = false; scrollBy(0, gap); } } else glide.stuck = 0; glide.at = scrollY + clamp(glide.at - scrollY, -1, 1);
  }
  for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { if (glide.on) glide.stop(); glide.ride = null; }, { passive: true });
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault(); goTo(t); t.tabIndex = -1; t.focus({ preventScroll: true }); });
  const navs = $$('.bar nav a'), seen = new IntersectionObserver(es => es.forEach(e => { const a = navs.find(n => n.hash === '#' + e.target.id); if (a) e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }), { rootMargin: '-50% 0px -50% 0px' });
  $$('main>section').forEach(s => seen.observe(s));

  /* paintings soak into their paper the first time you reach them. The soft hole is a tiny picture made here: a CSS gradient would stop the page for a tenth of a second the first time it is drawn */
  { const c = el('canvas', { width: 128, height: 128 }), g = c.getContext('2d'), d = g.createImageData(128, 128); for (let i = 0; i < 16384; i++) { const r = Math.hypot(i % 128 - 63.5, (i >> 7) - 63.5) / 63.5 / .95, a = clamp((r - .08) / .74); d.data.set([246, 244, 236, a * a * (3 - 2 * a) * 255], i * 4); } g.putImageData(d, 0, 0); root.style.setProperty('--hole', `url(${c.toDataURL()})`); }
  const sheets = $$('.paper').map((e, i) => ({ el: e, img: $('img', e), base: +(e.parentNode.dataset.tilt || 0), x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, dx: 0, dy: 0, turn: 0, seed: i * 2.4, landed: false, live: !!e.closest('.making') }));
  { const go = s => { s.el.classList.add('in'); s.landed = true; setTimeout(() => s.el.classList.add('done'), 3000); };
    const near = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; near.unobserve(e.target); const s = sheets.find(s => s.el === e.target); if (!s.landed) s.el.classList.add('near'); s.img.loading = 'eager'; s.ready = s.img.decode().catch(() => {}); }), { rootMargin: '90% 0px' });                        // unpacked before it is needed
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const s = sheets.find(s => s.el === e.target); Promise.race([s.ready || s.img.decode().catch(() => {}), new Promise(r => setTimeout(r, 2500))]).then(() => go(s)); }), { rootMargin: '0px 0px -3% 0px' });
    sheets.forEach(s => { near.observe(s.el); if (s.live) { s.el.classList.add('in', 'done'); s.landed = s.inked = true; } else io.observe(s.el); }); }

  /* ---------- watching Breakfast being painted ----------
     Scrolling moves the brush. The view follows it in close, then draws back to the whole sheet, and the real painting takes over from the drawn one. */
  const making = { el: $('.making'), easel: $('.easel'), says: $('.stroke'), sheet: $('.making .paper'), on: false, top: 0, span: 1, held: 0, p: 0, want: 0, solid: 0, tex: null, lost: false, tall: 0, look: [[.5, .5, 1], [.5, .5, 1]], view: null, step: -1 };
  const STROKES = ['The first carp, in pale wash', 'The second', 'Dark ink: the back, the scales, the eyes', 'Reeds', 'Shrimp', 'Her name, and her seals', 'Finished'], TURNS = [.135, .335, .575, .745, .90, .995];
  if (!calmMotion) root.classList.add('paints');                                               // its room is kept from the start, so the page never shifts as it loads
  making.say = () => { making.says.textContent = zh ? ZH.strokes[Math.max(0, making.step)] : STROKES[Math.max(0, making.step)]; }; spoken.push(making.say);
  making.follow = dt => {
    const m = making; m.held = m.on ? clamp(scrollY - m.top, 0, m.span) : 0; if (!m.on) return; const lead = innerHeight * .3, s = clamp((scrollY - m.top + lead) / (m.span * .87 + lead)); m.want = m.tex || m.lost ? (s < .78 ? s / .78 * .88 : .88 + (s - .78) / .22 * .12) : +(m.p >= 1); /* her name gets twice the room, and the finished sheet stays a while */ const near = scrollY > m.top - innerHeight * 1.2 && scrollY < m.top + m.span + innerHeight * 1.4;
    m.p = near ? m.p + clamp((m.want - m.p) * (1 - Math.exp(-dt * 7)), -dt * .9, dt * .45) : m.want; if (m.want >= 1 && m.p > .998) m.p = 1;
    const step = TURNS.filter(t => m.p >= t).length; if (step !== m.step) { m.step = step; m.says.classList.add('gone'); setTimeout(() => { m.say(); m.says.classList.remove('gone'); }, 260); }
    const made = m.p >= 1 && (!m.view || m.view[2] < 1.004); m.el.classList.toggle('made', made); m.solid = made ? Math.min(1, m.solid + dt / 1.1) : 0;
  };
  /* the frame it is seen through (the finished sheet's own place; taller on a phone, where the sheet is small) and where the whole sheet lies behind that frame */
  making.pose = dt => {
    const m = making, r = m.sheet.getBoundingClientRect(); const L = m.look, at = m.p * (L.length - 1), i = Math.min(L.length - 2, at | 0), g = L[i].map((v, k) => lerp(v, L[i + 1][k], at - i)), soft = 1 - Math.exp(-dt * 3.2); m.view = m.view && dt < 1 ? m.view.map((v, k) => v + (g[k] - v) * soft) : g; if (m.p >= 1 && m.view[2] < 1.004) m.view = [.5, .5, 1];
    const [fx, fy, z] = m.view, w = r.width * z, h = r.height * z, fh = Math.max(r.height, Math.min(m.tall, h)), top = r.top + r.height / 2 - fh / 2, x = clamp(r.left + r.width / 2 - fx * w, r.right - w, r.left), y = clamp(top + fh / 2 - fy * h, top + fh - h, top);
    return { frame: [r.left, top, r.width, fh], sheet: [x, y, w, h], settled: z < 1.004 };
  };

  /* ---------- the pond ---------- */
  let canvas = $('#water'), pond = null, S = null, sketch = null, running = false, W = 1, H = 1, sy = 0, why = '';
  const koi = [], T = {}, layers = [], rects = { calm: [], tints: [], rain: [], koi: [] }, pointer = { x: 0, y: 0, px: 0, py: 0, t: -9, on: false }, rings = [];
  /* the view onto the water. It follows the page, but holds still while a section is pinned, and slides sideways along the gallery */
  const cam = { x: 0, y: 0 };
  let river = null, award = null, fishMesh = null, last = 0, away = 0, lastW = 0;
  const CARRY = .42;                                            // how much of the scroll carries the koi off with the page
  /* coat: which fish (see tools/bodies.py). size: beside the largest. */
  const CAST = [{ coat: 0, size: 1 }, { coat: 1, size: .92, red: 1, dye: 'red', pace: 1.06 }, { coat: 3, size: .80, red: .9, pace: 1.1 }, { coat: 2, size: .97, pace: .92 }, { coat: 1, size: .62, red: 1, dye: 'red', pace: 1.2 }, { coat: 0, size: .66, pace: 1.18 }];

  const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('picture')); i.src = src; });
  /* where things are on the page. Those inside the gallery are marked, because the walk moves them: g 1 = its title, g 2 = in the row of paintings */
  const marked = (r, e) => { r.g = e.closest('.easel') ? 3 : e.closest('.hand') ? 2 : e.closest('.reel') ? 1 : 0; return r; };
  const pageRect = e => { const r = e.getBoundingClientRect(); return marked([r.left + scrollX, r.top + scrollY, r.width, r.height], e); };
  const moved = r => r.g === 3 ? [r[0], r[1] + making.held, r[2], r[3]] : r.g ? [r[0] - (gallery.on || r.g === 2 ? gallery.x : 0), r[1] + gallery.held, r[2], r[3]] : r;
  const onScreen = (r, m = 0) => r[1] + r[3] > sy - m && r[1] < sy + H + m, shows = r => (Math.min(r[1] + r[3], sy + H) - Math.max(r[1], sy)) / Math.min(r[3], H);

  /* draw a heading to a texture, exactly where the browser laid it out */
  function wordsTexture(e) {
    const cs = getComputedStyle(e), size = parseFloat(cs.fontSize), box = e.getBoundingClientRect(), pad = size * .75, k = Math.min(S.dpr, 2, 4000 / (box.width + 2 * pad));
    const c = document.createElement('canvas'); c.width = Math.ceil((box.width + 2 * pad) * k); c.height = Math.ceil((box.height + 2 * pad) * k); const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    g.scale(k, k); g.fillStyle = '#fff'; g.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`; if ('letterSpacing' in g) g.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; g.textBaseline = 'alphabetic'; const up = g.measureText('H').fontBoundingBoxAscent, R = document.createRange();
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while ((n = walk.nextNode())) for (const m of n.data.matchAll(/[\u2e80-\u9fff\uff00-\uffef]|[^\s\u2e80-\u9fff\uff00-\uffef]+/g)) { R.setStart(n, m.index); R.setEnd(n, m.index + m[0].length); const r = R.getClientRects()[0]; if (!r) continue; g.save(); g.translate(r.left - box.left + pad, r.top - box.top + pad + up); if (!('letterSpacing' in g)) g.scale(r.width / (g.measureText(m[0]).width || r.width), 1); g.fillText(m[0], 0, 0); g.restore(); }
    return { tex: pond.texture(c, { one: true }), rect: marked([box.left - pad, box.top + scrollY - pad, box.width + 2 * pad, box.height + 2 * pad], e), em: size / S.H };
  }

  function build() {
    $$('.decor').forEach((e, i) => { const n = e.dataset.tex, s = window.BRUSH.size[n]; e.style.aspectRatio = s[0] + '/' + s[1]; 
      layers.push({ kind: 'brush', el: e, key: n, p: 0, seed: i * 3.1, dens: +e.dataset.dens, flip: 'flip' in e.dataset ? 1 : 0, drift: +e.dataset.drift || 0, from: (e.dataset.from || '.5,.5').split(',').map(Number), dur: 3.4, rip: 1, sway: 1 }); });
    $$('.land>img').forEach(e => layers.push({ kind: 'brush', el: e, key: 'map', p: 0, seed: 9, dens: 1.7, flip: 0, drift: 0, from: [.1, .3], dur: 3.4, rip: .16 }));
    $$('.name img').forEach(e => layers.push({ kind: 'brush', el: e, key: 'name', p: 0, seed: 4, dens: 3, flip: 0, drift: 0, from: [.4, 0], dur: 3, rip: .8 }));
    $$('[data-ink]').forEach((e, i) => layers.push({ kind: 'words', el: e, p: 0, seed: i * 5.7, next: 0, rip: 'gentle' in e.dataset ? .42 : 1 }));
    layers.push({ kind: 'sign', el: $('.sig'), p: 0, seal: 0, press: 1.3, rip: .1, next: 0 }); award = { el: $('.award'), h2: $('[data-resist]'), p: 0, next: 0 };
  }

  function measure() {
    W = root.clientWidth; const probe = $('#stage'); H = innerHeight; if (touch) { probe.style.setProperty('height', '100lvh'); H = Math.max(H, probe.clientHeight); probe.style.removeProperty('height'); }
    const M = pond ? (touch ? 96 : 56) : 0; canvas.style.height = H + 2 * M + 'px'; canvas.style.top = -M + 'px'; lastW = W; if (pond) pond.size(W, H, touch, M); else sketch?.size(W, H);
    making.on = !!pond && !making.lost; root.classList.toggle('paints', making.on); making.easel.style.position = 'relative'; gallery.measure();
    { const r = making.el.getBoundingClientRect(); making.top = r.top + scrollY; making.span = Math.max(1, $('.run').offsetHeight); if (making.on) { const e = making.easel.getBoundingClientRect(), s = making.sheet.getBoundingClientRect(), words = making.says.getBoundingClientRect(), low = words.bottom + 12 + s.height / 2, mid = innerWidth > 820 ? s.top + s.height / 2 : Math.max(e.top + e.height * .58, low); making.easel.style.setProperty('--mid', Math.round(low - e.top) + 'px'); making.tall = innerWidth > 820 ? s.height : 2 * Math.min(mid - words.top - words.height - 10, e.bottom - 18 - mid); } }
    for (const s of sheets) { if (s.live) { s.r = null; continue; } s.el.style.transform = 'none'; s.r = pageRect(s.el); s.img.sizes = Math.round(s.r[2]) + 'px'; }
    for (const l of layers) { if (l.kind === 'words' && pond) { pond.free(l.tex); Object.assign(l, wordsTexture(l.el)); } else l.rect = pageRect(l.el); l.box = pageRect(l.el); if (!l.box[2]) l.rect = l.box = null; }
    /* sticky: measure it as if the section had just arrived */
    const st = $('.stamp'); st.style.position = 'relative'; if (pond) { pond.free(award.tex); const t = wordsTexture(award.h2); Object.assign(award, { tex: t.tex, text: t.rect, em: t.em }); } award.rect = pageRect(award.el); st.style.position = '';
    rects.calm = $$('[data-calm]').map(pageRect); rects.rain = $$('[data-rain]').map(pageRect); rects.tints = $$('[data-tint]').map(e => ({ r: pageRect(e), c: e.dataset.tint.split(',').map(v => v / 255) })); rects.koi = $$('[data-koi]').map(e => ({ r: pageRect(e), n: +e.dataset.koi, gather: 'gather' in e.dataset }));
    making.easel.style.position = ''; gallery.hall.style.position = ''; gallery.follow(); making.follow(1);
    /* the river runs through the marker beside each event */
    if (pond) {
      const P = $$('.river li i').map(e => { const r = pageRect(e); return [r[0], r[1]]; }), box = pageRect($('.river')), narrow = W < 821, amp = narrow ? W * .045 : W * .05, hw = narrow ? 13 : clamp(W * .021, 16, 38);
      const Q = [[P[0][0] + amp * 3, box[1] - H * .12], ...P, [narrow ? W * .1 : W * .5, box[1] + box[3] + H * .02]], pts = []; let len = 0;
      for (let i = 0; i < Q.length - 1; i++) { const a = Q[Math.max(0, i - 1)], b = Q[i], c = Q[i + 1], d = Q[Math.min(Q.length - 1, i + 2)]; for (let j = 0; j < 44; j++) { const t = j / 44, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); pts.push([f(0) + Math.sin((i + t) * 4.4) * amp * .45, f(1)]); } }
      const v = [], ix = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); p[2] = len; const w = hw * (1 + .42 * Math.sin(i * .11) + .25 * Math.sin(i * .043 + 2)) * 1.25;
        for (const s of [-1, 1]) v.push(p[0] - (b[1] - a[1]) / n * w * s, p[1] + (b[0] - a[0]) / n * w * s, len, s); if (i) { const o = i * 2; ix.push(o - 2, o - 1, o, o, o - 1, o + 1); } });
      river?.mesh.free(); river = { pts, len, tip: river?.tip || 0, top: pts[0][1], end: pts[pts.length - 1][1], mesh: pond.mesh(new Float32Array(v), new Uint16Array(ix)) };
    }
    const base = clamp(Math.min(H * .335, W * .43), 140, 400); if (S) S.rough = clamp(base / 400, .42, .85); koi.forEach((k, i) => { k.len = base * CAST[i].size; });
  }

  /* ---------- where the koi go ---------- */
  const env = { W: 1, H: 1, T: 0, startle: 0, pond: null, words: [], titles: [], calm: [], decide: null };
  const within = (r, x, y, m) => x > r[0] - m && x < r[0] + r[2] + m && y > r[1] - m && y < r[1] + r[3] + m;
  const free = (x, y) => { const Y = y + sy; let s = 1; for (const r of env.calm) if (within(r, x, Y, 50)) s -= .7; for (const r of env.titles) if (within(r, x, Y, 30)) s -= .8; for (const h of sheets) if (h.r && within(h.r, x, Y, -40)) s -= .3; return s; };
  /* swim through a title, from this side out past the other */
  function cross(k, w) {
    const right = k.x < w.x + w.w / 2, y0 = w.y + w.h * rnd(.2, .5), y1 = w.y + w.h * rnd(.5, .85), a = right ? w.x - k.len * .2 : w.x + w.w + k.len * .2, b = right ? w.x + w.w + k.len * .6 : w.x - k.len * .6;
    k.go([{ x: a, y: y0 }, { x: lerp(a, b, .5), y: Math.random() < .5 ? w.y + w.h * rnd(.6, .95) : (y0 + y1) / 2 }, { x: b, y: y1 }], 12); k.crossing = env.T + 9; w.of.next = env.T + rnd(11, 16);
  }
  env.decide = k => {
    k.crossing = 0;
    if (pointer.on && env.T - pointer.t < 3 && Math.random() < .28) { k.go([{ x: pointer.x + rnd(-60, 60), y: pointer.y + rnd(-60, 60) }], 5); return; }
    /* look for open water that doesn't mean doubling back, clear of words and of each other */
    let best = null, top = -99; for (let i = 0; i < 14; i++) { const x = W * rnd(.02, .98), y = H * rnd(.08, .96), dx = x - k.x, dy = y - k.y, d = Math.hypot(dx, dy); if (d < k.len * 1.2) continue; const t = Math.atan2(dy, dx) - k.a, turn = Math.abs(Math.atan2(Math.sin(t), Math.cos(t)));
      let s = free(x, y) - turn * .28; for (const q of [.25, .5, .75]) s += .5 * free(k.x + dx * q, k.y + dy * q); for (const o of koi) if (o !== k && o.want) s -= .6 * Math.exp(-(((o.tx - x) ** 2 + (o.ty - y) ** 2) / (k.len * k.len * 1.4))); if (s > top) { top = s; best = { x, y }; } }
    best ||= { x: W * .5, y: H * .5 }; k.go([best], rnd(4, 8));
  };

  /* scrolling: the koi turn and swim the way you are going, keeping you company */
  const flow = { x: 0, y: 0 }, rushing = () => Math.max(Math.abs(flow.x), Math.abs(flow.y)) > 190;
  function travel(dt, n) {
    const side = Math.abs(flow.x) > Math.abs(flow.y), v = Math.abs(side ? flow.x : flow.y), dir = Math.sign(side ? flow.x : flow.y) || 1, on = v > 190;
    const long = side ? W : H, across = side ? H : W;                                          // along the way you are going, and across it
    koi.forEach((k, i) => {
      if (k.script || !k.want) { k.travel = 0; return; }
      if (!on) { if (k.travel) { k.travel = 0; k.ttl = Math.min(k.ttl, .25 + i * .3); } return; }
      k.lane ??= (i * .37 + .16) % .74 + .13; if (Math.random() < dt * .12) k.lane = rnd(.10, .90);
      k.travel = Math.min(v * CARRY * 1.12, 950); k.crossing = 0; k.path.length = 0; k.ttl = 2;
      const at = side ? k.x : k.y, spot = long * (dir > 0 ? .50 + .13 * (i % 4) : .50 - .13 * (i % 4)), ahead = at + dir * k.len * 1.3 + (spot - at) * .5, t = !side && i % 3 ? env.titles.find(r => W - r[0] - r[2] > W * .16 || r[0] > W * .22) : null;
      let lane = across * k.lane + Math.sin(env.T * 1.1 + i * 2) * across * .07; if (t && lane > t[0] - 40 && lane < t[0] + t[2] + 40) { const right = W - t[0] - t[2] > t[0], a = right ? t[0] + t[2] : 0, b = right ? W : t[0]; lane = lerp(a, b, .3 + .5 * k.lane); }                       // most go round a title, one goes through
      k.tx = side ? ahead : lane; k.ty = side ? lane : ahead;
      /* fallen off the edge behind you: swim back in from there */
      const tail = k.len * 1.9, edge = dir > 0 ? -k.len * .25 : long + k.len * .25, face = side ? (dir > 0 ? 0 : Math.PI) : dir * Math.PI / 2;
      if (dir > 0 ? at < -tail : at > long + tail) { side ? k.place(edge, across * k.lane, face + rnd(-.3, .3)) : k.place(across * k.lane, edge, face + rnd(-.3, .3)); k.speed = k.travel + k.len; }
      if (dir > 0 ? at > long * .93 : at < long * .07) k.travel *= .35;
    });
    return on;
  }
  function direct(dt) {
    const mid = sy + H * .55, here = rects.koi.find(s => mid < s.r[1] + s.r[3]) || rects.koi[rects.koi.length - 1], n = Math.min(here ? here.n : 3, koi.length);
    env.calm = rects.calm.map(moved); const inSight = l => l.at && onScreen(l.at) && l.at[0] + l.at[2] > W * .12 && l.at[0] < W * .9;
    env.words = layers.filter(l => (l.kind === 'words' ? l.p >= 1 : l.kind === 'sign' && l.p >= 1 && intro.t > 8.2) && inSight(l) && shows(l.at) > .55).map(l => { const sig = l.kind === 'sign', [x, y, w, h] = l.at; return { x, y: y - sy + (sig ? h * .16 : 0), w: w * (sig ? .8 : 1), h: h * (sig ? .55 : 1), of: l }; });
    if (award && award.p >= 1 && award.box) env.words.push({ x: award.box.left, y: award.box.top, w: award.box.width, h: award.box.height, of: award });
    env.titles = layers.filter(l => inSight(l) && (l.kind === 'words' || (l.kind === 'sign' && !intro.on))).map(l => l.at); if (award?.box) for (const e of [env.T < award.next ? award.box : null, award.small]) if (e) env.titles.push([e.left, e.top + sy, e.width, e.height]);
    /* one koi at a time goes through a title, and the words get time to settle after */
    if (!viewer.open && !rushing() && !here?.gather && !koi.some(k => k.want && k.crossing > env.T)) {
      const w = env.words.find(w => env.T > w.of.next); let best = null, d = 1e9;
      if (w) koi.forEach((o, i) => { if (i >= n || o.script || o.show < .5) return; const y = o.y - w.y - w.h / 2, e = Math.min(Math.hypot(o.x - w.x, y), Math.hypot(o.x - w.x - w.w, y)) * (o === koi.last ? 1.8 : 1); if (e < d) { d = e; best = o; } });
      if (best) { koi.last = best; cross(best, w); }
    }
    if (viewer.open) { env.words = []; env.titles = []; const r = viewer.label.getBoundingClientRect(); env.calm = [[r.left, r.top + sy, r.width, r.height]]; }
    const going = travel(dt, n);
    koi.forEach((k, i) => {
      if (!intro.on) k.want = i < n ? 1 : 0;
      if (k.script) { k.veil = 1; return; }
      /* keep off the words: turn away from any that are coming up, and go faint while passing over a paragraph */
      k.veil = 1; const q = k.len * .6, ax = k.x + Math.cos(k.a) * q, ay = k.y + sy + Math.sin(k.a) * q, small = k.len * .05; let dodge = null;
      for (const r of env.calm) { if (!onScreen(r, 60)) continue; for (const j of [2, 8, 14, 20]) if (within(r, k.RX[j], k.RY[j] + sy, small)) k.veil = .30; if (within(r, ax, ay, k.len * .15)) dodge = r; }
      if (!(k.crossing > env.T)) for (const r of env.titles) if (within(r, ax, ay, 0) && !within(r, k.x, k.y + sy, -30)) dodge = r;
      if (going) return; if (dodge && !here?.gather && k.crossing < env.T) { const cx = dodge[0] + dodge[2] / 2, cy = dodge[1] + dodge[3] / 2 - sy, side = Math.sign(Math.cos(k.a) * (cy - k.y) - Math.sin(k.a) * (cx - k.x)) || 1, a = k.a - side * 1.45; k.path.length = 0; k.tx = k.x + Math.cos(a) * k.len * 1.5; k.ty = k.y + Math.sin(a) * k.len * 1.5; k.ttl = 1.3; }
      /* left behind by a long scroll: come back in from the side */
      if (k.y < -H * .7 || k.y > H * 1.7 || k.x < -W * .5 - k.len * 2 || k.x > W * 1.5 + k.len * 2) { const left = Math.random() < .5, y = H * rnd(.2, .85); k.place(left ? -k.len * .5 : W + k.len * .5, y, left ? 0 : Math.PI); k.crossing = 0; env.decide(k); }
      if (viewer.open) return;
      if (here?.gather) { const q = layers.find(l => l.el.matches('.family>blockquote'))?.box; if (q && shows(q) > .4) { const narrow = W < 821, rx = narrow ? W * .75 : Math.max(q[2] * .5 + k.len * .42, W * .40), ry = narrow ? q[3] * .5 + k.len * .8 : Math.max(q[3] * .5 + k.len * .42, H * .34), cx = W * .5, cy = q[1] - sy + q[3] * .5, cur = Math.atan2((k.y - cy) / ry, (k.x - cx) / rx), slot = env.T * .34 + i / n * 6.283 - cur, gap = Math.atan2(Math.sin(slot), Math.cos(slot)), a = cur + .85; k.travel = Math.max(0, gap) * k.len * .22; k.path.length = 0; k.tx = cx + Math.cos(a) * rx; k.ty = cy + Math.sin(a) * ry; k.ttl = 3; k.crossing = 0; } }
      else if (i === 0 && river && river.tip > 20 && river.tip < river.len - 40) { const p = river.pts.find(p => p[2] >= river.tip); if (p) { const e = p[1] - sy; if (e > 0 && e < H) { const li = env.calm.find(r => r[1] < p[1] + 160 && r[1] + r[3] > p[1] - 160 && Math.abs(r[0] - p[0]) < W * .6), away = li && li[0] + li[2] / 2 > p[0] ? -1 : 1; k.path.length = 0; k.tx = p[0] + away * k.len * (.45 + .5 * Math.sin(env.T * .9)); k.ty = e + k.len * (.15 + .4 * Math.cos(env.T * .7)); k.ttl = 1.5; } } }
    });
  }

  /* ---------- opening: a drop falls, a koi swims out of it, she signs her name, and the red koi rises from her seal ---------- */
  const intro = { t: 0, on: true, done: false };
  const ring = (x, y, r, life, amp, seed = Math.random() * 40, wait = 0) => rings.push({ x: x + cam.x, y: y + cam.y, r, life, amp, seed, t: -wait });
  const spiral = (k, dt) => { const t = intro.t - .5; if (t > 3.1 || !intro.on) { k.script = null; k.speed = k.len * .8; k.go([{ x: W * .20, y: H * .68 }, { x: W * .48, y: H * .84 }], 7); return false; }
    const R = Math.min(W, H) * (.03 + .33 * ease(clamp(t / 2.4))), w = 2.5 - .34 * t, a = 2.5 * t - .17 * t * t - 1.2; k.x = W * .5 + Math.cos(a) * R * 1.35; k.y = H * .47 + Math.sin(a) * R; k.a = Math.atan2(Math.cos(a), -Math.sin(a) * 1.35); k.speed = R * w; k.turn = .7; k.burst = Math.max(k.burst, .5); return true; };
  function opening(dt) {
    const t = intro.t += dt * (intro.on ? 1 : 3), cx = W * .5, cy = H * .47, R = Math.min(W, H);
    if (t > .1 && !intro.a) { intro.a = 1; root.classList.add('ready'); ring(cx, cy, R * .42, 3.2, 1.5, 2); ring(cx, cy, R * .24, 2.6, 1.2, 7, .25); pond.drop(cx, cy, R * .040, { ink: 2.4 }); for (let i = 0; i < 11; i++) { const a = i * .571 + Math.random() * .4; pond.push(cx + Math.cos(a) * R * .03, cy + Math.sin(a) * R * .03, R * .03, Math.cos(a) * R * rnd(.5, 1.25), Math.sin(a) * R * rnd(.5, 1.25), .9); } koi[0].want = 1; }
    const sig = layers.find(l => l.kind === 'sign'), was = sig.p; sig.p = clamp((t - 2.1) / 3.1);
    if (sig.p > 0 && sig.p < 1) { const at = q => { const P = A.pen; let i = P.findIndex(p => p[2] >= q); if (i < 0) i = P.length - 1; const p = P[i]; return [sig.rect[0] + p[0] * sig.rect[2], sig.rect[1] - sy + p[1] * sig.rect[3]]; }, a = at(was), b = at(sig.p), d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < sig.rect[2] * .05) { const s = sig.rect[2] * .012; pond.drop(b[0], b[1], s, { ink: 1.5 * dt }); pond.push(b[0], b[1], s * 1.6, (b[0] - a[0]) / Math.max(dt, .008) * .22, (b[1] - a[1]) / Math.max(dt, .008) * .22, .25); } }
    sig.rip = .1 + .9 * ease(clamp((t - 6.2) / 1.6)); const st = clamp((t - 5.45) / .2); sig.seal = st; sig.press = 1.24 - .24 * st * st;
    const x = sig.rect[0] + sig.rect[2] * .8965, y = sig.rect[1] - sy + sig.rect[3] * .32, r = sig.rect[2] * .09;
    if (st > .9 && !intro.b) { intro.b = 1; ring(x, y, r * 3.4, 2.4, 1.2, 4); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; pond.push(x + Math.cos(a) * r, y + Math.sin(a) * r, r * .4, Math.cos(a) * R * .30, Math.sin(a) * R * .30, .6); } pond.drop(x, y, r * .8, { red: .22 }); }
    if (t > 5.75 && !intro.c) { intro.c = 1; const k = koi[1]; k.form = k.show = 0; k.place(x, y - r * .2, Math.PI * .62); k.want = 1; k.speed = k.len * .5; k.go([{ x: W * .60, y: H * .84 }, { x: W * .22, y: H * .72 }], 8); }
    if (t > .9) layers.forEach(l => { if (l.kind === 'brush') l.wait = false; }); if (t > 5.6) root.classList.add('open'); if (t > 8.6) { intro.on = false; intro.done = true; }
  }

  /* A device that can't keep up gets a smaller picture, a step at a time. If a step doesn't help, the picture wasn't the problem
     (a phone saving its battery runs everything at half speed, for one), so put it back and leave it alone. */
  const pace = { crawl: 0, avg: 16, slow: 0, wait: 4, trial: null, fixed: false };
  function keepUp(dt) {
    if (window.__hold) return; pace.crawl = dt > .11 ? pace.crawl + dt : Math.max(0, pace.crawl - dt * 2); if (env.T > 5 && pace.crawl > 6) { fallBack(new Error('this device is too slow for the water')); return; }
    if (pace.fixed) return; pace.avg += (dt * 1000 - pace.avg) * .04; pace.wait -= dt; if (pace.wait > 0) return;
    const set = l => { S.level = l; pond.size(W, H, touch, S.M); pace.slow = 0; pace.wait = 2.2; };
    if (pace.trial) { const { avg, level } = pace.trial; pace.trial = null; if (pace.avg > avg * .9) { pace.fixed = true; set(level); return; } }
    pace.slow = pace.avg > 24 ? pace.slow + dt : Math.max(0, pace.slow - dt);
    if (pace.slow > 1.5 && S.level < 3) { pace.trial = { avg: pace.avg, level: S.level }; set(S.level + 1); }
  }

  /* ---------- every frame ---------- */
  function frame(now) {
    if (!running) return; requestAnimationFrame(frame); const real = (now - last) / 1000; last = now; glide.beat = performance.now(); glideStep(Math.min(real, .05)); if (document.hidden) return;
    let dt = clamp(real, .001, .1);
    if (pond && real < .6) keepUp(real);
    try { tick(Math.min(dt, .04), now / 1000); viewer.step(Math.min(real, .12)); } catch (e) { console.error(e); fallBack(e); }
  }
  function tick(dt, now) {
    const y = Math.max(0, scrollY), dy = y - sy, jump = leap || Math.abs(dy) > H * 1.5; leap = false; sy = y; hush += ((hushed ? 0 : 1) - hush) * Math.min(1, dt * (hushed ? 6 : 3.2)); env.W = W; env.H = H; env.T += dt; canvas.style.transform = `translate3d(0,${sy}px,0)`; env.startle = Math.max(0, env.startle - dt * 1.4);
    if (intro.on && (sy > H * .3 || !pond)) intro.on = false; if (!intro.done && pond) opening(dt);
    gallery.follow(); making.follow(dt); for (const l of layers) { l.now = l.rect && moved(l.rect); l.at = l.box && moved(l.box); }
    const pinned = (award?.rect ? clamp(sy - award.rect[1], 0, Math.max(0, award.rect[3] - H)) : 0) + gallery.held + making.held, cx = gallery.x * (gallery.on ? 1 : .45), mx = jump ? 0 : cx - cam.x, my = jump ? 0 : sy - pinned - cam.y; cam.x = cx; cam.y = sy - pinned;
    const ease7 = Math.min(1, dt * 7), t = Math.max(dt, .006); flow.x += (mx / t - flow.x) * ease7; flow.y += (my / t - flow.y) * ease7;
    direct(dt); for (const k of koi) { k.shift(mx * CARRY, my * CARRY, mx, my); if (k.want || k.show > .02) k.step(dt, env); }
    float(dt); root.classList.toggle('past', sy > H * .6); if (Math.abs(dy) > .5) { away = clamp(away + dy, 0, 160); root.classList.toggle('away', away > 120 && sy > H * .5); }
    if (!pond) { sketch.draw(koi.filter(k => k.show > .02), dt, mx, my); return; }

    S.sx = cam.x; S.sy = cam.y; const mid = sy + H * .55, tn = rects.tints.find(t => mid < t.r[1] + t.r[3]) || rects.tints[rects.tints.length - 1]; if (tn) for (let i = 0; i < 3; i++) S.tint[i] += (tn.c[i] - S.tint[i]) * Math.min(1, dt * 1.6);
    if (pointer.on) { const vx = (pointer.x - pointer.px) / dt, vy = (pointer.y - pointer.py) / dt, v = Math.hypot(vx, vy); if (v > 20) { const n = Math.min(4, 1 + Math.floor(v * dt / 40)); for (let i = 1; i <= n; i++) { const t = i / n; pond.push(lerp(pointer.px, pointer.x, t), lerp(pointer.py, pointer.y, t), 32, clamp(vx, -1500, 1500) * .28, clamp(vy, -1500, 1500) * .28, .32); } } pointer.px = pointer.x; pointer.py = pointer.y; }
    if (rects.rain.some(r => shows(r) > .35) && Math.random() < dt * 5.5) ring(W * Math.random(), H * rnd(.05, .95), rnd(34, 84), rnd(1.5, 2.6), rnd(.5, 1));
    for (const k of koi) if (k.want && k.show > .8 && k.burst > .97 && Math.random() < .22) ring(k.x, k.y, k.len * rnd(.22, .4), 2, .5);

    /* the river follows your scroll and bleeds as it goes */
    if (onScreen([0, river.top, W, river.end - river.top], H)) { const goal = river.pts.find(p => p[1] > sy + H * .66), tl = goal ? goal[2] : (sy + H * .66 > river.end ? river.len + 80 : 0), was = river.tip; if (tl > river.tip) river.tip = Math.min(tl, river.tip + Math.max((tl - river.tip) * Math.min(1, dt * 5), 40 * dt));
      if (river.tip - was > .5 && river.tip < river.len) { const i = river.pts.findIndex(p => p[2] >= river.tip), p = river.pts[i], q = river.pts[Math.max(0, i - 1)]; if (p) { const v = Math.min((river.tip - was) / dt, 900) * .3 / 12; pond.drop(p[0], p[1] - sy, 22, { ink: 1.5 * dt }); pond.push(p[0], p[1] - sy, 40, (p[0] - q[0]) * v, (p[1] - q[1]) * v, .4); } } }
    /* the seal comes down */
    { const r = award.rect, on = r[1] < sy + H * .42 && r[1] + r[3] > sy; if (on && !award.p) { award.p = .001; award.next = env.T + 5; env.startle = 1.1; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; pond.push(W / 2 + Math.cos(a) * W * .2, H * .6 + Math.sin(a) * H * .2, 90, Math.cos(a) * H * .7, Math.sin(a) * H * .7, .45); } }
      if (award.p) award.p = Math.min(1, award.p + dt / 1.7); if (!onScreen(r, H * .4)) award.p = 0; award.el.classList.toggle('struck', award.p > .35); root.classList.toggle('on-red', award.p > .5 && r[1] < sy + 30 && r[1] + r[3] > sy + 60); award.box = award.p ? award.h2.getBoundingClientRect() : null; award.small = award.p ? $('.stamp p').getBoundingClientRect() : null; }

    pond.step(dt, mx, my, .85);
    const swim = koi.filter(k => k.show > .01), size = Koi.verts * Koi.stride, v = verts.subarray(0, Math.max(1, swim.length) * size), n = Koi.index.length; swim.forEach((k, i) => v.set(k.mesh(), i * size)); if (swim.length) fishMesh.set(v);
    pond.school(fishMesh, swim.map((k, i) => ({ coat: T.coats[k.coat], fins: T.fins, red: k.red, show: k.show * (k.vis = lerp(k.vis ?? 1, k.veil ?? 1, Math.min(1, dt * 3.5))), form: k.form, bank: k.bank, seed: k.seed, far: 0, from: i * n })), n, dt);
    pond.begin();
    for (const l of layers) {
      const q = l.now; if (!q || !onScreen(q, H * .3) || q[0] > W * 1.3 || q[0] + q[2] < -W * .3 || l.wait) continue; const r = [q[0], q[1] - sy, q[2], q[3]];
      if (l.kind === 'brush') { if (!T[l.key]) continue; if (l.p || shows(q) > .12) l.p = Math.min(1, l.p + dt / l.dur); if (q !== l.rect) r[0] += (r[0] + r[2] / 2 - W / 2) * l.drift; else r[1] += (r[1] + r[3] / 2 - H / 2) * l.drift; if (l.p) pond.quad('brush', r, { tex: T[l.key], p: l.p, seed: l.seed, rip: l.rip, dens: l.dens * hush, flip: l.flip, from: l.from, cell: [0, 0, 1, 1], rot: l.sway ? Math.sin(env.T * .24 + l.seed) * .014 : 0, pad: H * .15 }); }
      else if (l.kind === 'words') { if (l.p || shows(l.at) > .2) { if (!l.p) l.next = env.T + 3.8; l.p = Math.min(1, l.p + dt / 1.5); pond.quad('words', r, { tex: l.tex, p: l.p, seed: l.seed, em: l.em, rip: l.rip, fade: hush, pad: H * .12 }); } }
      else if (l.kind === 'sign' && l.p > 0) pond.quad('sign', r, { tex: T.signature, p: l.p, seal: l.seal, press: l.press, rip: l.rip, em: l.rect[3] * .30 / S.H, fade: hush, pad: H * .18 });
    }
    if (river.tip > 1 && onScreen([0, river.top, W, river.end - river.top], 60)) pond.strip('river', river.mesh, { tip: river.tip, len: river.len, sy, fade: hush });
    if (award.p && onScreen(award.rect)) { const r = award.rect, t = award.text, off = award.box.top + cam.y - (t[3] - award.box.height) / 2; pond.quad('flood', [r[0], r[1] - sy, r[2], r[3]], { tex: award.tex, text: [t[0] + cam.x, off, t[2], t[3]], p: award.p, em: award.em }); }
    for (let i = rings.length - 1; i >= 0; i--) { const o = rings[i]; o.t += dt; if (o.t >= o.life || rings.length > 40) { rings.splice(i, 1); continue; } if (o.t > 0) pond.quad('ring', [o.x - cam.x - o.r, o.y - cam.y - o.r, o.r * 2, o.r * 2], { p: o.t / o.life, seed: o.seed, amp: o.amp }); }
    if (swim.length) {
      pond.koi();
      for (const l of layers) if (hush > .97 && l.kind === 'words' && l.p >= 1 && l.now && onScreen(l.now)) pond.over([l.now[0], l.now[1] - sy, l.now[2], l.now[3]], { tex: l.tex, p: 1, em: l.em });
      { const l = layers.find(l => l.kind === 'sign'); if (hush > .97 && l.p >= 1 && l.now && onScreen(l.now)) pond.over([l.now[0], l.now[1] - sy, l.now[2], l.now[3]], { tex: T.signature, p: 1, em: l.rect[3] * .30 / S.H }); }                       // her name shows through the koi too
      if (award.p >= 1 && award.box) { const t = award.text, r = [t[0], award.box.top - (t[3] - award.box.height) / 2, t[2], t[3]]; pond.over(r, { tex: award.tex, p: 1, em: award.em, light: 1, text: [r[0] + cam.x, r[1] + cam.y, r[2], r[3]] }); }
    }
    /* the painting being made lies on top of the koi */
    if (making.on && making.solid < 1 && onScreen([0, making.top, W, making.span + H], 40)) {
      const v = making.pose(dt); if (making.tex) pond.paper(v.frame, { ...making.tex, sheet: v.sheet, p: making.p, show: hush });
      const sealed = making.p > .952 && making.p < 1; if (sealed && !making.sealed) { const r = making.sheet.getBoundingClientRect(); ring(r.right - 20, r.bottom - 20, r.width * .5, 2.6, .8); env.startle = .5; } making.sealed = sealed || making.p >= 1;
    }
    pond.end();
  }

  /* the sheets ride on the water: they bob, lean with the scroll, and are nudged by koi passing underneath */
  function float(dt) {
    for (const s of sheets) {
      if (!s.r || !onScreen(s.r, 140)) continue; const cx = s.r[0] + s.r[2] / 2, cy = s.r[1] + s.r[3] / 2 - sy; let fx = 0, fy = 0, fa = 0;
      for (const k of koi) if (k.show > .3) { const x = k.x - cx, y = k.y - cy; if (Math.abs(x) < s.r[2] / 2 && Math.abs(y) < s.r[3] / 2) { const v = k.speed / 260, c = Math.cos(k.a) * v, d = Math.sin(k.a) * v; fx += c; fy += d; fa += (x * d - y * c) / (s.r[2] * .5); } }
      s.vx += (fx * 26 - s.x * 3.2 - s.vx * 2.2) * dt; s.vy += (fy * 26 - s.y * 3.2 - s.vy * 2.2) * dt; s.va += (fa * 2.4 - s.a * 3 - s.va * 2) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.va * dt; s.flat = (s.flat ?? 0) + ((s.up ? 1 : 0) - (s.flat ?? 0)) * (s.up ? 1 : Math.min(1, dt * 1.6));
      const T = env.T + s.seed, lean = touch ? 0 : clamp((cy - H / 2) / H, -1, 1) * -5 * (1 - s.flat); s.dx = s.x + Math.sin(T * .37) * 3; s.dy = s.y + Math.sin(T * .53) * 4; s.turn = s.base + s.a + Math.sin(T * .29) * .22;
      s.el.style.transform = `perspective(1800px) translate3d(${s.dx.toFixed(2)}px,${s.dy.toFixed(2)}px,0) rotateX(${lean.toFixed(2)}deg) rotate(${s.turn.toFixed(3)}deg)`;
      if (s.landed && !s.inked && pond) { s.inked = 1; const [x0, , w, h] = s.r, y0 = s.r[1] - sy; for (let i = 0; i < 26; i++) { const t = Math.random() * 2 * (w + h), [x, y, nx, ny] = t < w ? [t, 0, 0, -1] : t < w + h ? [w, t - w, 1, 0] : t < 2 * w + h ? [t - w - h, h, 0, 1] : [0, t - 2 * w - h, -1, 0]; pond.push(x0 + x, y0 + y, 44, nx * 150, ny * 150, .4); } }
    }
  }

  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; if (!pointer.on) { pointer.px = e.clientX; pointer.py = e.clientY; pointer.on = true; } pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = env.T; if (e.clientY < 80 && away) { away = 0; root.classList.remove('away'); } }, { passive: true });
  /* touch the water: a ring, a drop of ink, and some of the koi come to look */
  function touchWater(e) {
    if (!running || !pond || viewer.open || e.target.closest('button,a,.hall')) return; const x = e.clientX, y = e.clientY, r = Math.min(W, H);
    ring(x, y, r * .16, 2.2, 1.1); pond.drop(x, y, r * .022, { ink: 1.6 });
    for (let i = 0; i < 8; i++) { const a = i * .785 + Math.random(); pond.push(x + Math.cos(a) * 14, y + Math.sin(a) * 14, r * .022, Math.cos(a) * r * .5, Math.sin(a) * r * .5, .8); }
    koi.forEach(k => { if (!k.script && Math.random() < .6) { k.crossing = 0; k.go([{ x: x + rnd(-40, 40), y: y + rnd(-40, 40) }], 5); } });
  }
  { let tap = null; addEventListener('pointerdown', e => { if (e.pointerType === 'touch') tap = { x: e.clientX, y: e.clientY, t: e.timeStamp }; else touchWater(e); }, { passive: true });
    addEventListener('pointerup', e => { if (tap && e.pointerType === 'touch' && e.timeStamp - tap.t < 350 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 12) touchWater(e); tap = null; }, { passive: true }); addEventListener('pointercancel', () => { tap = null; }); }

  /* ---------- changing language: the page breathes out, says everything again, and the headlines write themselves in fresh ink ---------- */
  { const b = $('.tongue'), parts = $$('[data-t]').map(e => ({ e, en: e.innerHTML, key: e.dataset.t })), title = document.title;
    const font = () => new Promise(done => { if ($('#zh-font')) return done(); const l = el('link', { id: 'zh-font', rel: 'stylesheet', href: 'css/zh-font.css' }); l.onload = l.onerror = () => done(); document.head.append(l); }).then(() => Promise.race([document.fonts.load('900 80px "Noto Serif TC"', '魚').catch(() => {}), new Promise(r => setTimeout(r, 2500))]));
    const change = async on => {
      if (on === zh || b.disabled) return; b.disabled = true; hushed = true; root.classList.add('turning'); await Promise.all([on ? font() : 0, new Promise(r => setTimeout(r, calmMotion ? 0 : 330))]);
      const near = $$('main>section').find(s => s.getBoundingClientRect().bottom > innerHeight * .5) || $('main>section'), was = near.getBoundingClientRect(), part = (innerHeight * .5 - was.top) / was.height;
      zh = on; root.lang = on ? 'zh-Hant' : 'en'; root.classList.toggle('zh', on); document.title = on ? ZH.title : title;
      for (const { e, en, key } of parts) { const t = key.startsWith('q:') ? on && ZH.say.quote(ZH.works[key.slice(2)].quote) : on && ZH.text[key]; e.innerHTML = t || en; } for (const f of spoken) f(); label();
      if (running) measure(); const r = near.getBoundingClientRect(); leap = true; scrollBy({ top: r.top + r.height * part - innerHeight * .5, behavior: 'instant' }); layers.forEach(l => { if (l.kind === 'words') { l.p = 0; l.next = env.T + 4; } });
      try { localStorage.setItem('lucy-liu-language', on ? 'zh' : 'en'); } catch (e) { /* not remembered, no harm */ }
      hushed = false; root.classList.remove('turning'); b.disabled = false;
    };
    const label = () => { b.textContent = zh ? 'English' : '中文'; b.lang = zh ? 'en' : 'zh-Hant'; b.setAttribute('aria-label', zh ? 'Read this page in English' : '閱讀中文版'); };
    if (ZH) { b.hidden = false; label(); b.onclick = () => change(!zh); let want = location.hash === '#zh'; try { want ||= localStorage.getItem('lucy-liu-language') === 'zh'; } catch (e) { /* as above */ } if (want) window.addEventListener('load', () => setTimeout(() => change(true), 300)); }
    window.__speak = change; }

  /* ---------- music: a guqin, only when asked for ---------- */
  { const b = $('.sound'), words = $('.sound span'); let on = false, a = null, level = 0, fading = 0, rest = 0;
    const label = () => { words.textContent = zh ? (on ? '停止音樂' : '播放音樂') : on ? 'Pause music' : 'Play music'; }; speak(label);
    const fade = (to, secs, then) => { clearInterval(fading); const from = level, t0 = performance.now(); fading = setInterval(() => { const t = clamp((performance.now() - t0) / (secs * 1000)); level = lerp(from, to, t); a.volume = level * level; if (t >= 1) { clearInterval(fading); then?.(); } }, 40); };
    const set = v => { on = v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); label(); };
    const play = () => { clearTimeout(rest); a.play().then(() => { b.classList.remove('wait'); if (on) fade(.85, 2.2); else a.pause(); }, () => { b.classList.remove('wait'); set(false); }); };
    b.onclick = () => {
      if (!a) { a = new Audio('audio/yangguan.mp3'); a.preload = 'auto'; a.volume = 0; a.onended = () => { rest = setTimeout(() => { if (on && !document.hidden) { a.currentTime = 0; play(); } }, 7000); }; a.onerror = () => { b.classList.remove('wait'); set(false); b.hidden = true; }; }
      set(!on); if (on) { b.classList.add('wait'); play(); } else { clearTimeout(rest); b.classList.remove('wait'); fade(0, .7, () => a.pause()); }
    };
    document.addEventListener('visibilitychange', () => { if (!on || !a) return; if (document.hidden) { clearInterval(fading); clearTimeout(rest); a.pause(); level = 0; a.volume = 0; } else play(); }); b.hidden = false; }

  /* ---------- start ---------- */
  const status = m => { why = m; if (location.hash === '#check') { let b = $('#check-box'); if (!b) { b = el('pre', { id: 'check-box' }); b.style.cssText = 'position:fixed;z-index:99;left:12px;bottom:12px;margin:0;padding:12px 16px;background:#15161a;color:#fff;font:14px/1.5 Consolas,monospace;white-space:pre-wrap;max-width:90vw'; document.body.append(b); } b.textContent = m; } };
  let verts = null;
  function hatch() { koi.length = 0; CAST.slice(0, touch ? 3 : CAST.length).forEach((c, i) => koi.push(new Koi({ ...c, dye: c.dye || 'ink', seed: i * 3.7, x: W * rnd(.2, .8), y: H * rnd(.3, .8), a: i * 2.1, want: 0, show: 0, form: 0, crossing: 0 }))); }
  const run = () => { running = true; requestAnimationFrame(t => { last = t; frame(t); }); let timer; const again = () => { clearTimeout(timer); timer = setTimeout(() => { measure(); if (running) tick(.001, performance.now() / 1000); }, 180); };
    addEventListener('resize', () => { if (root.clientWidth !== lastW || !touch) again(); }); let ph = document.body.scrollHeight; new ResizeObserver(() => { const h = document.body.scrollHeight; if (Math.abs(h - ph) > 2) { ph = h; again(); } }).observe($('#page')); };

  /* The first time a browser draws a picture, or paper soaking, it stops to work out how (over a tenth of a second). Have it do that while the ink drop is still loading, too faint to see */
  function rehearse() {
    const s = sheets.find(s => !s.live), box = el('div', { className: 'rehearsal in near' }); box.setAttribute('aria-hidden', 'true'); const a = el('i', { className: 'veil a' }), b = el('i', { className: 'veil b' }), pic = el('img', { alt: '', src: s.img.src }); box.append(pic, a, b);
    return pic.decode().catch(() => {}).then(() => { document.body.append(box); setTimeout(() => box.classList.add('lean'), 120); return new Promise(r => setTimeout(() => { box.remove(); r(); }, 420)); });
  }

  async function water() {
    pond = window.Pond(canvas); if (!pond) throw new Error('no WebGL2'); S = pond.S; const dbg = pond.gl.getExtension('WEBGL_debug_renderer_info'), gpu = pond.gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : pond.gl.RENDERER);
    if (/swiftshader|llvmpipe|software|basic render/i.test(gpu) && !window.__hold) throw new Error('no graphics acceleration (' + gpu + ')');
    const warm = rehearse(), B = window.BRUSH; let done = 0; const step = v => { $('#drop').style.setProperty('--p', .25 + .75 * ++done / 8); return v; }, tex = async (n, o) => step(pond.texture(await picture(B[n]), o));
    const patience = new Promise(r => setTimeout(r, 2500)), fonts = Promise.race([Promise.all([document.fonts.load('400 80px Gloock'), document.fonts.load('400 18px "Hanken Grotesk"')]).catch(() => {}), patience]);
    [T.fins, T.signature, T.leaf, T.coats] = await Promise.all([tex('fins', { one: true }), tex('signature'), tex('leaf', { one: true }), Promise.all(B.coats.map(async c => step(pond.texture(await picture(c))))), fonts]);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fallBack(new Error('the graphics card was reset')); });
    await Promise.race([warm, new Promise(r => setTimeout(r, 1500))]);
    W = root.clientWidth; H = innerHeight; hatch(); fishMesh = pond.mesh(verts = new Float32Array(koi.length * Koi.verts * Koi.stride), new Uint16Array(koi.flatMap((_, i) => Koi.index.map(v => v + i * Koi.verts))), true, Koi.stride);
    root.classList.remove('still', 'sketch'); root.classList.add('wet'); build(); measure(); cam.y = sy = S.sy = Math.max(0, scrollY); env.pond = pond; layers.forEach(l => { if (l.kind === 'brush' && l.rect && l.rect[1] < H) l.wait = true; });
    koi[0].place(W * .5, H * .47, 0); koi[0].script = spiral; if (sy > H * .4) { intro.on = false; koi.forEach(k => { k.script = null; }); } S.tint.splice(0, 3, ...rects.tints[0].c); status('Water running on ' + gpu); if (!location.hash.slice(1) || !byId[location.hash.slice(1)]) await viewer.rehearse().catch(() => {}); run();
    for (const n of ['leaves', 'reeds', 'camellia', 'willow', 'peony', 'wisteria', 'map', 'name']) await tex(n, { one: true }).then(t => { T[n] = t; }, () => {});
    /* the paint-along is fetched last, in its own file */
    await new Promise(done => { const s = el('script', { src: 'js/breakfast.js' }); s.onload = s.onerror = done; document.body.append(s); }); const F = window.BREAKFAST;
    try { const made = {}; for (const n of ['paper', 'wash', 'times', 'colour']) { const im = await picture(F[n]); await new Promise(requestAnimationFrame); made[n] = pond.texture(im); } making.look = F.look; making.tex = made; } catch (e) { making.lost = true; measure(); }
  }
  /* the water can't run here: ordinary ink words, and lighter koi drawn over them */
  function fallBack(e) {
    if (sketch) return; running = false; pond = null; env.pond = null; status('Simple koi: ' + (e?.message || e)); root.classList.remove('wet', 'paints'); root.classList.add('still', 'ready', 'open');
    try { const c = el('canvas', { id: 'water' }); canvas.replaceWith(c); canvas = c; sketch = window.Sketch(c, window.BRUSH); root.classList.add('sketch'); if (!layers.length) build(); W = root.clientWidth; H = innerHeight; if (!koi.length) hatch(); koi.forEach(k => { k.script = null; }); sketch.plants($$('.decor')); intro.on = false; intro.done = true; measure(); setTimeout(run, 60); } catch (x) { console.error(x); root.classList.remove('sketch'); $('#stage').hidden = true; status('No koi: ' + x.message); }
  }
  if (location.hash.length > 1) setTimeout(fromAddress, 400);
  const begin = () => water().catch(e => { console.warn(e); fallBack(e); });
  if (calmMotion) { root.classList.add('still', 'ready', 'open'); status('Still: this device asks for less motion'); const w = $('.wake'); w.hidden = false; $('button', w).onclick = () => { w.hidden = true; glide.off = false; scrollTo(0, 0); begin(); }; } else begin();
  window.__site = { tick, koi, layers, intro, award, env, glide, gallery, making, cam, sheets, rings, viewer, get pond() { return pond; }, get river() { return river; }, get why() { return why; }, fallBack };
})();
