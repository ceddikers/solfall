// Solfall - the corrupted skins (v3.3b): what Oren's dark makes of each hero. Only the look and the sound.
// A costume with skin: 'vigil' is drawn and heard through this file, at the places player.js and flow.js ask
// (G.skins.on(hero)). Nothing here reads or changes damage, reach, timing or the dice, so a hero plays the
// same in one. Every new shape covers the ground the plain one does.
//
// Black hides what is behind it, where the heroes' usual light only adds to it. So each black shape is also
// kept as a path (core), and once the hero is drawn the bosses' warnings under it are drawn again inside
// those paths (SK.warn): no skin can cover a warning.
//
// The costumes themselves are in costumes.js (G.VIGIL_COSTUME). Won by beating Oren with that hero.
'use strict';
(function () {
  const SK = G.skins = {};
  const UV = '138,104,255', HOT = '226,214,255', GOLD = '255,190,96', GHOT = '255,240,208', INK = '#05030c';
  const TAU = Math.PI * 2, L = (a, b, k) => a + (b - a) * k;
  const rnd = (a, b) => a + Math.random() * (b - a); // (never G.rng: that is the fight's own dice)
  // a steady number from 0 to 1 for a seed, so a shape keeps its teeth from frame to frame
  const hash = (n) => { const s = Math.sin(n * 91.7 + 4.3) * 43758.5453; return s - Math.floor(s); };
  SK.UV = UV; SK.HOT = HOT; SK.GOLD = GOLD;
  SK.on = (h) => !!(h && h.costume && h.costume.skin === 'vigil');

  // ------------------------------------------------------------------ who has won one
  // Kept with Oren's own record (solfall.vigil): won {hero: wins}, met (seen in a run), seen (his change).
  // Nothing sets won or met until he can be met in a run (v3.3d).
  let memo = null;
  SK.record = () => memo || (memo = G.store.load('vigil', {}) || {});
  const save0 = G.store.save;
  G.store.save = function (key, v) { if (key === 'vigil') memo = null; return save0.call(G.store, key, v); };
  SK.won = (hero) => !!((SK.record().won || {})[hero]);
  // To look at them before they can be won: ?skins on the address of a copy run from this computer. It
  // lasts until the page is closed, and neither it nor what is worn through it is ever saved.
  SK.preview = /[?&]skins\b/.test(location.search) && /^(localhost|127\.0\.0\.1|)$/.test(location.hostname);
  SK.known = () => SK.preview || !!SK.record().met || Object.keys(SK.record().won || {}).length > 0;

  // ------------------------------------------------------------------ black shapes, and the warnings over them
  let base = null, mask = null, any = false;
  SK.begin = function (ctx) { base = ctx.getTransform().inverse(); mask = null; any = false; };
  // Fill a Path2D with the dark, edge it in light, and remember where it is. fine: no soft halo round it (for
  // what is drawn on the figure, which is small). The alpha it is called with is kept to (an afterimage, Fade).
  function core(ctx, p, a, edge, w, fine) {
    const g = ctx.globalAlpha;
    if (!(a * g > 0.01)) return;
    ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round';
    if (!fine) { ctx.strokeStyle = G.rgba(edge || UV, 0.26 * a); ctx.lineWidth = (w || 1.6) * 3; ctx.stroke(p); }
    ctx.fillStyle = INK; ctx.globalAlpha = g * Math.min(1, a); ctx.fill(p); ctx.globalAlpha = g;
    ctx.strokeStyle = G.rgba(edge || UV, Math.min(1, a * 1.1)); ctx.lineWidth = w || 1.6; ctx.stroke(p);
    keep(ctx, p, a * g);
  }
  SK.core = core;
  // (v3.5) remember a solid shape, drawn this strongly: the costumes' are kept too (looks.js)
  function keep(ctx, p, a) { if (base && a > 0.15) { if (!mask) mask = new Path2D(); mask.addPath(p, base.multiply(ctx.getTransform())); any = true; } }
  SK.keep = (ctx, p, a) => keep(ctx, p, (a == null ? 1 : a) * ctx.globalAlpha);
  SK.warn = function (ctx) {
    if (any && mask && G.hazards.list.length) { ctx.save(); ctx.clip(mask); G.hazards.draw(ctx, 'under'); ctx.restore(); }
    base = null; mask = null; any = false; // (the closet and the Hall draw skins too, with no fight under them)
  };
  const path = (pts) => { const p = new Path2D(); for (let i = 0; i < pts.length; i += 2) { if (i) p.lineTo(pts[i], pts[i + 1]); else p.moveTo(pts[i], pts[i + 1]); } p.closePath(); return p; };
  const line = (ctx, pts) => { ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) { if (i) ctx.lineTo(pts[i], pts[i + 1]); else ctx.moveTo(pts[i], pts[i + 1]); } ctx.stroke(); };
  function glow(ctx, col, x, y, r, a) {
    const g = ctx.globalAlpha, o = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = g * a;
    ctx.drawImage(G.fx.glow(col), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = g; ctx.globalCompositeOperation = o;
  }
  // A tendril along points: thick at the root, to a point.
  function tendril(ctx, pts, w, a, fine) {
    const n = pts.length, up = [], dn = [];
    for (let i = 0; i < n; i++) {
      const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1;
      const hw = w * 0.5 * Math.pow(1 - i / (n - 1), 0.8) * (fine && i === 0 ? 0.45 : 1);
      up.push(pts[i][0] - dy / d * hw, pts[i][1] + dx / d * hw); dn.unshift(pts[i][0] + dy / d * hw, pts[i][1] - dx / d * hw);
    }
    core(ctx, path(up.concat(dn)), a == null ? 1 : a, UV, fine ? 0.6 : 0.9, fine);
  }
  function drop(ctx, x, y, r, a) {
    const p = new Path2D();
    p.moveTo(x, y - r * 2.2); p.quadraticCurveTo(x + r, y - r * 0.4, x + r * 0.8, y); p.arc(x, y, r * 0.8, 0, Math.PI); p.quadraticCurveTo(x - r, y - r * 0.4, x, y - r * 2.2);
    const g = ctx.globalAlpha;
    ctx.fillStyle = INK; ctx.globalAlpha = g * a; ctx.fill(p);
    ctx.strokeStyle = G.rgba(UV, 0.8); ctx.lineWidth = 0.6; ctx.stroke(p); ctx.globalAlpha = g;
  }

  // ------------------------------------------------------------------ cuts
  // A cut torn out of the air, over the same crescent the plain one fills. o: cx cy R a0 a1 w (its middle
  // line and width, as player.js has them), k (how far through), alpha, heavy, seed, th.
  SK.cut = function (ctx, o) {
    const N = 22, out = [], inn = [], a = Math.min(1, o.alpha * 1.35);
    if (Math.abs(o.a1 - o.a0) < 0.02) return;
    for (let i = 0; i <= N; i++) {
      const q = i / N, sg = o.a1 > o.a0 ? 1 : -1, an = L(o.a0, o.a1, q), w = o.w * Math.pow(Math.max(0, Math.sin(Math.PI * q)), 0.7) * (0.35 + 0.65 * q);
      const t = hash(o.seed + i * 1.7), big = hash(o.seed + i * 4.9) > 0.62, tooth = o.who === 'eos' ? -0.12 * t : o.who === 'aster' ? 0.14 * Math.abs(Math.sin(i * 0.9 + o.seed)) : big ? 0.1 + 0.2 * t : -0.22 * t * (0.3 + o.k), back = o.who === 'eos' || o.who === 'aster' ? 0 : big ? -sg * 0.09 * t * Math.sin(Math.PI * q) : 0;
      const r1 = o.R + w * (0.5 + tooth), r0 = o.R - w * (0.5 - 0.34 * hash(o.seed + i * 3.1));
      out.push(o.cx + Math.cos(an + back) * r1, o.cy + Math.sin(an + back) * r1);
      inn.unshift(o.cx + Math.cos(an) * r0, o.cy + Math.sin(an) * r0);
    }
    const ink = o.who === 'eos', smear = o.who === 'aster';
    core(ctx, path(out.concat(inn)), a, UV, ink ? 0.8 : o.heavy ? 2.4 : 1.8, ink);
    if (ink) {
      // dry strokes of the brush, trailing off behind the cut, and one thin line of violet down it
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const r = o.R + o.w * (0.3 - 0.2 * i), q0 = 0.02 + 0.1 * hash(o.seed + i), q1 = 0.4 + 0.35 * hash(o.seed + i * 3);
        ctx.strokeStyle = G.rgba('5,3,12', 0.85 * a); ctx.lineWidth = 1 + 2 * hash(o.seed + i * 5);
        ctx.beginPath(); ctx.arc(o.cx, o.cy, r, L(o.a0, o.a1, q0), L(o.a0, o.a1, q1), o.a1 < o.a0); ctx.stroke();
      }
      if (!o.heavy) { ctx.strokeStyle = G.rgba(UV, a); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(o.cx, o.cy, o.R, L(o.a0, o.a1, 0.1), L(o.a0, o.a1, 0.96), o.a1 < o.a0); ctx.stroke(); }
    }
    if (smear) for (let i = 0; i < (o.heavy ? 8 : 5); i++) {
      // splashes thrown out ahead of it
      const an = L(o.a0, o.a1, 0.35 + 0.65 * hash(o.seed + i * 2.7)), r = o.R + o.w * (0.45 + (0.35 + 0.7 * hash(o.seed + i)) * o.k);
      const p = new Path2D(); p.ellipse(o.cx + Math.cos(an) * r, o.cy + Math.sin(an) * r, (3 + 4 * hash(o.seed + i * 4)) * (1 - 0.6 * o.k), (2 + 2 * hash(o.seed + i * 6)) * (1 - 0.6 * o.k), an, 0, TAU);
      core(ctx, p, a, UV, 0.8, true);
    }
    // its leading edge, bright; and in a finisher, a thread of gold down the middle (as the plain one has)
    ctx.strokeStyle = G.rgba(HOT, (ink ? 0.35 : 0.9) * a); ctx.lineWidth = o.heavy ? 1.6 : 1.1;
    line(ctx, out.slice(14, -2));
    if (o.heavy) { ctx.strokeStyle = G.rgba(GOLD, 0.95 * a); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(o.cx, o.cy, o.R, L(o.a0, o.a1, 0.14), L(o.a0, o.a1, 0.94), o.a1 < o.a0); ctx.stroke(); }
    // it drips as it fades
    for (let i = 0; i < (o.heavy ? 6 : 4); i++) {
      const q = 0.25 + 0.65 * hash(o.seed + i * 7.3), an = L(o.a0, o.a1, q), fall = (14 + 34 * hash(o.seed + i)) * o.k * o.k;
      drop(ctx, o.cx + Math.cos(an) * o.R, o.cy + Math.sin(an) * o.R + 4 + fall, (1.6 + 1.6 * hash(o.seed + i * 5)) * (1 - o.k * 0.5), a * Math.min(1, o.k * 5));
    }
  };
  // A thrust: the same long point, split and barbed. From (x, y) for len, hh half its height at the root.
  SK.thrust = function (ctx, x, y, len, hh, alpha, heavy, seed) {
    const pts = [x - 12, y + 1, x + 2, y - hh * 0.55, x - 2, y - hh], a = Math.min(1, alpha * 1.35);
    for (let i = 1; i < 7; i++) { const q = i / 7, t = hash(seed + i); pts.push(x + len * (q - 0.03), y - hh * (1 - q) * (1 + 0.28 * t), x + len * (q + 0.02), y - hh * (1 - q) * (0.62 + 0.2 * t)); }
    pts.push(x + len, y);
    for (let i = 6; i > 0; i--) { const q = i / 7, t = hash(seed + i + 20); pts.push(x + len * (q + 0.02), y + hh * (1 - q) * (0.62 + 0.2 * t), x + len * (q - 0.03), y + hh * (1 - q) * (1 + 0.28 * t)); }
    pts.push(x - 4, y + hh, x + 1, y + hh * 0.5);
    core(ctx, path(pts), a, UV, 1.6);
    ctx.strokeStyle = G.rgba(heavy ? GOLD : HOT, a); ctx.lineWidth = heavy ? 2 : 1.4;
    line(ctx, [x + 6, y, x + len * 0.4, y + 1.4, x + len * 0.66, y - 1, x + len * 0.97, y]);
  };

  // A crescent in flight, in its own frame (along +x): the same arc the plain one is.
  SK.wave = function (ctx, k, seed, col, hot) {
    const out = [], inn = [], N = 14;
    for (let i = 0; i <= N; i++) {
      const q = i / N, an = L(-0.95, 0.95, q), w = 9 * Math.pow(Math.max(0, Math.sin(Math.PI * q)), 0.6), t = hash(seed + i * 2.1), big = t > 0.6;
      out.push(-26 + Math.cos(an) * (44 + w * (big ? 1.1 : 0.8)), Math.sin(an) * (44 + w));
      inn.unshift(-26 + Math.cos(an) * (44 - w * (big ? 1.9 : 0.8)), Math.sin(an) * (44 - w * 0.8));
    }
    core(ctx, path(out.concat(inn)), k, col || UV, 1.8);
    ctx.strokeStyle = G.rgba(hot || HOT, 0.95 * k); ctx.lineWidth = 1.6; line(ctx, out.slice(6, -4));
  };

  // ------------------------------------------------------------------ Vesper's weapons
  // Her lance: a barbed black spear, point at (0, 0), the shaft back along -x for len.
  SK.spear = function (ctx, len, a, gold) {
    const edge = gold ? GOLD : UV;
    core(ctx, path([14, 0, -3, -6.5, -10, -12, -8, -4.6, -17, -8.5, -14, -3, -len * 0.55, -2.4, -len, 0, -len * 0.5, 2.4, -14, 3, -19, 9.5, -8, 4.6, -11, 11, -3, 6.5]), a, edge, 1.6);
    ctx.strokeStyle = G.rgba(gold ? GHOT : HOT, a); ctx.lineWidth = 1.3;
    line(ctx, [10, 0, -4, -0.9, -12, 1, -24, -0.8, -len * 0.8, 0]);
  };
  // in flight: (x, y) is its point, (tx, ty) the end of the streak the plain lance draws
  SK.lance = function (ctx, x, y, tx, ty, ang) {
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    ctx.strokeStyle = G.rgba(UV, 0.4); ctx.lineWidth = 16;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    const len = Math.max(30, Math.hypot(x - tx, y - ty)), px = -Math.sin(ang), py = Math.cos(ang);
    // two threads of it unravel behind
    for (const s of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 7; i++) { const q = i / 7, d = len * (0.4 + 0.9 * q), o = s * (2 + 8 * q * Math.sin(G.t * 26 + i * 0.9 + s)); pts.push([x - Math.cos(ang) * d + px * o, y - Math.sin(ang) * d + py * o]); }
      tendril(ctx, pts, 4, 0.9);
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); SK.spear(ctx, len, 1); ctx.restore();
    glow(ctx, UV, x, y, 26, 0.55);
  };
  // planted: p is P.pin. Tendrils take hold round it; one runs back to her hand, thick while it pulls her in.
  SK.pinned = function (ctx, p, hx, hy, k, full, flying) {
    if (p.sk0 == null || G.t < p.sk0) { p.sk0 = G.t; p.sk1 = rnd(0, 90); }
    const x = p.wx, y = p.wy, grow = G.ease.outCubic(Math.min(1, (G.t - p.sk0) / 0.28)), dx = x - hx, dy = y - hy, d = Math.hypot(dx, dy) || 1;
    const pts = [], slack = flying ? 2 : 7;
    for (let i = 0; i <= 14; i++) { const q = i / 14, o = Math.sin(q * Math.PI) * slack * Math.sin(q * 9 - G.t * (flying ? 40 : 6)); pts.push([x - dx * q - dy / d * o, y - dy * q + dx / d * o]); }
    ctx.globalAlpha = 1;
    tendril(ctx, pts, flying ? 11 : 3 + 0.5 * p.n, (flying ? 1 : 0.55) * k);
    for (let i = 0; i < 6; i++) {
      const a0 = p.ang + Math.PI * 0.45 + (i / 5) * Math.PI * 1.1, len = (18 + 12 * hash(i + p.sk1) + 3 * p.n) * grow, t = [];
      for (let j = 0; j <= 6; j++) { const q = j / 6, b = a0 + 0.7 * q * Math.sin(i * 2.1) + 0.16 * Math.sin(G.t * 4 + i * 1.7 + j); t.push([x + Math.cos(b) * len * q, y + Math.sin(b) * len * q]); }
      tendril(ctx, t, 5.5, 0.95 * k);
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(p.ang);
    SK.spear(ctx, 40, k, full);
    // (its charges stay as they were: they are something to read)
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < p.n; i++) { ctx.fillStyle = G.rgba(full ? GOLD : HOT, k); ctx.beginPath(); ctx.arc(-12 - i * 6, -8 - 1.5 * Math.sin(G.t * 8 + i), 2.1, 0, TAU); ctx.fill(); }
    ctx.restore();
    glow(ctx, full ? GOLD : UV, x, y, 20 + 4 * p.n, 0.6 * k);
  };
  // in her hand, before the throw (k: how far it has formed)
  SK.javelin = function (ctx, len, k) {
    glow(ctx, UV, 4, 0, 24, 0.35 + 0.3 * k);
    ctx.save(); ctx.translate(len * 0.55, 0); ctx.scale(0.7, 0.7); SK.spear(ctx, len * 1.4, k); ctx.restore();
  };
  // Her sword: the same length and guard, in black, with the light in a crack (gold when a finisher is next,
  // as the plain one's is).
  SK.sword = function (ctx, len, gold) {
    const c = gold ? GOLD : UV;
    glow(ctx, c, len * 0.55, 0, len * 0.6, gold ? 0.45 : 0.22);
    ctx.fillStyle = '#060410'; ctx.fillRect(-6.5, -1.2, 8, 2.4);
    core(ctx, path([2, -2.7, len * 0.3, -2.2, len * 0.34, -3.4, len * 0.42, -2.1, len * 0.64, -1.9, len * 0.68, -3, len * 0.76, -1.6, len, 0, len * 0.6, 2.1, len * 0.52, 3.1, len * 0.46, 2.1, 2, 2.7]), 1, c, 0.6, true);
    ctx.strokeStyle = G.rgba(gold ? GHOT : HOT, 1); ctx.lineWidth = 0.65;
    line(ctx, [3, 0, len * 0.22, 0.6, len * 0.36, -0.7, len * 0.55, 0.5, len * 0.74, -0.4, len - 3, 0]);
    core(ctx, path([0.4, -1.4, 2.6, -1.4, 5.4, -7.4, 1.6, -4.8]), 1, c, 0.5, true);
    core(ctx, path([0.4, 1.4, 2.6, 1.4, 3.6, 5.2, 1.8, 4.2]), 1, c, 0.5, true);
  };

  // ------------------------------------------------------------------ the others' weapons
  // Each covers what the plain one does, and leaves what is read on it (Heat, the string, the sheath) alone.
  const INKRGB = '5,3,12';
  SK.INK = INK;
  SK.maul = function (ctx, len, gold) {
    const c = gold ? GOLD : UV;
    ctx.strokeStyle = '#05040a'; ctx.lineWidth = 4.4; line(ctx, [-16, 0, len - 6, 0]);
    ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 2; line(ctx, [-16, 0.4, -6, -0.5, 4, 0.5, len - 6, 0]);
    glow(ctx, c, len + 2, 0, 24, 0.3);
    core(ctx, path([-9, -12.5, -4, -14, -1.5, -21, 2, -14.6, 7.6, -13.4, 10.6, -8, 17, -2, 11, 3.4, 9, 12.6, 4.6, 14.4, 1.4, 21, -2.6, 14.2, -9, 12.5, -7.4, 5, -12.5, 0.5, -7.4, -4.6].map((v, i) => (i % 2 ? v : v + len))), 1, c, 0.7, true);
    ctx.fillStyle = '#1b1730'; ctx.fill(path([-6, -11, 4, -12, 1.6, -5.4, -4, -3.4].map((v, i) => (i % 2 ? v : v + len))));
    ctx.fillStyle = '#272142'; ctx.fill(path([4, -12, 8.6, -7, 12.4, -2, 4, -2, 1.6, -5.4].map((v, i) => (i % 2 ? v : v + len))));
    ctx.fillStyle = '#141024'; ctx.fill(path([-5.4, 4.6, 3, 2, 8, 4, 7, 11, -5.6, 10.6].map((v, i) => (i % 2 ? v : v + len))));
    ctx.strokeStyle = G.rgba(gold ? GHOT : HOT, 0.95); ctx.lineWidth = 0.8; ctx.lineJoin = 'round';
    line(ctx, [len + 1, -10, len - 1.6, -5, len + 2.6, -1, len - 0.6, 4, len + 1.8, 10]); line(ctx, [len + 2.6, -1, len + 7, 1.4]);
  };
  SK.gauntlet = function (ctx, gold) {
    const c = gold ? GOLD : UV;
    glow(ctx, c, 3, 0, 20, gold ? 0.6 : 0.3);
    core(ctx, path([-9.6, -4.6, -5, -6.2, 3, -6.8, 12, -7.6, 7.4, -3.8, 14, -2.2, 8, 0.4, 13.4, 3.8, 7, 4.2, 3, 6.8, -6, 5.6, -9.6, 4.6]), 1, c, 0.7, true);
    ctx.strokeStyle = G.rgba(gold ? GHOT : HOT, 1); ctx.lineWidth = 0.8; line(ctx, [-6, -1, -2, 0.8, 1, -1.4, 5.6, 0.2]);
  };
  // thorns grown out of a bow's limbs, and the yumi's
  SK.thorny = function (ctx, at, gold) {
    for (const [x, y, dx, dy] of at) core(ctx, path([x - dy * 0.22, y + dx * 0.22, x + dx, y + dy, x + dy * 0.22, y - dx * 0.22]), 1, gold ? GOLD : UV, 0.5, true);
  };
  // an arrow: a long splinter. (x, y) is its point, (tx, ty) the end of the plain one's streak.
  SK.arrow = function (ctx, x, y, tx, ty, k, heavy) {
    const len = Math.max(16, Math.hypot(x - tx, y - ty)), w = heavy ? 1.5 : 1;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(y - ty, x - tx));
    core(ctx, path([4, 0, -len * 0.18, -2.8 * w, -len * 0.16, -1.4 * w, -len * 0.5, -3.2 * w, -len * 0.46, -1 * w, -len, 0.4, -len * 0.6, 1.2 * w, -len * 0.66, 3.2 * w, -len * 0.3, 1.5 * w, -len * 0.34, 3 * w]), k, heavy ? GOLD : UV, 1);
    ctx.strokeStyle = G.rgba(HOT, k); ctx.lineWidth = heavy ? 1.2 : 0.8; line(ctx, [2, 0, -len * 0.3, -0.5, -len * 0.55, 0.5, -len * 0.9, 0]);
    ctx.restore();
  };
  // an arrow standing in a foe: it has taken root (grow: 0 to 1). (nx, ny) is its nock.
  SK.rooted = function (ctx, x, y, nx, ny, ang, a, heavy, seed, grow) {
    ctx.strokeStyle = G.rgba(INKRGB, 0.95 * a); ctx.lineWidth = heavy ? 3.6 : 2.8; ctx.lineCap = 'round'; line(ctx, [x, y, nx, ny]);
    ctx.strokeStyle = G.rgba(heavy ? GOLD : UV, 0.8 * a); ctx.lineWidth = 0.9; line(ctx, [x, y, nx, ny]);
    for (let i = 0; i < 4; i++) {
      const b = ang + (i - 1.5) * 0.75 + 0.4 * (hash(seed + i) - 0.5), len = (7 + 6 * hash(seed + i * 3)) * (heavy ? 1.3 : 1) * grow;
      const ex = x + Math.cos(b) * len, ey = y + Math.sin(b) * len, mx = x + Math.cos(b + 0.5) * len * 0.55, my = y + Math.sin(b + 0.5) * len * 0.55;
      ctx.strokeStyle = G.rgba(UV, 0.75 * a); ctx.lineWidth = 2.4; line(ctx, [x, y, mx, my, ex, ey]);
      ctx.strokeStyle = G.rgba(INKRGB, a); ctx.lineWidth = 1.4; line(ctx, [x, y, mx, my, ex, ey]);
    }
  };
  // one ring of the True Draw, over the same band (player.js drawRing)
  SK.ring = function (ctx, r, prog, alpha, col, hot, grow) {
    const N = 26, sw = r.sweep * prog, rx = r.rx * grow, ry = r.ry * grow, out = [], inn = [], mid = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, tp = Math.pow(u, 0.7) * Math.min(1, (1 - u) * 7), an = r.a0 + r.dir * sw * u, c = Math.cos(an), s = Math.sin(an);
      const nx = c * ry, ny = s * rx, d = Math.hypot(nx, ny) || 1, hw = r.w * tp * (0.85 + 0.3 * hash(r.tilt * 9 + i));
      out.push(c * rx + nx / d * hw, s * ry + ny / d * hw); inn.unshift(0); inn.unshift(0);
      inn[0] = c * rx - nx / d * hw; inn[1] = s * ry - ny / d * hw; mid.push(c * rx, s * ry);
    }
    ctx.save(); ctx.rotate(r.tilt);
    core(ctx, path(out.concat(inn)), alpha, col, 1.2);
    ctx.strokeStyle = G.rgba(hot, 0.8 * alpha); ctx.lineWidth = 0.9; line(ctx, mid.slice(10, -2));
    ctx.restore();
    ctx.globalCompositeOperation = 'lighter';
  };

  // ------------------------------------------------------------------ the body
  // Cracks, the wound, drips. Each hero's own pieces are in BODY, BACK, HEAD and TAIL below, drawn in the
  // hero's own frame (player.js drawBody: feet at (0, 0), facing right, shoulders at SHY).
  const SHY = -39;
  // a black candle with a black flame, its foot at (x, y)
  function candle(ctx, x, y, h, lean, fs) {
    fs = fs || 1;
    ctx.save(); ctx.translate(x, y); ctx.rotate(lean || 0);
    ctx.fillStyle = '#15121f'; ctx.fill(path([-3.4, 0.6, 3.4, 0.6, 1.6, 2.4, -1.6, 2.4]));
    ctx.fillStyle = '#3a3548'; ctx.fill(path([-1.7, 0.6, -1.5, -h + 0.6, 0, -h - 0.4, 1.6, -h + 0.4, 1.8, 0.6]));
    ctx.strokeStyle = G.rgba(UV, 0.55); ctx.lineWidth = 0.5; ctx.stroke(path([-1.7, 0.6, -1.5, -h + 0.6, 0, -h - 0.4, 1.6, -h + 0.4, 1.8, 0.6]));
    ctx.rotate(-(lean || 0) * 0.8);
    const fl = Math.sin(G.t * 9) * 0.8 + Math.sin(G.t * 15.3) * 0.5, y0 = -h - 1, p = new Path2D();
    ctx.translate(0, y0 + 1); ctx.scale(fs, fs); ctx.translate(0, -y0 - 1);
    glow(ctx, UV, 0, y0 - 4, 9, 0.55);
    p.moveTo(0, y0 + 1); p.bezierCurveTo(-3.4, y0 - 1, -2.2, y0 - 4.6, fl, y0 - 10); p.bezierCurveTo(2.4, y0 - 4.6, 3.4, y0 - 1, 0, y0 + 1);
    ctx.fillStyle = INK; ctx.fill(p); ctx.strokeStyle = G.rgba(UV, 1); ctx.lineWidth = 0.65; ctx.stroke(p);
    ctx.restore();
  }
  function wound(ctx, x, y, s) {
    if (SK.faint) return;
    const beat = 0.75 + 0.25 * Math.sin(G.t * 4.2);
    glow(ctx, UV, x, y, 9 * s, 0.45 * beat);
    ctx.fillStyle = INK; const p = path([0, -6.2, 1.3, -2.2, 4.6, -2.8, 2.2, 0.2, 3.6, 3.6, 0.8, 2.4, -0.6, 6.4, -1.5, 1.8, -4.4, 2.2, -2.3, -0.6, -3.6, -3.6, -1, -2.2].map((v, i) => (i % 2 ? y : x) + v * s));
    ctx.fill(p); ctx.strokeStyle = G.rgba(UV, 1); ctx.lineWidth = 0.9; ctx.lineJoin = 'round'; ctx.stroke(p);
    ctx.fillStyle = G.rgba(HOT, beat); ctx.fill(path([x, y - 2.6 * s, x + 0.9 * s, y, x, y + 2.8 * s, x - 0.9 * s, y]));
  }
  // ichor that gathers, falls and gathers again
  function drips(ctx, list) {
    for (const [x, y, fall, off] of list) {
      const k = (G.t * 0.62 + off) % 1, hang = Math.min(1, k / 0.45), f = k < 0.45 ? 0 : (k - 0.45) / 0.55;
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; line(ctx, [x, y, x, y + 2.4 * hang]);
      drop(ctx, x, y + 3.4 * hang + fall * f * f, 1.15 * (0.5 + 0.5 * hang), 1 - Math.max(0, f - 0.7) * 3.3);
    }
  }
  function cracks(ctx, list) {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const c of list) { ctx.strokeStyle = G.rgba(UV, 0.6); ctx.lineWidth = 1.1; line(ctx, c); ctx.strokeStyle = G.rgba(HOT, 0.8); ctx.lineWidth = 0.4; line(ctx, c); }
  }

  const BACK = {
  };
  const BODY = {
    aster(ctx, sw, hip) {
      cracks(ctx, [[8.2, SHY - 2, 6.8, SHY + 2, 8.6, SHY + 5, 7, SHY + 9], [-4, SHY - 2, -5.6, SHY + 3, -3.4, SHY + 6, -5, SHY + 11], [-3.4, SHY + 6, -0.6, SHY + 7.4]]);
      ctx.fillStyle = INK; const run = path([0.6, SHY + 8, 5.8, SHY + 8, 5.2, hip - 1, 4.4 - sw.a * 0.2, hip + 8, 3.2, hip + 1, 2 - sw.a * 0.2, hip + 4.6, 1.2, hip - 2]);
      ctx.fill(run); ctx.strokeStyle = G.rgba(UV, 0.75); ctx.lineWidth = 0.7; ctx.stroke(run);
      wound(ctx, 3.2, SHY + 5.6, 1.4);
      drips(ctx, [[4.4 - sw.a * 0.2, hip + 8, 12, 0.2], [-5 - sw.b * 0.2, hip + 8, 12, 0.7]]);
      candle(ctx, -13, SHY - 5, 5, -0.12, 0.62);
    },
    lune(ctx, sw, hip) {
      cracks(ctx, [[-2.6, SHY + 1, -1.4, SHY + 4, -2.8, SHY + 7], [-1.4, SHY + 4, 0.4, SHY + 5.2]]);
      ctx.fillStyle = INK; const run = path([0.2, SHY + 8, 3.4, SHY + 8, 3, hip - 1, 2.4, hip + 4.6, 1.5, hip - 1, 0.8, hip + 1.4]);
      ctx.fill(run); ctx.strokeStyle = G.rgba(UV, 0.75); ctx.lineWidth = 0.6; ctx.stroke(run);
      wound(ctx, 1.2, SHY + 6.6, 0.95);
      drips(ctx, [[2.4, hip + 4.6, 14, 0.3], [-8 - sw.c * 1.3, hip + 19, 5, 0.8]]);
    },
    eos(ctx, sw, hip) {
      cracks(ctx, [[-3, SHY, -1.8, SHY + 3.4, -3.4, SHY + 6.4], [4.6, SHY - 0.6, 3.6, SHY + 1.2]]);
      ctx.fillStyle = INK; const run = path([0.8, SHY + 6, 4.4, SHY + 6, 4, hip - 1, 3.2 - sw.a * 0.2, hip + 6, 2.2, hip, 1.4, hip + 2.6, 0.8, hip - 2]);
      ctx.fill(run); ctx.strokeStyle = G.rgba(UV, 0.75); ctx.lineWidth = 0.6; ctx.stroke(run);
      wound(ctx, 2.8, SHY + 4.4, 1.05);
      drips(ctx, [[3.2 - sw.a * 0.2, hip + 6, 14, 0.15], [-8 - sw.c, hip + 16, 6, 0.65]]);
    },
    vesper(ctx, sw, hip) {
      // ichor run down from the wound over the belt
      ctx.fillStyle = INK; const run = path([0.4, SHY + 6, 4.6, SHY + 5, 4.2, hip - 2, 3.2 - sw.b * 0.3, hip + 6.5, 2.4, hip - 1, 1.6 - sw.a * 0.3, hip + 3, 0.6, hip - 3]);
      ctx.fill(run); ctx.strokeStyle = G.rgba(UV, 0.75); ctx.lineWidth = 0.7; ctx.stroke(run);
      cracks(ctx, [[0, SHY + 5, -2.4, SHY + 3.4, -3, SHY + 1], [-0.4, SHY + 8, -2.8, SHY + 9.4, -2.6, SHY + 11.6], [4.6, SHY + 8, 5.6, SHY + 10]]);
      wound(ctx, 2.2, SHY + 6, 1.15);
      drips(ctx, [[3.1 - sw.b * 0.3, hip + 6.5, 13, 0.1], [-9.4 - sw.c, hip + 14, 8, 0.6]]);
    },
  };
  // over the plate on the sword shoulder
  const PLATE = {
    vesper(ctx) { cracks(ctx, [[1.8, SHY - 2.8, 3.8, SHY - 0.8, 3.4, SHY + 1.2, 5.4, SHY + 2.2], [3.8, SHY - 0.8, 6.4, SHY - 0.6, 7.8, SHY + 1.2]]); },
  };
  // over Aster's near arm and its shoulder: what has grown there (k: the limb's elbow and hand)
  SK.arm = function (ctx, h, sx, sy, k) {
    if (h.id !== 'aster') return;
    const at = (q) => (q < 0.5 ? [L(sx, k.jx, q * 2), L(sy, k.jy, q * 2)] : [L(k.jx, k.ex, q * 2 - 1), L(k.jy, k.ey, q * 2 - 1)]);
    const up = [], dn = [], N = 10;
    for (let i = 0; i <= N; i++) {
      const p = at(i / N * 0.92), a = at(Math.max(0, i / N * 0.92 - 0.08)), b = at(i / N * 0.92 + 0.08), dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
      const w = 4.6 - 1.4 * i / N, spine = i % 3 === 1 ? 4.6 + 2.4 * hash(i) : 0;
      up.push(p[0] - dy / d * w, p[1] + dx / d * w);
      dn.unshift(p[0] + dy / d * (w + spine) - dx / d * spine * 0.5, p[1] - dx / d * (w + spine) - dy / d * spine * 0.5);
    }
    ctx.save();
    core(ctx, path(up.concat(dn)), 1, UV, 0.55, true);
    const m = at(0.2), n = at(0.45), o = at(0.8);
    ctx.strokeStyle = G.rgba(HOT, 0.7); ctx.lineWidth = 0.5; line(ctx, [m[0], m[1], n[0] + 0.8, n[1] - 0.6, o[0], o[1]]);
    ctx.restore();
  };
  SK.shoulder = function (ctx, h) {
    if (h.id !== 'aster') return;
    ctx.save();
    for (const s of [[14.4, -3.6, 23, -8.6, 16.6, 1.4], [11, -6.2, 17.6, -17.5, 15.4, -3.4], [8.4, -6.8, 13, -14.5, 12.6, -5.4]]) core(ctx, path(s.map((v, i) => (i % 2 ? v + SHY : v))), 1, UV, 0.55, true);
    cracks(ctx, [[5, SHY - 4, 8, SHY - 1.6, 7.2, SHY + 1, 11, SHY + 2.4], [8, SHY - 1.6, 12.6, SHY - 2.8]]);
    ctx.restore();
  };
  // Lune's moon: gone black, with her candle burning on its crest. (x, y) is its middle.
  SK.halo = function (ctx, x, y) {
    ctx.save();
    glow(ctx, UV, x, y, 14, 0.35);
    const p = new Path2D();
    p.arc(x, y, 8.6, Math.PI * 0.62, Math.PI * 1.98); p.arc(x + 2.6, y + 2.4, 7.4, Math.PI * 1.83, Math.PI * 0.76, true); p.closePath();
    core(ctx, p, 1, UV, 0.7, true);
    drips(ctx, [[x - 8, y + 2, 9, 0.4]]);
    candle(ctx, x - 2.4, y - 8.6, 4.4, -0.06, 0.58);
    ctx.restore();
  };
  // Eos's hat, in its own frame: split from the crown to the brim, something looking out, a candle on top
  SK.hat = function (ctx) {
    ctx.save();
    core(ctx, path([0.4, -10.2, 2.4, -8.4, 1.8, -6.6, 5, -5, 4.6, -3, 9, -0.4, 4, -0.4, 1.6, -2.8, 2.4, -4.6, -0.8, -6.6, 0, -8.6]), 1, UV, 0.55, true);
    cracks(ctx, [[-1, -8.4, -4, -6.4, -4.4, -4, -8, -1.6]]);
    candle(ctx, -0.4, -10.4, 4.6, 0, 0.62);
    ctx.restore();
  };
  // an eye that opens and shuts in its own time
  function watcher(ctx, x, y, s, off) {
    const lid = G.clamp(1.2 + 2.4 * Math.sin(G.t * 0.8 + off * 2.3), 0, 1);
    if (lid < 0.06) return;
    glow(ctx, UV, x, y, 4.4 * s, 0.6 * lid);
    const p = new Path2D(); p.moveTo(x - 1.7 * s, y); p.quadraticCurveTo(x, y - 1.7 * s * lid, x + 1.7 * s, y); p.quadraticCurveTo(x, y + 1.3 * s * lid, x - 1.7 * s, y);
    ctx.fillStyle = G.rgba(UV, 1); ctx.fill(p);
    ctx.fillStyle = INK; ctx.fillRect(x - 0.22 * s, y - 0.75 * s * lid, 0.44 * s, 1.4 * s * lid);
  }
  const HEAD = {
    aster(ctx) {
      ctx.translate(0, -0.8);
      cracks(ctx, [[-2.6, -7, -1.6, -4.4, -3, -2, -1, 0.6, -2.4, 4.4], [-1, 0.6, 1.4, 2.6]]);
      if (SK.faint) return;
      glow(ctx, GOLD, 2.6, -2.6, 7, 0.85);
      ctx.fillStyle = G.rgba(GHOT, 1); ctx.fill(path([1.2, -3.2, 3.9, -2.7, 3.6, -1.2, 1.6, -1.6]));
      ctx.fillStyle = G.rgba(UV, 1); ctx.fill(path([5, -2.6, 6.6, -2.4, 6.4, -1.1, 5.1, -1.3]));
    },
    lune(ctx) {
      // half a mask, over the far side of her face: cracked through, with ichor running from its eye
      core(ctx, path([1.4, -9.4, 5.4, -8.6, 8, -5.6, 9, -1.4, 8, 3.4, 5.2, 7.4, 2, 7, 3, 4, 1.6, 2, 3, -0.8, 1.8, -2.8, 3, -5]), 1, UV, 0.45, true);
      ctx.fillStyle = '#aaa3c4'; ctx.fill(path([2, -8.7, 5.1, -8, 7.5, -5.3, 8.4, -1.4, 7.5, 3.2, 5, 6.8, 2.7, 6.5, 3.6, 4, 2.2, 2, 3.6, -0.8, 2.4, -2.8, 3.6, -5]));
      ctx.strokeStyle = '#1b1530'; ctx.lineWidth = 0.5; line(ctx, [5.4, -7.8, 4.8, -5.6, 6, -4.2, 5.6, -3.2]); line(ctx, [3.8, 5.6, 4.8, 3.8, 4.2, 2.4]);
      ctx.fillStyle = INK; ctx.fill(path([4.8, -2.4, 7.2, -3.2, 7, -0.8, 5.4, -0.9]));
      ctx.fill(path([5.4, -1.2, 6.4, -1.2, 6.2, 2, 5.9, 4.6, 5.6, 2]));
      if (SK.faint) return;
      ctx.fillStyle = G.rgba(UV, 1); ctx.fill(path([5.4, -2, 6.9, -2.6, 6.6, -1.4]));
      drips(ctx, [[5.9, 4.6, 12, 0.5]]);
      glow(ctx, GOLD, 0.6, -1.8, 5, 0.8);
      ctx.fillStyle = G.rgba(GHOT, 1); ctx.fill(path([-0.8, -3, 1.9, -1.7, -0.4, -0.9]));
    },
    eos(ctx) {
      if (SK.faint) return;
      // the dark under the brim reaches further than it should, and looks back
      ctx.fillStyle = G.rgba(INKRGB, 0.82); ctx.fill(path([-10, -2.8, 13.4, -1.6, 9.4, 1.8, 6.4, 0.4, -3, 0.6, -6.6, 2.4]));
      watcher(ctx, -6.6, -0.5, 0.85, 0.2); watcher(ctx, -3.2, -0.9, 0.65, 1.3); watcher(ctx, 8.6, 0.1, 0.8, 2.2); watcher(ctx, 5.6, -0.7, 0.75, 3.1);
      glow(ctx, GOLD, 2.2, -0.9, 6, 0.85);
      ctx.fillStyle = G.rgba(GHOT, 1); ctx.fill(path([0.8, -2, 3.5, -0.8, 1.1, 0]));
    },
    vesper(ctx) {
      // a horn out of the temple, swept forward and up, broken off short, with a black candle burning on the
      // stump and its wax run down the horn; a crack from its root;
      // and under the hood, one eye still hers
      core(ctx, path([0.4, -9.4, 2.6, -9.9, 7.8, -4.4, 11.4, -5.6, 14.6, -8.6, 16.4, -13, 14.8, -12.2, 13.6, -13.6, 12.4, -12.4, 10.8, -13.2, 9.8, -11, 6.6, -10.2, 3, -10.8]), 1, UV, 0.5, true);
      ctx.strokeStyle = G.rgba(UV, 0.5); ctx.lineWidth = 0.4;
      line(ctx, [8, -9.6, 9.6, -6.2]); line(ctx, [10.6, -10.8, 12.6, -8]); line(ctx, [12, -11.8, 14.6, -10.6]);
      ctx.save(); ctx.translate(13, -12.6); ctx.scale(0.72, 0.8); candle(ctx, 0, 0, 5.4, 0, 0.72); ctx.restore();
      cracks(ctx, [[3.4, -8.4, 0.8, -6.4, -1, -6.8, -2.6, -3.6], [0.8, -6.4, 0, -4.4]]);
      oneEye(ctx);
    },
  };
  // the near eye gold; the far one only a slit of the other light
  function oneEye(ctx) {
    if (SK.faint) return;
    glow(ctx, GOLD, 2.6, -2.3, 6.5, 0.8);
    ctx.fillStyle = G.rgba(GHOT, 1); ctx.fill(path([0.9, -3.7, 4, -2.3, 1.2, -1.3]));
    ctx.fillStyle = G.rgba(UV, 1); ctx.fill(path([5, -2.5, 6.5, -3, 6.4, -2.3]));
  }
  const draw = (set) => (ctx, h, ...a) => { const f = set[h.id]; if (!f) return; ctx.save(); f(ctx, ...a); ctx.restore(); };
  SK.back = draw(BACK); SK.body = draw(BODY); SK.plate = draw(PLATE);
  SK.head = function (ctx, h) { const f = HEAD[h.id]; if (!f) return; ctx.save(); ctx.translate(1, -46.6); f(ctx); ctx.restore(); };

  // what trails behind, along the same chain of points. True when it has drawn it.
  // strands along the chain: [points used, width, how far it parts, how much it sways, its phase]
  function strands(ctx, pts, list) {
    for (const [n0, w, off, amp, ph] of list) {
      const n = Math.min(pts.length, n0), t = [];
      for (let i = 0; i < n; i++) { const q = i / (n - 1), a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = q * (off + amp * Math.sin(G.t * 5 + ph - i * 0.8)); t.push([pts[i].x - dy / d * o, pts[i].y + dx / d * o]); }
      tendril(ctx, t, w, 1, true);
    }
  }
  const TAIL = {
    aster(ctx, pts) {
      // the cape: torn to strips at the hem, each strip gone to a tendril
      const n = pts.length, up = [], dn = [], hem = [], e = pts[n - 1], p = pts[n - 2], ex = e.x - p.x, ey = e.y - p.y, ed = Math.hypot(ex, ey) || 1, ux = ex / ed, uy = ey / ed;
      for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, hw = L(6.5, 11.5, i / (n - 1));
        up.push(pts[i].x - dy / d * hw, pts[i].y + dx / d * hw); dn.unshift(pts[i].x + dy / d * hw, pts[i].y - dx / d * hw);
      }
      for (let i = 0; i <= 6; i++) { const s = L(11.5, -11.5, i / 6), o = i % 2 ? 9 + 7 * hash(i) + 2 * Math.sin(G.t * 4 + i) : -5 * hash(i + 3); hem.push(e.x - uy * s + ux * o, e.y + ux * s + uy * o); }
      core(ctx, path(up.concat(hem, dn)), 1, UV, 0.8, true);
      return true;
    },
    lune(ctx, pts) { strands(ctx, pts, [[9, 3.4, 7, 2.4, 1.1], [11, 3.6, -4.6, 3, 4.4], [13, 5.6, 0.6, 1.4, 0]]); return true; },
    eos(ctx, pts) { strands(ctx, pts, [[7, 3, 7, 2.4, 2.1], [10, 3.8, -1, 2, 0]]); return true; },
    vesper(ctx, pts) {
      for (const [n, w, off, amp, ph] of [[Math.min(pts.length, 8), 5, 11, 3, 1.1], [Math.min(pts.length, 10), 5.4, -6, 4.4, 4.4], [pts.length, 8, 1, 1.6, 0]]) {
        const t = [];
        for (let i = 0; i < n; i++) { const q = i / (n - 1), a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = q * (off + amp * Math.sin(G.t * 5 + ph - i * 0.8)); t.push([pts[i].x - dy / d * o, pts[i].y + dx / d * o]); }
        tendril(ctx, t, w, 1, true);
      }
      return true;
    },
  };
  SK.tail = function (ctx, h, pts) { const f = TAIL[h.id]; if (!f) return false; ctx.save(); f(ctx, pts); ctx.restore(); return true; };

  // a dash: long torn streaks of dark, left behind by each afterimage
  SK.smear = function (ctx, x, y, f, k, seed) {
    for (let i = 0; i < 4; i++) {
      const t = hash(seed + i * 3.3), yy = y - 12 - i * 12 - 6 * t, len = (34 + 34 * t) * (0.5 + 0.5 * k), hh = (2 + 2.6 * hash(seed + i)) * k;
      core(ctx, path([x + f * 8, yy, x - f * len * 0.2, yy - hh, x - f * len * 0.5, yy - hh * 0.5, x - f * len * 0.62, yy - hh * 1.2, x - f * len, yy + 1, x - f * len * 0.55, yy + hh * 0.7, x - f * len * 0.3, yy + hh]), 0.6 * k, UV, 0.6, true);
    }
  };

  // ------------------------------------------------------------------ rips: cuts that stay in the air
  // { x, y, ang, len, w, t0, life } shuts by itself; with hold it hangs until SK.split() opens them all.
  SK.rips = [];
  SK.marks = [];
  SK.clear = () => { SK.rips.length = 0; SK.marks.length = 0; };
  // { kind, x, y, life, and its own }: 'thorns' (R, heat), 'bloom' (r, heavy), 'wound' (l, r), 'moon' (r)
  SK.mark = function (kind, x, y, o) {
    if (SK.marks.length > 30) SK.marks.shift();
    SK.marks.push(Object.assign({ kind, x, y, t0: G.t, life: 0.5, seed: rnd(0, 99) }, o));
  };
  const MARK = {
    // Aster's Starfall: a ring of short thorns bursts up round her, seen side on, taller with Heat
    thorns(ctx, m, q, age) {
      const n = 11 + 2 * m.heat, all = new Path2D();
      for (let i = 0; i < n; i++) {
        const s = (i + 0.5) / n * 2 - 1, k = G.ease.outCubic(G.clamp((age - Math.abs(s) * 0.09) / 0.08, 0, 1)) * Math.min(1, (1 - q) * 3.2);
        if (k <= 0) continue;
        const x = m.x + s * m.R, tall = (15 + 6 * m.heat) * (0.65 + 0.7 * hash(m.seed + i)) * k, w = 4 + 3 * hash(m.seed + i * 2), lean = s * tall * 0.5;
        all.addPath(path([x - w, m.y + 2, x - w * 0.3 + lean * 0.4, m.y - tall * 0.5, x + lean, m.y - tall, x + w * 0.5 + lean * 0.4, m.y - tall * 0.45, x + w, m.y + 2]));
      }
      core(ctx, all, Math.min(1, (1 - q) * 3), UV, 1.4);
    },
    // Lune's Moon Burst: each rooted arrow opens into a black thorn flower
    bloom(ctx, m, q) {
      const k = G.ease.outCubic(Math.min(1, q / 0.35)), n = m.heavy ? 8 : 6, a = Math.min(1, (1 - q) * 2.2), all = new Path2D();
      for (let i = 0; i < n; i++) {
        const b = m.seed + i / n * TAU + 0.5 * q, r = m.r * k * (0.75 + 0.35 * hash(m.seed + i)), c = Math.cos(b), s = Math.sin(b), w = r * 0.2;
        all.addPath(path([m.x, m.y, m.x + c * r * 0.4 - s * w, m.y + s * r * 0.4 + c * w, m.x + c * r * 0.62 - s * w * 0.4, m.y + s * r * 0.62 + c * w * 0.4, m.x + c * r, m.y + s * r, m.x + c * r * 0.55 + s * w, m.y + s * r * 0.55 - c * w]));
      }
      core(ctx, all, a, m.heavy ? GOLD : UV, 1.1);
      glow(ctx, m.heavy ? GOLD : UV, m.x, m.y, m.r * 0.5, 0.7 * a);
    },
    // Worldbreaker: the floor opens, from l to r, and there is light in it
    wound(ctx, m, q, age) {
      const g = G.ease.outCubic(Math.min(1, age / 0.36)), shut = Math.min(1, (1 - q) * 3), l = L(m.x, m.l, g), r = L(m.x, m.r, g), N = 46;
      const shape = (f) => {
        const up = [], dn = [];
        for (let i = 0; i <= N; i++) {
          const u = i / N, s = Math.pow(Math.sin(Math.PI * u), 0.7) * shut * f, x = L(l, r, u);
          up.push(x, m.y + 7 - (4 + 13 * Math.pow(hash(m.seed + i), 2)) * s); dn.unshift(x, m.y + 7 + (9 + 24 * Math.pow(hash(m.seed + i * 3), 2)) * s);
        }
        return path(up.concat(dn));
      };
      core(ctx, shape(1), 1, UV, 2);
      ctx.fillStyle = G.rgba(UV, 0.42 * shut); ctx.fill(shape(0.6));
      ctx.fillStyle = G.rgba(HOT, 0.4 * shut); ctx.fill(shape(0.13));
      for (let x = l; x < r; x += 90) glow(ctx, UV, x + 45, m.y, 62, 0.26 * shut);
    },
    // Moonfall: each beam leaves a small black moon where it came from, weeping
    moon(ctx, m, q) {
      const k = G.ease.outBack ? G.ease.outBack(Math.min(1, q / 0.2)) : Math.min(1, q / 0.2), a = Math.min(1, (1 - q) * 2.5), r = m.r * k, p = new Path2D();
      p.arc(m.x, m.y, Math.max(0.1, r), 0, TAU);
      glow(ctx, UV, m.x, m.y, r * 2.2, 0.4 * a);
      core(ctx, p, a, UV, 1.2);
      for (const s of [-0.45, 0.3]) { const len = (10 + 26 * q) * (0.7 + 0.5 * hash(m.seed + s)); tendril(ctx, [[m.x + s * r, m.y + r * 0.8], [m.x + s * r, m.y + r * 0.8 + len * 0.5], [m.x + s * r, m.y + r * 0.8 + len]], 3.4, a, true); }
    },
  };
  // Moonfall's own moon (flow.js drawVeil; behind everything): black, rimmed in violet, and weeping
  SK.moonfall = function (ctx, m, y) {
    const r = m.r, disc = new Path2D();
    disc.arc(m.x, y, r, 0, TAU);
    ctx.save();
    ctx.fillStyle = '#120b26'; ctx.fill(disc);
    ctx.save(); ctx.clip(disc);
    ctx.fillStyle = G.rgba(UV, 0.26);
    for (const [cx, cy, cr] of [[-0.35, -0.3, 0.2], [0.3, 0.1, 0.27], [-0.1, 0.45, 0.15], [0.5, -0.45, 0.11], [-0.6, 0.2, 0.1]]) { ctx.beginPath(); ctx.arc(m.x + cx * r, y + cy * r, cr * r, 0, TAU); ctx.fill(); }
    if (m.wane > 0.001) {
      ctx.fillStyle = '#020106'; ctx.strokeStyle = G.rgba(UV, 0.8); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(m.x + m.side * r * (2.05 - 1.72 * m.wane), y - r * 0.1 * m.wane, r * 1.02, 0, TAU); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = G.rgba(HOT, 0.85); ctx.lineWidth = 2.5; ctx.stroke(disc);
    const a = ctx.globalAlpha;
    for (let i = 0; i < 7; i++) {
      const u = -0.8 + 1.6 * i / 6, x0 = m.x + u * r, y0 = y + Math.sqrt(1 - u * u) * r - 3, len = (40 + 90 * hash(i * 3.1)) * m.k * (0.9 + 0.1 * Math.sin(G.t * 2 + i));
      tendril(ctx, [[x0, y0], [x0 + 1, y0 + len * 0.4], [x0 - 1, y0 + len * 0.75], [x0, y0 + len]], 9 - 3 * hash(i), 1, true);
    }
    ctx.globalAlpha = a;
    ctx.restore();
  };
  SK.rip = function (x, y, ang, len, w, o) {
    if (SK.rips.length > 30) SK.rips.shift();
    SK.rips.push(Object.assign({ x, y, ang, len, w, t0: G.t, life: 0.34, seed: rnd(0, 99) }, o || {}));
  };
  SK.split = function () { SK.rips.forEach((r, i) => { if (r.hold) { r.hold = false; r.open = G.t + i * 0.012; } }); };
  SK.draw = function (ctx) {
    const R = SK.rips;
    for (let i = SK.marks.length - 1; i >= 0; i--) { const age = G.t - SK.marks[i].t0; if (age < 0 || age >= SK.marks[i].life) SK.marks.splice(i, 1); }
    for (const m of SK.marks) { ctx.save(); MARK[m.kind](ctx, m, (G.t - m.t0) / m.life, G.t - m.t0); ctx.restore(); }
    for (let i = R.length - 1; i >= 0; i--) {
      const r = R[i], age = G.t - r.t0, op = r.open != null ? G.t - r.open : -1;
      if (age < 0 || age > 6 || (r.open != null ? op > 0.42 : !r.hold && age > r.life)) R.splice(i, 1);
    }
    for (const r of R) {
      const age = G.t - r.t0, op = r.open != null ? G.t - r.open : -1, grow = G.ease.outCubic(Math.min(1, age / 0.09));
      let w, a = 1, lit = 0;
      if (op >= 0) { const q = Math.min(1, op / 0.42); w = r.w * (q < 0.25 ? L(0.5, 1.35, q / 0.25) : 1.35 * (1 - (q - 0.25) / 0.75)); lit = 1 - q; a = Math.min(1, (1 - q) * 3); } else if (r.hold || r.open != null) w = r.w * 0.5 * (1 + 0.1 * Math.sin(G.t * 12 + r.seed));
      else { const q = age / r.life; w = r.w * 0.8 * (1 - q * q); a = Math.min(1, (1 - q) * 2.5); }
      const hl = r.len * grow / 2, up = [], dn = [], mid = [], n = 11;
      for (let i = 0; i <= n; i++) {
        const q = i / n, s = Math.pow(Math.sin(Math.PI * q), 1.3), j = (hash(r.seed + i) - 0.5) * Math.min(14, r.len * 0.022) * s, px = L(-hl, hl, q);
        up.push(px, j - w * 0.5 * s * (0.7 + 0.5 * hash(r.seed + i * 2))); dn.unshift(px, j + w * 0.5 * s * (0.7 + 0.5 * hash(r.seed + i * 3))); mid.push(px, j);
      }
      ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.ang);
      core(ctx, path(up.concat(dn)), a, UV, 1.6);
      ctx.strokeStyle = G.rgba(r.gold && lit ? GOLD : HOT, (lit ? 0.4 + 0.6 * lit : 0.6) * a); ctx.lineWidth = 1 + 1.4 * lit;
      line(ctx, mid);
      ctx.restore();
    }
  };
  // The end of a Dawnbreak: for a moment, the gold that is still in there (and its bell).
  SK.gold = function (x, y) {
    G.fx.glint(x, y, 64, GOLD, 0.4);
    G.fx.ring(x, y, { r0: 10, r1: 170, life: 0.5, color: GOLD, width: 2.4 });
    G.fx.light(x, y, 200, GOLD, 0.45, 0.2);
    G.fx.burst(x, y, { n: 16, color: GOLD, speed: [60, 340], life: [0.5, 1.1], size: [1.6, 3], grav: -60, drag: 1.6 });
    G.audio.play('skBell');
  };

  // ------------------------------------------------------------------ sound
  // The hero's own sound, a little lower, with a quiet layer over it. Only the sounds named here change:
  // hits, hurts, perfect dodges, guards and every other cue are played as they always were.
  const A = G.audio, S = A.synth;
  A.define('skWet', () => { S.noise({ dur: 0.1, vol: 0.085, type: 'lowpass', f0: 1500, f1: 380, q: 5 }); S.tone({ type: 'sine', f0: 190, f1: 92, dur: 0.1, vol: 0.05 }); });
  A.define('skTorn', () => { for (let i = 0; i < 4; i++) S.noise({ dur: 0.035, delay: i * 0.028, vol: 0.085 - i * 0.012, type: 'bandpass', f0: 1500 + i * 420, q: 1.6 }); S.noise({ dur: 0.16, vol: 0.06, type: 'lowpass', f0: 900, f1: 220, q: 4 }); });
  // Vesper: cloth tearing, long
  A.define('skTear', () => { for (let i = 0; i < 9; i++) S.noise({ dur: 0.03, delay: i * 0.022, vol: 0.1 - i * 0.007, type: 'bandpass', f0: 900 + i * 330, q: 2.2 }); S.tone({ type: 'sawtooth', f0: 130, f1: 64, dur: 0.26, vol: 0.045 }); });
  A.define('skPull', () => { S.noise({ dur: 0.24, vol: 0.09, type: 'bandpass', f0: 260, f1: 1700, q: 3, attack: 0.04 }); });
  A.define('skOpen', () => { for (let i = 0; i < 8; i++) S.noise({ dur: 0.05, delay: i * 0.018, vol: 0.12, type: 'bandpass', f0: 2400 - i * 220, q: 1.4 }); S.tone({ type: 'sine', f0: 82, f1: 38, dur: 0.6, vol: 0.2 }); });
  A.define('skBell', () => { for (const [f, v, d] of [[784, 0.07, 1.5], [1568, 0.028, 1], [2353, 0.014, 0.7]]) S.tone({ type: 'sine', f0: f, dur: d, vol: v, attack: 0.006, delay: 0.1 }); });
  // Aster: something deep giving way
  A.define('skCrunch', () => { for (let i = 0; i < 4; i++) S.noise({ dur: 0.06, delay: i * 0.034, vol: 0.13 - i * 0.02, type: 'lowpass', f0: 720 - i * 110, f1: 180, q: 4 }); S.tone({ type: 'triangle', f0: 74, f1: 40, dur: 0.3, vol: 0.1 }); });
  // Lune: thin glass going
  A.define('skGlass', () => { for (let i = 0; i < 5; i++) S.tone({ type: 'sine', f0: 2300 + 610 * ((i * 3) % 5), f1: 2100 + 560 * ((i * 3) % 5), dur: 0.09, delay: i * 0.026, vol: 0.026 }); S.noise({ dur: 0.1, vol: 0.05, type: 'highpass', f0: 4200 }); });
  A.define('skChip', () => { S.tone({ type: 'sine', f0: 3100, f1: 2700, dur: 0.05, vol: 0.02 }); S.noise({ dur: 0.03, vol: 0.035, type: 'highpass', f0: 4600 }); });
  // Eos: a breath, drawn in and let go
  A.define('skBreath', () => { S.noise({ dur: 0.16, vol: 0.06, type: 'bandpass', f0: 500, f1: 1500, q: 1.4, attack: 0.1 }); S.noise({ dur: 0.22, delay: 0.15, vol: 0.05, type: 'bandpass', f0: 1300, f1: 420, q: 1.2, attack: 0.03 }); });
  Object.assign(A.vary, { skWet: 2, skTorn: 1.5, skTear: 1, skCrunch: 1.5, skGlass: 2, skChip: 2, skBreath: 1 });
  const COMMON = { slash: 'skWet', slash3: 'skTorn', arrow: 'skWet', arrowHeavy: 'skTorn', dash: 'skWet' };
  const OWN = {
    vesper: { swOpen: 'skTorn', swDuet: 'skTear', xClose: 'skWet', xCut: 'skTorn', xLast: 'skTear', flare: 'skTear', ult: 'skTear' },
    aster: { pRush: 'skWet', pBlow: 'skCrunch', slam: 'skCrunch', flare: 'skCrunch', ult: 'skCrunch' },
    lune: { kyRoll: 'skWet', kyLoose: 'skTorn', kyTick: 'skChip', kyOut: 'skGlass', kyMoon: 'skGlass', moonSnap: 'skGlass', moonPop: 'skChip', moonBurst: 'skGlass', flare: 'skGlass', ult: 'skGlass' },
    eos: { greatRip: 'skTorn', oweTear: 'skTorn', reckSplit: 'skTear', reckForge: 'skWet', swOpen: 'skTorn', swDuet: 'skTorn', greatSwing: 'skWet', oweHold: 'skTorn', owePay: 'skTorn', reckSwing: 'skBreath', reckClear: 'skTorn', draw: 'skBreath', iai: 'skTorn', ult: 'skBreath' },
  };
  SK.play = function (name, opts, h) {
    const layer = SK.on(h) ? (OWN[h.id] || {})[name] || COMMON[name] : null;
    if (!layer) { A.play(name, opts); const own = G.looks.layer(h, name); if (own) A.play(own); return; } // (v3.5: a costume's own layer)
    A.play(name, Object.assign({}, opts, { pitch: ((opts && opts.pitch) || 1) * 0.88 }));
    A.play(layer);
  };
})();
