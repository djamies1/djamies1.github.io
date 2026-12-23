/* Looking closely at one painting, without leaving the page.

   The painting rises off the water, everything written around it fades, and the pond carries on underneath with the koi in it.
   There is one moving picture (`lift`) and one rule: it always travels from where it is now to a place that is worked out afresh
   every frame. So it can be sent back to a sheet that is still bobbing on the water and land on it exactly.

   Click or double tap to go closer, wheel or pinch to zoom, drag to move. Drag sideways, or use the arrows, for the next painting.
   Each painting has its own address (#early-spring), so a link can open straight to it. */
window.Viewer = function (site) {
  const { $, works, sizes, calm, touch, clamp, lerp, el } = site, html = document.documentElement;
  const dlg = $('#viewer'), label = $('.label', dlg), stage = $('.lifts', dlg);
  let lift = null, at = 0, backTo = null, byKey = false, open = false, ticking = false;
  const goal = { z: 1, x: 0, y: 0 }, now = { z: 1, x: 0, y: 0 };                               // zoom and position, where we want them and where they are
  const narrow = () => innerWidth < 821 && innerHeight > 520, wide = () => html.clientWidth;

  /* ---------- where things go. A pose is a centre, a size, a turn in degrees, and how solid it is ---------- */
  const room = () => narrow() ? { x: 16, y: 74, w: wide() - 32, h: innerHeight * .54 - 74 } : { x: wide() * .05, y: innerHeight * .075, w: wide() * .60, h: innerHeight * .85 };
  const fitted = id => { const [w, h] = sizes[id], r = room(), k = Math.min(r.w / w, r.h / h); return { x: r.x + r.w / 2, y: r.y + r.h / 2, w: w * k, h: h * k, turn: 0, show: 1 }; };
  const held = l => () => { const f = fitted(l.id), t = site.time(); return { ...f, x: f.x + now.x, y: f.y + now.y + (calm ? 0 : Math.sin(t * .8) * 3 / now.z), w: f.w * now.z, h: f.h * now.z, turn: calm ? 0 : Math.sin(t * .55) * .16 / now.z }; };
  const under = l => { const f = fitted(l.id); return () => ({ ...f, y: f.y + 46, w: f.w * .93, h: f.h * .93, show: 0 }); };                             // not on the page: up from the water, and back into it
  const beside = (l, d) => { const f = fitted(l.id); return () => ({ ...f, x: f.x + d * wide() * .42, y: f.y + 26, w: f.w * .94, h: f.h * .94, turn: d * 3.4, show: 0 }); };
  const lying = id => { const s = site.sheet(id); return s && (() => ({ show: 1, ...(site.lie(s) || { x: wide() / 2, y: innerHeight / 2, w: 200, h: 200, turn: 0, show: 0 }) })); };
  const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: a.w * Math.pow(b.w / a.w, t), h: a.h * Math.pow(b.h / a.h, t), turn: lerp(a.turn, b.turn, t), show: lerp(a.show, b.show, clamp(t * 1.15)), up: lerp(a.up ?? 0, b.up ?? 1, t) });

  /* the next painting: the state's thirteen follow one another, and so do the ones that stayed home */
  const beyond = d => { const n = works.length; let i = at; do i = (i + d + n) % n; while (!works[i].home !== !works[at].home); return i; };

  /* ---------- the picture in the air ---------- */
  const lifts = [];
  function make(id, from) {
    const w = works[site.index(id)], box = el('div', { className: 'lift' }), soft = el('img', { alt: w.alt, src: `img/${id}-md.webp`, draggable: false });
    box.append(soft); stage.append(box); const l = { id, box, from, to: null, t: 0, v: 0, brisk: 1, base: 1, done: null, sheet: null };
    lifts.push(l); return l;
  }
  /* The large copy, for going close. It is unpacked away from the page and handed over whole, because letting the browser do it in place stops everything for a moment */
  async function sharpen(l) {
    if (l.fine) return; const img = l.fine = new Image(), id = l.id; img.src = `img/${id}-full.webp`;
    try {
      await img.decode(); if (!lifts.includes(l)) return; let face = img;
      if (window.createImageBitmap) { const c = el('canvas', {}), b = await createImageBitmap(img), g = c.getContext('bitmaprenderer'); if (g) { c.width = b.width; c.height = b.height; g.transferFromImageBitmap(b); face = c; } }
      face.className = 'fine'; l.box.append(face); requestAnimationFrame(() => requestAnimationFrame(() => face.classList.add('in')));
    } catch (e) { l.fine = null; }
  }
  const coarse = l => fitted(l.id).w * devicePixelRatio > sizes[l.id][0] * 1.15;                // a very large screen shows the difference even without going close
  const pose = l => mix(l.from(), l.to(), l.t);
  const send = (l, to, done, brisk = 1) => { const p = l.to ? pose(l) : null; if (p) l.from = () => p; l.to = to; l.t = calm ? 1 : 0; l.v = 0; l.brisk = brisk; l.done = done || null; };
  /* the picture is laid out at the size it will be seen at, so it is sharp when it arrives */
  const draw = l => {
    const p = pose(l), f = fitted(l.id), W = f.w * l.base, H = f.h * l.base; if (l.W !== W) { l.W = W; l.box.style.width = W + 'px'; l.box.style.height = H + 'px'; }
    l.box.style.transform = `translate3d(${(p.x - W / 2).toFixed(2)}px,${(p.y - H / 2).toFixed(2)}px,0) rotate(${p.turn.toFixed(3)}deg) scale(${(p.w / W).toFixed(5)})`;
    l.box.style.opacity = p.show.toFixed(3); l.box.style.setProperty('--up', p.up.toFixed(3));
  };
  function step(dt) {
    if (!open && !lifts.length) return; const k = 1 - Math.exp(-dt * (calm ? 60 : 11));
    now.z += (goal.z - now.z) * k; now.x += (goal.x - now.x) * k; now.y += (goal.y - now.y) * k;
    if (lift && lift.base > 1 && goal.z === 1 && now.z < 1.004) lift.base = 1;                 // back to its ordinary size, so back to an ordinary amount of memory
    for (let i = lifts.length - 1; i >= 0; i--) {
      const l = lifts[i]; if (l.t < 1) { const K = 62 * l.brisk, n = Math.ceil(dt / .012), h = dt / n; for (let j = 0; j < n; j++) { l.v += ((1 - l.t) * K - l.v * 2 * Math.sqrt(K) * .96) * h; l.t += l.v * h; } if (l.t > .9992 && Math.abs(l.v) < .02) l.t = 1; }
      draw(l); if (l.t >= 1 && l.done) { const d = l.done; l.done = null; d(); } if (l === lift && l.t > .97 && !l.fine && coarse(l)) sharpen(l);
    }
  }
  /* the pond's own clock drives this. If the pond isn't running (less motion asked for), keep time here */
  function tick() { if (ticking) return; ticking = true; let last = performance.now(); const f = t => { if (!site.running()) step(Math.min(.12, (t - last) / 1000)); last = t; if (open || lifts.length) requestAnimationFrame(f); else ticking = false; }; requestAnimationFrame(f); }

  /* ---------- the words beside it ---------- */
  function write(w, quick) {
    label.classList.remove('in'); const put = () => { if (!open) return; site.caption(w, label); label.scrollTop = 0; requestAnimationFrame(() => requestAnimationFrame(() => label.classList.add('in'))); }; quick ? put() : setTimeout(put, calm ? 0 : 230);
  }
  const address = id => { try { history.replaceState(history.state, '', id ? '#' + id : location.pathname + location.search); } catch (e) { /* not allowed in some frames; the viewer works without it */ } };
  const settle = () => { goal.z = now.z = 1; goal.x = goal.y = now.x = now.y = 0; dlg.classList.remove('close-up'); };

  /* ---------- open, turn, close ---------- */
  function show(id, from, where) {
    if (open) return; open = true; backTo = from || null; byKey = !!from?.matches(':focus-visible'); at = site.index(id); settle(); site.hush(true, where);
    if (!dlg.open) dlg.showModal(); dlg.focus({ preventScroll: true }); html.classList.add('viewing'); address(id);
    const l = make(id, null), home = lying(id); l.from = home || under(l); if (home) { l.sheet = site.sheet(id); site.take(l.sheet, true); } else { const u = l.from; l.from = () => ({ ...u(), up: 1 }); }
    lift = l; l.to = () => ({ ...held(l)(), up: 1 }); if (home) { const h = l.from; l.from = () => ({ ...h(), up: 0 }); } if (calm) l.t = 1; draw(l); site.stir(pose(l), 1); write(works[at], false); tick(); near();
  }
  const near = () => { for (const d of [1, -1]) { const i = new Image(); i.src = `img/${works[beyond(d)].id}-md.webp`; i.decode().catch(() => {}); } };
  function turn(d, by = 0) {
    if (!open || !lift) return; const old = lift; if (old.sheet) { site.take(old.sheet, false); old.sheet = null; }
    const p = pose(old); settle(); old.from = () => p; const off = beside(old, -d); send(old, () => ({ ...off(), up: 1 }), () => drop(old), 1.5);
    at = beyond(d); const id = works[at].id; site.goHome(id); address(id);
    const l = make(id, null), on = beside(l, d); l.from = () => ({ ...on(), up: 1 }); l.to = () => ({ ...held(l)(), up: 1 }); if (calm) l.t = 1; lift = l; const s = site.sheet(id); if (s) { l.sheet = s; site.take(s, true); } draw(l); write(works[at], false); near();
  }
  const drop = l => { l.box.remove(); const i = lifts.indexOf(l); if (i >= 0) lifts.splice(i, 1); };
  function close() {
    if (!open) return; open = false; label.classList.remove('in'); dlg.classList.remove('close-up'); dlg.classList.add('leaving'); html.classList.remove('viewing'); site.hush(false); address('');
    const l = lift, home = l.sheet && site.lie(l.sheet) ? lying(l.id) : null; lift = null;
    const landed = () => { if (l.sheet) site.take(l.sheet, false); if (home) site.stir(home(), .6); drop(l); dlg.classList.remove('leaving'); if (!open) { if (dlg.open) dlg.close(); if (byKey) backTo.focus({ preventScroll: true }); else document.activeElement?.blur(); } };
    if (home) send(l, () => ({ ...home(), up: 0 }), landed, .92); else { const u = under(l); send(l, () => ({ ...u(), up: 1 }), landed, 1.4); if (l.sheet) { site.take(l.sheet, false); l.sheet = null; } }
    tick();
  }

  /* ---------- going closer ---------- */
  const limit = () => { const f = fitted(lift.id), W = wide(), H = innerHeight, w = f.w * goal.z, h = f.h * goal.z, m = 24, c = (room0, size, view) => { const lo = view - m - size / 2 - room0, hi = m + size / 2 - room0; return size + 2 * m <= view ? [view / 2 - room0, view / 2 - room0] : [Math.min(lo, hi), Math.max(lo, hi)]; };
    const [x0, x1] = c(f.x, w, W), [y0, y1] = c(f.y, h, H); goal.x = goal.z <= 1.001 ? 0 : clamp(goal.x, x0, x1); goal.y = goal.z <= 1.001 ? 0 : clamp(goal.y, y0, y1); };
  function zoom(z, px = null, py = null) {
    if (!lift) return; const f = fitted(lift.id), most = Math.max(2.2, sizes[lift.id][0] * 2.3 / f.w), to = clamp(z, 1, most), k = to / goal.z; px ??= f.x + goal.x; py ??= f.y + goal.y;
    goal.x = px - f.x - (px - f.x - goal.x) * k; goal.y = py - f.y - (py - f.y - goal.y) * k; goal.z = to; limit(); if (to > 1.02) sharpen(lift); if (to > lift.base) lift.base = Math.min(most, Math.max(to, 2)); dlg.classList.toggle('close-up', to > 1.02);
  }
  { const fingers = new Map(); let start = null, span = 0, went = 0, trail = [], tapped = null;
    const mid = () => { const p = [...fingers.values()], a = p[0], b = p[p.length - 1]; return [(a.x + b.x) / 2, (a.y + b.y) / 2, Math.hypot(a.x - b.x, a.y - b.y)]; };
    dlg.addEventListener('pointerdown', e => { if (!lift || e.button || e.target.closest('.label.in,button,a')) return; dlg.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); span = mid()[2]; if (fingers.size === 1) { start = { x: e.clientX, y: e.clientY, on: !!e.target.closest('.lift') }; went = 0; trail = [[e.timeStamp, e.clientX, e.clientY]]; dlg.classList.add('held'); } });
    dlg.addEventListener('pointermove', e => {
      if (!fingers.has(e.pointerId) || !lift) return; const a = mid(); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); const b = mid(), dx = b[0] - a[0], dy = b[1] - a[1]; went += Math.hypot(dx, dy); trail.push([e.timeStamp, b[0], b[1]]); if (trail.length > 5) trail.shift();
      if (fingers.size > 1 && span) { zoom(goal.z * b[2] / span, b[0], b[1]); span = b[2]; } goal.x += dx; goal.y += goal.z > 1.02 ? dy : (touch ? dy * .8 : 0); now.x += dx; now.y += goal.z > 1.02 ? dy : (touch ? dy * .8 : 0); if (goal.z > 1.02) limit();
    });
    const up = e => {
      if (!fingers.delete(e.pointerId)) return; span = fingers.size > 1 ? mid()[2] : 0; if (fingers.size || !lift) return; dlg.classList.remove('held'); const x = e.clientX, y = e.clientY;
      if (went > 8) {
        if (goal.z > 1.02) { const [t0, x0, y0] = trail[0], T = Math.max(8, e.timeStamp - t0); goal.x += (x - x0) / T * 190; goal.y += (y - y0) / T * 190; limit(); return; }                     // let go while moving and it drifts on
        const gx = goal.x, gy = goal.y; goal.x = goal.y = 0; if (Math.abs(gx) > 70 && Math.abs(gx) > Math.abs(gy)) turn(gx < 0 ? 1 : -1); else if (touch && gy > 90) close(); return;
      }
      if (e.type !== 'pointerup') return; if (!start.on) { if (goal.z > 1.02) zoom(1); else close(); return; }                                                                                   // on the water beside the painting: done looking
      if (touch) { if (tapped && e.timeStamp - tapped.t < 340 && Math.hypot(x - tapped.x, y - tapped.y) < 34) { tapped = null; zoom(goal.z > 1.02 ? 1 : 2.8, x, y); } else tapped = { t: e.timeStamp, x, y }; } else zoom(goal.z > 1.02 ? 1 : 2.4, x, y);
    };
    dlg.addEventListener('pointerup', up); dlg.addEventListener('pointercancel', up); }
  dlg.addEventListener('wheel', e => { if (e.target.closest('.label') && label.scrollHeight > label.clientHeight + 2) return; e.preventDefault(); if (open) zoom(goal.z * Math.exp(-clamp(e.deltaY, -160, 160) * .0026), e.clientX, e.clientY); }, { passive: false });
  dlg.addEventListener('touchmove', e => { if (!e.target.closest('.label')) e.preventDefault(); }, { passive: false });
  dlg.addEventListener('cancel', e => { e.preventDefault(); if (goal.z > 1.02) zoom(1); else close(); });
  dlg.addEventListener('keydown', e => { const k = { ArrowLeft: () => turn(-1), ArrowRight: () => turn(1), '+': () => zoom(goal.z * 1.6), '=': () => zoom(goal.z * 1.6), '-': () => zoom(goal.z / 1.6) }[e.key]; if (k) { e.preventDefault(); k(); } else if ([' ', 'PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp'].includes(e.key) && !e.target.closest('button,a')) e.preventDefault(); });                    // the page behind stays put
  $('.v-close').onclick = close; $('.v-prev').onclick = () => turn(-1); $('.v-next').onclick = () => turn(1);
  addEventListener('resize', () => { if (open) { settle(); for (const l of lifts) l.W = 0; } });

  /* The first time a browser draws something new it stops for a moment to prepare. Do that unseen, while the page is still loading. */
  async function rehearse() {
    if (calm || open) return; const id = works[0].id, l = make(id, null), f = fitted(id); l.from = () => ({ ...f, up: 0 }); l.to = () => ({ ...f, turn: 1, w: f.w * 1.01, h: f.h * 1.01, up: 1 }); l.t = .5;
    dlg.setAttribute('aria-hidden', 'true'); dlg.inert = true; dlg.classList.add('rehearsal'); html.classList.add('rehearsing'); dlg.show(); site.caption(works[0], label); draw(l); label.classList.add('in'); const frame = () => new Promise(r => requestAnimationFrame(r));
    await Promise.race([$('img', l.box).decode().catch(() => {}), new Promise(r => setTimeout(r, 900))]); for (let i = 0, t = performance.now(); i < 14 && performance.now() - t < 420; i++) { l.t = .5 + i * .02; draw(l); await frame(); }
    label.classList.remove('in'); drop(l); dlg.close(); dlg.classList.remove('rehearsal'); html.classList.remove('rehearsing'); dlg.inert = false; dlg.removeAttribute('aria-hidden'); site.hinted?.(); document.activeElement?.blur();
  }

  return { show, close, step, rehearse, get open() { return open; }, get busy() { return lifts.length > 0; }, get id() { return works[at].id; },
    /* the painting's place on screen, so the koi and the water know it is there */
    get box() { if (!lift) return null; const p = pose(lift); return [p.x - p.w / 2, p.y - p.h / 2, p.w, p.h]; }, label };
};
