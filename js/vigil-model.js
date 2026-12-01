// Solfall - the body of Oren, the Last Vigil (v3.3a; the fight is vigil.js). One skeleton that is a tall
// knight at grow 0 and a thing on all fours at grow 1, so the change between his phases is a movement and
// not a swap of pictures. Gold is the man (the candles on his back, the light behind his visor);
// ultraviolet is what is inside him. Every piece is on its own spring over the pose (D.rig), and the
// ichor, the coat tails and the tendrils are chains. First drawn as a study: concepts/vigil-knight.
// The fight reads the bones for its hit areas (m.K: solve), so a blow lands where it is drawn.
'use strict';
(function () {
  const D = G.draw, L = G.lerp, C = G.clamp, TAU = G.TAU, FLOOR = G.FLOOR;
  const GOLD = '255,190,96', GHOT = '255,240,208', UV = '122,88,255', UHOT = '222,212,255', STEEL = '158,178,214';
  const VOID = '#030208', INK = '#06060c', DARK = '#0a0b12', MID = '#121621', PLATE = '#1c2231', TRIM = '#2c354a';
  const smooth = (k) => { k = C(k, 0, 1); return k * k * (3 - 2 * k); };

  // hx hy   the hips              sp  the spine's lean (0 upright, PI/2 level, forward)   ar  how far it arches
  // nk hd   neck and helm angles  jw  the split helm's jaw
  // fx fy / bx by   near and far foot     ax ay bl   sword hand and blade     ox oy   the free hand
  // oc      how far the free hand is pressed over the wound instead
  const KEYS = ['hx', 'hy', 'sp', 'ar', 'nk', 'hd', 'jw', 'fx', 'fy', 'bx', 'by', 'ax', 'ay', 'bl', 'ox', 'oy', 'oc'];
  const IX = {}; KEYS.forEach((k, i) => { IX[k] = i; });
  const BLADE = 142, COUNT = 5;

  function make() {
    const m = {
      x: 640, y: FLOOR, face: 1, turn: 1, vx: 0, grow: 0, corr: 0.35, corrD: 0.35, spill: 0, eye: 1, jit: 0, sink: 4,
      candles: [], p: [], v: [], target: null, w: 13, z: 0.82, wide: 0,
      rig: D.rig(), rigC: D.rig(), tend: [], tails: [], strands: [], lashes: [], trail: [], trailOn: 0, dr: {}, fit: { slot: -1 }, t: 0, K: null,
    };
    for (let i = 0; i < COUNT; i++) m.candles.push({ lit: 1, shake: 0, dip: 0, away: 0 });
    for (let i = 0; i < 9; i++) m.tend.push({ st: {}, seed: i * 1.83 + 0.4, s: 0.12 + i * 0.105, len: 0.7 + 0.3 * Math.sin(i * 2.7 + 1) });
    for (let i = 0; i < 3; i++) m.tails.push(null);
    for (let i = 0; i < 9; i++) m.strands.push({ pts: null, drip: i * 0.31, seed: i * 1.37 });
    return m;
  }
  function setPose(m, pose) { for (let i = 0; i < KEYS.length; i++) { m.p[i] = pose[KEYS[i]]; m.v[i] = 0; } m.target = pose; }

  // ------------------------------------------------------------------ the bones
  function ik(x0, y0, x1, y1, l1, l2, bend) {
    const dx = x1 - x0, dy = y1 - y0, d0 = Math.hypot(dx, dy) || 0.001;
    const d = C(d0, Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.01), a = Math.atan2(dy, dx);
    const th = Math.acos(C((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * bend;
    return { jx: x0 + Math.cos(a + th) * l1, jy: y0 + Math.sin(a + th) * l1, ex: x0 + Math.cos(a) * d, ey: y0 + Math.sin(a) * d };
  }
  // An elbow turns at a limited speed (and only as slowly as the forearm can reach), so when a hand is driven
  // past its own shoulder it sweeps round instead of flipping. Read without stepping when m.dt is 0.
  function easeJoint(m, key, q, lo) {
    const E = m.elbow || (m.elbow = {}), up = Math.hypot(q.jx - q.x, q.jy - q.y), want = Math.atan2(q.jy - q.y, q.jx - q.x);
    let a = E[key] == null ? want : E[key];
    const d = G.angDiff(a, want), cap = 24 * (m.dt || 0);
    a = m.dt ? a + C(d, -cap, cap) : a;
    for (let i = 0; i < 40 && Math.hypot(q.ex - q.x - Math.cos(a) * up, q.ey - q.y - Math.sin(a) * up) > lo * 1.3 && Math.abs(G.angDiff(a, want)) > 0.01; i++) a += C(G.angDiff(a, want), -0.1, 0.1);
    if (m.dt) E[key] = a;
    q.jx = q.x + Math.cos(a) * up; q.jy = q.y + Math.sin(a) * up;
  }
  function solve(m) {
    const P = (k) => m.p[IX[k]], g = smooth(m.grow), r = m.dr;
    const K = { g };
    K.hx = P('hx') + (r.sway || 0); K.hy = P('hy');
    K.sp = P('sp') + (r.lean || 0); K.len = L(57, 84, g); K.ar = P('ar') + (r.arch || 0);
    const ux = Math.sin(K.sp), uy = -Math.cos(K.sp), nx = -uy, ny = ux;
    K.ux = ux; K.uy = uy; K.nx = nx; K.ny = ny;
    // a point of the torso: s along it (0 hips, 1 shoulders), d forward of it (the chest side)
    K.T = (s, d) => {
      const b = d - K.ar * 4 * C(s, 0, 1) * (1 - C(s, 0, 1));
      return [K.hx + ux * s * K.len + nx * b, K.hy + uy * s * K.len + ny * b];
    };
    const br = (r.breath || 0);
    [K.cx, K.cy] = K.T(1, 0); K.cy -= br * 0.9;
    [K.wx, K.wy] = K.T(0.43, L(11, 22, g));
    // neck and helm
    const na = P('nk') + (r.nk || 0), nl = L(20, 50, g);
    [K.nbx, K.nby] = K.T(0.98, L(1, -3, g));
    K.ex = K.nbx + Math.sin(na) * nl + (r.hdx || 0); K.ey = K.nby - Math.cos(na) * nl + (r.hdy || 0); K.er = P('hd') + (r.hd || 0);
    // the head rests on the floor rather than going into it (eased in, so it does not catch)
    { const top = FLOOR - m.y - L(22, 33, g), over = K.ey - (top - 14); if (over > 0) { const d = 14 * (1 - Math.exp(-over / 14)); K.ex += (over - d) * 0.35; K.ey = top - 14 + d; K.er *= Math.exp(-over / 60); } }
    K.jaw = Math.max(0, P('jw') + (r.jaw || 0)) * g;
    // legs: heel down for the knight, up on his toes for the beast
    const heel = g;
    const leg = (near) => {
      const fx = P(near ? 'fx' : 'bx'), fy = P(near ? 'fy' : 'by');
      const lx = K.hx + (near ? 5 : -5) * (1 - g * 0.5), ly = K.hy;
      const k = ik(lx, ly, fx - L(0, 17, heel), fy - L(7, 27, heel), L(44, 46, g), L(44, 46, g), -1);
      return { x: lx, y: ly, kx: k.jx, ky: k.jy, ax: k.ex, ay: k.ey, tx: fx + L(0, 2, heel), ty: fy };
    };
    K.legN = leg(true); K.legF = leg(false);
    // arms: they grow half as long again, and the sword arm's elbow goes over the top as it is taken
    const st = (m.stretch || 0) * 0.5, up = L(34, 55, g), lo = L(34, 58, g);
    const [sx, sy] = K.T(0.95, L(3, 4, g)), [tx, ty] = K.T(0.95, L(-6, 2, g));
    const ax = P('ax'), ay = P('ay');
    let a = ik(sx, sy, ax, ay, up + st, lo + st, L(1, -1, smooth((m.grow - 0.25) * 2)));
    K.armN = { x: sx, y: sy, jx: a.jx, jy: a.jy, ex: a.ex, ey: a.ey };
    easeJoint(m, 'n', K.armN, lo + st);
    const oc = C(P('oc'), 0, 1), ox = L(P('ox'), K.wx + 2, oc), oy = L(Math.min(P('oy'), FLOOR - m.y - 13 * g), K.wy + 1, oc);
    a = ik(tx, ty, ox, oy, up, lo, 1);
    K.armF = { x: tx, y: ty, jx: a.jx, jy: a.jy, ex: a.ex, ey: a.ey, clutch: oc };
    easeJoint(m, 'f', K.armF, lo);
    // the blade: its weight lags the hand, and its point never goes further into the floor than sink
    K.bladeL = L(BLADE, BLADE + 12, g);
    let bl = r.blade == null ? P('bl') : r.blade;
    const floor = (FLOOR - m.y) + m.sink, tip = K.armN.ey + Math.sin(bl) * K.bladeL;
    if (tip > floor) {
      const s = Math.asin(C((floor - K.armN.ey) / K.bladeL, -1, 1));
      bl = Math.cos(bl) >= 0 ? s : Math.PI - s;
    }
    K.bl = bl;
    K.bx = K.armN.ex + Math.cos(bl) * K.bladeL; K.by = K.armN.ey + Math.sin(bl) * K.bladeL;
    K.W = (x, y) => [m.x + x * m.turn + shiver(m), m.y + y];
    m.K = K;
    return K;
  }
  function place(c, m) {
    c.translate(m.x + shiver(m), m.y);
    if (m.b) G.kit.recoil(c, m.b);
    c.scale(m.turn, 1);
  }
  const shiver = (m) => (m.jit ? m.jit * (0.75 * Math.sin(m.t * 57) + 0.35 * Math.sin(m.t * 89 + 1.3)) : 0);

  // ------------------------------------------------------------------ how it lives
  // Something else is pulling at him, off the beat: time is cut into slots, and a hash of each decides
  // whether a fit comes, when and which way. It snaps in and sags out. No random calls, so it replays.
  const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  function fits(m, calm) {
    const SL = L(1.7, 0.95, m.grow), slot = Math.floor(m.t / SL), q = m.t - slot * SL;
    const h = (n) => hash(slot * 7 + n), out = { lean: 0, nk: 0, hd: 0, pull: 0 };
    if (h(1) < 0.3) return out;
    const t0 = h(2) * SL * 0.45, hold = 0.08 + h(3) * 0.26, e = q - t0;
    const k = e < 0 ? 0 : e < 0.05 ? e / 0.05 : e < hold ? 1 : Math.exp(-(e - hold) * 7);
    const amp = k * calm * (0.35 + 0.65 * Math.max(m.corr, m.grow)), dir = h(4) < 0.5 ? -1 : 1, kind = h(5);
    if (kind < 0.4) { out.hd = 0.5 * dir * amp; out.nk = 0.22 * dir * amp; }
    else if (kind < 0.75) { out.lean = 0.13 * amp; out.nk = 0.3 * amp; out.pull = amp; }
    else { out.lean = -0.09 * amp; out.hd = -0.35 * amp; out.pull = amp * 0.6; }
    return out;
  }

  function step(m, dt) {
    m.t += dt;
    const T = m.target;
    for (let i = 0; i < KEYS.length; i++) {
      const k = KEYS[i], want = T[k];
      let w = m.w;
      if (T.stiff && (k === 'fx' || k === 'fy' || k === 'bx' || k === 'by' || k === 'ox' || k === 'oy' || k === 'ax' || k === 'ay')) w = Math.max(w, T.stiff);
      // weight: what is coming down is hurried, what is going up is held back
      const falling = k === 'bl' ? Math.sin(want) > Math.sin(m.p[i]) + 0.02 : (k === 'hy' || k === 'ay') ? want > m.p[i] + 0.5 : null;
      if (falling !== null && !T.stiff) w *= falling ? 1.25 : 0.88;
      const n = Math.max(1, Math.ceil(w * dt / 0.35)), h = dt / n;
      for (let j = 0; j < n; j++) { m.v[i] += ((want - m.p[i]) * w * w - 2 * m.z * w * m.v[i]) * h; m.p[i] += m.v[i] * h; }
    }
    // feet and hands do not go through the floor
    for (const k of ['fy', 'by', 'oy', 'ay']) { const i = IX[k], f = FLOOR - m.y; if (m.p[i] > f) { m.p[i] = f; if (m.v[i] > 0) m.v[i] = 0; } }

    // the sword may swing anywhere over him, but never past straight down on either side
    { const i = IX.bl, lo = -4.6, hi = 1.5; if (m.p[i] < lo) { m.p[i] = lo; m.v[i] = Math.max(0, m.v[i]); } if (m.p[i] > hi) { m.p[i] = hi; m.v[i] = Math.min(0, m.v[i]); } }

    m.turn += (m.face - m.turn) * (1 - Math.exp(-16 * dt));
    if (Math.abs(m.turn) < 0.2) m.turn = 0.2 * m.face;
    m.corrD = G.damp(m.corrD, m.corr, 3, dt);

    // the drawn bones, each on its own spring over the pose
    const r = m.dr, R = m.rig, g = m.grow;
    const px = m.x + m.p[IX.hx] * m.face, py = m.y + m.p[IX.hy];
    const A = R.accel(px, py, dt), ax = A.ax * m.face;
    const speed = Math.abs(m.v[IX.sp]) * 30 + Math.abs(m.v[IX.ax]) * 0.01 + Math.abs(A.vx || 0) * 0.005;
    const calm = R.spring('calm', C(1 - speed, 0, 1), dt, 4, 1), f = fits(m, Math.max(0, calm));
    r.calm = calm;
    const br = Math.sin(m.t * L(1.9, 3.9, g)) + 0.35 * Math.sin(m.t * L(3.1, 6.3, g) + 1);
    r.breath = br * L(1, 2, g);
    r.sway = (Math.sin(m.t * 0.7) * 1.8 + Math.sin(m.t * 1.13 + 2) * L(0.8, 2.4, g)) * calm;
    r.lean = R.spring('lean', C(-ax * 0.00002, -0.12, 0.12) + br * 0.012 + f.lean, dt, f.lean ? 34 : 12, 0.55);
    r.arch = R.spring('arch', C(-A.ay * 0.0007, -8, 8) + br * L(0.4, 2.4, g), dt, 14, 0.45);
    r.nk = R.spring('nk', C(-ax * 0.00003, -0.2, 0.2) + f.nk, dt, f.nk ? 40 : 13, 0.5);
    r.hd = R.spring('hd', C(-ax * 0.00002, -0.15, 0.15) + f.hd, dt, f.hd ? 46 : 14, 0.42);
    r.hdx = C(R.spring('hdx', C(-ax * 0.0005, -4, 4), dt, 16, 0.45), -7, 7);
    r.hdy = C(R.spring('hdy', C(-A.ay * 0.0008, -5, 5), dt, 16, 0.42), -8, 8);
    r.jaw = R.spring('jaw', 0.1 + 0.09 * br + Math.abs(f.hd) * 0.7, dt, 20, 0.4);
    r.pull = f.pull;
    r.pdN = C(R.spring('pdN', C(-A.ay * 0.0005, -4, 4) - br * 0.5, dt, 21, 0.38), -7, 7);
    r.prN = C(R.spring('prN', C(-ax * 0.00003, -0.2, 0.2), dt, 20, 0.36), -0.4, 0.4);
    let bl = R.spring('blade', m.p[IX.bl], dt, m.w > 30 ? 46 : 26, 0.42);
    if (Math.abs(bl - m.p[IX.bl]) > 0.26) { bl = m.p[IX.bl] + Math.sign(bl - m.p[IX.bl]) * 0.26; R.s.blade.x = bl; R.s.blade.v = m.v[IX.bl]; }
    r.blade = C(bl, -4.65, 1.53);
    r.wind = R.spring('wind', C((A.vx || 0) * m.face * 0.0016, -0.9, 0.9), dt, 10, 0.6);
    for (let i = 0; i < COUNT; i++) {
      const n = m.candles[i];
      n.shake = Math.max(0, n.shake - dt * 2.4);
      n.rot = R.spring('candle' + i, C(-ax * 0.00004, -0.16, 0.16) + f.pull * 0.12 * (i % 2 ? 1 : -1), dt, 13 + i * 1.3, 0.2);
    }

    m.dt = dt;
    const K = solve(m);
    m.dt = 0;
    // a candle that is out smokes
    m.candles.forEach((n, i) => {
      if (n.lit < 0.1 && g < 0.4 && Math.random() < dt * 9) { const [x, y] = K.W(...wick(K, i)); G.fx.spawn({ kind: 'smoke', color: '128,132,150', a: 0.3, x, y, vx: G.rand(-4, 4), vy: -G.rand(24, 42), life: G.rand(0.7, 1.2), size: 1.5, grow: 4, wob: 26 }); }
    });

    // coat tails: cloth that hangs from the hips
    for (let i = 0; i < m.tails.length; i++) {
      const [lx, ly] = K.T(0.04, -9 + i * 4), [wx, wy] = K.W(lx, ly);
      let c = m.tails[i];
      if (!c || Math.abs(c[0].x - wx) > 160) { c = m.tails[i] = []; for (let j = 0; j < 8; j++) c.push({ x: wx - m.face * j * 4, y: wy + j * 10 }); }
      D.chainStep(c, wx, wy, dt, { seg: 12.5 - i, grav: 300, drift: 40 + i * 34 + 24 * Math.sin(m.t * 1.3 + i), face: m.face, wave: 26, rate: 2.6 + i * 0.5, floor: FLOOR - 2 });
      D.hang(c, Math.PI / 2 + m.face * 0.35, { root: 0.95, bend: 0.5, max: 1.5 });
    }

    // the tendrils: they come out between the candles, and stream away from the way he is moving
    const stream = C(-(A.vx || 0) * m.face * 0.0011, -1.1, 1.1);
    for (const q of m.tend) {
      const [ox, oy] = K.T(q.s, -10), base = Math.atan2(-K.ny, -K.nx);
      q.x = ox; q.y = oy;
      const want = [], N = 8;
      for (let j = 0; j < N; j++) {
        const u = j / (N - 1);
        let a = base + (q.s - 0.5) * 1.1 + (Math.PI + 0.4 - base - (base < 0 ? TAU : 0)) * 0 - u * 0.3;
        a += Math.sin(m.t * (1.7 + q.seed * 0.17) + q.seed * 3 - u * 4.2) * (0.16 + 0.62 * u) + Math.sin(m.t * 4.3 + q.seed * 5 - u * 5) * 0.16 * u * (1 + f.pull * 3);
        a -= stream * (0.35 + u * 0.5) * 0.5;
        want.push(a);
      }
      D.angleChain(q.st, want, dt, { w0: 22, w1: 9, z0: 0.6, z1: 0.4, follow: 0.35, push: C(ax * 0.004, -60, 60) });
      for (const a of q.st.a) if (!isFinite(a)) { q.st.a = null; break; }
    }

    // strands of ichor hung from the wound, the cracks and the taken arm, with a drop gathering at each end
    const anchors = [K.T(0.62, L(15, 25, g)), K.T(0.54, L(14, 24, g)), K.T(0.5, L(12, 20, g)), [K.armN.jx, K.armN.jy], [K.armN.ex, K.armN.ey + 3], [K.ex + 8, K.ey + 12], K.T(0.28, L(9, 10, g)), [K.ex + 2, K.ey + 14], K.T(0.8, L(12, 26, g))];
    const amount = Math.max(m.corrD, g);
    m.strands.forEach((s, i) => {
      const [wx, wy] = K.W(anchors[i][0], anchors[i][1]);
      if (!s.pts || Math.abs(s.pts[0].x - wx) > 160) { s.pts = []; for (let j = 0; j < 6; j++) s.pts.push({ x: wx, y: wy + j * 4 }); }
      s.k = C(amount * 1.6 - (i % 5) * 0.16, 0, 1);
      s.drip += dt * (0.3 + 0.5 * hash(i)) * (0.4 + amount + m.spill * 2);
      const full = s.drip % 1, seg = (2.5 + (3.4 + 3 * hash(i + 4)) * full) * L(0.55, 1.15, amount) * s.k + 0.4;
      D.chainStep(s.pts, wx, wy, dt, { seg, grav: 420, drift: 6, face: m.face, wave: 14, rate: 2 + s.seed, floor: FLOOR - 1 });
      D.hang(s.pts, Math.PI / 2, { root: 1.2, bend: 0.5, max: 1.5 });
      s.full = full;
      if (Math.floor(s.drip) !== s.last && s.k > 0.15) {
        if (s.last != null) { const e = s.pts[s.pts.length - 1]; m.drops.push({ x: e.x, y: e.y, vx: 0, vy: 30, r: 2.4 }); }
        s.last = Math.floor(s.drip);
      }
    });
    for (const d of m.drops) {
      d.vy += 1300 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.y > FLOOR) {
        d.dead = true;
        m.splats.push({ x: d.x, w: d.r * 2.6, t: 0 });
        if (d.r > 3) G.fx.burst(d.x, FLOOR - 2, { n: 2, color: UV, kind: 'glow', speed: [30, 120], angle: -Math.PI / 2, spread: 2, life: [0.2, 0.4], size: [1.5, 2.5], grav: 500 });
      }
    }
    m.drops = m.drops.filter((d) => !d.dead);
    for (const s of m.splats) s.t += dt;
    m.splats = m.splats.filter((s) => s.t < 2.2);
    if (m.splats.length > 60) m.splats.splice(0, m.splats.length - 60);

    // thick black smoke coming off him: more as he loses
    if (Math.random() < dt * (5 + 34 * amount)) {
      const [lx, ly] = K.T(Math.random(), -14 * Math.random() - 4), [wx, wy] = K.W(lx, ly);
      G.fx.spawn({ kind: 'smoke', color: '9,6,20', a: 0.5, x: wx, y: wy, vx: -m.face * G.rand(0, 30), vy: -G.rand(20, 70), life: G.rand(0.6, 1.2), size: G.rand(4, 8), grow: 13, drag: 1, grav: -30 });
    }
    if (Math.random() < dt * 9 * amount) {
      const [lx, ly] = K.T(Math.random(), 0), [wx, wy] = K.W(lx, ly);
      G.fx.spawn({ x: wx, y: wy, vx: G.rand(-22, 22), vy: -G.rand(20, 80), life: G.rand(0.5, 1.1), size: G.rand(1.4, 2.8), color: UV, wob: 50 });
    }

    for (const l of m.lashes) l.t += dt;
    m.lashes = m.lashes.filter((l) => l.t < l.life);

    // the cut follows the real blade, so it can never be somewhere the sword was not
    const [hx0, hy0] = K.W(L(K.armN.ex, K.bx, 0.3), L(K.armN.ey, K.by, 0.3)), [tx0, ty0] = K.W(K.bx, K.by);
    for (const q of m.trail) q.t += dt;
    m.trail = m.trail.filter((q) => q.t < 0.16);
    const [gx, gy] = K.W(K.armN.ex, K.armN.ey), ta = Math.atan2(ty0 - gy, tx0 - gx), tl = Math.hypot(tx0 - gx, ty0 - gy);
    if (m.trailOn > 0) {
      // (between two steps the point travels round the hand, so the trail does too, not straight across)
      const p0 = m.trailP, n = p0 && Math.hypot(p0.gx - gx, p0.gy - gy) < 90 ? Math.max(1, Math.ceil(Math.abs(G.angDiff(p0.ta, ta)) / 0.05)) : 1;
      for (let i = 1; i <= n; i++) {
        const u = i / n, a = n > 1 ? p0.ta + G.angDiff(p0.ta, ta) * u : ta, x = n > 1 ? L(p0.gx, gx, u) : gx, y = n > 1 ? L(p0.gy, gy, u) : gy, l = n > 1 ? L(p0.tl, tl, u) : tl;
        m.trail.push({ hx: x + Math.cos(a) * l * 0.3, hy: y + Math.sin(a) * l * 0.3, tx: x + Math.cos(a) * l, ty: y + Math.sin(a) * l, t: (1 - u) * dt, g });
      }
      m.trailP = { gx, gy, ta, tl };
    } else m.trailP = null;
  }

  // ------------------------------------------------------------------ shapes
  const poly = (c, pts, fill) => { D.poly(c, pts); if (fill) { c.fillStyle = fill; c.fill(); } };
  function edge(c, col, a, w, pts) {
    c.strokeStyle = G.rgba(col, a); c.lineWidth = w;
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.stroke();
  }
  // A smooth tapering tentacle along a chain of points, drawn out to a point.
  function tentacle(c, pts, w0, bulge) {
    const n = pts.length, up = [], dn = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], u = i / (n - 1);
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const w = w0 * 0.5 * (Math.pow(1 - u, 0.8) + (bulge || 0) * Math.sin(Math.PI * u) * 0.6);
      up.push([pts[i].x - dy / d * w, pts[i].y + dx / d * w]); dn.push([pts[i].x + dy / d * w, pts[i].y - dx / d * w]);
    }
    c.beginPath(); c.moveTo(up[0][0], up[0][1]);
    for (let i = 1; i < n - 1; i++) c.quadraticCurveTo(up[i][0], up[i][1], (up[i][0] + up[i + 1][0]) / 2, (up[i][1] + up[i + 1][1]) / 2);
    c.lineTo(pts[n - 1].x, pts[n - 1].y);
    for (let i = n - 2; i > 0; i--) c.quadraticCurveTo(dn[i][0], dn[i][1], (dn[i][0] + dn[i - 1][0]) / 2, (dn[i][1] + dn[i - 1][1]) / 2);
    c.lineTo(dn[0][0], dn[0][1]);
    c.closePath();
  }
  // A black flame with a thin lit edge.
  function flame(c, x, y, ang, h, w, i, t, a) {
    if (h < 2) return;
    const cs = Math.cos(ang), sn = Math.sin(ang), nx = -sn, ny = cs, sw = Math.sin(t * 9 + i * 2.3) * h * 0.22;
    c.beginPath();
    c.moveTo(x + nx * w * 0.5, y + ny * w * 0.5);
    c.quadraticCurveTo(x + cs * h * 0.5 + nx * w * 0.55, y + sn * h * 0.5 + ny * w * 0.55, x + cs * h + nx * sw, y + sn * h + ny * sw);
    c.quadraticCurveTo(x + cs * h * 0.4 - nx * w * 0.3, y + sn * h * 0.4 - ny * w * 0.3, x - nx * w * 0.5, y - ny * w * 0.5);
    c.closePath();
    c.fillStyle = VOID; c.fill();
    c.strokeStyle = G.rgba(UV, 0.5 * a); c.lineWidth = 1; c.stroke();
  }
  function eye(c, x, y, r, rot, open) {
    if (open < 0.06) return;
    c.save(); c.translate(x, y); c.rotate(rot);
    c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * 0.9 * open, r, 0); c.quadraticCurveTo(0, r * 0.9 * open, -r, 0); c.closePath();
    c.fillStyle = G.rgba(UHOT, 0.95); c.fill();
    c.fillStyle = VOID; c.beginPath(); c.ellipse(0, 0, r * 0.13, r * 0.42 * open, 0, 0, TAU); c.fill();
    c.restore();
  }

  // The vigil sword: a long straight blade, open down the middle, under half of a broken ring.
  function sword(c, K, m) {
    const len = K.bladeL, g = K.g, t = m.t, inf = Math.max(g, (m.corrD - 0.3) * 0.7);
    c.save(); c.translate(K.armN.ex, K.armN.ey); c.rotate(K.bl);
    c.strokeStyle = INK; c.lineWidth = 6; D.line(c, -30, 0, 8, 0);
    c.strokeStyle = TRIM; c.lineWidth = 1.2;
    for (let x = -26; x < 4; x += 5) D.line(c, x, -2.6, x + 3, 2.6);
    poly(c, [-40, 0, -34, -5, -28, 0, -34, 5], PLATE);
    // the half ring, snapped at one end
    c.strokeStyle = TRIM; c.lineWidth = 5; c.beginPath(); c.arc(10, 0, 17, -1.75, 0.95 + 0.5); c.stroke();
    c.strokeStyle = G.rgba(STEEL, 0.55); c.lineWidth = 1; c.beginPath(); c.arc(10, 0, 19.5, -1.7, 0.4); c.stroke();
    poly(c, [4, -19, 9, -27, 12, -17], TRIM); poly(c, [23, -11, 33, -17, 27, -6], TRIM);
    poly(c, [3, -7, 18, -10, 22, 0, 18, 10, 3, 7], PLATE);
    // two bars of steel with a slot between them, meeting at the point; the edge is notched
    poly(c, [16, -10, 60, -9, 63, -7, 67, -9, 104, -8, 107, -6, 111, -8, len - 24, -7.4, len, 0, len - 26, -1.8, 22, -2.6], '#121723');
    poly(c, [16, 10, 46, 9, 49, 7.4, 53, 9, len - 30, 7.4, len, 0, len - 26, 1.8, 22, 2.6], '#0a0d15');
    edge(c, STEEL, 0.85 - 0.45 * g, 1.2, [16, -10, 60, -9, 63, -7, 67, -9, 104, -8, 107, -6, 111, -8, len - 24, -7.4, len, 0]);
    edge(c, STEEL, 0.26, 0.9, [16, 10, 46, 9, 49, 7.4, 53, 9, len - 30, 7.4, len, 0]);
    // ichor climbing it from the hilt, until it is more growth than sword
    if (inf > 0.03) {
      const far = 18 + (len - 30) * Math.min(1, inf * 1.1), up = [], dn = [];
      for (let x = 8; x <= far; x += 9) {
        const u = 1 - (x / far) * 0.75, j = (Math.round(x / 9) % 2) ? 1 : 0.35;
        up.push(x - (j > 0.5 ? 6 * g : 0), -(5 + 8 * g * j + 1.5 * Math.sin(x * 0.4 + t * 2)) * u - 3);
        dn.unshift(x - (j < 0.5 ? 8 * g : 0), (5 + 9 * g * (1.35 - j) + 1.5 * Math.sin(x * 0.3 - t * 2)) * u + 3);
      }
      const rev = []; for (let i = 0; i < dn.length; i += 2) rev.push(dn[i], dn[i + 1]);
      poly(c, up.concat([far + 12, 0], rev), VOID);
      c.strokeStyle = G.rgba(UV, 0.35 + 0.35 * g); c.lineWidth = 1; c.stroke();
    }
    c.restore();
  }
  // The light in the sword's slot, drawn over the body's edge light: gold, then what comes after.
  function swordLight(c, K, m) {
    const g = K.g, len = K.bladeL;
    c.save(); c.translate(K.armN.ex, K.armN.ey); c.rotate(K.bl);
    const gold = (1 - g) * m.eye, inf = C((m.corrD - 0.3) * 0.7, 0, 1) * (1 - g);
    if (gold > 0.02) {
      const x0 = 24 + (len - 60) * inf;
      const gr = c.createLinearGradient(x0, 0, len - 12, 0);
      gr.addColorStop(0, G.rgba(GOLD, 0.95 * gold)); gr.addColorStop(1, G.rgba(GOLD, 0.1 * gold));
      poly(c, [x0, -1.1, len - 26, -0.8, len - 10, 0, len - 26, 0.8, x0, 1.1], gr);
    }
    if (g > 0.02) {
      c.strokeStyle = G.rgba(UHOT, 0.8 * g); c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(10, 0);
      for (let x = 22; x < len - 8; x += 12) c.lineTo(x, Math.sin(x * 1.7) * 3.2);
      c.lineTo(len - 2, 0); c.stroke();
      D.glow(c, UV, len * 0.6, 0, 46, 0.28 * g);
    }
    c.restore();
  }

  function leg(c, K, q, near) {
    const g = K.g, base = near ? MID : INK, pl = near ? PLATE : DARK;
    c.fillStyle = base;
    D.limb(c, q.x, q.y, q.kx, q.ky, L(17, 27, g), L(11, 13, g)); c.fill();
    D.limb(c, q.kx, q.ky, q.ax, q.ay, L(12, 14, g), L(7, 7, g)); c.fill();
    // plates run along each bone: three lames on the thigh, a long greave with a ridge
    const run = (x0, y0, x1, y1, f) => {
      const d = Math.hypot(x1 - x0, y1 - y0) || 1, a = Math.atan2(y1 - y0, x1 - x0);
      c.save(); c.translate(x0, y0); c.rotate(a); f(d); c.restore();
    };
    run(q.x, q.y, q.kx, q.ky, (d) => {
      for (let i = 0; i < 3; i++) {
        const x = d * (0.12 + i * 0.25), w = L(9, 13, g) - i * 1.6;
        poly(c, [x, -w, x + d * 0.22, -w + 0.6, x + d * 0.34, -w - 3, x + d * 0.27, 0, x + d * 0.2, w * 0.55, x - 1, w * 0.7], pl);
        if (near) edge(c, STEEL, 0.34, 0.9, [x + d * 0.34, -w - 3, x + d * 0.27, 0, x + d * 0.2, w * 0.55]);
      }
    });
    run(q.kx, q.ky, q.ax, q.ay, (d) => {
      poly(c, [-3, -7, 8, -8.5, d * 0.5, -7, d + 1, -4.5, d, 4, d * 0.4, 5, 2, 6], pl);
      poly(c, [4, -7, d * 0.75, -6.4, d * 0.4, -3], TRIM);
      if (near) edge(c, STEEL, 0.55, 1, [-3, -7, 8, -8.5, d * 0.5, -7, d + 1, -4.5]);
      // the calf torn open as he changes
      if (g > 0.1) { poly(c, [d * 0.25, 5, d * 0.35, 5 + 9 * g, d * 0.5, 4.6, d * 0.62, 5 + 6 * g, d * 0.72, 4.2], VOID); }
    });
    // the knee: a blade of steel standing off the joint
    poly(c, [q.kx - 6, q.ky - 5, q.kx + 2, q.ky - 9, q.kx + L(15, 21, g), q.ky - L(11, 17, g), q.kx + 8, q.ky + 2, q.kx - 1, q.ky + 8], near ? TRIM : PLATE);
    if (near) edge(c, STEEL, 0.6, 1, [q.kx + 2, q.ky - 9, q.kx + L(15, 21, g), q.ky - L(11, 17, g), q.kx + 8, q.ky + 2]);
    // foot: a pointed sabaton that splits into claws
    const a = Math.atan2(q.ty - q.ay, q.tx - q.ax), h = L(0, 1, g);
    if (h > 0.02) { c.fillStyle = base; D.limb(c, q.ax, q.ay, L(q.ax, q.tx, h), L(q.ay, q.ty - 5, h), 8, 9); c.fill(); }
    c.save(); c.translate(L(q.ax, q.tx - 4, h), L(q.ay, q.ty - 4, h));
    const lift = C(-q.ty / 14, 0, 1); c.rotate(lift * L(0.4, 0.9, g) + (a - a));
    poly(c, [-8, L(-4, -3, g), -1, -7, 7, -5, 15, 0, L(25, 18, g), L(5, 2, g), L(25, 18, g), L(7, 4, g), -9, L(7, 4, g)], pl);
    if (near) edge(c, STEEL, 0.5, 1, [-1, -7, 7, -5, 15, 0, L(25, 18, g), L(5, 2, g)]);
    if (g > 0.05) for (const x of [8, 14, 19]) poly(c, [x, -1, x + 12 * g, 4, x - 1, 4], near ? TRIM : PLATE);
    c.restore();
  }

  function hand(c, x, y, a, K, near, mode) {
    // mode: 0 open and clawed, 1 closed (on a hilt, or over the wound), 2 planted, fingers arched to the floor
    const g = K.g, s = L(1, 1.45, g);
    c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
    poly(c, [-9, -6, -2, -7.5, 4, -5, 4, 5, -2, 7, -9, 6], near ? PLATE : MID);
    for (let i = 0; i < 4; i++) {
      const o = -5.4 + i * 3.5, spread = (1 - mode) * (i - 1.5) * 0.2, cu = mode === 2 ? 1.0 - i * 0.16 : mode * 0.9;
      c.save(); c.translate(3, mode === 2 ? -3 + i * 1.6 : o); c.rotate(mode === 2 ? -0.5 + i * 0.2 : spread);
      poly(c, [0, -1.8, 7, -1.7, 8, 1.4, 0, 1.8], near ? MID : PLATE);
      c.translate(7.4, 0); c.rotate(cu);
      poly(c, [0, -1.6, 4, -1.5, mode === 2 ? 12 : 13 - 4 * mode + 4 * g, 1.2, 4, 1.6, 0, 1.5], TRIM);
      c.restore();
    }
    c.restore();
  }

  function arm(c, K, q, near, m, part) {
    const front = near || part === 'lower'; // (the hand over the wound is in front of him, and lit as if it is)
    const g = K.g, base = front ? MID : INK, pl = front ? PLATE : DARK;
    const inf = near ? Math.max(g, (m.corrD - 0.25) * 0.8) : g * 0.45;
    if (part !== 'lower') {
      c.fillStyle = base;
      D.limb(c, q.x, q.y, q.jx, q.jy, L(13, 17, g), L(9, 11, g)); c.fill();
      const d = Math.hypot(q.jx - q.x, q.jy - q.y) || 1;
      c.save(); c.translate(q.x, q.y); c.rotate(Math.atan2(q.jy - q.y, q.jx - q.x));
      for (let i = 0; i < 2; i++) {
        const x = d * (0.42 + i * 0.24), w = 7.2 - i * 0.7;
        poly(c, [x, -w, x + d * 0.22, -w - 1.5, x + d * 0.16, w, x - 2, w - 1], pl);
        if (near) edge(c, STEEL, 0.32, 0.9, [x + d * 0.22, -w - 1.5, x + d * 0.16, w]);
      }
      c.restore();
    }
    if (part !== 'upper') {
      c.fillStyle = base;
      D.limb(c, q.jx, q.jy, q.ex, q.ey, L(10, 13, g), L(8, 9, g)); c.fill();
      const a = Math.atan2(q.ey - q.jy, q.ex - q.jx), d = Math.hypot(q.ex - q.jx, q.ey - q.jy) || 1;
      c.save(); c.translate(q.jx, q.jy); c.rotate(a);
      poly(c, [0, -6, d * 0.3, -8.5, d * 0.9, -6.5, d * 0.95, 5, d * 0.3, 7, 2, 5], pl);
      poly(c, [d * 0.2, -8, d * 0.62, -7.4, d * 0.1, -15 - 4 * g], front ? TRIM : PLATE); // a fin off the vambrace
      if (front) { edge(c, STEEL, 0.5, 1, [d * 0.1, -15 - 4 * g, d * 0.62, -7.4, d * 0.9, -6.5]); }
      // the couter, pointed
      poly(c, [-5, -6, 5, -6, 5, 6, -4, 6, -13 - 6 * g, 1], front ? TRIM : PLATE);
      c.restore();
      const planted = !near && g > 0.6 && q.ey > FLOOR - m.y - 20;
      const onHilt = near ? 1 : planted ? 2 : q.clutch;
      const ha = near ? K.bl : g > 0.4 && q.ey > FLOOR - m.y - 22 ? L(a, 0.12, smooth((g - 0.4) * 3)) : a + 0.2 * q.clutch;
      hand(c, q.ex, q.ey, ha, K, front, onHilt);
    }
    // the sword arm is taken from the hand up: sinew and thorns over the steel
    if (near && inf > 0.04 && part !== 'upper') {
      const pts = [{ x: q.ex, y: q.ey }], N = 9, reach = Math.min(1, inf * 1.15);
      for (let i = 1; i <= N; i++) {
        const u = i / N * reach * 2;
        pts.push(u < 1 ? { x: L(q.ex, q.jx, u), y: L(q.ey, q.jy, u) } : { x: L(q.jx, q.x, u - 1), y: L(q.jy, q.y, u - 1) });
      }
      const up = [], dn = [];
      for (let i = 0; i < pts.length; i++) {
        const a0 = pts[Math.max(0, i - 1)], b0 = pts[Math.min(pts.length - 1, i + 1)], dx = b0.x - a0.x, dy = b0.y - a0.y, dl = Math.hypot(dx, dy) || 1;
        const u = i / (pts.length - 1), w = L(9, 13, g) * (1 - u * 0.55), th = i % 2 ? 9 * g + 3 * inf : 0;
        up.push(pts[i].x - dy / dl * (w + th) + dx / dl * th * 0.7, pts[i].y + dx / dl * (w + th) + dy / dl * th * 0.7);
        dn.unshift([pts[i].x + dy / dl * (w + (th ? 0 : 5 * g)), pts[i].y - dx / dl * (w + (th ? 0 : 5 * g))]);
      }
      c.globalAlpha *= C(inf * 2, 0, 1);
      poly(c, up.concat(...dn), VOID);
      c.strokeStyle = G.rgba(UV, 0.4 + 0.2 * g); c.lineWidth = 1; c.stroke();
      c.globalAlpha = 1;
    }
  }

  function pauldron(c, x, y, rot, s, K, near, m) {
    c.save(); c.translate(x, y); c.rotate(rot + K.sp * 0.55); c.scale(s, s);
    // three long lames, each torn at its edge, with one blade standing off the top
    const g = K.g;
    poly(c, [-17, 14, -21, 5, -13, -1, 11, -1, 22, 8, 18, 19, 11, 13, 4, 21, -3, 14, -10, 20], near ? MID : INK);
    if (near) edge(c, STEEL, 0.4, 0.9, [22, 8, 18, 19, 11, 13, 4, 21, -3, 14, -10, 20, -17, 14]);
    poly(c, [-18, 6, -20, -3, -10, -9, 10, -8, 21, 1, 18, 10, 9, 6, 2, 12, -6, 7], near ? PLATE : DARK);
    if (near) edge(c, STEEL, 0.5, 1, [21, 1, 18, 10, 9, 6, 2, 12, -6, 7, -18, 6]);
    poly(c, [-16, -2, -14, -11, -4, -16, 8, -14, 17, -6, 12, 1, 0, -2], near ? TRIM : PLATE);
    if (near) edge(c, STEEL, 0.8, 1.1, [-14, -11, -4, -16, 8, -14, 17, -6]);
    if (near) {
      poly(c, [-11, -11, -30 - 8 * g, -31 - 6 * g, -3, -16], TRIM);
      edge(c, STEEL, 0.7, 1, [-30 - 8 * g, -31 - 6 * g, -3, -16]);
    }
    c.restore();
  }

  function torso(c, K, m) {
    const g = K.g, T = K.T, br = m.dr.breath || 0;
    const at = (...q) => { const o = []; for (let i = 0; i < q.length; i += 2) o.push(...T(q[i], q[i + 1])); return o; };
    const back = [[0, L(-11, -15, g)], [0.2, L(-9, -14, g)], [0.45, L(-12, -17, g)], [0.7, L(-18, -22, g)], [0.92, L(-20, -23, g)], [1.04, L(-13, -15, g)]];
    const front = [[1.04, L(8, 10, g)], [0.92, L(17, 23, g)], [0.7, L(18, 32, g) + br * 0.6], [0.48, L(11, 23, g) + br * 0.4], [0.24, L(7, 8, g)], [0, L(11, 16, g)]];
    const all = [...back, ...front].flatMap(([s, d]) => T(s, d));
    poly(c, all, INK);
    // the waist: narrow lames that spread as the spine does
    for (let i = 0; i < 4; i++) {
      const s = 0.04 + i * 0.125, f = L(9 + i * 0.6, 13 + i * 2.5, g), b = L(-9, -13, g);
      poly(c, at(s, b, s + 0.12, b - 2, s + 0.1, 0, s + 0.135, f + 1.5, s + 0.02, f, s - 0.02, 1), i % 2 ? MID : DARK);
      edge(c, STEEL, 0.28, 0.9, at(s + 0.1, 0, s + 0.135, f + 1.5, s + 0.02, f));
    }
    // the breastplate: a keel down the front, broken open over the wound
    poly(c, at(0.5, L(-13, -17, g), 0.72, L(-18, -22, g), 1.02, L(-14, -16, g), 1.03, L(6, 8, g), 0.93, L(16, 22, g), 0.76, L(19, 32, g), 0.7, L(11, 18, g), 0.64, L(16, 26, g), 0.58, L(5, 9, g), 0.52, L(9, 18, g), 0.46, L(1, 2, g)), MID);
    poly(c, at(0.73, L(-2, -4, g), 1.02, L(-6, -8, g), 1.03, L(6, 8, g), 0.93, L(16, 22, g), 0.76, L(19, 32, g), 0.72, L(10, 16, g)), PLATE);
    edge(c, STEEL, 0.6, 1.1, at(1.03, L(6, 8, g), 0.93, L(16, 22, g), 0.76, L(19, 32, g)));
    edge(c, STEEL, 0.3, 0.9, at(1.02, L(-6, -8, g), 0.73, L(-2, -4, g), 0.72, L(10, 16, g)));
    // back plates, overlapping like scales: they lift apart into a ridge
    for (let i = 0; i < 6; i++) {
      const s = 0.1 + i * 0.155, d = L(-10, -14, g) - i * 1.6, o = L(5, 15, g) * (i % 2 ? 1 : 0.75);
      poly(c, at(s - 0.07, d + 5, s + 0.12, d + 4, s + 0.07, d - 2, s - 0.06 * g - 0.03, d - o), i % 2 ? PLATE : TRIM);
      edge(c, STEEL, 0.5, 0.9, at(s + 0.07, d - 2, s - 0.06 * g - 0.03, d - o));
    }
    // skirt: long torn plates off the belt
    const B = (s, d) => T(s, d);
    for (let i = 0; i < 4; i++) {
      const [bx, by] = B(0.03, -10 + i * 6.4), dx = (i - 1.5) * 5 - 9 * g, h = L(25 + (i % 2) * 8, 21, g);
      poly(c, [bx - 5, by - 3, bx + 5, by - 3, bx + 5 + dx, by + h * 0.7, bx + dx, by + h, bx - 5 + dx, by + h * 0.62], i % 2 ? MID : DARK);
      edge(c, STEEL, 0.34, 0.9, [bx + 5, by - 3, bx + 5 + dx, by + h * 0.7, bx + dx, by + h]);
    }
  }

  // The wound: the split in the breastplate, what is behind it, and the ribs of steel bent out around it.
  function wound(c, K, m, t) {
    const g = K.g, T = K.T, md = m.mend || 0; // (mend: rid of it, the split is only a split, with his own light in it)
    const open = (L(0.75, 1.5, Math.max(g, m.corrD * 0.6)) + m.spill * 0.5 + (m.dr.pull || 0) * 0.25) * (1 - 0.3 * md), col = md ? GOLD : UV, k = md ? 0.15 + 0.85 * m.eye : 1;
    const [x, y] = T(0.45, L(6, 17, g)), beat = 0.75 + 0.25 * Math.sin(t * L(3, 7, g)) * Math.sin(t * 1.7 + 1);
    c.save(); c.translate(x, y); c.rotate(K.sp + 0.12); c.scale(open, open);
    poly(c, [-5, -15, 0, -9, 6, -13, 5, -5, 10, -1, 5, 4, 7, 13, 0, 8, -4, 15, -4, 5, -9, 0, -4, -5], VOID);
    c.strokeStyle = G.rgba(col, 0.8 * beat * k); c.lineWidth = 1.2; c.stroke();
    D.glow(c, col, 1, 0, 17, 0.6 * beat * k);
    poly(c, [-1, -8, 2, -3, 5, -1, 2, 2, 1, 8, -1, 3, -4, 0, -1, -3], G.rgba(md ? GHOT : UHOT, 0.85 * beat * k));
    c.restore();
  }

  const mix = (a, b, k) => a.map((v, i) => L(v, b[i], k));
  function helm(c, K, m, t) {
    const g = K.g, jaw = K.jaw, horn = Math.max(g, C((m.corrD - 0.2) * 0.75, 0, 1));
    c.save(); c.translate(K.ex, K.ey); c.rotate(K.er); c.scale(L(0.94, 1.42, g), L(0.94, 1.42, g));
    // gorget
    // the crest: one long blade swept back from the crown, its upper edge notched
    poly(c, [2, -23, -9, -25, -15, -22, -18, -24, -33, -15, -20, -10, -13, -3, -9, -10], PLATE);
    edge(c, STEEL, 0.75, 1.1, [2, -23, -9, -25, -15, -22, -18, -24, -33, -15]);
    poly(c, [-8, -8, -25, -1, -13, 6], MID);
    edge(c, STEEL, 0.4, 0.9, [-8, -8, -25, -1]);
    // the corruption's own horn, forcing up through the crack in the crown
    if (horn > 0.03) {
      const h = horn;
      const spike = (pts, w) => { tentacle(c, pts.map(([x, y]) => ({ x: 1 + x * h, y: -16 + y * h })), w, 0.1); c.fillStyle = VOID; c.fill(); c.strokeStyle = G.rgba(UV, 0.65); c.lineWidth = 1; c.stroke(); };
      spike([[-4, -17], [-11, -23], [-19, -24], [-27, -21]], 5 * h);
      spike([[0, 3], [-4, -10], [-5, -22], [0, -34], [10, -44], [23, -50]], 10 * h + 1);
    }
    // inside the split helm
    if (jaw > 0.02) {
      poly(c, [-7, 3, 16, 1, 15, 8 + 12 * jaw, 4, 13 + 12 * jaw, -7, 14], VOID);
      D.glow(c, UV, 7, 8 + 5 * jaw, 10 + 9 * jaw, 0.55 * Math.min(1, jaw * 1.4));
    }
    // the lower half, which tears away into a jaw
    c.save(); c.translate(-6, 6); c.rotate(jaw * 0.72);
    poly(c, mix([-6, -3, 17, -9, 21, -6, 19, 5, 13, 17, 5, 12, -4, 10], [-6, -3, 21, -5, 24, -2, 18, 4, 15, 11, 5, 14, -4, 11], g), MID);
    edge(c, STEEL, 0.55, 1, mix([21, -6, 19, 5, 13, 17, 5, 12], [24, -2, 18, 4, 15, 11, 5, 14], g));
    c.strokeStyle = VOID; c.lineWidth = 1.3;
    if (g < 0.9) { c.globalAlpha = 1 - g; for (const x of [10, 13.5, 17]) D.line(c, x, -2, x - 1.6, 8); c.globalAlpha = 1; }
    if (g > 0.05) for (const x of [5, 10, 15, 20]) poly(c, [x, -4, x + 1.5, -4 - (5 + (x % 3)) * g, x + 4, -4], STEELC);
    c.restore();
    // the upper half: a hard brow over a narrow prow
    poly(c, mix([-11, 11, -13, -3, -11, -15, -4, -24, 4, -24, 10, -17, 14, -8, 16, -1, 12, 0, 8, -1, 2, 3, -4, 11], [-12, 9, -14, -3, -11, -14, -3, -21, 5, -20, 12, -13, 18, -6, 23, 0, 18, 3, 10, 2, 2, 5, -4, 10], g), PLATE);
    poly(c, mix([-4, -24, 4, -24, 10, -17, 14.5, -8, 5, -9, 1, -13], [-3, -21, 5, -20, 12, -13, 19, -6, 8, -8, 0, -12], g), TRIM);
    edge(c, STEEL, 0.85, 1.2, mix([-11, -15, -4, -24, 4, -24, 10, -17, 14, -8, 16, -1], [-11, -14, -3, -21, 5, -20, 12, -13, 18, -6, 23, 0], g).slice(2));
    if (g > 0.05) for (const x of [7, 12, 17]) poly(c, [x, 1.6, x + 2, 2 + (6 + (x % 4)) * g * Math.min(1, jaw * 3 + 0.3), x + 4, 1.4], STEELC);
    // the sight, empty except for his light
    poly(c, mix([0, -8, 14.6, -7, 15.6, -3.4, 2, -4.2], [1, -8, 19, -5, 20, -1.6, 4, -2.6], g), '#010104');
    c.restore();
  }
  const STEELC = '#8793ad';
  function helmLight(c, K, m, t) {
    const g = K.g;
    c.save(); c.translate(K.ex, K.ey); c.rotate(K.er); c.scale(L(0.94, 1.42, g), L(0.94, 1.42, g));
    const man = m.eye * (0.86 + 0.14 * Math.sin(t * 11) * Math.sin(t * 3.7));
    // the crack down the helm, and the eyes that open along it
    const cr = Math.max(g, m.corrD);
    edge(c, UV, 0.35 + 0.6 * cr, 1.2, [2, -20, -1, -15, 3, -12, -2, -7, 0, -3, -5, 2, -3, 9].slice(0, 2 * Math.max(2, Math.round(7 * Math.min(1, cr * 1.3)))));
    if (g > 0.15) {
      const k = smooth((g - 0.15) * 1.5) * (1 - 0.85 * Math.min(1, man * 1.4));
      D.glow(c, UV, 11, -5, 15, 0.5 * k);
      eye(c, 12.5, -4, 5, 0.14, k);
      eye(c, 2.5, -9.5, 3.4, 0.75, k * blink(t, 1.2));
      eye(c, -5.5, -5, 2.8, 1.1, k * blink(t, 4.4));
    }
    // the man, behind his visor. When he shows through the beast (truly down), it is over its eyes and brighter
    if (man > 0.03) {
      D.glow(c, GOLD, 11, -5.4, L(11, 26, g), L(0.6, 0.95, g) * man);
      poly(c, [6, -6.8, 15, -6.4, 14.4, -4.8, 7.5, -5.2].map((v, i) => (i % 2 ? -5.8 + (v + 5.8) * L(1, 1.9, g) : 10.6 + (v - 10.6) * L(1, 1.35, g))), G.rgba(GHOT, man));
    }
    c.restore();
  }
  const blink = (t, s) => { const q = (t * 0.37 + s) % 1; return q < 0.05 ? Math.abs(q - 0.025) / 0.025 : 1; };

  // The vigil candles: each stands on an iron arm bent out of his back plates, in a cup that hangs level
  // however he moves. [along the spine, out from the back, up, how much candle is left]
  const CANDLES = [[0.28, 29, 0, 15], [0.42, 47, 8, 22], [0.58, 29, 19, 13], [0.74, 49, 36, 14], [0.93, 25, 37, 23]];
  function cup(K, i) {
    const [s, out, up, h] = CANDLES[i], g = K.g, [x, y] = K.T(s, L(-9, -14, g)), o = out * L(0.86, 0.95, g);
    return { x0: x, y0: y, x: x - K.nx * o, y: y - K.ny * o - up * L(1, 0.35, g), h };
  }
  // where its flame is, for what a move does to it
  const wick = (K, i) => { const q = cup(K, i); return [q.x, q.y - q.h - 5]; };
  function candles(c, K, m, lights) {
    const t = m.t, g = K.g;
    for (let i = 0; i < COUNT; i++) {
      const n = m.candles[i], q = cup(K, i), tilt = (n.rot || 0) * 1.3;
      if (!lights) {
        // the arm, hooked up into its cup
        const mx = L(q.x0, q.x, 0.62), my = Math.max(q.y0, q.y) + 5 * (1 - g);
        c.beginPath(); c.moveTo(q.x0, q.y0 - 5); c.quadraticCurveTo(mx, my - 2, q.x - 2, q.y); c.lineTo(q.x + 2.4, q.y); c.quadraticCurveTo(mx + 2, my + 5, q.x0, q.y0 + 5); c.closePath();
        c.fillStyle = TRIM; c.fill(); c.strokeStyle = G.rgba(STEEL, 0.4); c.lineWidth = 0.8; c.stroke();
      }
      c.save(); c.translate(q.x, q.y); c.rotate(tilt);
      const w = 3.7, h = q.h;
      if (!lights) {
        poly(c, [-8, -2, 8, -2, 5, 2, 1, 3, 0, 7, -1, 3, -5, 2], PLATE);
        edge(c, STEEL, 0.5, 0.9, [-8, -2, 8, -2]);
        const warm = n.lit, wax = 'rgb(' + [L(92, 190, warm), L(88, 165, warm), L(100, 122, warm)].map(Math.round).join(',') + ')';
        // the candle, melted unevenly, with runs of wax over the edge of the cup
        poly(c, [-w - 1, -1, -w, -h * 0.6, -w + 0.5, -h + 1, -1, -h - 1, w - 1, -h + 2, w, -h * 0.5, w + 1.2, -1, w + 1, 6 + (i % 2) * 4, w - 0.6, 1, -0.6, 1, -1.6, 9 - (i % 3) * 2, -2.8, 1, -w - 0.4, 5, -w - 1.4, 0], wax);
        poly(c, [0.6, -1, 1.2, -h, w - 1, -h + 2, w, -h * 0.5, w + 1, -1], 'rgba(20,16,28,0.42)');
        c.strokeStyle = INK; c.lineWidth = 1; D.line(c, 0, -h, 0.4, -h - 3);
      } else {
        // a flame leans back from the way he moves, whichever way his cup is tipped
        const gut = n.shake > 0.1 ? 0.5 + 0.5 * Math.sin(t * 41 + i) * Math.sin(t * 17) : 1;
        c.translate(0.4, -h - 2); c.rotate(-tilt - C((m.dr.wind || 0), -0.9, 0.9) + 0.07 * Math.sin(t * 6 + i * 2));
        const tear = (fw, fh) => { c.beginPath(); c.moveTo(0, 1.5); c.bezierCurveTo(-fw * 1.3, 0, -fw, -fh * 0.5, Math.sin(t * 9 + i) * 0.8, -fh); c.bezierCurveTo(fw, -fh * 0.5, fw * 1.3, 0, 0, 1.5); c.closePath(); };
        if (n.lit > 0.03) {
          const k = n.lit * gut * (1 - n.away), fh = (12 + 1.6 * Math.sin(t * 8 + i * 1.9)) * (0.35 + 0.65 * k) * (1 - 0.72 * n.dip + 0.5 * (n.flare || 0));
          D.glow(c, GOLD, 0, -5, 25, 0.5 * k);
          tear(3.5, fh); c.fillStyle = G.rgba(GOLD, 0.95 * Math.min(1, k * 2)); c.fill();
          tear(1.7, fh * 0.6); c.fillStyle = G.rgba(GHOT, 0.95 * k); c.fill();
        } else {
          // and once he has given in they burn again, black
          const k = smooth((m.grow - 0.35 - i * 0.07) * 4) * (1 - n.away);
          if (k > 0.02) {
            D.glow(c, UV, 0, -7, 19, 0.3 * k);
            tear(5, (19 + 3 * Math.sin(t * 8 + i * 1.9)) * k); c.fillStyle = VOID; c.fill();
            c.strokeStyle = G.rgba(UV, 0.95 * k); c.lineWidth = 1.2; c.stroke();
          }
        }
      }
      c.restore();
    }
  }

  // ------------------------------------------------------------------ putting it together
  // Layers are kept at a size rounded up, and only ever grow: the view's zoom changes all through a fight.
  const layers = {};
  function layer(name, w, h) {
    let c = layers[name];
    if (!c) c = layers[name] = document.createElement('canvas');
    if (c.width < w || c.height < h) { c.width = Math.max(c.width, Math.ceil(w / 128) * 128); c.height = Math.max(c.height, Math.ceil(h / 128) * 128); }
    const x = c.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, c.width, c.height);
    return c;
  }
  const REACH = 470, ABOVE = 480, BELOW = 120; // how much round his feet can have anything of him in it

  function ground(c, m) {
    const K = m.K, g = K.g, amount = Math.max(m.corrD * 0.75, g) + m.spill * 0.6, t = m.t;
    const cx = m.x + (K.hx + K.cx) / 2 * m.turn, air = C(1 - (FLOOR - m.y) / 300, 0.15, 1);
    c.fillStyle = 'rgba(0,0,0,' + 0.5 * air + ')';
    c.beginPath(); c.ellipse(cx, FLOOR + 3, L(50, 98, g) * air, 8 * air, 0, 0, TAU); c.fill();
    // the pool that follows him: its edge creeps, and reaches
    const w = (26 + 112 * amount) * air, N = 46;
    c.beginPath();
    for (let i = 0; i <= N; i++) {
      const a = i / N * TAU, f = Math.pow(Math.max(0, Math.sin(a * 5 + t * 0.4) * Math.sin(a * 3 - t * 0.27)), 2) * 0.5;
      const R = 1 + f + 0.06 * Math.sin(a * 7 - t);
      const x = cx + Math.cos(a) * w * R, y = FLOOR + 4 + Math.sin(a) * 6 * R;
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.closePath(); c.fillStyle = 'rgba(3,2,8,0.92)'; c.fill();
    c.strokeStyle = G.rgba(UV, 0.2 + 0.3 * amount * air); c.lineWidth = 1; c.stroke();
    for (const s of m.splats) {
      const k = 1 - s.t / 2.2;
      c.fillStyle = 'rgba(3,2,8,' + 0.9 * k + ')'; c.beginPath(); c.ellipse(s.x, FLOOR + 2, s.w * (1.4 - 0.4 * k), 1.8, 0, 0, TAU); c.fill();
      c.strokeStyle = G.rgba(UV, 0.5 * Math.pow(k, 9)); c.lineWidth = 0.8; c.stroke();
    }
  }

  function cut(c, m) {
    const q = m.trail;
    if (q.length < 3) return;
    for (let i = 1; i < q.length; i++) {
      const a = q[i - 1], b = q[i], k = 1 - b.t / 0.16, u = L(0.75, 0.1, k), g = b.g;
      if (Math.hypot(a.tx - b.tx, a.ty - b.ty) > 260) continue;
      const ax = L(a.tx, a.hx, 1 - u), ay = L(a.ty, a.hy, 1 - u), bx = L(b.tx, b.hx, 1 - u), by = L(b.ty, b.hy, 1 - u);
      c.fillStyle = 'rgba(' + (g > 0.5 ? '8,3,22' : '12,14,24') + ',' + 0.82 * k + ')';
      c.beginPath(); c.moveTo(a.tx, a.ty); c.lineTo(b.tx, b.ty); c.lineTo(bx, by); c.lineTo(ax, ay); c.closePath(); c.fill();
    }
    c.lineCap = 'round';
    for (let i = 1; i < q.length; i++) {
      const a = q[i - 1], b = q[i], k = 1 - b.t / 0.16;
      if (Math.hypot(a.tx - b.tx, a.ty - b.ty) > 260) continue;
      c.strokeStyle = G.rgba(b.g > 0.5 ? UV : GOLD, 0.9 * k); c.lineWidth = 0.6 + L(2.2, 4.4, b.g) * k; D.line(c, a.tx, a.ty, b.tx, b.ty);
      c.strokeStyle = G.rgba(b.g > 0.5 ? UHOT : GHOT, 0.85 * k); c.lineWidth = 0.5 + 1.2 * k; D.line(c, a.tx, a.ty, b.tx, b.ty);
    }
  }

  function body(c, m) {
    const K = m.K, g = K.g, t = m.t, amount = Math.max(m.corrD, g);
    c.lineJoin = 'round'; c.lineCap = 'round';
    // cloth, in world space
    m.tails.forEach((ch, i) => {
      if (!ch) return;
      D.ribbon(c, ch, 17 - i * 2, 22 - i * 3, 9);
      c.fillStyle = i === 2 ? '#0b0a13' : '#07070e'; c.fill();
      c.strokeStyle = G.rgba(STEEL, 0.16); c.lineWidth = 1; c.stroke();
    });
    c.save();
    place(c, m);
    // what is loose behind him: tendrils, then the candles in front of them
    m.tend.forEach((q, i) => {
      if (!q.st.a) return;
      const need = (i * 4 % 9) / 9, k = C((amount - need * 0.75) * 2.4, 0, 1) * (0.35 + 0.65 * amount) * (1 + m.spill * 0.5 + m.wide * 0.5);
      if (k < 0.04) return;
      const seg = L(7, 16, g) * q.len * k * 1.15, pts = [{ x: q.x, y: q.y }];
      for (const a of q.st.a) { const e = pts[pts.length - 1]; pts.push({ x: e.x + Math.cos(a) * seg, y: Math.min(FLOOR - m.y - 3, e.y + Math.sin(a) * seg) }); }
      tentacle(c, pts, L(8, 15, g) * (0.5 + 0.5 * k), 0.25);
      c.fillStyle = VOID; c.fill();
      c.strokeStyle = G.rgba(UV, 0.42); c.lineWidth = 1; c.stroke();
    });
    candles(c, K, m, false);
    c.restore();
  }
  function front(c, m) {
    const K = m.K, g = K.g, t = m.t, amount = Math.max(m.corrD, g);
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.save();
    place(c, m);
    // flames of the stuff along his back
    const nF = 11;
    for (let i = 0; i < nF; i++) {
      const s = 0.06 + i / nF, [x, y] = K.T(s, L(-12, -19, g)), big = Math.sin(Math.PI * C(s, 0, 1)) * 0.7 + 0.4;
      const h = (4 + 34 * big * amount * amount) * (0.7 + 0.3 * Math.sin(t * 7 + i * 1.7)) * (i % 2 ? 0.65 : 1);
      flame(c, x, y, -Math.PI / 2 - 0.55 + Math.sin(t * 3.1 + i) * 0.2, h, 7 + 8 * big * amount, i, t, amount);
    }
    leg(c, K, K.legF, false);
    arm(c, K, K.armF, false, m, K.armF.clutch > 0.4 ? 'upper' : '');
    { const [x, y] = K.T(0.96, L(-10, -6, g)); pauldron(c, x, y, -(m.dr.prN || 0), 0.7, K, false, m); }
    // the neck: a collar of steel, or a long throat
    c.fillStyle = g > 0.4 ? VOID : INK;
    D.limb(c, K.nbx, K.nby, L(K.nbx, K.ex, 0.85), L(K.nby, K.ey, 0.85), L(18, 30, g), L(14, 19, g)); c.fill();
    if (g > 0.1) for (let i = 0; i < 4; i++) {
      const u = 0.1 + i * 0.24, x = L(K.nbx, K.ex, u), y = L(K.nby, K.ey, u), a = Math.atan2(K.ey - K.nby, K.ex - K.nbx) - Math.PI / 2;
      flame(c, x + Math.cos(a) * 9, y + Math.sin(a) * 9, a - 0.7, (18 + 7 * Math.sin(t * 6 + i)) * g, 12, i + 20, t, g);
    }
    torso(c, K, m);
    leg(c, K, K.legN, true);
    wound(c, K, m, t);
    { const [x, y] = K.T(1.0, 0); c.save(); c.translate(x, y); c.rotate(K.sp); poly(c, [-15, 5, -17, -6, -8, -11, 9, -10, 16, -3, 13, 7, 4, 2, -5, 6], PLATE); edge(c, STEEL, 0.6, 1, [-17, -6, -8, -11, 9, -10, 16, -3]); c.restore(); }
    helm(c, K, m, t);
    if (K.armF.clutch > 0.4) arm(c, K, K.armF, false, m, 'lower');
    sword(c, K, m);
    arm(c, K, K.armN, true, m, '');
    pauldron(c, K.armN.x - 1, K.armN.y - 1 + (m.dr.pdN || 0), m.dr.prN || 0, L(0.84, 1.08, g), K, true, m);
    c.restore();
    // strands of ichor, in front of him
    m.strands.forEach((s) => {
      if (!s.pts || s.k < 0.05) return;
      // thick where it leaves him, a thread in the middle, and fat again where the drop is gathering
      const n = s.pts.length, up = [], dn = [];
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), root = Math.pow(1 - u, 3) * 4.2, drop = Math.exp(-Math.pow((u - 0.9) / 0.13, 2)) * (0.9 + 2.3 * s.full);
        const w = (0.75 + root + drop) * s.k;
        up.push([s.pts[i].x - w, s.pts[i].y]); dn.push([s.pts[i].x + w, s.pts[i].y]);
      }
      const e = s.pts[n - 1], dr = (1 + 2.3 * s.full) * s.k;
      c.beginPath(); c.moveTo(up[0][0], up[0][1] - 2);
      for (let i = 1; i < n - 1; i++) c.quadraticCurveTo(up[i][0], up[i][1], (up[i][0] + up[i + 1][0]) / 2, (up[i][1] + up[i + 1][1]) / 2);
      c.quadraticCurveTo(e.x - dr, e.y + dr * 1.7, e.x, e.y + dr * 1.8);
      c.quadraticCurveTo(e.x + dr, e.y + dr * 1.7, dn[n - 2][0], dn[n - 2][1]);
      for (let i = n - 2; i > 0; i--) c.quadraticCurveTo(dn[i][0], dn[i][1], (dn[i][0] + dn[i - 1][0]) / 2, (dn[i][1] + dn[i - 1][1]) / 2);
      c.lineTo(dn[0][0], dn[0][1] - 2); c.closePath();
      c.fillStyle = VOID; c.fill();
      // lit down one side only, so it reads as wet
      c.strokeStyle = G.rgba(UV, 0.6); c.lineWidth = 0.8; c.beginPath(); c.moveTo(dn[1][0], dn[1][1]);
      for (let i = 2; i < n; i++) c.lineTo(dn[i][0], dn[i][1]);
      c.stroke();
      c.fillStyle = G.rgba(UHOT, 0.75 * s.full); c.beginPath(); c.arc(e.x + dr * 0.3, e.y + dr * 0.3, 0.55 + 0.3 * s.full, 0, TAU); c.fill();
    });
  }

  // Drops in the air: drawn after the edge light, which would put a ring round each.
  function drops(c, m) {
    for (const d of m.drops) {
      c.beginPath(); c.ellipse(d.x, d.y, d.r * 0.8, d.r * 1.5, Math.atan2(d.vy, d.vx) - Math.PI / 2, 0, TAU);
      c.fillStyle = VOID; c.fill();
      if (d.r > 3) { c.fillStyle = G.rgba(UV, 0.9); c.beginPath(); c.arc(d.x - d.r * 0.25, d.y - d.r * 0.4, d.r * 0.2, 0, TAU); c.fill(); }
    }
  }

  // Spears of ichor out of the wound: they strike on their own, whether he means them to or not.
  const lashRoot = (K, l) => (l.s == null ? [K.wx, K.wy] : K.T(l.s, -10));
  // how far out one is, 0 to 1: out in an instant, held, and drawn back in
  const lashOut = (l) => { const u = l.t / l.life; return u < 0 ? 0 : u < 0.16 ? G.ease.outCubic(u / 0.16) : u < 0.5 ? 1 : Math.max(0, 1 - G.ease.inQuad(Math.min(1, (u - 0.5) / 0.5))); };
  function lashes(c, m) {
    const K = m.K;
    for (const l of m.lashes) {
      const u = l.t / l.life, k = u < 0.16 ? G.ease.outCubic(u / 0.16) : u < 0.5 ? 1 : 1 - G.ease.inQuad((u - 0.5) / 0.5);
      if (l.t < 0) continue;
      const pts = [], N = 10, a = l.ang, n = a + Math.PI / 2, [rx, ry] = lashRoot(K, l);
      for (let i = 0; i <= N; i++) {
        const q = i / N, s = Math.sin(q * 5 + l.seed + m.t * 5) * l.len * 0.06 * (1 - k * 0.6) * q + Math.sin(q * Math.PI) * l.bow;
        pts.push({ x: rx + Math.cos(a) * q * l.len * k + Math.cos(n) * s, y: ry + Math.sin(a) * q * l.len * k + Math.sin(n) * s });
      }
      tentacle(c, pts, l.w, 0.15); c.fillStyle = VOID; c.fill();
      c.strokeStyle = G.rgba(UV, 0.9); c.lineWidth = 1.4; c.stroke();
    }
    // one mass where they leave him, so their roots do not show as cut ends
    if (m.lashes.some((l) => l.s == null && l.t >= 0)) { c.fillStyle = VOID; c.beginPath(); c.arc(K.wx, K.wy, 12, 0, TAU); c.fill(); wound(c, K, m, m.t); }
  }

  function draw(ctx, m, o) {
    o = o || {};
    if (!m.K) solve(m);
    const K = m.K, g = K.g, t = m.t, t0 = ctx.getTransform(), al = ctx.globalAlpha;
    const W = Math.ceil(REACH * 2 * t0.a), H = Math.ceil((ABOVE + BELOW) * t0.d);
    const ox = Math.floor((m.x - REACH) * t0.a + t0.e), oy = Math.floor((m.y - ABOVE) * t0.d + t0.f);
    const tf = [t0.a, 0, 0, t0.d, t0.e - ox, t0.f - oy];
    cut(ctx, m);
    const lay = layer('body', W, H), lc = lay.getContext('2d');
    lc.setTransform(...tf); body(lc, m);
    const fr = layer('front', W, H), fc = fr.getContext('2d');
    fc.setTransform(...tf); front(fc, m);
    lc.setTransform(1, 0, 0, 1, 0, 0); lc.drawImage(fr, 0, 0);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(lay, ox, oy);
    // light catching his edges: cold from above and behind, violet from the pool below. Each is his own
    // shape with the same shape cut out of it a little way off, so only that side is left.
    const s = t0.a;
    for (const [dx, dy, col, a] of [[1.5, 1.9, STEEL, 0.55 - 0.15 * g], [-0.8, -1.7, UV, 0.28 + 0.4 * Math.max(g, m.corrD)]]) {
      const rim = layer('rim', W, H), rc = rim.getContext('2d');
      rc.globalCompositeOperation = 'source-over'; rc.drawImage(lay, 0, 0);
      rc.globalCompositeOperation = 'destination-out'; rc.drawImage(lay, dx * s, dy * s);
      rc.globalCompositeOperation = 'source-in'; rc.fillStyle = G.rgba(col, 1); rc.fillRect(0, 0, rim.width, rim.height);
      rc.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = a * al; ctx.drawImage(rim, ox, oy);
    }
    ctx.restore();
    // the flames, less whatever of him is in front of them
    const fl = layer('flames', W, H), xc = fl.getContext('2d');
    xc.setTransform(...tf); xc.save(); place(xc, m); xc.lineJoin = 'round'; candles(xc, K, m, true); xc.restore();
    xc.setTransform(1, 0, 0, 1, 0, 0); xc.globalCompositeOperation = 'destination-out'; xc.drawImage(fr, 0, 0); xc.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(fl, ox, oy); ctx.restore();
    drops(ctx, m);
    ctx.save();
    place(ctx, m); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    lashes(ctx, m);
    swordLight(ctx, K, m);
    helmLight(ctx, K, m, t);
    // eyes opening in the growth on his back and shoulder
    if (g > 0.5) {
      const k = smooth((g - 0.5) * 2);
      [[0.8, -15, 4, 0.2, 0.3], [0.62, -13, 3, 0.9, 2.2], [0.88, -6, 2.6, 0.5, 5.1]].forEach(([s2, d, r, rot, ph]) => {
        const [x, y] = K.T(s2, d); eye(ctx, x, y, r, rot, k * blink(t, ph));
      });
    }
    if (m.b && m.b.flash > 0) { const [x, y] = K.T(0.6, 0); D.glow(ctx, '255,255,255', x, y, L(84, 120, g), m.b.flash * 0.3); }
    ctx.restore();
  }

  G.vigil = { lashRoot, lashOut, ground, cup, wick, KEYS, IX, BLADE, GOLD, GHOT, UV, UHOT, STEEL, VOID, make: () => { const m = make(); m.drops = []; m.splats = []; return m; }, setPose, solve, step, draw, tentacle, smooth };
})();
