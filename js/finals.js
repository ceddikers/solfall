// Solfall - the last fight (v3.3d): which boss a run ends in, and what the road lets on.
// After the sixth trial the last portal opens on one of these. Sol is always the first one beaten; after that
// each run may end in another, likelier the more corrupted portals have been won in it. One hidden roll, made
// as the run begins and saved with it, is held against those odds whenever it is asked, so a corrupted win can
// still change who waits until you go in. A daily trial draws from its day alone.
// Nothing in the game states any of this. What the road shows (candles, music, drips, a figure, a word from the
// merchant) goes by the corrupted wins, never by the roll, and is not shown where those change nothing: before
// Sol has been beaten, and in a daily trial.
// To look at the road's signs, on a copy run from this computer: ?candles=3 shows it as after three corrupted
// wins. It changes nothing but what is drawn and heard.
'use strict';
(function () {
  const FI = G.finals = {};
  const F = G.fx, FLOOR = G.FLOOR, C = G.clamp, TAU = G.TAU;
  const GOLD = '255,190,96', GHOT = '255,240,208', UV = '138,104,255';
  const LOCAL = /^(localhost|127\.0\.0\.1|)$/.test(location.hostname);

  // The finals. odds(n): the chance of it after n corrupted wins; what is left over is Sol's. Another joins here.
  FI.LIST = [
    { id: 'sol' },
    { id: 'vigil', odds: (n) => [0.2, 0.4, 0.6, 0.8, 0.9][Math.min(4, n)] },
  ];
  G.isFinal = (id) => FI.LIST.some((f) => f.id === id);
  const solBeaten = () => Object.keys(G.store.load('sol', {}) || {}).length > 0;

  // who waits behind the last portal, as things stand
  FI.pick = function (run) {
    const done = run.beaten.find(G.isFinal);
    if (done) return done;
    if (G.isFinal(run.current)) return run.current; // (gone in: it is settled)
    const list = FI.LIST.filter((f) => G.bosses[f.id]);
    if (run.daily) return list[run.hashSeed(run.daily + '|final') % list.length].id;
    if (!solBeaten()) return 'sol';
    let r = run.finalRoll;
    for (const f of list) {
      if (!f.odds) continue;
      const p = f.odds(run.cleansed.length);
      if (r < p) return f.id;
      r -= p;
    }
    return 'sol';
  };

  // ------------------------------------------------------------------ Oren's record (solfall.vigil: see skins.js)
  const record = (o) => G.store.save('vigil', Object.assign({}, G.store.load('vigil', {}) || {}, o));
  FI.met = function () {
    if (G.practice || G.boss.id !== 'vigil' || !G.meta.earning() || (G.store.load('vigil', {}) || {}).met) return;
    record({ met: true });
  };
  // beaten in a run: the corrupted skin is won for that hero. Returns it the first time.
  FI.won = function (hero) {
    if (!G.meta.earning()) return null;
    const won = Object.assign({}, (G.store.load('vigil', {}) || {}).won), first = !won[hero];
    won[hero] = (won[hero] || 0) + 1;
    record({ met: true, won });
    return first ? G.VIGIL_COSTUME[hero] || null : null;
  };
  // Who the proving ring offers besides the trials' own. Oren is a surprise: not until he is met in a run
  // (on a copy run from this computer, always).
  G.practiceIds = () => G.PRACTICE_IDS.filter((id) => id !== 'vigil' || LOCAL || G.skins.known());

  // ------------------------------------------------------------------ the road's signs
  const SHOW = LOCAL && /[?&]candles=(\d)/.exec(location.search);
  // how many corrupted wins the road shows, or -1 for no signs at all
  FI.signs = function () {
    const run = G.run;
    if (SHOW) return Math.min(5, +SHOW[1]);
    if (G.state !== 'rest' || run.daily || run.runWon() || !solBeaten()) return -1;
    return Math.min(5, run.cleansed.length);
  };
  // the road's music, in semitones below itself (audio.js)
  let shown = -1;
  FI.low = () => (G.state === 'rest' && shown > 0 ? shown * 0.5 : 0);

  const CANDLES = [400, 735, 1265, 1505, 1712]; // (in the gaps between what stands along the road)
  const LINES = [G.T('“Did you light those?”'), G.T('“Someone was here before you.”')];
  let fig = null, line = '';
  FI.enterRoad = function () {
    shown = FI.signs(); fig = null; line = '';
    if (shown >= 2 && Math.random() < 0.5) fig = { x: 2230, k: 1, gone: false };
    if (shown >= 1 && (SHOW || G.run.offerKind === 'relic') && Math.random() < 0.6) line = G.pick(LINES); // (just back from a corrupted portal)
  };
  FI.update = function (dt, REST) {
    const P = G.player;
    shown = FI.signs();
    if (shown > 0 && Math.random() < dt * shown * 1.6) { // black drips
      F.spawn({ kind: 'chunk', x: G.cam.x + G.rand(0, G.W), y: FLOOR - G.rand(150, 520), vx: 0, vy: 20, grav: 700, size: G.rand(1.6, 3.2), life: G.rand(0.5, 1), color: '6,4,14', rot: 0, vr: 0 });
    }
    if (fig) { // gone before you can reach it
      if (Math.abs(P.x - fig.x) < 420) fig.gone = true;
      if (fig.gone) { fig.k = Math.max(0, fig.k - dt * 1.4); if (fig.k <= 0) fig = null; }
    }
    if (line && REST.near && REST.near.id === 'merchant') { REST.msg = line; REST.msgT = 3.4; line = ''; }
  };
  FI.state = () => ({ shown, fig, line }); // (for tests)

  function flame(ctx, x, y, h, t, black) {
    const s = Math.sin(t * 8) * 1.2, w = h * 0.34;
    const tear = (k) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x - w * 1.4 * k, y - 2, x - w * k, y - h * 0.55 * k, x + s * k, y - h * k); ctx.bezierCurveTo(x + w * k, y - h * 0.55 * k, x + w * 1.4 * k, y - 2, x, y); };
    G.draw.glow(ctx, black ? UV : GOLD, x, y - h * 0.4, h * 2.4, black ? 0.35 : 0.5);
    tear(1);
    if (black) { ctx.fillStyle = '#05030c'; ctx.fill(); ctx.strokeStyle = G.rgba(UV, 0.95); ctx.lineWidth = 1.3; ctx.stroke(); return; }
    ctx.fillStyle = G.rgba(GOLD, 0.95); ctx.fill();
    tear(0.55); ctx.fillStyle = G.rgba(GHOT, 0.95); ctx.fill();
  }
  FI.flame = flame;
  const near = (x, r) => x > G.cam.x - r && x < G.cam.x + G.W + r;

  // five candles on iron stands: one burns black for each corrupted win
  FI.drawRoad = function (ctx, t) {
    if (shown < 0) return;
    ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'round';
    CANDLES.forEach((x, i) => {
      if (!near(x, 80)) return;
      const black = i < shown, y = FLOOR - 92;
      ctx.strokeStyle = '#151020'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, FLOOR); ctx.lineTo(x, y + 4); ctx.moveTo(x - 13, FLOOR); ctx.quadraticCurveTo(x - 3, FLOOR - 4, x, FLOOR - 18); ctx.quadraticCurveTo(x + 3, FLOOR - 4, x + 13, FLOOR); ctx.stroke();
      ctx.fillStyle = '#1d1629'; G.draw.poly(ctx, [x - 12, y, x + 12, y, x + 7, y + 7, x - 7, y + 7]); ctx.fill();
      ctx.strokeStyle = G.rgba(black ? UV : GOLD, 0.5); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.lineTo(x + 12, y); ctx.stroke();
      ctx.fillStyle = black ? '#3c374c' : '#bea57a'; ctx.fillRect(x - 4, y - 20, 8, 20);
      if (black) { // it runs, and drips
        const q = (t * 0.4 + i * 0.37) % 1;
        ctx.fillStyle = '#05030c'; G.draw.poly(ctx, [x - 4, y - 20, x + 4, y - 20, x + 3, y - 6, x + 1, y - 12, x - 2, y - 2]); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x - 8, y + 8 + (FLOOR - y - 8) * q * q, 1.8, 3.4, 0, 0, TAU); ctx.fill();
      }
      flame(ctx, x, y - 20, 17, t + i, black);
    });
    ctx.restore();
  };
  // far off in the mist, with five small lights on its back
  FI.drawFigure = function (ctx, t) {
    if (!fig || !near(fig.x, 100)) return;
    const x = fig.x, y = FLOOR - 4, k = fig.k;
    ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.62 * k;
    ctx.fillStyle = '#100c20';
    G.draw.poly(ctx, [x - 11, y, x - 9, y - 36, x - 14, y - 58, x - 9, y - 69, x - 2, y - 71, x - 1, y - 80, x + 5, y - 83, x + 10, y - 77, x + 8, y - 68, x + 14, y - 60, x + 10, y - 34, x + 12, y]); ctx.fill();
    G.draw.poly(ctx, [x - 18, y, x - 20, y - 56, x - 24, y - 58, x - 17, y - 67, x - 10, y - 58, x - 15, y - 56, x - 15, y]); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const cx = x + 15 + i * 4.5, cy = y - 60 - Math.sin((i + 1) / 6 * Math.PI) * 28;
      ctx.globalAlpha = k * (0.75 + 0.25 * Math.sin(t * 5 + i * 2));
      ctx.drawImage(F.glow(GOLD), cx - 9, cy - 9, 18, 18);
      ctx.fillStyle = G.rgba(GHOT, 0.95); ctx.fillRect(cx - 1, cy - 2, 2, 4);
    }
    ctx.restore();
  };
  // Oren's portal: dark, with five candles before it that go out one by one as you come
  FI.drawPortal = function (ctx, t, x, hw) {
    const d = Math.abs(G.player.x - x);
    ctx.save(); ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 5; i++) {
      const cx = x + (i - 2) * (hw + 24) / 2, cy = FLOOR - 20, lit = C((d - 150 - i * 75) / 40, 0, 1);
      ctx.fillStyle = lit > 0.05 ? '#bea57a' : '#4a4658'; ctx.fillRect(cx - 4, cy - 20 - (i % 2) * 7, 8, 20 + (i % 2) * 7);
      if (lit > 0.05) flame(ctx, cx, cy - 20 - (i % 2) * 7, 16 * lit, t + i, false);
      else { ctx.strokeStyle = 'rgba(150,150,176,0.35)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cx, cy - 22 - (i % 2) * 7); ctx.quadraticCurveTo(cx + 5 * Math.sin(t * 2 + i), cy - 34, cx + 3 * Math.sin(t * 1.4 + i), cy - 48); ctx.stroke(); }
    }
    ctx.restore();
  };
})();
