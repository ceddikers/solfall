// Solfall - checks and stills of Lune's yumi (v3.4a), for tools/run-page.html?js=kyudo-check.js
// (run it in a throwaway browser profile: it writes settings). Prints its findings to the console.
//   part=rules   the draw, the dash, being hit, the jump, the tap, the enchantment, swapping
//   part=damage  what a shot does by charge and distance, on three bosses
//   part=once    a drawn arrow pays, staggers and counts as one blow; guards answer only the way in
//   part=v35k    Steady Draw, Deep Quiver, the stronger full draw, the arrow count by the Starlight bar
//   part=text    the weapon's words as shown (start the browser in Japanese to see those)
//   shot=roll   close up: the roll, frame by frame (dir=left to roll away)
//   shot=kneel  close up: standing, going down, kneeling drawn, held after the shot
//   shot=sheet   a contact sheet: the draw, the flight, the vortex (add skin=1 and ?skins for the corrupted one)
window.PAGE = async function (q) {
  'use strict';
  const D = 1 / 120, I = G.input, P = G.player, C = G.PLAYER, part = q.get('part') || (q.get('shot') ? '' : 'all'), does = (p) => part === 'all' || part === p;
  const say = (ok, t) => console.log('CHECK ' + (ok ? 'ok   ' : 'FAIL ') + t), note = (t) => console.log('NOTE  ' + t);
  G.formOpen = () => true;
  G.settings.hero = 'lune'; G.run.hero = 'lune'; G.settings.form = { lune: true };
  if (q.get('look')) { G.mastery.unlocked = (h) => G.mastery.looks(h).filter(Boolean); G.mastery.wear('lune', G.mastery.looks('lune')[Number(q.get('look'))]); } else if (q.get('skin')) G.mastery.wear('lune', G.VIGIL_COSTUME.lune);
  G.debug.freeze = true; G.debug.forceAttack = 'none';
  let pin = null; // where the foe is held, so a shot's distance is the one asked for
  const step = (n) => { for (let i = 0; i < (n || 1); i++) { if (pin != null && G.boss.body) { G.boss.body.x = pin; G.boss.body.vx = 0; } G.step(D); for (const k in I.pressed) I.pressed[k] = false; } };
  const secs = (t) => step(Math.round(t / D));
  const down = (k) => { I.down[k] = true; I.pressed[k] = true; }, up = (k) => { I.down[k] = false; };
  const start = (boss, hero) => {
    for (const k in I.down) I.down[k] = false;
    pin = null;
    if (I.aim) I.aim.attack = false;
    G.settings.difficulty = 1; G.seed(5); G.startPractice(1, boss || 'knight');
    let t = 0; while (t < 25 && (!G.boss.active || G.boss.invuln || !G.playerControl())) { step(); t += D; }
    G.debug.god = true; G.boss.hp = G.boss.maxHp; P.ember = 0;
    if (G.boss.body) pin = G.WALL_R - 110;
    P.x = 300; step(2);
  };
  // stand dist from the foe's near side, facing it, and hold the boss still
  const place = (dist) => {
    const t = G.boss.targets().find((z) => z.kind === 'body' || z.kind === 'core');
    P.x = t.cx - t.hw - dist; if (P.x < G.WALL_L + 20) P.x = G.WALL_L + 20;
    P.y = G.FLOOR; P.vx = P.vy = 0; P.facing = 1; P.onGround = true;
    return t;
  };
  const clean = () => { G.shots.length = 0; P.kyu = null; P.atk = null; P.atkCd = 0; P.recov = null; P.stun = 0; P.inv = 0; P.riposteT = 0; P.dashCd = 0; };
  // one shot drawn for `hold` seconds from `dist` away: what it did
  const shoot = (hold, dist, o) => {
    clean(); place(dist);
    const B = G.boss; B.poise = 0; B.hp = B.maxHp;
    const d0 = P.stats.dmg, e0 = P.ember, n0 = P.hitCount;
    down('attack'); secs(hold); up('attack');
    if (o && o.loosed) { step(2); o.loosed(); }
    let shot = G.shots.find((s) => s.yumi), t = 0;
    while (t < 3) { step(); t += D; shot = shot || G.shots.find((s) => s.yumi); if (t > 0.1 && !G.shots.length) break; }
    return { dmg: P.stats.dmg - d0, n: shot ? shot.n : -1, max: shot ? shot.max : -1, ember: P.ember - e0, hits: P.hitCount - n0, poise: B.poise, staggered: B.staggered };
  };

  if (does('rules')) {
    start('knight');
    say(P.hero.weapon === 'yumi', 'Lune holds the yumi');
    clean(); P.x = 300; down('attack'); secs(0.5);
    const x0 = P.x, t0 = P.kyu && P.kyu.t;
    say(t0 > 0.4, 'holding draws (' + (t0 || 0).toFixed(2) + ' s)');
    down('right'); secs(0.4); say(Math.abs(P.x - x0) < 2, 'she cannot walk while drawing (moved ' + (P.x - x0).toFixed(1) + ')');
    down('jump'); step(20); say(P.onGround, 'she cannot jump while drawing'); up('jump');
    const t1 = P.kyu.t, x1 = P.x; down('dash'); step(2); const td = P.kyu && P.kyu.t; say(P.dashT > 0 && td != null && td - t1 < 0.02, 'she can dash, and the draw is kept');
    step(8); say(P.kyu && Math.abs(P.kyu.t - td) < 1e-6, 'it does not grow during the dash'); secs(0.3); up('dash');
    secs(0.2); say(P.x - x1 > 100 && P.kyu && P.kyu.t > td, 'it goes on after it (dashed ' + Math.round(P.x - x1) + ' px)'); up('right');
    secs(2); say(P.kyu && G.clamp(P.kyu.t / C.KY_FULL, 0, 1) === 1, 'it can be held at the full');
    // kneeling
    clean(); P.x = 300; P.y = G.FLOOR; down('attack'); step(6); up('attack'); step(4);
    say(G.shots.some((s) => s.tap && Math.abs(G.FLOOR - s.oy - 51) < 1), 'a tap is shot standing'); secs(0.6);
    clean(); down('attack'); secs(0.8); const px = P.x; up('attack'); step(2);
    const low = G.shots.find((s) => s.yumi); say(low && Math.abs(G.FLOOR - low.oy - 35) < 1, 'a drawn arrow leaves from where she kneels (' + (low ? Math.round(G.FLOOR - low.oy) : '-') + ' px up)');
    secs(0.3); say(Math.abs(P.x - px) < 2, 'kneeling, the shot does not push her back'); secs(0.6);
    const bx = P.box(); say(bx.hh === 21 && bx.hw === 11, 'what can hit her is the same size'); secs(0.2);
    // the roll
    const rollBy = (dir) => {
      clean(); P.x = 600; P.y = G.FLOOR; P.facing = 1; down('attack'); secs(0.6); down(dir); down('dash'); step(1); up('dash');
      let n = 0, ifr = 0; const x = P.x, was = P.kyu && P.kyu.t;
      while (P.dashT > 0 && n < 120) { if (P.iframes > 0) ifr++; step(); n++; }
      return { n, ifr, px: Math.abs(P.x - x), was, t: P.kyu && P.kyu.t, face: P.facing };
    };
    const rf = rollBy('right'); say(rf.px > 190 && rf.px < 240 && Math.abs(rf.n * D - C.ROLL_T) < 0.03, 'a drawn dash on the ground is a roll: ' + Math.round(rf.px) + ' px in ' + (rf.n * D).toFixed(2) + ' s');
    say(Math.abs(rf.ifr * D - C.ROLL_IFR) < 0.02 && rf.n > rf.ifr && C.ROLL_IFR / (C.ROLL_T + C.DASH_CD) <= C.IFRAME / (C.DASH_T + C.DASH_CD), 'it is covered for ' + (rf.ifr * D).toFixed(2) + ' s, and its end is open');
    step(12); say(rf.t != null && P.kyu && P.kyu.t >= rf.was, 'the draw is kept through the roll'); up('right'); up('attack'); secs(0.8);
    const rb = rollBy('left'); step(20); say(rb.face === 1 && P.facing === 1 && P.kyu && P.kyu.dx > 0.9, 'rolled away with the key still held, she still aims the way she was');
    up('left'); step(3); down('left'); step(3); say(P.facing === -1, '...and a fresh press turns her'); up('left'); up('attack'); secs(0.8);
    clean(); P.x = 600; P.y = G.FLOOR - 160; P.onGround = false; P.vy = -100; down('attack'); step(4); down('dash'); step(2); say(P.dashT > 0 && !P.roll, 'in the air it is still a dash'); up('dash'); up('attack'); secs(0.8);
    clean(); P.x = 600; P.y = G.FLOOR; step(2); down('dash'); step(2); say(P.dashT > 0 && !P.roll && P.dashT <= C.DASH_T, 'with no draw it is still a dash'); up('dash'); secs(0.8);
    // let go mid-dash
    clean(); P.x = 300; down('attack'); secs(0.8); down('dash'); step(3); up('attack'); step(3);
    say(P.dashT > 0 && P.kyu && !G.shots.length, 'let go in a dash, it waits'); secs(0.36); say(!P.kyu && G.shots.some((s) => s.yumi && !s.tap), '...and is loosed after it'); up('dash');
    // being hit
    clean(); P.x = 300; down('attack'); secs(0.8); G.debug.god = false; P.inv = 0; P.iframes = 0; P.tryHit(1, P.x + 50, {}); step(2); G.debug.god = true;
    say(!P.kyu, 'being hit loses the draw'); up('attack'); secs(1);
    // the air: she falls as she would
    clean(); P.x = 300; P.y = G.FLOOR - 220; P.onGround = false; P.vy = 0; down('attack'); secs(0.6); say(P.onGround && !!P.kyu, 'drawn in the air she falls normally, still drawing'); up('attack'); secs(0.5);
    // the boon
    const boon0 = G.boon; G.boon = (id) => (id === 'drift' ? 1 : boon0(id));
    clean(); P.x = 300; down('attack'); down('right'); secs(1); say(P.x > 350 && P.x < 450, 'Drifting Step: she creeps (' + Math.round(P.x - 300) + ' px in a second)'); up('attack'); up('right'); G.boon = boon0; secs(0.5);
    say(!!G.boonOpen({ id: 'drift' }), 'Drifting Step is offered with the yumi');
    // the enchantment
    clean(); P.x = 300; P.ember = 250; down('flare'); step(3); up('flare'); say(P.moon && Math.abs(P.ember - 150) < 1, 'Moonlit Arrow costs one Starlight');
    secs(0.3); down('flare'); step(3); up('flare'); say(Math.abs(P.ember - 150) < 1, 'it is not spent twice');
    down('attack'); step(4); up('attack'); step(4); say(P.moon && G.shots.some((s) => s.tap && !s.moon), 'a tap does not use it'); secs(0.6);
    clean(); down('attack'); secs(0.6); up('attack'); step(3); say(!P.moon && G.shots.some((s) => s.moon), 'the next drawn arrow does'); secs(1);
    clean(); P.ember = 250; down('attack'); secs(0.5); down('flare'); step(3); up('flare'); say(P.moon && !!P.kyu, 'it can be laid mid-draw'); up('attack'); secs(1);
    // swapping
    clean(); P.moon = true; P.swapCd = 0; P.swapForm(); say(P.hero.weapon === 'bow' && !P.moon, 'swapped: the bow has no enchantment');
    secs(4); P.swapForm(); say(P.moon && P.hero.weapon === 'yumi', 'back within 8 s: it is kept');
    P.swapForm(); secs(8.5); P.swapForm(); say(!P.moon, 'back after 8 s: it is gone');
    for (const [hero, k, v] of [['eos', 'sheath', 4], ['aster', 'heat', 5]]) {
      G.settings.hero = hero; G.run.hero = hero; G.settings.form = {}; start('knight');
      P[k] = v; P.swapForm(); const other = P[k]; secs(3); P.swapForm(); say(!other && P[k] === v, hero + ': ' + v + ' ' + (k === 'heat' ? 'Heat' : 'notches') + ' kept through a quick swap');
      P.swapForm(); start('knight'); say(!P.stash && !P[k], '...and nothing carries into the next fight');
    }
    G.settings.hero = 'lune'; G.run.hero = 'lune'; G.settings.form = { lune: true };
  }

  if (does('damage')) {
    for (const boss of ['knight', 'leviathan', 'assassin']) {
      start(boss);
      const t = place(100); note(boss + ': body ' + Math.round(t.hw * 2) + ' x ' + Math.round(t.hh * 2) + ' at ' + Math.round(t.cx) + ', ' + Math.round(t.cy));
      for (const hold of [0.05, 0.5, 1, 1.7]) {
        const row = [60, 300, 500, 800].map((d) => { G.boss.staggered = false; const r = shoot(hold, d); return d + ': ' + r.dmg + ' (' + r.n + '/' + r.max + ')'; });
        note('  held ' + hold + ' s   ' + row.join('   '));
      }
      P.moon = true; const r = shoot(1.7, 500); note('  moonlit, full, 500: ' + r.dmg + ' (' + r.n + '/' + r.max + '), Starlight ' + r.ember.toFixed(0));
    }
  }

  // (v3.5k) Steady Draw and Deep Quiver, the stronger full draw, and the arrow count by the Starlight bar
  if (does('v35k')) {
    start('knight');
    const boon0 = G.boon, own = {};
    G.boon = (id) => (id in own ? own[id] : boon0(id));
    const drawTime = () => { clean(); P.x = 300; down('attack'); let t = 0; while (t < 3 && !(P.kyu && P.kyu.t >= C.KY_FULL)) { step(); t += D; } up('attack'); secs(0.6); return t; };
    const times = {};
    for (const [k, b] of [['none', {}], ['steady', { steady: 1 }], ['deepq', { deepq: 1 }], ['both', { steady: 1, deepq: 1 }], ['both + 2 Quick Hands', { steady: 1, deepq: 1, quick: 2 }]]) { for (const z in own) delete own[z]; Object.assign(own, b); times[k] = drawTime(); }
    note('full draw: ' + Object.keys(times).map((k) => k + ' ' + times[k].toFixed(2) + ' s').join(', '));
    say(Math.abs(times.none - 1.4) < 0.02 && Math.abs(times.steady - 0.98) < 0.02 && Math.abs(times.deepq - 1.12) < 0.02 && Math.abs(times.both - 0.784) < 0.02, 'draw times: 1.4, 0.98 with Steady Draw, 1.12 with Deep Quiver, 0.78 with both');
    for (const z in own) delete own[z];
    say(!!G.boonOpen(G.boonDef('steady')) && !!G.boonOpen(G.boonDef('deepq')), 'both are offered with the yumi open');
    const f = shoot(1.7, 500); G.boss.staggered = false; const h = shoot(1.0, 500);
    note('stagger: full ' + f.poise.toFixed(0) + ', held 1 s ' + h.poise.toFixed(0) + ' (of ' + G.boss.poiseMax.toFixed(0) + ')');
    const caps = [[{}, 12], [{ deepq: 1 }, 16], [{ quiver: 1 }, 20], [{ quiver: 1, deepq: 1 }, 24]].map(([b, n]) => { for (const z in own) delete own[z]; Object.assign(own, b); return P.stuckCap() === n; });
    say(caps.every(Boolean), 'arrows that can stay in: 12, 16 with Deep Quiver, 20 with Full Quiver, 24 with both');
    for (const z in own) delete own[z];
    // the counter, with the bow
    G.settings.form = { lune: false }; start('knight');
    const ar = document.getElementById('arrows'), hud = () => G.ui.update(0); // (the display is brought up to date once a frame drawn, not by these steps)
    hud();
    say(ar.classList.contains('off'), 'the count is hidden with no arrows in');
    clean(); place(300); down('attack'); secs(2.5); up('attack'); secs(0.3); hud();
    const n = P.stuckN();
    say(n > 0 && !ar.classList.contains('off') && ar.textContent === n + '/' + P.stuckCap(), 'with ' + n + ' in, it reads ' + JSON.stringify(ar.textContent));
    down('attack'); secs(5); up('attack'); secs(0.1); hud();
    say(P.stuckN() === 12 && ar.classList.contains('full'), 'at the cap it is lit (' + ar.textContent + ')');
    secs(C.STUCK_LIFE + 1); hud();
    say(ar.classList.contains('off'), 'when they fall out it is hidden again');
    G.boon = boon0; G.settings.form = { lune: true };
  }

  if (does('once')) {
    start('knight');
    const r = shoot(1.7, 500), full = r;
    say(r.n > 3 && r.hits === 1, 'a full arrow: ' + (r.n + 1) + ' hits of damage, counted as ' + r.hits);
    say(Math.abs(r.ember - C.KY_GAIN[1]) < 1, 'Starlight once (' + r.ember.toFixed(1) + ')');
    note('stagger from it: ' + full.poise.toFixed(1) + ' of ' + G.boss.poiseMax + (full.staggered ? ' (staggered)' : ''));
    P.moon = true; const m = shoot(1.7, 500); say(m.ember < 1, 'a moonlit arrow earns no Starlight (' + m.ember.toFixed(1) + ')');
    // a guard put up once it is already in is not set off
    const B = G.boss, was = B.blocked; let asked = 0, inside = 0;
    B.blocked = (t, info) => { asked++; if (info.inside) inside++; return false; };
    const a = shoot(1.7, 500); say(a.n > 3 && asked === 1 && inside === 0, 'a guard is asked once, as it goes in (' + asked + ')');
    B.blocked = () => true; const b = shoot(1.7, 500); say(b.dmg === 0 && b.n === 0, 'guarded on the way in, it does nothing inside either'); B.blocked = was;
    const k = G.run.source; say(k({ tick: true, src: 'Finishers' }) === 'Finishers' && k({ tick: true }) === 'Embers', 'the recap counts its ticks as hers, and embers as embers');
  }

  if (does('text')) {
    const f = G.formed(G.HEROES.find((z) => z.id === 'lune')), b = G.boonDef('drift');
    note([f.formName, f.specialName, f.blurb, ...f.lines, f.how.attack, f.how.dash, f.how.special, b.name, b.desc].join(' | '));
  }

  if (q.get('shot')) {
    start(q.get('boss') || 'knight');
    const cw = 480, ch = 300, shots = [], cv = document.querySelector('canvas');
    const snap = (name, cx, cy, zoom) => {
      G.render();
      const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const k = cv.width / G.W, w = cw / (zoom || 1.6), h = ch / (zoom || 1.6);
      c.getContext('2d').drawImage(cv, (cx - G.cam.x - w / 2) * k, (cy - h / 2) * k, w * k, h * k, 0, 0, cw, ch);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = '14px sans-serif'; x.fillText(name, 8, 18); shots.push(c);
    };
    G.settings.numbers = true;
    if (q.get('shot') === 'roll') {
      const dir = q.get('dir') || 'right';
      clean(); pin = null; P.x = 560; P.y = G.FLOOR; P.facing = 1; down('attack'); secs(1.5);
      const near = (n) => snap(n, P.x + 10, P.y - 34, 3.4);
      near('drawn'); down(dir); down('dash'); step(); up('dash');
      for (let i = 1; i <= 11; i++) { step(2); G.render(); step(2); near(P.dashT > 0 ? Math.round(100 * P.roll.t / C.ROLL_T) + '%' : 'after'); }
      const on = (n) => { for (let j = 0; j < n; j += 2) { step(2); G.render(); } };
      on(6); near('after'); on(10); near('after'); on(16); near('after'); up(dir); on(10); near('drawn again');
    } else if (q.get('shot') === 'kneel') {
      const near = (n) => snap(n, P.x + 14, P.y - 24, 4.4);
      clean(); place(430); secs(2); near('standing'); down('attack');
      secs(0.3); near('0.3 s'); secs(0.2); near('0.5 s'); secs(0.5); near('1.0 s'); secs(0.6); near('full'); up('attack'); step(5); near('loosed'); secs(0.32); near('held'); secs(0.35); near('rising');
    } else {
    clean(); place(430); secs(0.4); snap('rest', P.x + 30, P.y - 50, 2.6); down('right'); secs(0.35); snap('run', P.x + 30, P.y - 50, 2.6); up('right'); secs(0.4); down('jump'); secs(0.15); snap('jump', P.x + 30, P.y - 50, 2.6); up('jump'); secs(0.8); down('dash'); secs(0.07); snap('dash', P.x + 10, P.y - 50, 2.6); up('dash'); secs(0.8); place(430);
    down('attack');
    let at = 0;
    for (const t of [0.15, 0.3, 0.5, 0.8, 1.75]) { secs(t - at); at = t; snap('draw ' + t, P.x + 30, P.y - 50, 2.6); }
    up('attack'); step(2); snap('loosed', P.x + 60, P.y - 50, 2.4);
    let t = 0, n = 0;
    while (t < 2 && n < 4) { step(); t += D; const s = G.shots.find((z) => z.yumi); if (!s) break; if (s.n >= [1, 4, 7, 10][n]) { snap('inside, tick ' + s.n, s.x, s.y, 1.6); n++; } }
    while (t < 2) { step(); t += D; const s = G.shots.find((z) => z.yumi); if (!s || (s.n && !s.was)) { step(3); snap('out the far side', s ? s.x - 60 : P.x, P.y - 50, 1.4); break; } }
    secs(0.3); snap('held pose', P.x + 30, P.y - 50, 2.6); secs(1.5);
    clean(); place(430); P.moon = true; secs(0.2); snap('enchanted', P.x + 30, P.y - 50, 2.6);
    down('attack'); secs(1.75); snap('enchanted, full', P.x + 30, P.y - 50, 2.6); up('attack'); t = 0;
    while (t < 2) { step(); t += D; const s = G.shots.find((z) => z.yumi); if (s && s.n >= 6) { snap('moonlit, inside', s.x, s.y, 1.6); break; } }
    secs(2); clean(); place(430); down('attack'); down('up'); secs(1.2); snap('aimed up', P.x, P.y - 60, 3); up('up'); secs(0.2); down('dash'); step(8); snap('dash, drawn', P.x, P.y - 50, 3); up('attack'); up('dash');
    }
    const cols = 4, sheet = document.createElement('canvas'); sheet.width = cols * cw; sheet.height = Math.ceil(shots.length / cols) * ch;
    shots.forEach((c, i) => sheet.getContext('2d').drawImage(c, (i % cols) * cw, Math.floor(i / cols) * ch));
    document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#000;overflow:hidden';
    sheet.style.cssText = 'display:block;position:static;width:' + sheet.width + 'px;height:' + sheet.height + 'px'; document.body.appendChild(sheet);
    note('sheet ' + sheet.width + ' x ' + sheet.height);
  }
  console.log('CHECK done');
};
