// Solfall - stills of a hero's costume, for tools/run-page.html?skins&js=skin-shots.js&shot=...
// shot=closet (hero, look: which of the list, t: seconds into the attack), shot=sheet (hero: every pose and skill
// in a practice fight, as a contact sheet; plain=1 for their own colours, boss, zoom).
window.PAGE = async function (q) {
  'use strict';
  const D = 1 / 120, hero = q.get('hero') || 'vesper', I = G.input, P = G.player;
  G.debug.freeze = true;
  G.settings.hero = hero; G.run.hero = hero;
  // (form=1: with the second weapon. Only in a throwaway profile: the test browser's save is its own)
  if (q.get('form')) { G.formOpen = () => true; G.settings.form = { [hero]: true }; }
  if (q.get('shot') === 'closet') {
    G.toHub('fire'); for (let i = 0; i < 60; i++) G.step(D);
    G.closet.open(hero);
    const look = q.get('look');
    if (look != null) G.ui.setFocus(4 + Number(look));
    if (look != null) G.closet.focus('cskin' + look);
    const n = Math.round(Number(q.get('t') || 0) * 60);
    if (n) { G.closet.act('ctry'); }
    for (let i = 0; i < Math.max(2, n); i++) { G.t += 1 / 60; G.ui.update(1 / 60); }
    G.render();
    return;
  }
  // ---- a contact sheet of the skills, in a fight
  // (look=: which of the hero's looks, in place of the corrupted one)
  if (q.get('look')) { G.mastery.unlocked = (h) => G.mastery.looks(h).filter(Boolean); G.mastery.wear(hero, G.mastery.looks(hero)[Number(q.get('look'))]); } else if (!q.get('plain')) G.mastery.wear(hero, G.VIGIL_COSTUME[hero]);
  const cv = document.querySelector('canvas#game') || document.querySelector('canvas');
  const cols = 5, w = 320, zoom = Number(q.get('zoom') || 1.15), h = 220, tiles = [];
  const snap = (label) => {
    G.render();
    const t = document.createElement('canvas'); t.width = w; t.height = h;
    const z = snap.z || zoom, k = cv.width / 1280, sw = w / z, sh = h / z, sx = G.clamp(snap.at == null ? P.x + 40 * P.facing - sw / 2 : snap.at - sw / 2, 0, 1280 - sw), sy = G.clamp(snap.y == null ? P.y + 34 - sh : snap.y - sh / 2, 0, 720 - sh);
    const x = t.getContext('2d'); x.drawImage(cv, sx * k, sy * k, sw * k, sh * k, 0, 0, w, h);
    x.fillStyle = '#fff'; x.font = '12px sans-serif'; x.fillText(label, 5, 14); tiles.push(t);
  };
  const step = (s) => { for (let i = 0; i < Math.round(s / D); i++) G.step(D); };
  const press = (a) => { I.down[a] = true; I.pressed[a] = true; G.step(D); I.down[a] = false; };
  const fresh = (px, f) => {
    G.debug.forceAttack = 'none'; G.debug.god = true;
    G.startPractice(1, q.get('boss') || 'knight');
    let t = 0; while (t < 20 && (!G.boss.active || G.boss.invuln)) { G.step(D); t += D; }
    P.x = px; P.y = G.FLOOR; P.vx = 0; P.facing = f || 1; P.ember = 999; P.ult = 100; G.cam.x = 0;
    snap.at = null; snap.y = null; step(0.3);
  };
  fresh(420); snap('rest');
  I.down.right = true; step(0.5); snap('run'); I.down.right = false;
  fresh(420); press('jump'); step(0.18); snap('jump');
  fresh(420); press('dash'); step(0.06); snap('dash'); step(0.08); snap('dash, after');
  fresh(420); const cut = (n, at) => { press('attack'); step(at); snap('cut ' + n); step(0.3); };
  cut(1, 0.11); cut(2, 0.1); press('attack'); step(0.13); snap('finisher'); step(0.08); snap('finisher, after'); step(0.06); snap('finisher, later');
  fresh(420); I.down.up = true; press('attack'); step(0.1); snap('up cut'); I.down.up = false;
  fresh(420); press('dash'); step(0.1); press('attack'); step(0.14); snap('thrust');
  const ults = { aster: [0.5, 0.2, 0.12, 0.12, 0.12, 0.15, 0.2, 0.25], lune: [0.6, 0.5, 0.35, 0.4, 0.4, 0.45, 0.25, 0.12, 0.12, 0.15], eos: [0.55, 0.3, 0.12, 0.4, 0.5, 0.12, 0.12, 0.12, 0.15, 0.28] };
  if (hero !== 'vesper') {
    const near = () => { fresh(600); P.x = G.boss.body.x - (hero === 'lune' ? 190 : 120); P.facing = 1; snap.at = (P.x + G.boss.body.x) / 2; step(0.05); };
    if (hero === 'aster') {
      near(); press('flare'); for (const s of [0.05, 0.07, 0.12, 0.16]) { step(s); snap('special'); }
      near(); P.heat = G.PLAYER.HEAT_MAX; press('flare'); step(0.12); snap('special, full Heat'); step(0.14); snap('special, full Heat');
      near(); I.down.attack = true; I.pressed.attack = true; step(1.2); snap('charging'); I.down.attack = false; I.released.attack = true; step(0.2); snap('charged blow');
    } else if (hero === 'lune') {
      near(); for (let i = 0; i < 7; i++) { press('attack'); step(0.06); if (i === 0 || i === 2) snap('arrow'); step(0.36); }
      snap('rooted'); press('flare'); for (const s of [0.05, 0.08, 0.12, 0.14, 0.14]) { step(s); snap('special'); }
    } else {
      near(); P.sheath = 6; I.down.attack = true; I.pressed.attack = true; step(1.3); snap('charging'); I.down.attack = false; I.released.attack = true;
      for (const s of [0.06, 0.08, 0.12, 0.16, 0.16, 0.12]) { step(s); snap('draw'); }
      near(); press('flare'); step(0.15); snap('special');
    }
    fresh(500); P.ult = 100; snap.z = 0.31; snap.at = 640; snap.y = 720;
    press('ult'); ults[hero].forEach((s, i) => { let t = 0; while (t < s) { G.step(D); t += D; } snap('ultimate ' + (i + 1)); });
    out(); return;
  }
  fresh(420); press('flare'); step(0.07); snap('special: before'); step(0.1); snap('special: out');
  const foe = G.boss.body; step(0.2); G.render(); step(0.35); snap.at = foe.x - 70; snap('planted'); snap.at = (foe.x + P.x) / 2;
  for (let i = 0; i < 1; i++) step(0.2);
  snap.at = foe.x - 60; press('flare'); step(0.1); snap('flight'); step(0.12); snap('arrives');
  fresh(600); const c = G.boss.body; snap.at = c.x; snap.y = G.FLOOR - 110;
  press('ult'); let n = 0;
  for (const [s, l] of [[0.75, 'ultimate'], [0.35, 'ultimate, cuts hang'], [0.5, 'ultimate 3'], [0.14, 'ultimate 4'], [0.12, 'ultimate 5'], [0.12, 'ultimate 6'], [0.15, 'ultimate 7']]) { let t = 0; while (t < s) { G.step(D); t += D; } n++; snap(l); }
  out();
  function out() {
  const rows = Math.ceil(tiles.length / cols), sh = document.createElement('canvas');
  sh.width = cols * w; sh.height = rows * h; sh.style.cssText = 'position:fixed;left:0;top:0;z-index:99999';
  tiles.forEach((t, i) => sh.getContext('2d').drawImage(t, (i % cols) * w, Math.floor(i / cols) * h));
  document.body.appendChild(sh);
  console.log('SHEET ' + tiles.length + ' tiles, worn ' + JSON.stringify((G.mastery.worn(hero) || {}).id));
  }
};
