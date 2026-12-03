// Solfall - the last fight (finals.js): checks and stills. Use a throwaway browser profile: it writes wins and skins.
//   tools/run-page.html?js=finals-check.js&part=odds|run|retry|gates|relic|twist|text
//   tools/run-page.html?js=finals-check.js&shot=road|portal|map|end|hall|closet  (&wins=0..5 &x= &final=sol|vigil &hero=)
window.PAGE = async function (q) {
  'use strict';
  const D = 1 / 120, P = G.player, R = G.run, say = (ok, s) => console.log('CHECK ' + (ok ? 'ok   ' : 'FAIL ') + s);
  const step = (n) => { for (let i = 0; i < (n || 1); i++) { G.hitstop = 0; G.step(D); } };
  const until = (f, limit) => { let t = 0; while (!f() && t < (limit || 20)) { step(); t += D; } return f() ? t : -1; };
  if (q.get('lang') && G.lang !== q.get('lang')) { G.settings.lang = q.get('lang'); G.saveSettings(); location.reload(); return; } // (the page is loaded once more, in it)
  const hero = q.get('hero') || 'vesper', SIX = G.BOSS_IDS.slice(0, 6);
  const seenSol = (on) => G.store.save('sol', on ? { vesper: 1 } : {});
  const fresh = () => { G.store.save('forms', {}); G.store.save('vigil', {}); G.store.save('asc', {}); G.meta.trophy = {}; G.meta.mastery = {}; G.meta.kills = {}; G.meta.feats = {}; G.meta.save(); };
  // a run stood on its road with six trials won and n corrupted portals cleansed
  function road(n, o) {
    o = o || {};
    G.settings.hero = hero; G.settings.difficulty = o.diff == null ? 1 : o.diff;
    G.practice = null; R.reset(); R.relic = o.relic || 'shard'; if (o.daily) R.daily = o.daily;
    R.trial = o.trials == null ? 6 : o.trials; R.beaten = SIX.slice(0, R.trial); R.cleansed = SIX.slice(0, n); R.awake = 3;
    if (o.roll != null) R.finalRoll = o.roll;
    G.toRest(); R.offer = []; G.rest.taken = 0;
    step(30);
  }
  const shot = q.get('shot');
  if (shot) {
    const n = +(q.get('wins') || 0), fin = q.get('final') || 'vigil';
    G.debug.freeze = true; seenSol(true); fresh();
    if (shot === 'end' || shot === 'hall' || shot === 'closet') {
      G.debug.freeze = false; road(n, { roll: fin === 'vigil' ? 0 : 0.999 }); G.debug.freeze = true; G.debug.meta = true;
      G.enterPortal(R.final(), false);
      const B = G.boss; until(() => B.active, 20); B.dead = true; G.onBossDead(); until(() => G.epilogue.on, 5);
      step(160); G.epilogue.skip(); step(30);
      console.log('SHOT ' + G.ui.current + ', ' + document.getElementById('endUnlocks').textContent);
      if (shot === 'end') {
        if (q.get('worst')) G.ui.showEnd({ solFirst: false, vigilHeroFirst: true, skin: G.VIGIL_COSTUME[hero], formNew: true, ascBeat: 2, ascOpened: 3, costume: G.COSTUMES[hero][1], meta: { relic: G.relicDef('candle'), lines: ['Feat: Untouched +30', 'Feat: Swift +20', 'Feat: Five for five +25'] } });
        if (q.get('worn')) { G.ui.lockUntil = 0; document.getElementById('endWear').click(); console.log('WORN ' + (G.mastery.worn(hero) || {}).id + ', button: ' + document.getElementById('endWear').textContent + ', screen ' + G.ui.current); }
        return;
      }
      G.epilogue.finish(); step(60);
      if (shot === 'closet') { G.closet.open(hero); for (let i = 0; i < 40; i++) { G.t += 1 / 60; G.ui.update(1 / 60); } G.render(); return; }
      P.x = +(q.get('x') || 600); G.cam.x = G.hub.camTarget(); step(20); G.cam.x = G.hub.camTarget(); step(2); G.render(); return;
    }
    if (shot === 'portal') road(n, { roll: fin === 'vigil' ? 0 : 0.999 });
    else road(n, { trials: shot === 'map' ? 6 : 3, roll: fin === 'vigil' ? 0 : 0.999 });
    if (q.get('fig')) { const r0 = Math.random; Math.random = () => 0.1; G.finals.enterRoad(); Math.random = r0; }
    P.x = +(q.get('x') || (shot === 'portal' ? 3300 : 1000)); G.cam.x = G.rest.camTarget(); step(10); G.cam.x = G.rest.camTarget(); step(60);
    G.render();
    console.log('SHOT ' + JSON.stringify(G.finals.state()) + ' final ' + R.final());
    return;
  }

  const part = q.get('part');
  if (part === 'odds') {
    fresh(); seenSol(false); G.state = 'rest';
    R.reset(); R.finalRoll = 0; R.cleansed = SIX.slice(0, 5); say(R.final() === 'sol', 'before Sol is beaten, always Sol (roll 0, five corrupted wins): ' + R.final() + ', signs ' + G.finals.signs());
    seenSol(true);
    for (let n = 0; n <= 6; n++) {
      let v = 0; const N = 20000;
      for (let i = 0; i < N; i++) { R.reset(); R.cleansed = G.BOSS_IDS.slice(0, n); if (R.final() === 'vigil') v++; }
      const want = [0.2, 0.4, 0.6, 0.8, 0.9, 0.9, 0.9][n];
      say(Math.abs(v / N - want) < 0.015, n + ' corrupted wins: Oren ' + (100 * v / N).toFixed(1) + '% (wanted ' + want * 100 + '%)');
    }
    R.reset(); R.finalRoll = 0.5; const a = R.final(); R.cleansed = SIX.slice(0, 2); const b = R.final();
    say(a === 'sol' && b === 'vigil', 'one roll, 0.5: ' + a + ' with none, then ' + b + ' after two corrupted wins');
    const s = R.snapshot(); R.reset(); R.restore(s); say(R.finalRoll === 0.5 && R.final() === 'vigil', 'saved and restored: roll ' + R.finalRoll);
    delete s.finalRoll; R.reset(); R.restore(s); say(typeof R.finalRoll === 'number', 'a save from before this version still has a roll');
    // a final gone into is settled, whatever the odds say after
    R.reset(); R.finalRoll = 0.5; R.beaten = SIX.slice(); R.current = 'sol'; R.cleansed = SIX.slice(0, 4); say(R.final() === 'sol' && R.foe() === 'sol', 'once inside it does not change');
    // daily: the day alone
    const days = {}; let same = true;
    for (let d = 1; d <= 200; d++) {
      const key = 'day' + d; let was = '';
      for (const [w, n] of [[true, 0], [false, 5], [true, 5]]) { seenSol(w); R.reset(); R.daily = key; R.cleansed = SIX.slice(0, n); const f = R.final(); if (was && was !== f) same = false; was = f; }
      days[was] = (days[was] || 0) + 1;
    }
    say(same && days.sol > 40 && days.vigil > 40, 'daily: the same whatever is unlocked or cleansed: ' + same + ', over 200 days ' + JSON.stringify(days));
    seenSol(true); R.reset(); R.daily = 'x'; R.cleansed = SIX.slice(0, 3); say(G.finals.signs() === -1, 'daily: no signs on the road');
    R.reset(); R.cleansed = SIX.slice(0, 3); say(G.finals.signs() === 3, 'and otherwise three: ' + G.finals.signs());
  }

  if (part === 'run') for (const fin of ['sol', 'vigil']) for (const h of ['vesper', 'aster', 'lune', 'eos']) {
    try {
      G.debug.freeze = false; G.debug.god = false;
      const diff = h === 'lune' ? 2 : h === 'eos' ? 0 : 1; // (on any difficulty; v3.5i: the second weapon only from Standard up)
      fresh(); seenSol(true); G.store.save('sol', fin === 'vigil' ? { someone: 1 } : { someone: 1 });
      q.set('hero', h);
      G.settings.hero = h;
      G.practice = null; R.reset(); R.hero = h; R.relic = 'shard'; R.trial = 6; R.beaten = SIX.slice(); R.finalRoll = fin === 'vigil' ? 0 : 0.999; G.settings.difficulty = diff;
      G.toRest(); R.offer = []; step(20);
      const open = R.solOpen(), formWas = G.formOpen(h);
      G.enterPortal(R.final(), false);
      const B = G.boss, right = B.id === fin, saved = G.savedRun();
      until(() => B.active, 25);
      const met = !!(G.store.load('vigil', {}) || {}).met;
      B.dead = true; G.onBossDead(); until(() => G.epilogue.on, 5);
      const scene = G.epilogue.on, own = !!G.epilogue.scene;
      step(200); G.epilogue.skip(); step(30);
      const end = G.ui.current, skinShown = document.getElementById('endSkin').style.display !== 'none', won = G.skins.won(h);
      const others = ['vesper', 'aster', 'lune', 'eos'].filter((x) => x !== h && G.skins.won(x)).length;
      const trophy = !!G.meta.trophy.vigil, xp = G.mastery.xp(h), asc = G.ascOf(h).open, form = G.formOpen(h), text = document.getElementById('endRoad').lastElementChild.textContent;
      let wore = '';
      if (fin === 'vigil') { const w = document.getElementById('endWear'); G.ui.lockUntil = 0; G.mastery.wear(U_(h), G.VIGIL_COSTUME[h]); wore = (G.mastery.worn(h) || {}).id; void w; }
      G.epilogue.finish(); step(20);
      const v = fin === 'vigil';
      say(open && right && saved && saved.run.current === fin && scene && own === v && end === 'end' && won === v && others === 0 && skinShown === v && trophy === v && met === v && form === (diff >= 1) && xp === 6 && asc === (diff === 2 ? 1 : 0) && G.state === 'hub' && (!v || wore === 'vigil-' + h),
        h + ' on ' + G.diff().name + ', ' + fin + ': portal ' + right + ', saved as ' + (saved && saved.run.current) + ', own ending ' + own + ', screen ' + end + ' [' + text + '], skin won ' + won + ' (others ' + others + ', shown ' + skinShown + ', worn ' + wore + '), relic ' + trophy + ', weapon ' + formWas + '>' + form + ', mastery ' + xp + ', ascension ' + asc + ', then ' + G.state);
    } catch (e) { say(false, h + ' ' + fin + ': ' + e.stack.slice(0, 400)); }
  }
  function U_(h) { return h; }

  if (part === 'retry') for (const [fin, phase] of [['vigil', 1], ['vigil', 2], ['sol', 2]]) {
    try {
      G.debug.freeze = false; G.debug.god = false; fresh(); seenSol(true);
      road(0, { roll: fin === 'vigil' ? 0 : 0.999 });
      G.enterPortal(R.final(), false);
      let B = G.boss; until(() => B.active, 25);
      if (phase === 2) { B.phase = 2; B.hp = Math.floor(B.maxHp * 0.3); }
      const die = () => { P.hp = 1; P.iframes = P.inv = 0; P.ward = false; P.tryHit(9, B.body.x, { kind: 'test' }); return until(() => G.state === 'dead', 4); };
      const d1 = die(); const t = until(() => G.state === 'fight', 8);
      B = G.boss;
      const t2 = until(() => B.active && !B.invuln, 25), hp = B.hp / B.maxHp;
      const grown = fin !== 'vigil' || B.m.grow === (phase === 2 ? 1 : 0);
      G.render(); step(240); G.render();
      const ok1 = d1 >= 0 && t >= 0 && t2 >= 0 && B.id === fin && B.phase === phase && grown && R.solRetried;
      // and only once
      const d2 = die(); step(60 * 6);
      say(ok1 && d2 >= 0 && G.state === 'dead' && G.ui.current === 'dead', fin + ' phase ' + phase + ' (fell ' + d1.toFixed(1) + ', back ' + t.toFixed(1) + ', hp ' + P.hp + ', cards ' + G.ui.current + '): rose in phase ' + B.phase + ' at ' + (hp * 100).toFixed(0) + '%, after ' + t2.toFixed(1) + 's, shape ' + grown + '; felled again: ' + G.state + '/' + G.ui.current);
    } catch (e) { say(false, fin + ' ' + phase + ': ' + e.stack.slice(0, 400)); }
  }

  if (part === 'gates') {
    fresh(); seenSol(true);
    const win = () => { const B = G.boss; until(() => B.active, 25); B.dead = true; G.onBossDead(); until(() => G.epilogue.on || G.state === 'hub', 6); step(200); G.epilogue.skip(); step(30); };
    G.debug.freeze = false; G.settings.hero = hero; G.startPractice(1, 'vigil'); win();
    say(!G.skins.won(hero) && !(G.store.load('vigil', {}) || {}).met && !G.meta.trophy.vigil && !G.mastery.xp(hero), 'practice: no skin, not met, no relic, no mastery');
    G.debug.god = true; road(0, { roll: 0 }); G.enterPortal(R.final(), false); win(); G.epilogue.finish();
    say(!G.skins.won(hero) && !(G.store.load('vigil', {}) || {}).met && !G.meta.trophy.vigil, 'god mode: no skin, not met, no relic');
    G.debug.god = false;
    const day = [...Array(60).keys()].map((i) => 'd' + i).find((k) => { R.reset(); R.daily = k; return R.final() === 'vigil'; });
    road(0, { daily: day }); G.enterPortal(R.final(), false); const id = G.boss.id; win(); G.epilogue.finish();
    say(id === 'vigil' && G.skins.won(hero), 'a daily trial that ends in him counts: ' + G.skins.won(hero));
    const L = G.mastery.looks(hero), before = G.mastery.unlocked(hero).length; G.meta.reset();
    say(!G.skins.won(hero) && !G.mastery.unlocked(hero).includes(G.VIGIL_COSTUME[hero]) && L.length > 0, 'reset locks it again (' + before + ' looks, then ' + G.mastery.unlocked(hero).length + ')');
    seenSol(false); R.reset();
    say(G.meta.hidden('vigil') || Object.keys(G.meta.journal.vigil || {}).length > 0, 'Journal and Tally hide his name: ' + G.meta.hidden('vigil'));
    G.ui.showJournal(); G.ui.fillJournal(9); const j = document.getElementById('journalBody').textContent.slice(0, 40); G.ui.showFeats(); G.ui.fillFeats(8); const f = document.getElementById('featsBody').textContent.slice(0, 60); G.ui.fillFeats(9);
    say(true, 'journal "' + j + '", tally "' + f + '", camp "' + document.getElementById('featsBody').textContent.slice(0, 40) + '", feats in all ' + G.feats.total);
  }

  if (part === 'relic') {
    G.debug.freeze = true; G.settings.hero = hero; G.practice = null; R.reset();
    for (const aw of [0, 1, 2, 3]) {
      R.reset(); R.relic = 'candle'; R.awake = aw; G.startFight(); until(() => G.boss.active, 25);
      const st = G.relics.state(), k5 = G.relics.dmgK(); const a = st.flames; G.relics.hurt(); const b = st.flames; G.relics.hurt(); const c = st.flames; G.relics.perfect(); const d = st.flames; G.relics.hurt(); G.relics.hurt(); const e0 = st.flames; G.relics.mended(); const e1 = st.flames;
      for (let i = 0; i < 9; i++) G.relics.hurt(); const low = st.flames, k0 = G.relics.dmgK(); for (let i = 0; i < 9; i++) G.relics.perfect();
      G.render();
      const per = [5, 7, 7, 9][aw];
      say(a === 5 && Math.abs(k5 - (1 + per * 5 / 100)) < 1e-9 && b === (aw === 3 ? 5 : 4) && c === b - 1 && d === c + 1 && e1 - e0 === (aw >= 2 ? 2 : 0) && low === 0 && k0 === 1 && st.flames === 5,
        'the Last Candle, awake ' + aw + ': x' + k5.toFixed(2) + ' with five, hit ' + a + '>' + b + '>' + c + ', dodge ' + d + ', mend ' + e0 + '>' + e1 + ', none: x' + k0 + ', back to ' + st.flames);
    }
    const html = G.relics.html('candle', {}); say(/Last Candle|最後/.test(G.relicDef('candle').name) && !!html, 'its card: ' + G.relicDef('candle').name);
  }

  // Rampage, counted by its landings, on Ascension +2 and +3
  if (part === 'twist') for (const [d, want] of [[4, 3], [5, 4]]) {
    G.debug.freeze = true; G.debug.god = true; G.debug.forceAttack = 'none'; G.settings.difficulty = d; G.startPractice(2, 'vigil');
    const B = G.boss; until(() => B.active && !B.invuln && !B.inScene, 20);
    G.debug.forceAttack = 'rampage'; until(() => B.attackName === 'rampage', 10); G.debug.forceAttack = 'none';
    let n = 0, up = false, t = 0;
    while (B.attackName === 'rampage' && t < 15) { step(); t += D; const a = B.body.y < G.FLOOR - 20; if (up && !a) n++; up = a; }
    say(n === want, G.diff().name + ': Rampage lands ' + n + ' times (wanted ' + want + '), ' + t.toFixed(1) + 's');
  }

  // every phrase in the new files with no Japanese (open the page in Japanese: &lang=ja)
  if (part === 'text') {
    const files = ['js/vigil.js', 'js/vigil-end.js', 'js/finals.js', 'js/closet.js', 'js/skins.js', 'js/costumes.js', 'js/ui.js', 'js/hub.js', 'js/rest.js', 'js/feats.js', 'js/game.js', 'js/epilogue.js'], miss = [];
    for (const f of files) {
      const src = await (await fetch('/' + f)).text();
      for (const m of src.matchAll(/G\.T\('((?:[^'\\]|\\.)*)'/g)) { const s = m[1].replace(/\\u([0-9a-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\'/g, "'"); if (!Object.prototype.hasOwnProperty.call(G.i18n.dict, s) && /[A-Za-z]{2}/.test(s) && !miss.includes(f + ': ' + s)) miss.push(f + ': ' + s); }
    }
    for (const m of miss) console.log('MISSING ' + m);
    if (G.ja) {
      const J = G.JOURNAL.vigil, en = Object.keys(J).filter((k) => /[a-z]{4}/.test(J[k].name + J[k].text));
      const C = G.VIGIL_COSTUME.vesper, T = G.relicDef('candle');
      say(!en.length, 'Journal entries still in English: ' + (en.join(', ') || 'none'));
      say(!/[a-z]{4}/.test(C.name + C.note + T.name + T.desc + G.relics.AWAKE.candle.join('')), 'skin and relic: ' + C.name + ' / ' + T.name + ' / ' + G.bosses.vigil.name);
    }
    say(!miss.length, miss.length + ' phrases without Japanese (language ' + G.lang + ')');
  }
  console.log('CHECK done');
};
