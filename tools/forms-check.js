// Solfall - checks and stills of the second weapons' build-ups (v3.4b on), for tools/run-page.html?js=forms-check.js
// (run it in a throwaway browser profile: it writes settings). Lune's are in kyudo-check.js.
//   part=vesper|aster|eos     the rules, by real button presses (part=text: their words)
//   part=switch             the boons for changing weapon (v3.4e); part=swfight&hero=X&skin=0|1: a fight with them, to compare
//   part=crowns             the Switch slot, its offering, two crowns, three duos, the keys and saved runs (v3.4g, h)
//   shot=switch             stills of them
//   shot=pass               the four Switch boons on their way to the foe, and the two crowns' bars
//   shot=motion&move=chop|sweep|rise|up|down|held|held2|reck0|reck1|reck2|miss   one of Eos's moves, frame by frame (every=2: steps between)
//   shot=vesper|aster|eos     a contact sheet (add skins&skin=1 for the corrupted one)
window.PAGE = async function (q) {
  'use strict';
  const D = 1 / 120, I = G.input, P = G.player, C = G.PLAYER, part = q.get('part') || (q.get('shot') ? '' : 'all'), does = (p) => part === 'all' || part === p;
  const say = (ok, t) => console.log('CHECK ' + (ok ? 'ok   ' : 'FAIL ') + t), note = (t) => console.log('NOTE  ' + t);
  G.formOpen = () => true;
  G.debug.freeze = true; G.debug.forceAttack = 'none';
  let pin = null, draw = false;
  const step = (n) => { for (let i = 0; i < (n || 1); i++) { if (pin != null && G.boss.body) { G.boss.body.x = pin; G.boss.body.vx = 0; } G.step(D); for (const k in I.pressed) I.pressed[k] = false; if (draw && i % 2) G.render(); } };
  const secs = (t) => step(Math.round(t / D));
  const down = (k) => { I.down[k] = true; I.pressed[k] = true; }, up = (k) => { I.down[k] = false; };
  const tap = (k, n) => { down(k); step(n || 2); up(k); };
  const start = (hero, boss) => {
    for (const k in I.down) I.down[k] = false;
    pin = null; I.aim.attack = false; I.aim.flare = false;
    G.settings.hero = hero; G.run.hero = hero; G.settings.form = { [hero]: true };
    if (q.get('look')) { G.mastery.unlocked = (h) => G.mastery.looks(h).filter(Boolean); G.mastery.wear(hero, G.mastery.looks(hero)[Number(q.get('look'))]); } else if (q.get('skin')) G.mastery.wear(hero, G.VIGIL_COSTUME[hero]);
    G.settings.difficulty = 1; G.seed(5); G.startPractice(1, boss || 'knight');
    let t = 0; while (t < 25 && (!G.boss.active || G.boss.invuln || !G.playerControl())) { step(); t += D; }
    G.debug.god = true;
    if (G.boss.body) pin = 640;
    step(2); clean();
  };
  const clean = () => {
    G.shots.length = 0; Object.assign(P, { atk: null, cast: null, recov: null, rush: null, cross: null, xgo: null, punch: null, debt: null, reck: null, atkCd: 0, atkBuf: 0, flareBuf: 0, combo: -1, comboT: 0, stun: 0, inv: 0, riposteT: 0, dashT: 0, dashCd: 0, sinceDash: 9, ember: 300, vx: 0, vy: 0, stats: Object.assign(P.stats, { dmg: 0 }) });
    G.boss.hp = G.boss.maxHp; G.boss.poise = 0; G.boss.staggered = false;
    for (const k in I.down) I.down[k] = false;
  };
  const body = () => G.boss.targets().find((t) => t.kind === 'body' || t.kind === 'core');
  // stand on a side of the foe, in reach, facing it
  const stand = (side, gap) => { const t = body(); P.x = t.cx + side * (t.hw + (gap == null ? 26 : gap)); P.y = G.FLOOR; P.vx = P.vy = 0; P.onGround = true; P.plat = null; P.facing = -side; step(1); P.facing = -side; };
  const hit = (dir) => { P.atkCd = 0; P.sinceDash = 9; if (dir) I.down[dir] = true; const d0 = P.stats.dmg; tap('attack'); secs(0.3); if (dir) up(dir); return P.stats.dmg - d0; };

  if (does('text')) for (const id of ['vesper', 'aster', 'eos']) { const g = G.FORMS[id]; note([g.formName, g.specialName, g.blurb, ...g.lines, ...Object.values(G.FORMS[id].how)].join(' | ')); }
  if (does('vesper')) {
    start('vesper');
    say(P.hero.weapon === 'twin', 'Vesper holds the twin blades');
    stand(-1); hit(); hit(); hit(); say(P.cross && P.cross.n === 0 && P.cross.side === -1, 'cuts from one side alone make no X');
    stand(1); say(P.cross.n === 0, 'changing sides without a cut does nothing'); hit(); say(P.cross.n === 1 && P.cross.side === 0, 'a cut from the other side closes it: an X');
    hit(); say(P.cross.n === 1 && P.cross.side === 1, 'the next cut there opens the next half'); stand(-1); hit(); say(P.cross.n === 2, 'a second X');
    hit(); stand(1); hit(); say(P.cross.n === 3, 'a third'); hit(); stand(-1); hit(); say(P.cross.n === 3, 'and no more than three');
    // a miss keeps them
    stand(-1, 120); P.facing = -1; I.down.left = true; tap('flare'); up('left'); secs(1.2); say(P.cross && P.cross.n === 3, 'Crossing Stars thrown away from the foe keeps them');
    // a guard keeps them
    const B = G.boss, was = B.blocked; B.blocked = () => true; stand(-1, 120); tap('flare'); secs(0.6); say(P.cross && P.cross.n === 3, 'crescents that are guarded keep them'); B.blocked = was; clean();
    for (const n of [0, 1, 2, 3]) {
      clean(); stand(-1, 100); if (n) P.cross = { id: body().id, side: 0, open: 0, n, t: 8, pop: 0 };
      let sp = 0; const hit0 = G.sets.hit; G.sets.hit = function (k) { if (k === 'special') sp++; return hit0.apply(this, arguments); };
      const e = P.ember; tap('flare'); secs(1.4); G.sets.hit = hit0;
      note('Crossing Stars with ' + n + ': ' + P.stats.dmg + ' damage, Starlight ' + (P.ember - e) + ', told the special boons ' + sp + ' times'); say(!P.cross && !P.xgo && sp > 0, 'with ' + n + ', all spent, and it counts as the special');
    }
    // time
    clean(); stand(-1); hit(); secs(C.CROSS_T); say(P.cross && P.cross.side === 0, 'an open half fades after ' + C.CROSS_T + ' s'); stand(1); hit(); say(P.cross.n === 0, '...and can no longer be closed');
    clean(); P.cross = { id: 'body', side: 0, open: 0, n: 2, t: C.CROSS_KEEP, pop: 0 }; secs(C.CROSS_KEEP + 0.1); say(!P.cross, 'X marks fade ' + C.CROSS_KEEP + ' s after the last cut');
    // a dash through, alone
    clean(); stand(-1); hit(); stand(-1, 30); I.down.right = true; tap('dash'); secs(0.4); up('right'); say(P.x > body().cx && P.cross.n === 0, 'a dash through the foe closes nothing by itself');
    // swapping
    clean(); P.cross = { id: 'body', side: 0, open: 0, n: 2, t: 8, pop: 0 }; P.swapCd = 0; P.swapForm(); const gone = !P.cross; secs(3); P.swapForm(); say(gone && P.cross && P.cross.n === 2, 'kept through a quick swap');
    P.swapForm(); start('vesper'); say(!P.cross && !P.stash, 'nothing carries into the next fight');
    // a foe that is down is not finished by an X
    clean(); P.xgo = { id: 'body', n: 3, i: 0, t: 0.05 }; G.boss.toppled = true; step(20); say(!P.xgo && !G.boss.dead, 'X marks do not finish a toppled foe'); G.boss.toppled = false;
    start('vesper', 'warden'); clean(); P.cross = { id: 'nothing', side: 0, open: 0, n: 3, t: 8, pop: 0 }; P.xgo = { id: 'nothing', n: 3, i: 0, t: 0.05 }; P.cross = null; secs(0.8); say(!P.xgo && P.stats.dmg > 0, 'a part that is gone: they go off on another (' + P.stats.dmg + ')'); G.render();
  }

  if (does('aster')) {
    start('aster');
    say(P.hero.weapon === 'gauntlet', 'Aster wears the gauntlets');
    stand(-1); tap('attack'); secs(0.3); say(P.punch && P.punch.list.join() === 'side' && P.fistKind() === 'plain', 'one punch landed is lit');
    const none = P.punch.list.length; stand(-1, 300); hit(); say(P.punch.list.length === none, 'a punch that misses is not');
    stand(-1); hit(); hit(); say(P.punch.list.length === 3 && P.fistKind() === 'side', 'three forward: a lunge');
    hit('up'); say(P.punch.list.join() === 'side,side,up' && P.fistKind() === 'side', 'the oldest goes as a new one lands (' + P.punch.list.join() + ')');
    hit('up'); say(P.fistKind() === 'up', 'two up: an uppercut (' + P.punch.list.join() + ')');
    // down, from the air onto it
    const onto = () => { const t = body(); P.x = t.cx; P.y = t.cy - t.hh - 40; P.vy = 60; P.onGround = false; P.atkCd = 0; I.down.down = true; tap('attack'); secs(0.25); up('down'); };
    onto(); say(P.punch.list[2] === 'down' && P.fistKind() === (P.punch.list[0] === 'side' ? 'all' : 'up'), 'a punch down onto it is lit (' + P.punch.list.join() + ': ' + P.fistKind() + ')');
    onto(); say(P.fistKind() === 'down', 'two down: a slam (' + P.punch.list.join() + ')');
    const KIND = { plain: ['side'], side: ['side', 'side', 'up'], up: ['up', 'up', 'side'], down: ['down', 'down', 'up'], all: ['side', 'down', 'up'] };
    for (const boss of ['knight', 'leviathan']) {
      start('aster', boss);
      for (const k in KIND) {
        clean(); stand(-1, k === 'side' ? 120 : 30); P.punch = { list: KIND[k].slice(), t: 7, pop: 0 };
        const x = P.x; let top = P.y, t = 0, sp = new Set(), ifr = 0; const hit0 = G.sets.hit; G.sets.hit = function (kk, tt, hx, hy, tok) { if (kk === 'special') sp.add(tok); return hit0.apply(this, arguments); };
        tap('flare'); while (t < 1.6) { step(); t += D; top = Math.min(top, P.y); if (P.rush && P.iframes > 0) ifr++; }
        G.sets.hit = hit0;
        note(boss + ', ' + k + ': ' + P.stats.dmg + ' damage, moved ' + Math.round(P.x - x) + ', rose ' + Math.round(G.FLOOR - top) + ', stagger ' + Math.round(G.boss.poise));
        say(!P.rush && P.onGround && sp.size === 1 && !ifr && (k === 'plain' ? !!P.punch : !P.punch), k + ': lands, ends, counts as one special, no moment of safety' + (k === 'plain' ? ', and keeps what is lit' : ', and spends what is lit'));
      }
    }
    start('aster');
    // out of it: a dash, a blow
    clean(); stand(-1, 200); P.punch = { list: KIND.all.slice(), t: 7, pop: 0 }; tap('flare'); secs(0.12); const on = !!P.rush; I.down.left = true; tap('dash'); up('left'); say(on && !P.rush && P.dashT > 0, 'a dash breaks out of it'); secs(1);
    clean(); stand(-1, 200); P.punch = { list: KIND.all.slice(), t: 7, pop: 0 }; tap('flare'); secs(0.12); G.debug.god = false; P.inv = 0; P.iframes = 0; const r0 = !!P.rush; P.tryHit(1, P.x + 40, {}); step(2); G.debug.god = true; say(r0 && !P.rush, 'being hit ends it'); secs(1.5); P.hp = P.maxHp;
    // in the air, by the walls, on a platform, off the floor
    for (const k of ['side', 'up', 'down', 'all']) for (const x of [G.WALL_L + 20, G.WALL_R - 20]) for (const y of [0, 200]) {
      clean(); P.x = x; P.y = G.FLOOR - y; P.vy = 0; P.onGround = !y; P.facing = x < 640 ? -1 : 1; P.punch = { list: KIND[k].slice(), t: 7, pop: 0 }; step(1); tap('flare'); secs(2.2);
      if (P.rush || !P.onGround || P.x < G.WALL_L || P.x > G.WALL_R || P.y !== G.FLOOR) say(false, k + ' by the wall at ' + x + ', ' + y + ' up: ended at ' + Math.round(P.x) + ',' + Math.round(P.y) + ' rush ' + !!P.rush);
    }
    say(true, 'all four kinds, by both walls, from the floor and the air: none is left stuck (or a FAIL is above)');
    clean(); P.punch = { list: ['side', 'up'], t: C.PUNCH_T, pop: 0 }; secs(C.PUNCH_T + 0.1); say(!P.punch, 'they go out ' + C.PUNCH_T + ' s after the last');
    clean(); P.punch = { list: ['side', 'up', 'down'], t: 7, pop: 0 }; P.swapCd = 0; P.swapForm(); const gone = !P.punch; secs(3); P.swapForm(); say(gone && P.fistKind() === 'all', 'kept through a quick swap');
  }

  if (does('eos')) {
    start('eos');
    say(P.hero.weapon === 'greatsword' && P.hero.special === 'reckon', 'Eos holds the greatsword');
    const real = { name: 'a blow' };
    // a blow in a wind-up that is under way; the foe itself never acts, so only these reach him
    const blow = (n) => { P.inv = 0; P.iframes = 0; return P.tryHit(n || 1, P.x + 40, {}); };
    const wind = (gap) => { P.atkCd = 0; P.atk = null; stand(-1, gap); tap('attack'); secs(0.1); return P.atk && !P.atk.swung; };
    const fresh = () => { secs(0.6); clean(); // (the stop a blow makes swallows a press)
      G.debug.god = false; P.hp = P.maxHp; P.inv = 0; P.iframes = 0; P.dead = false; };
    fresh(); let up0 = wind(), hp = P.hp, hits = P.stats.hits, r = blow();
    say(up0 && r === false && P.hp === hp && P.debt && P.debt.list.length === 1 && P.stats.hits === hits + 1 && !!P.atk && P.stun <= 0, 'a blow in a wind-up is held: no health lost, the swing goes on, and it counts as a hit');
    secs(0.4); say(P.stats.dmg > 0, '...and the swing lands (' + P.stats.dmg + ')');
    secs(0.6); const t1 = P.debt.t; wind(); blow(2); say(P.debt.list.join() === '1,2' && P.debt.t < t1, 'a second is held, and the time does not start again');
    secs(0.7); hp = P.hp; wind(); r = blow(); say(r === true && P.hp === hp - 1 && P.debt && P.debt.list.length === 2 && !P.atk, 'a third is an ordinary blow, and both are still owed');
    // once the blade moves
    fresh(); wind(); while (P.atk && !P.atk.swung) step(); hp = P.hp; r = blow(); say(r === true && P.hp === hp - 1 && !P.debt, 'once the blade moves, a blow is an ordinary one');
    fresh(); stand(-1); hp = P.hp; blow(); say(P.hp === hp - 1 && !P.debt, 'and so is one while he is doing nothing');
    // the time
    fresh(); P.hp = P.maxHp; wind(300); blow(1); hp = P.hp; secs(C.OWE_T - 0.3); const before = P.hp; secs(0.6); say(before === hp && P.hp === hp - 1 && !P.debt, 'due ' + C.OWE_T + ' s after the first (health ' + [hp, before, P.hp] + ', owed ' + JSON.stringify(P.debt) + ')');
    // Reckoning
    for (const n of [0, 1, 2]) {
      fresh(); stand(-1); const list = n === 2 ? [1, 1] : n ? [1] : []; if (n) P.debt = { list, t: 5, pop: 0, last: null };
      const sp = new Set(); const hit0 = G.sets.hit; G.sets.hit = function (k, tt, x, y, tok) { if (k === 'special') sp.add(tok); return hit0.apply(this, arguments); };
      const e = P.ember; hp = P.hp; tap('flare'); secs(2.2); G.sets.hit = hit0;
      note('Reckoning with ' + n + ': ' + P.stats.dmg + ' damage, Starlight ' + Math.round(P.ember - e) + ', stagger ' + Math.round(G.boss.poise));
      say(!P.debt && !P.reck && P.hp === hp && P.stats.dmg >= C.RECK_DMG[0] + n * C.RECK_DMG[1] && sp.size === 1 && Math.round(e - P.ember) === C.SEG, 'it lands: nothing is owed, one special, one Starlight (' + [JSON.stringify(P.debt), !!P.reck, hp, P.hp, sp.size, Math.round(e - P.ember)] + ')');
    }
    fresh(); stand(-1, 400); P.debt = { list: [1, 1], t: 5, pop: 0, last: null }; hp = P.hp; tap('flare'); secs(1); say(P.hp === hp - 2 && !P.debt && !P.reck, 'it misses: both are paid at once');
    fresh(); stand(-1, 400); hp = P.hp; tap('flare'); secs(1.3); say(P.hp === hp && !P.reck, 'missing with nothing owed costs no health');
    const B = G.boss, was = B.blocked;
    fresh(); stand(-1); P.debt = { list: [1], t: 5, pop: 0, last: null }; hp = P.hp; B.blocked = () => true; tap('flare'); secs(1); B.blocked = was; say(P.hp === hp - 1 && !P.debt, 'guarded is a miss');
    fresh(); stand(-1, 300); P.debt = { list: [1], t: 0.2, pop: 0, last: null }; hp = P.hp; tap('flare'); secs(0.45); say(P.hp === hp && P.debt && P.reck, 'the time waits while a Reckoning is under way');
    // broken off
    fresh(); stand(-1, 300); P.debt = { list: [1], t: 5, pop: 0, last: null }; let e0 = P.ember; hp = P.hp; tap('flare'); secs(0.15); I.down.left = true; tap('dash'); up('left'); step(3); say(!P.reck && Math.round(P.ember) === Math.round(e0) && P.debt && P.hp === hp && P.dashT > 0, 'a dash out of its wind-up: the Starlight comes back and it is still owed');
    secs(1); fresh(); stand(-1, 300); e0 = P.ember; tap('flare'); secs(0.15); r = blow(); say(r === false && P.reck && P.debt && P.debt.list.length === 1, 'its wind-up holds a blow too'); secs(1);
    fresh(); stand(-1, 300); P.debt = { list: [1, 1], t: 5, pop: 0, last: null }; e0 = P.ember; tap('flare'); secs(0.15); r = blow(); secs(0.4); say(r === true && !P.reck && Math.round(P.ember) === Math.round(e0) && P.debt, 'knocked out of it by a third: the Starlight comes back (' + [r, !!P.reck, P.ember, e0, !!P.debt] + ')'); secs(1);
    // committed
    fresh(); wind(300); I.down.left = true; tap('dash'); up('left'); say(P.dashT > 0 && !P.atk, 'he can dash out of a wind-up'); secs(1);
    fresh(); wind(300); while (!P.atk.swung) step(); let a = P.atk, out = false, jumped = false; while (P.atk === a && a.t < a.a1) { tap('dash'); tap('jump'); if (P.dashT > 0) out = true; if (!P.onGround) jumped = true; } say(!out && !jumped, 'but not dash or jump once the blade moves'); secs(1);
    // swapping, scenes, the foe down
    fresh(); P.debt = { list: [1], t: 3, pop: 0, last: null }; P.swapCd = 0; P.swapForm(); secs(0.5); say(P.debt && P.debt.t < 2.7 && P.hero.weapon !== 'greatsword', 'swapped away from, the time still runs'); hp = P.hp; secs(2.8); say(!P.debt && P.hp === hp - 1, '...and it is paid with the other weapon out'); P.swapCd = 0; P.swapForm();
    fresh(); P.debt = { list: [1], t: 3, pop: 0, last: null }; B.invuln = true; secs(1); say(P.debt && P.debt.t === 3, 'it waits while the foe cannot be hurt'); B.invuln = false;
    fresh(); P.debt = { list: [5, 5], t: 0.1, pop: 0, last: null }; B.toppled = true; secs(0.4); say(!P.debt && P.hp === P.maxHp && !P.dead, 'nothing is owed to a foe that is down'); B.toppled = false;
    // the end, and what stops it
    start('eos'); G.debug.god = false; P.dawnUsed = false; const b0 = G.boon; G.boon = (id) => id === 'dawn' ? 1 : b0(id); P.hp = 1; P.inv = 0; P.debt = { list: [1], t: 0.05, pop: 0, last: null }; secs(0.2); say(P.hp === 1 && P.dawnUsed && !P.dead, 'Second Dawn catches him when it is paid'); G.boon = b0;
    for (const id of ['second', 'patient']) { const sheathed = (b) => { G.settings.form = {}; const ok = G.boonOpen({ id: b }); G.settings.form = { eos: true }; return ok; }; say(G.boonOpen({ id }) && G.boonWeapon({ id }) !== '' && G.boonWeapon({ id }) !== P.hero.formName, id + ' is offered with the greatsword too, its card naming the other weapon (' + G.boonWeapon({ id }) + ')'); say(sheathed(id), id + ' still is with the sheathed blade'); }
    start('eos'); G.debug.god = false; P.hp = 1; P.inv = 0; P.debt = { list: [2], t: 0.05, pop: 0, last: { attack: 'x' } }; secs(0.2); say(P.dead && P.hp === 0, 'and it can end him'); G.render();
    start('eos'); say(!P.debt && !P.reck && !P.dead, 'nothing is owed in the next fight');
    // up, down, and by the walls
    for (const boss of ['knight', 'leviathan']) { start('eos', boss); clean(); G.debug.god = true; stand(-1, 20); let s0 = 0, t = 0; const c0 = P.stats.dmg; I.down.attack = true; while (t < 6) { if (!P.atk && P.atkCd <= 0.02) tap('attack'); step(); t += D; } up('attack'); note(boss + ': ' + Math.round((P.stats.dmg - c0) / 6) + ' damage a second standing still'); }
  }

  // ---- (v3.4e) changing weapon
  const give = (...ids) => { G.run.boons = {}; G.run.order = []; for (const id of ids) { G.run.boons[id] = 1; G.run.order.push(id); } };
  const swap = () => { P.swapCd = 0; tap('swap', 1); };
  // begin with the first weapon, or the second
  const begin = (hero, form, boss) => { start(hero, boss); if (!form) { P.swapCd = 0; P.swapForm(); } secs(0.6); clean(); Object.assign(P, { stash: null, ready: false, moon: false, heat: 0, sheath: 0, pin: null, fly: null }); P.sw = { open: 0, hand: 0, cd: 0, on: 0, used: -1, duet: null, rest: 0 }; G.stuck.length = 0; P.burst = null; };
  const SWS = ['swopen', 'swhand', 'swduet', 'swquick', 'swtrade', 'swlong', 'swcross', 'swforge', 'swthread', 'swsteel'];
  if (does('switch')) {
    // ---- who is offered them
    const open0 = G.formOpen, def = (id) => G.boonDef(id), rest0 = G.settings.form;
    G.run.reset(); G.run.hero = G.settings.hero = 'vesper'; G.settings.form = {};
    G.formOpen = () => false;
    let seen = 0; for (let i = 0; i < 400; i++) { G.run.rollOffer(); seen += G.run.offer.filter((b) => b.sw).length; G.run.offer = []; G.motes.rollStock(); seen += G.run.merch.boons.filter((id) => def(id).sw).length; }
    say(seen === 0 && SWS.every((id) => !G.boonOpen(def(id))), 'none is offered, on the road or by the merchant, before the second weapon is unlocked');
    G.formOpen = (id) => id === 'aster'; say(!G.boonOpen(def('swopen')), 'another hero having theirs does not count');
    G.run.hero = 'aster'; say(G.boonOpen(def('swopen')), '...and that hero is offered them');
    G.formOpen = () => true; G.run.hero = 'vesper';
    let most = 0, met = new Set(), wrong = 0;
    for (let i = 0; i < 3000; i++) { G.run.rollOffer(); const k = G.run.offer.filter((b) => b.sw); k.forEach((b) => { met.add(b.id); if (b.heroes && !b.heroes.includes('vesper')) wrong++; }); G.motes.rollStock(); most = Math.max(most, k.length + G.run.merch.boons.filter((id) => def(id).sw).length); }
    say(most === 1 && met.size === 11 && !wrong, 'unlocked: all eleven of hers turn up (four for the Switch slot), and one at most between an offering and its merchant (' + [most, met.size, wrong] + ')');
    for (const f of [{}, { vesper: true }]) { G.settings.form = f; say(G.boonOpen(def('split')), 'Split Lance (the sword\'s) is offered with ' + (f.vesper ? 'the twin blades' : 'the sword') + ' in hand'); }
    note('cards: ' + G.ui.boonTag(def('split')) + ' | ' + G.ui.boonTag(def('swopen')) + ' | ' + ((G.run.hero = 'lune'), G.ui.boonTag(def('drift'))) + ' | ' + G.ui.boonTag(def('wind')));
    G.formOpen = () => false; G.settings.form = {}; say(!G.boonOpen(def('drift')) && !G.ui.boonTag(def('quiver')).includes('·'), 'with nothing unlocked: no boons for the second weapon, and no weapon named on a card');
    { // what a corrupted boon is disguised as, on the road
      const cur = G.BOONS.concat(G.HEXES || []).find((b) => b.cursed) || { id: 'x', cursed: true };
      const roll = () => { let n = 0, all = 0; for (let i = 0; i < 400; i++) { G.run.offer = [Object.assign({}, cur, { from: null, cursed: true })]; G.rest.enter(); const m = G.rest.turn && G.rest.turn.mask; if (m) { all++; if (m.sw) n++; } } return [n, all]; };
      G.formOpen = () => false; G.run.hero = 'vesper'; const shut = roll(); G.formOpen = () => true; const free = roll();
      say(shut[0] === 0 && shut[1] === 400 && free[0] > 0, 'a corrupted boon is not disguised as a switching boon until they are unlocked (' + shut + ' locked, ' + free + ' unlocked)');
      G.run.offer = [];
    }
    G.formOpen = open0; G.settings.form = rest0;

    // ---- ready
    begin('vesper', true); give('swopen', 'swtrade'); stand(-1); P.ember = 100;
    hit(); hit(); say(!P.ready, 'light cuts do not make a change ready'); swap(); say(!P.sw.open && Math.round(P.ember) < 125, 'a change that is not ready gives nothing');
    begin('vesper', true); give('swopen', 'swtrade'); stand(-1); hit(); hit(); hit(); say(P.ready, 'a finisher does');
    secs(0.5); P.ember = 100; swap(); say(!P.ready && P.sw.open === 1 && Math.round(P.ember) === 125, 'a ready change: Opening Blow waits, and a quarter of a segment (' + Math.round(P.ember) + ')');
    secs(1.3); P.ember = 100; swap(); say(Math.round(P.ember) === 100, 'changing straight back gives nothing');
    begin('vesper', true); stand(-1); const base1 = hit(); begin('vesper', true); give('swopen'); P.sw.open = 1; stand(-1); const with1 = hit(), next = hit(); say(with1 === base1 + C.SW_OPEN && !P.sw.open, 'Opening Blow adds ' + (with1 - base1) + ' to one blow (the next dealt ' + next + ')');
    begin('vesper', true); give('swopen'); P.sw.open = 1; stand(-1, 300); hit(); say(P.sw.open === 1, 'a miss keeps it');

    // ---- Handover
    const cs = (boon) => { begin('vesper', true); give(...boon); stand(-1, 100); P.sw.hand = boon.length ? 4 : 0; tap('flare'); secs(1.2); return P.stats.dmg; };
    const c0 = cs([]), c1 = cs(['swhand']); say(Math.abs(c1 / c0 - C.SW_HAND[0]) < 0.04 && !P.sw.hand, 'Handover: ' + c0 + ' to ' + c1 + ', once');
    begin('vesper', true); give('swhand'); P.ready = true; P.cross = { id: 'body', side: 0, open: 0, n: 2, t: 8, pop: 0 }; swap(); const part = P.sw.hand; say(!part, 'not with a build-up short of full');
    const FULL = { vesper: [() => { P.pin = { id: null, ox: 0, oy: 0, wx: 300, wy: 500, ang: 0, t: 7, n: 5, cast: 1 }; }, () => { P.cross = { id: 'body', side: 0, open: 0, n: 3, t: 8, pop: 0 }; }],
      aster: [() => { P.heat = C.HEAT_MAX; }, () => { P.punch = { list: ['up', 'up', 'up'], t: 7, pop: 0 }; }],
      lune: [() => { const t = body(); for (let i = 0; i < 12; i++) G.stuck.push({ id: t.id, heavy: false, t: 0, life: 6, lx: 0, ly: 0, ang: 0, wob: 0, seed: i }); }, () => { P.moon = true; }],
      eos: [() => { P.sheath = C.SHEATH_COMBOS; }, () => { P.debt = { list: [1, 1], t: 5, pop: 0, last: null }; }] };
    for (const hero in FULL) for (const f of [0, 1]) { begin(hero, !!f); give('swhand'); FULL[hero][f](); P.ready = true; swap(); const on = P.sw.hand > 3.9; P.debt = null; P.sw.hand = 0; P.ready = true; FULL[hero][1 - f](); swap(); say(on && !P.sw.hand, hero + ', a full ' + (f ? 'second' : 'first') + ' weapon: Handover waits, and not again within ' + C.SW_HAND[2] + ' s'); P.debt = null; }
    begin('vesper', true); P.sw.hand = 4; secs(4.1); say(!P.sw.hand, 'it waits 4 s');
    begin('eos', true); give('swhand'); stand(-1, 300); P.sw.hand = 4; tap('flare'); secs(0.15); const went = !P.sw.hand; I.down.left = true; tap('dash'); up('left'); secs(0.1); say(went && P.sw.hand > 3, 'a Reckoning called off gives it back');

    // ---- Duet
    const fin = () => { stand(-1); P.combo = 1; P.comboT = 1; return hit(); };
    begin('vesper', true); give('swduet'); const a1 = fin(), a2 = fin(); say(P.sw.duet && Math.abs(a1 - a2) < 2, 'Duet: two finishers with one weapon are just that (' + a1 + ', ' + a2 + ')');
    secs(0.5); swap(); secs(0.3); const b1 = fin(); begin('vesper', false); const b0 = fin(); say(b1 === b0 + C.SW_DUET[0], 'one with each: ' + (b1 - b0) + ' more');
    begin('vesper', true); give('swduet'); fin(); secs(C.SW_DUET[1]); swap(); secs(0.3); const late = fin(); say(late === b0, 'too late: nothing more (' + late + ')');

    // ---- Quick Change
    begin('eos', true); stand(-1); tap('attack'); while (P.atk && !P.atk.met) step(); secs(0.3); swap(); say(P.hero.weapon === 'greatsword', 'without Quick Change, not during a swing');
    begin('eos', true); give('swquick'); stand(-1); tap('attack'); let early = false; { const a = P.atk; while (P.atk === a && a.t < a.a1 + 0.055) { swap(); if (P.hero.weapon !== 'greatsword') early = true; } } say(!early, 'with it, still not while the greatsword is committed'); secs(0.1); say(P.hero.weapon !== 'greatsword' && !P.atk, '...but right after, once it has landed');
    begin('vesper', true); give('swquick'); stand(-1); tap('attack'); swap(); secs(0.14); say(P.hero.weapon === 'sword', 'a switch pressed a moment before the blow lands comes as it does');
    begin('eos', true); give('swquick'); stand(-1, 300); tap('attack'); secs(0.52); const inIt = !!P.atk; swap(); say(inIt && P.hero.weapon === 'greatsword', 'not after a miss');
    begin('eos', true); give('swquick'); G.debug.god = false; stand(-1, 300); P.hp = P.maxHp; P.debt = { list: [1, 1], t: 5, pop: 0, last: null }; const h0 = P.hp; tap('flare'); for (let i = 0; i < 130; i++) { P.swapCd = 0; tap('swap', 1); } say(P.hp === h0 - 2 && !P.debt, 'a missed Reckoning is paid for, however hard switch is pressed'); G.debug.god = true; P.hp = P.maxHp;
    begin('aster', true); give('swquick'); stand(-1, 60); P.punch = { list: ['side', 'side', 'up'], t: 7, pop: 0 }; tap('flare'); let left = false; for (let i = 0; i < 40; i++) { swap(); if (P.rush && P.hero.weapon !== 'gauntlet') left = true; } say(!left, 'nor out of Meteor Fist');

    // ---- Long Memory, and what a change keeps
    for (const [b, T] of [[[], C.STASH_T], [['swlong'], C.SW_LONG]]) { begin('aster', false); give(...b); P.heat = 4; swap(); secs(T - 0.4); const held = !!P.stash; secs(0.6); say(held && !P.stash, 'a build-up is kept ' + T + ' s' + (b.length ? ' with Long Memory' : '')); }
    begin('vesper', true); P.xgo = { id: 'body', n: 3, i: 0, t: 0.3, cast: 1 }; swap(); P.stats.dmg = 0; secs(1.2); say(P.stats.dmg > 0, 'X marks already going off go on through a change (' + P.stats.dmg + ')');
    const shootThen = (sw) => { begin('lune', true); pin = 640; P.x = 250; P.facing = 1; down('attack'); secs(1.6); up('attack'); step(); let n = 0; while (!G.shots.some((z) => z.struck) && n++ < 200) step(); const at = G.hitstop; step(Math.ceil((at + 0.02) / D)); if (sw) swap(); secs(1.4); return P.stats.dmg; };
    const s0 = shootThen(false), s1 = shootThen(true); say(s0 === s1 && !P.ready && P.hero.weapon !== 'yumi', 'a drawn arrow in the foe bores on through a change (' + s0 + ', ' + s1 + '), and does not make the other weapon ready');
    begin('vesper', false); P.x = 250; P.facing = 1; tap('flare'); secs(0.14); const lance = () => !!P.pin || G.shots.some((z) => z.lance); { let n = 0; while (!lance() && n++ < 120) step(); } const flew = lance(); secs(0.6); swap(); say(flew && P.hero.weapon !== 'sword' && !lance(), 'a thrown lance is still let go (' + [flew, P.hero.weapon, lance(), !!P.cast, !!P.fly] + ')');

    // ---- the heroes' own
    begin('vesper', true); give('swcross'); P.cross = { id: body().id, side: 0, open: 0, n: 3, t: 3, pop: 0 }; P.pin = { id: body().id, ox: 0, oy: 0, wx: 0, wy: 0, ang: 0, t: 6, n: 2, cast: 1 };
    stand(-1); const pn = P.pin.n; hit(); const cutIt = P.pin.n === pn + 1; secs(0.3); swap(); const both = P.cross && P.cross.n === 3 && P.pin; stand(-1, 150); let toks = 0; const sh0 = G.sets.hit; G.sets.hit = function (k, t, x, y, tok) { if (k === 'special' && tok != null) toks++; return sh0.apply(this, arguments); };
    P.stats.dmg = 0; const em0 = P.ember; tap('flare'); secs(1.4); G.sets.hit = sh0; say(cutIt && both && !P.cross && !P.pin && P.stats.dmg >= 3 * C.CROSS_DMG + C.CROSS_FULL && !toks && P.ember >= em0, 'Crossed Stars: lance and X\'s stay, either weapon\'s cuts charge the lance, and the flight sets off all three (' + P.stats.dmg + '), as no special of its own');
    begin('vesper', true); P.cross = { id: body().id, side: 0, open: 0, n: 3, t: 3, pop: 0 }; P.pin = { id: null, ox: 0, oy: 0, wx: 300, wy: 500, ang: 0, t: 6, n: 2, cast: 1 }; swap(); say(!P.cross && !P.pin, 'without it neither stays out');
    for (const [list, heat] of [[['side'], 0], [['side', 'side', 'up'], C.FORGE_HEAT], [['side', 'down', 'up'], C.HEAT_MAX]]) { begin('aster', true); give('swforge'); stand(-1, 60); P.punch = { list: list.slice(), t: 7, pop: 0 }; tap('flare'); secs(1.8); swap(); say((P.heat || 0) === heat, 'Forge Fists, ' + list.join('/') + ': the maul has ' + P.heat + ' Heat'); }
    begin('aster', true); give('swforge'); stand(-1, 500); P.facing = -1; P.punch = { list: ['side', 'side', 'up'], t: 7, pop: 0 }; I.down.left = true; tap('flare'); up('left'); secs(1.5); swap(); say(!P.heat, 'a miss heats nothing');
    const thread = (b, secsHeld) => { begin('lune', false); give(...b); FULL.lune[0](); swap(); const n = P.stuckN(); P.x = 250; P.facing = 1; secs(0.4); down('attack'); secs(secsHeld); up('attack'); let sp = 0; const f0 = G.sets.hit; G.sets.hit = function (k, t, x, y, tok) { if (k === 'special' && tok != null) sp++; return f0.apply(this, arguments); }; P.stats.dmg = 0; secs(2.4); G.sets.hit = f0; return [n, P.stuckN(), P.stats.dmg, sp]; };
    const t0 = thread([], 1.6), tS = thread(['swthread'], 0.7), tF = thread(['swthread'], 1.6);
    say(t0[0] === 0 && tS[0] === 12 && tS[1] === 12, 'Moonthread: the arrows stay, and a short draw leaves them'); say(tF[0] === 12 && tF[1] === 0 && tF[2] > t0[2] && !tF[3], 'a full draw bursts all twelve (' + t0[2] + ' to ' + tF[2] + '), as no special of its own');
    begin('eos', true); give('swsteel'); stand(-1); P.debt = { list: [1, 2], t: 5, pop: 0, last: null }; tap('flare'); secs(2.4); swap(); say(P.sheath === 2 * C.STEEL_N, 'Paid in Steel: two cracks cleared, ' + P.sheath + ' notches');
    begin('eos', true); give('swsteel'); stand(-1, 400); P.debt = { list: [1], t: 5, pop: 0, last: null }; tap('flare'); secs(1.6); swap(); say(!P.sheath, 'none for a miss');

    // ---- a foe that is down, safety, and the next fight
    begin('vesper', true); give('swopen', 'swduet'); P.sw.open = 1; P.sw.duet = { form: false, t: 5 }; const B9 = G.boss, u9 = body(); B9.toppled = true; const d9 = P.stats.dmg; P.swapHit('finisher', u9, 600, 500); say(P.stats.dmg === d9 && !B9.dead, 'no extra blow touches a toppled foe'); B9.toppled = false;
    let safe = 0; for (const hero in FULL) { begin(hero, true); give(...SWS); FULL[hero][1](); P.ready = true; P.iframes = 0; P.inv = 0; swap(); if (P.iframes > 0 || P.inv > 0) safe++; P.debt = null; } say(!safe, 'no ready change, with every boon, gives a moment of safety');
    begin('vesper', true); P.sw.hand = 4; P.ready = true; start('vesper'); say(!P.sw.hand && !P.ready && !P.sw.duet, 'nothing carries into the next fight');
    give(); G.render();
  }

  // the same fight in and out of the skin, changing weapon all through it
  if (does('crowns')) {
    const A = { ember: ['emstrike', 'emspecial', 'emdash'], storm: ['stmend', 'stjump', 'stswitch'] }, R = G.run, gb = (...ids) => ids.forEach((id) => R.grant(G.boonDef(id)));
    const open0 = G.formOpen, names = (l) => l.map((d) => d.id || d).join();
    // ---- the slot, crowns and duos
    R.reset(); R.hero = 'vesper';
    G.formOpen = () => false; say(['emswitch', 'stswitch', 'tdswitch', 'glswitch'].every((id) => !G.boonOpen(G.boonDef(id))) && !R.swDue(), 'the Switch slot is closed without a second weapon');
    G.formOpen = () => true; say(['emswitch', 'stswitch', 'tdswitch', 'glswitch'].every((id) => G.boonOpen(G.boonDef(id))), '...and open with one');
    gb('emswitch', 'stswitch'); say(R.slots().switch === 'stswitch' && !G.boon('emswitch') && R.replaced.id === 'emswitch', 'one boon to the slot: the second replaces the first');
    R.reset(); R.hero = 'vesper'; gb(...A.storm); say(names(R.crownSets()) === 'storm' && R.crownSet() === 'storm', 'a Switch boon counts toward its crown');
    gb(...A.ember); say(names(R.crownSets()) === 'storm,ember' && R.crownSet() === 'storm', 'three and three: two crowns, the first opened first, and chosen');
    say(names(R.duos()) === 'heat' && G.boon('heat') === 1, 'and their duo');
    R.reset(); gb('emstrike', 'emspecial', 'stdash', 'stmend', 'tdjump', 'tdswitch'); say(R.duos().length === 3 && !R.crownSets().length && G.boon('heat') && G.boon('scald') && G.boon('conductor') && !G.boon('abyss'), 'two, two and two: three duos (' + names(R.duos()) + '), no crown');
    R.reset(); gb('emstrike', 'emspecial', 'emdash', 'stmend', 'stjump', 'tdswitch'); say(names(R.crownSets()) === 'ember' && names(R.duos()) === 'heat', 'three, two and one: a crown and a duo');
    // ---- what the cards say
    R.reset(); R.hero = 'vesper'; gb('emstrike', 'emspecial', 'emdash', 'stmend', 'stjump');
    const card = G.ui.setNote(G.boonDef('stswitch')); say(card.includes(G.SETS.storm.crown) && !card.includes('setswap'), 'the card for a second crown says it opens it, and that nothing is lost');
    gb('stswitch'); const card2 = G.ui.setNote(G.boonDef('tdswitch')); say(card2.includes(G.SETS.storm.crown) && card2.includes('setswap') && !card2.includes(G.SETS.ember.crown), 'replacing it says the second crown goes dark, not the first');
    // ---- the Switch offering
    const won = (n, f) => { R.reset(); R.hero = 'vesper'; G.practice = null; R.beaten = G.BOSS_IDS.slice(0, n); if (f) f(); return R.swDue(); };
    say(won(1) && !won(0) && !won(2) && !won(1, () => { R.daily = 'x'; }) && !won(1, () => { R.swPicked = true; }), 'it is due once, after the first trial, and not in a daily trial');
    const seen = new Set(); let three = true;
    for (let i = 0; i < 200; i++) { won(1); R.rollSwitch(); three = three && R.offer.length === 3 && new Set(R.offer.map((b) => b.id)).size === 3 && R.offer.every((b) => b.slot === 'switch'); R.offer.forEach((b) => seen.add(b.id)); }
    say(three && seen.size === 4 && R.swPicked, 'it holds three of the four, each time');
    won(1, () => { R.rollSwitch(); }); R.trial = 1; R.relic = 'ward'; G.toRest(); G.debug.freeze = false;
    const spot = () => G.run.offer.length, kind0 = R.offerKind, order0 = R.order.length;
    const takeOne = () => { const X = G.rest.places ? null : null; for (let x = 100; x < 3000; x += 10) { P.x = x; P.y = G.FLOOR; P.vx = 0; G.rest.update(1 / 60); if (G.rest.near && G.rest.near.id === 'boon') break; } const near = G.rest.near; down('heal'); G.rest.update(1 / 60); I.pressed.heal = false; up('heal'); return near && near.id === 'boon'; };
    const ok1 = takeOne(); say(kind0 === 'switch' && ok1 && R.order.length === order0 + 1 && G.boonDef(R.order[R.order.length - 1]).slot === 'switch', 'on the road a Switch boon is taken first');
    say(R.offerKind === 'boon' && spot() >= 3 && G.rest.snap().taken === -1, "and the road's own offering takes its place, nothing taken from it yet");
    const n1 = R.order.length; down('heal'); G.rest.update(1 / 60); I.pressed.heal = false; up('heal'); say(G.rest.near && G.rest.near.id === 'boon' && R.order.length === n1, 'a second press at once takes nothing');
    for (let i = 0; i < 60; i++) G.rest.update(1 / 60);
    if (G.rest.turn) G.rest.turn.done = true;
    takeOne(); say(R.order.length === n1 + 1 && G.rest.snap().taken >= 0, 'then one is taken from it as ever');
    G.debug.freeze = true;
    // ---- a saved run
    won(1, () => { gb(...A.ember, ...A.storm); R.crowns = { ember: 0.5, storm: 1 }; R.crownSel = 'storm'; });
    const snap = JSON.parse(JSON.stringify(R.snapshot())); R.reset(); R.restore(snap); say(R.crowns.ember === 0.5 && R.crowns.storm === 1 && R.crownSet() === 'storm', 'a saved run keeps both charges and the choice');
    const old = JSON.parse(JSON.stringify(snap)); delete old.crowns; delete old.crownSel; old.crown = 0.7; old.crownOf = 'ember'; R.reset(); R.restore(old); say(R.crowns.ember === 0.7 && !R.crowns.storm && R.crown === undefined, 'a save from before keeps its one charge');
    // ---- in a fight: each boon of the slot
    const fightWith = (hero, ...ids) => { start(hero, 'knight'); P.swapCd = 0; gb(...ids); P.reset(); G.sets.reset(); P.ember = 300; stand(-1, 60); };
    const sw = (ready) => { P.ready = ready; P.swapCd = 0; const d0 = P.stats.dmg, hp0 = G.boss.hp; tap('swap'); secs(0.6); return { st: G.sets.state(), lost: hp0 - G.boss.hp, d0 }; };
    for (const [id, what] of [['emswitch', (r) => r.st.embers === 2 || r.lost > 0], ['stswitch', (r) => r.lost === 24], ['tdswitch', (r) => r.st.soak === 2], ['glswitch', (r) => r.st.mark]]) {
      fightWith('vesper', id); if (id === 'glswitch') { G.sets.state().mark = false; G.sets.state().markT = 9; }
      const a = sw(false), idle = !a.st.embers && !a.st.soak && !a.lost && !(id === 'glswitch' && a.st.mark), inv0 = P.iframes;
      const b = sw(true); say(idle && what(b), G.boonDef(id).name + ': only a ready switch does it');
      say(P.iframes <= inv0 && !(P.inv > 0), '...and it protects no one');
    }
    for (const hero of ['aster', 'lune', 'eos']) { fightWith(hero, 'tdswitch'); const r = sw(true); say(r.st.soak === 2, hero + ' passes it too'); }
    fightWith('vesper', 'stswitch'); G.boss.toppled = true; const tp = G.boss.hp; P.ready = true; G.sets.switched(); secs(0.5); say(G.boss.hp === tp, 'nothing strikes a toppled foe'); G.boss.toppled = false;
    // ---- in a fight: two crowns
    fightWith('vesper', 'emstrike', 'emspecial', 'emdash', 'tdmend', 'tdjump', 'tdswitch');
    R.crowns = { ember: 1, tide: 1 }; say(R.crownSet() === 'ember', 'the first crown is chosen to begin with');
    tap('crownSwap'); say(R.crownSet() === 'tide' && R.crowns.ember === 1 && R.crowns.tide === 1, 'the key changes it, and spends nothing');
    tap('swap'); secs(0.4); say(R.crownSet() === 'tide' && R.crowns.ember === 1 && R.crowns.tide === 1, 'a change of weapon does not change it, or either charge');
    tap('crown'); secs(0.3); say(R.crowns.tide < 1 && R.crowns.ember === 1, 'using one spends only that one');
    secs(1); tap('crown'); say(R.crowns.ember === 1, 'one that is not full is not used, and the other is not used for it');
    tap('crownSwap'); say(R.crownSet() === 'ember', 'and back'); P.atk = null; P.stun = 0; tap('crown'); secs(0.2); say(R.crowns.ember < 1 && G.sets.state().pyreT > 0, 'the other is used in its turn');
    R.crowns = { ember: 0, tide: 0 }; G.sets.state().soak = 0; G.sets.state().embers = 4; G.sets.ember(1); secs(1.2); say(R.crowns.ember > 0 && !R.crowns.tide, "each is charged by its own set's work");
    P.stun = 1; tap('crownSwap'); say(R.crownSet() === 'tide', 'it can be changed while staggered'); P.stun = 0;
    fightWith('vesper', 'emstrike', 'emspecial', 'emdash'); R.crowns = { ember: 1 }; tap('crownSwap'); say(R.crownSet() === 'ember' && R.crowns.ember === 1, 'with one crown the key does nothing'); tap('crown'); say(R.crowns.ember < 1, '...and the use key uses it');
    fightWith('vesper', 'ststrike', 'stspecial', 'stdash', 'glmend', 'gljump', 'glswitch'); R.crowns = { storm: 1, gloam: 1 }; R.crownSel = 'storm';
    tap('crown'); secs(0.4); const left = G.sets.state().step && G.sets.state().step.n; tap('crownSwap'); tap('crown'); secs(0.2);
    say(left === 2 && R.crowns.gloam === 1 && (!G.sets.state().step || G.sets.state().step.n === 1), 'while Thunderstep is going, the use key streaks on and the other crown waits');
    // ---- the keys themselves
    const key = (t, code) => window.dispatchEvent(new KeyboardEvent(t, { code, bubbles: true, cancelable: true }));
    for (const k in I.pressed) I.pressed[k] = false;
    key('keydown', 'KeyR'); const r1 = I.pressed.crown && I.down.retry; key('keyup', 'KeyR'); key('keydown', 'KeyF'); const f1 = I.pressed.crownSwap && !I.down.crown; key('keyup', 'KeyF');
    say(r1 && f1 && !I.down.crown && !I.down.retry && !I.down.crownSwap, 'R uses a crown (and still skips ahead or tries again), F changes it');
    const keys0 = G.settings.keys; I.bind('crown', 'KeyB'); I.bind('crown', 'KeyR'); say(I.keys('retry').includes('R') && I.keys('crown')[0] === 'R', 'setting one to R does not take it from the other');
    I.bind('taunt', 'KeyR'); say(!I.keys('retry').includes('R') && !I.keys('crown').includes('R') && I.keys('retry').length > 0, 'setting anything else to R takes it from both, and neither is left without a key (' + I.keys('retry') + ')');
    I.resetKeys(); G.settings.keys = keys0; for (const k in I.pressed) I.pressed[k] = false;
    G.formOpen = open0; G.formOpen = () => true;
  }

  if (part === 'oldkeys') { // key bindings saved before v3.4h: the game loaded afresh with each (only ever in a throwaway profile; give headless Chrome --virtual-time-budget=60000, or it closes before the last two)
    const load = (keys) => new Promise((done) => {
      const st = G.store.load('settings', {}) || {}; st.keys = keys; G.store.save('settings', st);
      const f = document.createElement('iframe'); f.src = '/index.html'; f.style.cssText = 'position:fixed;width:320px;height:180px';
      f.onload = () => setTimeout(() => { const W = f.contentWindow.G.input, out = {}; for (const k of ['crown', 'crownSwap', 'retry', 'taunt', 'swap']) out[k] = W.keys(k).join('/'); f.remove(); done(out); }, 300);
      document.body.appendChild(f);
    });
    const base = { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], jump: ['Space'], attack: ['KeyJ'], dash: ['ShiftLeft'], flare: ['KeyL'], heal: ['KeyE'], ult: ['KeyQ'], crown: ['KeyF', 'KeyU'], item1: ['Digit1'], item2: ['Digit2'], item3: ['Digit3'], taunt: ['KeyT'], swap: ['KeyG'], pause: ['Escape'], moves: ['Tab'], retry: ['KeyR'], confirm: ['Enter'] };
    const t = async (what, o, want) => { const r = await load(Object.assign({}, base, o)); say(Object.keys(want).every((k) => r[k] === want[k]), 'saved keys, ' + what + ': ' + JSON.stringify(r)); };
    await t('the old defaults', {}, { crown: 'R/U', crownSwap: 'F', retry: 'R' });
    await t('crown on another key', { crown: ['KeyC'] }, { crown: 'C', crownSwap: 'F', retry: 'R' });
    await t('crown on F, flourish on R', { taunt: ['KeyR'], retry: ['KeyY'] }, { crown: 'U', crownSwap: 'F', taunt: 'R', retry: 'Y' });
    await t('only F for the crown, flourish on R', { crown: ['KeyF'], taunt: ['KeyR'], retry: ['KeyY'] }, { crown: 'U', crownSwap: 'F', taunt: 'R' });
    await t('crown on another key, flourish on F', { crown: ['KeyC'], taunt: ['KeyF'] }, { crown: 'C', crownSwap: 'B', taunt: 'F' });
  }

  if (part === 'swfight') {
    const hero = q.get('hero') || 'vesper';
    G.seed(77); G.t = 0; begin(hero, false); pin = null; give(...SWS); G.debug.forceAttack = ''; G.debug.god = false; G.seed(77);
    let sum = 0, n = 0, was = !!P.hero.form;
    for (let i = 0; i < 120 * 24 && !P.dead; i++) {
      const k = i % 720, set = (a, v) => { if (v && !I.down[a]) I.pressed[a] = true; I.down[a] = !!v; };
      P.hp = Math.max(P.hp, 3); if (i % 240 === 0) P.ember = 300;
      const right = G.boss.body.x > P.x;
      set('right', right && k % 200 < 120); set('left', !right && k % 200 < 120); set('attack', P.hero.weapon === 'yumi' ? k % 220 < 190 : k % 34 < 4); set('dash', k % 160 === 80); set('flare', k % 190 > 150 && k % 190 < 156); set('swap', k % 50 === 0);
      G.step(D); for (const a in I.pressed) I.pressed[a] = false; if (i % 6 === 0) G.render();
      if (was !== !!P.hero.form) { n++; was = !was; }
      if (i % 20 === 0) sum = (sum * 31 + Math.round(P.x * 10) + Math.round(P.y * 7) + Math.round(G.boss.hp) * 3 + P.hp) % 4294967291;
    }
    note('swfight ' + hero + ': sum ' + sum + ', ' + n + ' changes, ' + Math.round(G.boss.hp) + ' left');
  }

  if (q.get('shot') === 'pass') {
    draw = true;
    const cw = 480, ch = 300, shots = [], cv = document.querySelector('canvas');
    for (const id of ['emswitch', 'stswitch', 'tdswitch', 'glswitch']) {
      start('vesper', 'knight'); G.run.grant(G.boonDef(id)); P.reset(); G.sets.reset(); stand(-1, 150); if (id === 'glswitch') { G.sets.state().mark = false; G.sets.state().markT = 9; }
      P.fidget = null; P.ready = true; P.swapCd = 0; const t = body(); down('swap'); step(8); up('swap');
      for (let i = 0; i < 4; i++) {
        step(i ? 9 : 1); G.render();
        const c = document.createElement('canvas'); c.width = cw; c.height = ch;
        const k = cv.width / G.W, zoom = 1.15, w = cw / zoom, h = ch / zoom, x = c.getContext('2d');
        x.drawImage(cv, ((P.x + t.cx) / 2 - G.cam.x - w / 2) * k, (P.y - 80 - h / 2) * k, w * k, h * k, 0, 0, cw, ch);
        x.fillStyle = '#fff'; x.font = '14px sans-serif'; x.fillText(G.boonDef(id).name + ' ' + (G.sets.state().pass ? G.sets.state().pass.t.toFixed(2) : '-'), 8, 18); shots.push(c);
      }
    }
    const sheet = document.createElement('canvas'); sheet.width = cw * 4; sheet.height = ch * 4;
    shots.forEach((c, i) => sheet.getContext('2d').drawImage(c, (i % 4) * cw, Math.floor(i / 4) * ch));
    sheet.style.cssText = 'position:fixed;left:0;top:0;z-index:999999;width:1920px'; document.body.appendChild(sheet);
    note('sheet ' + sheet.width + ' x ' + sheet.height);
    return;
  }
  if (q.get('shot') === 'road') { // the Switch offering on the road, its card up; &keys=1: the Controls screen instead
    G.formOpen = () => true; G.settings.hero = 'vesper'; G.practice = null; G.debug.freeze = true;
    G.run.reset(); G.run.hero = 'vesper'; G.run.relic = 'ward'; G.run.trial = 1; G.run.beaten = ['knight'];
    for (const id of ['stmend', 'stjump']) G.run.grant(G.boonDef(id));
    G.run.rollSwitch(); G.run.offer = ['stswitch', 'emswitch', 'tdswitch'].map((id) => G.boonDef(id));
    G.toRest(); if (q.get('keys')) { G.ui.showKeys(); return; }
    for (let x = 100; x < 3000; x += 6) { P.x = x; P.y = G.FLOOR; P.vx = 0; G.rest.update(1 / 60); if (G.rest.near && G.rest.near.id === 'boon') break; }
    for (let i = 0; i < 90; i++) { G.rest.update(1 / 60); G.ui.update(1 / 60); }
    G.render(); note('road'); return;
  }
  if (q.get('shot') === 'bars') { // the two crowns' bars, as the screen shows them
    start('vesper', 'knight'); for (const id of ['emstrike', 'emspecial', 'emdash', 'stmend', 'stjump', 'stswitch']) G.run.grant(G.boonDef(id));
    P.reset(); G.sets.reset(); G.run.crowns = { ember: 1, storm: 0.6 }; G.run.crownSel = q.get('sel') || 'ember'; G.ui.buildRun(); step(4); G.ui.update(1 / 60); G.render(); note('bars');
    return;
  }
  if (q.get('shot')) {
    draw = true;
    const cw = 480, ch = 300, shots = [], cv = document.querySelector('canvas'), who = q.get('shot') === 'motion' ? 'eos' : q.get('shot');
    const snap = (name, cx, cy, zoom) => {
      G.render();
      const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const k = cv.width / G.W, w = cw / zoom, h = ch / zoom, x = c.getContext('2d');
      x.drawImage(cv, (cx - G.cam.x - w / 2) * k, (cy - h / 2) * k, w * k, h * k, 0, 0, cw, ch);
      x.fillStyle = '#fff'; x.font = '14px sans-serif'; x.fillText(name, 8, 18); shots.push(c);
    };
    if (who === 'switch') begin(q.get('hero') || 'vesper', true); else start(who, q.get('boss'));
    const t = body(), mid = (n, z) => snap(n, (P.x + t.cx) / 2, P.y - 66, z || 2.2);
    if (who === 'switch') {
      for (const hero of ['vesper', 'aster', 'lune', 'eos']) {
        if (q.get('look')) { G.mastery.unlocked = (h) => G.mastery.looks(h).filter(Boolean); G.mastery.wear(hero, G.mastery.looks(hero)[Number(q.get('look'))]); } else if (q.get('skin')) G.mastery.wear(hero, G.VIGIL_COSTUME[hero]);
        for (const f of [false, true]) {
          begin(hero, f); give('swopen', 'swhand'); stand(-1, 60); P.fidget = null; P.idleNext = 99; secs(0.6); P.ready = true; secs(0.1); snap(hero + ': ready', P.x, P.y - 50, 4);
        }
        P.ready = false; P.sw.open = 1; P.sw.hand = 3; step(); snap(hero + ': both waiting', P.x, P.y - 50, 4);
        begin(hero, true); give('swduet', 'swopen'); P.sw.open = 1; P.sw.duet = { form: false, t: 5 }; const u = body(); stand(-1, 20); P.swapHit('finisher', u, u.cx, u.cy); step(6); snap(hero + ': both land', (P.x + u.cx) / 2, P.y - 70, 2);
      }
      begin('lune', false); give('swthread'); { const u = body(); for (let i = 0; i < 12; i++) G.stuck.push({ id: u.id, heavy: i % 4 === 0, t: 1, life: 6, lx: -0.4 + 0.07 * i, ly: -0.7 + 0.12 * i, ang: 0.2 * (i % 3), wob: 0, seed: i }); swap(); P.x = 360; P.facing = 1; secs(0.4); snap('arrows stay', (P.x + u.cx) / 2, P.y - 70, 1.4); down('attack'); secs(1.6); up('attack'); let n = 0; while (!P.burst && n++ < 200) step(); for (let i = 0; i < 4; i++) { step(14); snap('Moonthread', u.cx, P.y - 70, 1.6); } }
      begin('vesper', true); give('swcross'); { const u = body(); P.cross = { id: u.id, side: 0, open: 0, n: 3, t: 8, pop: 0 }; P.pin = { id: u.id, ox: -10, oy: 10, wx: 0, wy: 0, ang: 0, t: 6, n: 5, cast: 1 }; swap(); stand(-1, 150); secs(0.3); snap('lance and X marks', (P.x + u.cx) / 2, P.y - 70, 1.8); tap('flare'); let n = 0; while (!P.xgo && n++ < 60) step(); for (let i = 0; i < 2; i++) { step(22); snap('set off by the flight', u.cx, P.y - 70, 1.6); } }
    } else if (who === 'vesper') {
      stand(-1); secs(0.3); tap('attack'); secs(0.1); mid('a cut from the left'); secs(0.4); mid('half an X');
      stand(1); tap('attack'); step(8); mid('closed'); secs(0.5); mid('one X');
      hit(); stand(-1); hit(); secs(0.3); mid('two'); hit(); stand(1); hit(); secs(0.4); mid('three'); mid('three, close', 4);
      stand(1, 130); secs(0.1); tap('flare'); let n = 0; while (!P.xgo && n++ < 120) step(); for (const w of [8, 12, 12, 12, 8, 12]) { step(w); mid('going off', 1.8); }
    } else if (q.get('shot') === 'motion') {
      const mv = q.get('move') || 'chop', every = Number(q.get('every') || 4), N = Number(q.get('n') || 28), z = Number(q.get('zoom') || 1.9);
      P.idleNext = 99; stand(-1, /reck/.test(mv) ? 40 : mv === 'miss' ? 330 : 46); secs(0.7);
      const owe = (n) => { P.debt = { list: Array(n).fill(1), t: 4.5, pop: 0, last: null }; secs(0.1); };
      if (mv === 'sweep') { P.combo = 0; P.comboT = 1; } if (mv === 'rise') { P.combo = 1; P.comboT = 1; }
      if (mv === 'held2') owe(1);
      if (/reck/.test(mv)) { if (+mv[4]) owe(+mv[4]); } else if (mv === 'miss') owe(2);
      const x0 = P.x, t0 = G.t; let hp = P.hp;
      if (mv === 'down') { P.y = G.FLOOR - 170; P.vy = -60; P.onGround = false; }
      if (/reck|miss/.test(mv)) { if (mv === 'miss') G.debug.god = false; P.ember = 300; tap('flare', 1); } else { P.atkCd = 0; if (mv === 'up' || mv === 'down') I.down[mv] = true; tap('attack', 1); up('up'); up('down'); }
      if (/held/.test(mv)) { secs(0.1); G.debug.god = false; P.inv = 0; P.iframes = 0; P.tryHit(1, P.x + 60, {}); G.debug.god = true; }
      for (let i = 0; i < N; i++) { step(every); const a = P.atk; snap((a ? (a.swung ? 'swing ' : 'wind ') + a.t.toFixed(2) : P.recov ? 'back ' + P.recov.t.toFixed(2) : '-') + (G.great.seq() ? '  +' + G.great.seq().t.toFixed(2) : ''), x0 + (mv === 'reck2' ? 60 : 24), G.FLOOR - (cw && ch / z / 2) + 34, z); }
    } else if (who === 'eos') {
      const near = (n, z) => snap(n, P.x, P.y - 66, z || 2.6);
      const go = (dir) => { P.atkCd = 0; if (dir) I.down[dir] = true; tap('attack'); };
      stand(-1, 60); P.fidget = null; P.idleT = 0; P.idleNext = 99; secs(0.8); near('rest'); near('rest, close', 4.6);
      for (let i = 0; i < 3; i++) {
        go(); const a = P.atk, f = [0.04, a.a0 * 0.25, a.a0 * 0.5, a.a0 * 0.75, a.a0 + 0.03, (a.a0 + a.a1) / 2, a.a1 + 0.06, a.dur - 0.02];
        for (const w of f) { while (P.atk === a && a.t < w) step(); near(['chop', 'sweep', 'rising cut'][i]); }
        while (P.atk === a) step(); if (i < 2) { step(3); near('on its way back'); step(6); near('on its way back'); }
        if (i === 2) for (let j = 0; j < 3; j++) { secs(0.1); near('back to rest'); }
      }
      secs(1.5); go('up'); { const a = P.atk; for (const w of [a.a0 * 0.8, (a.a0 + a.a1) / 2, a.a1]) { while (P.atk === a && a.t < w) step(); near('up'); } } up('up'); secs(1);
      clean(); P.x = 300; P.y = G.FLOOR - 170; P.vy = -100; P.onGround = false; go('down'); { const a = P.atk; for (const w of [a.a0 * 0.8, (a.a0 + a.a1) / 2, a.a1]) { while (P.atk === a && a.t < w) step(); near('down in the air'); } } up('down'); secs(1);
      clean(); stand(-1, 60); I.down.left = true; secs(0.3); near('walking'); secs(0.12); near('walking'); tap('dash'); secs(0.06); near('dash'); up('left'); secs(0.8); tap('jump'); secs(0.12); near('jump'); secs(1);
      clean(); stand(-1, 60); go(); secs(0.12); G.debug.god = false; P.tryHit(1, P.x + 40, {}); G.debug.god = true; step(3); near('a blow is held'); step(14); near('a blow is held'); secs(0.8);
      near('one owed'); near('one owed, close', 4.6); P.debt.list.push(2); secs(0.3); near('two owed'); near('two owed, close', 4.6);
      P.debt.t = 5; stand(-1, 40); tap('flare'); { const a = P.atk; for (const w of [a.a0 * 0.5, a.a0 - 0.02, (a.a0 + a.a1) / 2, a.a1]) { while (P.atk === a && a.t < w) step(); near('Reckoning, two owed', 1.9); } for (let j = 0; j < 4; j++) { step(8); near('Reckoning, two owed', 1.9); } } secs(1);
      clean(); stand(-1, 300); P.debt = { list: [1, 1], t: 0.02, pop: 0, last: null }; G.debug.god = false; step(4); G.debug.god = true; near('paid'); step(16); near('paid'); P.hp = P.maxHp;
    } else {
      const K = { side: ['side', 'up', 'side'], up: ['up', 'side', 'up'], down: ['down', 'up', 'down'], all: ['side', 'up', 'down'] };
      stand(-1, 60); P.punch = { list: ['side'], t: 7, pop: 0 }; secs(0.4); snap('one lit', P.x, P.y - 70, 3);
      for (const k in K) { P.punch = { list: K[k].slice(), t: 7, pop: 0 }; secs(0.2); snap('lit: ' + k, P.x, P.y - 70, 3); }
      for (const k in K) {
        clean(); stand(-1, k === 'side' ? 170 : 34); P.punch = { list: K[k].slice(), t: 7, pop: 0 }; secs(0.1); tap('flare');
        let n = 0; while (!P.rush && n++ < 60) step();
        for (let i = 0; i < (k === 'all' ? 7 : 3); i++) { step(k === 'all' ? 14 : 12); snap(k + ' ' + (i + 1), (P.x + t.cx) / 2, G.FLOOR - 110, 1.5); }
        secs(1.2);
      }
    }
    const cols = 4, sheet = document.createElement('canvas'); sheet.width = cols * cw; sheet.height = Math.ceil(shots.length / cols) * ch;
    shots.forEach((c, i) => sheet.getContext('2d').drawImage(c, (i % cols) * cw, Math.floor(i / cols) * ch));
    document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#000;overflow:hidden';
    sheet.style.cssText = 'display:block;position:static;width:' + sheet.width + 'px;height:' + sheet.height + 'px'; document.body.appendChild(sheet);
    note('sheet ' + sheet.width + ' x ' + sheet.height);
  }
  console.log('CHECK done');
};
