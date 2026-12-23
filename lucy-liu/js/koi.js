/* The koi: how they move. (How they are painted is in pond.js.)

   Each fish is a spine that follows its head, with a swimming wave running down it, and a set of soft fins.
   A fin is a fan of threads. Every thread stays where the water left it until the fish pulls it along,
   which is what makes the long tails trail and fold like silk. Positions are CSS pixels on screen, y down. */
(() => {
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
  const wrap = a => a - TAU * Math.round(a / TAU);
  const N = 24;                                                    // joints in the spine
  /* half width of the body, nose to tail root, as a share of its length */
  const SHAPE = [[0, .054], [.03, .064], [.07, .080], [.13, .099], [.20, .113], [.30, .126], [.40, .128], [.52, .116], [.64, .093], [.76, .066], [.87, .043], [1, .031]];
  const width = s => { let i = 1; while (i < SHAPE.length - 1 && SHAPE[i][0] < s) i++; const [a, u] = SHAPE[i - 1], [b, v] = SHAPE[i], t = clamp((s - a) / (b - a), 0, 1); return lerp(u, v, t * t * (3 - 2 * t)); };

  /* The fins. art = which of her brushed veils it wears (a row in the fin sheet). s0..s1 = where it is rooted along
     the body, t = how far out from the back. a0..a1 = the angle of its first and last thread away from straight back.
     len = [first thread, last thread] as a share of body length. soft = how loosely it follows. */
  const FINS = [
    { art: 6, s0: .50, s1: .57, t: .72, a0: .85, a1: .20, len: [.22, .26], rays: 3, joints: 5, soft: .7, ink: .55, under: 1, pair: 1 },                       // pelvic
    { art: 7, s0: .225, s1: .315, t: .78, a0: 1.28, a1: .30, len: [.42, .40], rays: 5, joints: 7, soft: .8, ink: .62, under: 1, pair: 1, oar: 1 },            // pectoral
    { art: 1, s0: .95, s1: .99, t: .5, a0: .92, a1: .10, len: [.74, .62], rays: 5, joints: 9, soft: 1.0, ink: .40, under: 1, pair: 1, tail: 1 },              // tail, back veil
    { art: 0, s0: .955, s1: 1, t: .7, a0: .70, a1: -.10, len: [1.0, .62], rays: 6, joints: 10, soft: .85, ink: .56, under: 1, pair: 1, tail: 1 },             // tail, front veil
    { art: 4, s0: .36, s1: .66, t: 0, a0: .30, a1: .10, len: [.10, .17], rays: 5, joints: 4, soft: .9, ink: .95, under: 0, back: 1 },                         // dorsal
  ];
  const ACROSS = 3, ALONG = 3;                                     // how finely each fin is smoothed for drawing
  const BODY_U = 34, BODY_V = 9;

  class Koi {
    constructor(o) {
      Object.assign(this, { coat: 0, len: 280, pace: 1, red: 0, show: 0, want: 0, form: 0, turn: 0, speed: 0, phase: Math.random() * 6, bank: 0, beat: 1, burst: 0, rest: 1, path: [], ttl: 0, script: null, depth: Math.random() * TAU, ink: 1 }, o);
      this.X = new Float32Array(N); this.Y = new Float32Array(N); this.A = new Float32Array(N);                                                  // spine and its direction
      this.RX = new Float32Array(N); this.RY = new Float32Array(N); this.OX = new Float32Array(N); this.OY = new Float32Array(N);                // the same with the swimming wave on it, now and last frame
      this.fins = [];
      for (const f of FINS) for (const side of f.pair ? [-1, 1] : [1]) this.fins.push({ f, side, x: new Float32Array(f.rays * f.joints), y: new Float32Array(f.rays * f.joints), wob: Math.random() * TAU });
      this.v = new Float32Array(Koi.verts * Koi.stride); this.place(o.x || 0, o.y || 0, o.a || 0);
    }

    /* ---------- where it is ---------- */
    place(x, y, a) {
      this.a = a; this.x = this.tx = x; this.y = this.ty = y; const d = this.len / (N - 1);
      for (let i = 0; i < N; i++) { this.X[i] = this.RX[i] = this.OX[i] = x - Math.cos(a) * d * i; this.Y[i] = this.RY[i] = this.OY[i] = y - Math.sin(a) * d * i; this.A[i] = a + Math.PI; }
      for (const n of this.fins) { const { f } = n; for (let r = 0; r < f.rays; r++) for (let k = 0; k < f.joints; k++) { const i = r * f.joints + k; n.x[i] = this.X[N - 1] - Math.cos(a) * k * 8; n.y[i] = this.Y[N - 1] - Math.sin(a) * k * 8 + r; } }
      for (let i = 0; i < 30; i++) this.follow(1 / 30, true);
    }
    /* the view moved by (px, py) and carried the fish back by (dx, dy) of it. The water went the whole way, so the fish has swum the difference. */
    shift(dx, dy, px = dx, py = dy) {
      this.x -= dx; this.tx -= dx; this.y -= dy; this.ty -= dy; for (const p of this.path) { p.x -= dx; p.y -= dy; }
      for (let i = 0; i < N; i++) { this.X[i] -= dx; this.RX[i] -= dx; this.Y[i] -= dy; this.RY[i] -= dy; }
      this.swumX = px - dx; this.swumY = py - dy;
      for (const n of this.fins) for (let i = 0; i < n.y.length; i++) { const slack = .22 * (i % n.f.joints) / n.f.joints; n.x[i] -= dx + this.swumX * slack; n.y[i] -= dy + this.swumY * slack; }
    }

    /* ---------- where it is going ---------- */
    go(points, ttl = 9) { this.path = points.slice(1); this.tx = points[0].x; this.ty = points[0].y; this.ttl = ttl; }
    step(dt, env) {
      const L = this.len; this.show += ((this.want ? 1 : 0) - this.show) * Math.min(1, dt * 2.2); this.form += ((this.want ? 1 : 0) - this.form) * Math.min(1, dt * 1.1);
      if (!(this.script && this.script(this, dt))) {
        this.ttl -= dt; const dx = this.tx - this.x, dy = this.ty - this.y, d = Math.hypot(dx, dy);
        if (d < L * .42 && this.path.length) { const p = this.path.shift(); this.tx = p.x; this.ty = p.y; }
        else if (d < L * .5 || this.ttl < 0) env.decide(this);
        const off = Math.max(0, -this.y, this.y - env.H, -this.x, this.x - env.W), want = clamp(wrap(Math.atan2(dy, dx) - this.a) * 1.7, -1.55, 1.55);
        this.turn += (want - this.turn) * Math.min(1, dt * 2.6);
        /* koi swim in bursts: a few strong beats, then a glide */
        this.rest -= dt; if (this.rest < 0) { this.burst = 1; this.rest = 1.6 + Math.random() * 2.6; } this.burst = Math.max(0, this.burst - dt * .85);
        const hurry = 1 + Math.min(2.4, off / L * 1.3) + env.startle, s = (this.travel || 0) + L * (.52 + .62 * this.burst + .16 * Math.abs(this.turn)) * this.pace * hurry;
        this.speed += (s - this.speed) * Math.min(1, dt * (s > this.speed ? 2.4 : .9));
        this.a += this.turn * dt * clamp(this.speed / (L * .6), .55, 1.7) * (this.travel ? 1.35 : 1);
        this.x += Math.cos(this.a) * this.speed * dt; this.y += Math.sin(this.a) * this.speed * dt;
      }
      this.beat += ((.45 + .85 * this.burst + .35 * Math.abs(this.turn)) - this.beat) * Math.min(1, dt * 3);
      this.bank += (clamp(this.turn * .55, -.8, .8) - this.bank) * Math.min(1, dt * 2.2); this.depth += dt * .31;
      this.follow(dt); this.wake(dt, env.pond); this.swumX = this.swumY = 0;
    }

    /* the body follows the head; the fins follow the body */
    follow(dt, settling) {
      const L = this.len, seg = L / (N - 1), { X, Y, A, RX, RY, OX, OY } = this; X[0] = this.x; Y[0] = this.y; let pa = this.a + Math.PI; A[0] = pa;
      for (let i = 1; i < N; i++) {
        let a = Math.atan2(Y[i] - Y[i - 1], X[i] - X[i - 1]); const m = i < 5 ? .045 : .135; a = pa + clamp(wrap(a - pa), -m, m); a = pa + wrap(a - pa) * (1 - Math.min(.5, dt * .8));
        X[i] = X[i - 1] + Math.cos(a) * seg; Y[i] = Y[i - 1] + Math.sin(a) * seg; A[i] = pa = a;
      }
      this.phase += dt * TAU * (.34 + 1.02 * Math.min(1.9, this.speed / L));
      for (let i = 0; i < N; i++) {
        OX[i] = RX[i]; OY[i] = RY[i]; const u = i / (N - 1), a = A[i], w = L * (.010 + .092 * Math.pow(u, 1.8)) * this.beat * Math.sin(this.phase - u * 4.9);
        RX[i] = X[i] - Math.sin(a) * w; RY[i] = Y[i] + Math.cos(a) * w;
      }
      for (const n of this.fins) this.trail(n, dt, settling);
    }
    /* a point on the back: s along the body, t out to the side (+1 = the edge). returns [x, y, direction the tail points] */
    at(s, t) {
      const q = clamp(s, 0, 1) * (N - 1), k = Math.min(N - 2, Math.floor(q)), f = q - k, { RX, RY } = this, x = lerp(RX[k], RX[k + 1], f), y = lerp(RY[k], RY[k + 1], f);
      const p = Math.max(0, k - 1), e = Math.min(N - 1, k + 2), a = Math.atan2(RY[e] - RY[p], RX[e] - RX[p]), w = t * width(s) * this.len; return [x - Math.sin(a) * w, y + Math.cos(a) * w, a];
    }
    trail(n, dt, settling) {
      const { f, side } = n, L = this.len, J = f.joints, tt = this.phase * .5 + n.wob, brake = clamp(-(this.speed / L - .8), 0, .5);
      const oar = f.oar ? .20 * Math.sin(this.phase * .55 + side * .7) + .32 * brake + side * this.turn * .16 : 0, sway = f.tail ? .05 * Math.sin(tt) : 0;
      for (let r = 0; r < f.rays; r++) {
        const q = f.rays > 1 ? r / (f.rays - 1) : 0, root = this.at(lerp(f.s0, f.s1, q), f.t * side), i0 = r * J, seg = lerp(f.len[0], f.len[1], q) * L / (J - 1);
        /* + side leans out from the body on that side; the dorsal leans whichever way the fish isn't turning */
        const lean = f.back ? clamp(-this.bank * .9 + .18 * Math.sin(this.phase - 2.4), -.9, .9) : side * (lerp(f.a0, f.a1, q) + oar) + sway; let pa = root[2] + lean;
        n.x[i0] = root[0]; n.y[i0] = root[1];
        for (let k = 1; k < J; k++) {
          const i = i0 + k, u = k / (J - 1); let a = Math.atan2(n.y[i] - n.y[i - 1], n.x[i] - n.x[i - 1]);
          const fan = root[2] + lean * (f.tail ? 1 - 1.25 * u : 1 - .5 * u), rest = (k === 1 ? pa : pa + wrap(fan - pa) * .45) + .12 * u * Math.sin(tt * 1.7 - k * .85 + q * 2.2), firm = settling ? 1 : 1 - Math.exp(-dt * lerp(26, 2.6, Math.pow(u, .55)) / f.soft), m = k === 1 ? .55 : .40;
          a += wrap(rest - a) * firm; a = pa + clamp(wrap(a - pa), -m, m); n.x[i] = n.x[i - 1] + Math.cos(a) * seg; n.y[i] = n.y[i - 1] + Math.sin(a) * seg; pa = a;
        }
      }
    }

    /* ---------- what it does to the water ---------- */
    wake(dt, pond) {
      const L = this.len, k = this.show, t = Math.max(dt, .006), gx = clamp((this.swumX || 0) / t, -480, 480) * .55, gy = clamp((this.swumY || 0) / t, -480, 480) * .55; if (k < .05 || dt <= 0 || !pond) return; const cap = 1100;
      for (const [i, r, s] of [[1, .085, .42], [5, .115, .46], [9, .115, .42], [13, .10, .42], [17, .085, .5], [20, .08, .58], [23, .085, .66]]) pond.push(this.RX[i], this.RY[i], L * r, clamp((this.RX[i] - this.OX[i]) / dt, -cap, cap) * 1.25 + gx, clamp((this.RY[i] - this.OY[i]) / dt, -cap, cap) * 1.25 + gy, s * k * (this.travel ? .8 : 1));
      const go = this.ink * k * dt * (.5 + .8 * this.burst), tint = a => this.dye === 'red' ? { red: a * .55, ink: a * .35 } : { ink: a };
      for (const n of this.fins) if (n.f.tail || n.f.oar) { const J = n.f.joints, r = n.f.rays - 1, i = J - 1, j = r * J + J - 1; pond.drop(n.x[i], n.y[i], L * .030, tint(.75 * go)); pond.drop(n.x[j], n.y[j], L * .034, tint(.55 * go)); }
      if (this.form < .8) for (let i = 2; i < N; i += 3) pond.drop(this.RX[i], this.RY[i], L * .055, tint(1.5 * (.8 - this.form) * dt));       // gathering itself out of the ink
    }

    /* ---------- the shape to draw ---------- */
    mesh() {
      const v = this.v, L = this.len, { RX, RY } = this; let o = 0;
      const fin = n => {
        const { f, x, y } = n, R = f.rays, J = f.joints, nu = (J - 1) * ALONG, nv = (R - 1) * ACROSS, kind = f.back ? 2 : 0, ink = f.ink;
        for (let i = 0; i <= nu; i++) {
          const kk = Math.min(J - 2, i / ALONG | 0), c = curve(i / ALONG - kk), c0 = c[0], c1 = c[1], c2 = c[2], c3 = c[3], u = i / nu, k0 = Math.max(0, kk - 1), k2 = kk + 1, k3 = Math.min(J - 1, kk + 2);
          for (let r = 0; r < R; r++) { const b = r * J; tmpX[r + 1] = c0 * x[b + k0] + c1 * x[b + kk] + c2 * x[b + k2] + c3 * x[b + k3]; tmpY[r + 1] = c0 * y[b + k0] + c1 * y[b + kk] + c2 * y[b + k2] + c3 * y[b + k3]; }
          tmpX[0] = tmpX[1]; tmpY[0] = tmpY[1]; tmpX[R + 1] = tmpX[R]; tmpY[R + 1] = tmpY[R];
          for (let j = 0; j <= nv; j++) {
            const r = Math.min(R - 2, j / ACROSS | 0), d = curve(j / ACROSS - r), w = j / nv;
            v[o] = d[0] * tmpX[r] + d[1] * tmpX[r + 1] + d[2] * tmpX[r + 2] + d[3] * tmpX[r + 3]; v[o + 1] = d[0] * tmpY[r] + d[1] * tmpY[r + 1] + d[2] * tmpY[r + 2] + d[3] * tmpY[r + 3];
            v[o + 2] = u; v[o + 3] = (f.art + (w < .012 ? .012 : w > .988 ? .988 : w)) / 8; v[o + 4] = u; v[o + 5] = w; v[o + 6] = kind; v[o + 7] = ink; o += 8;
          }
        }
      };
      for (const n of this.fins) if (n.f.under) fin(n);
      for (let i = 0; i < BODY_U; i++) {
        const s = i / (BODY_U - 1), q = s * (N - 1), k = Math.min(N - 2, q | 0), h = q - k, cx = lerp(RX[k], RX[k + 1], h), cy = lerp(RY[k], RY[k + 1], h), p = Math.max(0, k - 1), e = Math.min(N - 1, k + 2);
        const dx = RX[e] - RX[p], dy = RY[e] - RY[p], d = Math.hypot(dx, dy) || 1, w = GIRTH[i] * L, sx = dy / d * w, sy = dx / d * w;
        for (let j = 0; j < BODY_V; j++) { const t = (j / (BODY_V - 1) * 2 - 1) * 1.28; v[o] = cx - sx * t; v[o + 1] = cy + sy * t; v[o + 2] = s; v[o + 3] = t; v[o + 4] = s; v[o + 5] = t; v[o + 6] = 1; v[o + 7] = 1; o += 8; }
      }
      for (const n of this.fins) if (!n.f.under) fin(n);
      return v;
    }
    /* rough outline, for keeping clear of things */
    get tail() { return [this.RX[N - 1], this.RY[N - 1]]; }
  }
  const tmpX = new Float64Array(12), tmpY = new Float64Array(12), GIRTH = Array.from({ length: BODY_U }, (_, i) => width(i / (BODY_U - 1)));
  /* smooth curve through four points: how much each counts at t. Only a handful of different t are ever asked for */
  const curves = new Map(), curve = t => { let c = curves.get(t); if (!c) { const a = t * t, b = a * t; curves.set(t, c = [.5 * (-t + 2 * a - b), .5 * (2 - 5 * a + 3 * b), .5 * (t + 4 * a - 3 * b), .5 * (-a + b)]); } return c; };

  /* triangle list for one fish; the same for all of them */
  Koi.stride = 8;
  { const idx = []; let base = 0;
    const grid = (nu, nv) => { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = base + i * (nv + 1) + j; idx.push(p, p + nv + 1, p + 1, p + 1, p + nv + 1, p + nv + 2); } base += (nu + 1) * (nv + 1); };
    const each = under => { for (const f of FINS) if (!!f.under === under) for (let s = 0; s < (f.pair ? 2 : 1); s++) grid((f.joints - 1) * ALONG, (f.rays - 1) * ACROSS); };
    each(true); grid(BODY_U - 1, BODY_V - 1); each(false); Koi.index = idx; Koi.verts = base; }
  Koi.N = N; Koi.width = width;
  window.Koi = Koi;
})();
