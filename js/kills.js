// Solfall - kill finishers (v3.2f): the tools every hero's finishing blow on every boss is made from.
// Asked: "the finisher animation E for the final hit should have a special kill animation like eos slicing the
// boss in half and the half actually staying sliced in half and falling down and i want each character to have a
// unique finishing animation for each boss ... research god of war and mortal kombat fatalities".
// What the research gave (interviews with both studios' designers): three beats (a set-up, a turn, a last word),
// a quiet moment before the loud one, the camera pushed in and cut about to hide the joins, each one made for who
// does it and who it is done to, and the body left as it was left.
//
// How it works. When the finisher starts the boss, lying toppled, is drawn once into a picture of itself (K.snap)
// and from then on it IS that picture: a set of pieces, each a part of the picture with its own place, turn and
// fall. K.cut splits every piece a line crosses in two, for real, and the pieces can be pushed apart, flung,
// lifted, flattened or burned away. They fall, land, and lie where they landed until the next fight. The boss's
// own death (shaking apart, the burst) is skipped: boss.js and bosskit.js end plainly when G.finish.taken is set.
// The scripts themselves are in kills-vesper.js, kills-aster.js, kills-lune.js and kills-eos.js (FN.KILLS[hero][boss]).
// Holding Dash runs one four times as fast.
'use strict';
(function () {
  const FLOOR = G.FLOOR, P = G.player, F = G.fx, rnd = G.rand, FN = G.finish;
  const { wait, tween } = G.seq;
  const GOLD = '255,214,140';
  const K = FN.kit = {};
  FN.KILLS = { vesper: {}, aster: {}, lune: {}, eos: {} };
  FN.pieces = []; FN.taken = false; FN.snapImg = null;
  K.GOLD = GOLD;

  // ------------------------------------------------------------------ the picture
  let img = null, dead = null, ox = 0, oy = 0, iw = 0, ih = 0; // the picture (and it with its light out), and where it sits in the arena
  const cv = {};
  function layer(name, w, h) {
    let c = cv[name];
    if (!c) { c = cv[name] = document.createElement('canvas'); c.x = c.getContext('2d'); }
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    return c;
  }
  // Draw the boss as it lies into a picture, find where its body is, and make it one piece. From here on the
  // boss is not drawn: its pieces are (game.js drawBoss).
  K.snap = function () {
    const B = G.boss, C = G.corrupt, c = B.core;
    const main = document.querySelector('canvas'), k = G.clamp((main ? main.width : G.W) / G.W, 0.8, 2);
    const L = layer('full', G.W * k, G.H * k);
    L.x.setTransform(k, 0, 0, k, 0, 0);
    C.drawing = true;
    try { B.draw(L.x); } catch (e) { /* a boss that cannot be drawn off screen is left as a blank picture */ } finally { C.drawing = false; }
    L.x.setTransform(1, 0, 0, 1, 0, 0);
    const a = G.aspects.current();
    if (C.on() || a) { // in its aspect's colour, or the void's
      const T = layer('tint', L.width, L.height);
      T.x.drawImage(L, 0, 0); T.x.globalCompositeOperation = 'source-in'; T.x.fillStyle = C.on() ? '#0a0006' : 'rgb(' + G.aspects.tint() + ')'; T.x.fillRect(0, 0, T.width, T.height);
      L.x.globalCompositeOperation = C.on() ? 'source-over' : 'color'; L.x.globalAlpha = C.on() ? 0.9 : 0.8; L.x.drawImage(T, 0, 0);
      L.x.globalCompositeOperation = 'source-over'; L.x.globalAlpha = 1;
    }
    // where the body is: the solid part of the picture (its glows reach much further)
    const q = 4, S = layer('scan', L.width / q, L.height / q);
    S.x.drawImage(L, 0, 0, S.width, S.height);
    let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
    const al0 = { l: 1e9, t: 1e9, r: -1e9, b: -1e9 }; // (everything solid, floating things too)
    const u = q / k; // scan pixels to arena units
    amap = null; hardBox = null;
    try {
      const d = S.x.getImageData(0, 0, S.width, S.height).data, w = S.width, h = S.height, al = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) al[i] = d[i * 4 + 3];
      // the body is the big joined-up parts of the picture; the small things that float round it are not
      const lab = new Int32Array(w * h), sizes = [0], st = [];
      for (let i = 0; i < w * h; i++) {
        if (al[i] <= 110 || lab[i]) continue;
        const id = sizes.length; let n = 0;
        lab[i] = id; st.push(i);
        while (st.length) {
          const j = st.pop(), x = j % w; n++;
          for (const m of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (m >= 0 && m < w * h && al[m] > 110 && !lab[m]) { lab[m] = id; st.push(m); }
        }
        sizes.push(n);
      }
      const most = Math.max.apply(null, sizes), body = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (al[i] > 110) { if (x < al0.l) al0.l = x; if (x > al0.r) al0.r = x; if (y < al0.t) al0.t = y; if (y > al0.b) al0.b = y; }
        if (lab[i] && sizes[lab[i]] >= most * 0.15) { body[i] = 1; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
      }
      amap = { d: al, body, w, h, u };
    } catch (e) { /* (cannot be read: the box round its core is used) */ }
    let box;
    if (r < l) { const rr = c.r || 60; box = { l: c.x - rr, r: c.x + rr, t: c.y - rr, b: Math.min(FLOOR, c.y + rr) }; }
    else box = { l: l * u, r: (r + 1) * u, t: t * u, b: Math.min(FLOOR, (b + 1) * u) };
    // a body wider than most of the arena (the Leviathan's coils) is taken as the part round its core
    if (box.r - box.l > 760) { box.l = Math.max(box.l, c.x - 380); box.r = Math.min(box.r, c.x + 380); }
    box.w = box.r - box.l; box.h = box.b - box.t; box.cx = (box.l + box.r) / 2; box.cy = (box.t + box.b) / 2;
    // the picture: the body, the things floating near it, and room for its glow
    const pad = 26, far = 150;
    const pl = al0.r < al0.l ? box.l : Math.max(box.l - far, Math.min(box.l, al0.l * u)), pr = al0.r < al0.l ? box.r : Math.min(box.r + far, Math.max(box.r, (al0.r + 1) * u));
    const pt = al0.r < al0.l ? box.t : Math.max(box.t - far, Math.min(box.t, al0.t * u));
    ox = Math.max(0, pl - pad); oy = Math.max(0, pt - pad); iw = Math.min(G.W, pr + pad) - ox; ih = Math.min(G.H, box.b + pad) - oy;
    img = layer('snap', iw * k, ih * k);
    img.x.drawImage(L, ox * k, oy * k, iw * k, ih * k, 0, 0, img.width, img.height);
    // (its glow is cut off square at the picture's edge, which would show as a box: fade the picture out to its edges)
    img.x.globalCompositeOperation = 'destination-in';
    const fw = pad * k * 0.9, W2 = img.width, H2 = img.height;
    for (const [x0, y0, x1, y1] of [[0, 0, fw, 0], [W2, 0, W2 - fw, 0], [0, 0, 0, fw]]) {
      const g = img.x.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
      img.x.fillStyle = g; img.x.fillRect(0, 0, W2, H2);
    }
    img.x.globalCompositeOperation = 'source-over';
    // the same picture with the light gone out of it: what is left when the kill is over
    dead = layer('dead', img.width, img.height);
    dead.x.drawImage(img, 0, 0);
    dead.x.globalCompositeOperation = 'source-atop'; dead.x.fillStyle = 'rgba(12,10,20,0.45)'; dead.x.fillRect(0, 0, dead.width, dead.height);
    dead.x.globalCompositeOperation = 'source-over';
    FN.dim = 0; FN.ended = false;
    L.width = 1; L.height = 1; // (the big one is not kept)
    hardBox = box;
    FN.pieces = [piece([[ox, oy], [ox + iw, oy], [ox + iw, oy + ih], [ox, oy + ih]])];
    FN.taken = true; FN.box = box; K.box = box;
    return box;
  };

  // ------------------------------------------------------------------ pieces
  function centroid(poly) {
    let a = 0, x = 0, y = 0;
    for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], w = p[0] * q[1] - q[0] * p[1]; a += w; x += (p[0] + q[0]) * w; y += (p[1] + q[1]) * w; }
    return Math.abs(a) < 1e-6 ? [poly[0][0], poly[0][1], 0] : [x / (3 * a), y / (3 * a), Math.abs(a) / 2];
  }
  // The picture is wider than the body (its glow fades out round it). What lands on the floor and meets the walls
  // is the body's part of a piece: the piece kept to the body's box.
  let hardBox = null, amap = null; // (amap: how solid the picture is, on a coarse grid)
  const solidAt = (x, y) => { if (!amap) return true; const sx = (x / amap.u) | 0, sy = (y / amap.u) | 0; return sx >= 0 && sy >= 0 && sx < amap.w && sy < amap.h && amap.d[sy * amap.w + sx] > 110; };
  const bodyAt = (x, y) => { const sx = (x / amap.u) | 0, sy = (y / amap.u) | 0; return sx >= 0 && sy >= 0 && sx < amap.w && sy < amap.h && amap.body[sy * amap.w + sx] === 1; };
  function inside(poly, x, y) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }
    return c;
  }
  // the outline of the body inside a piece (so a half of a round thing rolls like a half of a round thing)
  function hull(poly) {
    if (!amap || !hardBox) return null;
    let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
    for (const q of poly) { l = Math.min(l, q[0]); r = Math.max(r, q[0]); t = Math.min(t, q[1]); b = Math.max(b, q[1]); }
    l = Math.max(l, hardBox.l); r = Math.min(r, hardBox.r); t = Math.max(t, hardBox.t); b = Math.min(b, hardBox.b);
    const u = amap.u, pts = [];
    for (let y = t + u / 2; y < b; y += u) {
      let first = null, last = null; // (only the ends of each row can be on the outline)
      for (let x = l + u / 2; x < r; x += u) if (bodyAt(x, y) && inside(poly, x, y)) { if (!first) first = [x, y]; last = [x, y]; }
      if (first) { pts.push([first[0] - u / 2, y - u / 2], [first[0] - u / 2, y + u / 2], [last[0] + u / 2, y - u / 2], [last[0] + u / 2, y + u / 2]); }
    }
    if (pts.length < 8) return null;
    pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const cross = (o, a, c) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    lo.pop(); up.pop();
    const h = lo.concat(up);
    return h.length >= 3 ? h : null;
  }
  // a cut's face shows only where it crosses the body, not the air round it
  function faces(a, b) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(len / 3)), out = [];
    let s = -1;
    for (let i = 0; i <= n; i++) {
      const k = i / n, on = i < n && solidAt(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k);
      if (on && s < 0) s = k;
      if (!on && s >= 0) { if ((k - s) * len > 6) out.push([[a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s], [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]]); s = -1; }
    }
    return out;
  }
  function solid(poly) {
    const h = hull(poly);
    if (h) return h;
    if (!hardBox) return poly;
    let q = poly;
    for (const [px, py, nx, ny] of [[hardBox.l, 0, 1, 0], [hardBox.r, 0, -1, 0], [0, hardBox.t, 0, 1], [0, hardBox.b, 0, -1]]) {
      q = halve(q, px, py, nx, ny, 1).poly;
      if (q.length < 3) return poly;
    }
    return q;
  }
  function piece(poly) {
    const hard = solid(poly), c = centroid(hard);
    return { poly, hard, cx: c[0], cy: c[1], area: c[2], dx: 0, dy: 0, rot: 0, vx: 0, vy: 0, vr: 0, grav: false, rest: false, a: 1, sy: 1, edges: [], gone: false, hot: 0, lain: 0 };
  }
  // a point of a piece, in the arena
  function world(p, x, y) {
    const cs = Math.cos(p.rot), sn = Math.sin(p.rot), rx = x - p.cx, ry = y - p.cy;
    const wx = p.cx + p.dx + rx * cs - ry * sn, wy = p.cy + p.dy + rx * sn + ry * cs;
    return [wx, p.sy === 1 ? wy : FLOOR - (FLOOR - wy) * p.sy];
  }
  function local(p, wx, wy) {
    const cs = Math.cos(-p.rot), sn = Math.sin(-p.rot), rx = wx - p.cx - p.dx, ry = wy - p.cy - p.dy;
    return [p.cx + rx * cs - ry * sn, p.cy + rx * sn + ry * cs];
  }
  K.at = (p) => world(p, p.cx, p.cy); // where a piece is now
  K.all = () => FN.pieces.filter((p) => !p.gone);
  K.where = (fn) => K.all().filter((p) => { const w = K.at(p); return fn(w[0], w[1], p); });
  K.biggest = (list) => (list || K.all()).slice().sort((a, b) => b.area - a.area)[0] || null;

  function halve(poly, px, py, nx, ny, s) {
    const out = [], cut = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const da = ((a[0] - px) * nx + (a[1] - py) * ny) * s, db = ((b[0] - px) * nx + (b[1] - py) * ny) * s;
      if (da >= 0) out.push(a);
      if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db), pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; out.push(pt); cut.push(pt); }
    }
    return { poly: out, cut };
  }
  // Cut along the line through (x, y) at angle ang. Every piece it crosses (or only those in o.only) becomes
  // two. Returns [the pieces on the left of the line's direction, those on its right]: for a level cut going
  // right (ang 0) that is [above, below]; for a cut going straight down (ang PI/2), [the right side, the left].
  // o.quiet: no light or sound (for a cut that is shown later).
  K.cut = function (x, y, ang, o) {
    o = o || {};
    const dxw = Math.cos(ang), dyw = Math.sin(ang), A = [], Bs = [], next = [];
    for (const p of FN.pieces) {
      if (p.gone || (o.only && !o.only.includes(p)) || p.sy !== 1) { next.push(p); continue; }
      const lp = local(p, x, y), cs = Math.cos(-p.rot), sn = Math.sin(-p.rot), ldx = dxw * cs - dyw * sn, ldy = dxw * sn + dyw * cs, nx = -ldy, ny = ldx;
      const neg = halve(p.poly, lp[0], lp[1], nx, ny, -1), pos = halve(p.poly, lp[0], lp[1], nx, ny, 1);
      const an = neg.poly.length >= 3 ? centroid(neg.poly)[2] : 0, ap = pos.poly.length >= 3 ? centroid(pos.poly)[2] : 0;
      if (an < 60 || ap < 60) { next.push(p); (((p.cx + p.dx - x) * -dyw + (p.cy + p.dy - y) * dxw) < 0 ? A : Bs).push(p); continue; }
      for (const [h, list] of [[neg, A], [pos, Bs]]) {
        const q = piece(h.poly), cs2 = Math.cos(p.rot), sn2 = Math.sin(p.rot), ex = q.cx - p.cx, ey = q.cy - p.cy;
        q.dx = ex * cs2 - ey * sn2 + p.cx + p.dx - q.cx; q.dy = ex * sn2 + ey * cs2 + p.cy + p.dy - q.cy;
        q.rot = p.rot; q.vx = p.vx; q.vy = p.vy; q.vr = p.vr; q.grav = p.grav; q.rest = p.rest; q.a = p.a;
        const sg = h === neg ? -1 : 1; // (an older cut's face stays with the half it is on)
        q.edges = p.edges.filter((e) => (((e.a[0] + e.b[0]) / 2 - lp[0]) * nx + ((e.a[1] + e.b[1]) / 2 - lp[1]) * ny) * sg >= -1).map((e) => ({ a: e.a, b: e.b, t: e.t }));
        if (h.cut.length === 2) for (const f of faces(h.cut[0], h.cut[1])) q.edges.push({ a: f[0], b: f[1], t: o.quiet ? 9 : 0 });
        next.push(q); list.push(q);
      }
    }
    FN.pieces = next;
    K.restick();
    if (!o.quiet) K.cutFx(x, y, ang, o);
    return [A, Bs];
  };
  // the light and sound of a cut (o.len, o.w, o.col; o.soft: a small one)
  K.cutFx = function (x, y, ang, o) {
    o = o || {};
    const H = P.hero, len = o.len || 620;
    F.cut(x, y, ang, len, o.w || 3, GOLD, H.hot, o.life || 0.5);
    F.hit(x, y, ang, { col: o.col || H.col, hot: H.hot, heavy: !o.soft });
    for (let i = 0; i < (o.soft ? 5 : 10); i++) { const s = rnd(-0.5, 0.5) * Math.min(len, 300); F.spawn({ x: x + Math.cos(ang) * s, y: y + Math.sin(ang) * s, vx: rnd(-160, 160), vy: rnd(-260, 60), life: rnd(0.3, 0.8), size: rnd(1.6, 3.4), color: Math.random() < 0.5 ? H.hot : G.pal().hot, grav: 500 }); }
    if (!o.silent) G.audio.play(o.soft ? 'slash' : 'hit', { pitch: o.pitch || 1 });
    F.shake(o.soft ? 3 : 7);
  };
  // let pieces go: they fall, with a push and a turn
  K.fling = function (list, vx, vy, vr) { for (const p of list) { p.vx += vx || 0; p.vy += vy || 0; p.vr += vr == null ? rnd(-1.5, 1.5) : vr; p.grav = true; p.rest = false; p.lain = 0; } };
  K.drop = (list) => K.fling(list, 0, 0, 0);
  // hold pieces still again (to carry them)
  K.hold = function (list) { for (const p of list) { p.grav = false; p.rest = false; p.vx = p.vy = p.vr = 0; } };
  // move pieces by (dx, dy) and turn them by rot over t seconds
  K.move = function* (list, dx, dy, t, ease, rot) {
    const from = list.map((p) => ({ dx: p.dx, dy: p.dy, rot: p.rot }));
    let e = 0;
    ease = ease || G.ease.outCubic;
    while (e < t) {
      e += yield;
      const k = ease(Math.min(1, e / t));
      list.forEach((p, i) => { p.dx = from[i].dx + dx * k; p.dy = from[i].dy + dy * k; p.rot = from[i].rot + (rot || 0) * k; });
    }
  };
  // shake pieces where they are for t seconds
  K.rattle = function* (list, amp, t) {
    const from = list.map((p) => ({ dx: p.dx, dy: p.dy }));
    let e = 0;
    while (e < t) { e += yield; list.forEach((p, i) => { p.dx = from[i].dx + rnd(-amp, amp); p.dy = from[i].dy + rnd(-amp, amp) * 0.5; }); }
    list.forEach((p, i) => { p.dx = from[i].dx; p.dy = from[i].dy; });
  };
  // press pieces flat against the floor (sy: how tall they are left, 1 to 0)
  K.squash = function* (list, sy, t) {
    const from = list.map((p) => p.sy);
    let e = 0;
    while (e < t) { e += yield; const k = G.ease.outCubic(Math.min(1, e / t)); list.forEach((p, i) => { p.sy = G.lerp(from[i], sy, k); }); }
    list.forEach((p) => { p.sy = sy; });
  };
  // burn pieces away to nothing
  K.burn = function* (list, t, col) {
    let e = 0;
    while (e < t) {
      const dt = yield;
      e += dt;
      for (const p of list) {
        p.a = Math.max(0, 1 - e / t);
        if (Math.random() < dt * 30) { const w = K.at(p); F.spawn({ x: w[0] + rnd(-40, 40), y: w[1] + rnd(-40, 40), vx: rnd(-30, 30), vy: -rnd(60, 200), life: rnd(0.5, 1.1), size: rnd(1.6, 3.6), color: col || G.pal().hot, wob: 60 }); }
      }
    }
    for (const p of list) p.gone = true;
  };
  // break pieces into n shards each, about their middles
  K.shards = function (list, n) {
    let out = list.slice();
    for (let i = 0; i < n; i++) {
      const p = out[(Math.random() * out.length) | 0], w = K.at(p);
      const res = K.cut(w[0] + rnd(-14, 14), w[1] + rnd(-14, 14), rnd(0, Math.PI), { only: [p], quiet: true });
      const made = res[0].concat(res[1]);
      if (made.length > 1) { out = out.filter((q) => q !== p).concat(made); for (const q of made) for (const ed of q.edges) if (ed.t === 9) ed.t = 0; }
    }
    return out;
  };
  // blow pieces outward from a point
  K.blast = function (list, x, y, power, up) {
    for (const p of list) {
      const w = K.at(p), dx = w[0] - x, dy = w[1] - y, d = Math.hypot(dx, dy) || 1, s = power * rnd(0.6, 1.2);
      K.fling([p], dx / d * s, dy / d * s - (up || 0), rnd(-7, 7));
    }
  };
  // a cut made earlier, quietly, now lights (its edges glow as if fresh)
  K.reveal = function (list) { for (const p of list || K.all()) for (const e of p.edges) if (e.t >= 9) e.t = 0; };

  // Things left in the scene by a kill: a lance, an arrow, a line of light. With o.stick (a piece) it is stuck in
  // that piece and goes where the piece goes. o.life: how long it lasts (0: it stays). o.head: an arrowhead at its end.
  K.props = [];
  K.line = function (x0, y0, x1, y1, o) {
    o = o || {};
    const p = o.stick || null, pr = { a: p ? local(p, x0, y0) : [x0, y0], b: p ? local(p, x1, y1) : [x1, y1], piece: p, w: o.w || 3, col: o.col || P.hero.col, hot: o.hot || P.hero.hot, life: o.life || 0, t: 0, head: !!o.head };
    K.props.push(pr);
    return pr;
  };
  // a prop stuck in a piece that has since been cut goes with whichever part now holds its far end
  K.restick = function () {
    for (const pr of K.props) {
      if (!pr.piece || FN.pieces.includes(pr.piece)) continue;
      const old = pr.piece, wa = world(old, pr.a[0], pr.a[1]), wb = world(old, pr.b[0], pr.b[1]);
      let best = null, bd = 1e9;
      for (const q of FN.pieces) { if (q.gone) continue; const w = K.at(q), d = Math.hypot(w[0] - wb[0], w[1] - wb[1]); if (d < bd) { bd = d; best = q; } }
      if (best) { pr.piece = best; pr.a = local(best, wa[0], wa[1]); pr.b = local(best, wb[0], wb[1]); } else pr.piece = null;
    }
  };
  K.update = function (dt) {
    for (const pr of K.props) pr.t += dt;
    if (FN.ended && FN.dim < 1) FN.dim = Math.min(1, (FN.dim || 0) + dt / 1.6);
    if (K.props.some((pr) => pr.life && pr.t > pr.life)) K.props = K.props.filter((pr) => !(pr.life && pr.t > pr.life));
    const bl = (G.bounds ? G.bounds.l : G.WALL_L) + 6, br = (G.bounds ? G.bounds.r : G.WALL_R) - 6;
    for (const p of FN.pieces) {
      if (p.gone) continue;
      for (const e of p.edges) if (e.t < 9) e.t += dt;
      if (!p.grav || p.rest) continue;
      p.vy += 1700 * dt;
      p.dx += p.vx * dt; p.dy += p.vy * dt; p.rot += p.vr * dt;
      let low = -1e9, lx = 1e9, hx = -1e9;
      const pts = p.hard.map((q) => world(p, q[0], q[1]));
      for (const w of pts) { if (w[1] > low) low = w[1]; if (w[0] < lx) lx = w[0]; if (w[0] > hx) hx = w[0]; }
      if (lx < bl && p.vx < 0) { p.dx += bl - lx; p.vx *= -0.4; p.vr *= -0.5; F.dust(bl, low, 2, { dir: 1, speed: [40, 160], size: [5, 9] }); }
      if (hx > br && p.vx > 0) { p.dx -= hx - br; p.vx *= -0.4; p.vr *= -0.5; F.dust(br, low, 2, { dir: -1, speed: [40, 160], size: [5, 9] }); }
      if (low > FLOOR) {
        p.dy -= low - FLOOR;
        if (p.vy > 240) {
          const big = p.area > 6000;
          F.dust(K.at(p)[0], FLOOR, big ? 5 : 2, { speed: [40, 220], size: [6, 12], up: 40 });
          if (big) { F.shake(Math.min(10, p.vy / 120)); G.audio.play('land'); }
          p.vy *= -0.22; p.vx *= 0.55; p.vr *= 0.45;
        } else {
          // on the floor: a piece standing on a corner leans over until it lies on a side
          let sl = 1e9, sr = -1e9;
          for (const w of pts) if (w[1] > low - 5) { if (w[0] < sl) sl = w[0]; if (w[0] > sr) sr = w[0]; }
          const cx = p.cx + p.dx, lean = cx < sl - 3 ? cx - sl : cx > sr + 3 ? cx - sr : 0;
          p.vy = 0; p.lain += dt;
          p.vx *= Math.max(0, 1 - 7 * dt);
          if (lean && p.lain < 3) { p.vr += G.clamp(lean * 0.22, -14, 14) * dt; p.vr *= Math.max(0, 1 - 3 * dt); p.vx += G.sign(lean) * 60 * dt; }
          else { p.vr *= Math.max(0, 1 - 14 * dt); if (Math.abs(p.vx) < 8 && Math.abs(p.vr) < 0.2) { p.rest = true; p.vx = p.vr = 0; } }
        }
      }
    }
  };
  K.draw = function (ctx) {
    if (!img) return;
    const H = P.hero;
    for (const p of FN.pieces) {
      if (p.gone || p.a <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = p.a;
      if (p.sy !== 1) { ctx.translate(0, FLOOR); ctx.scale(1, p.sy); ctx.translate(0, -FLOOR); }
      ctx.translate(p.cx + p.dx, p.cy + p.dy); ctx.rotate(p.rot); ctx.translate(-p.cx, -p.cy);
      ctx.save();
      ctx.beginPath();
      p.poly.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
      ctx.closePath(); ctx.clip();
      const dm = FN.dim || 0;
      if (dm > 0) ctx.drawImage(dead, ox, oy, iw, ih);
      if (dm < 1) { ctx.globalAlpha = p.a * (1 - dm); ctx.drawImage(img, ox, oy, iw, ih); }
      ctx.restore();
      ctx.globalAlpha = p.a;
      // the cut faces: white-hot, then the hero's colour, then a dull line that stays
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (const e of p.edges) {
        if (e.t >= 9) continue;
        const k = Math.max(0, 1 - e.t / 1.6);
        for (const [w, col, al] of [[7, H.col, 0.3 * k], [2.6, k > 0.5 ? H.hot : H.col, 0.25 + 0.75 * k]]) {
          if (al <= 0.01) continue;
          ctx.strokeStyle = G.rgba(col, al * p.a); ctx.lineWidth = w;
          ctx.beginPath(); ctx.moveTo(e.a[0], e.a[1]); ctx.lineTo(e.b[0], e.b[1]); ctx.stroke();
        }
      }
      ctx.restore();
    }
    drawProps(ctx);
  };

  function drawProps(ctx) {
    ctx.save(); ctx.lineCap = 'round';
    for (const pr of K.props) {
      if (pr.piece && (pr.piece.gone || pr.piece.a < 0.05)) continue;
      const a = pr.piece ? world(pr.piece, pr.a[0], pr.a[1]) : pr.a, b = pr.piece ? world(pr.piece, pr.b[0], pr.b[1]) : pr.b;
      const k = pr.life ? Math.max(0, 1 - pr.t / pr.life) : 1;
      ctx.globalCompositeOperation = 'lighter';
      for (const [w, col, al] of [[pr.w * 3.2, pr.col, 0.22], [pr.w, pr.col, 0.9], [pr.w * 0.4, pr.hot, 1]]) {
        ctx.strokeStyle = G.rgba(col, al * k); ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      if (pr.head) {
        const an = Math.atan2(b[1] - a[1], b[0] - a[0]);
        ctx.fillStyle = G.rgba(pr.hot, k);
        ctx.beginPath(); ctx.moveTo(b[0] + Math.cos(an) * 9, b[1] + Math.sin(an) * 9); ctx.lineTo(b[0] + Math.cos(an + 2.5) * 7, b[1] + Math.sin(an + 2.5) * 7); ctx.lineTo(b[0] + Math.cos(an - 2.5) * 7, b[1] + Math.sin(an - 2.5) * 7); ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  }
  // ------------------------------------------------------------------ what the hero's scripts share
  K.left = () => (G.bounds ? G.bounds.l : G.WALL_L + 13) + 18;
  K.right = () => (G.bounds ? G.bounds.r : G.WALL_R - 13) - 18;
  K.clampX = (x) => G.clamp(x, K.left() + 10, K.right() - 10);
  K.clearAir = function () { for (const h of G.hazards.slashables()) h.slash(); };
  // the camera: straight in on a point, and back out
  K.cam = function (x, y, z, rate) { F.cineCut(x, y, z == null ? 0.4 : z); F.cineEase(rate || 2); };
  K.camOut = function (rate) { F.cine.to = 0; F.cineEase(rate || 3); };
  // the hero goes somewhere over t seconds, leaving ghosts (o.arc: how high the path rises; o.ease)
  K.go = function* (x, y, t, o) {
    o = o || {};
    const x0 = P.x, y0 = P.y, ease = o.ease || G.ease.outCubic;
    let e = 0;
    P.onGround = false;
    while (e < t) {
      e += yield;
      const k = Math.min(1, e / t), q = ease(k);
      P.x = G.lerp(x0, x, q); P.y = G.lerp(y0, y, o.arc ? k : q) - (o.arc ? Math.sin(k * Math.PI) * o.arc : 0);
      if (!o.plain && Math.random() < 0.6) P.ghosts.push({ x: P.x, y: P.y, f: P.facing, life: 0.22, atk: o.atk || null });
    }
    P.x = x; P.y = y; P.onGround = y >= FLOOR - 0.5;
  };
  K.toFloor = function* (t) {
    if (P.y < FLOOR - 1) { yield* tween(P, { y: FLOOR }, t || 0.14, G.ease.inQuad); F.land(P.x, FLOOR, 0.6); G.audio.play('land'); }
    P.y = FLOOR; P.onGround = true;
  };
  // gone, and there: a blink to a place
  K.blink = function (x, y, f) { P.ghosts.push({ x: P.x, y: P.y, f: P.facing, life: 0.3 }); P.x = x; P.y = y; if (f) P.facing = f; P.onGround = y >= FLOOR - 0.5; };
  // a swing of the weapon, played through (f: which way; heavy; dur)
  K.swingPose = (f, heavy, t) => ({ kind: 'side', idx: heavy ? 2 : 0, heavy: !!heavy, t: t == null ? 0.12 : t, a0: 0.05, a1: 0.12, dur: 0.3, dir: f, hit: new Set(), swung: true, charge: 0, hold: 0 });
  K.swing = function* (f, heavy, dur, kind) {
    const a = P.atk = K.swingPose(f, heavy, 0);
    if (kind) a.kind = kind;
    a.dur = dur || 0.3; a.a0 = a.dur * 0.2; a.a1 = a.dur * 0.5;
    P.facing = f;
    while (a.t < a.dur) a.t += yield;
  };
  K.wait = wait; K.tween = tween;
  // the last word of a kill: the light, the sound, the arena's warnings cut down
  K.end = function (x, y, o) {
    o = o || {};
    const H = P.hero;
    K.clearAir();
    F.ring(x, y, { r0: 30, r1: o.r || 420, life: 0.5, color: GOLD, width: 9 });
    F.light(x, y, 360, H.col, 0.26, 0.6);
    F.ripple(x, y, 320, 0.42, 1.3);
    F.impact(x, y, 0.09); F.shake(o.shake || 20); F.stop(o.stop == null ? 0.12 : o.stop); F.punch(0.05);
    G.audio.play('finish'); if (!o.noShatter) G.audio.play('shatter');
    FN.ended = true; // (the light goes out of what is left)
  };

  // ------------------------------------------------------------------ wiring (finish.js calls these)
  // the script for this hero and this boss, or none (then the hero's plain finishing blow is used)
  // A boss that lies flat when it goes down gets up for the last of it first (B.killRise: Kairo, to his knees).
  FN.killFor = function (H, c, plain) {
    const B = G.boss, fn = (FN.KILLS[H.id] || {})[B.id];
    if (!fn || B.deathScene || G.debug.noKills) return null;
    return (function* () {
      if (B.killRise) yield* B.killRise();
      let box;
      try { box = K.snap(); } catch (e) { FN.taken = false; FN.pieces = []; yield* plain(); return; }
      yield* fn(H, c, box);
    })();
  };
  FN.clearKill = function () { FN.pieces = []; FN.taken = false; img = null; amap = null; hardBox = null; K.props = []; };
})();
