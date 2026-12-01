// Solfall - how Oren's fight ends: stills and checks. Use a throwaway browser profile.
//   tools/run-page.html?js=vigil-end.js&shot=hold|climb|reach|shed|tide|burn|blow|salute|ending|dawn
//     &hero= &form=1 (second weapon) &skins&skin=1 &lit= (flames already gold) &from= &every= &n= &cols= &px= &zoom= &at= &up=
//   tools/run-page.html?js=vigil-end.js&part=climb|cases|others|moves   (say what they found in the console)
window.PAGE = async function (q) {
  'use strict';
  const D = 1 / 120, P = G.player, num = (k, d) => (q.get(k) == null ? d : +q.get(k));
  const hero = q.get('hero') || 'vesper', say = (ok, s) => console.log('CHECK ' + (ok ? 'ok   ' : 'FAIL ') + s);
  G.debug.freeze = true; G.debug.god = !q.get('mortal'); G.debug.forceAttack = 'none';
  const step = (n) => { for (let i = 0; i < (n || 1); i++) { G.hitstop = 0; G.step(D); } };
  const until = (f, limit) => { let t = 0; while (!f() && t < (limit || 20)) { step(); t += D; } return f() ? t : -1; };

  function begin(h, diff) {
    if (diff != null) G.settings.difficulty = diff;
    G.settings.hero = h; G.run.hero = h;
    if (q.get('form')) { G.formOpen = () => true; G.settings.form = { [h]: true }; }
    if (q.get('skin')) G.mastery.wear(h, G.VIGIL_COSTUME[h]);
    G.debug.forceAttack = 'none';
    G.startPractice(2, 'vigil');
    until(() => G.boss.active && !G.boss.invuln && !G.boss.inScene, 20);
    P.x = num('px', 420); P.y = G.FLOOR; P.vx = P.vy = 0;
    return G.boss;
  }
  // a plain blow on something he is made of
  const strike = (amount, t) => { const B = G.boss; t = t || B.targets()[0]; return t && B.damage(amount, t, { x: t.cx, y: t.cy, dir: 1 }); };
  function toHold() { const B = G.boss; strike(1e6); return B; }
  const flame = () => G.boss.targets().find((t) => t.id === 'flame' + G.boss.tree.lit);
  function lightNext() { const B = G.boss, f = B.tree.flames[B.tree.lit]; for (let i = 0; i < 9 && !f.lit; i++) { f.cage = 0; strike(10, { id: 'f', kind: 'extra', ref: f, cx: f.x, cy: f.y }); } }
  function toClimb(lit) { const B = G.boss; toHold(); until(() => B.tree && B.tree.on); for (let i = 0; i < (lit || 0); i++) { lightNext(); step(110); } return B; }
  function toDown() { const B = G.boss; toClimb(5); return until(() => B.down, 12); }

  // ------------------------------------------------------------------ stills
  const shot = q.get('shot');
  if (shot) {
    const B = begin(hero), cv = document.getElementById('game') || document.querySelector('canvas');
    const n = num('n', 12), cols = num('cols', 4), every = num('every', 0.4), zoom = num('zoom', 1), up = num('up', 0);
    let after = null;
    if (shot === 'hold') { B.body.x = num('bx', 900); toHold(); }
    if (shot === 'climb') { toClimb(num('lit', 0)); const L = G.arena.LAYOUTS.vigil[3], lv = num('lv', 0); if (lv) after = () => { const g = L[lv - 1]; P.x = g[0] + g[1] / 2; if (P.y > g[2] + 2) { P.y = g[2]; P.vy = 0; } }; }
    if (/reach|shed|tide/.test(shot)) {
      toClimb(num('lit', 2));
      const L = G.arena.LAYOUTS.vigil[3], lv = num('lv', 2), c0 = G.kit.chance;
      G.kit.chance = (p, tag) => (tag === 'climb' ? shot === 'reach' : tag === 'again' ? false : tag === 'eyes' ? true : c0(p, tag));
      after = () => { if (shot === 'tide') { P.x = 300; P.y = G.FLOOR; return; } const g = L[lv - 1]; P.x = g[0] + g[1] / 2; if (P.y > g[2] + 2) { P.y = g[2]; P.vy = 0; } };
    }
    if (shot === 'burn') toClimb(5);
    if (shot === 'blow' || shot === 'salute') { toDown(); step(60); if (q.get('tap')) strike(5); else B.finishOff(true); if (shot === 'salute') until(() => !G.finish.busy && B.stays, 20); }
    if (shot === 'dawn') G.epilogue.start(null); // (Sol's: up to 9.4 s, when the end screen would come)
    if (shot === 'ending') { G.epilogue.start(null, B.ending, () => {}); }
    let from = num('from', 0); while (from > 0) { if (after) after(); step(); from -= D; }
    const sheet = document.createElement('canvas'), w = 1600 / cols, h = w * 9 / 16, rows = Math.ceil(n / cols);
    sheet.width = 1600; sheet.height = Math.round(h * rows);
    sheet.style.cssText = 'position:fixed;left:0;top:0;width:100vw;z-index:99999'; document.body.appendChild(sheet);
    const x = sheet.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1600, sheet.height);
    for (let i = 0; i < n; i++) {
      G.render();
      const cw = cv.width, ch = cv.height, sw = cw / zoom, sh = ch / zoom, sx = G.clamp(num('at', 640) / 1280 * cw - sw / 2, 0, cw - sw), sy = G.clamp((G.FLOOR + 40 - up) / 720 * ch - sh, 0, ch - sh);
      const X = (i % cols) * w, Y = Math.floor(i / cols) * h;
      x.drawImage(cv, sx, sy, sw, sh, X, Y, w - 2, h - 2);
      x.fillStyle = '#fff'; x.font = '12px sans-serif'; x.fillText((i * every + num('from', 0)).toFixed(2), X + 5, Y + 14);
      for (let t = 0; t < every - 1e-6; t += D) { if (after) after(); step(); }
    }
    console.log('SHOT done' + (/[?&]finale/.test(location.search) ? ', health ' + (B.hp / B.maxHp * 100).toFixed(1) + '%' : ''));
    return;
  }

  // ------------------------------------------------------------------ checks
  const part = q.get('part');
  window.addEventListener('error', (e) => say(false, 'error: ' + e.message));

  // Every hero from the hold to the ring, with each weapon, on each difficulty: nothing sticks.
  if (part === 'cases') {
    for (const h of (q.get('heroes') || 'vesper,aster,lune,eos').split(',')) for (const how of ['E', 'blow']) {
      try {
        const B = begin(h), hold = B.holdHp();
        toHold();
        const held = B.hp === hold && !!B.tree && !B.dying;
        const t1 = until(() => B.tree && B.tree.on);
        strike(1e6, { id: 'body', kind: 'body', ref: B.body, cx: B.body.x, cy: 500 });
        const safe = B.hp === hold;
        const f1 = B.tree.flames[1]; strike(99, { kind: 'extra', ref: f1, cx: f1.x, cy: f1.y });
        const shut = f1.hits === 0;
        B.forceStagger(); B.breakPattern(1);
        const firm = !B.staggered && !!B.tree;
        for (let i = 0; i < 5; i++) { lightNext(); step(110); }
        const t2 = until(() => B.down, 12);
        if (how === 'E') B.finishOff(true); else strike(5);
        step(2);
        const busy = G.finish.busy, t3 = until(() => !G.finish.busy, 20), fr = B.freed, gr = B.m.grow;
        const t4 = until(() => B.dead, 30), t5 = until(() => G.state === 'won' || G.state === 'hub', 6);
        const ok = held && t1 > 0 && safe && shut && firm && t2 > 0 && busy && t3 > 0 && fr && gr === 0 && t4 > 0 && t5 >= 0;
        say(ok, h + ' by ' + how + ': hold ' + held + ', scene ' + t1.toFixed(1) + 's, body safe ' + safe + ', shut flame ' + shut + ', firm ' + firm + ', down after ' + t2.toFixed(1) + 's, last blow ' + busy + ' ' + t3.toFixed(1) + 's, freed ' + fr + ', dead after ' + t4.toFixed(1) + 's');
      } catch (e) { say(false, h + ' by ' + how + ': ' + e.stack.slice(0, 400)); }
    }
    try {
      // staggered, or in the air, as it comes
      const E1 = begin('eos'); E1.forceStagger(); step(30); toHold(); const s = !E1.staggered; const t3 = until(() => E1.tree && E1.tree.on);
      say(s && t3 > 0, 'held while staggered: climb after ' + t3.toFixed(1) + 's');
      const F1 = begin('lune'); F1.body.y = G.FLOOR - 160; F1.body.x = 1100; toHold(); const t4 = until(() => F1.tree && F1.tree.on);
      say(t4 > 0 && Math.abs(F1.body.y - G.FLOOR) < 1 && Math.abs(F1.body.x - 640) < 1, 'held in the air: climb after ' + t4.toFixed(1) + 's at ' + F1.body.x.toFixed(0) + ',' + F1.body.y.toFixed(0));
      // a new fight in the middle of it starts clean
      const H1 = begin('vesper'); toClimb(2); begin('vesper');
      const pl = G.arena.platforms.filter((p) => p.bare).length;
      say(!H1.tree && !H1.spent && H1.steadfast === false && H1.hp === H1.maxHp && !pl || (!H1.tree && !pl), 'restart mid-climb: tree ' + !!H1.tree + ', spent ' + H1.spent + ', bare ledges ' + pl + ', hp ' + H1.hp + '/' + H1.maxHp);
      say(!G.moments.push, 'no ONE LAST PUSH');
    } catch (e) { say(false, e.stack.slice(0, 500)); }
    console.log('CHECK done');
    return;
  }

  // Real Dawnbreaks, on the real key: one that takes him to the hold, one in the climb, one begun as it
  // burns off him (the last blow must still come after it). Once he is down none can begin, as with any boss.
  if (part === 'dawn') {
    const ult = () => { P.ult = 100; G.input.pressed.ult = true; G.input.down.ult = true; step(); G.input.down.ult = false; return until(() => P.ulting, 2); };
    for (const h of (q.get('heroes') || 'vesper,aster,lune,eos').split(',')) for (const when of ['hold', 'climb', 'burn', 'down']) {
      try {
        const B = begin(h);
        if (when === 'hold') B.hp = B.holdHp() + 40;
        if (when === 'climb') toClimb(1);
        if (when === 'burn') { toClimb(4); lightNext(); step(12 + num('late', 300)); }
        if (when === 'down') toDown();
        P.x = B.body.x - 150; P.y = G.FLOOR; P.facing = 1;
        const began = ult();
        if (when === 'down') { say(began < 0 && B.down, h + ', Dawnbreak, down: refused ' + (began < 0)); continue; }
        let early = false, freedIn = false;
        const u = until(() => { if (P.ulting && B.tree && when === 'hold' && B.tree.k > 0) early = true; if (P.ulting && B.freed) freedIn = true; return !P.ulting; }, 20);
        const lit = B.tree ? B.tree.lit : -1, hp = Math.round(B.hp / B.maxHp * 1000) / 10;
        let end = '', ok = began >= 0 && u >= 0 && !early && !freedIn;
        if (when === 'hold') { const t = until(() => B.tree && B.tree.on, 12); end = 'climb ' + t.toFixed(1) + 's after it ended'; ok = ok && t >= 0; }
        if (when === 'climb') { ok = ok && !!B.tree && !B.dying; end = lit + ' flames gold'; }
        if (when === 'burn') { const t = until(() => B.down, 12), top = B.toppled; B.finishOff(true); step(2); const busy = G.finish.busy; until(() => B.dead, 40); end = 'down ' + t.toFixed(1) + 's after it ended, last blow ' + busy + ', over ' + B.dead; ok = ok && t >= 0 && top && busy && B.freed && B.dead; }
        say(ok, h + ', Dawnbreak, ' + when + ': began ' + (began >= 0) + ', took ' + u.toFixed(1) + 's, scene cut into it ' + (early || freedIn) + ', health ' + hp + '%, ' + end);
      } catch (e) { say(false, h + ' ' + when + ': ' + e.stack.slice(0, 400)); }
    }
    console.log('CHECK done');
    return;
  }

  // A practice win to its end: the salute, the ending, the ring. What the save holds before and after; dying in the climb.
  if (part === 'flow') {
    const keys = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^solfall/.test(k)) o[k] = localStorage.getItem(k); } return o; };
    G.debug.freeze = false;
    for (const skip of [false, true]) {
      const B = begin('lune'), a = keys();
      toDown(); B.onLastHit(); until(() => B.dead, 40); until(() => G.epilogue.on, 6);
      const on = G.epilogue.on;
      if (skip) { step(150); G.epilogue.skip(); }
      const t = until(() => !G.epilogue.on, 20), b = keys();
      const diff = Object.keys(Object.assign({}, a, b)).filter((k) => a[k] !== b[k]);
      say(on && t >= 0 && G.state === 'hub', (skip ? 'skipped' : 'played') + ': ending shown ' + on + ', then ' + G.state + ' after ' + t.toFixed(1) + 's. Save keys changed: ' + (diff.join(', ') || 'none') + ' ' + JSON.stringify(diff.map((k) => (b[k] || '').slice(0, 120))));
    }
    G.debug.freeze = true; G.debug.god = false;
    const B = begin('vesper'); toClimb(2); P.hp = 1; P.iframes = P.inv = 0; P.tryHit(5, 640, { kind: 'test' });
    const t = until(() => G.state === 'dead', 5); step(360);
    say(t >= 0, 'died in the climb: ' + G.state + ', tree ' + !!B.tree + ', screen ' + G.ui.current);
    begin('vesper'); say(!G.boss.tree && G.boss.m.grow === 1 && !G.boss.freed, 'and started again clean');
    console.log('CHECK done');
    return;
  }

  // The other bosses still die as they did: E, and a plain blow.
  if (part === 'others') {
    for (const id of (q.get('only') ? Array(6).fill(q.get('only')) : G.BOSS_IDS.concat(['sol', 'champion'])).filter((x, i, a) => (q.get('only') || a.indexOf(x) === i) && G.bosses[x])) for (const how of ['E', 'blow']) {
      try {
        G.settings.hero = G.run.hero = hero; G.startPractice(1, id);
        // (Sol's form goes with her phase: she has to be started in her last)
        if (id === 'sol') G.startPractice(G.phasesOf(G.boss), id);
        const B = G.boss;
        if (!B.kit) { say(true, id + ' is not built on the kit (' + how + ')'); continue; }
        until(() => B.active && !B.invuln, 40);
        P.x = 500; B.phase = G.phasesOf(B); B.hp = 1;
        let tries = 1; // (one that guards may turn a blow)
        while (!strike(50) && tries < 40) { tries++; step(30); }
        const t1 = until(() => B.down || B.dead, 10), top = B.toppled;
        const had = B.targets().length;
        if (top) { if (how === 'E') B.finishOff(true); else strike(5); }
        const took = !B.toppled, fin = G.finish.busy, t2 = until(() => B.dead, 60);
        say(t2 >= 0, id + ' by ' + how + ': toppled ' + top + ', finishing blow ' + fin + ', blows ' + tries + ', dead after ' + (t1 + t2).toFixed(1) + 's' + (t2 < 0 ? ' (down ' + t1.toFixed(1) + 's, targets ' + had + ', blow taken ' + took + ', down ' + B.down + ')' : ''));
      } catch (e) { say(false, id + ' by ' + how + ': ' + e.stack.slice(0, 300)); }
    }
    console.log('CHECK done');
    return;
  }

  // The whole climb on real keys, by a simple player: jumps from ledge to ledge, stands by the flame, attacks.
  // With dodge=1 it also steps out of what is coming, and how often it was hit is counted.
  if (part === 'climb') {
    G.debug.god = false;
    const keys = G.input.down, pr = G.input.pressed, L = G.arena.LAYOUTS.vigil[3], FL = G.FLOOR;
    for (const diff of (q.get('diffs') || '0,1,2').split(',').map(Number)) for (const h of (q.get('heroes') || 'vesper,aster,lune,eos').split(',')) {
      try {
        const B = begin(h, diff); toHold(); until(() => B.tree && B.tree.on);
        let goal = 0, hits = 0, t = 0, jumpCd = 0, atkCd = 0, top = 0; const times = [], by = {}, max = P.maxHp;
        const try0 = P.tryHit;
        while (B.tree && B.tree.on && B.tree.lit < 5 && t < 120) {
          const T = B.tree, f = T.flames[T.lit];
          P.hp = P.maxHp; const hp0 = P.hp;
          for (const k of ['left', 'right', 'jump', 'attack', 'up', 'down']) keys[k] = false;
          const lv = L.findIndex((g) => P.onGround && Math.abs(P.y - g[2]) < 4), on = P.onGround ? lv + 1 : -1;
          const want = f.i + 1;
          let tx = f.x + (f.x > L[f.i][0] + L[f.i][1] / 2 ? -46 : 46);
          if (f.i === 4) tx = f.x - 42;
          if (on >= 0 && on < want) { // under the next ledge up: its inner edge
            const g = L[on]; tx = g[0] + g[1] / 2;
            const d = Math.sign(tx - P.x), c = on ? L[on - 1] : null, edge = c ? (d > 0 ? c[0] + c[1] - P.x : P.x - c[0]) < 26 : Math.abs(P.x - tx) < 90;
            if (edge && jumpCd <= 0) { pr.jump = true; keys.jump = true; jumpCd = 0.9; }
            goal = on;
          } else if (on < 0) { const g = L[Math.min(goal, want - 1)]; if (g && on !== want) tx = g[0] + g[1] / 2; keys.jump = P.vy < 0; if (P.vy > -60 && jumpCd > 0 && jumpCd < 0.62 && P.y > L[want - 1][2] + 4) { pr.jump = true; keys.jump = true; jumpCd = 0; } }
          let mv = 0;
          if (Math.abs(P.x - tx) > 10) mv = Math.sign(tx - P.x);
          if (q.get('dodge')) for (const z of G.hazards.list || []) {
            const d = z.danger && z.danger(P); if (!d || d[2] > 0.5) continue;
            if (z.bot && z.bot(P) === 'jump') { if (P.onGround) { pr.jump = true; keys.jump = true; jumpCd = 0.4; } } else if (!z.bot && Math.abs(P.x - d[0]) < d[1] + 24) mv = Math.sign(P.x - d[0]) || 1;
          }
          keys.left = mv < 0; keys.right = mv > 0;
          if (on === want && Math.abs(P.x - tx) < 22 && mv === 0) { P.facing = Math.sign(f.x - P.x); atkCd -= D; if (atkCd <= 0) { pr.attack = true; atkCd = 0.34; } keys.attack = h === 'lune' ? atkCd > 0.12 : false; }
          jumpCd -= D; t += D;
          const lit = T.lit;
          G.hitstop = 0; G.step(D);
          if (P.hp < hp0) { hits++; const k = P.lastHit && P.lastHit.kind || '?'; by[k] = (by[k] || 0) + 1; }
          if (T.lit > lit) times.push(t.toFixed(1));
        }
        for (const k in keys) keys[k] = false;
        P.tryHit = try0; void top; void max;
        say(times.length === 5, h + ' on ' + G.diff().name + ': flames lit at ' + times.join(', ') + 's, hit ' + hits + ' times ' + JSON.stringify(by));
      } catch (e) { say(false, h + ' on ' + diff + ': ' + e.stack.slice(0, 400)); }
    }
    console.log('CHECK done');
  }
};
