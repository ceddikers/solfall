// Solfall - the costumes as whole skins (v3.5): what they share. Each costume's own file adds it with
// G.looks.add(id, {...}): looks-vesper.js, looks-aster.js, looks-lune.js, looks-eos.js.
// As with the corrupted skins (skins.js) this is only the look and the sound. Nothing here reads or changes damage,
// reach, timing or the dice. Math.random and hash() only, never G.rng.
//
// Where the game asks: G.looks.at(hero) is what draws them: G.skins for a corrupted skin, a costume's own record, or
// an empty one. Each piece is used if it is there (at(h).cut && ...), and the plain one is drawn if not. Both kinds
// answer to the same names.
//
// A costume need only say how it paints a band: a stroke along a line, with a width at each point of it. The cuts,
// thrusts, crescents, rings, lances and slits below are made of that, over the same ground as the plain ones. Solid
// shapes are kept (G.skins.keep), so the bosses' warnings are drawn again over them.
'use strict';
(function () {
  const LK = G.looks = {}, SK = G.skins, NONE = {};
  const TAU = Math.PI * 2, L = (a, b, k) => a + (b - a) * k;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hash = (n) => { const s = Math.sin(n * 91.7 + 4.3) * 43758.5453; return s - Math.floor(s); };
  LK.all = {};
  LK.of = (h) => (h && h.costume && LK.all[h.costume.id]) || null;
  LK.at = (h) => (SK.on(h) ? SK : LK.of(h) || NONE);
  // what forms.js and kyudo.js are told: true in a corrupted skin, a costume's record, or false
  LK.tone = (h) => SK.on(h) || LK.of(h) || false;

  // ------------------------------------------------------------------ drawing
  const path = (pts) => { const p = new Path2D(); for (let i = 0; i < pts.length; i += 2) { if (i) p.lineTo(pts[i], pts[i + 1]); else p.moveTo(pts[i], pts[i + 1]); } p.closePath(); return p; };
  const line = (ctx, pts) => { ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) { if (i) ctx.lineTo(pts[i], pts[i + 1]); else ctx.moveTo(pts[i], pts[i + 1]); } ctx.stroke(); };
  function glow(ctx, col, x, y, r, a) {
    const g = ctx.globalAlpha, o = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = g * a;
    ctx.drawImage(G.fx.glow(col), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = g; ctx.globalCompositeOperation = o;
  }
  // A solid shape: filled, edged (edge: 'r,g,b', or none) and kept. p: a Path2D or a list of points.
  function solid(ctx, p, fill, a, edge, w) {
    if (Array.isArray(p)) p = path(p);
    const g = ctx.globalAlpha;
    a = Math.min(1, a == null ? 1 : a);
    if (!(a * g > 0.01)) return;
    ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round';
    ctx.fillStyle = fill; ctx.globalAlpha = g * a; ctx.fill(p);
    if (edge) { ctx.strokeStyle = G.rgba(edge, 1); ctx.lineWidth = w || 1; ctx.stroke(p); }
    ctx.globalAlpha = g;
    SK.keep(ctx, p, a);
  }
  // The outline of a band. pts: [{ x, y, w }], w half its width there. up, dn (u, i): how much of it each side takes.
  function outline(pts, up, dn) {
    const n = pts.length, A = [], B = [];
    for (let i = 0; i < n; i++) {
      const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, u = i / (n - 1);
      const a = pts[i].w * (up ? up(u, i) : 1), b = pts[i].w * (dn ? dn(u, i) : 1);
      A.push(pts[i].x + dy / d * a, pts[i].y - dx / d * a);
      B.unshift(pts[i].x - dy / d * b, pts[i].y + dx / d * b);
    }
    return { all: A.concat(B), up: A, dn: B };
  }
  // the place u of the way along: x, y, its half-width, and the way the band goes there (tx, ty) and out from it (nx, ny)
  function along(pts, u) {
    const f = G.clamp(u, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i, a = pts[i], b = pts[i + 1];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    return { x: L(a.x, b.x, k), y: L(a.y, b.y, k), w: L(a.w, b.w, k), tx: dx / d, ty: dy / d, nx: dy / d, ny: -dx / d };
  }
  // n points of the middle line, as a list for line()
  const mid = (pts, u0, u1, n) => { const o = []; for (let i = 0; i <= n; i++) { const p = along(pts, L(u0, u1, i / n)); o.push(p.x, p.y); } return o; };
  Object.assign(LK, { path, line, glow, solid, outline, along, mid, hash, rnd, L });
  LK.GOLD = '255,214,140';
  // an afterimage is being drawn: nothing on it glows
  LK.faint = () => !!SK.faint;
  LK.eyes = function (ctx, h, x, y, s) {
    if (LK.faint()) return;
    glow(ctx, h.col, x + 2.6 * s, y, 8 * s, 0.9);
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = G.rgba(h.hot, 1);
    ctx.fill(path([x, y - 1.3 * s, x + 2.9 * s, y, x + 0.3 * s, y + 0.9 * s]));
    ctx.fill(path([x + 3.9 * s, y - 0.2 * s, x + 6 * s, y - 1.5 * s, x + 5.7 * s, y + 0.7 * s]));
  };

  // ------------------------------------------------------------------ what is made of bands
  // band(ctx, pts, o). o: { a: how solid, k: how far through (0 to 1), heavy, seed, kind: 'cut', 'thrust', 'wave', 'ring',
  // 'streak' or 'slit', col and hot: its light }
  const MADE = {
    cut: (T) => function (ctx, o) {
      if (Math.abs(o.a1 - o.a0) < 0.02) return;
      const pts = [], N = 18, flip = o.a1 < o.a0;
      for (let i = 0; i <= N; i++) {
        const q = i / N, an = L(o.a0, o.a1, q), w = o.w * Math.pow(Math.max(0, Math.sin(Math.PI * q)), 0.7) * (0.35 + 0.65 * q);
        pts.push({ x: o.cx + Math.cos(an) * o.R, y: o.cy + Math.sin(an) * o.R, w: w * 0.5 });
      }
      T.band(ctx, pts, { a: Math.min(1, o.alpha * 1.35), k: o.k, heavy: o.heavy, seed: o.seed, kind: 'cut', flip });
      if (o.heavy) { // the gold of a finisher, as the plain cut has it: it is something to read
        ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'round';
        ctx.strokeStyle = G.rgba(LK.GOLD, Math.min(1, 1.2 * o.alpha)); ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(o.cx, o.cy, o.R - 4, L(o.a0, o.a1, 0.14), L(o.a0, o.a1, 0.94), flip); ctx.stroke();
      }
    },
    thrust: (T) => function (ctx, x, y, len, hh, alpha, heavy, seed) {
      const pts = [];
      for (let i = 0; i <= 10; i++) { const q = i / 10; pts.push({ x: x + len * q, y, w: hh * (1 - q) }); }
      T.band(ctx, pts, { a: Math.min(1, alpha * 1.35), k: 1 - alpha, heavy, seed, kind: 'thrust' });
      if (heavy) { ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = G.rgba(LK.GOLD, alpha); ctx.lineWidth = 2; line(ctx, [x + 6, y, x + len * 0.96, y]); }
    },
    wave: (T) => function (ctx, k, seed, col, hot) {
      const pts = [];
      for (let i = 0; i <= 14; i++) { const q = i / 14, an = L(-0.95, 0.95, q); pts.push({ x: -26 + Math.cos(an) * 44, y: Math.sin(an) * 44, w: 8 * Math.pow(Math.max(0, Math.sin(Math.PI * q)), 0.6) }); }
      T.band(ctx, pts, { a: k, k: 1 - k, seed, kind: 'wave', col, hot });
    },
    ring: (T) => function (ctx, r, prog, alpha, col, hot, grow) {
      const pts = [], sw = r.sweep * prog, rx = r.rx * grow, ry = r.ry * grow;
      for (let i = 0; i <= 26; i++) {
        const u = i / 26, tp = Math.pow(u, 0.7) * Math.min(1, (1 - u) * 7), an = r.a0 + r.dir * sw * u;
        pts.push({ x: Math.cos(an) * rx, y: Math.sin(an) * ry, w: r.w * tp });
      }
      ctx.save(); ctx.rotate(r.tilt);
      T.band(ctx, pts, { a: alpha, k: 1 - alpha, seed: r.tilt * 9, kind: 'ring', col, hot, flip: r.dir < 0 });
      ctx.restore();
      ctx.globalCompositeOperation = 'lighter';
    },
  };
  // Vesper's lance, for a costume that has a spear(ctx, len, a, gold): its point at (0, 0), its shaft back along -x
  const LANCE = {
    lance: (T) => function (ctx, x, y, tx, ty, ang) {
      const len = Math.max(30, Math.hypot(x - tx, y - ty)), pts = [];
      for (let i = 0; i <= 8; i++) pts.push({ x: -len * (1.5 - 1.4 * i / 8), y: 0, w: 6 * (i / 8) });
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      T.band(ctx, pts, { a: 0.75, k: 0, seed: 3, kind: 'streak' });
      T.spear(ctx, len, 1);
      ctx.restore();
    },
    // planted: its thread back to her hand, and its charges, stay as they were (they are something to read)
    pinned: (T) => function (ctx, p, hx, hy, k, full, flying) {
      const col = full ? LK.GOLD : G.player.hero.col, hot = full ? LK.GOLD : G.player.hero.hot;
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.lineCap = 'round';
      ctx.strokeStyle = G.rgba(col, (flying ? 0.9 : 0.3 + 0.06 * p.n) * k); ctx.lineWidth = flying ? 3 : 1.4; line(ctx, [hx, hy, p.wx, p.wy]);
      ctx.save(); ctx.translate(p.wx, p.wy); ctx.rotate(p.ang);
      T.spear(ctx, 40, k, full);
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = G.rgba(hot, k);
      for (let i = 0; i < p.n; i++) { ctx.beginPath(); ctx.arc(-12 - i * 6, -8 - 1.5 * Math.sin(G.t * 8 + i), 2.1, 0, TAU); ctx.fill(); }
      ctx.restore();
      glow(ctx, col, p.wx, p.wy, 20 + 4 * p.n, 0.5 * k);
    },
    javelin: (T) => function (ctx, len, k) {
      ctx.save(); ctx.translate(len * 0.55, 0); ctx.scale(0.7, 0.7); T.spear(ctx, len * 1.4, k); ctx.restore();
    },
  };
  // One costume. What is made of bands is filled in where it does not have its own.
  LK.add = function (id, T) {
    T.id = id;
    for (const k in MADE) if (!T[k]) T[k] = MADE[k](T);
    if (T.spear) for (const k in LANCE) if (!T[k]) T[k] = LANCE[k](T);
    LK.all[id] = T;
    return T;
  };

  // ------------------------------------------------------------------ slits: cuts that stay in the air
  // { x, y, ang, len, w, life }. One with hold hangs until LK.split() opens them all, one after the next. (A costume
  // can paint its own: slit(ctx, r, o), in the slit's own frame, o: { hl, w, a, lit: 1 as it opens, falling to 0 }.)
  LK.slits = []; LK.marks = []; LK.scenes = [];
  LK.clear = () => { LK.slits.length = 0; LK.marks.length = 0; LK.scenes.length = 0; };
  LK.slit = function (T, x, y, ang, len, w, o) {
    if (LK.slits.length > 34) LK.slits.shift();
    LK.slits.push(Object.assign({ T, x, y, ang, len, w, t0: G.t, life: 0.34, seed: rnd(0, 99) }, o || {}));
  };
  LK.split = function (gap) { LK.slits.forEach((r, i) => { if (r.hold) { r.hold = false; r.open = G.t + i * (gap == null ? 0.012 : gap); } }); };
  // { kind, x, y, life, and its own }, painted by T.marks[kind](ctx, m, q: how far through, age in seconds)
  LK.mark = function (T, kind, x, y, o) {
    if (!T.marks || !T.marks[kind]) return;
    if (LK.marks.length > 30) LK.marks.shift();
    LK.marks.push(Object.assign({ T, kind, x, y, t0: G.t, life: 0.5, seed: rnd(0, 99) }, o));
  };
  // A picture behind everything that fights (flow.js drawVeil: behind the bosses and every warning), for an
  // ultimate. draw(ctx, age, m); it goes after life seconds, or at LK.endScenes(). fade: how long it takes to go.
  LK.scene = function (life, draw, o) { const m = Object.assign({ life, draw, t0: G.t, fade: 0.3 }, o || {}); LK.scenes.push(m); return m; };
  LK.drawBack = function (ctx) {
    for (let i = LK.scenes.length - 1; i >= 0; i--) { const m = LK.scenes[i], age = G.t - m.t0; if (age < 0 || age >= m.life) LK.scenes.splice(i, 1); }
    for (const m of LK.scenes) {
      const age = G.t - m.t0;
      ctx.save(); ctx.globalAlpha *= Math.min(1, (m.life - age) / m.fade); m.draw(ctx, age, m); ctx.restore();
    }
  };
  LK.draw = function (ctx) {
    const R = LK.slits, M = LK.marks;
    for (let i = M.length - 1; i >= 0; i--) { const age = G.t - M[i].t0; if (age < 0 || age >= M[i].life) M.splice(i, 1); }
    for (const m of M) { ctx.save(); m.T.marks[m.kind](ctx, m, (G.t - m.t0) / m.life, G.t - m.t0); ctx.restore(); }
    for (let i = R.length - 1; i >= 0; i--) {
      const r = R[i], age = G.t - r.t0, op = r.open != null ? G.t - r.open : -1;
      if (age < 0 || age > 6 || (r.open != null ? op > 0.42 : !r.hold && age > r.life)) R.splice(i, 1);
    }
    for (const r of R) {
      const age = G.t - r.t0, op = r.open != null ? G.t - r.open : -1, grow = G.ease.outCubic(Math.min(1, age / 0.09));
      let w, a = 1, lit = 0;
      if (op >= 0) { const q = Math.min(1, op / 0.42); w = r.w * (q < 0.25 ? L(0.5, 1.2, q / 0.25) : 1.2 * (1 - (q - 0.25) / 0.75)); lit = 1 - q; a = Math.min(1, (1 - q) * 3); }
      else if (r.hold || r.open != null) w = r.w * 0.42;
      else { const q = age / r.life; w = r.w * 0.8 * (1 - q * q); a = Math.min(1, (1 - q) * 2.5); }
      const hl = r.len * grow / 2;
      ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.ang);
      if (r.T.slit) r.T.slit(ctx, r, { hl, w, a, lit, age });
      else {
        const pts = [];
        for (let i = 0; i <= 14; i++) { const q = i / 14; pts.push({ x: L(-hl, hl, q), y: 0, w: w * 0.5 * Math.pow(Math.sin(Math.PI * q), 1.1) }); }
        r.T.band(ctx, pts, { a, k: op >= 0 ? 1 - lit : r.hold || r.open != null ? 0 : age / r.life, heavy: r.gold && lit > 0, seed: r.seed, kind: 'slit', held: !!(r.hold || (r.open != null && op < 0)) });
        if (r.gold && lit) { ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = G.rgba(LK.GOLD, lit); ctx.lineWidth = 1 + 1.6 * lit; line(ctx, [-hl, 0, hl, 0]); }
      }
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  };

  // ------------------------------------------------------------------ sound
  // The hero's own sound as it is, with a quiet layer of the costume's over it. Only the sounds a costume names (T.snd)
  // have one. Hits, hurts, guards, perfect dodges and the rest of what a player listens for are never touched.
  LK.layer = (h, name) => { const T = LK.of(h); return (T && T.snd && T.snd[name]) || null; };
})();
