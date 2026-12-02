// Solfall - the road between trials, and the crossroads at its end.
// After a victory the hero walks out onto a night road instead of being handed a menu. The fire is
// lit; the offering turns over its plinths (walk up to one to read it, E to take it); a standing stone
// redraws it if the Shrine's Second Thoughts allows; and past them stands a portal for every boss.
// The first trial of a run is drawn at random; every one after it is chosen here, by walking into
// its portal. A fork may have a corrupted way: past it an arch grows out of the ground, an optional,
// far harder fight with a boss already beaten that pays a second relic (run.js, corrupt.js). The seventh portal, for
// the final trial, lies dormant. Nothing on the road can hurt you.
'use strict';
(function () {
  const FLOOR = G.FLOOR, F = G.fx, rnd = G.rand, W = G.W, TAU = G.TAU;
  const RW = 3820, WALL_L = 120, WALL_R = RW - 110, PAD = 48;
  const ARCH_X = 210, FIRE_X = 600, MERCH_X = 850, ALTAR_X = 1090, STONE_X = 1400, FOUNT_X = 1610, EVENT_X = 2360, PORTAL_X = 2680, PORTAL_GAP = 192, SEVENTH_X = 3560;
  const FORK_X = 1900, WAY_GAP = 92, FOG_X = 2090; // (v3.2a) the fork, its two waystones, and where the mist stands
  const TAG_COL = { movement: '127,227,176', weapon: '255,186,92', starlight: '150,225,255', survival: '255,154,166', risk: '255,96,56', switch: '196,170,255', pair: '255,210,122', relic: '255,224,138', corrupted: '235,30,80', duo: '255,170,220' };
  // (a hero's own boons are in the hero's colour)
  const colOf = (b) => (b.tag === 'Signature' ? G.hero().col : b.set ? G.SETS[b.set].col : TAG_COL[b.tag.toLowerCase()] || '255,214,140');
  const BLOOD = '235,30,80';
  const bossCol = (id) => (G.THEMES[id] && G.THEMES[id][1] ? G.THEMES[id][1].boss : '236,233,244');

  const REST = G.rest = { near: null, t: 0, taken: -1, msg: '', msgT: 0, flies: [], blades: [], W: RW };
  REST.maxCam = RW - W;
  REST.camTarget = () => G.clamp(G.player.x - W / 2 + G.player.facing * 70, 0, REST.maxCam);
  const P = () => G.player;
  let paint = null; // the camp's drawing helpers (hub.js), fetched when first drawn

  // ------------------------------------------------------------------ a stand-in for the boss
  // Nothing to fight here: no targets, nothing drawn.
  const RB = G.bosses.rest = {
    id: 'rest', kit: true, name: '', short: '', theme: 'hub', tips: [],
    hudCols: [null, ['#ffba5c', '#ffe08a'], ['#ffba5c', '#ffe08a'], ['#ffba5c', '#ffe08a']],
    w: 40, h: 90, ATTACKS: {},
    reset() {
      RB.maxHp = 1; RB.hp = 1; RB.phase = 1; RB.poise = 0; RB.poiseMax = 1;
      RB.staggered = false; RB.invuln = true; RB.active = false; RB.dead = false; RB.dying = false; RB.toppled = false;
      RB.ward = null; RB.attackName = '';
      RB.body = { x: -999, y: FLOOR, flash: 0, kx: 0, kv: 0, hidden: true };
      RB.core = { x: -999, y: FLOOR - 50, r: 10 };
      G.bounds = { l: WALL_L, r: WALL_R }; G.wind = 0;
    },
    attract() { RB.reset(); }, intro() { }, release() { }, interrupt() { }, pushPlayer() { },
    // (the duelling shade, when there is one, can be struck: see "who you meet on the road")
    targets() { return shadeOpen() ? [{ id: 'shade', cx: REST.ev.sh.x, cy: REST.ev.sh.y - 40, hw: 16, hh: 38 }] : []; },
    damage(d, t, o) { if (!t || t.id !== 'shade' || !shadeOpen()) return false; shadeHit(o && o.x, o && o.y); return true; },
    update() { },
    drawGround() { }, draw() { }, drawDebug() { },
  };

  // ------------------------------------------------------------------ the places
  const R = () => G.run;
  const offerTaken = () => REST.taken >= 0 || !(G.run.offer || []).length;
  // a portal's state: open (not yet fought), sealed (beaten), corrupt (beaten, and turned)
  function portalState(id) {
    const run = R();
    if (run.corrupted.includes(id)) return 'corrupt';
    if (run.beaten.includes(id)) return 'sealed';
    return run.runWon() || run.trialsWon() >= G.TRIALS ? 'sealed' : 'open'; // (v2.9a: six trials, then only the last portal)
  }
  // (v3.2a) Asked: "instead of having them choose each boss after the first, it can be branching road style like
  // sts", and then: "portal start -> relic pick -> boss -> split path of two events and then the bosses for that
  // are revealed, then 2 more, etc." and "i want the bosses to be randomized until its the next step".
  // So the road no longer shows a portal for every boss. Past the fountain it forks: two waystones, each
  // marked with who waits down that way (the fortune-teller, the smith, the altar, the shade, the doorway).
  // The rest of the road is under mist. Take a way and the mist parts: that meeting is there, and past it two
  // portals, drawn then from the bosses not yet beaten. Corrupted portals stand after them.
  // (v3.5f) One way may be corrupted ('corrupt' in kinds, run.rollCorruption): no meeting down it, and a corrupted
  // boss. foe: who it is, once it is taken. risen: its portal has grown (see "the corrupted portal grows").
  // run.fork = { trial, kinds: [a, b], pick: -1 | 0 | 1, bosses: [], spent, foe, risen } (kept with the run, so it is saved)
  const fogged = () => { const f = R().fork; return !!f && f.pick < 0; };
  // (v3.2d) the road a run opens on: a boon from the offering, then the first boss's portal. No fork, no mist.
  const firstRoad = () => R().trial === 0;
  let portalSt = [], portalKey = '';
  function portals() {
    const run = R(), f = run.fork;
    const ids = (f && f.pick >= 0 && !run.solOpen() && !run.runWon() ? f.bosses.filter((id) => !run.beaten.includes(id)) : []).concat(run.corrupted);
    const key = ids.join(',') + (firstRoad() ? '|first' : '');
    if (key !== portalKey) {
      portalKey = key;
      const px = firstRoad() ? FORK_X : PORTAL_X; // (the first road is short: its one portal stands where the fork would)
      portalSt = ids.map((id, i) => ({ id: 'portal', boss: id, x: px + i * PORTAL_GAP, reach: 70, top: 292 }));
    }
    return portalSt;
  }
  const ways = () => (fogged() ? [0, 1].map((i) => ({ id: 'way', i, x: FORK_X + (i ? WAY_GAP : -WAY_GAP), reach: 64, top: 244 })) : []);
  function altars() {
    const offer = G.run.offer || [];
    return offer.map((b, i) => ({ id: 'boon', i, x: ALTAR_X + (i - (offer.length - 1) / 2) * 124, reach: 52, top: 168 }));
  }
  function places() {
    const out = [{ id: 'fire', x: FIRE_X, reach: 90, top: 150 }].concat(altars());
    if (!R().runWon() && G.motes.here()) out.push({ id: 'merchant', x: MERCH_X, reach: 60, top: 196 }); // (v2.9k: motes.js)
    if (G.run.rerolls > 0 && REST.taken < 0 && G.run.offerKind === 'boon' && G.run.offer.length) out.push({ id: 'stone', x: STONE_X, reach: 60, top: 190 });
    out.push({ id: 'fountain', x: FOUNT_X, reach: 70, top: 200 });
    out.push(...ways());
    out.push(...evPlaces());
    out.push(...portals().filter((s) => grown(s.boss) >= 1));
    out.push({ id: 'seventh', x: SEVENTH_X, reach: 100, top: 418 });
    if (R().runWon()) out.push({ id: 'home', x: ARCH_X, reach: 90, top: 330 });
    return out;
  }

  function say(text) { REST.msg = text; REST.msgT = 2.6; }

  // ------------------------------------------------------------------ a boon turning
  // A corrupted boon is not shown for what it is at first. It stands on its plinth as the ordinary
  // boon it is a twisted form of (Keen Edge for Bloodied Edge, Steady Heart for Hollow Crown...), and
  // only when the hero comes near (or after a few seconds on the road) does the corruption take it:
  // its light stutters, crimson cracks run out from the stone and over the plinth, the stone shakes
  // and darkens, and then it breaks and re-forms black-hearted and crimson, with its true name.
  const TURN_SNAP = 1.35, TURN_END = 1.9;
  REST.turn = null;
  function initTurn() {
    const offer = G.run.offer || [], i = offer.findIndex((b) => b.cursed);
    if (i < 0) { REST.turn = null; return; }
    const ids = offer.map((b) => b.id), from = G.boonDef(offer[i].from);
    let mask = from && !ids.includes(from.id) ? from : null;
    if (!mask) mask = G.pick(G.BOONS.filter((b) => !b.heroes && !ids.includes(b.id) && G.boonOpen(b)));
    REST.turn = { i, mask, t: -1, done: false, cracks: null };
  }
  function startTurn() {
    const tn = REST.turn;
    if (!tn || tn.t >= 0) return;
    tn.t = 0;
    G.audio.play('charge', { dur: TURN_SNAP, k: 0.5 });
  }
  // what a plinth shows, and how far the corruption has taken it (0 to 1; 1 from the snap on)
  const turning = (i) => REST.turn && REST.turn.i === i && !REST.turn.done;
  const shownDef = (i) => (REST.turn && REST.turn.i === i && REST.turn.t < TURN_SNAP ? REST.turn.mask : G.run.offer[i]);
  const turnK = (i) => (!REST.turn || REST.turn.i !== i ? 1 : REST.turn.t < 0 ? 0 : Math.min(1, REST.turn.t / TURN_SNAP));
  const mixRgb = (a, b, k) => { const x = a.split(',').map(Number), y = b.split(',').map(Number); return x.map((v, j) => Math.round(v + (y[j] - v) * k)).join(','); };
  function updateTurn(dt) {
    const tn = REST.turn;
    if (!tn || tn.done) return;
    const s = altars()[tn.i];
    if (!s) return;
    if (tn.t < 0) {
      if (Math.abs(P().x - s.x) < 330 || REST.t > 6) startTurn();
      return;
    }
    const before = tn.t;
    tn.t += dt;
    const k = Math.min(1, tn.t / TURN_SNAP), cy = FLOOR - 104;
    // the build: black motes drawn up out of the stone, crimson sparks, a growing tremor
    if (tn.t < TURN_SNAP) {
      if (Math.random() < dt * (6 + 30 * k)) F.spawn({ x: s.x + rnd(-26, 26), y: cy + rnd(-20, 40), vx: rnd(-14, 14), vy: -rnd(30, 90), life: rnd(0.5, 1), size: rnd(3, 7), color: '16,3,10', wob: 40, rot: rnd(0, 6) });
      if (Math.random() < dt * 14 * k) F.spawn({ kind: 'spark', x: s.x + rnd(-20, 20), y: cy + rnd(-20, 20), vx: rnd(-160, 160), vy: rnd(-160, 60), life: rnd(0.1, 0.25), size: rnd(1.2, 2), color: BLOOD, len: 0.05 });
      if (k > 0.5) F.shake(0.6 * k);
    }
    // the snap: it breaks, and what is left is the corrupted boon
    if (before < TURN_SNAP && tn.t >= TURN_SNAP) {
      G.audio.play('shatter'); G.audio.play('boom', { k: 0.5 });
      F.impact(s.x, cy, 0.06); F.shake(7);
      F.shatter(s.x, cy, BLOOD, 18, { r: 260, r0: 18 });
      F.ring(s.x, cy, { r0: 12, r1: 170, life: 0.5, color: BLOOD, width: 5 });
      F.burst(s.x, cy, { n: 20, color: '16,3,10', speed: [40, 220], life: [0.6, 1.2], size: [4, 8], grav: -80, wob: 50 });
      cardFor = null; // (the card, if it is up, is now the true one)
    }
    if (tn.t >= TURN_END) tn.done = true;
  }
  // crimson cracks across the plinth's face, from the stone outward, drawn as far as k has taken them
  function drawCracks(ctx, s, cy, k) {
    const tn = REST.turn;
    if (!tn.cracks) {
      tn.cracks = [];
      for (let j = 0; j < 7; j++) {
        const a = -Math.PI / 2 + (j / 6 - 0.5) * 3.6 + rnd(-0.2, 0.2), pts = [[0, 0]];
        let x = 0, y = 0, dir = a;
        for (let n = 0; n < 5; n++) { dir += rnd(-0.6, 0.6); const len = rnd(7, 13); x += Math.cos(dir) * len; y += Math.sin(dir) * len; pts.push([x, y]); }
        tn.cracks.push(pts);
      }
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [w, a] of [[3.2, 0.25], [1.3, 0.85]]) {
      ctx.strokeStyle = G.rgba(BLOOD, a * Math.min(1, k * 1.6)); ctx.lineWidth = w;
      ctx.beginPath();
      for (const pts of tn.cracks) {
        const n = Math.max(1, Math.floor(k * (pts.length - 1) + 1e-6));
        ctx.moveTo(s.x + pts[0][0], cy + pts[0][1]);
        for (let j = 1; j <= n && j < pts.length; j++) ctx.lineTo(s.x + pts[j][0], cy + pts[j][1]);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // ------------------------------------------------------------------ the corrupted portal grows
  // (v3.5f) Asked: "the portal should sprout from the ground like appear as if its growing out of the ground
  // abruptly". It is not there until the hero comes near. The floor cracks and shakes, thorned roots stab up, and the
  // arch shoots up after them, thin and too tall, then snaps out to its full width. Last of all its eye opens.
  // Once only for each (fork.risen, saved with the run), and it cannot be entered until it stands.
  const GROW_NEAR = 520, GROW_ARCH = 0.38, GROW_STAND = 0.95, GROW_END = 1.5;
  let growT = -1; // how long it has been growing, in seconds; -1 when it is not
  const isFoe = (id) => { const f = R().fork; return !!f && f.foe === id && R().corrupted.includes(id); };
  // 0: nothing there; up to 1: growing; 1: it stands
  const grown = (id) => (!isFoe(id) ? 1 : growT >= 0 ? Math.min(1, growT / GROW_STAND) : R().fork.risen ? 1 : 0);
  function updateGrow(dt) {
    const s = portals().find((q) => isFoe(q.boss));
    if (!s) { growT = -1; return; }
    if (growT < 0) {
      if (R().fork.risen || REST.fogK > 0.2 || Math.abs(P().x - s.x) > GROW_NEAR) return;
      growT = 0; R().fork.risen = true;
      G.audio.play('growCrack');
    }
    const was = growT, hit = (at) => was < at && growT >= at;
    growT += dt;
    if (growT < GROW_ARCH) {
      F.shake(1 + 3 * growT / GROW_ARCH);
      if (Math.random() < dt * 60) F.spawn({ kind: 'shard', x: s.x + rnd(-70, 70), y: FLOOR - 2, vx: rnd(-60, 60), vy: -rnd(80, 240), life: rnd(0.3, 0.6), size: rnd(2, 5), color: '30,12,20', grav: 1000 });
    }
    if (hit(GROW_ARCH)) {
      G.audio.play('growBurst'); F.shake(13);
      for (const d of [-1, 1]) F.dust(s.x + d * 40, FLOOR, 9, { dir: d, speed: [80, 420], size: [8, 18], up: 60, color: '26,12,20' });
      F.burst(s.x, FLOOR - 6, { n: 30, color: '30,12,20', kind: 'shard', angle: -Math.PI / 2, spread: 2, speed: [220, 780], life: [0.5, 1.1], size: [4, 11], grav: 1300, jitter: 60 });
      F.burst(s.x, FLOOR - 10, { n: 14, color: BLOOD, kind: 'spark', angle: -Math.PI / 2, spread: 1.8, speed: [200, 620], life: [0.15, 0.4], size: [1.4, 2.6] });
    }
    if (hit(0.62)) { F.shake(6); F.burst(s.x, FLOOR - 130, { n: 14, color: '16,3,10', speed: [60, 260], life: [0.5, 1], size: [4, 8], grav: 200 }); } // (it snaps wide)
    if (hit(GROW_STAND)) G.audio.play('growEye');
    if (growT >= GROW_END) growT = -1;
  }
  // how wide and how tall the arch is, of 1, at this moment: up first, past its height, and then out
  function archSize() {
    if (growT < 0) return [1, 1];
    const t1 = GROW_ARCH + 0.16, u = G.clamp((growT - GROW_ARCH) / 0.16, 0, 1), w = G.clamp((growT - t1) / 0.12, 0, 1);
    const ring = (at, a, n) => (growT > at ? a * Math.exp(-(growT - at) * 9) * Math.cos((growT - at) * n) : a);
    return [(0.26 + 0.74 * w * w) + w * w * ring(t1 + 0.12, 0.1, 24), (1 - Math.pow(1 - u, 3)) * (1 + ring(t1, 0.16, 26))];
  }
  // the roots at its feet: [x from its middle, height, which way it leans], the tallest first up
  const ROOTS = [[-84, 150, 0.32], [86, 128, -0.36], [-112, 84, 0.5], [114, 96, -0.44], [-62, 64, -0.3], [64, 58, 0.34], [-140, 46, 0.55], [142, 40, -0.6]];
  // (those round a corrupted waystone are its own list, long since grown)
  const WAY_ROOTS = [[-58, 196, 0.24], [60, 164, -0.22], [-84, 112, 0.4], [88, 124, -0.42], [-112, 62, 0.5], [114, 54, -0.5]];
  function drawRoots(ctx, x, t, list, edge) {
    ctx.save(); ctx.lineJoin = 'round'; ctx.fillStyle = '#0c0409'; ctx.strokeStyle = G.rgba(BLOOD, edge == null ? 0.5 : edge); ctx.lineWidth = 1.2;
    (list || ROOTS).forEach(([dx, h, lean], i) => {
      const at = GROW_ARCH - 0.1 + i * 0.02, v = list || growT < 0 ? 9 : growT - at; // (since it broke the floor)
      if (v <= 0) return;
      const k = Math.min(1, v / 0.12) * (1 + 0.2 * Math.exp(-Math.max(0, v - 0.12) * 10) * Math.cos(Math.max(0, v - 0.12) * 30));
      const n = 9, mid = [], sway = Math.sin(t * 1.1 + i * 1.9) * 2;
      for (let j = 0; j <= n; j++) {
        const u = j / n;
        mid.push([x + dx + (lean * h * u * u + Math.sin(u * 5 + i * 2) * 4 * u + sway * u) * k, FLOOR + 3 - h * u * k, 8 * (1 - u) * (0.5 + 0.5 * h / 150) + 0.3]);
      }
      ctx.beginPath();
      mid.forEach(([px, py, w], j) => { if (j) ctx.lineTo(px - w, py); else ctx.moveTo(px - w, py); });
      for (let j = n; j >= 0; j--) ctx.lineTo(mid[j][0] + mid[j][2], mid[j][1]);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      for (let j = 2; j < n - 1; j += 2) { // thorns, one side and then the other
        const [px, py, w] = mid[j], d = (j / 2 + i) % 2 ? 1 : -1;
        ctx.beginPath(); ctx.moveTo(px + d * w * 0.6, py + 4); ctx.lineTo(px + d * (w + 8 * k), py - 6 * k); ctx.lineTo(px + d * w * 0.6, py - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    });
    ctx.restore();
  }
  // the floor, split under it: the cracks run out while it shakes, and stay
  function drawSplit(ctx, x) {
    const k = growT < 0 ? 1 : G.clamp(growT / GROW_ARCH, 0, 1);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [w, c, a] of [[4, '8,2,6', 0.9], [1.3, BLOOD, growT < 0 ? 0.4 : 0.85]]) {
      ctx.strokeStyle = G.rgba(c, a); ctx.lineWidth = w; ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const d = (i - 3) / 3;
        let px = x + d * 26, py = FLOOR + 3;
        ctx.moveTo(px, py);
        for (let j = 1; j <= 6 * k; j++) { px += d * (19 + 6 * Math.sin(i * 3 + j * 2)) + Math.sin(i * 5 + j * 4) * 5; py += 2.4 + 2 * Math.abs(Math.sin(i * 2 + j)); ctx.lineTo(px, py); }
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  {
    const A = G.audio, S = A.synth;
    A.define('growCrack', () => { S.noise({ dur: 0.42, vol: 0.2, type: 'lowpass', f0: 190, f1: 420, q: 1, attack: 0.08 }); for (let i = 0; i < 5; i++) S.noise({ dur: 0.03, delay: 0.05 + i * 0.065, vol: 0.1 + 0.02 * i, type: 'bandpass', f0: 900 + ((i * 3) % 5) * 240, q: 1.4 }); });
    A.define('growBurst', () => { S.tone({ type: 'sine', f0: 110, f1: 38, dur: 0.5, vol: 0.4 }); S.noise({ dur: 0.4, vol: 0.3, type: 'lowpass', f0: 1800, f1: 160, q: 0.8 }); for (let i = 0; i < 4; i++) S.noise({ dur: 0.06, delay: 0.04 + i * 0.05, vol: 0.14 - 0.02 * i, type: 'bandpass', f0: 700 + 300 * ((i * 2) % 3), q: 2 }); });
    A.define('growEye', () => { S.tone({ type: 'sawtooth', f0: 62, f1: 74, dur: 0.6, vol: 0.07, attack: 0.12 }); S.tone({ type: 'sine', f0: 466, f1: 440, dur: 0.5, vol: 0.04, attack: 0.1 }); });
  }

  REST.enter = function () {
    growT = -1;
    REST.t = 0; REST.taken = -1; REST.near = null; REST.msgT = 0;
    REST.taken2 = -1; REST.extra = false; REST.awakeT = -1; REST.newT = 0;
    enterFork();
    G.finals.enterRoad(); // (v3.3d)
    // (v2.9k) the merchant's stock, once for each road (a run continued keeps the road's own)
    const run = G.run;
    if (!run.runWon() && (!run.merch || run.merch.trial !== run.trial)) { run.seeded('merch', () => G.motes.rollStock()); run.merch.trial = run.trial; }
    initTurn();
    if (!REST.flies.length) {
      for (let i = 0; i < 40; i++) REST.flies.push({ x: WALL_L + Math.random() * (WALL_R - WALL_L), y: FLOOR - 16 - Math.random() * 160, s: 0.5 + Math.random() * 0.9, ph: Math.random() * 6.28, dx: (Math.random() - 0.5) * 14 });
      for (let i = 0; i < 360; i++) REST.blades.push({ x: 40 + Math.random() * (RW - 80), h: 5 + Math.random() * 12, lean: (Math.random() - 0.5) * 3, ph: Math.random() * 6.28, v: 0, b: 0 });
    }
  };
  REST.spawn = () => ARCH_X + 90;
  // (v2.7a) The road's own state, for a saved run (game.js): which plinths are taken, who was met and how
  // far that went, and where the hero stands. A duel with the shade not yet begun is set up again; one
  // under way is let go.
  REST.snap = function () {
    const ev = REST.ev;
    let e = null;
    if (ev) e = ev.kind === 'duel' ? (ev.state === 'wait' ? { kind: 'duel' } : null) : JSON.parse(JSON.stringify(ev));
    return { taken: REST.taken, taken2: REST.taken2, extra: REST.extra, ev: e, x: Math.round(G.player.x), f: G.player.facing };
  };
  REST.restore = function (s) {
    if (!s) return;
    REST.taken = s.taken; REST.taken2 = s.taken2; REST.extra = !!s.extra;
    REST.ev = !s.ev ? null : s.ev.kind === 'duel' ? makeEvent('duel') : s.ev;
    growT = -1;
    if (R().fork && R().fork.foe) REST.ev = null; // (nobody is met down a corrupted way)
    if (fogged()) REST.ev = null; // (a save from before the fork: its meeting waits down a way now)
    REST.fogK = fogged() ? 1 : 0;
    initTurn(); cardFor = null;
    G.player.x = G.clamp(s.x || REST.spawn(), WALL_L + 20, WALL_R - 20); G.player.facing = s.f || 1;
    G.cam.x = REST.camTarget();
  };

  // Make the hero over again where they stand, so a boon or relic just taken works at once.
  REST.retake = retake;
  function retake() {
    const p = P(), x = p.x, y = p.y, f = p.facing, vy = p.vy, ground = p.onGround, ult = p.ult;
    G.run.ult = ult;
    p.reset(); G.flow.reset();
    p.x = x; p.y = y; p.facing = f; p.vy = vy; p.onGround = ground; p.ult = ult; p.ember = G.PLAYER.SEG * p.segs;
    G.ui.buildHp(p.maxHp); G.ui.buildRun();
  }

  // A set's third boon opens its crown: the hero is lit with the set's colour, and the road says so.
  // (was: the crowns open before, R.crownSets())
  function crowned(was) {
    const cs = R().crownSets().find((s) => !was.includes(s));
    if (!cs) return;
    const p = P(), S = G.SETS[cs];
    G.sets.reset(); // (a new crown starts empty)
    G.audio.play('crownTaken');
    F.ring(p.x, p.y - 40, { r0: 10, r1: 190, life: 0.6, color: S.col, width: 6 });
    F.burst(p.x, p.y - 40, { n: 26, color: S.col, speed: [40, 260], life: [0.6, 1.3], size: [2, 4.5], grav: -160, wob: 120, jitter: 20 });
    say(G.T('The {0} crown: {1}', S.name, S.crown));
  }
  REST.crowned = crowned;
  // (v2.6c) Two boons each of two sets wake their duo: the two sets' lights wind round the hero.
  // A swap that breaks it puts it to sleep, and the road says that too.
  function duoed(was) {
    const now = R().duos(), p = P(), woke = now.filter((d) => !was.includes(d)), slept = was.filter((d) => !now.includes(d));
    if (!woke.length) { if (slept.length) { G.audio.play('uiMove'); say(G.T('Your duo {0} goes quiet', slept.map((d) => d.name).join(' + '))); } return; }
    G.audio.play('crownTaken');
    for (const s of new Set(woke.flatMap((d) => d.of))) { // (v3.4g: one boon can wake two)
      const c = G.SETS[s].col;
      F.ring(p.x, p.y - 40, { r0: 10, r1: 170, life: 0.6, color: c, width: 5 });
      F.burst(p.x, p.y - 40, { n: 16, color: c, speed: [40, 240], life: [0.6, 1.2], size: [2, 4], grav: -160, wob: 120, jitter: 20 });
    }
    say(G.T('Duo: {0}', woke.map((d) => d.name).join(' + ')));
  }

  // ------------------------------------------------------------------ the relic awakens (v2.6a)
  // On the road after trials II, IV and VI the run's relic stirs in the fire: it turns in the flames,
  // and the portals wait until it is held to them. Then it rises out of the fire to the hero and
  // wakes a stage (Kindled, Awakened, Ascendant: relics.js). Every relic held wakes with it.
  const AWAKE_T = 1.7, RISE_T = 0.7;
  function awaken() {
    const p = P(), s = G.relics.awaken(), id = G.relics.held()[0], c = G.relics.col(id);
    REST.awakeT = 0; REST.awakeCol = c;
    retake();
    G.audio.play('crownTaken'); G.audio.play('segment');
    F.shake(5); F.stop(0.06);
    F.ring(FIRE_X, FLOOR - 80, { r0: 10, r1: 220, life: 0.6, color: c, width: 6 });
    F.burst(FIRE_X, FLOOR - 40, { n: 30, color: c, speed: [80, 320], angle: -Math.PI / 2, spread: 1.4, life: [0.5, 1.1], size: [2, 4], grav: -140 });
    say(G.T('{0}: {1}', G.relicDef(id).name, G.relics.STAGES[s]));
    cardFor = null;
  }
  function updateAwake(dt) {
    if (REST.awakeT < 0) return;
    const before = REST.awakeT, p = P(), c = REST.awakeCol;
    REST.awakeT += dt;
    // it reaches the hero: a ring closes on them, and the stage is named over their head
    if (before < RISE_T && REST.awakeT >= RISE_T) {
      G.audio.play('heal');
      F.ring(p.x, p.y - 40, { r0: 150, r1: 16, life: 0.4, color: c, width: 5 });
      F.burst(p.x, p.y - 40, { n: 22, color: c, speed: [40, 240], life: [0.6, 1.3], size: [2, 4.5], grav: -160, wob: 120, jitter: 20 });
      F.text(p.x, p.y - 120, G.relics.STAGES[G.run.awake].toUpperCase(), { color: c, size: 22, life: 1.4 });
    }
    if (REST.awakeT >= AWAKE_T) REST.awakeT = -1;
  }
  // where the relic is drawn: turning in the flames while it waits, then rising to the hero
  function relicAt(t) {
    const bob = Math.sin(t * 2.2) * 5, fx = FIRE_X, fy = FLOOR - 92 + bob;
    if (REST.awakeT >= 0 && REST.awakeT < RISE_T) {
      const k = REST.awakeT / RISE_T, e = k * k * (3 - 2 * k), p = P();
      return { x: fx + (p.x - fx) * e, y: fy + (p.y - 60 - fy) * e - Math.sin(Math.PI * k) * 90, k };
    }
    return G.relics.pending() ? { x: fx, y: fy, k: 0 } : null;
  }

  function use(s) {
    const p = P(), run = R();
    if (s.id === 'boon') {
      if (turning(s.i)) { startTurn(); return; } // (nothing can be taken while it turns)
      if (REST.t < REST.newT) return; // (v3.4g: the next offering has only just come)
      if (mineI(s.i) || closed()) { G.audio.play('uiMove'); say(mineI(s.i) ? G.T('Yours for the run') : G.T('One each rest')); return; }
      const b = run.offer[s.i], c = colOf(b), crownWas = run.crownSets(), duoWas = run.duos();
      if (b.relicReward) run.extraRelics.push(b.id); else run.take(s.i);
      if (REST.taken < 0) REST.taken = s.i; else REST.taken2 = s.i;
      retake();
      G.audio.play('segment'); G.audio.play('heal');
      F.flash(c, 0.16, 0.3); F.shake(4);
      F.shatter(s.x, FLOOR - 104, c, 14, { r: 240, r0: 24 });
      F.ring(s.x, FLOOR - 104, { r0: 10, r1: 150, life: 0.45, color: c, width: 6 });
      F.burst(p.x, p.y - 10, { n: 16, color: c, speed: [20, 130], life: [0.6, 1.2], size: [2, 4], grav: -220, wob: 130, jitter: 22 });
      say(run.replaced ? G.T('{0} (for {1})', b.name, run.replaced.name) : b.name);
      crowned(crownWas);
      duoed(duoWas);
      // (v3.4g) the Switch offering taken: the road's own takes its place, and one is taken from that as ever
      if (run.offerKind === 'switch') {
        run.rollOffer(((run.merch && run.merch.boons) || []).map((id) => G.boonDef(id)));
        REST.taken = REST.taken2 = -1; REST.newT = REST.t + 0.7; cardFor = null;
        for (const a of altars()) F.ring(a.x, FLOOR - 104, { r0: 60, r1: 12, life: 0.5, color: '236,233,244', width: 3 });
        initTurn();
      }
    } else if (s.id === 'stone') {
      if (run.reroll()) {
        G.audio.play('uiSelect'); G.audio.play('whoosh'); F.shake(4);
        for (const a of altars()) F.shatter(a.x, FLOOR - 104, '236,233,244', 8, { r: 160, r0: 16 });
        initTurn();
        say(G.T('The offering is redrawn'));
      } else G.audio.play('empty');
    } else if (s.id === 'portal') {
      const st = portalState(s.boss);
      if (st === 'sealed') { G.audio.play('uiMove'); say(run.beaten.includes(s.boss) ? G.T('Sealed: beaten this run') : G.T('Sealed')); return; }
      if (!offerTaken()) { G.audio.play('empty'); say(G.T('Take from the offering first')); return; }
      if (G.relics.pending()) { G.audio.play('empty'); say(G.T('Your relic stirs at the fire')); return; }
      G.audio.play('uiSelect');
      if (st === 'corrupt') { G.audio.play('roar'); F.shake(8); }
      run.roused = st !== 'corrupt' && isRoused(s.boss);
      run.aspect = st !== 'corrupt' ? aspectOf(s.boss) : null;
      G.enterPortal(s.boss, st === 'corrupt');
    } else if (s.id === 'seventh') {
      // (v2.9a) six trials won: it opens on Sol (v3.3d: or another, finals.js)
      if (run.solOpen()) {
        if (!offerTaken()) { G.audio.play('empty'); say(G.T('Take from the offering first')); return; }
        if (G.relics.pending()) { G.audio.play('empty'); say(G.T('Your relic stirs at the fire')); return; }
        // (v3.0a) the run ends at Sol: corrupted portals left open close for good. Warn once first.
        if (run.corrupted.length && !run.lastWarned) { run.lastWarned = true; G.audio.play('uiMove'); say(G.T('Corrupted portals close once you go in. Touch again to go')); REST.msgT = 3.6; return; }
        const who = run.final();
        G.audio.play('uiSelect'); G.audio.play('charge', { dur: 0.8 }); F.shake(6);
        if (who === 'sol') F.flash('255,250,236', 0.7, 0.8); else F.vig('4,2,10', 0.9, 0.8);
        G.enterPortal(who, false);
        return;
      }
      G.audio.play(run.runWon() ? 'pulse' : 'uiMove', { k: 0.4 });
      say(run.runWon() ? G.T('Its light is yours now') : G.T('Dormant'));
    } else if (s.id === 'home') {
      G.audio.play('uiSelect');
      G.toHub('gate');
    } else if (s.id === 'fountain') {
      // the Cleansing Fountain: purge a corrupted boon's bane, for Motes (ui.js shows the choice)
      if (!run.banes().length) { G.audio.play('uiMove'); say(run.order.some((id) => G.boonDef(id).cursed) ? G.T('Nothing left to cleanse') : G.T('Nothing here needs cleansing')); return; }
      G.audio.play('uiSelect');
      G.ui.showFountain();
    } else if (s.id === 'merchant') { G.audio.play('uiSelect'); G.ui.showMerchant(); }
    else if (s.id === 'way') takeWay(s);
    else if (s.id === 'meet') meet(s);
    else if (s.id === 'card') turnCard(s);
    else if (s.id === 'smith') smith();
    else if (s.id === 'pledge') pledge(s);
    else if (s.id === 'duel') startDuel();
    else if (s.id === 'door') {
      G.audio.play('uiSelect'); G.audio.play('charge', { dur: 0.5 });
      F.flash('255,226,186', 0.5, 0.5);
      G.enterChampion();
    }
    else if (s.id === 'fire' && G.relics.pending()) awaken();
    else if (s.id === 'fire') {
      G.audio.play('whoosh');
      F.burst(FIRE_X, FLOOR - 30, { n: 24, color: '255,170,90', speed: [60, 260], angle: -Math.PI / 2, spread: 1.2, life: [0.4, 1], size: [1.6, 3.4], grav: -120 });
      say(G.T('The fire is warm'));
    }
  }

  // (v2.6e) Banish (once the Shrine's Banishment is bought): the flourish key at a plinth strikes its
  // boon from the run and draws another there.
  function banish(s) {
    const run = R();
    if (turning(s.i)) { startTurn(); return; }
    if (mineI(s.i) || closed()) { G.audio.play('uiMove'); return; }
    if (run.offerKind !== 'boon') { G.audio.play('empty'); say(run.offerKind === 'switch' ? G.T('These cannot be banished') : G.T('Spoils cannot be banished')); return; }
    if (run.banishes <= 0) { G.audio.play('empty'); say(G.T('No banish left this run')); return; }
    const old = run.offer[s.i], cy = FLOOR - 104, wasCursed = !!old.cursed;
    const nb = run.banish(s.i);
    G.audio.play('shatter'); G.audio.play('whoosh'); F.shake(5);
    F.shatter(s.x, cy, '90,84,110', 14, { r: 220, r0: 20 });
    F.burst(s.x, cy, { n: 16, color: '20,16,30', speed: [60, 260], life: [0.5, 1], size: [4, 8], grav: -60 });
    if (wasCursed || (REST.turn && REST.turn.i === s.i)) initTurn();
    cardFor = null;
    say(G.T('{0} banished', old.name) + (nb ? '' : ''));
  }

  // ------------------------------------------------------------------ who you meet on the road (v2.2a)
  // On a little over half the roads someone waits between the fountain and the portals: a
  // fortune-teller with three face-down cards, a wandering smith, an altar that takes a pledge, or a
  // shade that wants a duel. Never the same one two roads running.
  const EVENT_CHANCE = 0.55;
  const EV_COL = { fortune: '214,170,255', smith: '255,170,90', pledge: '235,30,80', duel: '170,160,210' };
  REST.ev = null; REST.taken2 = -1; REST.extra = false; REST.newT = 0;
  // (with the altar's pledge made, a second boon may be taken from the offering)
  const mineI = (i) => REST.taken === i || REST.taken2 === i;
  const closed = () => REST.taken >= 0 && !(REST.extra && REST.taken2 < 0);
  {
    const S = G.audio.synth;
    // a card turned on cloth
    G.audio.define('cardflip', () => {
      S.noise({ dur: 0.07, vol: 0.18, type: 'bandpass', f0: 2600, q: 1.5 });
      S.tone({ type: 'sine', f0: 660, f1: 990, dur: 0.16, vol: 0.05, delay: 0.04 });
    });
    // the smith's hammer on the anvil
    G.audio.define('anvil', (o) => {
      const k = (o && o.k) || 1;
      S.noise({ dur: 0.03, vol: 0.2 * k, type: 'highpass', f0: 3000 });
      S.tone({ type: 'triangle', f0: 1870, f1: 1840, dur: 0.5, vol: 0.06 * k });
      S.tone({ type: 'sine', f0: 2810, f1: 2790, dur: 0.35, vol: 0.03 * k });
    });
    // a pledge taken: a low drone and a bell struck under it
    G.audio.define('pledge', () => {
      S.tone({ type: 'sawtooth', f0: 55, f1: 52, dur: 1.1, vol: 0.06, attack: 0.1 });
      S.tone({ type: 'sine', f0: 311, f1: 300, dur: 1.2, vol: 0.08 });
      S.tone({ type: 'sine', f0: 466, f1: 452, dur: 0.9, vol: 0.04 });
    });
    // the shade, drawing in the dark: a thin hiss, then a dry snap as it goes
    G.audio.define('duelprep', () => { S.noise({ dur: 0.3, vol: 0.08, type: 'highpass', f0: 5200, attack: 0.2 }); });
    G.audio.define('dueldash', () => {
      S.noise({ dur: 0.12, vol: 0.28, type: 'bandpass', f0: 2200, f1: 900, q: 1.2 });
      S.tone({ type: 'triangle', f0: 1500, f1: 600, dur: 0.1, vol: 0.05 });
    });
    G.audio.define('duelhit', () => {
      S.noise({ dur: 0.05, vol: 0.3, type: 'highpass', f0: 3400 });
      S.tone({ type: 'square', f0: 880, f1: 1320, dur: 0.09, vol: 0.05 });
      S.tone({ type: 'sine', f0: 1320, dur: 0.4, vol: 0.05, delay: 0.05 });
    });
  }
  // The Champion's doorway (v2.5a, champion.js): from the road before trial III to the one before
  // trial VI, now and then, once a run, a crack of dawn light opens in a rock where the road's meeting
  // would be, and he sits inside it. It takes the place of whoever else might have been met.
  const CHAMP_CHANCE = 0.2;
  const champDoor = () => { const run = R(); return !run.champMet && run.trial >= 2 && run.trial <= 5 && run.offerKind === 'boon' && !run.runWon() && !!G.bosses.champion && Math.random() < CHAMP_CHANCE; };
  REST.doorX = EVENT_X;
  // back on the road from his duel: the doorway has closed
  REST.back = function (lost) {
    REST.near = null;
    if (REST.ev && REST.ev.kind === 'champion') REST.ev.done = true;
    say(lost ? G.T('He helps you up. The doorway closes behind you.') : G.T('He nods, and the doorway closes'));
    cardFor = null;
  };
  function rollEvent() {
    const run = R();
    if (G.debug.event) return makeEvent(G.debug.event);
    if (champDoor()) return makeEvent('champion');
    if (run.runWon() || run.offerKind === 'relic' || Math.random() >= EVENT_CHANCE) return null;
    const kinds = ['fortune', 'smith', 'pledge', 'duel'].filter((k) => k !== run.lastEvent && (k !== 'smith' || run.temperable().length));
    return makeEvent(G.pick(kinds));
  }
  // (v3.2a) the fork: two different meetings to choose between, never the one met on the last road. The
  // Champion's doorway, when it would have opened, is one of the two (his duel is now a choice).
  // (v3.2c) Five more ways, so the same pairs do not keep coming round: the Quiet Fire (one more health for the
  // run), the Mote Cache, the Thorn Altar (a health for two boons), the Star Spring (Dawnbreak full) and the
  // Wager Stone (win the next trial hit twice or less, for Motes). Each is one thing to touch, once.
  const MEET = { camp: 1, cache: 1, blood: 1, spring: 1, wager: 1 };
  const CACHE = () => 30 + 6 * R().trial, WAGER_PAY = 70, ROUSE_CHANCE = 0.3;
  const WAY_COL = { fortune: EV_COL.fortune, smith: EV_COL.smith, pledge: EV_COL.pledge, duel: EV_COL.duel, champion: '255,226,186',
    corrupt: BLOOD, camp: '255,176,104', cache: '160,226,255', blood: '255,70,96', spring: '255,240,170', wager: '255,206,110' };
  const wayName = (k) => ({ fortune: G.T('The Fortune-Teller'), smith: G.T('The Wandering Smith'), pledge: G.T('The Omen Altar'), duel: G.T('The Duelling Shade'), champion: G.T('The Doorway'), corrupt: G.T('The Corrupted Way'),
    camp: G.T('The Quiet Fire'), cache: G.T('The Mote Cache'), blood: G.T('The Thorn Altar'), spring: G.T('The Star Spring'), wager: G.T('The Wager Stone') }[k]);
  const wayDesc = (k) => ({
    corrupt: G.T('No meeting. A corrupted boss waits, for a second relic. It closes at your next trial.'),
    camp: G.T('Rest here: one more health for the run.'),
    cache: G.T('Motes left under a cairn: {0}.', CACHE()),
    blood: G.T('Give one health for the run. Take two boons. Mending costs more after.'),
    spring: G.T('Drink: Dawnbreak is full for the next trial.'),
    wager: G.T('Win the next trial hit twice or less: {0} Motes.', WAGER_PAY),
    fortune: G.T('Turn one of three cards: a boon, Motes, or a corrupted boon.'),
    smith: G.T('Pay Motes for one more of a boon you hold.'),
    pledge: G.T('An omen more next trial, for a second boon from the offering.'),
    duel: G.T('Strike it three times before it touches you, for a relic.'),
    champion: G.T('Someone waits in the light. A duel: lose it, and you lose nothing.'),
  }[k]);
  function rollFork() {
    const run = R();
    let kinds = ['fortune', 'smith', 'pledge', 'duel', 'camp', 'cache', 'blood', 'spring', 'wager'].filter((k) => (k !== 'smith' || run.temperable().length) && (k !== 'blood' || P().maxHp > 2));
    if (kinds.length > 2) kinds = kinds.filter((k) => k !== run.lastEvent);
    kinds = G.shuffle(kinds).slice(0, 2);
    if (champDoor()) kinds[Math.random() < 0.5 ? 0 : 1] = 'champion';
    if (G.debug.event) kinds[0] = G.debug.event;
    return { trial: run.trial, kinds, pick: -1, bosses: [], spent: false };
  }
  // on to the road: a new fork after a trial won; the same one, as it was left, after a corrupted portal
  function enterFork() {
    const run = R();
    if (firstRoad()) {
      if (!run.fork || run.fork.trial !== 0) { const id = run.foe(); run.current = null; run.fork = { trial: 0, kinds: [], pick: 0, bosses: [id], spent: true }; }
      REST.ev = null;
    } else if (run.runWon() || run.solOpen()) { run.fork = null; REST.ev = run.seeded('event', rollEvent); } // (no bosses left to choose: the road as it was)
    else {
      if (!run.fork || run.fork.trial !== run.trial) {
        run.fork = run.seeded('fork', rollFork);
        // (v3.5f: one of the two may be corrupted instead. The Champion's way never is, so it is him or that.)
        const kinds = run.fork.kinds, bad = run.rollCorruption(G.debug.event ? 0 : kinds.indexOf('champion'));
        if (bad >= 0) kinds[bad] = 'corrupt';
      }
      const f = run.fork;
      REST.ev = f.pick >= 0 && !f.spent && f.kinds[f.pick] !== 'corrupt' ? makeEvent(f.kinds[f.pick]) : null;
    }
    REST.fogK = fogged() ? 1 : 0;
    // (v3.2c) a wager settled in the last trial is paid, or not, as the hero steps on to the road
    if (run.wagerRes) {
      const won = run.wagerRes === 'won'; run.wagerRes = null;
      say(won ? G.T('Wager won: +{0} Motes', G.motes.add(WAGER_PAY)) : G.T('Wager lost')); REST.msgT = 4;
      G.audio.play(won ? 'segment' : 'uiMove');
    }
  }
  const aspectOf = (id) => { const f = R().fork; return (f && f.aspects && !R().corrupted.includes(id) && f.aspects[id]) || null; };
  const aspectDef = (id) => G.aspects.def(id, aspectOf(id));
  const portalCol = (id) => (aspectDef(id) ? aspectDef(id).col : bossCol(id)); // (a portal burns in its aspect's colour)
  const isRoused = (id) => { const f = R().fork; return !!f && f.roused === id && !R().corrupted.includes(id); };
  // one of the five plain ways: touched once
  function meet(s) {
    const ev = REST.ev, run = R(), p = P(), c = WAY_COL[ev.kind];
    if (ev.done) { G.audio.play('uiMove'); return; }
    let got = '';
    if (ev.kind === 'camp') { run.bonusHp = (run.bonusHp || 0) + 1; got = G.T('One more health, for the run'); G.audio.play('heal'); }
    else if (ev.kind === 'cache') { got = G.T('+{0} Motes', G.motes.add(CACHE())); G.audio.play('segment'); }
    else if (ev.kind === 'blood') {
      if (p.maxHp <= 2) { G.audio.play('empty'); say(G.T('You have too little to give')); return; }
      run.bonusHp = (run.bonusHp || 0) - 1; run.thorns = (run.thorns || 0) + 1; // (v3.5g: Mending costs more after, motes.js)
      const names = [];
      for (let i = 0; i < 2; i++) { const was = run.crownSets(), dw = run.duos(), b = run.freeBoon(); if (b) { names.push(b.name); crowned(was); duoed(dw); } }
      if (!names.length) names.push(G.T('+{0} Motes', G.motes.add(60)));
      got = names.join('  +  ');
      G.audio.play('shatter'); G.audio.play('segment'); F.shake(6); F.flash(c, 0.12, 0.25);
    } else if (ev.kind === 'spring') { p.ult = 100; run.ult = 100; got = G.T('Dawnbreak is full'); G.audio.play('heal'); G.audio.play('crownTaken'); }
    else if (ev.kind === 'wager') { run.wager = run.trial + 1; got = G.T('The wager is made'); G.audio.play('pledge'); }
    ev.done = true;
    retake();
    F.ring(s.x, FLOOR - 90, { r0: 10, r1: 170, life: 0.5, color: c, width: 5 });
    F.burst(s.x, FLOOR - 80, { n: 18, color: c, speed: [40, 240], life: [0.5, 1.1], size: [2, 4], grav: -160, wob: 90 });
    F.burst(p.x, p.y - 10, { n: 12, color: c, speed: [20, 130], life: [0.6, 1.2], size: [2, 4], grav: -220, wob: 130, jitter: 22 });
    say(got); REST.msgT = 3.4;
    cardFor = null;
  }
  function takeWay(s) {
    const run = R(), f = run.fork, kind = f.kinds[s.i], c = WAY_COL[kind];
    f.pick = s.i;
    f.bosses = run.seeded('way', () => G.shuffle(run.left()).slice(0, 2)); // (only now are its bosses drawn)
    // (v3.2c) now and then one of the two is roused: it fights its own way (G.twist, as on Ascension +3) and pays more
    f.roused = run.seeded('rouse', () => (Math.random() < ROUSE_CHANCE ? f.bosses[Math.random() < 0.5 ? 0 : f.bosses.length - 1] : null));
    f.aspects = {}; for (const id of f.bosses) f.aspects[id] = run.seeded('aspect', () => G.aspects.roll(id)); // (v3.2f) each boss shown may wear an aspect
    run.ways = run.ways || []; run.ways[run.trial] = kind;
    const bad = kind === 'corrupt';
    if (bad) { f.foe = run.openCorrupt(); f.risen = false; f.spent = true; growT = -1; }
    REST.ev = bad ? null : makeEvent(kind);
    G.audio.play('uiSelect'); G.audio.play(bad ? 'roar' : 'whoosh'); F.shake(bad ? 8 : 3);
    F.ring(s.x, FLOOR - 110, { r0: 10, r1: 170, life: 0.5, color: c, width: 5 });
    F.burst(s.x, FLOOR - 110, { n: 16, color: c, speed: [40, 220], life: [0.5, 1.1], size: [2, 4], grav: -140, wob: 90 });
    say(G.T('The mist parts'));
    cardFor = null;
  }
  function makeEvent(kind) {
    R().lastEvent = kind;
    const ev = { kind, done: false, t: 0 };
    if (kind === 'fortune') ev.cards = G.shuffle(['boon', 'shards', 'curse']).map((what, i) => ({ what, i, flip: 0 }));
    if (kind === 'duel') { ev.state = 'wait'; ev.sh = shade(EVENT_X + 30, FLOOR, -1, 'kneel'); ev.hits = 0; ev.dashes = 0; }
    if (kind === 'smith') ev.beat = 0;
    if (kind === 'champion') R().champMet = true;
    return ev;
  }
  function evPlaces() {
    const ev = REST.ev;
    if (!ev) return [];
    if (ev.kind === 'fortune') return ev.cards.map((c) => ({ id: 'card', i: c.i, x: EVENT_X + (c.i - 1) * CARD_GAP, reach: 34, top: 150 }));
    if (ev.kind === 'smith') return [{ id: 'smith', x: EVENT_X, reach: 80, top: 190 }];
    if (ev.kind === 'pledge') return [{ id: 'pledge', x: EVENT_X, reach: 70, top: 220 }];
    if (ev.kind === 'duel' && ev.state === 'wait') return [{ id: 'duel', x: ev.sh.x, reach: 90, top: 150 }];
    if (ev.kind === 'champion' && !ev.done) return [{ id: 'door', x: EVENT_X, reach: 80, top: 262 }];
    if (MEET[ev.kind]) return [{ id: 'meet', x: EVENT_X, reach: 84, top: 256 }];
    return [];
  }

  // -- the fortune-teller: three cards face down; one is a boon, one Motes (v2.9k: was Sunshards), one a corrupted boon
  const CARD_GAP = 74;
  function turnCard(s) {
    const ev = REST.ev, run = R(), c = ev.cards[s.i];
    if (ev.done) { G.audio.play('uiMove'); say(G.T('The cards are spent')); return; }
    ev.done = true; ev.pick = c.i;
    for (const k of ev.cards) k.flip = k === c ? 0.001 : -0.25 - 0.15 * Math.abs(k.i - c.i); // (the others turn a moment later)
    let got = '', col = EV_COL.fortune;
    if (c.what === 'boon') { const was = run.crownSets(), dw = run.duos(), b = run.freeBoon(); if (b) { got = b.name; col = colOf(b); crowned(was); duoed(dw); } else c.what = 'shards'; }
    if (c.what === 'curse') { const b = run.freeCurse(); if (b) { got = b.name; col = BLOOD; } else c.what = 'shards'; }
    if (c.what === 'shards') { G.motes.add(30); got = G.T('+{0} Motes', 30); col = G.motes.COL; }
    retake();
    G.audio.play('cardflip'); G.audio.play(c.what === 'curse' ? 'shatter' : 'segment');
    F.shake(c.what === 'curse' ? 6 : 3);
    F.ring(s.x, FLOOR - 74, { r0: 8, r1: 120, life: 0.45, color: col, width: 5 });
    F.burst(s.x, FLOOR - 74, { n: 14, color: col, speed: [40, 200], life: [0.5, 1], size: [2, 4], grav: -160, wob: 90 });
    if (c.what === 'curse') F.shatter(s.x, FLOOR - 74, BLOOD, 10, { r: 200, r0: 14 });
    say(got);
  }

  // -- the wandering smith: Motes (v2.9k: was Sunshards) for one more of a boon you hold (ui.js shows the choice)
  function smith() {
    if (!R().temperable().length) { G.audio.play('uiMove'); say(G.T('Nothing you hold can be tempered')); return; }
    G.audio.play('uiSelect');
    G.ui.showSmith();
  }
  // (v2.9k) something bought from the merchant (ui.js): a boon is worked like one from the offering
  REST.bought = function (row, crownWas, duoWas) {
    const p = P(), c = row.kind === 'boon' ? colOf(G.boonDef(row.id)) : row.kind === 'item' ? G.motes.item(row.id).col : G.hero().col;
    retake();
    G.audio.play('segment');
    F.burst(p.x, p.y - 10, { n: 16, color: c, speed: [20, 130], life: [0.6, 1.2], size: [2, 4], grav: -220, wob: 130, jitter: 22 });
    F.burst(MERCH_X, FLOOR - 70, { n: 10, color: G.motes.COL, speed: [40, 160], life: [0.4, 0.9], size: [1.5, 3], grav: -120 });
    if (row.kind === 'boon') { crowned(crownWas); duoed(duoWas); }
    say(row.kind === 'mend' ? G.T('One more health, for the run') : row.name);
  };
  REST.tempered = function () {
    const x = EVENT_X;
    G.audio.play('anvil', { k: 1.4 }); G.audio.play('segment');
    F.shake(4);
    F.burst(x, FLOOR - 62, { n: 22, color: '255,186,92', speed: [120, 520], angle: -Math.PI / 2, spread: 1.6, life: [0.2, 0.6], kind: 'spark', size: [1.5, 3], grav: 900 });
    retake();
  };

  // -- the omen altar: an omen more in the next trial, for a second boon from this offering
  function pledge(s) {
    const ev = REST.ev, run = R();
    if (ev.done) { G.audio.play('uiMove'); say(G.T('Your pledge is made')); return; }
    ev.done = true; run.pledge = true; REST.extra = true; cardFor = null;
    G.audio.play('pledge'); F.shake(5);
    F.ring(s.x, FLOOR - 120, { r0: 10, r1: 170, life: 0.6, color: BLOOD, width: 5 });
    F.burst(s.x, FLOOR - 120, { n: 20, color: '16,3,10', speed: [40, 200], life: [0.6, 1.2], size: [4, 8], grav: -80, wob: 50 });
    F.burst(P().x, P().y - 30, { n: 12, color: BLOOD, speed: [60, 220], life: [0.3, 0.7], size: [2, 3], kind: 'spark' });
    say(REST.taken >= 0 ? G.T('Take a second boon') : G.T('Take two from the offering'));
  }

  // -- the duelling shade: it dashes at you, six times at most. Strike it three times before its blade
  // touches you and it leaves a relic. Touched, the duel is lost (nothing on the road can hurt you).
  const SH_IN = 0.22, SH_PREP = 0.55, SH_LOCK = 0.15, SH_SPEED = 1300, SH_REST = 0.6, SH_DASHES = 6, SH_WIN = 3;
  function shade(x, y, face, pose) { return { x, y, face, pose, p: G.veilShade.pose(pose), to: null, clone: true, tilt: 0, vis: 0.85, flash: 0, vy: 0 }; }
  function setPose(sh, name) { sh.pose = name; sh.to = G.veilShade.pose(name); }
  function startDuel() {
    const ev = REST.ev;
    ev.state = 'fight'; ev.step = 'out'; ev.t = 0;
    setPose(ev.sh, 'idle');
    G.audio.play('uiSelect'); G.audio.play('duelprep');
  }
  const shadeOpen = () => { const ev = REST.ev; return ev && ev.kind === 'duel' && ev.state === 'fight' && ev.step !== 'out' && ev.sh.vis > 0.5; };
  function shadeHit(x, y) {
    const ev = REST.ev, sh = ev.sh;
    ev.hits++; sh.flash = 1;
    G.audio.play('duelhit'); F.stop(0.06); F.shake(4);
    F.ring(sh.x, sh.y - 40, { r0: 6, r1: 70, life: 0.25, color: EV_COL.duel, width: 4 });
    F.burst(sh.x, sh.y - 40, { n: 10, color: EV_COL.duel, speed: [80, 320], life: [0.2, 0.5], size: [2, 4], kind: 'spark' });
    if (ev.hits >= SH_WIN) { duelOver(true); return; }
    ev.step = 'out'; ev.t = 0; ev.locked = false; // (struck, it is gone, and comes again from somewhere else)
  }
  function duelOver(won) {
    const ev = REST.ev, sh = ev.sh, run = R();
    ev.state = won ? 'won' : 'lost'; ev.done = true; ev.t = 0; sh.tilt = 0;
    setPose(sh, won ? 'kneel' : 'sheathe');
    if (!won) { G.audio.play('uiBack'); say(G.T('Not this time')); return; }
    const pool = G.RELICS.filter((r) => G.meta.unlocked(r) && !G.relic(r.id) && r.id !== 'crown' && r.id !== 'phoenix');
    G.audio.play('pulse'); G.audio.play('heal');
    F.ring(sh.x, sh.y - 40, { r0: 10, r1: 160, life: 0.5, color: paint.GOLD, width: 6 });
    F.burst(P().x, P().y - 10, { n: 16, color: paint.GOLD, speed: [20, 130], life: [0.6, 1.2], size: [2, 4], grav: -220, wob: 130, jitter: 22 });
    if (pool.length) { const r = G.pick(pool); run.extraRelics.push(r.id); retake(); say(r.name); }
    else { G.motes.add(40); say(G.T('+{0} Motes', 40)); } // (v2.9k: was 60 Sunshards)
  }
  function shadeSpot() {
    const ev = REST.ev, p = P();
    const side = p.x < WALL_L + 420 ? 1 : p.x > WALL_R - 420 ? -1 : Math.random() < 0.5 ? -1 : 1;
    const air = ev.dashes >= 2 && Math.random() < 0.35;
    return { x: G.clamp(p.x + side * rnd(250, 340), WALL_L + 50, WALL_R - 50), y: air ? FLOOR - rnd(140, 180) : FLOOR, air };
  }
  function updateDuel(dt) {
    const ev = REST.ev, sh = ev.sh, p = P();
    if (sh.to) for (let i = 0; i < sh.p.length; i++) sh.p[i] += (sh.to[i] - sh.p[i]) * Math.min(1, dt * 18);
    sh.flash = Math.max(0, sh.flash - dt * 5);
    ev.t += dt;
    if (ev.state === 'wait') {
      sh.face = G.sign(p.x - sh.x) || -1;
      if (Math.random() < dt * 3) F.spawn({ x: sh.x + rnd(-20, 20), y: FLOOR - rnd(0, 50), vx: rnd(-10, 10), vy: -rnd(20, 50), life: rnd(0.6, 1.1), size: rnd(4, 8), color: '20,17,32', wob: 30, rot: rnd(0, 6) });
      return;
    }
    if (ev.state !== 'fight') {
      // the end: a bow (won) or the blades put away (lost), then it is gone
      if (sh.y < FLOOR) { sh.vy += 2400 * dt; sh.y = Math.min(FLOOR, sh.y + sh.vy * dt); }
      if (ev.t > 0.9) sh.vis = Math.max(0, sh.vis - dt / 0.4);
      return;
    }
    if (ev.step === 'out') {
      sh.vis = Math.max(0, sh.vis - dt / 0.16);
      if (sh.vis > 0) return;
      if (ev.dashes >= SH_DASHES) { duelOver(false); return; }
      const s = shadeSpot();
      sh.x = s.x; sh.y = s.y; sh.vy = 0; sh.tilt = 0; sh.face = G.sign(p.x - sh.x) || 1;
      sh.p = G.veilShade.pose(s.air ? 'air' : 'crouch'); setPose(sh, s.air ? 'air' : 'crouch');
      ev.step = 'in'; ev.t = 0; ev.locked = false;
      F.dust(sh.x, sh.y - 30, 6, { speed: [20, 120], size: [8, 16], life: [0.3, 0.7], up: 40, a: 0.45, color: '20,17,32', jitter: 12 });
    } else if (ev.step === 'in') {
      sh.vis = Math.min(1, ev.t / SH_IN);
      if (ev.t >= SH_IN) { ev.step = 'prep'; ev.t = 0; G.audio.play('duelprep'); }
    } else if (ev.step === 'prep') {
      if (!ev.locked) sh.face = G.sign(p.x - sh.x) || sh.face;
      if (!ev.locked && ev.t >= SH_PREP - SH_LOCK) {
        ev.locked = true; ev.tx = p.x; ev.ty = Math.min(FLOOR, p.y);
        F.glint(sh.x + sh.face * 18, sh.y - 40, 20, '236,233,244', 0.18);
      }
      if (ev.t >= SH_PREP) {
        ev.step = 'go'; ev.t = 0; ev.dashes++;
        const dx = ev.tx - sh.x, dy = ev.ty - sh.y;
        sh.face = G.sign(dx) || sh.face;
        sh.tilt = Math.atan2(dy, Math.abs(dx) || 1) * 0.8;
        setPose(sh, 'dash'); sh.p = sh.to.slice();
        G.audio.play('dueldash');
      }
    } else if (ev.step === 'go') {
      const dx = ev.tx - sh.x, dy = ev.ty - sh.y, d = Math.hypot(dx, dy), stepD = SH_SPEED * dt;
      const k = d <= stepD ? 1 : stepD / d;
      sh.x += dx * k; sh.y += dy * k;
      if (Math.random() < 0.9) F.spawn({ x: sh.x + rnd(-6, 6), y: sh.y - 40 + rnd(-14, 14), vx: -dx / (d || 1) * 60, vy: -dy / (d || 1) * 60, life: 0.25, size: rnd(5, 9), color: '20,17,32', wob: 10 });
      // its blade on the hero ends the duel; a dash through it is a dodge
      if (Math.abs(sh.x - p.x) < 26 && sh.y - 76 < p.y && sh.y > p.y - 76 && p.iframes <= 0) {
        const dir = G.sign(p.x - sh.x) || sh.face;
        p.vx = dir * 320; p.vy = -260; p.onGround = false; p.plat = null;
        F.shake(6); F.flash('170,160,210', 0.12, 0.25);
        F.burst(p.x, p.y - 30, { n: 10, color: EV_COL.duel, speed: [80, 300], life: [0.2, 0.5], size: [2, 3.5], kind: 'spark' });
        duelOver(false); return;
      }
      if (k >= 1) { ev.step = 'rest'; ev.t = 0; sh.tilt = 0; setPose(sh, 'skid'); F.dust(sh.x, sh.y, 4, { speed: [30, 120], size: [5, 9], up: 30 }); }
    } else if (ev.step === 'rest') {
      if (sh.y < FLOOR) { sh.vy += 2400 * dt; sh.y = Math.min(FLOOR, sh.y + sh.vy * dt); }
      if (ev.t >= SH_REST) { ev.step = 'out'; ev.t = 0; setPose(sh, 'idle'); }
    }
  }
  function updateEvent(dt) {
    const ev = REST.ev;
    if (!ev) return;
    if (ev.kind === 'duel') updateDuel(dt);
    if (ev.kind === 'fortune') for (const c of ev.cards) if (c.flip !== 0 && c.flip < 1) c.flip = Math.min(1, c.flip + dt / 0.35);
    if (ev.kind === 'smith') {
      // the smith's hammer comes down every so often, whether or not anyone is watching
      ev.beat += dt;
      if (ev.beat >= 1.5) {
        ev.beat = 0;
        if (seen(EVENT_X, 100)) G.audio.play('anvil', { k: 0.35 });
        F.burst(EVENT_X - 4, FLOOR - 62, { n: 7, color: '255,186,92', speed: [80, 300], angle: -Math.PI / 2, spread: 1.5, life: [0.15, 0.4], kind: 'spark', size: [1.2, 2.2], grav: 900 });
      }
    }
    if (ev.kind === 'champion' && !ev.done && Math.random() < dt * 9) F.spawn({ x: EVENT_X + rnd(-8, 8), y: FLOOR - rnd(20, 190), vx: rnd(-40, -5), vy: -rnd(5, 30), life: rnd(1, 2), size: rnd(1.2, 2.4), color: '255,226,186', grav: -8 });
    if (ev.kind === 'pledge' && !ev.done && Math.random() < dt * 10) F.spawn({ kind: 'spark', x: EVENT_X + rnd(-12, 12), y: FLOOR - 120 + rnd(-10, 10), vx: rnd(-20, 20), vy: -rnd(60, 160), life: rnd(0.2, 0.5), size: rnd(1.2, 2.2), color: BLOOD, len: 0.05 });
  }

  // -- drawing them
  function drawEvent(ctx, t) {
    const ev = REST.ev;
    if (!ev || !seen(EVENT_X, 500)) return;
    if (MEET[ev.kind]) { drawMeet(ctx, t, ev); return; }
    const { poly, glow, pool, block, diamond, STONE, STONE2, DARK, RIM } = paint, x = EVENT_X;
    if (ev.kind === 'fortune') {
      const c = EV_COL.fortune;
      glow(ctx, c, x, FLOOR - 110, 190, 0.16 + 0.03 * Math.sin(t * 2));
      // the teller: hooded, seated behind a cloth-covered table, a lantern hung beside
      poly(ctx, [x - 34, FLOOR - 50, x - 30, FLOOR - 150, x - 16, FLOOR - 178, x, FLOOR - 186, x + 16, FLOOR - 178, x + 30, FLOOR - 150, x + 34, FLOOR - 50], '#2a2048', G.rgba(c, 0.25));
      ctx.fillStyle = DARK; ctx.beginPath(); ctx.ellipse(x, FLOOR - 162, 10, 12, 0, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      for (const e of [-1, 1]) { ctx.fillStyle = G.rgba(c, 0.6 + 0.3 * Math.sin(t * 1.3 + e)); ctx.fillRect(x + e * 4 - 1.5, FLOOR - 165, 3, 2); }
      ctx.globalCompositeOperation = 'source-over';
      const lx = x + 96, ly = FLOOR - 150 + Math.sin(t * 1.4) * 2;
      ctx.strokeStyle = G.rgba(RIM, 0.3); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 96, FLOOR - 200); ctx.lineTo(lx, ly - 10); ctx.stroke();
      poly(ctx, [x + 96, FLOOR - 200, x + 96, FLOOR, x + 100, FLOOR, x + 100, FLOOR - 200], STONE);
      glow(ctx, '255,214,160', lx, ly, 60, 0.3 + 0.05 * Math.sin(t * 9));
      poly(ctx, [lx - 7, ly - 10, lx + 7, ly - 10, lx + 5, ly + 8, lx - 5, ly + 8], '#2a2048');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,214,160,0.8)'; ctx.fillRect(lx - 2.5, ly - 6, 5, 10); ctx.globalCompositeOperation = 'source-over';
      // the table and its cloth
      poly(ctx, [x - 128, FLOOR - 52, x + 128, FLOOR - 52, x + 116, FLOOR, x - 116, FLOOR], '#1d1436');
      poly(ctx, [x - 128, FLOOR - 52, x + 128, FLOOR - 52, x + 122, FLOOR - 30, x + 70, FLOOR - 24, x, FLOOR - 32, x - 70, FLOOR - 24, x - 122, FLOOR - 30], '#2c1d4c');
      ctx.fillStyle = G.rgba(c, 0.35); ctx.fillRect(x - 128, FLOOR - 53, 256, 2);
      // the three cards, standing on the cloth
      for (const k of ev.cards) {
        const cx = x + (k.i - 1) * CARD_GAP, picked = ev.pick === k.i, on = REST.near && REST.near.id === 'card' && REST.near.i === k.i && !ev.done;
        const f = Math.max(0, k.flip), face = f >= 0.5, wk = Math.abs(Math.cos(f * Math.PI)), lift = (picked ? 14 * Math.min(1, f * 2) : 0) + (on ? 6 : 0) + Math.sin(t * 1.6 + k.i * 2) * 1.5;
        const cy = FLOOR - 82 - lift, hw = 17 * Math.max(0.06, wk), hh = 25;
        const col = !face ? c : k.what === 'curse' ? BLOOD : k.what === 'shards' ? paint.GOLD : G.hero().col;
        if (on || (face && picked)) glow(ctx, col, cx, cy, 60, on ? 0.3 : 0.4);
        poly(ctx, [cx - hw, cy - hh, cx + hw, cy - hh, cx + hw, cy + hh, cx - hw, cy + hh], face ? (k.what === 'curse' ? '#16040c' : '#191230') : '#231a40');
        ctx.strokeStyle = G.rgba(col, face && !picked ? 0.45 : 0.85); ctx.lineWidth = 1.5; ctx.strokeRect(cx - hw + 2, cy - hh + 2, hw * 2 - 4, hh * 2 - 4);
        if (wk < 0.15) continue;
        ctx.globalCompositeOperation = 'lighter';
        const a = face && !picked ? 0.5 : 0.95;
        if (!face) { diamond(ctx, cx, cy, 5 * wk, 9, G.rgba(c, 0.8)); ctx.fillStyle = G.rgba(c, 0.5); ctx.fillRect(cx - 1 * wk, cy - 18, 2 * wk, 4); ctx.fillRect(cx - 1 * wk, cy + 14, 2 * wk, 4); }
        else if (k.what === 'boon') { diamond(ctx, cx, cy, 7 * wk, 13, G.rgba(col, a)); diamond(ctx, cx, cy, 3 * wk, 7, 'rgba(255,255,255,' + a + ')'); }
        else if (k.what === 'shards') { for (const [ox, oy] of [[-5, 4], [5, 4], [0, -6]]) diamond(ctx, cx + ox * wk, cy + oy, 3.5 * wk, 6, G.rgba(col, a)); }
        else {
          ctx.globalCompositeOperation = 'source-over';
          diamond(ctx, cx, cy, 7 * wk, 13, G.rgba(BLOOD, a)); diamond(ctx, cx, cy, 3 * wk, 7, 'rgba(10,0,6,' + a + ')');
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      pool(ctx, c, x, 150, 0.2);
    } else if (ev.kind === 'smith') {
      const c = EV_COL.smith, k = ev.beat / 1.5, up = k < 0.75 ? Math.min(1, k / 0.6) : 1 - (k - 0.75) / 0.25; // the hammer: raised slowly, brought down fast
      // the forge: a low stone box with coals in its mouth
      glow(ctx, c, x + 82, FLOOR - 40, 150, 0.32 + 0.05 * Math.sin(t * 7));
      poly(ctx, [x + 46, FLOOR, x + 50, FLOOR - 70, x + 118, FLOOR - 70, x + 122, FLOOR], STONE);
      poly(ctx, [x + 66, FLOOR - 16, x + 66, FLOOR - 46, x + 102, FLOOR - 46, x + 102, FLOOR - 16], '#2a0e06');
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) { ctx.fillStyle = G.rgba(c, 0.5 + 0.3 * Math.sin(t * 5 + i * 1.7)); ctx.fillRect(x + 70 + i * 6, FLOOR - 24 - (i % 2) * 4, 5, 4); }
      ctx.globalCompositeOperation = 'source-over';
      // the anvil
      poly(ctx, [x - 30, FLOOR - 50, x + 26, FLOOR - 50, x + 36, FLOOR - 58, x + 22, FLOOR - 64, x - 34, FLOOR - 64, x - 46, FLOOR - 58], '#2b2440');
      poly(ctx, [x - 14, FLOOR - 50, x + 10, FLOOR - 50, x + 16, FLOOR, x - 20, FLOOR], '#1f1a33');
      ctx.fillStyle = G.rgba(RIM, 0.45); ctx.fillRect(x - 34, FLOOR - 64, 56, 2);
      // a glowing blank on it, cooling between blows
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = G.rgba(c, 0.5 + 0.4 * (1 - k)); ctx.fillRect(x - 16, FLOOR - 68, 22, 4); ctx.globalCompositeOperation = 'source-over';
      // the smith: broad and hooded, one arm raising the hammer
      const sx = x - 62, sy = FLOOR;
      poly(ctx, [sx - 26, sy, sx - 30, sy - 70, sx - 22, sy - 112, sx - 6, sy - 132, sx + 12, sy - 128, sx + 24, sy - 104, sx + 26, sy - 70, sx + 22, sy], '#17122c');
      ctx.fillStyle = DARK; ctx.beginPath(); ctx.ellipse(sx + 6, sy - 116, 8, 10, 0, 0, TAU); ctx.fill();
      const sh = [sx + 18, sy - 100], ang = -0.4 - 1.6 * up, hx = sh[0] + Math.cos(ang) * 40, hy = sh[1] + Math.sin(ang) * 40;
      ctx.strokeStyle = '#17122c'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sh[0], sh[1]); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(ang) * 16, hy + Math.sin(ang) * 16); ctx.stroke(); ctx.lineCap = 'butt';
      const hd = [hx + Math.cos(ang) * 18, hy + Math.sin(ang) * 18];
      ctx.save(); ctx.translate(hd[0], hd[1]); ctx.rotate(ang + Math.PI / 2); ctx.fillStyle = '#3c3658'; ctx.fillRect(-9, -5, 18, 10); ctx.restore();
      pool(ctx, c, x + 20, 140, 0.24);
    } else if (ev.kind === 'pledge') {
      const c = ev.done ? paint.GOLD : BLOOD, cy = FLOOR - 120 + Math.sin(t * 1.5) * 3;
      if (!ev.done) {
        const g = ctx.createRadialGradient(x, cy, 10, x, cy, 180);
        g.addColorStop(0, 'rgba(6,0,4,0.5)'); g.addColorStop(1, 'rgba(6,0,4,0)');
        ctx.fillStyle = g; ctx.fillRect(x - 180, cy - 180, 360, 360);
      }
      glow(ctx, c, x, cy, ev.done ? 90 : 140, ev.done ? 0.12 : 0.24 + 0.06 * Math.sin(t * 5));
      // the altar: a black block with horns of stone at its corners
      poly(ctx, [x - 50, FLOOR, x - 46, FLOOR - 74, x + 46, FLOOR - 74, x + 50, FLOOR], STONE);
      poly(ctx, [x - 52, FLOOR - 74, x - 60, FLOOR - 112, x - 40, FLOOR - 80], STONE2);
      poly(ctx, [x + 52, FLOOR - 74, x + 60, FLOOR - 112, x + 40, FLOOR - 80], STONE2);
      ctx.fillStyle = G.rgba(c, 0.4); ctx.fillRect(x - 46, FLOOR - 75, 92, 2);
      // its face: an eye cut in the stone, open until the pledge is made
      const open = ev.done ? 0.05 : 1 - Math.max(0, Math.sin(t * 0.9)) ** 8;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = G.rgba(c, 0.85); ctx.beginPath(); ctx.ellipse(x, FLOOR - 40, 16, 4 * open + 0.6, 0, 0, TAU); ctx.fill();
      // over it, the omen's flame (black at the heart), or once pledged a small gold ember
      if (!ev.done) {
        ctx.globalCompositeOperation = 'source-over';
        for (const [s, col] of [[1, G.rgba(BLOOD, 0.75)], [0.55, 'rgba(10,0,6,0.95)']]) {
          ctx.fillStyle = col; ctx.beginPath();
          ctx.moveTo(x - 14 * s, cy + 16 * s);
          ctx.quadraticCurveTo(x - 16 * s, cy - 6 * s, x + Math.sin(t * 7) * 4 * s, cy - 34 * s);
          ctx.quadraticCurveTo(x + 16 * s, cy - 6 * s, x + 14 * s, cy + 16 * s);
          ctx.closePath(); ctx.fill();
        }
      } else diamond(ctx, x, cy, 4, 7, G.rgba(c, 0.7));
      ctx.globalCompositeOperation = 'source-over';
      pool(ctx, c, x, 110, ev.done ? 0.1 : 0.3);
    } else if (ev.kind === 'champion') {
      // a rock standing in the road, split by a crack of dawn light; inside it, a man sitting, waiting
      const top = FLOOR - 236, open = ev.done ? 0 : 1, flick = 0.85 + 0.15 * Math.sin(t * 2.3);
      if (open) {
        glow(ctx, '255,214,160', x, FLOOR - 110, 260, 0.2 * flick);
        ctx.globalCompositeOperation = 'source-over';
        const g = ctx.createLinearGradient(x, 0, x - 260, 0);
        g.addColorStop(0, 'rgba(255,214,160,0.22)'); g.addColorStop(1, 'rgba(255,214,160,0)');
        poly(ctx, [x - 14, FLOOR, x - 260, FLOOR + 22, x - 260, FLOOR + 2, x - 14, FLOOR - 2], null, false); ctx.fillStyle = g; ctx.fill();
      }
      poly(ctx, [x - 112, FLOOR + 2, x - 104, FLOOR - 120, x - 76, FLOOR - 196, x - 30, top, x + 10, top - 14, x + 58, FLOOR - 206, x + 96, FLOOR - 140, x + 116, FLOOR + 2], STONE);
      poly(ctx, [x - 112, FLOOR + 2, x - 104, FLOOR - 120, x - 76, FLOOR - 196, x - 50, FLOOR - 160, x - 70, FLOOR + 2], STONE2);
      // the crack: a tall sliver of the dawn on the other side
      const cw = 30 * open + 3;
      ctx.save();
      ctx.beginPath(); ctx.moveTo(x - cw * 0.4, FLOOR); ctx.lineTo(x - cw * 0.7, FLOOR - 120); ctx.lineTo(x - cw * 0.2, top + 26); ctx.lineTo(x + cw * 0.5, FLOOR - 140); ctx.lineTo(x + cw * 0.6, FLOOR); ctx.closePath();
      const sky = ctx.createLinearGradient(0, top, 0, FLOOR);
      sky.addColorStop(0, open ? '#2c2c42' : '#08060c'); sky.addColorStop(0.7, open ? '#c9a07c' : '#0a080e'); sky.addColorStop(1, open ? '#f2d2a6' : '#0c0a10');
      ctx.fillStyle = sky; ctx.fill();
      ctx.clip();
      if (open && G.champ) G.champ.drawSeated(ctx, x + 4, FLOOR, -1, 0.95);
      ctx.restore();
      if (open) glow(ctx, '255,236,200', x, FLOOR - 120, 70, 0.35 * flick);
      ctx.globalCompositeOperation = 'source-over';
    } else if (ev.kind === 'duel') {
      const sh = ev.sh;
      if (ev.state === 'wait') {
        // where it waits: a ring of blades driven into the road
        for (let i = 0; i < 5; i++) {
          const bx = sh.x + (i - 2) * 26, lean = (i - 2) * 0.12;
          ctx.strokeStyle = '#2b2440'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(bx, FLOOR); ctx.lineTo(bx + Math.sin(lean) * 34, FLOOR - 34); ctx.stroke();
          ctx.strokeStyle = G.rgba(EV_COL.duel, 0.35); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx + 1, FLOOR - 4); ctx.lineTo(bx + 1 + Math.sin(lean) * 30, FLOOR - 32); ctx.stroke();
        }
      }
    }
  }
  // the shade itself, over the portals and the rest of the road (REST.draw)
  function drawShade(ctx) {
    const ev = REST.ev;
    if (!ev || ev.kind !== 'duel') return;
    const { glow, diamond, RIM } = paint, sh = ev.sh;
    {
      if (sh.vis > 0 && seen(sh.x, 200)) {
        if (ev.state === 'fight' && ev.step === 'prep') {
          // set to dash: a pale light gathers on it
          const k = Math.min(1, ev.t / SH_PREP);
          glow(ctx, EV_COL.duel, sh.x, sh.y - 40, 60 + 20 * k, 0.12 + 0.12 * k);
        }
        G.veilShade.draw(ctx, sh, sh.vis * (ev.state === 'wait' ? 0.8 : 0.9));
        if (sh.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(F.glow(EV_COL.duel), sh.x - 40, sh.y - 80, 80, 80); ctx.globalCompositeOperation = 'source-over'; }
        // the strikes landed so far, as marks over it
        if (ev.state === 'fight' && ev.hits) {
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < SH_WIN; i++) diamond(ctx, sh.x + (i - 1) * 12, sh.y - 98, 3, 5, G.rgba(i < ev.hits ? paint.GOLD : RIM, (i < ev.hits ? 0.95 : 0.25) * sh.vis));
          ctx.globalCompositeOperation = 'source-over';
        }
      }
    }
  }

  // where holding R takes the hero: just short of the fork while it is under mist, else of the first portal
  const SKIP_HOLD = 0.5;
  function skipTo() {
    if (!offerTaken() || G.relics.pending()) return null;
    const ps = portals(), x = fogged() ? FORK_X - WAY_GAP - 120 : ps.length ? ps[0].x - 120 : null;
    return x != null && P().x < x - 240 ? x : null;
  }
  // ------------------------------------------------------------------ update
  REST.update = function (dt) {
    const p = P(), I = G.input;
    REST.t += dt;
    if (REST.msgT > 0) REST.msgT -= dt;
    G.finals.update(dt, REST); // (v3.3d: what the road lets on)
    // (v3.2a) the mist stops the hero until a way is taken, then thins away; a meeting used is not met again
    G.bounds.r = fogged() ? FOG_X - 40 : firstRoad() ? FORK_X + 260 : WALL_R; // (the first road ends just past its portal)
    if (!fogged() && REST.fogK > 0) REST.fogK = Math.max(0, REST.fogK - dt / 1.5);
    if (R().fork && REST.ev && REST.ev.done) R().fork.spent = true;
    if (R().fork && R().fork.kinds.length) for (let i = 0; i < 2; i++) {
      const fk = R().fork, live = fk.pick < 0 || fk.pick === i;
      if (live && Math.random() < dt * 5) F.spawn({ x: FORK_X + (i ? WAY_GAP : -WAY_GAP) + rnd(-30, 30), y: FLOOR - rnd(60, 180), vx: rnd(-8, 20), vy: -rnd(14, 40), life: rnd(0.8, 1.6), size: rnd(1.2, 2.4), color: WAY_COL[fk.kinds[i]], wob: 30 });
    }
    // (v3.2q) the first time a portal with an aspect is stood at, a line says what an aspect is (asked: "add new
    // explanation about aspects"). Once ever.
    if (REST.near && REST.near.id === 'portal' && !G.settings.aspectSeen && aspectDef(REST.near.boss) && portalState(REST.near.boss) !== 'corrupt') {
      G.settings.aspectSeen = true; G.saveSettings();
      say(G.T('An aspect: another colour, and some different moves')); REST.msgT = 5;
    }
    // (v3.2f) hold R once the offering is taken: on to the fork, or to the portals (asked: "sure hold to skip")
    const st = skipTo();
    if (st != null && I.down.retry && G.playerControl() && !G.ui.current) {
      REST.skipT = (REST.skipT || 0) + dt;
      if (REST.skipT >= SKIP_HOLD) { REST.skipT = 0; p.x = st; p.vx = 0; p.facing = 1; G.cam.x = REST.camTarget(); G.ui.fade(); G.audio.play('whoosh'); }
    } else REST.skipT = 0;
    let best = null, bd = 1e9;
    for (const s of places()) {
      const d = Math.abs(p.x - s.x);
      if (d < s.reach && d < bd && p.y > FLOOR - 150) { best = s; bd = d; }
    }
    REST.near = best;
    updateTurn(dt);
    updateGrow(dt);
    updateEvent(dt);
    if (best && G.playerControl() && !p.ulting && (I.pressed.heal || I.pressed.confirm)) use(best);
    else if (best && best.id === 'boon' && G.up('banish') > 0 && G.playerControl() && !p.ulting && I.pressed.taunt) { I.pressed.taunt = false; banish(best); } // (not a flourish: player.js reads it after)
    showCard(best && !G.ui.current && ((best.id === 'boon' && !(turning(best.i) && REST.turn.t < TURN_SNAP)) || (best.id === 'fire' && G.relics.held().length)) ? best : null);
    updateAwake(dt);

    if (Math.random() < dt * 16) F.spawn({ x: FIRE_X + rnd(-10, 10), y: FLOOR - 22, vx: rnd(-16, 16), vy: -rnd(50, 150), life: rnd(0.5, 1.2), size: rnd(1.4, 2.8), color: '255,170,90', wob: 70, rot: rnd(0, 6) });
    // open portals drink light in; corrupted ones bleed black and red
    for (const s of portals()) {
      const st = portalState(s.boss), cy = FLOOR - 140;
      if (st === 'open' && offerTaken() && Math.random() < dt * 5) {
        const a = rnd(0, TAU), r = rnd(60, 120);
        F.spawn({ x: s.x + Math.cos(a) * r, y: cy + Math.sin(a) * r, vx: -Math.cos(a) * r * 1.6, vy: -Math.sin(a) * r * 1.6, life: 0.6, size: rnd(1.4, 2.6), color: portalCol(s.boss) });
      } else if (st === 'corrupt' && grown(s.boss) >= 1) {
        if (Math.random() < dt * 14) F.spawn({ x: s.x + rnd(-44, 44), y: cy + rnd(-90, 90), vx: rnd(-10, 10), vy: -rnd(30, 80), life: rnd(0.7, 1.4), size: rnd(4, 8), color: '16,3,10', wob: 40, rot: rnd(0, 6) });
        if (Math.random() < dt * 5) F.spawn({ kind: 'spark', x: s.x + rnd(-40, 40), y: cy + rnd(-80, 80), vx: rnd(-120, 120), vy: rnd(-120, 60), life: rnd(0.12, 0.3), size: rnd(1.2, 2.2), color: BLOOD, len: 0.06 });
      }
    }
    for (const f of REST.flies) {
      f.x += (Math.sin(REST.t * f.s + f.ph) * 16 + f.dx) * dt; f.y += Math.cos(REST.t * f.s * 1.3 + f.ph) * 9 * dt;
      if (f.x < WALL_L) f.dx = Math.abs(f.dx); if (f.x > WALL_R) f.dx = -Math.abs(f.dx);
    }
    const px = p.y > FLOOR - 6 ? p.x : -9999;
    for (const b of REST.blades) {
      const dd = b.x - px;
      if (Math.abs(dd) > 400) { b.b *= 0.9; continue; }
      const push = Math.abs(dd) < 32 ? G.sign(dd || 1) * (1 - Math.abs(dd) / 32) * 9 : 0;
      b.v += ((push - b.b) * 160 - b.v * 9) * dt; b.b += b.v * dt;
    }
  };

  // The offering you stand at, as a card at the top of the view: its pairs are underlined there, with
  // a tooltip (see ui.js), which canvas text could not do.
  let cardFor = null;
  function showCard(s) {
    const el = document.getElementById('restCard');
    if (!el) return;
    const key = !s ? null : s.id === 'fire' ? 'fire:' + G.run.awake + ':' + G.relics.pending() : s.i + ':' + G.run.offer[s.i].id + ':' + REST.taken + ':' + REST.taken2 + ':' + REST.extra + ':' + G.run.banishes;
    if (key === cardFor) return;
    cardFor = key;
    if (!s) { el.classList.remove('show'); return; }
    if (s.id === 'fire') { relicCard(el); return; }
    const b = G.run.offer[s.i], own = b.relicReward ? 0 : G.boon(b.id), mine = mineI(s.i);
    el.className = 'item card focus show t-' + b.tag.toLowerCase();
    document.body.classList.toggle('pad', G.input.device === 'gamepad');
    el.querySelector('.ctag').textContent = b.relicReward ? G.T('A second relic') : b.duo ? G.ui.boonTag(b) : b.pair ? G.T('Pair · {0}', b.of.map((id) => G.boonDef(id).name).join(' + ')) : G.ui.boonTag(b);
    el.querySelector('.cname').textContent = b.name;
    el.querySelector('.cdesc').innerHTML = G.ui.esc(b.desc) + (own && !mine ? G.T(' You hold {0}.', own) : '') + (mine || b.relicReward ? '' : G.ui.deltaNote(b) + G.ui.pairNote(b) + G.ui.setNote(b))
      + (b.cursed ? '<span class="bane">' + G.ui.esc(b.bane) + '</span>' : '');
    const pad = G.input.device === 'gamepad', canBan = G.run.offerKind === 'boon' && G.run.banishes > 0;
    el.querySelector('.cuse').textContent = mine ? G.T('Yours for the run') : closed() ? G.T('You have taken one')
      : G.T('{0}  take it', pad ? 'LB' : G.input.label('heal')) + (canBan ? G.T('   ·   {0}  banish ({1} left)', pad ? 'Back' : G.input.label('taunt'), G.run.banishes) : '');
  }
  // the relic's card at the fire: what it does at each stage it has woken to, and the next one
  function relicCard(el) {
    const run = R(), ids = G.relics.held(), id = ids[0], s = run.awake || 0, due = G.relics.pending();
    el.className = 'item card focus show t-relic';
    el.querySelector('.ctag').textContent = G.T('Your relic') + (s ? ' · ' + G.relics.STAGES[s] : '') + (ids.length > 1 ? G.T(' · and {0} more', ids.length - 1) : '');
    el.querySelector('.cname').textContent = G.relicDef(id).name;
    el.querySelector('.cdesc').innerHTML = G.relics.html(id, { next: true });
    el.querySelector('.cuse').textContent = due ? G.T('{0}  awaken it: {1}', G.input.device === 'gamepad' ? 'LB' : G.input.label('heal'), G.relics.STAGES[G.relics.due()])
      : s >= 3 ? G.T('Ascendant') : G.T('It stirs again after trial {0}', G.roman(G.relics.AT[s]));
  }
  REST.leave = function () { cardFor = null; const el = document.getElementById('restCard'); if (el) el.classList.remove('show'); };

  // ------------------------------------------------------------------ drawing
  const seen = (x, m) => Math.abs(x - (G.cam.x + W / 2)) < W / 2 + (m || 300);

  REST.drawBack = function (ctx) {
    paint = paint || G.hub.paint;
    const t = REST.t, cam = G.cam.x, { poly } = paint;
    G.hub.drawSky(ctx, 3, t);
    // a road of beaten earth, darker with depth
    const x0 = cam - PAD - 20, x1 = cam + W + PAD + 20;
    const g = ctx.createLinearGradient(0, FLOOR, 0, G.H + PAD);
    g.addColorStop(0, '#4a3c52'); g.addColorStop(0.14, '#211a2c'); g.addColorStop(1, '#050309');
    ctx.fillStyle = g; ctx.fillRect(x0, FLOOR, x1 - x0, G.H + PAD - FLOOR);
    ctx.fillStyle = G.rgba(paint.RIM, 0.45); ctx.fillRect(x0, FLOOR, x1 - x0, 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let px = Math.floor(x0 / 70) * 70; px < x1; px += 70) { const o = (px * 37) % 23; ctx.moveTo(px + o, FLOOR + 8 + (o % 7)); ctx.lineTo(px + o + 26, FLOOR + 8 + (o % 7)); }
    ctx.stroke();
    // the road's two ends: rocks behind you, a cliff past the last portal
    if (seen(0, 400)) poly(ctx, [-300, FLOOR, -300, FLOOR - 460, 40, FLOOR - 420, 80, FLOOR - 330, 112, FLOOR - 120, 96, FLOOR], paint.STONE);
    if (seen(RW, 400)) poly(ctx, [RW - 90, FLOOR, RW - 104, FLOOR - 280, RW - 50, FLOOR - 410, RW + 300, FLOOR - 500, RW + 300, FLOOR], paint.STONE);
    drawArch(ctx, t);
    drawFire(ctx, t);
    drawMerchant(ctx, t);
    drawAltars(ctx, t);
    drawStone(ctx, t);
    drawFountain(ctx, t);
    G.finals.drawRoad(ctx, t);
    drawWays(ctx, t);
    drawEvent(ctx, t);
    drawPortals(ctx, t);
    drawSeventh(ctx, t);
    drawFog(ctx, t);
    G.finals.drawFigure(ctx, t);
  };

  // (v3.2a) a meeting's mark: on its waystone, and small on the map
  function emblem(ctx, kind, x, y, s, col, a) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = G.rgba(col, a); ctx.fillStyle = G.rgba(col, a); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (kind === 'fortune') { // a card, and the stone on its face
      ctx.rotate(-0.16); ctx.strokeRect(-12, -18, 24, 36);
      ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 0); ctx.lineTo(0, 9); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
    } else if (kind === 'smith') { // a hammer
      ctx.rotate(-0.6); ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(0, -8); ctx.stroke(); ctx.fillRect(-13, -18, 26, 11);
    } else if (kind === 'pledge') { // an open eye
      ctx.beginPath(); ctx.moveTo(-18, 0); ctx.quadraticCurveTo(0, -17, 18, 0); ctx.quadraticCurveTo(0, 17, -18, 0); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 0, 3, 8, 0, 0, TAU); ctx.fill();
    } else if (kind === 'duel') { // two blades crossed
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 13, 18); ctx.lineTo(-d * 13, -18); ctx.stroke(); ctx.beginPath(); ctx.moveTo(d * 13 - 6, 9); ctx.lineTo(d * 13 + 5, 15); ctx.stroke(); }
    } else if (kind === 'camp') { // a tent, and its fire
      ctx.beginPath(); ctx.moveTo(-18, 16); ctx.lineTo(0, -16); ctx.lineTo(18, 16); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(-7, 6, 0, -2); ctx.quadraticCurveTo(7, 6, 0, 16); ctx.fill();
    } else if (kind === 'cache') { // three motes
      for (const [ox, oy, r] of [[-9, 8, 6], [9, 8, 6], [0, -8, 7]]) { ctx.beginPath(); ctx.moveTo(ox, oy - r * 1.4); ctx.lineTo(ox + r, oy); ctx.lineTo(ox, oy + r * 1.4); ctx.lineTo(ox - r, oy); ctx.closePath(); ctx.fill(); }
    } else if (kind === 'blood') { // a drop on a thorn
      ctx.beginPath(); ctx.moveTo(0, -18); ctx.quadraticCurveTo(13, 2, 9, 9); ctx.arc(0, 9, 9, 0, Math.PI); ctx.quadraticCurveTo(-13, 2, 0, -18); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-18, 20); ctx.lineTo(18, 20); ctx.stroke();
    } else if (kind === 'spring') { // a four-pointed star over water
      ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(2, -6, 14, -4); ctx.quadraticCurveTo(2, -2, 0, 12); ctx.quadraticCurveTo(-2, -2, -14, -4); ctx.quadraticCurveTo(-2, -6, 0, -20); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-16, 18); ctx.quadraticCurveTo(-8, 13, 0, 18); ctx.quadraticCurveTo(8, 23, 16, 18); ctx.stroke();
    } else if (kind === 'wager') { // a pair of scales
      ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 18); ctx.moveTo(-8, 18); ctx.lineTo(8, 18); ctx.moveTo(-17, -12); ctx.lineTo(17, -8); ctx.stroke();
      ctx.beginPath(); ctx.arc(-17, -2, 7, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(17, 4, 7, 0, Math.PI); ctx.closePath(); ctx.fill();
    } else if (kind === 'corrupt') { // a slit eye, in an arch of thorns
      ctx.beginPath(); ctx.moveTo(-15, 20); ctx.quadraticCurveTo(-20, -16, 0, -20); ctx.quadraticCurveTo(20, -16, 15, 20); ctx.stroke();
      for (const d of [-1, 1]) for (const yy of [-8, 5]) { ctx.beginPath(); ctx.moveTo(d * 16, yy - 4); ctx.lineTo(d * 25, yy - 7); ctx.lineTo(d * 16, yy + 3); ctx.closePath(); ctx.fill(); }
      ctx.beginPath(); ctx.ellipse(0, 3, 4, 13, 0, 0, TAU); ctx.fill();
    } else { // the doorway: a rising sun
      ctx.beginPath(); ctx.arc(0, 8, 10, Math.PI, 0); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 5; i++) { const an = Math.PI + (i + 0.5) / 5 * Math.PI; ctx.beginPath(); ctx.moveTo(Math.cos(an) * 15, 8 + Math.sin(an) * 15); ctx.lineTo(Math.cos(an) * 22, 8 + Math.sin(an) * 22); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(-20, 10); ctx.lineTo(20, 10); ctx.stroke();
    }
    ctx.restore();
  }
  // (v3.2c) the five plain ways, as places on the road. Each dims once it is used.
  function drawMeet(ctx, t, ev) {
    const { poly, glow, pool, block, flame, diamond, STONE, STONE2, DARK, RIM } = paint, x = EVENT_X, c = WAY_COL[ev.kind], on = ev.done ? 0.25 : 1;
    if (ev.kind === 'camp') {
      // a lean-to of hide over a bedroll, a small fire before it, a pot hung over the flames
      glow(ctx, c, x + 40, FLOOR - 40, 210, (0.34 + 0.05 * Math.sin(t * 10)) * on);
      poly(ctx, [x - 150, FLOOR, x - 60, FLOOR - 128, x - 52, FLOOR - 128, x + 4, FLOOR], '#231a36');
      poly(ctx, [x - 150, FLOOR, x - 60, FLOOR - 128, x - 78, FLOOR], '#17112a');
      ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 56, FLOOR - 140); ctx.lineTo(x - 56, FLOOR); ctx.stroke();
      poly(ctx, [x - 120, FLOOR, x - 116, FLOOR - 12, x - 40, FLOOR - 12, x - 34, FLOOR], '#3a2c50');
      for (const s of [-1, 1]) { ctx.strokeStyle = '#2b2440'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 40 + s * 34, FLOOR); ctx.lineTo(x + 40, FLOOR - 76); ctx.stroke(); }
      ctx.strokeStyle = G.rgba(RIM, 0.4); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 40, FLOOR - 76); ctx.lineTo(x + 40, FLOOR - 48); ctx.stroke();
      poly(ctx, [x + 29, FLOOR - 48, x + 51, FLOOR - 48, x + 47, FLOOR - 32, x + 33, FLOOR - 32], '#1b1530');
      for (let i = 0; i < 4; i++) { ctx.fillStyle = '#2a1c14'; ctx.fillRect(x + 22 + i * 10, FLOOR - 7 - (i % 2) * 3, 12, 6); }
      if (!ev.done) flame(ctx, x + 40, FLOOR - 4, 30, 44, c, t, 7); else { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { ctx.fillStyle = G.rgba(c, 0.4 + 0.2 * Math.sin(t * 3 + i)); ctx.fillRect(x + 28 + i * 7, FLOOR - 8, 4, 3); } ctx.globalCompositeOperation = 'source-over'; }
      pool(ctx, c, x + 40, 150, 0.4 * on);
    } else if (ev.kind === 'cache') {
      // a cairn of flat stones, split, with motes held in it
      glow(ctx, c, x, FLOOR - 70, 170, (0.3 + 0.06 * Math.sin(t * 3)) * on);
      for (let i = 0; i < 5; i++) { const w = 120 - i * 20, y0 = i * 22; block(ctx, x + (i % 2 ? 5 : -4), w, 22, y0, i % 2 ? STONE : STONE2); }
      poly(ctx, [x - 16, FLOOR - 22, x - 10, FLOOR - 96, x + 12, FLOOR - 96, x + 18, FLOOR - 22], '#06040e', false);
      if (!ev.done) {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 6; i++) { const a = t * 1.6 + i * 1.05, r = 9 + (i % 3) * 5; diamond(ctx, x + Math.cos(a) * r, FLOOR - 60 + Math.sin(a * 1.3) * 26, 3, 5, G.rgba(i % 2 ? c : '236,250,255', 0.9)); }
        ctx.globalCompositeOperation = 'source-over';
      }
      pool(ctx, c, x, 110, 0.34 * on);
    } else if (ev.kind === 'blood') {
      // a low altar grown over with thorns, a bowl cut into its top
      const g = ctx.createRadialGradient(x, FLOOR - 80, 10, x, FLOOR - 80, 190);
      g.addColorStop(0, 'rgba(10,0,6,' + 0.5 * on + ')'); g.addColorStop(1, 'rgba(10,0,6,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 190, FLOOR - 270, 380, 380);
      glow(ctx, c, x, FLOOR - 84, 130, (0.26 + 0.07 * Math.sin(t * 4)) * on);
      block(ctx, x, 132, 12, 0, STONE2); block(ctx, x, 104, 54, 12, STONE);
      poly(ctx, [x - 30, FLOOR - 66, x - 22, FLOOR - 58, x + 22, FLOOR - 58, x + 30, FLOOR - 66], '#0a0208');
      ctx.strokeStyle = '#1a0d1c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(x + s * 70, FLOOR); ctx.bezierCurveTo(x + s * 96, FLOOR - 70, x + s * 30, FLOOR - 110, x + s * 58, FLOOR - 168); ctx.stroke();
        for (let i = 0; i < 5; i++) { const k = (i + 1) / 6, tx = x + s * (70 + Math.sin(k * 3.4) * 22 - k * 14), ty = FLOOR - k * 162; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + s * (i % 2 ? 14 : -12), ty - 8); ctx.stroke(); }
      }
      ctx.lineCap = 'butt';
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = G.rgba(c, 0.8 * on); ctx.beginPath(); ctx.ellipse(x, FLOOR - 64, 22, 4, 0, 0, TAU); ctx.fill();
      if (!ev.done) { const k = (t * 0.7) % 1; ctx.fillStyle = G.rgba(c, 1 - k); ctx.beginPath(); ctx.ellipse(x - 34, FLOOR - 56 + k * 44, 2, 4, 0, 0, TAU); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over';
      pool(ctx, c, x, 120, 0.3 * on);
    } else if (ev.kind === 'spring') {
      // a ring of stones round still water with the sky's stars in it, and a pale shaft standing over it
      glow(ctx, c, x, FLOOR - 90, 220, (0.22 + 0.05 * Math.sin(t * 2)) * on);
      if (!ev.done) {
        const g = ctx.createLinearGradient(0, FLOOR - 330, 0, FLOOR);
        g.addColorStop(0, 'rgba(255,240,170,0)'); g.addColorStop(1, 'rgba(255,240,170,0.34)');
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; poly(ctx, [x - 26, FLOOR - 330, x + 26, FLOOR - 330, x + 70, FLOOR - 8, x - 70, FLOOR - 8], null, false); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
      }
      for (let i = 0; i < 7; i++) { const bx = x - 96 + i * 32; block(ctx, bx, 26, 14 + (i * 7) % 9, 0, i % 2 ? STONE : STONE2); }
      ctx.fillStyle = '#0a0a22'; ctx.beginPath(); ctx.ellipse(x, FLOOR - 16, 84, 9, 0, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = G.rgba(c, 0.28 * on); ctx.beginPath(); ctx.ellipse(x, FLOOR - 16, 84, 9, 0, 0, TAU); ctx.fill();
      for (let i = 0; i < 7; i++) { const sx = x - 66 + ((i * 53) % 132), tw = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.9); diamond(ctx, sx, FLOOR - 16 + ((i * 5) % 7) - 3, 1.5 + tw, 2.5 + tw * 1.5, G.rgba('255,255,255', (0.4 + 0.5 * tw) * on)); }
      if (!ev.done) for (let i = 0; i < 5; i++) { const k = (t * 0.25 + i / 5) % 1; diamond(ctx, x - 40 + ((i * 37) % 80) + Math.sin(t + i) * 6, FLOOR - 20 - k * 250, 2.5, 5, G.rgba(c, 0.9 * (1 - k))); }
      ctx.globalCompositeOperation = 'source-over';
      pool(ctx, c, x, 150, 0.36 * on);
    } else if (ev.kind === 'wager') {
      // a standing stone with a great pair of scales hung from it; one pan sinks once the wager is made
      glow(ctx, c, x, FLOOR - 150, 170, (0.24 + 0.05 * Math.sin(t * 2.6)) * on + (ev.done ? 0.06 : 0));
      block(ctx, x, 96, 10, 0, STONE2);
      poly(ctx, [x - 16, FLOOR - 10, x - 12, FLOOR - 214, x, FLOOR - 232, x + 12, FLOOR - 214, x + 16, FLOOR - 10], STONE);
      const tip = ev.done ? 0.2 : Math.sin(t * 1.1) * 0.07, bx = Math.cos(tip) * 78, by = Math.sin(tip) * 78, py = FLOOR - 204;
      ctx.strokeStyle = G.rgba(c, 0.9); ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - bx, py - by); ctx.lineTo(x + bx, py + by); ctx.stroke();
      ctx.lineWidth = 1.2;
      for (const s of [-1, 1]) {
        const hx = x + s * bx, hy = py + s * by, pan = hy + 70;
        ctx.strokeStyle = G.rgba(c, 0.6); ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - 20, pan); ctx.moveTo(hx, hy); ctx.lineTo(hx + 20, pan); ctx.stroke();
        ctx.fillStyle = '#1b1530'; ctx.beginPath(); ctx.arc(hx, pan, 22, 0, Math.PI); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = G.rgba(c, 0.8); ctx.beginPath(); ctx.arc(hx, pan, 22, 0, Math.PI); ctx.closePath(); ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        if (s > 0) for (let i = 0; i < 3; i++) diamond(ctx, hx - 8 + i * 8, pan - 3 - (i % 2) * 4, 3, 5, G.rgba('160,226,255', 0.9));
        else if (ev.done) { ctx.fillStyle = G.rgba(c, 0.9); ctx.beginPath(); ctx.arc(hx, pan - 6, 5, 0, TAU); ctx.fill(); }
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.lineCap = 'butt';
      ctx.globalCompositeOperation = 'lighter'; diamond(ctx, x, py, 5, 8, G.rgba(c, 0.95)); ctx.globalCompositeOperation = 'source-over';
      pool(ctx, c, x, 120, 0.3 * on);
    }
  }

  // The fork: two tall waystones. Each has the mark of who waits down its way cut inside a ring of light, and
  // a lantern burning in that meeting's colour. The one taken stays lit; the other goes dark.
  // (v3.2b) Asked: "i think the ui/etc could look much better". They were two plain slabs with a small mark.
  // the mist round a corrupted one: it darkens what it covers, so it can't turn bright where it piles up.
  // front: the low part of it, over the stone's foot
  function wayMist(ctx, x, t, front) {
    ctx.save(); ctx.globalCompositeOperation = 'source-over';
    for (let j = 0; j < (front ? 5 : 8); j++) {
      const px = x + (front ? -100 + j * 50 : -126 + j * 36) + Math.sin(t * 0.5 + j * 1.8 + front * 2) * 16, py = FLOOR - (front ? 6 : 26 + (j % 3) * 44), r = front ? 54 : 88;
      const g = ctx.createRadialGradient(px, py, 0, px, py, r), col = j % 2 ? '58,6,22' : '18,3,10', a = (front ? 0.4 : 0.5) + 0.08 * Math.sin(t * 0.9 + j);
      g.addColorStop(0, G.rgba(col, a)); g.addColorStop(0.5, G.rgba(col, a * 0.5)); g.addColorStop(1, G.rgba(col, 0));
      ctx.fillStyle = g; ctx.fillRect(px - r, py - r, r * 2, r * 2);
    }
    ctx.restore();
  }
  function drawWays(ctx, t) {
    const f = R().fork;
    if (!f || !f.kinds.length || !seen(FORK_X, 400)) return;
    const { poly, glow, pool, block, flame, STONE, STONE2, RIM } = paint;
    for (let i = 0; i < 2; i++) {
      const x = FORK_X + (i ? WAY_GAP : -WAY_GAP), kind = f.kinds[i], c = WAY_COL[kind], open = f.pick < 0, mine = f.pick === i, live = open || mine;
      const on = REST.near && REST.near.id === 'way' && REST.near.i === i;
      const lit = open ? 0.62 + 0.14 * Math.sin(t * 2.4 + i * 2) + (on ? 0.3 : 0) : mine ? 0.6 : 0.06;
      const lean = i ? 5 : -5, cx = x + lean * 0.5, cy = FLOOR - 118;
      const bad = kind === 'corrupt'; // (v3.5f: its stone is black and split, in thorned roots, its lantern dead and a dark crimson mist round it)
      const ST = bad ? '#0d060b' : STONE, ST2 = bad ? '#070306' : STONE2;
      if (live && bad) wayMist(ctx, x, t, 0);
      if (live) glow(ctx, c, cx, cy, on ? 210 : 160, (0.2 * lit + (on ? 0.1 : 0)) * (bad ? 0.35 : 1));
      if (bad) drawRoots(ctx, x, t, WAY_ROOTS, live ? 0.5 : 0.12);
      // the stone, on two worn steps
      block(ctx, x, 104, 8, 0, STONE2); block(ctx, x, 84, 7, 8, STONE);
      poly(ctx, [x - 36, FLOOR - 15, x - 33 + lean, FLOOR - 182, x - 15 + lean, FLOOR - 222, x + 17 + lean, FLOOR - 215, x + 34 + lean, FLOOR - 176, x + 36, FLOOR - 15], ST);
      poly(ctx, [x - 36, FLOOR - 15, x - 33 + lean, FLOOR - 182, x - 15 + lean, FLOOR - 222, x - 9 + lean, FLOOR - 180, x - 17, FLOOR - 15], ST2);
      if (bad) {
        for (const [w, a] of [[4, 0.25], [1.4, 0.9]]) {
          ctx.strokeStyle = G.rgba(c, a * (live ? 0.75 + 0.25 * Math.sin(t * 5) : 0.25)); ctx.lineWidth = w;
          for (const l of [[-12, -221, -4, -196, -16, -180, -6, -156], [26, -178, 14, -164, 24, -150, 16, -140], [-30, -60, -14, -72, -8, -58, 8, -76, 14, -82], [-22, -18, -10, -36, 4, -30, 12, -48, 28, -44]]) { ctx.beginPath(); for (let j = 0; j < l.length; j += 2) ctx[j ? 'lineTo' : 'moveTo'](x + lean * 0.6 + l[j], FLOOR + l[j + 1]); ctx.stroke(); }
        }
      }
      ctx.fillStyle = G.rgba(RIM, 0.35); ctx.fillRect(x - 15 + lean, FLOOR - 222, 32, 2);
      // the mark, in its ring
      ctx.fillStyle = 'rgba(6,4,14,0.55)'; ctx.beginPath(); ctx.arc(cx, cy, 36, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      const la = Math.min(1, lit + 0.15);
      ctx.fillStyle = G.rgba(c, 0.1 * la); ctx.beginPath(); ctx.arc(cx, cy, 36, 0, TAU); ctx.fill();
      ctx.strokeStyle = G.rgba(c, 0.85 * la); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 36, 0, TAU); ctx.stroke();
      ctx.lineWidth = 1.5;
      for (let j = 0; j < 12; j++) {
        const an = j / 12 * TAU + (live ? t * 0.25 * (i ? -1 : 1) : 0);
        ctx.strokeStyle = G.rgba(c, (j % 3 ? 0.35 : 0.8) * la);
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * 41, cy + Math.sin(an) * 41); ctx.lineTo(cx + Math.cos(an) * (j % 3 ? 45 : 48), cy + Math.sin(an) * (j % 3 ? 45 : 48)); ctx.stroke();
      }
      emblem(ctx, kind, cx, cy, 1.3, c, la);
      // three small cuts under it, like a line of writing
      for (let j = -1; j <= 1; j++) { ctx.fillStyle = G.rgba(c, 0.4 * la); ctx.fillRect(cx - 4 + j * 14, FLOOR - 56, 8, 2); }
      ctx.globalCompositeOperation = 'source-over';
      // the lantern, on an iron arm reaching down the way
      const ax = x + 30 + lean, ay = FLOOR - 196, lx = x + 62, ly = FLOOR - 190;
      ctx.strokeStyle = '#17122c'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(lx - 6, ay - 26, lx, ly - 22); ctx.stroke();
      const sw = Math.sin(t * 1.3 + i * 2) * 2;
      ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(lx, ly - 22); ctx.lineTo(lx + sw, ly - 8); ctx.stroke(); ctx.lineCap = 'butt';
      poly(ctx, [lx + sw - 8, ly - 8, lx + sw + 8, ly - 8, lx + sw + 6, ly + 14, lx + sw - 6, ly + 14], 'rgba(10,8,22,0.9)', G.rgba(live ? c : RIM, live ? 0.7 : 0.3));
      if (live && bad) wayMist(ctx, x, t, 1);
      else if (live) { flame(ctx, lx + sw, ly + 12, 9, 15, c, t, 3 + i); glow(ctx, c, lx + sw, ly + 2, 70, 0.3 + 0.06 * Math.sin(t * 9 + i)); }
      // flat stones leading on from it, into the mist
      for (let j = 0; j < 5; j++) { ctx.fillStyle = G.rgba(live ? c : RIM, (live ? 0.34 : 0.1) * (1 - j * 0.17)); ctx.beginPath(); ctx.ellipse(x + 60 + j * 30, FLOOR + 7 + (i ? 8 : 0) + (j % 2) * 2, 10 - j, 2.6, 0, 0, TAU); ctx.fill(); }
      pool(ctx, c, x + 20, 120, open ? 0.3 : mine ? 0.24 : 0.04);
    }
  }
  // The mist over the road past the fork. It is pale and rolling, not a wall of dark, and two arches stand in
  // it that cannot be read yet: nothing beyond shows until a way is taken, and then it thins and blows off.
  function drawFog(ctx, t) {
    const k = REST.fogK || 0, cam = G.cam.x, x1 = cam + W + PAD + 20;
    if (k <= 0 || x1 < FOG_X - 260) return;
    const e = k * k * (3 - 2 * k), a0 = FOG_X - 110, drift = (1 - e) * 320, glow = paint.glow;
    const g = ctx.createLinearGradient(a0, 0, FOG_X + 150, 0);
    g.addColorStop(0, 'rgba(52,47,88,0)'); g.addColorStop(0.5, 'rgba(52,47,88,' + 0.8 * e + ')'); g.addColorStop(1, 'rgba(44,40,78,' + 0.985 * e + ')');
    ctx.fillStyle = g; ctx.fillRect(a0, -PAD, x1 - a0, G.H + PAD * 2);
    // what waits in it: two arches, unread
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let j = 0; j < 2; j++) {
      const x = FOG_X + 250 + j * 230 + drift * 0.3, hw = 52, top = FLOOR - 250;
      ctx.beginPath(); ctx.moveTo(x - hw - 20, FLOOR); ctx.lineTo(x - hw - 16, top + hw); ctx.arc(x, top + hw, hw + 16, Math.PI, 0); ctx.lineTo(x + hw + 20, FLOOR); ctx.closePath();
      ctx.fillStyle = 'rgba(22,18,44,' + 0.5 * e + ')'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - hw, FLOOR - 14); ctx.lineTo(x - hw, top + hw); ctx.arc(x, top + hw, hw, Math.PI, 0); ctx.lineTo(x + hw, FLOOR - 14); ctx.closePath();
      ctx.fillStyle = 'rgba(96,90,150,' + (0.2 + 0.05 * Math.sin(t * 1.4 + j * 2)) * e + ')'; ctx.fill();
      paint.text(ctx, '?', x, FLOOR - 140, 46, '226,222,255', (0.3 + 0.1 * Math.sin(t * 1.4 + j * 2)) * e, '300');
    }
    // the mist itself: three depths of slow cloud, and wisps along the ground reaching back to the fork
    for (let i = 0; i < 22; i++) {
      const layer = i % 3, sp = 0.16 + layer * 0.07;
      const px = FOG_X - 60 + ((i * 131) % 720) + Math.sin(t * sp + i * 1.7) * (26 + layer * 10) + drift * (0.6 + layer * 0.3);
      const py = FLOOR - 30 - ((i * 67) % 440) + Math.cos(t * sp * 0.8 + i) * 12;
      glow(ctx, layer === 2 ? '196,190,240' : '160,152,214', px, py, 120 + (i % 4) * 34, (0.05 + layer * 0.022) * e);
    }
    for (let i = 0; i < 9; i++) {
      const px = FOG_X - 250 + i * 70 + Math.sin(t * 0.3 + i * 2.1) * 30 + drift;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (0.05 + 0.03 * Math.sin(t * 0.5 + i)) * e * Math.min(1, (i + 1) / 4);
      ctx.drawImage(F.glow('176,170,226'), px - 150, FLOOR - 46, 300, 70);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }

  // (v3.2a) The map, at the top of the road: the six trials and Sol. (v3.2b: it was a thin strip of small
  // diamonds; now a panel of medallions with names.) A trial won is a medallion in its boss's colour with its
  // name; between two is the mark of the way taken; the road in hand shows its fork and, once a way is taken,
  // the two bosses it showed, named; everything after is a question mark.
  function drawMap(ctx, cam) {
    const run = R(), { diamond, text, glow } = paint, f = run.fork, t = REST.t;
    const order = run.beaten.filter((id) => !G.isFinal(id)), won = order.length, wayOf = run.ways || [];
    const n = G.TRIALS + 1, gap = 104, x0 = cam + W / 2 - gap * (n - 1) / 2, y = 128, PALE = '236,233,244', INK = 'rgba(10,8,22,0.94)';
    const nameOf = (id) => (G.bosses[id] ? G.bosses[id].short.toUpperCase() : '');
    paint.plate(ctx, { x0: x0 - 40, x1: x0 + gap * (n - 1) + 40, y0: y - 36, y1: y + 56 });
    const disc = (x, yy, r, col, a, w) => {
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, yy, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = G.rgba(col, a); ctx.lineWidth = w || 2; ctx.beginPath(); ctx.arc(x, yy, r, 0, TAU); ctx.stroke();
    };
    const curve = (xa, xb, up, col, a, w, dash) => {
      ctx.strokeStyle = G.rgba(col, a); ctx.lineWidth = w; ctx.setLineDash(dash ? [3, 5] : []);
      ctx.beginPath(); ctx.moveTo(xa + 15, y); ctx.quadraticCurveTo((xa + xb) / 2, y + up * 2, xb - 15, y); ctx.stroke(); ctx.setLineDash([]);
    };
    const mark = (kind, x, yy, r, a) => {
      disc(x, yy, r, WAY_COL[kind], 0.9 * a, 1.5);
      ctx.globalCompositeOperation = 'lighter'; emblem(ctx, kind, x, yy, r / 34, WAY_COL[kind], a); ctx.globalCompositeOperation = 'source-over';
    };
    ctx.lineCap = 'round';
    // the roads between
    for (let k = 0; k < n - 1; k++) {
      const xa = x0 + k * gap, xb = xa + gap, mid = (xa + xb) / 2;
      if (k + 1 < won) { // walked: the way that was taken
        curve(xa, xb, 0, PALE, 0.5, 2);
        if (wayOf[k + 1]) mark(wayOf[k + 1], mid, y, 10, 0.9);
      } else if (k + 1 === won && f) { // the road in hand: its fork
        for (let i = 0; i < 2; i++) {
          const up = i ? 17 : -17, mine = f.pick === i, open = f.pick < 0, c = WAY_COL[f.kinds[i]], pulse = 0.6 + 0.25 * Math.sin(t * 3 + i * 3);
          curve(xa, xb, up, mine || open ? c : PALE, mine ? 0.95 : open ? pulse : 0.14, mine ? 2.5 : 2, !mine && !open);
          if (mine || open) { if (mine) glow(ctx, c, mid, y + up, 26, 0.5); mark(f.kinds[i], mid, y + up, 12, mine ? 1 : 0.55 + 0.35 * pulse); }
        }
      } else if (k + 1 === won) curve(xa, xb, 0, paint.GOLD, 0.55 + 0.25 * Math.sin(t * 3), 2.5); // (the last road: straight there)
      else if (k === n - 2) curve(xa, xb, 0, PALE, 0.2, 1.5, true);
      else for (const up of [-12, 12]) curve(xa, xb, up, PALE, 0.16, 1.5, true); // (a fork not yet reached)
    }
    // the trials, and the last fight (v3.3d: not named until its portal is open)
    for (let k = 0; k < n; k++) {
      const x = x0 + k * gap, sol = k === n - 1, last = sol && (run.runWon() || run.solOpen()) ? run.final() : '';
      if (sol && last !== 'sol') {
        const lit = run.runWon() ? 1 : last ? 0.8 + 0.2 * Math.sin(t * 3) : 0.3, c = last ? '170,146,255' : PALE;
        if (last) glow(ctx, c, x, y, 44, 0.45 * lit);
        disc(x, y, 16, c, lit, 2);
        if (last) for (let i = 0; i < 5; i++) { const fx = x - 8 + i * 4, fy = y + 4 - 3 * Math.cos((i - 2) * 0.8); ctx.fillStyle = 'rgba(255,200,120,0.95)'; ctx.beginPath(); ctx.ellipse(fx, fy - 3, 1.3, 3.2, 0, 0, TAU); ctx.fill(); ctx.fillStyle = G.rgba(c, 0.8); ctx.fillRect(fx - 0.8, fy + 1, 1.6, 4); }
        else text(ctx, '?', x, y + 1, 16, c, 0.6, '600');
        text(ctx, last ? nameOf(last) : '???', x, y + 30, 10, c, Math.max(0.4, lit), '600');
      } else if (sol) {
        const lit = run.runWon() ? 1 : run.solOpen() ? 0.8 + 0.2 * Math.sin(t * 3) : 0.3, c = lit > 0.4 ? '255,232,180' : PALE;
        if (lit > 0.4) glow(ctx, c, x, y, 44, 0.55 * lit);
        disc(x, y, 16, c, lit, 2);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = G.rgba(c, lit); ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill();
        ctx.strokeStyle = G.rgba(c, lit); ctx.lineWidth = 1.5;
        for (let i = 0; i < 8; i++) { const an = i / 8 * TAU + t * 0.2; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * 8, y + Math.sin(an) * 8); ctx.lineTo(x + Math.cos(an) * 12, y + Math.sin(an) * 12); ctx.stroke(); }
        ctx.globalCompositeOperation = 'source-over';
        text(ctx, nameOf('sol'), x, y + 30, 10, c, Math.max(0.4, lit), '600');
      } else if (k < won) {
        const c = bossCol(order[k]), here = k === won - 1 && !run.runWon();
        glow(ctx, c, x, y, 26, 0.3);
        disc(x, y, 13, c, 0.95, 2);
        ctx.globalCompositeOperation = 'lighter'; diamond(ctx, x, y, 5, 8, G.rgba(c, 0.95)); ctx.globalCompositeOperation = 'source-over';
        if (here) { ctx.strokeStyle = G.rgba(paint.GOLD, 0.55 + 0.35 * Math.sin(t * 4)); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 18 + Math.sin(t * 4), 0, TAU); ctx.stroke(); } // (you are here)
        text(ctx, nameOf(order[k]), x, y + 30, 10, c, 0.85, '600');
      } else if (k === won && f && f.pick >= 0) { // the two bosses the way showed
        f.bosses.forEach((id, i) => {
          const yy = y + (i - (f.bosses.length - 1) / 2) * 24, c = portalCol(id), p = 0.75 + 0.2 * Math.sin(t * 3 + i * 2);
          glow(ctx, c, x, yy, 20, 0.3 * p);
          disc(x, yy, 10, c, p, 2);
          ctx.globalCompositeOperation = 'lighter'; diamond(ctx, x, yy, 4, 6, G.rgba(c, p)); ctx.globalCompositeOperation = 'source-over';
          text(ctx, nameOf(id), x, y + 33 + i * 11, 9, c, 0.9, '600');
        });
      } else {
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.fill();
        ctx.strokeStyle = G.rgba(PALE, k === won ? 0.7 : 0.28); ctx.lineWidth = 1.5; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        text(ctx, '?', x, y + 1, 13, PALE, k === won ? 0.85 : 0.4, '700');
      }
      text(ctx, G.roman(k + 1), x, y - 26, 9, PALE, k < won ? 0.6 : 0.32, '600');
    }
    ctx.lineCap = 'butt';
  }

  // where you came in: a broken arch with the last fight's light still in it. Once the run is won it
  // is the way home.
  function drawArch(ctx, t) {
    if (!seen(ARCH_X, 300)) return;
    const { poly, glow, STONE, STONE2 } = paint, x = ARCH_X, home = R().runWon(), c = home ? paint.GOLD : (G.pal().hot || '255,214,140');
    glow(ctx, c, x, FLOOR - 150, home ? 220 : 170, (home ? 0.4 : 0.18) + 0.04 * Math.sin(t * 2));
    poly(ctx, [x - 92, FLOOR, x - 92, FLOOR - 290, x - 58, FLOOR - 290, x - 54, FLOOR], STONE);
    poly(ctx, [x + 58, FLOOR, x + 58, FLOOR - 220, x + 76, FLOOR - 246, x + 92, FLOOR - 214, x + 92, FLOOR], STONE);
    poly(ctx, [x - 100, FLOOR - 290, x - 10, FLOOR - 316, x + 6, FLOOR - 300, x - 100, FLOOR - 276], STONE2);
    poly(ctx, [x + 110, FLOOR, x + 120, FLOOR - 24, x + 150, FLOOR - 18, x + 158, FLOOR], STONE2);
  }

  // the fire, with a bedroll beside it
  function drawFire(ctx, t) {
    if (!seen(FIRE_X, 400)) return;
    const { poly, glow, pool, flame, STONE, STONE2, RIM } = paint, x = FIRE_X, WARM = '255,170,90';
    glow(ctx, WARM, x, FLOOR - 40, 250, 0.42 + 0.05 * Math.sin(t * 11));
    poly(ctx, [x - 160, FLOOR, x - 150, FLOOR - 40, x - 104, FLOOR - 52, x - 96, FLOOR], STONE);
    poly(ctx, [x + 60, FLOOR, x + 64, FLOOR - 12, x + 160, FLOOR - 12, x + 166, FLOOR], '#2a2048');
    ctx.fillStyle = '#3a2a52'; ctx.beginPath(); ctx.arc(x + 70, FLOOR - 10, 10, 0, TAU); ctx.fill(); ctx.strokeStyle = G.rgba(RIM, 0.5); ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = STONE2;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.ellipse(x + i * 12, FLOOR - 3, 8, 5, 0, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#1a1024'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 24, FLOOR - 4); ctx.lineTo(x + 20, FLOOR - 16); ctx.moveTo(x + 24, FLOOR - 4); ctx.lineTo(x - 20, FLOOR - 16); ctx.stroke(); ctx.lineCap = 'butt';
    flame(ctx, x, FLOOR - 10, 34, 54, WARM, t, 0);
    pool(ctx, WARM, x, 260, 0.6);
    // (the relic, when it stirs: v2.6a)
    const at = relicAt(t), ids = G.relics.held();
    if (at && ids.length) {
      const c = G.relics.col(ids[0]), w = 11 * (0.35 + 0.65 * Math.abs(Math.cos(t * 1.6))), h = 19;
      glow(ctx, c, at.x, at.y, 70 + 30 * Math.sin(t * 3), 0.45);
      ctx.globalCompositeOperation = 'lighter';
      paint.diamond(ctx, at.x, at.y, w + 2, h, G.rgba(c, 0.95));
      paint.diamond(ctx, at.x, at.y, w * 0.45 + 1, h * 0.6, 'rgba(255,255,255,0.9)');
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  // (v2.9k) the road merchant: hooded, sitting on a crate beside a tall pack hung with glass jars of
  // Motes, a lantern on a pole over him. He nods now and then; the jars glow and dim.
  function drawMerchant(ctx, t) {
    if (R().runWon() || !G.motes.here() || !seen(MERCH_X, 200)) return;
    const { poly, glow, pool, STONE2, DARK, RIM } = paint, x = MERCH_X, C = G.motes.COL, on = REST.near && REST.near.id === 'merchant';
    const nod = Math.pow(Math.max(0, Math.sin(t * 0.7)), 12) * 4;
    // the lantern on its pole
    ctx.strokeStyle = '#1a1424'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 44, FLOOR); ctx.lineTo(x + 44, FLOOR - 150); ctx.lineTo(x + 24, FLOOR - 158); ctx.stroke();
    glow(ctx, '255,200,130', x + 24, FLOOR - 142, 90, 0.3 + 0.04 * Math.sin(t * 9));
    poly(ctx, [x + 18, FLOOR - 152, x + 30, FLOOR - 152, x + 32, FLOOR - 134, x + 16, FLOOR - 134], '#2a2036');
    ctx.fillStyle = 'rgba(255,214,150,0.9)'; ctx.fillRect(x + 20, FLOOR - 149, 8, 12);
    // the pack: a tall frame of cloth, a bedroll tied across its top, a crossbar the jars hang from
    poly(ctx, [x - 56, FLOOR, x - 60, FLOOR - 104, x - 50, FLOOR - 114, x - 26, FLOOR - 118, x - 18, FLOOR - 108, x - 14, FLOOR], '#231b34');
    ctx.fillStyle = '#2c2240'; ctx.beginPath(); ctx.ellipse(x - 38, FLOOR - 122, 26, 9, -0.08, 0, TAU); ctx.fill();
    ctx.strokeStyle = G.rgba(RIM, 0.45); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x - 38, FLOOR - 122, 26, 9, -0.08, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.strokeStyle = '#120e1c'; ctx.lineWidth = 2;
    for (const yy of [FLOOR - 84, FLOOR - 46]) { ctx.beginPath(); ctx.moveTo(x - 59, yy); ctx.lineTo(x - 15, yy - 5); ctx.stroke(); }
    ctx.strokeStyle = '#3a2e4e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 72, FLOOR - 98); ctx.lineTo(x - 6, FLOOR - 104); ctx.stroke();
    // jars of Motes hung from the crossbar on cords, swaying a little, each glowing in its own time
    for (let i = 0; i < 5; i++) {
      const ax = x - 68 + i * 14, ay = FLOOR - 99 - i * 1.1, len = 14 + (i % 2) * 12, sw = Math.sin(t * 1.3 + i * 1.7) * 2;
      const jx = ax + sw, jy = ay + len, k = 0.55 + 0.45 * Math.sin(t * 1.7 + i * 1.9);
      ctx.strokeStyle = 'rgba(20,14,30,0.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(jx, jy - 5); ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, C, jx, jy, 16, 0.35 * k);
      ctx.fillStyle = G.rgba(C, 0.4 + 0.5 * k); ctx.beginPath(); ctx.ellipse(jx, jy, 4, 5.5, 0, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#2a2036'; ctx.fillRect(jx - 2.5, jy - 7, 5, 2);
    }
    // the crate he sits on
    poly(ctx, [x - 10, FLOOR, x - 10, FLOOR - 32, x + 32, FLOOR - 32, x + 32, FLOOR], STONE2);
    ctx.fillStyle = G.rgba(RIM, 0.4); ctx.fillRect(x - 10, FLOOR - 33, 42, 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 8, FLOOR - 16); ctx.lineTo(x + 30, FLOOR - 16); ctx.stroke();
    // the merchant: a long hooded cloak, hunched over his knees, its hood drawn to a point; one hand
    // held out with a small jar in it
    const sy = FLOOR - 32, hx = x + 12, hy = sy - 66 + nod;
    poly(ctx, [x - 4, sy + 2, x - 10, sy - 34, x - 4, sy - 56 + nod, hx - 12, hy - 4, hx - 6, hy - 16, hx + 10, hy - 6, hx + 16, hy + 8, x + 30, sy - 36, x + 38, sy - 4, x + 30, sy + 2], '#191327');
    ctx.strokeStyle = G.rgba(RIM, 0.4); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(hx - 6, hy - 16); ctx.lineTo(hx + 10, hy - 6); ctx.lineTo(hx + 16, hy + 8); ctx.stroke();
    ctx.fillStyle = DARK; ctx.beginPath(); ctx.ellipse(hx + 6, hy + 4, 6.5, 8, 0.15, 0, TAU); ctx.fill();
    // the arm, out over his knee, and the jar in his hand
    poly(ctx, [x + 18, sy - 34, x + 46, sy - 26, x + 48, sy - 18, x + 16, sy - 22], '#191327');
    const jk = 0.6 + 0.4 * Math.sin(t * 2.1);
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, C, x + 52, sy - 26, on ? 34 : 22, (on ? 0.55 : 0.35) * jk);
    ctx.fillStyle = G.rgba(C, 0.6 + 0.4 * jk); ctx.beginPath(); ctx.ellipse(x + 52, sy - 26, 4.5, 6, 0, 0, TAU); ctx.fill();
    // two small lights under the hood, brighter when you stand at his crate
    ctx.fillStyle = G.rgba(C, on ? 0.95 : 0.6);
    ctx.fillRect(hx + 5, hy + 2, 2, 2); ctx.fillRect(hx + 9, hy + 3, 2, 2);
    ctx.globalCompositeOperation = 'source-over';
    pool(ctx, C, x - 10, 130, on ? 0.3 : 0.18);
  }

  // the offering: a plinth for each boon (or, after a corrupted portal, each relic), turning in the
  // colour of its kind
  function drawAltars(ctx, t) {
    const st = altars();
    if (!st.length || !seen(ALTAR_X, 420)) return;
    const { poly, glow, pool, block, diamond, STONE, STONE2, DARK, RIM } = paint;
    const x0 = st[0].x - 58, x1 = st[st.length - 1].x + 58;
    poly(ctx, [x0, FLOOR, x0 + 8, FLOOR - 126, x0 + 50, FLOOR - 150, x1 - 50, FLOOR - 150, x1 - 8, FLOOR - 126, x1, FLOOR], STONE);
    ctx.fillStyle = G.rgba(RIM, 0.45); ctx.fillRect(x0 + 50, FLOOR - 150, x1 - x0 - 100, 2);
    for (const s of st) {
      const b = shownDef(s.i), tk = turnK(s.i), turn = turning(s.i) && REST.turn.t >= 0, mine = mineI(s.i), on = REST.near === s;
      const c = turn && REST.turn.t < TURN_SNAP ? mixRgb(colOf(REST.turn.mask), BLOOD, tk * tk) : colOf(b);
      // while it turns its light stutters, and the stone shakes harder and harder
      const stutter = turn && REST.turn.t < TURN_SNAP && Math.random() < 0.12 + 0.3 * tk ? 0.35 : 1;
      const lit = (mine ? 1 : closed() ? 0.3 : 0.78) * stutter, bob = Math.sin(t * 1.8 + s.i * 1.7) * 4;
      const jit = turn && REST.turn.t < TURN_SNAP ? tk * tk * 3 : 0, cy = FLOOR - 104 + bob + rnd(-jit, jit);
      ctx.fillStyle = DARK;
      ctx.beginPath(); ctx.moveTo(s.x - 30, FLOOR - 8); ctx.lineTo(s.x - 30, FLOOR - 110); ctx.arc(s.x, FLOOR - 110, 30, Math.PI, 0); ctx.lineTo(s.x + 30, FLOOR - 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = G.rgba(c, 0.35 + 0.4 * lit); ctx.lineWidth = 1.5; ctx.stroke();
      glow(ctx, c, s.x, cy, (mine ? 92 : 62) + (on ? 16 : 0), 0.2 + 0.5 * lit + (on ? 0.12 : 0));
      if (turn && REST.turn.t < TURN_SNAP) drawCracks(ctx, { x: s.x + rnd(-jit, jit) }, cy, tk);
      block(ctx, s.x, 44, 44, 8, STONE2);
      ctx.fillStyle = G.rgba(c, 0.5 * lit + 0.2); ctx.fillRect(s.x - 22, FLOOR - 52, 44, 2);
      // a pair burns as a double star, a relic as a larger stone; the others as a single cut stone
      ctx.globalCompositeOperation = 'lighter';
      const w = (mine || b.relicReward ? 13 : 10) * (0.35 + 0.65 * Math.abs(Math.cos(t * 1.2 + s.i))), h = mine || b.relicReward ? 22 : 17;
      if (b.pair) {
        for (const d of [-1, 1]) diamond(ctx, s.x + d * 8, cy, w * 0.8 + 1, h * 0.8, G.rgba(c, 0.9 * lit));
        diamond(ctx, s.x, cy, w * 0.45 + 1, h * 0.7, 'rgba(255,255,255,' + 0.9 * lit + ')');
      } else {
        const gx = s.x + rnd(-jit, jit);
        diamond(ctx, gx, cy, w + 2, h, G.rgba(c, 0.95 * lit));
        if (b.cursed) ctx.globalCompositeOperation = 'source-over'; // (a black heart has to be painted, not added)
        // (turning, its white heart goes dark from the middle out)
        const dark = b.cursed ? 1 : turn ? tk * tk : 0;
        diamond(ctx, gx, cy, w * 0.45 + 1, h * 0.6, 'rgba(' + mixRgb('255,255,255', '10,0,6', dark) + ',' + 0.9 * lit + ')');
        ctx.globalCompositeOperation = 'lighter';
      }
      // a corrupted boon: a black heart in its stone, and crimson lightning crackling round it
      if (b.cursed && Math.sin(t * 13 + s.i * 4) > 0.2) {
        ctx.strokeStyle = G.rgba(c, 0.7 * lit); ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let k = 0; k < 2; k++) {
          const a = Math.floor(t * 9) * 2.3 + k * 3.1 + s.i, r0 = 14, r1 = 30;
          let px = s.x + Math.cos(a) * r0, py = cy + Math.sin(a) * r0;
          ctx.moveTo(px, py);
          for (let j = 1; j <= 3; j++) { const rr = r0 + (r1 - r0) * j / 3, aa = a + Math.sin(a * 7 + j * 5) * 0.35; px = s.x + Math.cos(aa) * rr; py = cy + Math.sin(aa) * rr; ctx.lineTo(px, py); }
        }
        ctx.stroke();
      }
      if (mine) {
        ctx.strokeStyle = G.rgba(c, 0.8); ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -t * 14;
        ctx.beginPath(); ctx.ellipse(s.x, cy, 30, 34, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.globalCompositeOperation = 'source-over';
      pool(ctx, c, s.x, 70, 0.3 * lit);
    }
  }

  // the standing stone that redraws the offering (the Shrine's Second Thoughts)
  function drawStone(ctx, t) {
    if (!seen(STONE_X, 300)) return;
    const { poly, glow, RIM, STONE } = paint, x = STONE_X, live = G.run.rerolls > 0 && REST.taken < 0 && G.run.offerKind === 'boon', on = REST.near && REST.near.id === 'stone';
    if (live) glow(ctx, '236,233,244', x, FLOOR - 90, on ? 110 : 80, on ? 0.35 : 0.2);
    poly(ctx, [x - 30, FLOOR, x - 34, FLOOR - 120, x - 10, FLOOR - 160, x + 22, FLOOR - 150, x + 32, FLOOR], STONE);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = G.rgba(live ? '236,233,244' : RIM, live ? 0.7 + 0.2 * Math.sin(t * 3) : 0.2); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, FLOOR - 92, 13, t * 0.8, t * 0.8 + 4.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 6, FLOOR - 92); ctx.lineTo(x + 6, FLOOR - 92); ctx.moveTo(x, FLOOR - 98); ctx.lineTo(x, FLOOR - 86); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }

  // The Cleansing Fountain: a stone basin of pale water under a weeping figure. While you carry a bane
  // the water stirs and crimson threads drift through it; spend Sunshards here to purge one.
  function drawFountain(ctx, t) {
    const x = FOUNT_X;
    if (!seen(x, 300)) return;
    const { poly, glow, pool, block, STONE, STONE2, DARK, RIM } = paint, banes = R().banes().length, on = REST.near && REST.near.id === 'fountain';
    const WATER = '170,220,255';
    glow(ctx, WATER, x, FLOOR - 110, on ? 170 : 130, 0.16 + (banes ? 0.08 : 0) + (on ? 0.08 : 0));
    // the figure: a hooded shape, hands cupped, water falling from them
    poly(ctx, [x - 18, FLOOR - 70, x - 22, FLOOR - 150, x - 12, FLOOR - 178, x, FLOOR - 186, x + 12, FLOOR - 178, x + 22, FLOOR - 150, x + 18, FLOOR - 70], STONE);
    ctx.fillStyle = DARK; ctx.beginPath(); ctx.ellipse(x, FLOOR - 168, 8, 10, 0, 0, TAU); ctx.fill();
    block(ctx, x, 40, 120, 8, STONE2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const ox = (i - 1) * 4, wob = Math.sin(t * 6 + i) * 1.5;
      ctx.strokeStyle = G.rgba(WATER, 0.35); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x + ox, FLOOR - 124); ctx.quadraticCurveTo(x + ox + wob, FLOOR - 100, x + ox * 2, FLOOR - 60); ctx.stroke();
    }
    ctx.restore();
    // the basin
    poly(ctx, [x - 78, FLOOR - 60, x - 70, FLOOR - 30, x - 30, FLOOR - 18, x + 30, FLOOR - 18, x + 70, FLOOR - 30, x + 78, FLOOR - 60], STONE);
    poly(ctx, [x - 26, FLOOR - 18, x - 30, FLOOR, x + 30, FLOOR, x + 26, FLOOR - 18], STONE2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = G.rgba(WATER, 0.22 + 0.05 * Math.sin(t * 2));
    ctx.beginPath(); ctx.ellipse(x, FLOOR - 58, 72, 7, 0, 0, TAU); ctx.fill();
    // ripples where the water lands
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.6 + i / 3) % 1;
      ctx.strokeStyle = G.rgba(WATER, 0.5 * (1 - k)); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(x, FLOOR - 58, 6 + 60 * k, 1 + 5 * k, 0, 0, TAU); ctx.stroke();
    }
    // what you carry stains it: crimson threads curling in the water
    if (banes) {
      for (let i = 0; i < Math.min(4, banes * 2); i++) {
        const a = t * (0.7 + i * 0.2) + i * 2.1;
        ctx.strokeStyle = G.rgba(BLOOD, 0.45); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 50, FLOOR - 58 + Math.sin(a * 2) * 2); ctx.quadraticCurveTo(x + Math.cos(a + 0.6) * 30, FLOOR - 57, x + Math.cos(a + 1.2) * 44, FLOOR - 58 + Math.sin(a) * 3); ctx.stroke();
      }
    }
    ctx.restore();
    ctx.strokeStyle = G.rgba(RIM, 0.35); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x - 78, FLOOR - 60); ctx.lineTo(x + 78, FLOOR - 60); ctx.stroke();
    pool(ctx, WATER, x, 100, 0.16);
  }

  // The portals: an arch for each boss. Open ones turn in the boss's own colour (bright once you have
  // taken from the offering); a beaten one is stopped with a stone slab; a corrupted one is a hole of
  // void rimmed in blood that will not keep its shape.
  function drawPortals(ctx, t) {
    const { poly, glow, pool, block, diamond, STONE, STONE2, DARK } = paint;
    const ready = offerTaken();
    for (const s of portals()) {
      if (!seen(s.x, 200)) continue;
      const st = portalState(s.boss), x = s.x, c = st === 'corrupt' ? BLOOD : portalCol(s.boss), on = REST.near === s;
      const cy = FLOOR - 140, hw = 52, top = FLOOR - 250;
      // (v3.5f) a corrupted way's portal grows out of the floor. eye: how far open its eye is.
      const foe = isFoe(s.boss), grow = foe && growT >= 0, eye = grow ? G.clamp((growT - GROW_STAND) / 0.35, 0, 1) : 1;
      if (foe && !grow && !grown(s.boss)) continue;
      if (foe) drawSplit(ctx, x);
      if (grow && growT <= GROW_ARCH) { drawRoots(ctx, x, t); continue; }
      ctx.save();
      if (grow) { const [wide, tall] = archSize(); ctx.beginPath(); ctx.rect(x - 400, -PAD, 800, FLOOR + PAD + 30); ctx.clip(); ctx.translate(x, FLOOR); ctx.scale(wide, Math.max(0.01, tall)); ctx.translate(-x, -FLOOR); }
      if (st === 'open') glow(ctx, c, x, cy, on ? 190 : 150, (ready ? 0.34 : 0.16) + (on ? 0.12 : 0));
      if (st === 'corrupt') {
        // darkness spills out of it first
        const g = ctx.createRadialGradient(x, cy, 10, x, cy, 210);
        g.addColorStop(0, 'rgba(6,0,4,0.6)'); g.addColorStop(1, 'rgba(6,0,4,0)');
        ctx.fillStyle = g; ctx.fillRect(x - 210, cy - 210, 420, 420);
        glow(ctx, BLOOD, x, cy, on ? 170 : 130, 0.22 + 0.08 * Math.sin(t * 9));
      }
      // the opening
      ctx.save();
      ctx.beginPath(); ctx.moveTo(x - hw, FLOOR - 14); ctx.lineTo(x - hw, top + hw); ctx.arc(x, top + hw, hw, Math.PI, 0); ctx.lineTo(x + hw, FLOOR - 14); ctx.closePath(); ctx.clip();
      ctx.fillStyle = st === 'corrupt' ? '#050003' : '#06040e'; ctx.fillRect(x - hw, top, hw * 2, FLOOR - top);
      if (st === 'open') {
        ctx.globalCompositeOperation = 'lighter';
        const a = ready ? 0.75 : 0.3;
        for (let i = 0; i < 5; i++) {
          const k = ((t * 0.32 + i / 5 + s.x * 0.001) % 1), r = 10 + 120 * k;
          ctx.strokeStyle = G.rgba(i % 2 ? c : '255,246,235', a * (1 - k)); ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.ellipse(x, cy, r * 0.42, r, 0, t * 0.6 + i * 1.3, t * 0.6 + i * 1.3 + 4.4); ctx.stroke();
        }
        ctx.drawImage(F.glow(c), x - 70, cy - 120, 140, 240);
      } else if (st === 'corrupt') {
        // rings turning the wrong way, torn, and a red slit of an eye
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 6; i++) {
          const k = 1 - ((t * 0.45 + i / 6) % 1), r = 12 + 130 * k, j = Math.sin(t * 23 + i * 5) * 4;
          ctx.strokeStyle = G.rgba(BLOOD, 0.7 * (1 - k * 0.6)); ctx.lineWidth = 2 + (i % 2);
          ctx.beginPath(); ctx.ellipse(x + j, cy, r * 0.45, r, 0, -t * 0.9 + i * 1.1, -t * 0.9 + i * 1.1 + 3.6); ctx.stroke();
        }
        const blink = 1 - eye * (1 - Math.max(0, Math.sin(t * 1.7)) ** 6);
        ctx.fillStyle = G.rgba('255,90,120', 0.85 * (1 - blink));
        ctx.beginPath(); ctx.ellipse(x, cy - 10, 5 * (1 - blink) + 0.5, 26, 0, 0, TAU); ctx.fill();
      } else {
        // a slab across it, with the beaten boss's mark gone grey
        ctx.fillStyle = STONE2; ctx.fillRect(x - hw, top, hw * 2, FLOOR - top);
        ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x - 20, top + 30); ctx.lineTo(x + 6, cy - 20); ctx.lineTo(x - 8, cy + 30); ctx.lineTo(x + 14, FLOOR - 30); ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        diamond(ctx, x, cy - 40, 8, 14, G.rgba(c, 0.18));
      }
      ctx.restore();
      // the arch
      for (const side of [-1, 1]) {
        poly(ctx, [x + side * hw, FLOOR - 14, x + side * hw, top + hw, x + side * (hw + 18), top + hw - 6, x + side * (hw + 22), FLOOR - 14], STONE);
        if (st === 'corrupt') { ctx.fillStyle = G.rgba(BLOOD, 0.3 + 0.2 * Math.sin(t * 11 + side)); ctx.fillRect(x + side * (hw + 6) - 1, cy - 30 + side * 20, 2, 60); }
      }
      ctx.strokeStyle = st === 'corrupt' ? G.rgba(BLOOD, 0.7) : G.rgba(st === 'open' ? c : paint.RIM, st === 'open' ? 0.7 : 0.25); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, top + hw, hw + 2, Math.PI, 0); ctx.stroke();
      block(ctx, x, hw * 2 + 70, 8, 0, STONE2); block(ctx, x, hw * 2 + 40, 6, 8, STONE);
      // the keystone carries the boss's colour
      ctx.globalCompositeOperation = 'lighter';
      diamond(ctx, x, top - 6, 7, 12, G.rgba(c, st === 'sealed' ? 0.25 : 0.95));
      ctx.globalCompositeOperation = 'source-over';
      if (st === 'open' && isRoused(s.boss)) { // (v3.2c) roused: a fire on the keystone, and embers down the arch
        paint.flame(ctx, x, top - 10, 26, 46, '255,120,70', t, 11);
        glow(ctx, '255,120,70', x, top - 20, 90, 0.4 + 0.08 * Math.sin(t * 9));
        for (const side of [-1, 1]) { ctx.fillStyle = G.rgba('255,120,70', 0.45 + 0.25 * Math.sin(t * 7 + side)); ctx.fillRect(x + side * (hw + 8) - 1, top + hw, 2, 150); }
      }
      pool(ctx, c, x, 110, st === 'sealed' ? 0.06 : st === 'corrupt' ? 0.32 : ready ? 0.4 : 0.18);
      ctx.restore();
      if (foe) drawRoots(ctx, x, t);
    }
  }

  // The seventh portal, for the final trial: taller than the rest, dark and still. Once every trial is
  // beaten it stirs, a slow pulse of pale light behind the stone, but it does not open (not yet).
  function drawSeventh(ctx, t) {
    const x = SEVENTH_X;
    if (!seen(x, 300)) return;
    const { poly, glow, block, diamond, STONE, STONE2 } = paint, opened = R().solOpen(), dark = opened && R().final() !== 'sol', open = opened && !dark, stir = open || (R().runWon() && R().final() === 'sol'), hw = 78, top = FLOOR - 360, cy = FLOOR - 190;
    const pulse = stir ? (open ? 0.75 + 0.25 * Math.sin(t * 3) : 0.5 + 0.5 * Math.sin(t * 1.6)) : 0;
    glow(ctx, '236,226,255', x, cy, 260, 0.06 + 0.22 * pulse);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x - hw, FLOOR - 16); ctx.lineTo(x - hw, top + hw); ctx.arc(x, top + hw, hw, Math.PI, 0); ctx.lineTo(x + hw, FLOOR - 16); ctx.closePath(); ctx.clip();
    ctx.fillStyle = '#04030a'; ctx.fillRect(x - hw, top, hw * 2, FLOOR - top);
    // (v2.9a) open: white noon light pours out of it
    if (open) { const g = ctx.createRadialGradient(x, cy, 10, x, cy, 220); g.addColorStop(0, 'rgba(255,252,240,' + (0.85 + 0.15 * pulse) + ')'); g.addColorStop(0.5, 'rgba(255,226,160,0.5)'); g.addColorStop(1, 'rgba(255,200,120,0.1)'); ctx.fillStyle = g; ctx.fillRect(x - hw, top, hw * 2, FLOOR - top); }
    if (stir) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(F.glow('236,226,255'), x - 90, cy - 170, 180, 340);
      ctx.globalAlpha = 0.35 + 0.4 * pulse;
      ctx.strokeStyle = 'rgba(255,250,240,0.8)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x, top + 30); ctx.lineTo(x - 10, cy - 40); ctx.lineTo(x + 8, cy + 20); ctx.lineTo(x - 4, FLOOR - 40); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    for (const side of [-1, 1]) poly(ctx, [x + side * hw, FLOOR - 16, x + side * hw, top + hw, x + side * (hw + 26), top + hw - 10, x + side * (hw + 32), FLOOR - 16], STONE);
    // a socket round the arch for each boss, lit when it is beaten this run
    const n = G.BOSS_IDS.length, beaten = R().beaten;
    ctx.globalCompositeOperation = 'lighter';
    G.BOSS_IDS.forEach((id, i) => {
      const a = Math.PI + (i + 0.5) / n * Math.PI, sx = x + Math.cos(a) * (hw + 14), sy = top + hw + Math.sin(a) * (hw + 14);
      diamond(ctx, sx, sy, 5, 8, beaten.includes(id) ? G.rgba(bossCol(id), 0.95) : 'rgba(80,72,100,0.5)');
    });
    ctx.globalCompositeOperation = 'source-over';
    block(ctx, x, hw * 2 + 110, 10, 0, STONE2); block(ctx, x, hw * 2 + 70, 8, 10, STONE);
    if (dark) { // (v3.3d) Oren's: no light in it
      ctx.strokeStyle = G.rgba('138,104,255', 0.5 + 0.2 * Math.sin(t * 1.8)); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - hw, FLOOR - 16); ctx.lineTo(x - hw, top + hw); ctx.arc(x, top + hw, hw, Math.PI, 0); ctx.lineTo(x + hw, FLOOR - 16); ctx.stroke();
      G.finals.drawPortal(ctx, t, x, hw);
    }
  }

  // grass and fireflies, behind the hero
  REST.draw = function (ctx) {
    const t = REST.t, cam = G.cam.x;
    ctx.lineCap = 'round'; ctx.lineWidth = 1.6;
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass ? G.rgba(paint.RIM, 0.3) : paint.STONE;
      ctx.beginPath();
      for (let i = pass; i < REST.blades.length; i += 2) {
        const b = REST.blades[i];
        if (b.x < cam - 60 || b.x > cam + W + 60) continue;
        const bend = b.lean + b.b + Math.sin(t * 1.5 + b.ph) * 1.8;
        ctx.moveTo(b.x, FLOOR + 1); ctx.quadraticCurveTo(b.x + bend * 0.3, FLOOR - b.h * 0.6, b.x + bend, FLOOR - b.h + Math.abs(bend) * 0.25);
      }
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    ctx.globalCompositeOperation = 'lighter';
    const img = F.glow('214,255,170');
    for (const f of REST.flies) {
      if (f.x < cam - 40 || f.x > cam + W + 40) continue;
      const k = Math.sin(t * f.s * 2.4 + f.ph * 3);
      if (k <= 0) continue;
      ctx.globalAlpha = k * 0.9;
      ctx.drawImage(img, f.x - 7, f.y - 7, 14, 14);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    drawShade(ctx);
  };
  REST.drawFore = function () { };

  function label(s) {
    const run = R(), next = G.roman(run.trial + 1), of = G.roman(G.RUN_FIGHTS);
    if (s.id === 'fire' && G.relics.pending()) return [G.T('The Fire'), G.T('Your relic stirs in the flames. Hold it to the fire.'), G.T('awaken it')];
    if (s.id === 'fire') return [G.T('The Fire'), run.runWon() ? G.T('All {0} trials won. Rest a while.', G.roman(G.RUN_FIGHTS)) : firstRoad() ? G.T('The road begins. Rest a while; nothing here can hurt you.') : G.T('Trial {0} won. Rest a while; nothing here can hurt you.', G.roman(run.trial)), G.T('warm your hands')];
    if (s.id === 'stone') return [G.T('Second Thoughts'), G.T('Redraw the whole offering ({0} left this run)', run.rerolls), G.T('redraw')];
    if (s.id === 'home') return [G.T('The Way Home'), G.T('The run is won. Back to the camp.'), G.T('go home')];
    if (s.id === 'fountain') {
      const n = run.banes().length, cost = run.cleanseCost();
      return [G.T('The Cleansing Fountain'), n ? G.T('Purge a corrupted boon’s drawback: {0} Motes (you hold {1})', cost, G.motes.held())
        : G.T('Its water purges the drawback of a corrupted boon. You carry none.'), n ? G.T('cleanse') : ''];
    }
    if (s.id === 'way') { const k = run.fork.kinds[s.i]; return [wayName(k), wayDesc(k), G.T('take this way')]; }
    if (s.id === 'meet') {
      const k = REST.ev.kind;
      if (REST.ev.done) return [wayName(k), k === 'wager' ? G.T('Made. It is paid on the road after the next trial.') : G.T('There is nothing more here.'), ''];
      return [wayName(k), wayDesc(k), { camp: G.T('rest'), cache: G.T('take them'), blood: G.T('give'), spring: G.T('drink'), wager: G.T('wager') }[k]];
    }
    if (s.id === 'card') {
      const done = REST.ev.done;
      return [G.T('A Face-Down Card'), done ? G.T('Turned. The fortune-teller has nothing more for you.') : G.T('Turn one of the three: a boon, Motes, or a corrupted boon. You will not know which.'), done ? '' : G.T('turn it')];
    }
    if (s.id === 'smith') {
      const n = run.temperable().length, cost = run.temperCost();
      return [G.T('The Wandering Smith'), n ? G.T('Temper a boon you hold: one more of it, even past its limit. {0} Motes (you hold {1})', cost, G.motes.held()) : G.T('Nothing you hold can be tempered.'), n ? G.T('temper') : ''];
    }
    if (s.id === 'merchant') {
      return [G.T('The Road Merchant'), G.T('Health for the run, boons, and things for the fight. You hold {0} Motes.', G.motes.held()), G.T('trade')];
    }
    if (s.id === 'pledge') {
      const done = REST.ev.done;
      return [G.T('The Omen Altar'), done ? G.T('Pledged. An omen more walks with you into the next trial.') : G.T('Pledge yourself: an omen more in the next trial, and a second boon from this offering.'), done ? '' : G.T('pledge')];
    }
    if (s.id === 'door') return [G.T('The Doorway'), G.T('Someone sits in the light inside, waiting. A duel: lose it, and you lose nothing.'), G.T('step through')];
    if (s.id === 'duel') return [G.T('The Duelling Shade'), G.T('It dashes at you, six times at most. Strike it three times before its blade touches you and it leaves a relic.'), G.T('duel')];
    if (s.id === 'seventh') return [G.T('The Last Portal'), run.solOpen() ? (run.corrupted.length ? G.T('Open. The run ends here: corrupted portals left open will close.') : run.final() === 'sol' ? G.T('Open. Light pours out of it: she is waiting on the other side.') : G.T('Open. It is dark inside. Someone is waiting.')) : run.runWon() ? G.T('Spent. Its light is yours.') : G.T('Dormant. It waits for {0} trials won ({1} of {2}).', G.roman(G.TRIALS), run.trialsWon(), G.TRIALS), run.solOpen() ? G.T('step through') : run.runWon() ? G.T('touch it') : ''];
    if (s.id === 'portal') {
      const B = G.bosses[s.boss], st = portalState(s.boss), ready = offerTaken();
      if (st === 'corrupt') return [G.T('Corrupted: {0}', B.name), isFoe(s.boss) ? G.T('Optional, far stronger, not a trial. Win a second relic and triple Sunshards. It closes at your next trial.') : G.T('Optional. Far stronger, and it does not count as a trial. Win it for a second relic and triple Sunshards.'), ready ? G.T('enter, if you dare') : G.T('take from the offering first')];
      if (st === 'sealed') return [B.name, run.beaten.includes(s.boss) ? (run.cleansed.includes(s.boss) ? G.T('Beaten, and its corruption cleansed') : G.T('Beaten this run')) : G.T('Sealed'), ''];
      const asp = aspectDef(s.boss);
      return [B.name + (asp ? '  ·  ' + asp.name : ''), G.T('Trial {0} of {1}', next, of) + (asp ? '  ·  ' + asp.desc : '') + (isRoused(s.boss) ? '  ·  ' + G.T('Roused: {0} It pays {1} more Motes.', G.ui.TWIST[s.boss] || '', G.motes.ROUSED) : ''), !ready ? G.T('take from the offering first') : G.relics.pending() ? G.T('awaken your relic at the fire first') : G.T('enter')];
    }
    return ['', '', ''];
  }
  function shortName(s) {
    if (s.id === 'boon') return shownDef(s.i).name;
    if (s.id === 'card') return s.i === 1 ? G.T('The Fortune-Teller') : '';
    if (s.id === 'way') return wayName(R().fork.kinds[s.i]);
    if (s.id === 'meet') return wayName(REST.ev.kind);
    if (s.id === 'portal') { const B = G.bosses[s.boss]; return B ? (portalState(s.boss) === 'corrupt' ? G.Tx('portal', 'Corrupted') : B.short + (aspectDef(s.boss) ? '  ·  ' + aspectDef(s.boss).name : '') + (isRoused(s.boss) ? '  ·  ' + G.T('Roused') : '')) : ''; }
    return { fire: G.T('The Fire'), merchant: G.T('The Merchant'), stone: G.T('Second Thoughts'), seventh: G.T('The Last Portal'), home: G.T('The Way Home'), fountain: G.T('The Fountain'), smith: G.T('The Smith'), pledge: G.T('The Omen Altar'), duel: G.T('The Shade'), door: G.T('The Doorway') }[s.id];
  }

  // names over each place, what the nearest one does; in front of everything
  REST.drawOver = function (ctx) {
    const p = P(), near = REST.near, pad = G.input.device === 'gamepad', cam = G.cam.x, text = paint.text, run = R();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // (v3.1b) the near place's label first measured, so the names it would cover can step aside
    const key = pad ? 'LB' : G.input.label('heal');
    const Lb = near && near.id !== 'boon' && !G.ui.current ? label(near) : null;
    const lx = Lb ? G.clamp(near.x, cam + 260, cam + W - 260) : 0, ly = Lb ? FLOOR - near.top - 40 : 0;
    const box = Lb ? paint.labelBox(ctx, Lb, lx, ly, key) : null;
    for (const s of places()) {
      // (the offering's plinths carry no names: a boon is read by standing at it, on its card, so a
      // corrupted one gives nothing away until you are there)
      if ((near && s.id === near.id && s.x === near.x) || s.id === 'boon' || !seen(s.x, 200) || paint.covers(box, s.x, FLOOR - s.top)) continue;
      const name = shortName(s);
      if (!name) continue;
      const mine = s.id === 'boon' && mineI(s.i), dim = (s.id === 'boon' && closed() && !mine) || (s.id === 'portal' && portalState(s.boss) === 'sealed') || (s.id === 'card' && REST.ev.done);
      const cursed = s.id === 'boon' && shownDef(s.i).cursed;
      const col = mine ? paint.GOLD : cursed || (s.id === 'portal' && portalState(s.boss) === 'corrupt') || (s.id === 'way' && run.fork.kinds[s.i] === 'corrupt') ? '255,90,120' : '236,233,244';
      text(ctx, name.toUpperCase(), s.x, FLOOR - s.top, s.id === 'boon' ? 11 : 12, col, mine ? 0.95 : dim ? 0.3 : 0.6);
    }
    if (seen(ALTAR_X, 200) && altars().length && !(near && near.id === 'boon') && !paint.covers(box, ALTAR_X, FLOOR - 200)) {
      const what = run.offerKind === 'relic' ? G.T('THE SPOILS') : run.offerKind === 'switch' ? G.T('THE SWITCH SLOT') : G.T('THE OFFERING');
      text(ctx, closed() ? what : run.offerKind === 'switch' ? G.T('{0}  ·  CHOOSE ONE', what) : REST.taken >= 0 ? G.T('{0}  ·  CHOOSE ONE MORE', what) : REST.extra ? G.T('{0}  ·  CHOOSE TWO', what) : G.T('{0}  ·  CHOOSE ONE', what), ALTAR_X, FLOOR - 200, 12, closed() ? '236,233,244' : paint.GOLD, closed() ? 0.55 : 0.6 + 0.25 * Math.sin(REST.t * 3));
    }
    if (run.fork && run.fork.kinds.length && seen(FORK_X, 200) && !(near && near.id === 'way') && !paint.covers(box, FORK_X, FLOOR - 282)) {
      text(ctx, fogged() ? G.T('THE FORK  ·  CHOOSE A WAY') : G.T('THE FORK'), FORK_X, FLOOR - 282, 12, fogged() ? paint.GOLD : '236,233,244', fogged() ? 0.6 + 0.25 * Math.sin(REST.t * 3) : 0.55);
    }
    if (Lb) {
      const corrupt = (near.id === 'portal' && portalState(near.boss) === 'corrupt') || (near.id === 'way' && run.fork.kinds[near.i] === 'corrupt');
      paint.drawLabel(ctx, box, Lb, key, corrupt ? '255,110,140' : '255,255,255', corrupt ? '255,110,140' : paint.GOLD, 0.85 + 0.15 * Math.sin(REST.t * 6));
    }
    if (REST.msgT > 0) text(ctx, REST.msg.toUpperCase(), p.x, p.y - 104, 15, paint.GOLD, Math.min(1, REST.msgT * 2));
    if (!G.ui.current) {
      text(ctx, G.T('THE CROSSROADS'), cam + W / 2, 40, 20, '236,233,244', 0.75, '400');
      const RF = G.roman(G.RUN_FIGHTS);
      const sub = run.solOpen() && !G.relics.pending() ? (offerTaken() ? G.T('Six trials won  ·  the last portal is open') : G.T('Six trials won  ·  take from the offering, then the last portal'))
        : G.relics.pending() && run.runWon() ? G.T('All {0} trials won  ·  your relic stirs at the fire, one last time', RF) : run.runWon()
        ? (run.corrupted.length ? (run.corrupted.length > 1 ? G.T('All {0} trials won  ·  corrupted portals wait, if you dare  ·  or the way home, behind you', RF) : G.T('All {0} trials won  ·  a corrupted portal waits, if you dare  ·  or the way home, behind you', RF)) : G.T('All {0} trials won  ·  the way home is behind you', RF))
        : firstRoad() ? G.T('The road begins  ·  take from the offering, then the portal')
        : G.relics.pending() ? G.T('Trial {0} won  ·  your relic stirs at the fire', G.roman(run.trial)) : (run.offerKind === 'relic' ? G.T('The corruption is cleansed  ·  take a relic, then choose a portal') : fogged() ? G.T('Trial {0} of {1} won  ·  take from the offering, then choose a way', G.roman(run.trial), RF) : G.T('Trial {0} of {1} won  ·  take from the offering, then choose a portal', G.roman(run.trial), RF));
      text(ctx, sub, cam + W / 2, 66, 12, '236,233,244', 0.45, '500');
      // (v3.2f) the opening road names the first boss before the boon is chosen (asked: "show first boss before boon yeah")
      if (firstRoad() && run.fork && G.bosses[run.fork.bosses[0]]) text(ctx, G.T('FIRST TRIAL  ·  {0}', G.bosses[run.fork.bosses[0]].name.toUpperCase()), cam + W / 2, 86, 13, bossCol(run.fork.bosses[0]), 0.9, '700');
      if (skipTo() != null) {
        const k = Math.min(1, (REST.skipT || 0) / SKIP_HOLD);
        text(ctx, G.T('HOLD {0}  ·  SKIP AHEAD', G.input.device === 'gamepad' ? 'D-PAD ↓' : G.input.label('retry')), cam + W - 110, 58, 10, k > 0 ? paint.GOLD : '236,233,244', 0.45 + 0.5 * k, '600');
        if (k > 0) { ctx.fillStyle = G.rgba(paint.GOLD, 0.9); ctx.fillRect(cam + W - 170, 68, 120 * k, 2); }
      }
      if (fogged() ? FORK_X > cam + W + 40 : (firstRoad() ? FORK_X : PORTAL_X) > cam + W + 40 && offerTaken() && portals().length) text(ctx, fogged() ? G.T('THE FORK  ›') : firstRoad() ? G.T('THE PORTAL  ›') : G.T('THE PORTALS  ›'), cam + W - 96, 40, 12, paint.GOLD, 0.5 + 0.2 * Math.sin(REST.t * 3));
      if (!cardFor) drawMap(ctx, cam);
    }
  };
})();
