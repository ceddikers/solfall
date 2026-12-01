// Solfall - checks of the corrupted skins and the Wardrobe, for tools/run-page.html?skins&js=skin-check.js
// (run it in a throwaway browser profile: it resets progress at the end). Prints its findings to the console.
//   the fight plays out the same in a skin as out of it; what drawing costs; a warning is seen through a black
//   shape; the closet by keys, mouse and pad, for every hero; that ?skins saves nothing.
window.PAGE = async function (q) {
  'use strict';
  const D = 1 / 120, I = G.input, P = G.player, say = (ok, t) => console.log('CHECK ' + (ok ? 'ok   ' : 'FAIL ') + t);
  const heroes = (q.get('heroes') || 'vesper').split(','), part = q.get('part') || 'all', does = (p) => part === 'all' || part === p;
  G.debug.freeze = true;
  const start = (boss) => {
    G.seed(77); G.t = 0; G.startPractice(1, boss || 'knight');
    let t = 0; while (t < 20 && (!G.boss.active || G.boss.invuln)) { G.step(D); t += D; }
  };
  // look=1..3: a costume in place of the corrupted skin (kills, cost)
  const look = Number(q.get('look') || 0);
  if (look) G.mastery.unlocked = (h) => G.mastery.looks(h).filter(Boolean);
  const wear = (h, on) => G.mastery.wear(h, on ? (look ? G.mastery.looks(h)[look] : G.VIGIL_COSTUME[h]) : null);
  const R0 = Math.random;

  // ---- the same fight, in and out of the skin
  const fight = (hero, skin, form) => {
    G.settings.hero = hero; G.run.hero = hero; G.settings.form = form ? { [hero]: true } : {};
    wear(hero, skin);
    G.debug.god = false; G.debug.forceAttack = ''; start();
    const log = [];
    for (let i = 0; i < 120 * 24 && !P.dead; i++) {
      const s = i % 720, set = (a, v) => { if (v && !I.down[a]) I.pressed[a] = true; if (!v && I.down[a]) I.released[a] = true; I.down[a] = !!v; };
      P.hp = Math.max(P.hp, 3); if (s === 500) P.ult = 100; if (i % 240 === 0) P.ember = 999;
      const right = G.boss.body.x > P.x;
      set('right', right && s % 200 < 120); set('left', !right && s % 200 < 120);
      set('attack', s % 34 < 4 && s < 480); set('dash', s % 160 === 80); set('jump', s % 260 > 200 && s % 260 < 216);
      set('up', s > 300 && s < 340); set('flare', s % 190 > 150 && s % 190 < 156); set('ult', s > 505 && s < 512);
      G.step(D);
      if (i % 12 === 0) G.render();
      if (i % 20 === 0) log.push([P.x.toFixed(2), P.y.toFixed(2), P.hp, G.boss.hp, G.boss.body.x.toFixed(2)].join(','));
    }
    for (const a in I.down) { I.down[a] = false; I.pressed[a] = false; }
    return { log, worn: ((G.hero() || {}).costume || {}).id || 'plain' };
  };
  // One fight to a page, so nothing is left over from the last: load it with skin=0 twice (they must match, or
  // the test says nothing) and then with skin=1, and compare the sums printed. hero, form=1: which.
  if (part === 'fight') {
    const hero = q.get('hero') || 'vesper', form = !!q.get('form');
    if (form) G.formOpen = () => true;
    // a fight takes a new seed from the clock as it starts (game.js startFight): here it is always the same one.
    // Math.random (sparks, and where an arrow sticks) goes by the step, not by how often it has been asked: a
    // skin asks more often, and must not be able to change the answer.
    const seed0 = G.seed, step0 = G.step; let n = 0;
    G.seed = () => seed0(77);
    G.step = (dt) => { n++; return step0(dt); };
    Math.random = () => { const v = Math.sin(n * 12.9898 + 1.7) * 43758.5453; return v - Math.floor(v); };
    const r = fight(hero, q.get('skin') === '1', form);
    Math.random = R0; G.seed = seed0; G.step = step0;
    let sum = 0; for (const c of r.log.join('|')) sum = (sum * 31 + c.charCodeAt(0)) >>> 0;
    console.log('CHECK fight ' + hero + (form ? ' second weapon' : '') + ' ' + r.worn + ': sum ' + sum + ', ' + r.log.length + ' samples, ending ' + r.log[r.log.length - 1]);
    console.log('CHECK done'); return;
  }

  // ---- the kills, drawn in the skin (hero=): each must play to its end without a fault
  if (part === 'kills') {
    const hero = q.get('hero') || 'vesper'; let good = 0, bad = 0;
    G.settings.hero = hero; G.run.hero = hero; wear(hero, true); G.debug.forceAttack = 'none'; G.debug.god = true;
    for (const boss of G.BOSS_IDS) {
      try {
        start(boss); P.x = G.clamp((G.boss.core || G.boss.body).x - 120, 100, 1180);
        if (!G.finish.start()) { say(false, hero + ' on ' + boss + ': no blow began'); bad++; continue; }
        let n = 0; while (G.finish.busy && n < 120 * 40) { G.step(D); if (n++ % 10 === 0) G.render(); }
        if (G.finish.busy) { say(false, hero + ' on ' + boss + ': never ended'); bad++; } else good++;
      } catch (e) { bad++; say(false, hero + ' on ' + boss + ': ' + e.stack.slice(0, 300)); }
    }
    say(!bad, hero + ' (' + ((G.hero().costume || {}).id) + '): ' + good + ' kills played to their end, ' + bad + ' did not');
    console.log('CHECK done'); return;
  }

  // ---- what it costs to draw
  if (does('cost')) {
    const cost = (skin) => {
      G.settings.hero = heroes[0]; G.run.hero = heroes[0]; wear(heroes[0], skin); G.debug.god = true; G.debug.forceAttack = 'none'; start();
      P.x = 600; P.ember = 999;
      const ctx = document.querySelector('canvas').getContext('2d'), ms = { fight: [], ult: [] };
      const shot = (set) => { const t = performance.now(); G.render(); if (ctx) ctx.getImageData(0, 0, 1, 1); set.push(performance.now() - t); };
      for (let i = 0; i < 360; i++) { if (i % 30 === 0) I.pressed.attack = true; if (i % 90 === 45) I.pressed.dash = true; G.step(D); if (i % 6 === 0) shot(ms.fight); }
      P.ult = 100; I.pressed.ult = true;
      for (let i = 0; i < 260; i++) { G.step(D); if (i % 4 === 0) shot(ms.ult); }
      const med = (a) => a.sort((x, y) => x - y)[a.length >> 1].toFixed(2), top = (a) => a[Math.floor(a.length * 0.95)].toFixed(2);
      return 'fight ' + med(ms.fight) + ' ms (95%: ' + top(ms.fight) + '), ultimate ' + med(ms.ult) + ' ms (95%: ' + top(ms.ult) + ')';
    };
    // pair=1: only the time the game takes to say what to draw (no reading back, so not the browser's painting of it),
    // turn about, five times each: the middle of them
    if (q.get('pair')) {
      const once = (skin) => {
        G.settings.hero = heroes[0]; G.run.hero = heroes[0]; wear(heroes[0], skin); G.debug.god = true; G.debug.forceAttack = 'none'; start();
        P.x = 600; P.ember = 999; const f = [], u = [], shot = (set) => { const t = performance.now(); G.render(); set.push(performance.now() - t); };
        for (let i = 0; i < 240; i++) { if (i % 30 === 0) I.pressed.attack = true; if (i % 90 === 45) I.pressed.dash = true; G.step(D); if (i % 4 === 0) shot(f); }
        P.ult = 100; I.pressed.ult = true;
        for (let i = 0; i < 260; i++) { G.step(D); if (i % 4 === 0) shot(u); }
        const mean = (x) => { x.sort((m, n) => m - n); x = x.slice(0, Math.ceil(x.length * 0.9)); return x.reduce((m, n) => m + n, 0) / x.length; };
        return [mean(f), mean(u)];
      };
      once(false); once(true);
      const A = [], B = []; for (let i = 0; i < 5; i++) { A.push(once(false)); B.push(once(true)); }
      const mid = (x, j) => x.map((v) => v[j]).sort((m, n) => m - n)[2].toFixed(2);
      console.log('CHECK pair ' + heroes[0] + ' ' + ((G.hero().costume || {}).id) + ': fight ' + mid(A, 0) + ' ms plain, ' + mid(B, 0) + ' worn; ultimate ' + mid(A, 1) + ' plain, ' + mid(B, 1) + ' worn');
      console.log('CHECK done'); return;
    }
    cost(false); cost(true);
    console.log('CHECK cost, plain: ' + cost(false)); console.log('CHECK cost, skin:  ' + cost(true));
  }

  // ---- a warning under a black shape is drawn again inside it
  if (does('warn')) {
    const cv = document.createElement('canvas'); cv.width = 200; cv.height = 200;
    const x = cv.getContext('2d'), keep = G.hazards.list, d0 = G.hazards.draw;
    G.hazards.list = [{}]; G.hazards.draw = (c, l) => { if (l === 'under') { c.fillStyle = '#f00'; c.fillRect(0, 0, 200, 200); } };
    const at = (px, py) => Array.from(x.getImageData(px, py, 1, 1).data).join(',');
    for (const turned of [false, true]) {
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 200, 200);
      x.setTransform(1.5, 0, 0, 1.5, 10, 5);
      G.skins.begin(x);
      x.save(); x.translate(50, 50); if (turned) { x.rotate(0.5); x.scale(-1.3, 1.3); }
      const p = new Path2D(); p.rect(-15, -15, 30, 30); G.skins.core(x, p, 1); x.restore();
      G.skins.warn(x);
      const inside = at(85, 80), outside = at(180, 180);
      say(inside === '255,0,0,255' && outside === '0,0,0,0', 'a warning over a black shape' + (turned ? ', turned and flipped' : '') + ': inside ' + inside + ', outside ' + outside);
    }
    G.hazards.list = keep; G.hazards.draw = d0;
  }

  // ---- the closet
  if (does('closet')) {
    const key = (code) => { for (const t of ['keydown', 'keyup']) { window.dispatchEvent(new KeyboardEvent(t, { code, key: code.replace('Arrow', ''), bubbles: true, cancelable: true })); G.ui.update(1 / 60); G.step(D); } };
    const foc = () => { const e = document.querySelector('#s-closet .item.focus'); return e ? e.dataset.act : null; };
    const tab = () => { const e = document.querySelector('#closetTabs .sel'); return e && e.dataset.act; };
    const worn = () => (G.mastery.worn('vesper') || {}).id || 'own colours';
    const spin = (n) => { for (let i = 0; i < n; i++) { G.t += 1 / 60; G.ui.update(1 / 60); } };
    const runNow = () => JSON.stringify([G.run.hero, G.run.relics, G.run.relic, G.run.boons, G.settings.hero]);
    G.debug.god = false; G.settings.hero = 'vesper'; G.run.hero = 'vesper'; wear('vesper', false);
    G.toHub('fire'); for (let i = 0; i < 60; i++) G.step(D);
    G.HEROES.forEach((h, i) => {
      G.closet.open(h.id);
      say(tab() === 'chero' + i, 'opened for ' + h.id + ': tab ' + tab() + ', focus ' + foc());
    });
    const runWas = runNow(), things = JSON.stringify([P.x, P.y, P.slashes.length, G.shots.length, G.fx.parts.length]);
    G.closet.open('vesper');
    let err = null;
    try {
      for (let i = 0; i < 4; i++) for (let l = 0; l < G.mastery.looks(G.HEROES[i].id).length; l++) { G.closet.act('chero' + i); G.closet.focus('cskin' + l); G.closet.act('ctry'); spin(150); }
    } catch (e) { err = e; }
    say(!err, 'every look of every hero shown and tried' + (err ? ': ' + err.stack : ''));
    say(JSON.stringify([P.x, P.y, P.slashes.length, G.shots.length, G.fx.parts.length]) === things, 'the live hero and effects were left alone: ' + things);
    G.closet.open('vesper');
    G.ui.setFocus(0);
    const path = [foc()]; for (let i = 0; i < 10; i++) { key('ArrowDown'); path.push(foc()); }
    say(path[1] === 'cskin0' && path[8] === 'chero0', 'keys, Down from the first name: ' + path.join(' > '));
    G.closet.open('vesper'); G.ui.setFocus(0); key('ArrowRight'); key('ArrowDown');
    say(tab() === 'chero1' && foc() === 'cskin0', 'keys, Right then Down: ' + tab() + ', ' + foc()); key('ArrowUp'); say(foc() === 'chero1', 'keys, Up goes back to the name: ' + foc());
    G.closet.open('vesper');
    const at = G.ui.items().findIndex((e) => e.dataset.act === 'cskin4');
    G.ui.setFocus(at); const was = worn(); key('Enter');
    say(worn() === 'vigil-vesper', 'keys, Enter wears the one in focus: ' + was + ' > ' + worn());
    document.querySelector('[data-act=cskin0]').click(); spin(2);
    say(worn() === 'own colours', 'mouse, a click on their own colours wears them: ' + worn());
    document.querySelector('[data-act=cskin1]').click(); spin(2);
    const shownName = document.getElementById('closetName').textContent;
    say(worn() === 'own colours' && shownName === G.COSTUMES.vesper[0].name, 'mouse, a click on a locked look shows it (' + shownName + ') and wears nothing: ' + worn());
    // a pad: up, down, then A on the look in focus
    const pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad], configurable: true });
    const padPress = (b) => { for (const v of [true, false]) { pad.buttons[b].pressed = v; I.poll(); G.ui.update(1 / 60); G.step(D); } };
    G.ui.setFocus(at); const f0 = foc(); padPress(12); const f1 = foc(); padPress(13); const f2 = foc(); padPress(0);
    say(f0 !== f1 && f2 === f0 && worn() === 'vigil-vesper', 'pad: ' + f0 + ', up to ' + f1 + ', down to ' + f2 + ', A wears ' + worn());
    say(runNow() === runWas, 'the run and the hero played are as they were');
    key('Escape'); say(G.ui.current !== 'closet', 'Escape leaves it (now: ' + G.ui.current + ')');
  }

  // ---- nothing of ?skins is saved; a reset locks them again
  if (does('save')) {
    wear('vesper', true);
    const saved = Object.keys(localStorage).filter((k) => /vigil-|"won"/.test(localStorage.getItem(k)));
    say(saved.length === 0, '?skins saved nothing' + (saved.length ? ', but found: ' + saved.join(' ') : ''));
    G.store.save('vigil', { won: { vesper: 1 }, met: true, seen: true });
    const won = G.skins.won('vesper');
    G.meta.reset();
    say(won && !G.skins.won('vesper') && !G.skins.record().met && G.skins.record().seen === true, 'a win is read at once; a reset takes it away, and his change stays seen');
  }
  console.log('CHECK done');
};
