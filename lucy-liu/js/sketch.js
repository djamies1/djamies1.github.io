/* Lighter koi, for devices that can't run the water in pond.js (no graphics acceleration, or it failed).
   Same fish, same swimming, same brushwork, drawn with an ordinary 2D canvas over ordinary text. */
window.Sketch = function (canvas, brush) {
  const g = canvas.getContext('2d'); if (!g) throw new Error('no canvas'); let W = 1, H = 1, d = 1, coats = [], fins = null; const puffs = [];
  const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  /* turn an ink map into something that can be drawn: each pixel becomes a colour with transparency */
  const paint = (img, f) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); const D = x.getImageData(0, 0, c.width, c.height), p = D.data; for (let i = 0; i < p.length; i += 4) f(p, i); x.putImageData(D, 0, 0); return c; };
  const ink = (p, i) => { const k = p[i] / 255; p[i] = 20; p[i + 1] = 21; p[i + 2] = 26; p[i + 3] = 255 * Math.min(1, k * 1.15); };
  Promise.all([picture(brush.fins), ...brush.coats.map(picture)]).then(([f, ...c]) => { fins = paint(f, ink);
    coats = c.map(i => paint(i, (p, o) => { const K = p[o] / 255 * 2.7, R = p[o + 1] / 255 * 1.5; p[o] = 246 * Math.exp(-(K + R * .16)); p[o + 1] = 246 * Math.exp(-(K + R * 1.36)); p[o + 2] = 241 * Math.exp(-(K * .95 + R * 1.42)); p[o + 3] = 255; })); });
  const blob = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(20,21,26,.5)'); r.addColorStop(.5, 'rgba(20,21,26,.16)'); r.addColorStop(1, 'rgba(20,21,26,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); return c; })();
  /* lay a slice of a picture over the four-sided patch a, b (near edge) and c, e (far edge) */
  const slice = (img, sx, sy, sw, sh, a, b, c, e) => { const mx = (c[0] + e[0] - a[0] - b[0]) / 2, my = (c[1] + e[1] - a[1] - b[1]) / 2, nx = (b[0] + e[0] - a[0] - c[0]) / 2, ny = (b[1] + e[1] - a[1] - c[1]) / 2, ox = (a[0] + b[0] + c[0] + e[0]) / 4 - mx / 2 - nx / 2, oy = (a[1] + b[1] + c[1] + e[1]) / 4 - my / 2 - ny / 2;
    g.setTransform(d * mx / sw, d * my / sw, d * nx / sh, d * ny / sh, d * ox, d * oy); const over = 1.1 * sw / Math.max(1, Math.hypot(mx, my)); g.drawImage(img, sx, sy, sw, sh, -over * .5, 0, sw + over, sh); };
  function fish(k) {
    const cw = fins.width, ch = fins.height / 8;
    const fan = n => { const J = n.f.joints, R = n.f.rays - 1, near = n.side < 0 ? 0 : 0; g.globalAlpha = k.show * n.f.ink; for (let i = 0; i < J - 1; i++) { const p = (r, j) => [n.x[r * J + j], n.y[r * J + j]]; slice(fins, cw * i / (J - 1), n.f.art * ch + near, cw / (J - 1), ch, p(0, i), p(R, i), p(0, i + 1), p(R, i + 1)); } };
    for (const n of k.fins) if (n.f.under) fan(n);
    g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = k.show; const M = 26, path = new Path2D(); for (let i = 0; i <= M; i++) { const s = i / M, p = k.at(s, -(s < .06 ? Math.sqrt(1 - ((.06 - s) / .06) ** 2) : 1)); i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1]); } for (let i = M; i >= 0; i--) { const s = i / M, p = k.at(s, s < .06 ? Math.sqrt(1 - ((.06 - s) / .06) ** 2) : 1); path.lineTo(p[0], p[1]); } path.closePath();
    g.save(); g.shadowColor = 'rgba(30,34,38,.42)'; g.shadowBlur = k.len * .12 * d; g.shadowOffsetX = k.len * .06 * d; g.shadowOffsetY = k.len * .13 * d; g.fillStyle = '#f6f6f1'; g.fill(path); g.restore();
    g.save(); g.clip(path); const c = coats[k.coat]; for (let i = 0; i < M; i++) { const a = k.at(i / M, -1.1), b = k.at(i / M, 1.1), e = k.at((i + 1) / M, -1.1), f = k.at((i + 1) / M, 1.1); slice(c, c.width * i / M, 0, c.width / M, c.height, a, b, e, f); } g.restore();
    g.setTransform(d, 0, 0, d, 0, 0); g.strokeStyle = 'rgba(20,21,26,.55)'; g.lineWidth = Math.max(1, k.len * .006); g.stroke(path);
    for (const n of k.fins) if (!n.f.under) fan(n);
    if (Math.random() < .5) for (const n of k.fins) if (n.f.tail && Math.random() < .3) { const i = Math.floor(Math.random() * n.f.rays) * n.f.joints + n.f.joints - 1; puffs.push({ x: n.x[i], y: n.y[i], r: k.len * .09, a: .3 }); }
  }
  return {
    size(w, h) { W = w; H = h; d = Math.min(devicePixelRatio || 1, 1.5); canvas.width = W * d; canvas.height = H * d; },
    draw(list, dt, dx, dy) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.setTransform(d, 0, 0, d, 0, 0);
      for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.x -= dx; p.y -= dy; p.r += dt * 22; p.a -= dt * .12; if (p.a <= 0 || puffs.length > 90) { puffs.splice(i, 1); continue; } g.globalAlpha = p.a; g.drawImage(blob, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }
      if (fins) for (const k of list) fish(k); g.globalAlpha = 1;
    },
    plants(els) { for (const e of els) { const n = e.dataset.tex; if (brush[n] && !e.firstChild) picture(brush[n]).then(i => { const c = paint(i, ink); c.style.cssText = 'width:100%;display:block;opacity:.92' + ('flip' in e.dataset ? ';transform:scaleX(-1)' : ''); e.append(c); }, () => {}); } }
  };
};
