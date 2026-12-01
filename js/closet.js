// Solfall - the Wardrobe's screen (v3.3b): every look each hero has, shown large and moving, with a blow to
// try. Opened from the hero's own bay in the Hall of Echoes, or from the hero screen. Dressing someone does
// not change who you play, or anything chosen for the run.
// The figure stands in a small world of its own: their cuts, arrows and sparks are kept in lists here, which
// are put in place of the game's while it is stepped and drawn, and taken out again.
'use strict';
(function () {
  const CL = G.closet = {};
  const $ = (id) => document.getElementById(id);
  const LISTS = ['parts', 'rings', 'texts', 'decals', 'lights', 'cuts', 'glints'];
  const X = 640; // (the stage: where the figure stands)
  let hero = 'vesper', shown = null, st = null, queue = [], wait = 0, scratch = null, pull = 0;

  const base = () => G.HEROES.find((h) => h.id === hero);
  const mystery = (c) => !!(c && c.skin && !G.skins.known());
  const dressed = () => { const h = base(); return G.dressed(G.formed ? G.formed(h) : h, mystery(shown) ? null : shown); };

  function stage() {
    st = { x: X, y: G.FLOOR, facing: 1, vx: 0, vy: 0, onGround: true, squash: 0, runT: 0, atk: null, primed: false, hurtFlash: 0, dash: false, rig: {}, slashes: [], shots: [], scarf: [], fx: {} };
    for (const k of LISTS) st.fx[k] = [];
    queue = []; wait = 0;
  }
  // run f with this stage's effects in place of the game's
  function inside(f) {
    const F = G.fx, keep = {}, sh = [F.shakeAmp, F.kx, F.ky, F.flashA, F.zoom];
    for (const k of LISTS) { keep[k] = F[k]; F[k] = st.fx[k]; }
    try { f(F); } finally { for (const k of LISTS) { st.fx[k] = F[k]; F[k] = keep[k]; } [F.shakeAmp, F.kx, F.ky, F.flashA, F.zoom] = sh; }
  }

  CL.open = function (id) {
    G.ui.show('closet', G.ui.current !== 'closet'); // (first: it sets the focus on the first hero's name, which turns to them)
    hero = id && G.HEROES.some((h) => h.id === id) ? id : G.settings.hero || 'vesper';
    shown = G.mastery.worn(hero); pull = 0;
    stage(); fill();
    const at = G.mastery.looks(hero).indexOf(shown);
    G.ui.setFocus(4 + Math.max(0, at));
  };

  function fill() {
    const MA = G.mastery, looks = MA.looks(hero), own = MA.unlocked(hero), worn = MA.worn(hero), b = base();
    Array.from($('closetTabs').children).forEach((t, i) => {
      const h = G.HEROES[i];
      t.textContent = h.name; t.style.setProperty('--tabc', h.css);
      t.classList.toggle('sel', h.id === hero);
    });
    Array.from(document.querySelectorAll('#closetList .look')).forEach((it, i) => {
      const c = looks[i];
      it.style.display = i < looks.length ? '' : 'none';
      if (i >= looks.length) return;
      const open = !c || own.includes(c);
      it.style.setProperty('--look', c ? c.css : b.css);
      it.classList.toggle('locked', !open); it.classList.toggle('worn', c === worn);
      it.querySelector('b').textContent = mystery(c) ? '???' : c ? c.name : G.T('Their own colours');
      it.querySelector('span').textContent = c === worn ? G.T('Worn') : open ? '' : MA.how(hero, c);
    });
    caption();
  }
  function caption() {
    $('closetName').textContent = mystery(shown) ? '???' : shown ? shown.name : base().name;
    $('closetName').style.color = shown ? shown.css : base().css;
    $('closetNote').textContent = mystery(shown) ? '' : shown ? shown.note : base().blurb;
    $('closetCv').classList.toggle('mystery', mystery(shown));
  }
  function show(c) { if (c === shown) return; shown = c; stage(); caption(); }

  // keys and a pad show a look as they reach it; with the mouse it is shown by a click
  CL.focus = function (a) {
    if (/^cskin\d$/.test(a)) show(G.mastery.looks(hero)[Number(a.slice(5))] || null);
    else if (/^chero\d$/.test(a)) turn(Number(a.slice(5)));
  };
  // where an arrow goes, as a place in the list of items (-1: as any other menu)
  CL.step = function (a, items) {
    const i = G.ui.focus, tabs = 4, sel = G.HEROES.findIndex((h) => h.id === hero);
    if (i < tabs) {
      if (a === 'left' || a === 'right') return (i + (a === 'right' ? 1 : tabs - 1)) % tabs;
      if (a === 'down') return tabs;
      if (a === 'up') return items.length - 1;
    } else if ((a === 'up' && i === tabs) || (a === 'down' && i === items.length - 1)) return sel;
    return -1;
  };
  function turn(i) {
    const id = G.HEROES[i].id;
    if (id === hero) return;
    hero = id; shown = G.mastery.worn(hero); stage(); fill();
  }
  CL.act = function (a) {
    if (/^chero\d$/.test(a)) { turn(Number(a.slice(5))); return true; }
    if (a === 'ctry') { attack(); return true; }
    if (!/^cskin\d$/.test(a)) return false;
    const c = G.mastery.looks(hero)[Number(a.slice(5))] || null;
    show(c);
    if (!G.mastery.wear(hero, c)) { G.audio.play('empty'); return true; }
    // dressed at once, if it is the hero being played
    if (G.player.hero && G.player.hero.id === G.hero().id && hero === G.hero().id) { G.player.dress(); G.ui.buildRun(); }
    G.audio.play('heal');
    inside((F) => F.burst(X, G.FLOOR - 34, { n: 16, color: c ? c.col : base().col, speed: [30, 160], life: [0.4, 0.9], size: [2, 3.6], grav: -140, wob: 100, jitter: 16 }));
    fill();
    return true;
  };

  function attack() {
    if (mystery(shown) || queue.length || st.atk) { if (mystery(shown)) G.audio.play('empty'); return; }
    queue = [0, 1, 2]; wait = 0;
  }
  function strike(h, a) {
    const bow = a.kind === 'shot';
    G.skins.play(a.yumi != null ? 'kyLoose' : a.great ? 'greatSwing' : bow ? (a.heavy ? 'arrowHeavy' : 'arrow') : a.heavy || h.heavy ? 'slash3' : 'slash', a.yumi != null ? { k: a.yumi } : null, h);
    if (a.yumi != null) { // (v3.4a: the yumi's, grown with its draw)
      st.shots.push({ yumi: true, k: a.yumi, full: a.heavy, sp: 1, vort: 0, x: st.x + 40, y: st.y - 50, vx: 1300, vy: 0, t: 0, life: 0.4 });
      G.costumeFx('shot', st.x + 24, st.y - 50, 0, h);
    } else if (bow) {
      st.shots.push({ arrow: true, heavy: a.heavy, x: st.x + 24, y: st.y - 38, ox: st.x, oy: st.y - 38, vx: a.heavy ? 1500 : 1300, vy: 0, t: 0, life: 0.3, hit: new Set() });
      G.costumeFx('shot', st.x + 24, st.y - 38, 0, h);
    } else G.costumeFx('hit', st.x + 62 * h.reach, st.y - 34, 0, h);
  }

  CL.update = function (dt) {
    if (!st) stage();
    dt = Math.min(dt || 0, 0.05);
    const h = dressed(), cv = $('closetCv'), ctx = cv.getContext('2d');
    inside((F) => {
      if (!st.atk && queue.length && (wait -= dt) <= 0) {
        st.atk = G.heroAttack(h, queue.shift());
        if (st.atk.arc) { st.slashes.push(st.atk.arc); G.costumeFx('swing', st.x + 28, st.y - 34, 0, h); }
      }
      const a = st.atk;
      if (a) {
        a.t += dt;
        if (!a.swung && a.t >= a.a0) { a.swung = true; strike(h, a); }
        if (a.t >= a.dur) { st.atk = null; wait = a.cd - a.dur; }
      }
      for (const s of st.slashes) s.t += dt;
      st.slashes = st.slashes.filter((s) => s.t < s.dur);
      for (const s of st.shots) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; }
      st.shots = st.shots.filter((s) => s.t < s.life);
      st.scarf = G.heroTailRest(h, st.x, st.y, 1);
      // what trails behind is tied where the body was drawn, and follows it through a blow
      const an = st.rig && st.rig.anc;
      if (an) { const n = st.scarf.length, dx = st.x + an.dx - st.scarf[0].x, dy = st.y + an.dy - st.scarf[0].y; st.scarf.forEach((p, i) => { const q = 1 - 0.8 * i / n; p.x += dx * q; p.y += dy * q; }); }
      F.update(dt);
      // close on the figure at rest; back far enough for a whole blow while one is tried
      pull += ((st.atk || queue.length || st.slashes.length || st.shots.length ? 1 : 0) - pull) * (1 - Math.exp(-dt * 9));
      const sc0 = cv.width * (0.0071 - 0.0021 * pull), px = 0.42 - 0.08 * pull;

      // drawn at its own scale, the feet low in the middle
      const draw = (c) => {
        c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
        c.setTransform(sc0, 0, 0, sc0, cv.width * px - X * sc0, cv.height * 0.86 - G.FLOOR * sc0);
        c.fillStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.ellipse(X, G.FLOOR + 2, 22 * h.build, 4.4, 0, 0, G.TAU); c.fill();
        F.drawSmoke(c);
        G.drawHeroAs(c, h, st);
        F.draw(c);
      };
      if (!mystery(shown)) { draw(ctx); return; }
      // one not met yet: only the shape of them, in black, with a thin violet edge
      if (!scratch) { scratch = document.createElement('canvas'); scratch.width = cv.width; scratch.height = cv.height; }
      const sc = scratch.getContext('2d');
      draw(sc);
      sc.setTransform(1, 0, 0, 1, 0, 0); sc.globalCompositeOperation = 'source-in'; sc.fillStyle = '#04030a'; sc.fillRect(0, 0, cv.width, cv.height); sc.globalCompositeOperation = 'source-over';
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.save(); ctx.shadowColor = 'rgba(138,104,255,0.8)'; ctx.shadowBlur = 10; ctx.drawImage(scratch, 0, 0); ctx.restore();
    });
  };
})();
