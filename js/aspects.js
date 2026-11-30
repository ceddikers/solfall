// Solfall - boss aspects (v3.2f).
// Asked: "seeded bosses aspects are good, i want the boss to have a color variation/weapon variation to show the
// difference. entire kit differences isnt needed but like maybe 2-3 moves changed per phase based on that."
// Each of the seven bosses has two aspects besides its plain self. An aspect is drawn for a boss when its portal
// is revealed at the fork (rest.js; seeded, so a daily trial's are the same for everyone), named on the portal,
// and worn in the fight: the boss's own colours are pulled toward the aspect's, and in every phase three of its
// moves are taken out of its bag and three others put in (more of some it has, or one from a later phase).
// Nothing else about the boss changes: its health, pace and damage are as they were.
// A roused boss (rest.js, v3.2c) is not an aspect; it burns: A.draw puts fire round it.
'use strict';
(function () {
  const F = G.fx, rnd = G.rand;
  const A = G.aspects = { t: 0 };
  A.CHANCE = 0.6; // how often a revealed boss has an aspect

  const sw = (o1, i1, o2, i2, o3, i3) => ({ 1: { out: o1, in: i1 }, 2: { out: o2, in: i2 }, 3: { out: o3, in: i3 } });
  A.LIST = {
    warden: [
      { id: 'storm', name: G.T('Storm Eye'), desc: G.T('More bolts and rain, fewer hands.'), col: '112,219,255', own: ['stormcell', 'skyfall'],
        swap: sw(['slam', 'sweep', 'clap'], ['rain', 'spears', 'crossfire'], ['slam2', 'sweep2', 'clap'], ['fan', 'comb', 'lance3'], ['dive', 'dive', 'wheel'], ['storm', 'halo', 'fan']) },
      { id: 'iron', name: G.T('Iron Hands'), desc: G.T('More slams and sweeps, fewer bolts.'), col: '124,255,112', own: ['boomerang', 'seize'],
        swap: sw(['lance', 'rain', 'sunburst'], ['slam', 'clap', 'sweep'], ['lance3', 'rain', 'fan'], ['slam2', 'rocket', 'duet'], ['rain', 'fan', 'halo'], ['dive', 'wheel', 'singularity']) },
    ],
    assassin: [
      { id: 'knives', name: G.T('Thousand Knives'), desc: G.T('More thrown blades, fewer lunges.'), col: '255,231,112', own: ['ricochet', 'recall'],
        swap: sw(['lunge', 'backstab', 'dance'], ['knives', 'crescent', 'snare'], ['pincer', 'backstab', 'dance'], ['knives', 'rain', 'cross'], ['pincer', 'backstab', 'dance'], ['rain', 'cross', 'cuts']) },
      { id: 'faces', name: G.T('Many Faces'), desc: G.T('More echoes and ambushes, fewer knives.'), col: '255,112,136', own: ['threeDrops', 'swap'],
        swap: sw(['knives', 'crescent', 'snare'], ['echo', 'ambush', 'backstab'], ['knives', 'rain', 'crescent'], ['mirror', 'echo', 'pincer'], ['rain', 'cross', 'crescent'], ['mirror', 'hunt', 'echo']) },
    ],
    knight: [
      { id: 'grave', name: G.T('Gravecaller'), desc: G.T('More of the dead, fewer sword blows.'), col: '112,255,196', own: ['graspingDead', 'boneFurrow'],
        swap: sw(['cleave', 'thrust', 'heel'], ['graves', 'souls', 'tolling'], ['cleave2', 'thrust', 'heel'], ['wraiths', 'graves', 'desecrate'], ['reap', 'thrust', 'heel'], ['wraiths', 'desecrate', 'souls']) },
      { id: 'oath', name: G.T('Oathblade'), desc: G.T('More sword, fewer of the dead.'), col: '255,226,112', own: ['riposte', 'threeLeaps'],
        swap: sw(['graves', 'souls', 'tolling'], ['cleave', 'sever', 'thrust'], ['graves', 'wraiths', 'souls'], ['rend', 'whirl', 'cleave2'], ['wraiths', 'desecrate', 'souls'], ['reap', 'leap', 'rend']) },
    ],
    wolf: [
      { id: 'ashen', name: G.T('Ashen'), desc: G.T('More fire, fewer bites.'), col: '172,112,255', own: ['burrow', 'backdraft'],
        swap: sw(['pounce', 'bite', 'rake'], ['breath', 'cinders', 'blaze'], ['pounce', 'bite', 'rake'], ['breath', 'cinders', 'blaze'], ['pounce', 'bite', 'rake'], ['breath', 'cinders', 'blaze']) },
      { id: 'fang', name: G.T('Bloodfang'), desc: G.T('More bites and pounces, less fire.'), col: '255,112,188', own: ['maul', 'backsnap'],
        swap: sw(['breath', 'cinders', 'blaze'], ['pounce', 'bite', 'rake'], ['breath', 'cinders', 'blaze'], ['pounce', 'wallrun', 'rake'], ['breath', 'cinders', 'blaze'], ['frenzy', 'pounce', 'wallrun']) },
    ],
    leviathan: [
      { id: 'tide', name: G.T('Deep Tide'), desc: G.T('More water, fewer bites.'), col: '148,255,112', own: ['whirlpool', 'brineRing'],
        swap: sw(['lunge', 'snap', 'thrash'], ['spouts', 'breaker', 'jet'], ['lunge', 'snap', 'thrash'], ['spouts', 'breaker', 'gyre'], ['lunge', 'snap', 'thrash'], ['spouts', 'breaker', 'gyre']) },
      { id: 'maw', name: G.T('Great Maw'), desc: G.T('More bites, less water.'), col: '255,112,195', own: ['swallow', 'lure'],
        swap: sw(['spouts', 'volley', 'barnacles'], ['lunge', 'snap', 'thrash'], ['spouts', 'volley', 'barnacles'], ['lunge', 'sweep', 'snap'], ['spouts', 'volley', 'barnacles'], ['maw', 'sweep', 'lunge']) },
    ],
    mage: [
      { id: 'pyre', name: G.T('Pyre'), desc: G.T('More fire, less ice.'), col: '219,112,255', own: ['bellows', 'brand'],
        swap: sw(['shards', 'rime', 'glacier'], ['fireball', 'comet', 'nova'], ['shards', 'rime', 'glacier'], ['fireball', 'firewall', 'comet'], ['shards', 'rime', 'glacier'], ['fireball', 'firewall', 'comet']) },
      { id: 'rime', name: G.T('Rimebound'), desc: G.T('More ice, less fire.'), col: '112,255,255', own: ['shatter', 'coldSnap'],
        swap: sw(['fireball', 'comet', 'bolts'], ['shards', 'rime', 'glacier'], ['fireball', 'firewall', 'comet'], ['crystals', 'glacier', 'rime'], ['fireball', 'firewall', 'comet'], ['blizzard', 'crystals', 'glacier']) },
    ],
    kairo: [
      { id: 'sun', name: G.T('Sunfist'), desc: G.T('More thrown light, fewer combos.'), col: '112,255,184', own: ['sunwheel', 'starfield'],
        swap: sw(['combo', 'combo', 'throw'], ['wave', 'hailfire', 'hailfire'], ['combo', 'combo', 'throw'], ['meteor', 'comets', 'flare'], ['combo', 'combo', 'throw'], ['comets', 'hailfire', 'heel']) },
      { id: 'grip', name: G.T('Iron Grip'), desc: G.T('More throws and combos, less thrown light.'), col: '255,112,195', own: ['stoneFist', 'thunderclap'],
        swap: sw(['wave', 'wave', 'hailfire'], ['throw', 'combo', 'throw'], ['wave', 'hailfire', 'flare'], ['throw', 'combo', 'throw'], ['comets', 'hailfire', 'empty'], ['throw', 'sweep', 'heel']) },
    ],
  };
  A.def = (boss, id) => (A.LIST[boss] || []).find((a) => a.id === id) || null;
  // drawn as a boss's portal is revealed (call it inside run.seeded)
  A.roll = (boss) => { const l = A.LIST[boss]; return l && Math.random() < A.CHANCE ? G.pick(l).id : null; };
  // the aspect of the boss being fought (G.debug.aspect forces one by id, for tests and practice)
  A.current = function () {
    const B = G.boss, R = G.run;
    if (!B || !A.LIST[B.id]) return null;
    if (G.debug.aspect === 1 || G.debug.aspect === 2) return A.LIST[B.id][G.debug.aspect - 1]; // (tests: this boss's first or second, whoever it is)
    if (G.debug.aspect) return A.def(B.id, G.debug.aspect);
    if (G.practice || R.corrupt || R.champFight) return null;
    return A.def(B.id, R.aspect);
  };
  // (v3.2q) The second thing a boss with an aspect does in a fight (after its set opener) is one of its aspect's own
  // two moves, so the aspect shows itself at once. A.opened is cleared as each fight starts (game.js).
  A.opener = function (B, usable) {
    const a = A.current();
    if (!a || A.opened || B.phase !== 1 || !a.own || G.debug.noNew) return '';
    A.opened = true;
    const ok = a.own.filter((n) => B.ATTACKS && B.ATTACKS[n] && (!usable || usable(n)));
    return ok.length ? G.pick(ok) : '';
  };
  // its bag in this phase: three moves out, three in
  // (v3.2q) the moves added in v3.2g to v3.2m, by boss: G.debug.noNew leaves them out of every bag, so the tools can
  // fight a boss as it was before them and compare
  A.NEW = {
    warden: ['stormcell', 'skyfall', 'boomerang', 'seize', 'knock', 'vice', 'lidfall'], assassin: ['ricochet', 'recall', 'threeDrops', 'swap', 'wallDive', 'sheathedCross', 'fiveSteps'],
    knight: ['graspingDead', 'boneFurrow', 'riposte', 'threeLeaps', 'pommel', 'graveCross', 'bladefall'], wolf: ['burrow', 'backdraft', 'maul', 'backsnap', 'tailBrand', 'ledgefire', 'flashover'],
    leviathan: ['whirlpool', 'brineRing', 'swallow', 'lure', 'deepsong', 'waterspout', 'pincerCoils'], mage: ['bellows', 'brand', 'shatter', 'coldSnap', 'threeRunes', 'prism', 'triad'],
    kairo: ['sunwheel', 'starfield', 'stoneFist', 'thunderclap', 'slide', 'quake', 'whirlwind'],
    champion: ['lance', 'starfall', 'plunge'], sol: ['sunskip', 'longshadow', 'circling'], // (v3.2r)
  };
  A.bag = function (B, base) {
    if (G.debug.noNew && A.NEW[B.id]) base = base.filter((n) => !A.NEW[B.id].includes(n));
    const a = A.current(), s = a && a.swap[B.phase];
    if (!s) return base;
    const out = base.slice();
    for (const n of s.out) { const i = out.indexOf(n); if (i >= 0) out.splice(i, 1); }
    for (const n of s.in) if (B.ATTACKS ? B.ATTACKS[n] : true) out.push(n);
    // (v3.2g) the two moves only this aspect has, in every phase; (v3.2q) twice each, so they are met about twice as
    // often as any other move (asked: "you can also increase the rate these new ones appear")
    if (!G.debug.noNew) for (let k = 0; k < 2; k++) for (const n of a.own || []) if (B.ATTACKS && B.ATTACKS[n]) out.push(n);
    return out.length ? out : base;
  };
  // the line under its name as it enters, and on the pause screen
  A.sub = function (plain) {
    const a = A.current(), roused = G.run.roused && !G.run.corrupt && !G.practice;
    if (!a) return roused ? G.T('Roused') + '  ·  ' + plain : plain;
    return (roused ? G.T('Roused') + '  ·  ' : '') + a.name + '  ·  ' + a.desc;
  };

  // ---- its colours: the boss's own theme, pulled toward the aspect's
  const hex2 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const toHex = (a) => '#' + a.map((v) => Math.round(G.clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const mixRgb = (a, b, k) => { const x = a.split(',').map(Number), y = b.split(',').map(Number); return x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(','); };
  const mixHexRgb = (a, rgb, k) => { const x = hex2(a), y = rgb.split(',').map(Number); return toHex(x.map((v, i) => v + (y[i] * 0.5 - v) * k)); };
  const toHsl = (rgb) => {
    const [r, g, b] = rgb.split(',').map((v) => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let h = 0;
    if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
    return [h, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
  };
  const fromHsl = (h, s, l) => {
    const c = (1 - Math.abs(2 * l - 1)) * s, hp = (((h % 360) + 360) % 360) / 60, x = c * (1 - Math.abs(hp % 2 - 1)), m = l - c / 2;
    const [r, g, b] = hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x];
    return [r, g, b].map((v) => Math.round((v + m) * 255)).join(',');
  };
  const arc = (a, b) => ((b - a + 540) % 360) - 180; // (the short way round the wheel from a to b, in degrees)
  // (v3.2p) Each aspect's own colour (A.LIST) was picked well clear of all three colours its boss wears plain, and
  // of the other aspect's: at least 40 degrees round the wheel from each (asked: "make sure the colors are
  // distinct"). In a fight it still moves with the phase, a little: its hue leans up to 16 degrees toward the
  // phase's own, and it runs full in phase I, deeper in II and paler in III.
  A.tintFor = function (B, a, phase) {
    const src = G.THEMES[B.theme || B.id] || G.THEMES.warden, p = src[G.clamp(phase || 1, 1, 3)];
    const ah = toHsl(a.col), ph = p ? toHsl(p.boss) : ah;
    // (never so far that it comes within 40 degrees of the phase's own colour)
    const room = Math.max(0, Math.min(16, Math.abs(arc(ah[0], ph[0])) - 40));
    const lean = p && ph[1] > 0.3 && ph[2] < 0.9 ? G.clamp(arc(ah[0], ph[0]) * 0.3, -room, room) : 0;
    return fromHsl(ah[0] + lean, 1, [0, 0.7, 0.62, 0.8][G.clamp(phase || 1, 1, 3)]);
  };
  A.tint = function () {
    const a = A.current();
    return a ? A.tintFor(G.boss, a, G.boss.phase) : null;
  };
  A.theme = function (id, a) {
    const key = 'asp_' + id + '_' + a.id;
    if (G.THEMES[key]) return key;
    const src = G.THEMES[id] || G.THEMES.warden, out = [null];
    for (let i = 1; i <= 3; i++) {
      const p = src[i], q = Object.assign({}, p);
      // (v3.2o: less of the aspect and more of the phase than before, so each phase still has its own colour)
      q.boss = mixRgb(p.boss, a.col, 0.5);
      q.hot = mixRgb(p.hot, mixRgb(a.col, '255,255,255', 0.6), 0.45);
      q.rim = mixRgb(p.rim, a.col, 0.45);
      q.ember = mixRgb(p.ember, a.col, 0.5);
      q.sky = p.sky.map((c, k) => mixHexRgb(c, a.col, k >= 2 ? 0.22 : 0.1));
      q.floorTop = mixHexRgb(p.floorTop, a.col, 0.16);
      if (p.moon) q.moon = Object.assign({}, p.moon, { col: mixRgb(p.moon.col, a.col, 0.5) });
      out[i] = q;
    }
    out[4] = src[4];
    G.THEMES[key] = out;
    return key;
  };

  // ---- in the fight: motes in the aspect's colour drift up off the boss; a roused boss burns
  A.update = function (dt) {
    A.t += dt;
    const B = G.boss, c = B && B.core;
    if (G.state !== 'fight' || !c || B.hidden || (B.body && B.body.hidden)) return;
    const a = A.current(), roused = G.run.roused && !G.run.corrupt && !G.practice;
    const w = (B.w || (c.r || 40) * 2) * 0.6, top = B.kit && B.body ? B.body.y - (B.h || 100) : c.y - (c.r || 40), bot = B.kit && B.body ? B.body.y : c.y + (c.r || 40);
    if (a && Math.random() < dt * 9) F.spawn({ x: c.x + rnd(-w, w), y: rnd(top, bot), vx: rnd(-14, 14), vy: -rnd(20, 70), life: rnd(0.6, 1.3), size: rnd(1.4, 3), color: a.col, wob: 40 });
    if (roused && Math.random() < dt * 26) F.spawn({ x: c.x + rnd(-w, w), y: rnd((top + bot) / 2, bot), vx: rnd(-20, 20), vy: -rnd(90, 220), life: rnd(0.35, 0.8), size: rnd(2.4, 5), color: Math.random() < 0.3 ? '255,236,170' : '255,140,60', wob: 60 });
  };
  // (the boss itself in its aspect's colour: it is drawn once off screen, as a mask of where it is; a soft edge of
  // the colour goes down behind it, it is drawn as itself, and then everything lit in it is turned to the aspect's
  // hue. Its dark parts stay dark: the edge is what colours those.)
  const cv = {};
  function layer(name, w, h) {
    let c = cv[name];
    if (!c) { c = cv[name] = document.createElement('canvas'); c.x = c.getContext('2d'); }
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    c.x.setTransform(1, 0, 0, 1, 0, 0); c.x.globalCompositeOperation = 'source-over'; c.x.globalAlpha = 1; c.x.filter = 'none';
    c.x.clearRect(0, 0, w, h);
    return c;
  }
  A.drawBoss = function (ctx, draw) {
    const a = A.current();
    A.draw(ctx);
    if (!a) { draw(ctx); return; }
    const C = G.corrupt, W = ctx.canvas.width, H = ctx.canvas.height, m = ctx.getTransform(), bx = C.region(m, W, H, true), w = bx.w, h = bx.h;
    const L = layer('a', w, h);
    L.x.setTransform(m.a, m.b, m.c, m.d, m.e - bx.x, m.f - bx.y);
    C.drawing = true;
    try { draw(L.x); } finally { C.drawing = false; }
    const T = layer('t', w, h);
    T.x.drawImage(L, 0, 0); T.x.globalCompositeOperation = 'source-in'; T.x.fillStyle = 'rgb(' + A.tint() + ')'; T.x.fillRect(0, 0, w, h);
    const k = m.a || 1;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, bx.x, bx.y);
    ctx.globalAlpha = 0.5 + 0.12 * Math.sin(A.t * 3);
    for (const [dx, dy] of [[-2.2, 0], [2.2, 0], [0, -2.2], [0, 2.2]]) ctx.drawImage(T, dx * k, dy * k);
    ctx.restore();
    draw(ctx);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, bx.x, bx.y);
    ctx.globalCompositeOperation = 'color'; ctx.globalAlpha = 0.8; ctx.drawImage(T, 0, 0);
    ctx.restore();
  };
  A.draw = function (ctx) {
    const B = G.boss, c = B && B.core;
    if (!c || B.hidden || (G.state !== 'fight' && G.state !== 'won')) return;
    const a = A.current(), roused = G.run.roused && !G.run.corrupt && !G.practice;
    if (!a && !roused) return;
    const r = Math.max(110, (c.r || 40) * 2 + (B.h || 0) * 0.7), cy = B.kit && B.body ? B.body.y - (B.h || 100) / 2 : c.y;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (a) { ctx.globalAlpha = 0.16 + 0.05 * Math.sin(A.t * 2.2); ctx.drawImage(F.glow(a.col), c.x - r, cy - r, r * 2, r * 2); }
    if (roused) { ctx.globalAlpha = 0.2 + 0.1 * Math.sin(A.t * 9) * Math.sin(A.t * 5.3); ctx.drawImage(F.glow('255,130,50'), c.x - r * 1.15, cy - r * 0.9, r * 2.3, r * 2.3); }
    ctx.restore();
  };
})();
