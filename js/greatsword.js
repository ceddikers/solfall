// Solfall - what Eos's greatsword does to the world round it (v3.4f)
// Asked: does it have "that wow factor that the katana has with its animations?" The katana is silence, speed and one
// cut; this is strain, impact and ruin. Motion, dark and broken stone, not bright light.
//   swings: the chop bites into the floor, the sweep drives the air before it, the rising cut tears a furrow up
//   a blow held: its force goes out behind him, his feet skid (he is only drawn moved), and the crack tears open
//   Reckoning: one crack splits the floor; with two the arena goes dark, and a beat after it lands the arena is torn,
//   stone hangs in the air and comes down, and the pieces of the sword fly home
// All of it is a picture. Nothing here is read by the fight, and it never draws from the fight's own dice. The dark lies
// behind the foe, its attacks and the hero, so it hides none of them. Times are on the clock on the wall.
(function () {
  'use strict';
  const GS = G.great = {}, TAU = G.TAU, FLOOR = G.FLOOR, INK = '#05030c', UV = '138,104,255', GOLD = '255,214,140';
  const OWE = '255,132,84', OWEHOT = '255,226,178', STONE = ['#150e1c', '#20162a', '#2b1e36'];
  const rnd = (a, b) => a + Math.random() * (b - a), cl = (v) => G.clamp(v, 0, 1), smooth = (v) => { v = cl(v); return v * v * (3 - 2 * v); };
  const out3 = (v) => 1 - Math.pow(1 - cl(v), 3);
  const HOLD = 0.3, CRASH = 0.92, HOME = 1.04; // after Reckoning lands with two cracks: the quiet, the stones down, the sword whole
  GS.HOLD = HOLD; GS.CRASH = CRASH; GS.HOME = HOME;
  // broken stone's own dust: dark, so that it hides no more than it has to
  const dust = (x, y, n, o) => G.fx.dust(x, y, n, Object.assign({ color: '62,52,78', a: 0.3 }, o));
  function thud(x, y, p, crack) {
    for (const d of [-1, 1]) dust(x + d * 10 * p, y, Math.round(2 + 2.5 * p), { dir: d, speed: [50, 150 + 170 * p], size: [5 + 2 * p, 9 + 5 * p], life: [0.4, 0.8], up: 34 });
    if (crack && y >= FLOOR - 1) G.fx.crack(x, Math.min(2, p), dark() ? UV : OWE);
    if (G.arena.gust) G.arena.gust(x, y - 20, p);
  }
  // slabs heaved up along a break: each is { u: how far along, h, w, l: which way it leans }
  const heave = (n, h) => Array.from({ length: n }, (_, i) => ({ u: (i + rnd(0.15, 0.85)) / n, h: h * rnd(0.5, 1), w: rnd(9, 17), l: rnd(-0.5, 0.5), c: STONE[i % 3] }));
  function drawHeave(ctx, list, x0, x1, y, p, k, rim) {
    for (const s of list) {
      const e = out3((p - s.u) / 0.16) * k * s.h * (1 - 0.55 * s.u);
      if (e < 0.5) continue;
      const x = G.lerp(x0, x1, s.u), w = s.w * (0.7 + e / 40);
      ctx.beginPath(); ctx.moveTo(x - w, y + 1); ctx.lineTo(x - w * 0.55 + s.l * e, y - e * 0.75); ctx.lineTo(x + s.l * e * 1.3, y - e); ctx.lineTo(x + w * 0.6 + s.l * e * 0.5, y - e * 0.4); ctx.lineTo(x + w, y + 1); ctx.closePath();
      ctx.fillStyle = s.c; ctx.fill(); ctx.strokeStyle = G.rgba(rim, 0.6); ctx.lineWidth = 1.2; ctx.stroke();
    }
  }
  let items = [], seq = null, skid = null, veil = 0, ducked = false;
  const snd = (n, o) => G.skins.play(n, o, G.player.hero);
  // (v3.5) the blade's own metal, where bits of it fly
  const metal = () => { const T = G.looks.of(G.player.hero); return (T && T.great && T.great.metal) || '58,23,39'; };
  const dark = () => !!(G.player.hero && G.skins.on && G.skins.on(G.player.hero));
  const quiet = (on) => { if (on === ducked) return; ducked = on; G.audio.duck(on ? 0.2 : 1); };
  GS.clear = function () { items = []; seq = null; skid = null; veil = 0; quiet(false); };
  GS.seq = () => seq;
  // where the sword was last drawn: his hand, its angle (as if he faced right) and its size. Only pictures read it.
  let blade = null;
  GS.mark = (x, y, ang, size) => { blade = { x, y, ang, size }; };
  const along = (P, m) => {
    const b = blade && Math.hypot(blade.x - P.x, blade.y - P.y) < 130 ? blade : { x: P.x + P.facing * 6, y: P.y - 44, ang: 0.4, size: 1 };
    const r = (6 + (m - 6) * b.size) * 1.3;
    return { x: b.x + P.facing * Math.cos(b.ang) * r, y: b.y + Math.sin(b.ang) * r, ang: b.ang, size: b.size };
  };
  GS.steel = (P) => along(P, 36);
  // the sword is in pieces in the air: only its stump is in his hands
  GS.away = () => !!(seq && seq.n >= 2 && seq.launched && seq.t < HOME);
  // it has landed and not yet been answered: the blade is still broken, where it fell (in how many places)
  GS.held = (a) => (seq && !seq.launched && seq.a === a ? seq.n : 0);
  // how far he is drawn from where he is (the skid of a held blow), and how hard he is braced against it
  GS.skidX = () => (skid ? skid.dir * 12 * out3(skid.t / 0.09) * (1 - smooth((skid.t - 0.16) / 0.34)) : 0);
  GS.brace = () => (skid ? 1 - smooth((skid.t - 0.12) / 0.34) : 0);

  const add = (k, life, o) => { if (items.length > 40) items.shift(); const it = Object.assign({ k, t: 0, life }, o); items.push(it); return it; };
  const jag = (n, w) => Array.from({ length: n }, () => rnd(-w, w));
  function stone(x, y, size, o) {
    const n = 5 + Math.floor(Math.random() * 3), pts = [];
    for (let i = 0; i < n; i++) { const a = (i + rnd(-0.25, 0.25)) / n * TAU, r = size * rnd(0.7, 1.1); pts.push(Math.cos(a) * r, Math.sin(a) * r * 0.8); }
    return Object.assign({ x, y, pts, size, c: STONE[Math.floor(Math.random() * 3)], rot: rnd(0, TAU), vr: rnd(-0.8, 0.8) }, o);
  }

  // ---------------------------------------------------------------- the swings
  // as the blade starts to move (player.js, swing())
  GS.swing = function (a, P) {
    if (!P.onGround || a.kind !== 'side') return;
    const x = P.x, y = P.y, d = a.dir;
    if (a.flat) { // a wall of air and dust, driven before it
      add('gale', 0.42, { x: x + d * 40, y, d });
      G.fx.ripple(x + d * 90, y - 34, 130, 0.3, 0.6);
      if (G.arena.gust) { G.arena.gust(x + d * 90, y - 20, 0.9); }
      for (let i = 0; i < 5; i++) dust(x + d * (30 + 26 * i), y, 2, { dir: d, speed: [120, 420], size: [5, 11], life: [0.3, 0.7], up: 26 });
    } else if (a.heavy && !a.reck) { // a furrow, and what was in it thrown up
      add('furrow', 1.5, { x: x + d * 22, y, d, len: 104, j: jag(10, 3), up: heave(7, 20) });
      snd('greatRip');
      for (let i = 0; i < 7; i++) {
        const u = i / 6, px = x + d * (30 + 92 * u);
        G.fx.burst(px, y - 4, { n: 2, color: '22,18,32', kind: 'chunk', angle: -Math.PI / 2 + d * 0.22, spread: 0.5, speed: [260 + 260 * u, 520 + 420 * u], life: [0.6, 1.1], size: [3, 5 + 5 * u], grav: 1500 });
        G.fx.burst(px, y - 2, { n: 1, color: GOLD, kind: 'spark', angle: -Math.PI / 2 + d * 0.5, spread: 0.7, speed: [160, 620], life: [0.12, 0.34], size: [1.4, 2.8], grav: 700 });
      }
      add('flung', 0.95, { y, list: Array.from({ length: 5 }, (_, i) => stone(x + d * (50 + 18 * i), y, rnd(5, 10), { vx: d * rnd(10, 90), vy: -rnd(420, 640) })) });
      dust(x + d * 80, y, 5, { speed: [30, 160], size: [6, 12], up: 120 });
      G.fx.kick(d * 2, -7);
    }
  };
  // as the blade meets the floor (the chop and Reckoning)
  GS.bite = function (a, P) {
    if (!P.onGround || a.kind !== 'side' || a.flat || (a.heavy && !a.reck)) return;
    const x = P.x + a.dir * 84, y = P.y, k = a.reck ? 1.5 + 0.4 * (a.owed || 0) : 1;
    snd('greatBite', { k });
    thud(x, y, a.reck ? 1.1 + 0.3 * a.charge : 0.8, !!a.reck);
    G.fx.shake(a.reck ? 9 : 5); G.fx.kick(a.dir * 2, 6 * k); P.squash = Math.min(P.squash, -0.1);
    add('slabs', 1.1, { x, y, d: a.dir, k, w: [rnd(20, 27), rnd(16, 22), rnd(12, 18)] });
    G.fx.burst(x, y - 4, { n: Math.round(7 * k), color: '22,18,32', kind: 'chunk', angle: -Math.PI / 2, spread: 1.5, speed: [160, 460 * k], life: [0.5, 1], size: [3, 7], grav: 1500 });
  };
  // as it is wrenched out again
  GS.pull = function (P) {
    const x = P.x + P.facing * 78;
    snd('greatPull');
    if (!P.onGround) return;
    G.fx.burst(x, P.y - 4, { n: 8, color: '22,18,32', kind: 'chunk', angle: -Math.PI / 2 - P.facing * 0.4, spread: 0.9, speed: [160, 460], life: [0.5, 0.9], size: [3, 7], grav: 1500 });
    dust(x, P.y, 3, { speed: [20, 130], size: [5, 10], up: 70 });
    G.fx.kick(-P.facing * 1.5, -2);
  };

  // ---------------------------------------------------------------- a blow held
  GS.caught = function (P, dir, n) {
    skid = { t: 0, dir, n };
    const y = P.y - 40;
    add('force', 0.36, { x: P.x + dir * 20, y, d: dir, j: jag(7, 1) });
    add('tear', 0.5, { n, done: false });
    G.fx.ripple(P.x, y, 220, 0.34, 1.1);
    G.fx.kick(dir * 9, 0);
    if (G.arena.gust) G.arena.gust(P.x + dir * 60, P.y - 20, 1.2);
    if (P.onGround) {
      add('skids', 0.9, { x: P.x, y: P.y, d: dir });
      dust(P.x + dir * 18, P.y, 7, { dir, speed: [140, 620], size: [5, 11], life: [0.35, 0.85], up: 60 });
      G.fx.burst(P.x + dir * 14, P.y - 3, { n: 6, color: '22,18,32', kind: 'chunk', angle: dir > 0 ? -0.5 : Math.PI + 0.5, spread: 0.7, speed: [140, 480], life: [0.4, 0.8], size: [2, 5], grav: 1400 });
    }
  };
  // Reckoning missed, or the time ran out: the pieces snap back into him
  GS.backfire = function (P, n) {
    seq = null; quiet(false);
    add('backfire', 0.3, { list: Array.from({ length: 3 + 3 * n }, (_, i) => { const a = i / (3 + 3 * n) * TAU + rnd(-0.2, 0.2); return { a, r: rnd(90, 150), s: rnd(5, 10), rot: rnd(0, TAU) }; }) });
  };

  // ---------------------------------------------------------------- Reckoning
  GS.land = function (a, n, x, P) {
    if (!n) return;
    const L = n >= 2 ? 520 : 170, y = FLOOR;
    const side = (d) => { const end = G.clamp(x + d * L, G.WALL_L, G.WALL_R), m = Math.max(5, Math.round(Math.abs(end - x) / 26)); return { end, j: jag(m, n >= 2 ? 7 : 4), m, up: heave(n >= 2 ? Math.round(m * 0.9) : 4, n >= 2 ? 44 : 24) }; };
    seq = { t: 0, n, x, y, d: a.dir, a, P, split: false, crashed: false, home: false, launched: false, sides: [side(-1), side(1)], air: jag(16, 1), stones: [], shards: [] };
    const N = n >= 2 ? 22 : 7;
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N * 2 - 1, sx = x + u * L * 0.86;
      if (sx < G.WALL_L + 10 || sx > G.WALL_R - 10) continue;
      seq.stones.push(stone(sx, y, rnd(6, n >= 2 ? 19 : 10) * (1 - 0.35 * Math.abs(u)), { h: (n >= 2 ? rnd(60, 210) : rnd(26, 60)) * (1 - 0.45 * Math.abs(u)), at: 0.05 + 0.1 * Math.abs(u), off: rnd(0, 0.07) }));
    }
    if (n >= 2) { quiet(true); snd('reckHush'); }
  };
  function splitNow(q) {
    q.split = true; quiet(false);
    snd('reckSplit', { n: q.n });
    G.fx.shake(q.n >= 2 ? 13 : 7); G.fx.kick(q.d * 3, 8); G.fx.ripple(q.x, q.y - 60, q.n >= 2 ? 420 : 170, 0.45, 1.1);
    if (q.n >= 2) G.fx.jolt(2);
    q.stones.forEach((s, i) => { if (i % 2) dust(s.x, q.y, 1, { speed: [20, 130], size: [5, 10], up: 150 }); });
  }
  function launch(q) {
    q.launched = true;
    if (q.n < 2) return;
    const P = q.P;
    for (let i = 0; i < 3; i++) { const b = along(P, [29, 43, 55][i]); q.shards.push({ i, x: b.x, y: Math.min(FLOOR - 10, b.y), rot: b.ang, k: b.size, t0: q.t, bow: rnd(60, 120) * (i % 2 ? -1 : 1) }); }
  }
  const hand = (P) => ({ x: P.x + P.facing * 6, y: P.y - 40 });

  GS.update = function (dt) {
    const P = G.player, fight = G.state === 'fight' || G.state === 'won';
    if (!fight) { if (veil || items.length || seq || ducked || skid) GS.clear(); return; }
    for (const it of items) {
      it.t += dt;
      if (it.k === 'gale' && it.t < 0.26 && Math.random() < 0.5) dust(it.x + it.d * 430 * it.t, it.y, 1, { dir: it.d, speed: [80, 260], size: [6, 12], life: [0.3, 0.6], up: 70 });
      else if (it.k === 'flung') for (const s of it.list) { s.vy += 1500 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * 5 * dt; if (s.vy > 0 && s.y > it.y - s.size * 0.5) { if (!s.down) { s.down = true; dust(s.x, it.y, 1, { speed: [10, 70], size: [4, 8] }); } s.y = it.y - s.size * 0.5; s.vx = 0; s.vy = 0; s.vr = 0; } }
      else if (it.k === 'tear' && !it.done && it.t > 0.09) {
        it.done = true; snd('oweTear', { n: it.n });
        const { x, y } = GS.steel(P);
        G.fx.burst(x, y, { n: 9, color: dark() ? '10,6,20' : metal(), kind: 'shard', speed: [120, 460], life: [0.3, 0.7], size: [3, 6], grav: 1000 });
        G.fx.burst(x, y, { n: 8, color: OWE, kind: 'spark', speed: [120, 420], life: [0.14, 0.4], size: [1.4, 2.6] });
      }
    }
    items = items.filter((it) => it.t < it.life);
    if (skid) {
      skid.t += dt;
      if (P.onGround && skid.t < 0.14) dust(P.x + skid.dir * 8, P.y, 1, { dir: skid.dir, speed: [60, 220], size: [4, 8], life: [0.25, 0.5] });
      if (skid.t > 0.5) skid = null;
    }
    // the dark: gathering while a Reckoning with two cracks is raised, deepest in the quiet after it lands
    const a = P.reck, up = a && !a.landed && P.atk === a && (a.swung ? a.owed : P.debt ? P.debt.list.length : 0) >= 2;
    let want = up ? 0.5 * smooth(a.t / 0.4) : 0;
    const q = seq;
    if (q) {
      q.t += dt;
      if (q.n >= 2) want = q.t < HOLD ? 0.82 : q.t < CRASH ? 0.5 : 0;
      const when = q.n >= 2 ? HOLD : 0.12, crash = q.n >= 2 ? CRASH : 0.6;
      if (!q.launched && (q.t >= when || P.atk !== q.a)) launch(q);
      if (!q.split && q.t >= when) splitNow(q);
      if (!q.crashed && q.t >= crash) {
        q.crashed = true; snd('reckCrash', { n: q.n });
        G.fx.shake(q.n >= 2 ? 10 : 5); G.fx.kick(0, q.n >= 2 ? 8 : 3); if (q.n >= 2) G.fx.jolt(1.6);
        for (const s of q.stones) {
          dust(s.x, q.y, 1, { speed: [30, 190], size: [5, 9 + s.size * 0.3], up: 50 });
          G.fx.burst(s.x, q.y - 3, { n: 2, color: '22,18,32', kind: 'chunk', angle: -Math.PI / 2, spread: 1.8, speed: [80, 300], life: [0.3, 0.7], size: [2, 2 + s.size * 0.3], grav: 1400 });
        }
      }
      if (q.n >= 2 && !q.home && q.t >= HOME) {
        q.home = true; snd('reckForge');
        const h = hand(P);
        G.fx.shake(5); G.fx.kick(-P.facing * 4, 0); G.fx.ripple(h.x, h.y, 120, 0.28, 0.8);
        G.fx.glint(h.x - P.facing * 24, h.y - 18, 24, dark() ? UV : GOLD, 0.2);
        G.fx.burst(h.x, h.y, { n: 12, color: OWE, kind: 'spark', speed: [140, 520], life: [0.14, 0.4], size: [1.4, 2.8] });
      }
      if (q.t > 2.1) seq = null;
    }
    veil += (want - veil) * (1 - Math.exp(-(want > veil ? 14 : 7) * dt));
    if (veil < 0.004 && !want) veil = 0;
  };

  // ---------------------------------------------------------------- drawing
  const poly = (ctx, p) => { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); ctx.closePath(); };
  function drawStone(ctx, s, x, y, a, rim, turn) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(s.rot + (turn || 0)); ctx.globalAlpha = a;
    poly(ctx, s.pts); ctx.fillStyle = s.c; ctx.fill(); ctx.strokeStyle = G.rgba(rim, 0.55); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
  }
  // behind everything that fights: the dark, and the tear in the air
  GS.drawBack = function (ctx) {
    if (veil > 0) { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(4,2,8,' + veil.toFixed(3) + ')'; ctx.fillRect(G.cam.x - 80, -120, G.W + 160, G.H + 240); }
    const q = seq;
    if (!q || q.n < 2 || !q.split) return;
    const u = q.t - HOLD, open = out3(u / 0.1) * (1 - smooth((u - 0.3) / 0.6)), reach = out3(u / 0.13), N = q.air.length, dk = dark(), L = [], R = [];
    if (open <= 0.01) return;
    for (let i = 0; i < N; i++) {
      const v = i / (N - 1) * reach, w = 30 * open * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1)) * (0.65 + 0.35 * Math.abs(q.air[i])), x = q.x - q.d * 150 * (1 - v) + q.air[i] * 9, y = q.y - 470 * (1 - v);
      L.push(x - w, y); R.unshift(x + w, y);
    }
    ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round';
    poly(ctx, L.concat(R));
    for (const [lw, al] of [[34, 0.1], [20, 0.14], [9, 0.24]]) { ctx.strokeStyle = G.rgba(dk ? UV : OWE, al * open); ctx.lineWidth = lw; ctx.stroke(); }
    ctx.fillStyle = '#000'; ctx.fill();
    ctx.strokeStyle = G.rgba(dk ? UV : OWE, 0.85 * open); ctx.lineWidth = 2.2; ctx.stroke();
    ctx.restore();
  };
  // on the floor, under the foe
  GS.drawGround = function (ctx) {
    const dk = dark(), rim = dk ? UV : OWE;
    ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const it of items) {
      const f = Math.min(1, (it.life - it.t) / (it.life * 0.5));
      if (it.k === 'slabs') {
        const e = out3(it.t / 0.07) * (1 - 0.45 * smooth((it.t - 0.35) / 0.5));
        it.w.forEach((w, i) => {
          const s = i === 1 ? -1 : 1, bx = it.x + it.d * s * (9 + 15 * (i === 2 ? 1.9 : 1) * it.k * 0.8);
          ctx.save(); ctx.globalAlpha = f; ctx.translate(bx, it.y + 2); ctx.rotate(-it.d * s * 0.62 * e);
          poly(ctx, [-w * 0.5, 0, -w * 0.44, -8 * it.k * e, w * 0.5, -5 * it.k * e, w * 0.56, 0]); ctx.fillStyle = STONE[i]; ctx.fill();
          ctx.strokeStyle = G.rgba(rim, 0.4); ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
        });
        ctx.globalAlpha = f; ctx.fillStyle = INK; poly(ctx, [it.x - 15 * it.k, it.y, it.x + 15 * it.k, it.y, it.x + it.d * 6, it.y + 11 * it.k]); ctx.fill(); ctx.globalAlpha = 1;
      } else if (it.k === 'furrow') {
        const p = out3(it.t / 0.14), n = it.j.length, top = [], bot = [];
        for (let i = 0; i < n; i++) { const u = i / (n - 1) * p, x = it.x + it.d * it.len * u; top.push(x, it.y - 1); bot.unshift(x, it.y + 2 + 8 * Math.sin(Math.PI * Math.min(1, 0.15 + u)) + it.j[i]); }
        ctx.globalAlpha = f; drawHeave(ctx, it.up, it.x, it.x + it.d * it.len, it.y, p, 1, rim); poly(ctx, top.concat(bot)); ctx.fillStyle = INK; ctx.fill(); ctx.strokeStyle = G.rgba(rim, 0.6 * (1 - smooth(it.t / 0.8))); ctx.lineWidth = 1.4; ctx.stroke(); ctx.globalAlpha = 1;
      } else if (it.k === 'skids') {
        ctx.globalAlpha = f; ctx.strokeStyle = INK; ctx.lineWidth = 3;
        for (const o of [-9, 11]) { ctx.beginPath(); ctx.moveTo(it.x + o, it.y + 2); ctx.lineTo(it.x + o + it.d * 16 * out3(it.t / 0.1), it.y + 2); ctx.stroke(); }
        ctx.globalAlpha = 1;
      } else if (it.k === 'gale') {
        const x = it.x + it.d * 300 * out3(it.t / it.life) * 0.62, a = 0.4 * (1 - it.t / it.life);
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = G.rgba(dk ? UV : '210,190,205', a * (1 - 0.25 * i)); ctx.lineWidth = 5 - 1.4 * i;
          ctx.beginPath(); ctx.moveTo(x - it.d * (18 + 18 * i), it.y - 76 + 9 * i); ctx.quadraticCurveTo(x + it.d * (22 - 16 * i), it.y - 40, x - it.d * (10 + 18 * i), it.y - 2); ctx.stroke();
        }
      } else if (it.k === 'flung') for (const s of it.list) drawStone(ctx, s, s.x, s.y, f, rim);
    }
    const q = seq;
    if (q && q.split) {
      const when = q.n >= 2 ? HOLD : 0.12, crash = q.n >= 2 ? CRASH : 0.6, u = q.t - when, fade = 1 - smooth((q.t - crash - 0.25) / 0.8), W = (q.n >= 2 ? 24 : 13) * out3(u / 0.1), sunk = 1 - 0.6 * smooth((q.t - crash) / 0.14);
      q.sides.forEach((s) => {
        const p = out3(u / (q.n >= 2 ? 0.17 : 0.12)), top = [q.x, q.y - 1], bot = [];
        for (let i = 1; i <= s.m; i++) { const v = i / s.m; if (v > p) break; const x = G.lerp(q.x, s.end, v); top.push(x, q.y - 1 + Math.max(-2, s.j[i - 1] * 0.3)); bot.push([x, q.y + 3 + W * (1 - 0.8 * v) + s.j[i - 1]]); }
        const pts = top.slice(); for (let i = bot.length - 1; i >= 0; i--) pts.push(bot[i][0], bot[i][1]); pts.push(q.x, q.y + 3 + W * 1.5);
        ctx.globalAlpha = fade; drawHeave(ctx, s.up, q.x, s.end, q.y, p, sunk, rim); poly(ctx, pts); ctx.fillStyle = INK; ctx.fill(); ctx.strokeStyle = G.rgba(rim, 0.8); ctx.lineWidth = 1.6; ctx.stroke();
        // in the corrupted skin it bleeds
        if (dk) bot.forEach((b, i) => { if (i % 2) return; const fall = ((u * 46 + i * 13) % 34); ctx.fillStyle = G.rgba(UV, 0.75 * (1 - fall / 34)); ctx.beginPath(); ctx.ellipse(b[0], b[1] + fall, 1.8, 4.5, 0, 0, TAU); ctx.fill(); });
      });
      ctx.globalAlpha = 1;
      for (const s of q.stones) {
        const t = u - s.at, down = crash - when + s.off;
        if (t < 0) continue;
        const rise = out3(t / 0.2) * s.h + 7 * smooth((t - 0.2) / 0.5), drop = cl((u - (down - 0.13)) / 0.13), y = q.y - s.size * 0.5 - rise * (1 - drop * drop);
        drawStone(ctx, s, s.x, y, fade, rim, s.vr * Math.min(t, down));
      }
    }
    ctx.restore();
  };
  // over the hero: the force behind him, the pieces flying home, or back into him
  GS.drawFront = function (ctx) {
    const P = G.player, dk = dark();
    ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const it of items) {
      if (it.k === 'force') {
        const u = out3(it.t / it.life), a = 1 - it.t / it.life;
        it.j.forEach((j, i) => {
          const s = i - 3, x0 = it.x + it.d * (10 + 120 * u), y0 = it.y + s * (9 + 13 * u);
          ctx.strokeStyle = G.rgba(dk ? UV : i % 2 ? OWE : '228,208,220', 0.8 * a); ctx.lineWidth = (4 - 0.7 * Math.abs(s)) * a + 0.4;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + it.d * (34 + 20 * j + 30 * (1 - u)), y0 + s * 5); ctx.stroke();
        });
      } else if (it.k === 'backfire') {
        const u = cl(it.t / (it.life * 0.7)), k = 1 - u * u, a = Math.min(1, (it.life - it.t) / 0.08);
        for (const s of it.list) {
          ctx.save(); ctx.globalAlpha = a; ctx.translate(P.x + Math.cos(s.a) * s.r * k, P.y - 38 + Math.sin(s.a) * s.r * k); ctx.rotate(s.a + Math.PI);
          poly(ctx, [-s.s, -s.s * 0.4, s.s * 1.5, 0, -s.s, s.s * 0.5]); ctx.fillStyle = dk ? INK : metal() === '58,23,39' ? '#3a1727' : G.rgba(metal(), 1); ctx.fill(); ctx.strokeStyle = G.rgba(dk ? UV : OWE, 1); ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
        }
      }
    }
    const q = seq;
    if (GS.away()) {
      const h = hand(P);
      for (const s of q.shards) {
        const u = smooth((q.t - s.t0 - 0.05 * s.i) / (HOME - s.t0 - 0.05 * s.i)), e = u * u, bow = Math.sin(Math.PI * e) * s.bow;
        const x = G.lerp(s.x, h.x, e), y = G.lerp(s.y, h.y, e) - Math.abs(bow) * 0.9, k = G.lerp(s.k, 1, e) * 1.3;
        ctx.save(); ctx.translate(x, y); ctx.scale(P.facing, 1); ctx.rotate(G.lerp(s.rot, -2.5, e) + Math.sin(Math.PI * e) * (s.i - 1) * 1.6); ctx.scale(k, k);
        G.forms.greatPiece(ctx, s.i + 1, G.looks.tone(P.hero), P.hero.col, P.hero.hot);
        ctx.restore();
      }
    }
    ctx.restore();
  };

  // ---------------------------------------------------------------- sounds
  const A = G.audio, S = A.synth;
  A.define('greatBite', (o) => { const k = (o && o.k) || 1; S.noise({ dur: 0.2 + 0.1 * k, vol: 0.24, type: 'lowpass', f0: 1400, f1: 140 }); S.tone({ type: 'sine', f0: 120, f1: 38, dur: 0.24 + 0.1 * k, vol: 0.3 }); S.noise({ dur: 0.05, vol: 0.16, f0: 3400, f1: 1600, q: 2 }); });
  A.define('greatPull', () => { S.noise({ dur: 0.2, vol: 0.12, type: 'bandpass', f0: 300, f1: 1300, q: 1.6, attack: 0.08 }); S.tone({ type: 'triangle', f0: 92, f1: 148, dur: 0.2, vol: 0.07 }); });
  A.define('greatRip', () => { S.noise({ dur: 0.34, vol: 0.22, type: 'bandpass', f0: 240, f1: 2400, q: 0.9 }); for (let i = 0; i < 4; i++) S.noise({ dur: 0.05, delay: 0.05 + i * 0.045, vol: 0.1, f0: 900 + 300 * i, f1: 500, q: 2 }); });
  A.define('oweTear', (o) => { const n = (o && o.n) || 1; for (let i = 0; i < 3 + n; i++) S.noise({ dur: 0.05, delay: i * 0.03, vol: 0.17, f0: 5200 - 600 * i, f1: 1800, q: 3 }); S.tone({ type: 'triangle', f0: 310 / n, f1: 180 / n, dur: 0.45, vol: 0.1 }); });
  A.define('reckHush', () => { S.tone({ type: 'sine', f0: 52, f1: 44, dur: 0.34, vol: 0.2, attack: 0.1 }); });
  A.define('reckSplit', (o) => { const n = (o && o.n) || 1; for (let i = 0; i < 2 + 2 * n; i++) S.noise({ dur: 0.1, delay: i * 0.028, vol: 0.2, f0: 3000 - 350 * i, f1: 500, q: 1.4 }); S.noise({ dur: 0.35 + 0.3 * n, vol: 0.26, type: 'lowpass', f0: 900, f1: 90 }); S.tone({ type: 'sine', f0: 84, f1: 28, dur: 0.4 + 0.25 * n, vol: 0.36 }); });
  A.define('reckCrash', (o) => { const n = (o && o.n) || 1; for (let i = 0; i < 3 * n; i++) { S.noise({ dur: 0.14, delay: i * 0.03, vol: 0.14, type: 'lowpass', f0: 1200 - 80 * i, f1: 160 }); S.tone({ type: 'sine', f0: 110 - 6 * i, f1: 42, dur: 0.16, delay: i * 0.03, vol: 0.14 }); } });
  A.define('reckForge', () => { [0, 0.035, 0.07].forEach((d, i) => S.noise({ dur: 0.05, delay: d, vol: 0.16, f0: 2600 + 700 * i, f1: 1500, q: 3 })); S.tone({ type: 'triangle', f0: 196, f1: 194, dur: 0.9, delay: 0.07, vol: 0.12 }); S.tone({ type: 'triangle', f0: 294, f1: 293, dur: 0.6, delay: 0.07, vol: 0.06 }); });
  Object.assign(A.vary, { greatBite: 1, greatPull: 1, greatRip: 0.8, oweTear: 0.5 });
})();
