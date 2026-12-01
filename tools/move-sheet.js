// Solfall - a contact sheet of one boss move, frame by frame, laid over the page (for looking at, not a test).
// Load it in the page console, then:
//   moveSheet({ boss: 'vigil', phase: 1, move: 'cuts', px: 500 })   // px: where the hero stands
// Options: variant (G.debug.variant), every (seconds between frames), n (frames), cols, zoom, from (seconds
// skipped), change: 1 (the scene between phases, in place of a move), enter: 1 (his entrance), blow: 'stagger' or 'kill' (in place of a move), zoom (cut out round the fight), at (centre that on x), bx (where the boss stands), hold(t) (called each step, to move the hero about). moveSheet.off() clears it.
(function () {
  'use strict';
  const D = 1 / 120;
  function settle(limit) { const B = G.boss; let t = 0; while (t < limit && (!B.active || B.invuln)) { G.step(D); t += D; } return t; }
  window.moveStage = function (o) {
    G.debug.freeze = true; G.debug.god = true; G.debug.forceAttack = 'none'; G.debug.variant = o.variant || '';
    G.startPractice(o.phase || 1, o.boss);
    if (o.seed) G.seed(o.seed);
    const t = o.enter ? 0 : settle(20);
    const P = G.player, B = G.boss;
    P.x = o.px == null ? 500 : o.px; P.y = G.FLOOR; P.vx = P.vy = 0;
    if (o.bx) B.body.x = o.bx;
    return t;
  };
  window.moveSheet = function (o) {
    moveStage(o);
    const B = G.boss, n = o.n || 15, cols = o.cols || 5, every = o.every || 0.12, cv = document.getElementById('game') || document.querySelector('canvas');
    const w = (o.width || 1280) / cols, rows = Math.ceil(n / cols), full = !o.zoom, h = full ? w * 9 / 16 : (o.height || 720) / rows;
    let sheet = document.getElementById('msheet');
    if (!sheet) { sheet = document.createElement('canvas'); sheet.id = 'msheet'; sheet.style.cssText = 'position:fixed;left:0;top:0;width:100vw;z-index:99999'; document.body.appendChild(sheet); }
    sheet.width = o.width || 1280; sheet.height = Math.round(h * rows);
    const x = sheet.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, sheet.width, sheet.height);
    G.debug.forceAttack = o.move || 'none'; B.forceNext = '';
    if (o.change) { G.practice.phase = 1; G.debug.nextPhase(); } // the change to the next phase
    if (o.blow) { // a blow that staggers him (blow=stagger) or fells him (blow=kill)
      if (o.blow === 'stagger') B.poise = B.poiseMax; else { B.phase = G.phasesOf(B); B.hp = 1; }
      const t = B.targets()[0]; B.damage(5, t, { x: t.cx, y: t.cy, dir: 1 });
    }
    let t = 0, i = 0, started = !o.move, t0 = 0;
    while (i < n && t < 30) {
      if (!started && B.attackName === o.move) { started = true; t0 = t; }
      if (started && t - t0 >= (o.from || 0) + i * every) {
        G.render();
        const cw = cv.width, ch = cv.height, cx = (i % cols) * w, cy = Math.floor(i / cols) * h;
        if (full) x.drawImage(cv, 0, 0, cw, ch, cx, cy, w, w * ch / cw);
        else { // cut out round the boss (or a fixed place: at)
          const q = cv.getContext('2d').getTransform(), k = cw / 1280, sw = w / o.zoom, sh = h / o.zoom;
          const mx = o.at == null ? (B.body.x + G.player.x) / 2 : o.at, sx = G.clamp(mx - sw / 2, 0, 1280 - sw), sy = G.FLOOR + 40 - sh;
          void q; x.save(); x.beginPath(); x.rect(cx, cy, w - 2, h - 2); x.clip();
          x.drawImage(cv, sx * k, sy * k, sw * k, sh * k, cx, cy, w, h); x.restore();
        }
        x.fillStyle = '#fff'; x.font = '11px sans-serif'; x.fillText((t - t0).toFixed(2), cx + 4, cy + 12);
        i++;
      }
      if (o.hold) o.hold(t - t0);
      G.step(D); t += D;
      if (started && o.move && B.attackName !== o.move) G.debug.forceAttack = 'none';
    }
    G.debug.forceAttack = 'none';
    return { frames: i, started, end: (t - t0).toFixed(2), boss: [Math.round(B.body.x), Math.round(B.body.y)], canvas: [cv.width, cv.height] };
  };
  window.moveSheet.off = function () { const s = document.getElementById('msheet'); if (s) s.remove(); };
  return 'move-sheet ready';
})();
