// Solfall - checks of the corrupted way (v3.5f), for tools/run-page.html?skins&js=road-check.js
// (run it in a throwaway browser profile).
//   part=rules  the fork, the portal that grows, closing, winning, saving, the Champion, old saves, a daily trial
//   part=odds   many whole runs through the game's own roll (n=): how many are offered
//   part=real  a corrupted fight won by the game's own code, and the run left and continued from its real save
//   shot=old    the road with one older portal waiting (waiting=2: two)
//   shot=way    the fork with a corrupted way, then its portal as it grows (side=0|1 for which way, page=1|2)
window.PAGE = async function (q) {
  'use strict';
  const D = 1 / 120, P = G.player, R = G.run, I = G.input, part = q.get('part') || '', IDS = G.BOSS_IDS;
  const say = (ok, t) => console.log('CHECK ' + (ok ? 'ok   ' : 'FAIL ') + t);
  const FORK = 1900, GAP = 92;
  G.debug.freeze = true;
  const step = (s) => { for (let t = 0; t < s; t += D) G.step(D); };
  // a run standing on the road with n trials won, its offering taken
  const road = (n, o) => {
    o = o || {};
    G.practice = null; R.reset(); R.fork = null;
    R.beaten = IDS.slice(0, n); R.trial = n; R.corruptMiss = o.miss || 0; R.cleansed = o.cleansed || []; R.corrupted = o.waiting || [];
    R.champMet = !o.champ;
    for (const id of o.curses || []) { R.boons[id] = 1; R.order.push(id); }
    R.offer = []; R.offerKind = 'boon';
    G.relics.pending = () => null; // (no relic to wake at the fire first)
    G.toRest();
    G.rest.taken = 0; step(0.05);
    return R.fork;
  };
  const press = () => { I.pressed.heal = true; G.step(D); I.pressed.heal = false; };
  const go = (x) => { P.x = x; P.vx = 0; step(0.1); };
  const take = (i) => { go(FORK + (i ? GAP : -GAP)); press(); return R.fork; };
  const near = () => (G.rest.near ? G.rest.near.id + ':' + (G.rest.near.boss || '') : 'nothing');
  const foeX = () => 2680 + R.fork.bosses.length * 192;

  if (q.get('shot') === 'way') {
    const side = Number(q.get('side') || 0), cv = document.querySelector('canvas'), TW = 640, TH = 360, shots = [];
    const snap = (l) => { G.render(); const c = document.createElement('canvas'); c.width = TW; c.height = TH; c.getContext('2d').drawImage(cv, 0, 0, TW, TH); shots.push([l, c]); };
    G.debug.corruptWay = true;
    let f; for (let i = 0; i < 60; i++) { f = road(3); if (f.kinds[side] === 'corrupt') break; }
    go(FORK - 330); step(1); G.cam.x = G.rest.camTarget(); snap('the fork');
    go(FORK + (side ? GAP : -GAP)); step(0.6); snap('at the corrupted way');
    press(); step(0.5); snap('taken'); step(2.2);
    P.x = foeX() - 560; step(0.4); G.cam.x = foeX() - 800; snap('not there yet');
    P.x = foeX() - 500; let t = 0;
    for (const at of [0.2, 0.34, 0.42, 0.48, 0.55, 0.6, 0.66, 0.72, 0.85, 1.1, 1.6]) { while (t < at) { G.step(D); t += D; } G.cam.x = foeX() - 800; snap(at.toFixed(2) + ' s'); }
    go(foeX()); step(1); snap('at it');
    const pg = Number(q.get('page') || 1), part8 = shots.slice((pg - 1) * 8, pg * 8);
    const out = document.createElement('canvas'); out.width = TW * 2; out.height = TH * 4; const x = out.getContext('2d');
    part8.forEach(([l, c], i) => { x.drawImage(c, (i % 2) * TW, Math.floor(i / 2) * TH); x.fillStyle = '#fff'; x.font = 'bold 15px sans-serif'; x.fillText(l, (i % 2) * TW + 6, Math.floor(i / 2) * TH + 15); });
    document.body.appendChild(out); out.style.cssText = 'position:fixed;left:0;top:0;z-index:99999';
    console.log('SHEET ' + shots.length + ' ' + f.kinds.join(',')); return;
  }

  if (q.get('shot') === 'old') {
    G.debug.corruptWay = true;
    const f = road(4, { waiting: R.reset() || IDS.slice(0, Number(q.get('waiting') || 1)) });
    const bad = f.kinds.indexOf('corrupt'); take(Math.max(0, bad)); step(2.5);
    P.x = foeX() - 300; step(2.5); G.cam.x = foeX() - 760; G.render();
    const cv = document.querySelector('canvas'), out = document.createElement('canvas'); out.width = 1280; out.height = 720;
    const x = out.getContext('2d'); x.drawImage(cv, 0, 0, 1280, 720); x.fillStyle = '#fff'; x.font = 'bold 15px sans-serif'; x.fillText('older portals waiting', 6, 15);
    document.body.appendChild(out); out.style.cssText = 'position:fixed;left:0;top:0;z-index:99999';
    console.log('SHEET ' + f.kinds.join(',') + ' | ' + R.corrupted.join(',')); return;
  }

  if (part === 'real') {
    const until = (f, s) => { for (let t = 0; t < s && !f(); t += D) { G.hitstop = 0; G.step(D); } return f(); };
    const grow = () => { step(2.5); go(foeX() - 400); step(2); go(foeX()); };
    G.debug.corruptWay = true;
    let f = road(4); take(f.kinds.indexOf('corrupt')); grow();
    const foe = f.foe, bosses = f.bosses.join(), kinds = f.kinds.join(), shards = G.meta.shards;
    say(f.risen && near() === 'portal:' + foe, 'grown, and stood at it: ' + near());
    G.debug.freeze = false; R.relic = 'shard'; G.saveRun('rest'); R.reset(); // (a frozen test, or a run with no relic, is never saved)
    say(!!G.continueRun() && R.fork && R.fork.foe === foe && R.fork.risen && R.corrupted.join() === foe && R.fork.bosses.join() === bosses, 'left and continued from its save: ' + (R.fork || {}).foe + ', risen ' + (R.fork || {}).risen);
    step(0.1); go(foeX()); say(near() === 'portal:' + foe, 'still standing there: ' + near());
    press(); until(() => G.state !== 'rest', 6);
    say(R.corrupt && G.boss.id === foe && R.trial === 4 && R.corrupted.includes(foe), 'entered by the button: corrupted ' + G.boss.id + ', trial still ' + R.trial);
    until(() => G.boss.active, 25); G.boss.dead = true; G.onBossDead();
    until(() => R.cleansed.includes(foe), 20); step(1);
    say(R.cleansed.includes(foe) && !R.corrupted.length && R.trial === 4 && R.offer.length > 0, 'won: cleansed, portal gone, trial still ' + R.trial + ', ' + R.offer.length + ' relics offered, Sunshards +' + (G.meta.shards - shards));
    G.toRest(); step(0.2);
    say(R.fork && R.fork.trial === 4 && R.fork.kinds.join() === kinds && R.fork.bosses.join() === bosses && !R.corrupted.length && !G.rest.ev, 'back on the same road, the same two bosses, nothing more');
    console.log('CHECK done'); return;
  }

  if (part === 'rules') {
    G.debug.corruptWay = true;
    for (let n = 1; n <= 6; n++) { const f = road(n), has = !!f && f.kinds.includes('corrupt'); say(has === (n >= 2 && n <= 5), 'after trial ' + n + ': ' + (f ? f.kinds.join(', ') : 'no fork')); }
    { // the two ways, and what each leads to
      let f = road(4); const bad = f.kinds.indexOf('corrupt');
      say(f.kinds.filter((k) => k === 'corrupt').length === 1 && !f.foe && !R.corrupted.length, 'one way of the two, and nobody settled before it is taken');
      take(1 - bad); say(f.pick === 1 - bad && !!G.rest.ev && !f.foe && !R.corrupted.length && f.bosses.length === 2, 'the other way: a meeting (' + (G.rest.ev || {}).kind + '), two bosses, no corrupted portal');
      f = road(4); take(f.kinds.indexOf('corrupt'));
      say(!G.rest.ev && R.corrupted.length === 1 && R.corrupted[0] === f.foe && f.bosses.length === 2, 'the corrupted way: no meeting, two bosses, and ' + f.foe);
      let left = 0; for (let i = 0; i < 400; i++) if (road(3).kinds[0] === 'corrupt') left++;
      say(left > 150 && left < 250, 'either side as often: on the left ' + left + ' of 400');
      let wrong = 0; const seen = new Set();
      for (let i = 0; i < 120; i++) { const g = road(5, { cleansed: [IDS[1]] }); take(g.kinds.indexOf('corrupt')); seen.add(g.foe); if (g.foe === IDS[4] || g.foe === IDS[1] || !R.beaten.includes(g.foe)) wrong++; }
      say(!wrong && seen.size === 3, 'never the boss just beaten, nor one cleansed (' + seen.size + ' of the 3 it could be, in 120)');
    }
    { // it grows, once, and cannot be entered before
      const f = road(4); take(f.kinds.indexOf('corrupt')); const x = foeX();
      go(x - 700); step(2.5); say(!f.risen, 'not there while the hero is far off');
      P.x = x; step(0.25); const early = near(); press();
      say(f.risen && early !== 'portal:' + f.foe && G.state === 'rest', 'it starts to grow, and cannot be entered yet (near: ' + early + ')');
      P.x = x; step(1.8); say(near() === 'portal:' + f.foe, 'it stands, and can be (near: ' + near() + ')');
      const foe = f.foe, trial = R.trial, was = R.snapshot(), rs = JSON.parse(JSON.stringify(G.rest.snap()));
      R.reset(); R.fork = null; R.restore(was); G.toRest(); R.restore(was); G.rest.restore(rs); // (as game.js continueRun does)
      say(R.fork.foe === foe && R.fork.risen && R.fork.pick === f.pick && !G.rest.ev && R.corrupted.join() === foe, 'saved and loaded: the same way and boss, already grown, no meeting');
      P.x = foeX(); step(0.1); say(near() === 'portal:' + foe, 'and it can be entered at once (near: ' + near() + ')');
      const fork = JSON.stringify(R.fork); press();
      say(R.corrupt && G.state !== 'rest' && R.trial === trial && R.corrupted.includes(foe) && R.omens.length >= 2, 'entered: a corrupted fight with ' + foe + ', still trial ' + R.trial + ', ' + R.omens.length + ' omens');
      R.corrupted = R.corrupted.filter((id) => id !== foe); R.cleansed.push(foe); R.current = null; R.rollRelicReward(); // (as a win does: game.js)
      const won = R.offer.length; G.toRest(); G.rest.taken = 0; step(0.2);
      say(won > 0 && R.offerKind === 'relic' && JSON.stringify(R.fork) === fork && !G.rest.ev, 'won: ' + won + ' relics to choose from, and the same road as it was');
      P.x = foeX(); step(0.2); say(near() !== 'portal:' + foe, 'and its portal is gone (near: ' + near() + ')');
    }
    { // skipped: it closes
      const f = road(4); take(f.kinds.indexOf('corrupt')); const foe = f.foe, n = R.trial;
      step(2); P.x = 2680; step(0.2); press();
      say(!R.corrupt && G.state !== 'rest' && R.trial === n + 1 && !R.corrupted.length && !R.cleansed.length, 'a trial entered instead: it closes (' + foe + '), and is not a win');
      R.beaten.push(R.current); R.current = null;
      const pool = new Set();
      for (let i = 0; i < 80; i++) { R.corrupted = []; pool.add(R.openCorrupt()); }
      say(pool.has(foe), 'a boss skipped can come back');
      const g = road(4, { waiting: [IDS[0]] }); take(g.kinds.indexOf('corrupt')); const ids = R.corrupted.slice();
      G.enterPortal(g.bosses[0], false);
      say(ids.length === 2 && R.corrupted.join() === IDS[0], 'an old save: one already waiting stays open, and only the new one closes');
      say(!road(5, { waiting: [IDS[0], IDS[1]] }).kinds.includes('corrupt') && R.corruptMiss === 0, 'an old save with two waiting: no third, and not counted as a miss');
    }
    { // the Champion, and a save from before there was a count
      let met = 0, clash = 0;
      for (let i = 0; i < 160; i++) { const f = road(3, { champ: true }); if (f.kinds.includes('champion')) { met++; if (!f.kinds.includes('corrupt')) clash++; } }
      say(met > 5 && !clash, 'the Champion keeps his way, and the other is the corrupted one (' + met + ' forks)');
      R.corruptMiss = 3; const old = R.snapshot(); delete old.corruptMiss; R.restore(old); say(R.corruptMiss === 0, 'an old save has no misses');
    }
    G.debug.corruptWay = false;
    { // the chance
      const at = (miss, curses) => { road(3, { curses }); R.corruptMiss = miss; return R.corruptChance(); }, C = G.CURSED.map((b) => b.id);
      const got = [at(0), at(1), at(2), at(3), at(0, C.slice(0, 2)), at(3, C.slice(0, 2))];
      say(got.join() === '0.4,0.6,0.8,1,0.6,1', 'the chance: ' + got.join(', '));
      road(3, { curses: C.slice(0, 2) }); R.corruptMiss = 0; R.purged.push(C[0]); say(R.corruptChance() === 0.5, 'a cleansed boon does not count: ' + R.corruptChance());
      let miss = 0; for (let i = 0; i < 300; i++) { if (!road(5, { miss: 3 }).kinds.includes('corrupt')) miss++; }
      say(!miss, 'after three forks without one, the fourth always has one (300 of 300)');
      let bad = 0;
      for (let i = 0; i < 200; i++) {
        const f = road(4), k = f.kinds.join(), m = R.corruptMiss;
        if (m !== (f.kinds.includes('corrupt') ? 0 : 1)) bad++;
        G.toRest(); if (R.fork.kinds.join() !== k || R.corruptMiss !== m) bad++;
      }
      say(!bad, 'one roll to a fork: coming back to the same road changes nothing (200 forks)');
    }
    { // a daily trial
      const day = () => {
        R.reset(); R.fork = null; R.daily = '2026-12-02'; R.dn = {}; const out = [];
        for (let n = 2; n <= 5; n++) {
          R.beaten = IDS.slice(0, n); R.trial = n; R.champMet = true; R.offerKind = 'boon'; R.offer = []; R.corrupted = [];
          G.toRest(); G.rest.taken = 0; step(0.05);
          const bad = R.fork.kinds.indexOf('corrupt'); out.push(R.fork.kinds.join('+'));
          if (bad >= 0) { take(bad); out.push('(' + R.fork.foe + ')'); }
        }
        return out.join(' ');
      };
      const a = day(), b = day(); R.daily = null; say(a === b && a.includes('corrupt'), 'a daily trial, twice the same: ' + a);
    }
    console.log('CHECK done'); return;
  }

  if (part === 'odds') {
    // the game's own roll, at the four forks of each run; nothing else of the road is built, so there can be many
    const N = Number(q.get('n') || 40000);
    const many = (curses, win) => {
      const c = [0, 0, 0, 0, 0], at = [0, 0, 0, 0];
      for (let k = 0; k < N; k++) {
        R.reset(); for (const id of curses) { R.boons[id] = 1; R.order.push(id); }
        let got = 0;
        for (let n = 2; n <= 5; n++) {
          R.beaten = IDS.slice(0, n); R.trial = n;
          if (R.rollCorruption(-1) < 0) continue;
          got++; at[n - 2]++;
          R.fork = { foe: R.openCorrupt() }; R.closeCorrupt();
          if (win) R.cleansed.push(R.fork.foe);
        }
        c[got]++;
      }
      const pc = (v) => (v / N * 100).toFixed(1) + '%', mean = c.reduce((m, v, i) => m + v * i, 0) / N;
      return { c, mean, t: 'none ' + pc(c[0]) + ', one ' + pc(c[1]) + ', two ' + pc(c[2]) + ', three ' + pc(c[3]) + ', four ' + pc(c[4]) + '; ' + mean.toFixed(2) + ' a run; by fork ' + at.map(pc).join(' ') };
    };
    const C = G.CURSED.map((b) => b.id), a = many([], true), s = many([], false);
    console.log('CHECK odds, every one won:     ' + a.t);
    console.log('CHECK odds, every one skipped: ' + s.t);
    for (const n of [1, 2, 3]) console.log('CHECK odds, won, with ' + n + ' corrupted boon' + (n > 1 ? 's' : '') + ' all run: ' + many(C.slice(0, n), true).t);
    say(!a.c[0] && !s.c[0] && Math.abs(a.mean - 1.994) < 0.03 && Math.abs(s.mean - 1.994) < 0.03 && Math.abs((a.c[3] + a.c[4]) / N - 0.2368) < 0.01, 'as worked out by hand: none 0%, 1.99 a run, three or more 23.7% (' + N + ' runs)');
    console.log('CHECK done');
  }
};
