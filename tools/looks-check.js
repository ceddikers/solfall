// Solfall - checks of the costumes as full skins (v3.5), for tools/run-page.html?skins&js=looks-check.js
// (run it in a throwaway browser profile).
//   part=hash  one scripted fight, drawn: a sum of the fight, and a sum of every command that draws the hero and what
//              they throw (each shape, colour, place and blend). hero=, form=1, look= (which of the hero's looks, 0
//              their own). Everything random or timed goes by the step here, so the same code gives the same two
//              sums. Run one twice first: if those differ, the test says nothing.
//   part=smooth  no idle or flourish jumps
//   part=warn  how much of a boss's warning can be seen through a look's attacks and its ultimate (hero=, form=1, look=)
//              The fight's sum must be the same in every look. The drawing's must not change for a look left alone.
window.PAGE = async function (q) {
  'use strict';
  const D = 1 / 120, I = G.input, P = G.player, say = (ok, t) => console.log('CHECK ' + (ok ? 'ok   ' : 'FAIL ') + t);
  const hero = q.get('hero') || 'vesper', form = !!q.get('form'), look = Number(q.get('look') || 0), part = q.get('part') || 'hash';
  G.debug.freeze = true;
  if (form) G.formOpen = () => true;
  G.mastery.unlocked = (h) => G.mastery.looks(h).filter(Boolean);

  // ---- shot=poses: each look large, with both weapons, at rest and moving, its idle move and its flourish.
  // looks=1,2,3 (which of them), form=1 for only the second weapon, z (how large)
  if (q.get('shot') === 'poses') {
    G.formOpen = () => true;
    G.toHub('fire'); for (let i = 0; i < 60; i++) G.step(D);
    const W = Number(q.get('w') || 250), HH = 270, z = Number(q.get('z') || 2.6), looks = (q.get('looks') || '1,2,3').split(',').map(Number), rows = [];
    for (const l of looks) for (const f of form ? [1] : [0, 1]) rows.push([l, f]);
    const base = { vx: 0, vy: 0, onGround: true, squash: 0, runT: 0, atk: null, primed: false, hurtFlash: 0, dash: false, x: 0, y: 0, facing: 1, slashes: [], shots: [] };
    const poses = [['rest', {}], ['run', { vx: 330, runT: 1.1 }], ['jump', { vy: -300, onGround: false }], ['dash', { dash: true, vx: 900, onGround: false }]];
    for (const u of [0.3, 0.5, 0.65]) poses.push(['idle ' + u, { fidget: { t: u * 2, dur: 2, cues: {} } }]);
    for (const k of [0.25, 0.5, 1]) poses.push(['flourish ' + k, { flT: k * G.PLAYER.FLOURISH_T }]);
    const out = document.createElement('canvas'); out.width = W * poses.length; out.height = HH * rows.length;
    const o = out.getContext('2d');
    rows.forEach(([l, f], r) => poses.forEach(([name, st], c) => {
      const h0 = G.HEROES.find((h) => h.id === hero), C = G.mastery.looks(hero)[l];
      G.settings.form = { [hero]: !!f };
      const h = G.dressed(f ? G.formed(h0) : h0, C), s = Object.assign({}, base, st);
      o.save(); o.beginPath(); o.rect(c * W, r * HH, W, HH); o.clip();
      o.fillStyle = '#241d36'; o.fillRect(c * W, r * HH, W, HH);
      o.fillStyle = '#120e1e'; o.fillRect(c * W, r * HH + HH - 30, W, 30);
      o.translate(c * W + W * 0.42, r * HH + HH - 30); o.scale(z, z);
      G.t = 3 + c * 0.2;
      s.scarf = G.heroTailRest(h, 0, 0, 1);
      G.drawHeroAs(o, h, s);
      o.restore();
      o.fillStyle = '#fff'; o.font = '12px sans-serif'; o.fillText((C ? C.name : 'plain') + (f ? ' 2' : '') + ': ' + name, c * W + 5, r * HH + 14);
    }));
    document.body.appendChild(out); out.style.cssText = 'position:fixed;left:0;top:0;z-index:99999';
    console.log('SHEET ' + rows.length * poses.length); return;
  }

  // part=warn: a warning is laid over the whole arena, under the fight (hazards.js 'under'), while the hero
  // fights, and through the whole ultimate. How much of it is still seen at the worst moment, in this look and in the
  // hero's own, and in the same costume without its v3.5 skin (its colours alone). col=r,g,b: the warning's colour;
  // map=1: show the worst moment of the ultimate, with what is hidden in white.
  if (part === 'warn') {
    const wc = (q.get('col') || '255,0,255'), keepAt = G.looks.at, keepOf = G.looks.of, keepTone = G.looks.tone;
    // The name across the screen and the black lines of a heavy blow go by the clock, and hide a warning in every look.
    // So the clock and the dice go by the step here, from the same start in each run: else it is luck which are caught.
    const step1 = G.step; let clock = 0, base1 = performance.now() + 1e5, rs = 1;
    performance.now = () => base1 + clock * D * 1000;
    Math.random = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; };
    G.step = (dt) => { clock++; rs = (clock * 2654435761 + 12345) >>> 0; return step1(dt); };
    G.settings.hero = hero; G.run.hero = hero; G.settings.form = form ? { [hero]: true } : {};
    const cv = document.querySelector('canvas'), ctx = cv.getContext('2d'), d0 = G.hazards.draw, off = document.createElement('canvas');
    off.width = 320; off.height = 180; const o = off.getContext('2d', { willReadFrequently: true });
    const run = (l, bare) => {
      base1 += clock * D * 1000 + 1e5; clock = 0; rs = 1; G.t = 0;
      G.looks.at = bare ? (() => ({})) : keepAt; G.looks.of = bare ? (() => null) : keepOf; G.looks.tone = bare ? (() => false) : keepTone;
      G.mastery.wear(hero, G.mastery.looks(hero)[l]);
      G.debug.god = true; G.debug.forceAttack = 'none'; G.seed(77); G.startPractice(1, 'knight');
      let t = 0; while (t < 20 && (!G.boss.active || G.boss.invuln)) { G.step(D); t += D; }
      P.x = G.boss.body.x - 150; P.ember = 999;
      const seen = () => {
        const keep = G.hazards.list, shot = (on) => {
          G.hazards.list = [{}]; G.hazards.draw = (c, lay) => { if (on && lay === 'under') { c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgb(' + wc + ')'; c.fillRect(G.cam.x - 80, -80, G.W + 160, G.H + 160); c.restore(); } };
          G.render(); G.hazards.list = keep; G.hazards.draw = d0;
          o.drawImage(cv, 0, 0, 320, 180); return o.getImageData(0, 0, 320, 180).data;
        };
        const a = shot(false), b = shot(true); let n = 0;
        const hid = new ImageData(320, 180);
        for (let i = 0; i < a.length; i += 4) { const ok = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60; if (ok) n++; hid.data[i] = hid.data[i + 1] = hid.data[i + 2] = ok ? 0 : 255; hid.data[i + 3] = 255; }
        last = { a: new ImageData(new Uint8ClampedArray(a), 320, 180), b: new ImageData(new Uint8ClampedArray(b), 320, 180), hid };
        return n / (a.length / 4);
      };
      let last = null; const worst = { fight: 1, ult: 1, f: [], u: [], maps: [] };
      for (let i = 0; i < 480; i++) { if (i % 24 === 0) I.pressed.attack = true; if (i % 110 === 60) I.pressed.dash = true; if (i % 200 === 150) I.pressed.flare = true; G.step(D); if (i % 6 === 0) { const s = seen(); worst.f.push(s); worst.fight = Math.min(worst.fight, s); } }
      for (let i = 0; i < 120; i++) G.step(D);
      P.ult = 100; I.pressed.ult = true;
      let n = 0; for (let i = 0; i < 500; i++) { G.step(D); if (G.flow.dark > 0.3) n++; if (i % 4 === 0) { const s = seen(); worst.u.push(s); if (q.get('map')) worst.maps.push(last); if (s < worst.ult) { worst.ult = s; worst.at = i; } } }
      return Object.assign(worst, { n });
    };
    const order = (q.get('order') || 'acb').split(''), got = {};
    for (const k of order) got[k] = k === 'a' ? run(0) : k === 'c' ? run(look, true) : run(look);
    // Moment by moment, for the worst moment is always the name across the screen, and would hide any other: the same
    // step of the same fight in each, and the most this look hides that the hero's own does not.
    const gap = (x, y) => { let g = -1, at = 0; x.forEach((v, i) => { if (v - y[i] > g) { g = v - y[i]; at = i; } }); return { g, at }; };
    const { a, b, c } = got, gf = gap(a.f, b.f), gu = gap(a.u, b.u), cu = gap(a.u, c.u), id = (G.mastery.looks(hero)[look] || {}).id || 'plain', pc = (v) => (v * 100).toFixed(1) + '%';
    console.log('CHECK ' + (b.n > 60 && b.u.length === a.u.length && gf.g < 0.03 && gu.g < 0.03 ? 'ok   ' : 'FAIL ') + hero + (form ? ' 2 ' : ' ') + id + ': hides at most ' + pc(gf.g) + ' more than plain in the fight and ' + pc(gu.g) + ' in the ultimate at step ' + gu.at * 4 + ' (its colours alone ' + pc(cu.g) + '); seen at worst, fight ' + pc(b.fight) + ' (plain ' + pc(a.fight) + '), ultimate ' + pc(b.ult) + ' at ' + b.at + ' (plain ' + pc(a.ult) + ' at ' + a.at + ', colours alone ' + pc(c.ult) + ' at ' + c.at + '), ' + b.n + ' dark steps');
    if (q.get('map')) {
      const m = document.createElement('canvas'); m.width = 960; m.height = 540; const x = m.getContext('2d');
      [a, c, b].forEach((v, r) => { ['a', 'b', 'hid'].forEach((k, j) => x.putImageData(v.maps[gu.at][k], j * 320, r * 180)); });
      document.body.appendChild(m); m.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;width:1280px;height:720px';
    }
    console.log('CHECK done'); return;
  }

  // part=smooth: every look's idle and flourish, with both weapons, in tiny steps. Motion gets as small as the step does;
  // a jump does not. An idle starts and ends in the pose at rest, and Eos's blade comes out of its sheath.
  if (part === 'smooth') {
    let bad = 0, n = 0; const N = 20000, turn = (x) => Math.abs(Math.atan2(Math.sin(x), Math.cos(x)));
    const REST = { vesper: { fx: 6.5, fy: -22.5, bx: -4, by: -25, ang: 2.55 }, aster: { fx: 5.5, fy: -27.5, bx: 0, by: -22, ang: -2.42 }, lune: { fx: 12.5, fy: -27.5, bx: -3.5, by: -25.5, ang: 0.16 }, eos: { fx: 5, fy: -27.5, bx: 0, by: -24, ang: -2.5 } };
    const flat = (v) => { const o = {}; for (const k in v) { if (Array.isArray(v[k])) v[k].forEach((x, i) => { o[k + i] = x; }); else if (typeof v[k] === 'number') o[k] = v[k]; } return o; };
    G.t = 3; // (what shakes goes by G.t, which stands still here)
    for (const H0 of G.HEROES) for (const f of [0, 1]) {
      G.settings.form = { [H0.id]: !!f };
      for (const C of G.mastery.looks(H0.id).filter(Boolean)) {
        const h = G.dressed(f ? G.formed(H0) : H0, C), T = G.looks.at(h), blade = H0.id === 'eos' && !f, who = C.id + (f ? ' 2' : ''), rest = REST[H0.id];
        for (const kind of ['fidget', 'flourish']) {
          n++;
          if (!T[kind]) { bad++; say(false, who + ': no ' + kind); continue; }
          const get = (k) => (kind === 'fidget' ? T.fidget(k, rest, h) : T.flourish(k, rest, h));
          let was = null, top = 0, where = '';
          for (let i = 0; i <= N; i++) {
            const v = flat(get(i / N));
            for (const k in v) if (!Number.isFinite(v[k])) { top = 99; where = k + ' not a number at ' + i / N; }
            if (was) for (const k in v) { if (was[k] == null) { top = 99; where = k + ' appears at ' + i / N; continue; } const d = /ang|tilt|free2/.test(k) ? turn(v[k] - was[k]) * 20 : Math.abs(v[k] - was[k]); if (d > top) { top = d; where = k + ' at ' + (i / N).toFixed(3); } }
            was = v;
          }
          let why = top > 0.15 ? 'jumps ' + top.toFixed(2) + ' (' + where + ')' : '';
          if (kind === 'fidget') for (const u of [0, 1]) { // at rest: the pose as it was, or for the sheathed blade nothing added
            const v = get(u);
            if (blade) { if (Math.abs(v.out || 0) + Math.abs(v.dx || 0) + Math.abs(v.dy || 0) + Math.abs(v.tilt || 0) + (v.hand ? v.hand[2] : 0) > 0.01) why += ' not at rest at ' + u; } else for (const k of ['fx', 'fy', 'bx', 'by', 'ang']) if (v[k] != null && Math.abs(v[k] - rest[k]) > 0.05) why += ' ' + k + ' off rest by ' + (v[k] - rest[k]).toFixed(2) + ' at ' + u;
          } else if (blade) { const v = get(0); if (!v.free || Math.hypot(v.free[0] - 9.1, v.free[1] + 23.3) > 0.5 || turn(v.free[2] - 2.72) > 0.05 || !(v.vis < 1)) why += ' does not come out of the sheath'; }
          if (why) { bad++; say(false, who + ' ' + kind + ': ' + why); }
        }
      }
    }
    say(!bad && n > 60, n + ' idles and flourishes stepped through, ' + bad + ' with a jump');
    console.log('CHECK done'); return;
  }

  if (part === 'hash') {
    const seed0 = G.seed, step0 = G.step;
    let n = 0, r = 1;
    G.seed = () => seed0(77);
    const re = (k) => { r = (k * 2654435761 + 12345) >>> 0; };
    Math.random = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
    performance.now = () => n * D * 1000;
    Date.now = () => 1700000000000 + n * D * 1000;
    // The game may draw on Math.random for its own ends (where an arrow sticks). A look asks for it more often, so in a
    // step it goes by the step alone, and only a drawing, which cannot change the fight, gets a stream of numbers.
    const stream = Math.random, flat = () => { const v = Math.sin(n * 12.9898 + 1.7) * 43758.5453; return v - Math.floor(v); };
    G.step = (dt) => { n++; Math.random = flat; step0(dt); Math.random = stream; };
    G.settings.hero = hero; G.run.hero = hero; G.settings.form = form ? { [hero]: true } : {};
    G.mastery.wear(hero, G.mastery.looks(hero)[look]);
    G.debug.god = false; G.debug.forceAttack = '';
    G.seed(77); G.t = 0; Math.random = flat; G.startPractice(1, 'knight');
    let t = 0; while (t < 20 && (!G.boss.active || G.boss.invuln)) { G.step(D); t += D; }
    let px = 0, log = [], shots = 0, on = null, cmds = 0;
    const add = (str) => { for (let j = 0; j < str.length; j++) px = (px * 31 + str.charCodeAt(j)) >>> 0; };
    const num = (v) => (typeof v === 'number' ? v.toFixed(3) : typeof v === 'string' ? v : v && v.sum != null ? 'p' + v.sum : v && v.a != null && v.f != null ? [v.a, v.b, v.c, v.d, v.e, v.f].map((z) => z.toFixed(3)).join(' ') : '-');
    const CP = CanvasRenderingContext2D.prototype, PP = Path2D.prototype;
    for (const m of ['moveTo', 'lineTo', 'arc', 'ellipse', 'rect', 'quadraticCurveTo', 'bezierCurveTo', 'closePath', 'fill', 'stroke', 'fillRect', 'drawImage', 'translate', 'rotate', 'scale', 'setTransform', 'clip', 'beginPath', 'save', 'restore']) {
      const f = CP[m];
      CP[m] = function (...a) {
        if (on === this) { cmds++; add(m + a.map(num).join(',') + (m === 'fill' || m === 'fillRect' ? String(this.fillStyle) : m === 'stroke' ? this.strokeStyle + this.lineWidth : '') + (/fill|stroke|draw/.test(m) ? this.globalAlpha.toFixed(3) + this.globalCompositeOperation : '')); }
        return f.apply(this, a);
      };
    }
    for (const m of ['moveTo', 'lineTo', 'arc', 'ellipse', 'rect', 'quadraticCurveTo', 'bezierCurveTo', 'closePath', 'addPath']) {
      const f = PP[m];
      PP[m] = function (...a) { let h = this.sum || 7; for (const c of m + a.map(num).join(',')) h = (h * 31 + c.charCodeAt(0)) >>> 0; this.sum = h; return f.apply(this, a); };
    }
    const b0 = G.skins.begin, w0 = G.skins.warn;
    G.skins.begin = (c) => { b0(c); re(shots); on = c; }; // (only what goes on the game's own canvas: a glow is drawn once on its own, and kept)
    G.skins.warn = (c) => { on = null; w0(c); };
    for (let i = 0; i < 120 * 24 && !P.dead; i++) {
      const s = i % 720, set = (a, v) => { if (v && !I.down[a]) I.pressed[a] = true; if (!v && I.down[a]) I.released[a] = true; I.down[a] = !!v; };
      P.hp = Math.max(P.hp, 3); if (s === 500) P.ult = 100; if (i % 240 === 0) P.ember = 999;
      const right = G.boss.body.x > P.x;
      set('right', right && s % 200 < 120); set('left', !right && s % 200 < 120);
      set('attack', s % 34 < 4 && s < 480); set('dash', s % 160 === 80); set('jump', s % 260 > 200 && s % 260 < 216);
      set('up', s > 300 && s < 340); set('flare', s % 190 > 150 && s % 190 < 156); set('ult', s > 505 && s < 512);
      if (form && s > 340 && s < 460) set('attack', s < 440); // (a long hold: a drawn yumi, a charged blow)
      G.step(D);
      if (i % 24 === 0) {
        G.render();
        shots++;
      }
      if (i % 20 === 0) log.push([P.x.toFixed(2), P.y.toFixed(2), P.hp, G.boss.hp, G.boss.body.x.toFixed(2)].join(','));
    }
    let sum = 0; for (const c of log.join('|')) sum = (sum * 31 + c.charCodeAt(0)) >>> 0;
    const w = ((G.hero() || {}).costume || {}).id || 'plain';
    console.log('CHECK hash ' + hero + (form ? ' 2' : ' 1') + ' ' + w + ': fight ' + sum + ', drawing ' + px + ' (' + cmds + ' commands, ' + shots + ' frames)');
    console.log('CHECK done');
  }
};
