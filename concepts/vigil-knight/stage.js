// Solfall concept - the Last Vigil. The stage he is shown on, its buttons, and the picture sheets.
// ?move=cuts plays one move; ?sheet=looks | p1 | change | p2 draws stills for checking.
'use strict';
(function () {
  const N = G.vigil, F = G.fx, L = G.lerp, C = G.clamp, FLOOR = G.FLOOR, TAU = G.TAU;
  const q = new URLSearchParams(location.search);
  const cv = document.getElementById('view'), ctx = cv.getContext('2d');
  const back = {};

  // A drowned nave: pale light behind him, so a black figure has something to stand against.
  function backdrop(p2) {
    const key = p2 ? 'b' : 'a';
    if (back[key]) return back[key];
    const c = back[key] = document.createElement('canvas'); c.width = 1440; c.height = 900;
    const x = c.getContext('2d'); x.translate(80, 90);
    const g = x.createLinearGradient(0, -90, 0, FLOOR);
    (p2 ? ['#05040b', '#0c0a18', '#191730', '#33314f'] : ['#070a12', '#111827', '#263246', '#4c5c72']).forEach((col, i) => g.addColorStop(i / 3, col));
    x.fillStyle = g; x.fillRect(-80, -90, 1440, 900);
    const glow = (cx, cy, r, col, a) => { const r0 = x.createRadialGradient(cx, cy, 0, cx, cy, r); r0.addColorStop(0, G.rgba(col, a)); r0.addColorStop(1, G.rgba(col, 0)); x.fillStyle = r0; x.fillRect(-80, -90, 1440, 900); };
    glow(640, 300, 520, p2 ? '104,98,150' : '176,192,212', p2 ? 0.34 : 0.36);
    // the great window, with its lights out
    const wc = p2 ? '17,15,32' : '32,42,62', pane = p2 ? '158,156,190' : '206,216,226';
    x.save(); x.translate(640, 258);
    x.fillStyle = G.rgba(pane, 0.2); x.beginPath(); x.arc(0, 0, 176, 0, TAU); x.fill();
    x.strokeStyle = G.rgba(wc, 0.85); x.lineWidth = 12; x.beginPath(); x.arc(0, 0, 176, 0, TAU); x.stroke();
    x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 62, 0, TAU); x.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.beginPath(); x.moveTo(Math.cos(a) * 62, Math.sin(a) * 62); x.lineTo(Math.cos(a) * 172, Math.sin(a) * 172); x.stroke(); x.beginPath(); x.arc(Math.cos(a + 0.26) * 128, Math.sin(a + 0.26) * 128, 27, 0, TAU); x.stroke(); }
    x.restore();
    const arch = (cx, w, top, col) => { x.fillStyle = col; x.fillRect(cx - w / 2, top, w, FLOOR - top); x.fillRect(cx - w * 0.8, top, w * 1.6, 16); x.fillRect(cx - w * 0.75, FLOOR - 24, w * 1.5, 24); };
    for (const cx of [210, 390, 890, 1070]) arch(cx, 40, 60, p2 ? 'rgba(26,24,42,0.85)' : 'rgba(58,74,98,0.75)');
    x.strokeStyle = p2 ? 'rgba(26,24,42,0.85)' : 'rgba(58,74,98,0.75)'; x.lineWidth = 16;
    for (const [a, b] of [[210, 390], [890, 1070]]) { x.beginPath(); x.ellipse((a + b) / 2, 66, (b - a) / 2, 92, 0, Math.PI, TAU); x.stroke(); }
    for (const cx of [60, 1220]) arch(cx, 84, -90, p2 ? '#0b0819' : '#101725');
    const mist = x.createLinearGradient(0, FLOOR - 230, 0, FLOOR);
    mist.addColorStop(0, G.rgba(pane, 0)); mist.addColorStop(1, G.rgba(pane, p2 ? 0.2 : 0.3)); x.fillStyle = mist; x.fillRect(-80, FLOOR - 230, 1440, 230);
    const fl = x.createLinearGradient(0, FLOOR, 0, 720);
    fl.addColorStop(0, p2 ? '#1d1638' : '#263245'); fl.addColorStop(0.3, p2 ? '#0e0a1e' : '#121a28'); fl.addColorStop(1, '#05060b');
    x.fillStyle = fl; x.fillRect(-80, FLOOR, 1440, 300);
    x.fillStyle = G.rgba(pane, 0.5); x.fillRect(-80, FLOOR - 1, 1440, 1.5);
    return c;
  }

  const PAL = [{ rim: '170,190,220', boss: N.GOLD, hot: N.GHOT }, { rim: '132,126,172', boss: N.UV, hot: N.UHOT }];
  G.pal = () => PAL[N.m && N.m.grow > 0.5 ? 1 : 0];
  F.dustCol = () => (N.m && N.m.grow > 0.5 ? '70,66,96' : '88,98,118');
  let zoom = 1.5, camX = 640, shape = false;

  function scene(c, w, h, o) {
    const m = N.m, k = h / G.H, v = F.view(), z = v.z * (o.zoom || zoom);
    const fx = L(o.cx, F.cine.x, F.cine.k), fy = L(FLOOR - 0.36 * G.H / z * 1.0 + 8, F.cine.y, F.cine.k * 0.5);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#05060b'; c.fillRect(0, 0, w, h);
    const sh = o.still ? [0, 0] : [F.shakeX, F.shakeY];
    c.setTransform(k * z, 0, 0, k * z, w / 2 + (sh[0] - fx * z) * k, h / 2 + (sh[1] - fy * z) * k);
    if (o.flat) { c.fillStyle = '#aab6c8'; c.fillRect(-400, -400, 2400, 1600); c.fillStyle = '#6e7b90'; c.fillRect(-400, FLOOR, 2400, 400); } else {
      const g = C(m.grow, 0, 1);
      c.drawImage(backdrop(false), -80, -90);
      if (g > 0) { c.globalAlpha = g; c.drawImage(backdrop(true), -80, -90); c.globalAlpha = 1; }
      F.drawDecals(c); F.drawSmoke(c);
    }
    if (!o.flat) N.drawSpines(c);
    N.draw(c, m, { flat: o.flat });
    if (!o.flat) { F.draw(c); if (!o.still) { G.post.reflect(c, c.canvas, ((FLOOR - fy) * z + G.H / 2 + sh[1]) * k, k); } }
    c.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ------------------------------------------------------------------ picture sheets
  function sim(name, t, before) {
    let e = 0;
    if (before) before();
    if (name) N.play(name);
    while (e < t) { if (G.hitstop > 0) { G.hitstop -= 1 / 120; } else { N.tick(1 / 120); F.update(1 / 120); } F.updateScreen(1 / 120); e += 1 / 120; }
  }
  function sheet(cells, cols, cw, ch, z) {
    document.body.classList.add('sheet');
    const rows = Math.ceil(cells.length / cols);
    cv.width = cols * cw; cv.height = rows * ch; cv.style.width = cv.width + 'px'; cv.style.height = cv.height + 'px';
    const one = document.createElement('canvas'); one.width = cw; one.height = ch;
    const oc = one.getContext('2d');
    cells.forEach((cell, i) => {
      cell.run();
      F.cine.k = 0;
      const m = N.m;
      scene(oc, cw, ch, { cx: m.x + (cell.dx || 0) * m.face, zoom: cell.z || z, still: true, flat: cell.flat });
      if (!cell.flat) G.post.finish(oc, one, 1 / 60);
      const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
      ctx.drawImage(one, x, y);
      ctx.strokeStyle = '#05060b'; ctx.lineWidth = 3; ctx.strokeRect(x, y, cw, ch);
      if (cell.label) { ctx.font = '600 15px "Segoe UI", sans-serif'; ctx.fillStyle = 'rgba(5,6,11,.65)'; ctx.fillRect(x + 8, y + ch - 33, ctx.measureText(cell.label).width + 18, 25); ctx.fillStyle = '#dfe5f1'; ctx.fillText(cell.label, x + 17, y + ch - 15); }
    });
    document.title = 'sheet ready';
  }
  // Steps one move forward, taking a still at each of the times given.
  function strip(name, times, labels, o) {
    let last = 0;
    return times.map((t, i) => Object.assign({
      label: labels ? labels[i] : name + ' ' + t.toFixed(2),
      run() {
        if (!i) { F.reset(); N.reset(N.MOVES[name].phase || 1); N.m.x = (o && o.x) || 420; N.m.face = N.m.turn = 1; N.solve(N.m); N.play(name); }
        sim(null, t - last); last = t;
      },
    }, o || {}, { x: undefined }));
  }
  const SHEETS = {
    looks() {
      const st = (phase, corr, out) => () => { F.reset(); N.reset(phase); if (phase === 1) { N.m.corr = corr; for (let i = 0; i < out; i++) N.m.candles[i].lit = 0; } sim(phase === 1 ? 'idle1' : 'idle2', 2.3); };
      sheet([
        { run: st(1, 0.25, 0), label: 'Phase 1: holding', z: 2.2, dx: 20 }, { run: st(1, 0.85, 4), label: 'Phase 1: one candle left', z: 2.2 }, { run: st(2), label: 'Phase 2: given in', z: 2.2, dx: 14 },
        { run: st(1, 0.25, 0), z: 2.2, flat: true }, { run: st(1, 0.85, 4), z: 2.2, flat: true }, { run: st(2), z: 2.2, dx: 14, flat: true },
      ], 3, 700, 620, 2.2);
    },
    p1() { sheet([...strip('cuts', [0.55, 0.69, 1.08, 1.22, 1.75, 1.97], null, { dx: 40 }), ...strip('cuts', [2.35, 2.75, 2.9, 3.1, 3.6, 4.5], null, { dx: 40 }), ...strip('fall', [0.55, 0.95, 1.3, 1.5, 1.8, 2.6], null, { dx: 40, z: 1.25 }), ...strip('spill', [0.45, 1.1, 1.55, 1.85, 2.9, 3.6], null, { x: 640, z: 1.2 }), ...strip('walk', [0.8, 1.1, 1.4, 1.7, 2.0, 2.3])], 6, 400, 330, 1.45); },
    change() { sheet(strip('change', [0.9, 2.4, 3.2, 3.8, 4.2, 4.5, 5.9, 6.3, 7.3, 7.7, 8.3, 8.75, 9.4, 9.8, 10.5, 11.3, 11.75, 12.6], null, { x: 640, z: 1.35 }), 6, 400, 330, 1.35); },
    p2() { sheet([...strip('pounce', [0.6, 0.9, 1.16, 1.24, 1.4, 1.62, 2.0, 2.3, 2.75, 3.0, 3.24, 3.5], null, { dx: 20, z: 1.15 }), ...strip('thrash', [0.6, 0.78, 1.05, 1.3, 1.55, 1.75, 1.95, 2.1, 2.3, 2.5, 3.2, 4.0], null, { dx: 30, z: 1.25 }), ...strip('charge', [1.5, 1.95, 2.1, 2.25, 2.4, 2.55, 2.7, 2.95, 3.1, 3.3, 3.6, 4.4], null, { x: 200, z: 1.15 }), ...strip('howl', [0.5, 0.9, 1.1, 1.5, 2.2, 2.5], null, { x: 640, z: 1.05 })], 6, 400, 330, 1.2); },
    hero() { sheet([...strip('spill', [1.82], ['Phase 1: the spill'], { x: 640, z: 1.5 }), ...strip('howl', [1.2], ['Phase 2: the howl'], { x: 640, z: 1.5 })], 2, 1000, 720, 1.5); },
  };

  // ------------------------------------------------------------------ the page
  let slow = 1, paused = false, loop = 'all', order = Object.keys(N.MOVES), at = 0, lastT = 0, acc = 0;
  const btns = {};
  function choose(name) { N.play(name); for (const b in btns) btns[b].setAttribute('aria-pressed', String(b === name)); document.getElementById('note').textContent = N.MOVES[name].note + '.'; at = order.indexOf(name); }
  function buildUI() {
    for (const name of order) {
      const mv = N.MOVES[name], b = document.createElement('button');
      b.type = 'button'; b.textContent = mv.name; b.onclick = () => { loop = 'one'; sync(); choose(name); };
      document.getElementById('p' + mv.phase).appendChild(b); btns[name] = b;
    }
    const set = (id, fn) => { document.getElementById(id).onclick = () => { fn(); sync(); }; };
    set('all', () => { loop = loop === 'all' ? 'one' : 'all'; });
    set('slow', () => { slow = slow === 1 ? 0.25 : 1; });
    set('pause', () => { paused = !paused; });
    set('near', () => { zoom = zoom === 1.5 ? 2.2 : zoom === 2.2 ? 1 : 1.5; });
    set('shape', () => { shape = !shape; });
    sync();
  }
  function sync() {
    const on = (id, v) => document.getElementById(id).setAttribute('aria-pressed', String(v));
    on('all', loop === 'all'); on('slow', slow < 1); on('pause', paused); on('shape', shape);
    document.getElementById('near').textContent = zoom === 1.5 ? 'View: medium' : zoom === 2.2 ? 'View: close' : 'View: whole arena';
  }
  function size() {
    const r = cv.getBoundingClientRect(), d = Math.min(1.5, window.devicePixelRatio || 1);
    const w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
  }
  // (also used by checks while the page is hidden and frames are not running)
  N.advance = function (real) {
    acc += Math.min(0.05, real);
    while (acc >= 1 / 120) {
      acc -= 1 / 120;
      F.updateScreen(1 / 120);
      if (paused) continue;
      if (G.hitstop > 0) { G.hitstop -= slow / 120; continue; }
      const dt = slow / 120;
      if (N.tick(dt)) choose(loop === 'all' ? order[(at + 1) % order.length] : N.now);
      F.update(dt);
    }
    // keep him in view however narrow the page is, without looking past the ends of the arena
    const half = cv.width / cv.height * G.H / zoom / 2, want = half * 2 >= 1360 ? 640 : C(N.m.x + N.m.face * 30, half - 60, 1340 - half);
    camX = G.damp(camX, want, 5, real);
  };
  N.render = function () { size(); scene(ctx, cv.width, cv.height, { cx: camX, flat: shape }); if (!shape) { F.drawRipplesLocal(); G.post.finish(ctx, cv, 1 / 60); } };
  // The air ripples, through this page's own camera (the game's version asks its own).
  F.drawRipplesLocal = function () {
    if (!F.ripples.length) return;
    const k = cv.height / G.H, v = F.view(), z = v.z * zoom, fy = L(FLOOR - 0.36 * G.H / z + 8, F.cine.y, F.cine.k * 0.5), fx = L(camX, F.cine.x, F.cine.k);
    for (const r of F.ripples) {
      const u = 1 - r.life / r.max, cx = ((r.x - fx) * z) * k + cv.width / 2, cy = ((r.y - fy) * z + G.H / 2) * k;
      const R = (20 + r.r * G.ease.outCubic(u)) * k, w = (10 + 26 * r.p * (1 - u)) * k, s = 1 + 0.045 * r.p * (1 - u);
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R + w, 0, TAU); ctx.arc(cx, cy, Math.max(0.1, R - w), 0, TAU, true); ctx.clip();
      ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy); ctx.drawImage(cv, 0, 0); ctx.restore();
    }
  };
  function frame(t) { const real = Math.min(0.1, (t - lastT) / 1000 || 0); lastT = t; N.advance(real); N.render(); requestAnimationFrame(frame); }

  if (q.get('sheet')) SHEETS[q.get('sheet')]();
  else {
    buildUI(); N.reset(1); camX = N.m.x;
    if (q.get('move')) { loop = 'one'; sync(); }
    choose(q.get('move') || 'idle1'); size(); requestAnimationFrame(frame);
  }
})();
