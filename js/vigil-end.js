// Solfall - how Oren's fight ends (v3.3c; the fight is vigil.js, his body vigil-model.js).
//   THE HOLD. At 12% of his health nothing can hurt him more. His gold eye opens, and he throws himself into
//     the middle of the nave and drives his own sword-leg through the floor. What is in him tears up out of
//     his back to get away: a black tree with five ledges, and one of his black flames on each.
//   THE CLIMB. Turn the flames gold, from the lowest up. Only the next one is awake, and the thorns round it
//     open only when you are close. The tree strikes out of its trunk (an eye opens at the height it will
//     come; two eyes, two blows), sheds drops from above, and floods the floor with spears.
//   THE LAST BLOW. He holds himself open for it. Each hero has their own, and each takes the beast off the
//     man in its own way (what comes away is a picture of it as it was: the husk).
//   THE SALUTE. The change cut it short. He finishes it. Then his watch is over (B.deathScene).
// On a copy run from this computer, ?finale on the address starts practice in his second phase just above 12%.
'use strict';
(function () {
  const B = G.bosses.vigil, N = G.vigil, X = B.tools, { POSE, go, at, spear, spray, clank } = X;
  const { wait, tween } = G.seq;
  const E = G.ease, L = G.lerp, C = G.clamp, TAU = G.TAU, FLOOR = G.FLOOR, F = G.fx, H = G.hazards, K = G.kit, D = G.draw, DANGER = G.COL.danger;
  const AU = G.audio, S = AU.synth, P = G.player, WL = G.WALL_L, WR = G.WALL_R, MID = 640;
  const { GOLD, GHOT, UV, UHOT, VOID } = N;
  const INK = { boss: UV, hot: UHOT };
  const HOLD = 0.12, NEED = 5, NEAR = 150; // (NEAR: a flame opens to someone on its own ledge, the lowest from the floor too)
  const hash = (n) => { const s = Math.sin(n * 91.7 + 4.3) * 43758.5453; return s - Math.floor(s); };

  // ------------------------------------------------------------------ sounds
  AU.define('vBell', (o) => { const v = (o && o.vol) || 1; for (const [k, d, a] of [[1, 3, 0.12], [2.01, 2.2, 0.06], [2.76, 1.5, 0.045], [5.4, 0.7, 0.02]]) S.tone({ type: 'sine', f0: 147 * k, dur: d, vol: a * v, attack: 0.004 }); });
  AU.define('vLit', (o) => { const n = (o && o.n) || 0, f = [294, 349, 440, 523, 587][n] || 294; S.noise({ dur: 0.35, vol: 0.1, type: 'bandpass', f0: 700, f1: 3000, q: 0.8, attack: 0.06 }); for (const k of [1, 1.5, 2]) S.tone({ type: 'triangle', f0: f * k, dur: 1.1, vol: 0.07 / k, attack: 0.02 }); });
  AU.define('vKnot', () => { S.noise({ dur: 0.3, vol: 0.12, type: 'lowpass', f0: 300, f1: 1300, q: 4, attack: 0.16 }); S.tone({ type: 'sawtooth', f0: 70, f1: 116, dur: 0.3, vol: 0.06, attack: 0.16 }); });
  AU.define('vGob', () => { S.noise({ dur: 0.12, vol: 0.16, type: 'lowpass', f0: 1100, f1: 240, q: 2.4 }); S.tone({ type: 'sine', f0: 210, f1: 80, dur: 0.1, vol: 0.1 }); });
  AU.define('vTear', () => { for (let i = 0; i < 9; i++) S.noise({ dur: 0.07, delay: i * 0.06, vol: 0.2 - i * 0.012, type: 'lowpass', f0: 500 + i * 160, q: 2 }); S.tone({ type: 'sawtooth', f0: 48, f1: 96, dur: 0.9, vol: 0.14, attack: 0.3 }); });
  AU.define('vBurn', () => { S.noise({ dur: 1.7, vol: 0.14, type: 'bandpass', f0: 500, f1: 2200, q: 0.6, attack: 0.5 }); for (const f of [220, 277, 330]) S.tone({ type: 'sine', f0: f, dur: 1.9, vol: 0.04, attack: 0.7 }); });
  for (const n of ['vKnot', 'vGob']) AU.vary[n] = 1.5;

  // ------------------------------------------------------------------ the hold
  // [x, width, top] of each ledge, lowest first, and where along it its flame stands
  const LEDGES = [[690, 150, 510], [440, 150, 425], [690, 140, 340], [460, 130, 258], [570, 140, 180]];
  const AT = [0.84, 0.16, 0.84, 0.18, 0.5];
  G.arena.LAYOUTS.vigil[3] = LEDGES;

  B.holdHp = () => (B.phase === 2 && !B.spent ? Math.ceil(B.maxHp * HOLD) : 0);
  B.onHold = function () {
    if (B.tree || B.spent) return;
    B.interrupt();
    B.staggered = false; B.poise = 0; B.steadfast = true; B.inScene = true;
    B.tree = { k: 0, t: 0, lit: 0, burn: 0, on: false, flames: [], knots: [], floorT: 0, last: '' };
    B.script = holdScript();
  };
  // only the flames can be struck until they are all lit
  B.blocked = () => !!B.tree;
  B.bound = () => !!B.tree || B.spent; // (nothing staggers him now)
  // any blow once he is down is the last one. It begins from tick, not from inside the hero's own attack.
  B.onLastHit = function () { B.wantEnd = true; };

  const setup0 = B.setup;
  B.setup = function () {
    B.tree = null; B.spent = false; B.freed = false; B.stays = false; B.husk = null; B.gift = null; B.wantFall = false; B.wantEnd = false; B.steadfast = false;
    setup0();
    const m = B.m, b = B.body;
    m.mend = 0;
    // (v3.3d) risen again after he felled you in his second phase (game.js G.riseAgain): straight into it
    B.risen = G.solFrom >= 2 ? 2 : 0;
    if (B.risen) {
      B.phase = 2; B.hp = G.phaseFloor(B, 1); B.forceNext = B.first[2];
      b.x = 860; b.face = -1;
      Object.assign(m, { x: b.x, grow: 1, corr: 1, corrD: 1, elbow: null, sink: 12, eye: 0 });
      N.setPose(m, POSE.prowl); m.target = POSE.prowl; m.rig.reset(); N.solve(m);
      G.arena.setPhase(2, 0.01); G.arena.layout('vigil', 2, { instant: true });
    }
  };
  const enter0 = B.enter;
  B.enter = function* () {
    if (!B.risen) { yield* enter0(); return; }
    AU.setIntensity(2); B.m.jit = 1.2; go('rearGather', 14, 0.8); AU.play('vGrowl', { dur: 0.5 });
    yield* wait(0.8);
    B.m.jit = 0; go('prowl', 12, 0.7); yield* wait(0.3);
    B.inScene = false;
  };
  const targets0 = B.extraTargets;
  B.extraTargets = function (out) {
    targets0(out);
    if (B.tree && B.tree.on) for (const f of B.tree.flames) if (!f.lit) out.push({ id: 'flame' + f.i, kind: 'extra', ref: f, cx: f.x, cy: f.y, hw: 22, hh: 30 });
  };
  const PIN = POSE.beast({ hx: -56, hy: -60, sp: 1.3, ar: 30, nk: 1.7, hd: 0.5, jw: 0.3, ax: 74, ay: -110, bl: 1.46, ox: 54, fx: -26, bx: -88 });
  const STRAIN = POSE.beast({ hx: -62, hy: -50, sp: 1.46, ar: 38, nk: 2.0, hd: 0.8, jw: 0.1, ax: 72, ay: -104, bl: 1.46, ox: 48, fx: -24, bx: -96 });
  const OFFER = POSE.beast({ hx: -42, hy: -78, sp: 0.66, ar: -8, nk: 0.35, hd: -0.1, jw: 0.1, ax: 74, ay: -106, bl: 1.46, ox: -34, oy: -124, fx: 4, bx: -78 });

  const watch = (x, y, z, rate) => { F.cine.to = 1; F.cine.x = x; F.cine.y = y; F.cine.z = z; F.cineEase(rate || 2.4); };
  const unwatch = () => { F.cine.to = 0; F.cineEase(2.4); };

  function makeFlame(i) {
    const [x, w, top] = LEDGES[i];
    return {
      i, x: x + w * AT[i], y: top - 34, hits: 0, lit: false, k: 0, cage: 1, hurt: 0,
      onHit(amount, info) {
        const T = B.tree;
        if (!T || this.lit) return false;
        if (i !== T.lit || this.cage > 0.5) { // not its turn, or the thorns are shut
          this.hurt = 0.5;
          // (the hero's own code rings on it)
          return false;
        }
        if (info.tick) return false;
        this.hits += info.heavy ? 2 : 1; this.hurt = 1;
        F.burst(this.x, this.y, { n: 8, color: GOLD, kind: 'spark', speed: [80, 320], life: [0.15, 0.4], size: [1.4, 2.6], grav: 300 });
        F.shake(2);
        if (this.hits >= NEED) light(this);
        return true;
      },
    };
  }
  function light(f) {
    const T = B.tree, m = B.m;
    f.lit = true; f.fly = 0; T.lit++; T.breath = 0.45; T.knots.length = 0;
    H.clear(true); // what it had thrown goes with the flame
    B.hp = Math.max(1, Math.round(B.maxHp * HOLD * (1 - T.lit / 5)));
    AU.play('vLit', { n: f.i }); AU.play('vBell', { vol: 0.5 });
    F.stop(0.08); F.shake(7); F.kick(0, 3);
    F.ring(f.x, f.y, { r0: 8, r1: 130, life: 0.45, color: GOLD, width: 4 });
    F.ripple(f.x, f.y, 220, 0.4, 0.9);
    F.burst(f.x, f.y, { n: 20, color: GOLD, kind: 'spark', speed: [100, 480], life: [0.25, 0.7], size: [1.6, 3], grav: 260 });
    go(STRAIN, 24, 0.55); m.jit = 2; clank(0.8);
  }

  function* holdScript() {
    const b = B.body, m = B.m, T = B.tree;
    b.ctrl = true; b.hidden = false; b.exposed = false;
    while (P.ulting) yield; // (a Dawnbreak that brought him here is let finish)
    G.ui.letterbox(true); AU.setIntensity(0); H.clear(true);
    // he stops dead in the middle of whatever it was
    F.slow(0.3, 0.6); F.shake(10); AU.play('stagger');
    watch(b.x, FLOOR - 110, 0.4);
    go('thrown', 24, 0.6); m.jit = 2.4; spray(14, 420);
    if (b.y < FLOOR) { const y0 = b.y; let e = 0; while (e < 0.25) { e += yield; b.y = L(y0, FLOOR, E.inQuad(Math.min(1, e / 0.25))); } b.y = FLOOR; } else yield* wait(0.3);
    go('crushed', 14, 0.7); m.jit = 1.4;
    let e = 0;
    AU.play('vFlame', { vol: 1.5 });
    while (e < 0.8) { e += yield; m.eye = Math.min(1, e / 0.5) * (e < 0.5 ? 0.6 + 0.4 * Math.sin(e * 50) : 1); } // it gutters, and holds
    m.eye = 1; m.jit = 0;
    yield* wait(0.25);
    // and the man moves the beast: into the middle of the nave, and the sword-leg down through the floor
    const far = Math.abs(b.x - MID) > 60;
    if (far) b.face = b.x < MID ? 1 : -1;
    go('coil', 22, 0.7); yield* wait(0.3);
    go('air', 24, 0.6); F.cine.x = MID;
    const x0 = b.x; let cut = false; e = 0;
    while (e < 0.6) {
      e += yield;
      const q = Math.min(1, e / 0.6);
      b.x = L(x0, MID, q); b.y = FLOOR - 4 * (far ? 130 : 90) * q * (1 - q);
      if (q > 0.7 && !cut) { cut = true; m.sink = 46; go(PIN, 34, 0.6); m.trailOn = 1; }
    }
    b.x = MID; b.y = FLOOR; m.trailOn = 0;
    const sx = at(m.K.bx, 0)[0];
    AU.play('slam'); AU.play('boom'); clank(1.4); spray(18, 520);
    F.thud(sx, FLOOR, 2, { col: GOLD }); F.crack(sx, 1.6, GOLD); F.shake(16); F.stop(0.12); F.impact(sx, FLOOR - 20, 0.07); F.ripple(sx, FLOOR - 20, 360, 0.45, 1.2);
    yield* wait(0.5);
    // what is in him tries to leave without him
    m.jit = 2.2; m.spill = 1.4; m.wide = 1; go(STRAIN, 12, 0.7); AU.play('vTear');
    F.cine.z = 0.16; F.cine.y = 380;
    B.pushPlayer(420, 200);
    yield* wait(0.35);
    G.arena.layout('vigil', 3);
    for (const p of G.arena.platforms) if (!p.gone) p.bare = true; // (drawn with the tree)
    T.flames = LEDGES.map((q, i) => makeFlame(i));
    for (const n of m.candles) { n.lit = 0; n.away = 0; }
    e = 0; let d = 0;
    while (e < 1.7) {
      const dt = yield; e += dt; d -= dt;
      T.k = E.inOutCubic(Math.min(1, e / 1.4));
      m.candles.forEach((n, i) => { n.away = C((e - 0.25 * i) / 0.3, 0, 1); });
      T.flames.forEach((f, i) => { f.k = C((e - 0.5 - 0.24 * i) / 0.4, 0, 1); });
      if (d <= 0) { d = 0.3; F.shake(6); AU.play('vSpill', { vol: 0.7 }); spray(5, 600); }
    }
    m.jit = 0; m.wide = 0.4; m.spill = 0.6; go(PIN, 10, 0.8);
    unwatch(); G.ui.letterbox(false);
    AU.setIntensity(2); AU.play('vHowl');
    T.on = true;
    const h0 = G.feats.hurts();
    yield* climb();
    G.feats.clean('flames', h0); // (a feat: none of it touched you)
    yield* burnOff();
  }

  // ------------------------------------------------------------------ the climb
  // the hero's level: 0 the floor, 1 to 5 the ledges
  function level() {
    for (let i = LEDGES.length - 1; i >= 0; i--) if (P.y <= LEDGES[i][2] + 34) return i + 1;
    return 0;
  }
  const strikeY = (lv) => (lv ? LEDGES[lv - 1][2] : FLOOR) - 24;

  function* climb() {
    const T = B.tree, m = B.m;
    T.breath = 1.1;
    while (T.lit < 5) {
      // a moment's rest after each flame, and between its blows; the more are gold, the shorter
      let gap = (0.62 - 0.07 * T.lit) * G.diff().pace;
      while (gap > 0 || T.breath > 0) {
        const dt = yield;
        if (T.breath > 0) { T.breath -= dt; if (T.breath <= 0 && T.lit < 5) { go(PIN, 9, 0.8); m.jit = 0; } } else gap -= dt;
        if (T.lit >= 5) return;
      }
      const lv = level(), n0 = T.lit;
      let mv = lv === 0 && T.floorT > 2.2 ? 'tide' : K.chance(0.5, 'climb') ? 'reach' : 'shed';
      if (lv === 5) mv = 'shed'; // (the trunk is under the top ledge)
      else if (mv === T.last && mv !== 'tide' && K.chance(0.6, 'again')) mv = mv === 'reach' ? 'shed' : 'reach';
      T.last = mv;
      go(STRAIN, 14, 0.75);
      yield* (mv === 'tide' ? tide() : mv === 'reach' ? reach(lv) : shed());
      if (T.lit !== n0) continue;
      if (T.lit >= 3 && mv === 'reach') { yield* wait(0.45); if (T.lit === n0) yield* shed(); }
      if (T.lit === n0) go(PIN, 9, 0.8);
    }
  }
  // (cut short when a flame is lit)
  function* hold(t) { const T = B.tree, n = T.lit; while (t > 0 && T.lit === n) t -= yield; return T.lit === n; }

  // A spear out of the trunk, level, to the side you are on. An eye opens in the bark at its height. A second
  // eye, above or below, is a second spear a moment later.
  function* reach(lv) {
    const T = B.tree, side = P.x >= MID ? 1 : -1, tele = 0.78 * K.T(), two = K.chance(0.3 + 0.1 * T.lit, 'eyes');
    const up = lv <= 0 ? true : lv >= 4 ? false : K.chance(0.5, 'eyeUp'), lv2 = C(lv + (up ? 1 : -1), 0, 4);
    AU.play('vKnot');
    lance(strikeY(lv), side, tele);
    if (two) lance(strikeY(lv2), side, tele + 0.36);
    yield* hold(tele + (two ? 0.36 : 0) + 0.45);
  }
  function lance(y, side, tele) {
    const T = B.tree, x0 = MID + side * 26, len = 330, knot = { y, side, k: 0, tele, t: 0 };
    T.knots.push(knot);
    return H.add({
      kind: 'vreach', layer: 'over', x: x0 + side * len / 2, y, srcX: MID, fired: false, tint: INK,
      update(dt) {
        knot.t += dt; knot.k = C(this.t / (tele * 0.5), 0, 1);
        if (!this.fired && this.t >= tele) { this.fired = true; AU.play('vLash'); F.shake(4); F.kick(side * 3, 0); }
        if (this.t > tele + 0.5) { this.dead = true; const i = T.knots.indexOf(knot); if (i >= 0) T.knots.splice(i, 1); }
      },
      out() { const e = this.t - tele; return e < 0 ? 0 : e < 0.08 ? E.outCubic(e / 0.08) : e < 0.24 ? 1 : Math.max(0, 1 - E.inQuad((e - 0.24) / 0.26)); },
      hits(Pl) {
        const k = this.out();
        if (k < 0.2 || this.t - tele > 0.3) return false; // (nothing while it is drawn back)
        const w = len * k;
        return G.rectsOverlap(Pl.box(), { cx: x0 + side * w * 0.46, cy: y, hw: w * 0.46, hh: 9 });
      },
      danger(Pl) { return Math.abs(Pl.y - 24 - y) < 40 ? [x0 + side * len / 2, len / 2 + 12, tele - this.t] : null; },
      bot(Pl) { return Math.abs(Pl.y - 24 - y) < 30 && (Pl.x - MID) * side > 0 && tele - this.t < 0.16 && tele - this.t > -0.1 ? 'jump' : null; },
      draw(ctx) {
        const k = this.out();
        if (k <= 0.01) return;
        const pts = [];
        for (let i = 0; i <= 10; i++) { const q = i / 10; pts.push({ x: x0 - side * 14 + side * (len + 14) * k * q, y: y + Math.sin(q * 6 + this.t * 20) * 4 * (1 - q) * q * 4 }); }
        N.tentacle(ctx, pts, 30, 0.15);
        ctx.fillStyle = VOID; ctx.fill(); ctx.strokeStyle = G.rgba(UV, 0.95); ctx.lineWidth = 1.8; ctx.stroke();
      },
    });
  }

  // Drops from above: from the underside of the ledge over you, or out of the dark. One hangs over where you
  // are, and others to one side of it only (left or right, as they hang): step the other way. Each falls to the
  // first thing under it.
  function* shed() {
    const T = B.tree, tele = 0.85 * K.T(), side = K.chance(0.5, 'shed') ? 1 : -1, n = 3 + (T.lit >= 2 ? 1 : 0);
    const x0 = P.x;
    AU.play('vDrip');
    for (let i = 0; i < n; i++) gob(x0 + side * i * 62, tele + i * 0.07, P.y - 70);
    yield* hold(tele + n * 0.07 + 0.35);
  }
  function under(x, y) {
    let g = FLOOR;
    for (const p of G.arena.platforms) if (p.rise > 0.9 && !p.gone && x > p.x - 4 && x < p.x + p.w + 4 && p.y > y && p.y < g) g = p.y;
    return g;
  }
  function over(x, y) {
    let r = -30;
    for (const p of G.arena.platforms) if (p.rise > 0.9 && !p.gone && x > p.x - 4 && x < p.x + p.w + 4 && p.y < y && p.y + 12 > r) r = p.y + 12;
    return r;
  }
  function gob(x, tele, from) {
    if (x < WL + 16 || x > WR - 16) return null;
    const root = over(x, from), y0 = root < 0 ? 26 : root + 22, land = under(x, y0), seed = Math.random() * 9;
    return H.add({
      kind: 'vgob', layer: 'over', x, y: y0, srcX: x, vy: 0, tint: INK,
      update(dt) {
        if (this.t < tele) return;
        this.vy = Math.min(1150, this.vy + 3400 * dt);
        this.y += this.vy * dt;
        if (this.y >= land - 6) {
          this.dead = true; AU.play('vGob');
          F.burst(x, land - 4, { n: 7, color: UV, speed: [60, 280], angle: -Math.PI / 2, spread: 2, life: [0.2, 0.5], size: [1.6, 3], grav: 700 });
          F.burst(x, land - 4, { n: 4, color: '6,4,14', kind: 'chunk', speed: [60, 240], angle: -Math.PI / 2, spread: 2, life: [0.3, 0.6], size: [2, 4], grav: 900 });
        }
      },
      hits(Pl) { return this.t >= tele && G.circleRect(x, this.y, 13 + (Pl.pad || 0), Pl.box()); },
      danger(Pl) { return Pl.y <= land + 8 && Pl.y > y0 ? [x, 26, Math.max(0, tele - this.t) + 0.2] : null; },
      draw(ctx) {
        const k = C(this.t / (tele * 0.8), 0, 1), falling = this.t >= tele, r = 5 + 10 * k, j = falling ? 0 : Math.sin(this.t * 40 + seed) * 1.4 * k;
        D.glow(ctx, DANGER, x, this.y - r * 0.6, 34 * k, 0.5 * k);
        // where it will land
        ctx.fillStyle = 'rgba(3,2,8,' + 0.8 * k + ')'; ctx.strokeStyle = G.rgba(DANGER, 0.3 + 0.6 * k); ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.ellipse(x, land + 1, 20 * k, 4, 0, 0, TAU); ctx.fill(); ctx.stroke();
        if (!falling) { ctx.strokeStyle = VOID; ctx.lineWidth = 2 + 3 * k; D.line(ctx, x, root, x + j, this.y - r); ctx.strokeStyle = G.rgba(UV, 0.5); ctx.lineWidth = 1; D.line(ctx, x + 2, root, x + j + 2, this.y - r); }
        const y = this.y, len = falling ? r * 3 : r * 1.9;
        ctx.beginPath(); ctx.moveTo(x + j, y - len); ctx.quadraticCurveTo(x + j + r, y - r * 0.5, x + j + r * 0.9, y); ctx.arc(x + j, y, r * 0.9, 0, Math.PI); ctx.quadraticCurveTo(x + j - r, y - r * 0.5, x + j, y - len); ctx.closePath();
        ctx.fillStyle = VOID; ctx.fill(); ctx.strokeStyle = G.rgba(DANGER, 0.9 * k); ctx.lineWidth = 2; ctx.stroke();
      },
    });
  }

  // For a hero who stays on the floor: spears the length of it, but for two gaps, never in the same places.
  function* tide() {
    const T = B.tree, tele = 1.0 * K.T(), span = WR - WL, a = WL + span * G.rrand(0.12, 0.42), c = WL + span * G.rrand(0.58, 0.88);
    T.floorT = 0; AU.play('vSpill'); B.m.spill = 1.2;
    for (let x = WL + 34, i = 0; x < WR - 20; x += 54, i++) if (Math.abs(x - a) > 70 && Math.abs(x - c) > 70) spear(x, { tele: tele + 0.02 * (i % 3), h: 88 + (i % 2) * 10, w: 34 });
    yield* hold(tele + 0.7);
    B.m.spill = 0.6;
  }

  // All five are gold: it burns from the top down, the ledges sink, and he is left holding on.
  function* burnOff() {
    const T = B.tree, m = B.m, b = B.body;
    T.on = false; T.knots.length = 0; H.clear(true);
    G.ui.letterbox(true); AU.setIntensity(0); AU.duck(0.6);
    P.iframes = Math.max(P.iframes, 1);
    F.slow(0.35, 0.7); F.shake(10);
    go(STRAIN, 16, 0.7); m.jit = 1.6; AU.play('vBurn'); AU.play('vBell');
    watch(MID, 360, 0.12);
    yield* wait(0.35);
    G.arena.layout('vigil', 9); // (no ledges: these sink)
    let e = 0;
    while (e < 1.8) {
      const dt = yield; e += dt;
      T.burn = E.inOutQuad(Math.min(1, e / 1.7));
      for (const f of T.flames) f.k = Math.max(0, 1 - e / 0.3); // (their light has gone home)
      const y = L(120, FLOOR - 60, T.burn);
      for (let i = 0; i < 3; i++) F.spawn({ kind: 'spark', x: MID + G.rand(-150, 150) * (0.4 + T.burn * 0.4), y: y + G.rand(-14, 14), vx: G.rand(-60, 60), vy: -G.rand(60, 240), life: G.rand(0.4, 0.9), size: G.rand(1.4, 2.8), color: i ? GOLD : GHOT });
      F.cine.y = L(360, FLOOR - 110, T.burn); F.cine.z = L(0.12, 0.34, T.burn);
    }
    m.jit = 0; m.spill = 0.2; m.wide = 0;
    B.tree = null;
    m.candles.forEach((n) => { n.away = 0; n.lit = 1; n.flare = 0.6; });
    b.face = (P.x >= b.x ? 1 : -1);
    unwatch(); G.ui.letterbox(false);
    B.spent = true; B.wantFall = true; // (felled from tick: not from inside his own script)
    for (;;) yield;
  }

  // He goes down on his own, the gold eye lit, and waits for it.
  const in0 = B.staggerIn;
  B.staggerIn = function* () {
    if (!B.spent) { yield* in0(); return; }
    B.m.sink = 46;
    go(STRAIN, 12, 0.7); yield* wait(0.35);
    F.thud(B.body.x, FLOOR, 1, { col: GOLD }); clank(0.8);
    go(OFFER, 8, 0.85); yield* wait(0.5);
  };
  const release0 = B.onRelease;
  B.onRelease = function () { release0(); if (B.spent && !B.freed) B.m.sink = 46; };

  const tick0 = B.tick;
  B.tick = function (dt) {
    const T = B.tree, m = B.m;
    if (m && B.spent && !B.freed) m.eye = G.damp(m.eye, 1, 6, dt);
    tick0(dt);
    if (T) {
      T.t += dt;
      T.floorT = T.on && P.onGround && P.y > FLOOR - 4 ? T.floorT + dt : Math.max(0, T.floorT - dt * 2);
      for (const f of T.flames) {
        const next = T.on && f.i === T.lit, near = next && Math.hypot(P.x - f.x, P.y - 24 - f.y) < NEAR;
        f.cage = G.damp(f.cage, near || f.lit ? 0 : 1, near ? 12 : 5, dt);
        f.awake = G.damp(f.awake || 0, next ? 1 : 0, 6, dt);
        f.hurt = Math.max(0, f.hurt - dt * 4);
        // its light goes home: down to the candle it was taken from
        if (f.lit && f.fly < 1) {
          f.fly = Math.min(1, f.fly + dt / 0.7);
          const q = E.inOutQuad(f.fly), [hx, hy] = at(...N.wick(m.K, f.i));
          F.spawn({ kind: 'glow', x: L(f.x, hx, q) + Math.sin(q * Math.PI) * 40, y: L(f.y, hy, q), vx: G.rand(-14, 14), vy: G.rand(-14, 14), life: 0.4, size: 4, color: GOLD });
          if (f.fly >= 1) { const n = m.candles[f.i]; n.lit = 1; n.away = 0; n.flare = 1; AU.play('vFlame', { vol: 0.7 }); }
        }
      }
    }
    if (B.husk) huskStep(dt);
    // (not in the middle of a Dawnbreak: that would pass over the last blow)
    if (B.wantFall && !P.ulting) { B.wantFall = false; B.hp = 0; B.fell(); }
    if (B.wantEnd) { B.wantEnd = false; B.finishOff(true); }
    if (B.gift) { B.gift.t += dt; }
    // ?finale: practice in his second phase starts just above the hold
    if (FINALE && G.practice && B.phase === 2 && B.active && !B.invuln && !B.inScene && !B.tree && !B.spent && !B.cut) { B.cut = true; B.hp = Math.min(B.hp, Math.ceil(B.maxHp * 0.135)); }
    if (B.phase === 1) B.cut = false;
  };
  const FINALE = /[?&]finale\b/.test(location.search) && /^(localhost|127\.0\.0\.1|)$/.test(location.hostname);

  // ------------------------------------------------------------------ the tree
  function treePts(T) {
    const m = B.m, [bx, by] = at(...m.K.T(0.5, -10)), pts = [];
    for (let i = 0; i <= 14; i++) {
      const q = i / 14;
      pts.push({ x: L(bx, MID, N.smooth(q * 1.6)) + Math.sin(T.t * 1.1 + q * 5) * 7 * q * (1 - q) * 4, y: L(by + 26, L(by, 176, T.k), q) });
    }
    return pts;
  }
  function drawTree(ctx) {
    const T = B.tree;
    if (!T || T.k < 0.02) return;
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const burnY = L(100, FLOOR - 70, T.burn);
    if (T.burn > 0) { ctx.beginPath(); ctx.moveTo(-100, FLOOR + 10); for (let x = -100, n = 0; x <= G.W + 100; x += 11, n++) ctx.lineTo(x, burnY + (n % 2 ? 1 : -1) * (6 + 26 * hash(n + Math.floor(T.t * 14) * 0.37)) + 14 * Math.sin(x * 0.04 + T.t * 9)); ctx.lineTo(G.W + 100, FLOOR + 10); ctx.closePath(); ctx.clip(); }
    const ps = G.arena.platforms.filter((p) => p.bare), ready = (p) => C(p.rise * 1.2, 0, 1), tp = treePts(T), shapes = [];
    // All of it is outlined first and filled after, so it is one mass with one edge, however many strands it has.
    const piece = (pts, w, e) => shapes.push([pts, w, e]);
    // loose strands, feeling about in the air
    for (let n = 0; n < 8; n++) {
      const p = tp[Math.min(tp.length - 1, 2 + Math.floor(n * 1.4))], dir = n % 2 ? 1 : -1, len = 70 + 60 * hash(n + 3), pts = [];
      for (let q = 0; q <= 1.001; q += 1 / 9) pts.push({ x: p.x + dir * (10 + len * q) * T.k, y: p.y - len * 0.62 * q * q * T.k + Math.sin(T.t * 1.9 + n * 1.7 - q * 4.5) * 16 * q });
      piece(pts, 17, 0.2);
    }
    // a branch to each ledge: out of the trunk low down, sagging, and up under the ledge's far end
    ps.forEach((p, n) => {
      const k = ready(p); if (k <= 0 || n === 4) return;
      const d = p.x > MID - 40 ? 1 : -1, ex = d > 0 ? p.x + p.w - 20 : p.x + 20;
      for (let v = 0; v < 2; v++) {
        const pts = [], ry = p.y + 74 - v * 34, tx = L(ex, MID + d * 90, v);
        for (let a = 0; a <= 12; a++) { const q = a / 12; pts.push({ x: L(MID - d * 12, tx, q * k), y: L(ry, p.y + 7, Math.pow(q, 1.7)) + Math.sin(q * Math.PI) * 10 + Math.sin(T.t * 1.5 + n + q * 5 + v) * 2.5 * q }); }
        piece(pts, 36 - v * 10, 0.22);
      }
    });
    // the trunk: five strands wound round each other, wide where they leave him
    const strands = [];
    for (let n = 0; n < 5; n++) {
      const pts = [];
      tp.forEach((p, a) => { const q = a / (tp.length - 1), amp = (46 * Math.pow(1 - q, 0.8) + 9) * Math.min(1, 0.45 + q * 3); pts.push({ x: p.x + Math.sin(q * (5.2 + n * 0.5) + n * TAU / 5 + T.t * 0.35) * amp, y: p.y }); });
      strands.push(pts); piece(pts, 52 - n * 3, 0.42);
    }
    ctx.strokeStyle = G.rgba(UV, 0.85); ctx.lineWidth = 3;
    for (const [pts, w, e] of shapes) { N.tentacle(ctx, pts, w, e); ctx.stroke(); }
    ctx.fillStyle = VOID;
    for (const [pts, w, e] of shapes) { N.tentacle(ctx, pts, w, e); ctx.fill(); }
    // where the strands cross, a faint edge; and the light running up them, gold as high as the flames that are lit
    const goldTo = T.lit ? LEDGES[T.lit - 1][2] - 10 : 9999;
    strands.forEach((pts, n) => {
      for (let a = 1; a < pts.length - 2; a++) {
        const p = pts[a], r = pts[a + 1], gold = p.y > goldTo, run = 0.5 + 0.5 * Math.sin(T.t * 4 - a * 0.9 + n * 1.3);
        ctx.strokeStyle = G.rgba(gold ? GOLD : UV, gold ? 0.25 + 0.6 * run : 0.12 + 0.3 * run); ctx.lineWidth = gold ? 1.9 : 1.3;
        D.line(ctx, p.x + 9 * (1 - a / pts.length), p.y, r.x + 9 * (1 - (a + 1) / pts.length), r.y);
      }
    });
    // the ledges: a crust on top, hanging strings of ichor below
    ps.forEach((p, n) => {
      const k = ready(p); if (k <= 0) return;
      const fl = T.flames[n], gold = fl && fl.lit, x = p.x + p.w / 2 * (1 - k), w = p.w * k, N2 = 9;
      ctx.beginPath(); ctx.moveTo(x, p.y); ctx.lineTo(x + w, p.y); ctx.quadraticCurveTo(x + w + 3, p.y + 9, x + w - 9, p.y + 11);
      for (let a = N2 - 1; a >= 0; a--) {
        const cx = x + 9 + (w - 18) * (a + 0.5) / N2, hw = (w - 18) / N2 / 2, len = 4 + 24 * hash(n * 13 + a) * (0.8 + 0.2 * Math.sin(T.t * 1.4 + a * 2 + n));
        ctx.bezierCurveTo(cx + hw * 0.5, p.y + 11, cx + 2.4, p.y + 12 + len * 0.5, cx, p.y + 13 + len);
        ctx.bezierCurveTo(cx - 2.4, p.y + 12 + len * 0.5, cx - hw * 0.5, p.y + 11, cx - hw, p.y + 11);
      }
      ctx.quadraticCurveTo(x - 3, p.y + 9, x, p.y); ctx.closePath();
      ctx.fillStyle = VOID; ctx.fill(); ctx.strokeStyle = G.rgba(UV, 0.55); ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = G.rgba(gold ? GOLD : UHOT, 0.9 * k); ctx.fillRect(x, p.y, w, 2.5); // (what can be stood on is always lit along its top)
    });
    for (const f of T.flames) drawFlame(ctx, f, T);
    ctx.restore();
    if (T.burn > 0 && T.burn < 1) for (const d of [-60, 0, 60]) D.glow(ctx, GOLD, MID + d + 14 * Math.sin(T.t * 11 + d), burnY + 10, 70, 0.45);
  }
  // (over him: one low down must not be lost behind his back)
  function drawEyes(ctx) {
    const T = B.tree;
    if (!T) return;
    // the eyes: where it is about to strike
    for (const n of T.knots) {
      const x = MID + n.side * 26, k = n.k, u = C(n.t / n.tele, 0, 1), tr = u > 0.6 ? Math.sin(T.t * 70) * 1.6 : 0;
      D.glow(ctx, DANGER, x, n.y, 30 * k, 0.55 * k);
      ctx.beginPath(); ctx.moveTo(x - 17 * k, n.y + tr); ctx.quadraticCurveTo(x, n.y - 17 * k + tr, x + 17 * k, n.y + tr); ctx.quadraticCurveTo(x, n.y + 17 * k + tr, x - 17 * k, n.y + tr); ctx.closePath();
      ctx.fillStyle = G.rgba(UHOT, 0.95); ctx.fill(); ctx.strokeStyle = G.rgba(DANGER, 0.95); ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = VOID; ctx.beginPath(); ctx.ellipse(x + n.side * 5 * u, n.y + tr, 2.4, 8 * k, 0, 0, TAU); ctx.fill();
    }
  }
  function drawFlame(ctx, f, T) {
    if (f.k < 0.02) return;
    const x = f.x, y = f.y, t = T.t, big = f.lit ? 1 : 0.6 + 0.4 * (f.awake || 0), h = (f.lit ? 30 : 34) * f.k * big * (1 + 0.08 * Math.sin(t * 9 + f.i)), w = 9 * big;
    // its candle, stood on the ledge
    ctx.fillStyle = f.lit ? '#bea57a' : '#4a4658'; D.poly(ctx, [x - 5, y + 34, x - 4.4, y + 15, x - 1, y + 12, x + 4, y + 15, x + 5, y + 34]); ctx.fill();
    const tear = (ww, hh) => { const s = Math.sin(t * 8 + f.i * 2) * 2; ctx.beginPath(); ctx.moveTo(x, y + 15); ctx.bezierCurveTo(x - ww * 1.4, y + 10, x - ww, y - hh * 0.2, x + s, y + 15 - hh); ctx.bezierCurveTo(x + ww, y - hh * 0.2, x + ww * 1.4, y + 10, x, y + 15); ctx.closePath(); };
    const part = f.lit ? 1 : f.hits / NEED;
    D.glow(ctx, f.lit || part > 0 ? GOLD : UV, x, y, (f.lit ? 46 : 34) * big, f.lit ? 0.55 : 0.3 + 0.3 * f.hurt);
    if (f.lit) { tear(w * 0.9, h); ctx.fillStyle = G.rgba(GOLD, 0.95); ctx.fill(); tear(w * 0.45, h * 0.6); ctx.fillStyle = G.rgba(GHOT, 0.95); ctx.fill(); } else {
      tear(w, h); ctx.fillStyle = VOID; ctx.fill();
      ctx.strokeStyle = G.rgba(part > 0 ? GOLD : UV, 0.9); ctx.lineWidth = 1.5 + f.hurt; ctx.stroke();
      if (part > 0) { tear(w * 0.6 * part, h * 0.7 * part); ctx.fillStyle = G.rgba(GOLD, 0.9); ctx.fill(); } // (how far it has turned)
    }
    // the thorns round it, shut or drawn back
    if (f.cage > 0.03 || !f.lit) {
      const c = f.cage;
      for (let i = 0; i < 6; i++) {
        const s = i % 2 ? 1 : -1, r = Math.floor(i / 2), bx = x + s * (12 + r * 3), by = y + 36 - r * 5, tall = (54 - r * 9) * f.k * (0.45 + 0.55 * c);
        const tx = x + s * L(26 + r * 7, 1 + r * 4, c), ty = by - tall, mx = x + s * (21 + r * 4);
        ctx.beginPath(); ctx.moveTo(bx - 3.4, by); ctx.quadraticCurveTo(mx - 3, by - tall * 0.5, tx, ty); ctx.quadraticCurveTo(mx + 4 * s, by - tall * 0.4, bx + 3.4, by); ctx.closePath();
        ctx.fillStyle = VOID; ctx.globalAlpha = f.lit ? c : 1; ctx.fill(); ctx.strokeStyle = G.rgba(UV, 0.85); ctx.lineWidth = 1.1; ctx.stroke(); ctx.globalAlpha = 1;
      }
    }
  }

  // ------------------------------------------------------------------ the husk
  // What comes off him: the beast as it stood, taken once into a picture, with its light gone out.
  const HW = 940, HH = 600, Q = 1.5;
  let huskCv = null;
  function free(style, dir, ox, oy) {
    const b = B.body, m = B.m;
    if (B.freed) return;
    if (!huskCv) huskCv = document.createElement('canvas');
    huskCv.width = HW * Q; huskCv.height = HH * Q;
    const c = huskCv.getContext('2d'), x0 = m.x - HW / 2, y0 = FLOOR - HH + 40;
    m.eye = 0; for (const n of m.candles) n.away = 1; // (none of the gold goes with it)
    c.setTransform(Q, 0, 0, Q, -x0 * Q, -y0 * Q); N.draw(c, m);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(5,3,12,0.72)'; c.fillRect(0, 0, huskCv.width, huskCv.height); c.globalCompositeOperation = 'source-over';
    B.husk = { style, dir, t: 0, x0, y0, ox, oy, life: style === 'cut' ? 1.8 : 1.35 };
    // and the man, on his knees where it was
    B.freed = true;
    Object.assign(m, { grow: 0, corr: 0, corrD: 0, jit: 0, spill: 0, wide: 0, trailOn: 0, elbow: null, mend: 1, eye: 0.35, sink: 30, down: false });
    m.lashes.length = 0; m.drops.length = 0; m.trail.length = 0;
    for (const s of m.strands) s.pts = null;
    m.tails = m.tails.map(() => null);
    for (const n of m.candles) Object.assign(n, { lit: 1, away: 0, going: false, flare: 0.5, shake: 0 });
    N.setPose(m, KNEEL); m.rig.reset(); N.solve(m);
    b.kx = 0; b.rec = 0; b.recV = 0; b.sq = 0; b.flash = 0;
    H.clear(true);
    const [wx, wy] = at(m.K.wx, m.K.wy);
    F.impact(wx, wy, 0.1); F.stop(0.16); F.shake(18); F.ripple(wx, wy, 420, 0.5, 1.3); F.vig('4,2,10', 0.6, 0.8);
    AU.play('vTear'); AU.play('vBell');
  }
  function huskStep(dt) {
    const h = B.husk;
    h.t += dt;
    const q = h.t / h.life;
    if (q >= 1) { B.husk = null; return; }
    if (Math.random() < dt * 70) { // it burns away at its edges
      const a = G.rand(0, TAU), r = G.rand(20, 110) * (1 + q), dx = h.style === 'pierce' ? h.dir * 340 * q : 0;
      F.spawn({ kind: 'spark', x: h.ox + dx + Math.cos(a) * r, y: Math.min(FLOOR, h.oy + Math.sin(a) * r * 0.6), vx: h.dir * 40, vy: -G.rand(40, 200), life: G.rand(0.4, 0.9), size: G.rand(1.4, 2.8), color: Math.random() < 0.6 ? GOLD : UV });
    }
  }
  function drawHusk(ctx) {
    const h = B.husk;
    if (!h) return;
    const q = C(h.t / h.life, 0, 1), o = E.outCubic(q), fade = Math.min(1, (1 - q) * 1.8);
    const img = () => ctx.drawImage(huskCv, h.x0, h.y0, HW, HH);
    ctx.save(); ctx.globalAlpha = fade;
    if (h.style === 'pierce') { // thrown out of him along the blow, drawn out thin
      ctx.translate(h.ox + h.dir * 380 * o, h.oy - 30 * o); ctx.scale(1 + 0.9 * o, 1 - 0.55 * o); ctx.translate(-h.ox, -h.oy); img();
    } else if (h.style === 'crush') { // pressed into the floor, and out along it
      const k = E.outCubic(Math.min(1, h.t / 0.35));
      ctx.translate(h.ox, FLOOR); ctx.scale(1 + 0.8 * k, Math.max(0.03, 1 - 0.97 * k)); ctx.translate(-h.ox, -FLOOR); img();
    } else if (h.style === 'bloom') { // apart from the inside, in pieces, outward from the wound
      const n = 5;
      for (let i = 0; i < n * 2; i++) for (let j = 0; j < n; j++) {
        const pw = 420 / (n * 2), ph = 300 / n, px = h.ox - 210 + i * pw, py = h.oy - 190 + j * ph, cx = px + pw / 2, cy = py + ph / 2;
        const a = Math.atan2(cy - h.oy, cx - h.ox) + (hash(i * 7 + j) - 0.5) * 0.5, far = (90 + 220 * hash(i + j * 11)) * o;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * far, cy + Math.sin(a) * far - 30 * q * q); ctx.rotate((hash(i * 3 + j * 5) - 0.5) * 3 * o); ctx.scale(1 - 0.6 * q, 1 - 0.6 * q);
        D.poly(ctx, [-pw / 2, -ph * 0.2, 0, -ph / 2, pw / 2, -ph * 0.1, pw * 0.2, ph / 2, -pw * 0.4, ph * 0.4]); ctx.clip();
        ctx.translate(-cx, -cy); img();
        ctx.restore();
      }
    } else { // cut: the upper half slides off along the line, and falls
      const fall = Math.max(0, h.t - 0.45), slip = h.dir * 150 * E.inQuad(Math.min(1, h.t / 1.2));
      for (const up of [true, false]) {
        ctx.save();
        if (up) { ctx.translate(slip + h.ox, h.oy + 150 * fall * fall); ctx.rotate(h.dir * 0.5 * fall * fall); ctx.translate(-h.ox, -h.oy); } else { ctx.translate(0, 60 * fall * fall); }
        ctx.beginPath(); if (up) ctx.rect(h.x0, h.y0, HW, h.oy - h.y0); else ctx.rect(h.x0, h.oy, HW, HH); ctx.clip();
        img();
        ctx.restore();
      }
      if (h.t < 0.6) { ctx.strokeStyle = G.rgba(GOLD, 1 - h.t / 0.6); ctx.lineWidth = 2; D.line(ctx, h.ox - 190, h.oy, h.ox + 190, h.oy); }
    }
    ctx.restore();
  }

  const draw0 = B.draw;
  B.draw = function (ctx) {
    drawTree(ctx);
    draw0(ctx);
    drawEyes(ctx);
    drawHusk(ctx);
    const g = B.gift;
    if (g && g.on) {
      const s = 1 + 0.1 * Math.sin(g.t * 8);
      D.glow(ctx, GOLD, g.x, g.y, 34, 0.65);
      ctx.fillStyle = G.rgba(GOLD, 0.95); ctx.beginPath(); ctx.moveTo(g.x, g.y + 6); ctx.quadraticCurveTo(g.x - 6, g.y, g.x, g.y - 13 * s); ctx.quadraticCurveTo(g.x + 6, g.y, g.x, g.y + 6); ctx.fill();
      ctx.fillStyle = G.rgba(GHOT, 0.95); ctx.beginPath(); ctx.ellipse(g.x, g.y + 1, 1.8, 4, 0, 0, TAU); ctx.fill();
    }
  };

  // ------------------------------------------------------------------ the last blows
  const KNEEL = POSE.man({ hx: -10, hy: -44, sp: 0.6, ar: 14, nk: 1.1, hd: 0.9, fx: 24, bx: -44, ax: 46, ay: -106, bl: 1.46, ox: 30, oy: -62, oc: 0 });
  const left = () => WL + 31, right = () => WR - 31;
  const swing = (dir, t) => ({ kind: 'side', idx: 2, heavy: true, t, a0: 0.05, a1: 0.12, dur: 0.3, dir, hit: new Set(), swung: true });
  const woundAt = () => at(B.m.K.wx, B.m.K.wy);
  // to a place in front of him, face to face
  function* faceHim(dist) {
    const b = B.body, f = b.face, tx = C(b.x + f * dist, left() + 10, right() - 10), x0 = P.x, y0 = P.y, hop = Math.abs(tx - x0) > 30 || y0 < FLOOR - 2;
    go(OFFER, 9, 0.85);
    watch(b.x + f * dist * 0.4, FLOOR - 100, 0.42);
    if (hop) {
      P.onGround = false; P.squash = 0.2; P.facing = G.sign(tx - x0) || -f; AU.play('jump');
      let e = 0;
      while (e < 0.36) { e += yield; const k = Math.min(1, e / 0.36); P.x = L(x0, tx, E.inOutQuad(k)); P.y = L(y0, FLOOR, k * k) - Math.sin(k * Math.PI) * 60; }
      F.land(tx, FLOOR, 0.5); AU.play('land');
    }
    P.x = tx; P.y = FLOOR; P.onGround = true; P.facing = -f; P.squash = -0.12;
    yield* wait(0.55);
    B.m.rig.kick('hd', 1.2); // he nods
    yield* wait(0.45);
  }

  const BLOWS = {
    // Vesper: one thrust, straight through the wound, and the beast goes out of his back on the end of it.
    * vesper(Hr) {
      yield* faceHim(220);
      const dir = P.facing, x0 = P.x;
      P.atk = swing(dir, 0.02); AU.play('glint'); F.glint(P.x + dir * 38, P.y - 34, 30, GOLD, 0.3);
      yield* wait(0.5);
      const [wx, wy] = woundAt(), x1 = C(B.body.x + dir * 190, left(), right());
      AU.play('dash'); AU.play('slash3');
      let e = 0, hit = false;
      while (e < 0.12) {
        e += yield;
        const k = Math.min(1, e / 0.12);
        P.x = L(x0, x1, k); P.y = FLOOR - 26 * Math.sin(k * Math.PI); P.atk = swing(dir, 0.12); P.onGround = false;
        P.ghosts.push({ x: P.x, y: P.y, f: dir, life: 0.34, atk: swing(dir, 0.12) });
        if (!hit && k > 0.5) { hit = true; F.cut(wx, wy, dir > 0 ? 0 : Math.PI, 620, 5, GOLD, Hr.hot, 0.9); F.hit(wx, wy, dir > 0 ? 0 : Math.PI, { thrust: true, col: Hr.col, hot: Hr.hot }); AU.play('hitHeavy'); free('pierce', dir, wx, wy); }
      }
      P.x = x1; P.y = FLOOR; P.onGround = true;
      F.dust(P.x, FLOOR, 7, { dir, speed: [80, 320], size: [6, 12], up: 30 });
      yield* wait(0.7);
      P.atk = null;
      const r = P.recov = { kind: 'fin', t: 0, dur: 0.5, at: 0.2 };
      AU.play('glint');
      while (r.t < r.dur) r.t += yield;
      P.recov = null; P.facing = -dir;
      yield* wait(0.5);
    },
    // Aster: the maul down on the pommel of the pinned sword. The beast is driven into the floor with it.
    * aster(Hr) {
      yield* faceHim(150);
      const dir = P.facing, m = B.m, [sx] = at(m.K.armN.ex, 0), smash = (t) => ({ kind: 'side', idx: 2, heavy: true, t, a0: 0.2, a1: 0.3, dur: 0.6, dir, hit: new Set(), swung: true, charge: 1, hold: 0 });
      P.squash = -0.3; P.atk = smash(0.02); AU.play('heave', { dur: 0.6 });
      yield* wait(0.6);
      P.squash = 0.3; P.onGround = false; P.atk = smash(0.08); AU.play('jump2');
      F.dust(P.x, FLOOR, 8, { speed: [80, 300], size: [7, 13], up: 60 });
      const x0 = P.x, px = C(sx - dir * 10, left(), right()), top = FLOOR - 122; // (the sword's pommel)
      let e = 0;
      while (e < 0.42) { e += yield; const k = Math.min(1, e / 0.42); P.x = L(x0, px, k); P.y = FLOOR - 250 * E.outCubic(k); }
      yield* wait(0.22);
      P.atk = smash(0.24); P.squash = 0.4;
      yield* tween(P, { y: top }, 0.09, E.inQuad);
      P.atk = smash(0.3); P.squash = -0.45;
      const [wx, wy] = woundAt();
      F.hit(sx, top + 12, Math.PI / 2, { heavy: true, col: Hr.col, hot: Hr.hot });
      F.thud(sx, FLOOR, 2.4, { col: GOLD }); for (const d of [-1, 0, 1]) F.crack(sx + d * 110, 1.4, GOLD);
      AU.play('slam'); AU.play('boom');
      free('crush', dir, wx, wy);
      // thrown back off it, and down
      const bx = P.x, to = C(sx - dir * 84, left(), right()); e = 0;
      while (e < 0.34) { e += yield; const k = Math.min(1, e / 0.34); P.x = L(bx, to, E.outQuad ? E.outQuad(k) : k); P.y = L(top, FLOOR, k * k) - 26 * Math.sin(Math.PI * k); }
      P.x = to; P.y = FLOOR; P.onGround = true; P.squash = -0.35; F.land(P.x, FLOOR, 0.8); AU.play('land');
      P.atk = null;
      const r = P.recov = { kind: 'smash', t: 0, dur: 0.6, at: 0.3 };
      e = 0; while (e < 0.8) { const dt = yield; e += dt; r.t = Math.min(r.dur * 0.6, r.t + dt * 0.4); }
      while (r.t < r.dur) r.t += yield;
      P.recov = null;
      yield* wait(0.45);
    },
    // Lune: she is lent one of his flames for the arrow, and it opens inside the beast.
    * lune(Hr) {
      yield* faceHim(360);
      const m = B.m, dir = P.facing, [wx0, wy0] = woundAt(), d = Math.hypot(wx0 - P.x, wy0 - P.y + 36), dx = (wx0 - P.x) / d, dy = (wy0 - P.y + 36) / d;
      P.cast = { kind: 'draw', t: 0, wind: 0, dur: 9, thrown: true, dx, dy, pull: 0 };
      AU.play('heave', { dur: 0.8 });
      const tip = () => [P.x + dx * 28, P.y - 36 + dy * 28], [cx, cy] = at(...N.wick(m.K, 4));
      m.candles[4].dip = 0.8;
      B.gift = { t: 0, on: true, x: cx, y: cy };
      let e = 0;
      while (e < 1.1) { // the flame crosses to her as she draws
        e += yield;
        const k = E.inOutQuad(Math.min(1, e / 1.05)), [tx, ty] = tip();
        P.cast.pull = E.outCubic(Math.min(1, e / 0.9));
        B.gift.x = L(cx, tx, k); B.gift.y = L(cy, ty, k) - Math.sin(k * Math.PI) * 60;
      }
      AU.play('vFlame');
      yield* wait(0.45);
      AU.play('arrowHeavy'); P.cast.pull = 0; P.cast.twang = 1; F.kick(-dx * 6, -dy * 6);
      const [ax, ay] = tip(), [wx, wy] = woundAt();
      e = 0;
      while (e < 0.16) { e += yield; const k = Math.min(1, e / 0.16); B.gift.x = L(ax, wx, k); B.gift.y = L(ay, wy, k); F.light(B.gift.x, B.gift.y, 60, GOLD, 0.1, 0.3); }
      B.gift = null;
      F.cut((ax + wx) / 2, (ay + wy) / 2, Math.atan2(dy, dx), d, 3, GOLD, Hr.hot, 0.7);
      F.stop(0.08); F.shake(6); AU.play('hitHeavy'); go(STRAIN, 26, 0.55); m.jit = 2.2;
      // it holds a moment, with the light of it showing through him
      e = 0; while (e < 0.5) { e += yield; const [x, y] = woundAt(); F.light(x, y, 40 + 90 * e, GOLD, 0.05, 0.4); P.cast.twang = Math.max(0, 1 - e * 2); }
      { const [x, y] = woundAt(); F.ring(x, y, { r0: 10, r1: 260, life: 0.5, color: GOLD, width: 5 }); free('bloom', dir, x, y); }
      P.cast = null;
      yield* wait(1.1);
    },
    // Eos: they bow. Then they are behind him, and it is the click of the sheath that cuts: the beast, not the man.
    * eos(Hr) {
      yield* faceHim(170);
      const dir = P.facing, PC = G.PLAYER, b = B.body;
      P.hold = { t: 0 }; P.focus = 0;
      let e = 0, mark = 0;
      while (e < 0.6) { e += yield; P.focus = Math.min(1, e / 0.55) * PC.FOCUS[2]; const now = P.focusMark(); if (now > mark) { mark = now; AU.play('focus', { n: now }); } }
      yield* wait(0.3);
      const [wx, wy] = woundAt(), x0 = P.x, x1 = C(b.x + dir * 210, left(), right());
      P.hold = null; P.focus = 0;
      for (let i = 1; i < 4; i++) P.ghosts.push({ x: L(x0, x1, i / 4), y: FLOOR, f: dir, life: 0.3, atk: { kind: 'draw', t: 0.09, a0: 0, a1: 0.1, dx: dir, dy: 0, lvl: 3, heavy: true } });
      P.x = x1; P.facing = dir; AU.play('draw', { pitch: 0.8 });
      F.cut(wx, wy, 0, 900, 1.8, GOLD, Hr.hot, 1.5); F.stop(0.06);
      const r = P.recov = { kind: 'noto', t: 0, dur: 1.2, at: 0.86, ang: 0, lvl: 3 };
      while (r.t < r.dur * r.at) r.t += yield;
      AU.play('sheath'); F.glint(P.x + dir * 9, P.y - 31, 26, GOLD, 0.24);
      yield* wait(0.1);
      AU.play('iai');
      free('cut', dir, wx, wy);
      while (r.t < r.dur) r.t += yield;
      P.recov = null;
      yield* wait(1.1);
    },
  };
  // (finish.js: in place of the hero's finishing blow, however the last hit was struck)
  B.lastBlow = function (Hr) { return (BLOWS[Hr.id] || BLOWS.vesper)(Hr); };

  // ------------------------------------------------------------------ the salute
  const RISE = POSE.man({ hx: -4, hy: -70, sp: 0.36, ar: 10, nk: 0.8, hd: 0.5, fx: 22, bx: -30, ax: 44, ay: -112, bl: 1.4, ox: 26, oy: -78, oc: 0 });
  const LOOK = POSE.man({ sp: 0.04, nk: 0.5, hd: 0.45, ax: 42, ay: -122, bl: 1.4, ox: 40, oy: -108, oc: 0 }); // his own hand, his again
  const SALUTE = POSE.man({ hx: 0, hy: -90, sp: -0.04, ar: 0, nk: 0, hd: 0.02, fx: 10, bx: -10, ax: 32, ay: -138, bl: -1.57, ox: -12, oy: -78, oc: 0 });
  const SWEEP = POSE.man({ hx: 2, hy: -88, sp: 0.16, ar: 5, nk: 0.5, hd: 0.45, fx: 18, bx: -16, ax: 62, ay: -92, bl: 0.5, ox: -18, oy: -76, oc: 0 });
  const REST = POSE.man({ hx: 0, hy: -86, sp: 0.2, ar: 7, nk: 0.86, hd: 0.75, fx: 14, bx: -14, ax: 34, ay: -112, bl: 1.48, ox: 36, oy: -116, oc: 0 });
  const endSeen = () => !!(G.store.load('vigil', {}) || {}).end;

  function* salute() {
    const b = B.body, m = B.m;
    watch(b.x + b.face * 20, FLOOR - 90, 0.75, 1.4);
    let e = 0;
    while (e < 1.1) { e += yield; m.eye = L(0.35, 1, Math.min(1, e / 1)); }
    m.eye = 1;
    go(RISE, 5, 0.95); clank(0.3); yield* wait(0.8);
    go(LOOK, 4.5, 1); m.rig.kick('hd', 0.5); yield* wait(1.5);
    // the salute, all of it this time: up, held, and down
    for (const n of m.candles) n.flare = 0.8;
    b.face = G.sign(P.x - b.x) || b.face; P.facing = -b.face; // (to you: a blow may have gone past him)
    m.sink = 4; AU.play('vFlame'); go(SALUTE, 5.5, 0.95); yield* wait(1.2);
    AU.play('vBell'); yield* wait(1.3);
    AU.play('vSwing', { vol: 0.5 }); go(SWEEP, 8, 0.85); yield* wait(1.2);
    m.sink = 40; go(REST, 5, 0.95); yield* wait(0.7);
    clank(0.4); AU.play('stomp');
    // his light goes: the eye, then four of the candles. The fifth comes to you.
    e = 0;
    while (e < 1.2) { e += yield; m.eye = Math.max(0, 1 - e / 1.1); }
    m.eye = 0;
    for (let i = 0; i < 4; i++) { m.candles[i].going = true; AU.play('vSnuff'); yield* wait(0.32); }
    yield* wait(0.4);
    const [cx, cy] = at(...N.wick(m.K, 4));
    m.candles[4].lit = 0;
    P.facing = G.sign(b.x - P.x) || P.facing;
    B.gift = { t: 0, on: true, x: cx, y: cy };
    F.cineEase(1.2); F.cine.z = 0.55;
    e = 0;
    while (e < 1.9) {
      e += yield;
      const k = E.inOutQuad(Math.min(1, e / 1.8));
      B.gift.x = L(cx, P.x + P.facing * 16, k); B.gift.y = L(cy, P.y - 44, k) - Math.sin(k * Math.PI) * 50 + Math.sin(e * 4) * 3;
      F.cine.x = L(b.x, (b.x + P.x) / 2, k);
      if (Math.random() < 0.3) F.spawn({ kind: 'glow', x: B.gift.x, y: B.gift.y, vx: G.rand(-10, 10), vy: -G.rand(6, 30), life: 0.6, size: 2, color: GOLD });
    }
    AU.play('vLit', { n: 4 });
    yield* wait(1.0);
  }
  B.deathScene = function* () {
    const b = B.body, m = B.m;
    G.ui.hud(false); AU.setIntensity(0); H.clear(true);
    if (!B.freed) { const [x, y] = woundAt(); free('pierce', G.sign(b.x - P.x) || 1, x, y); yield* wait(0.9); } // (should no last blow have been struck)
    B.stays = true; b.y = FLOOR; b.jit = 0;
    G.ui.letterbox(true);
    // once seen to the end, hold Jump to go on
    const can = endSeen(), g = salute(); let r = g.next(0), held = 0;
    while (!r.done) {
      const dt = yield;
      held = G.input.down.jump ? held + dt : 0;
      if (can && held > 0.7) { g.return(); break; }
      r = g.next(dt);
    }
    if (!r.done) { m.sink = 40; m.eye = 0; go(REST, 12, 0.9); m.candles.forEach((n) => { n.lit = 0; n.going = false; }); B.gift = null; }
    if (!can && !G.debug.freeze) G.store.save('vigil', Object.assign({}, G.store.load('vigil', {}), { end: true }));
    unwatch(); G.ui.letterbox(false);
  };

  // ------------------------------------------------------------------ the ending (epilogue.js plays it)
  // Night, on the road away from the cathedral. They walk, with his last flame held out in front of them, and
  // each dark candle by the road takes light from it. He stands in the doorway behind, where he was left.
  const GY = 570, POSTS = [430, 580, 730, 880, 1030], WALK0 = 1.2, WALK_V = 88, X0 = 300;
  const sm = (a, b, x) => { const k = C((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  let eh = null, es = null, lit = [], ep = [];
  const walkX = (t) => X0 + WALK_V * Math.max(0, Math.min(t, 10) - WALK0);
  B.ending = {
    lines: [G.T('Oren kept his watch to the end.'), G.T('You carry his last flame.'), G.T('The road is lit again.')],
    lineT: [2.2, 5.2, 9.2], endT: 13.2,
    start() {
      eh = G.costumed(G.hero()); lit = POSTS.map(() => 0); ep = [];
      es = { x: X0, y: GY, facing: 1, vx: 0, vy: 0, onGround: true, squash: 0, runT: 0, atk: null, primed: false, hurtFlash: 0, dash: false, rig: {} };
    },
    update(dt, t) {
      const x = walkX(t), v = (x - es.x) / Math.max(dt, 1e-4);
      es.x = x; es.vx = v; es.runT += dt * Math.abs(v) * 0.085;
      POSTS.forEach((px, i) => {
        if (!lit[i] && x > px - 26) { lit[i] = 1e-3; AU.play('vLit', { n: i }); }
        if (lit[i]) lit[i] = Math.min(1, lit[i] + dt * 1.6);
      });
      if (Math.random() < dt * 9) ep.push({ x: x + 22, y: GY - 46, vx: -G.rand(4, 22), vy: -G.rand(10, 34), t: 0, l: G.rand(0.6, 1.4) });
      for (const p of ep) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      ep = ep.filter((p) => p.t < p.l);
    },
    draw(ctx, t) {
      const W = G.W, HT = G.H, pull = sm(0.6, 9, t), x = walkX(t);
      const z = L(2.1, 1, pull), cx = L(x + 20, W / 2, pull), cy = L(GY - 60, HT / 2, pull), warm = lit.reduce((a, b) => a + b, 0) / 5;
      const g = ctx.createLinearGradient(0, 0, 0, HT);
      g.addColorStop(0, '#05060f'); g.addColorStop(0.6, '#10142a'); g.addColorStop(1, '#1a1d36');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, HT);
      ctx.save(); ctx.translate(W / 2, HT / 2); ctx.scale(z, z); ctx.translate(-cx, -cy);
      ctx.fillStyle = '#cfd6f0';
      for (let i = 0; i < 110; i++) { ctx.globalAlpha = (0.2 + 0.5 * hash(i)) * (0.7 + 0.3 * Math.sin(t * 2 + i)); ctx.fillRect(-200 + hash(i + 9) * (W + 400), -160 + hash(i + 31) * 560, 1.5, 1.5); }
      ctx.globalAlpha = 1;
      // far hills, and mist lying between them
      [['#0d1022', 150, 0.004, 0.5], ['#0a0c1a', 96, 0.006, 2.1]].forEach(([col, h, f, ph], n) => {
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-400, HT + 200);
        for (let px = -400; px <= W + 400; px += 24) ctx.lineTo(px, GY - h - 34 * Math.sin(px * f + ph) - 14 * Math.sin(px * f * 2.7 + n));
        ctx.lineTo(W + 400, HT + 200); ctx.closePath(); ctx.fill();
        const mg = ctx.createLinearGradient(0, GY - h, 0, GY + 10); mg.addColorStop(0, 'rgba(90,100,150,0)'); mg.addColorStop(1, 'rgba(90,100,150,0.2)');
        ctx.fillStyle = mg; ctx.fillRect(-400, GY - h, W + 800, h + 10);
      });
      // the cathedral, its door open, and him inside it
      const bx = 150;
      ctx.fillStyle = '#05060e';
      D.poly(ctx, [bx - 190, GY + 4, bx - 190, GY - 230, bx - 168, GY - 330, bx - 146, GY - 230, bx - 146, GY - 250, bx, GY - 370, bx + 96, GY - 250, bx + 96, GY - 240, bx + 118, GY - 350, bx + 140, GY - 240, bx + 140, GY + 4]); ctx.fill();
      ctx.strokeStyle = 'rgba(140,156,214,0.28)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.strokeStyle = 'rgba(120,136,196,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx - 10, GY - 232, 40, 0, TAU); ctx.stroke();
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; D.line(ctx, bx - 10 + Math.cos(a) * 12, GY - 232 + Math.sin(a) * 12, bx - 10 + Math.cos(a) * 40, GY - 232 + Math.sin(a) * 40); }
      ctx.beginPath(); ctx.moveTo(bx - 56, GY); ctx.lineTo(bx - 56, GY - 90); ctx.quadraticCurveTo(bx - 50, GY - 140, bx - 10, GY - 160); ctx.quadraticCurveTo(bx + 30, GY - 140, bx + 36, GY - 90); ctx.lineTo(bx + 36, GY); ctx.closePath();
      ctx.fillStyle = '#1b2140'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#04050b'; // (his armour, at rest over the sword)
      const ox = bx - 10;
      D.poly(ctx, [ox - 15, GY, ox - 12, GY - 34, ox - 19, GY - 58, ox - 12, GY - 70, ox - 3, GY - 72, ox - 1, GY - 82, ox + 6, GY - 85, ox + 12, GY - 78, ox + 10, GY - 68, ox + 18, GY - 60, ox + 14, GY - 32, ox + 16, GY]); ctx.fill();
      D.poly(ctx, [ox + 20, GY, ox + 18, GY - 56, ox + 14, GY - 58, ox + 22, GY - 68, ox + 28, GY - 57, ox + 24, GY - 55, ox + 23, GY]); ctx.fill();
      ctx.strokeStyle = '#04050b'; ctx.lineWidth = 1.8;
      for (let i = 0; i < 4; i++) { const qx = ox - 30 + i * 5, qy = GY - 66 - i * 9; ctx.beginPath(); ctx.moveTo(ox - 8, GY - 60); ctx.quadraticCurveTo(qx, GY - 58, qx, qy); ctx.stroke(); ctx.fillRect(qx - 1.5, qy - 10, 3, 11); }
      // the road
      ctx.fillStyle = '#080913'; ctx.fillRect(-400, GY, W + 800, HT);
      ctx.fillStyle = 'rgba(150,164,220,0.25)'; ctx.fillRect(-400, GY, W + 800, 1.6);
      for (let i = 0; i < 46; i++) { const sx = -200 + hash(i + 3) * (W + 400), sw = 10 + 30 * hash(i + 7); ctx.fillStyle = 'rgba(120,132,180,' + (0.05 + 0.08 * hash(i)) + ')'; ctx.fillRect(sx, GY + 8 + 60 * hash(i + 13), sw, 2); }
      POSTS.forEach((px, i) => {
        const k = lit[i];
        if (k > 0) {
          ctx.save(); ctx.beginPath(); ctx.rect(px - 140, GY + 1, 280, 60); ctx.clip(); ctx.translate(px, GY + 4); ctx.scale(1, 0.3);
          const pool = ctx.createRadialGradient(0, 0, 4, 0, 0, 130);
          pool.addColorStop(0, G.rgba(GOLD, 0.34 * k)); pool.addColorStop(1, G.rgba(GOLD, 0)); ctx.fillStyle = pool; ctx.fillRect(-130, -130, 260, 260);
          ctx.restore();
        }
        ctx.fillStyle = '#10121f'; ctx.strokeStyle = k > 0 ? G.rgba(GOLD, 0.25 + 0.4 * k) : 'rgba(140,156,214,0.3)'; ctx.lineWidth = 1.2;
        for (const q of [[px - 17, GY, px - 13, GY - 13, px + 12, GY - 15, px + 18, GY], [px - 11, GY - 14, px - 9, GY - 26, px + 8, GY - 27, px + 11, GY - 15]]) { D.poly(ctx, q); ctx.fill(); ctx.stroke(); }
        ctx.fillStyle = k > 0 ? '#bea57a' : '#4a4658'; ctx.fillRect(px - 3.5, GY - 45, 7, 19);
        if (k > 0) flameAt(ctx, px, GY - 46, 17 * E.outCubic(k), t + i, 46 * k);
      });
      if (eh) G.drawHero(ctx, eh, es);
      for (const p of ep) D.glow(ctx, GOLD, p.x, p.y, 4, 0.6 * (1 - p.t / p.l));
      flameAt(ctx, x + 22, GY - 42 + Math.sin(t * 3) * 1.5, 13, t, 60);
      ctx.restore();
      if (warm > 0) { ctx.fillStyle = G.rgba(GOLD, 0.035 * warm); ctx.fillRect(0, 0, W, HT); }
    },
  };
  function flameAt(ctx, x, y, h, t, glow) {
    const s = Math.sin(t * 8) * 1.4, w = h * 0.32;
    D.glow(ctx, GOLD, x, y - h * 0.4, glow, 0.5);
    for (const [k, col] of [[1, GOLD], [0.55, GHOT]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x - w * 1.4 * k, y - 2, x - w * k, y - h * 0.55 * k, x + s * k, y - h * k); ctx.bezierCurveTo(x + w * k, y - h * 0.55 * k, x + w * 1.4 * k, y - 2, x, y); ctx.fillStyle = G.rgba(col, 0.95); ctx.fill(); }
  }
})();
