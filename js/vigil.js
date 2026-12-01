// Solfall - Oren, the Last Vigil (v3.3a): a knight who carries five candles on his back to hold in what got
// into him. The second of the last fights (his body is vigil-model.js). Two phases, half his bar each.
//   I   THE VIGIL. A disciplined swordsman with one hand pressed over the split in his breastplate. Every
//       tenth of his bar puts a candle out, and what is in him gets freer.
//       His tell is that hand. While it stays on the wound the attack ends cleanly. If it slips as he
//       winds up, the wound strikes after him. His helm says where: up for high, down for low.
//   II  GIVEN IN. The last candle goes out. He falls to all fours, his sword arm is taken and the
//       greatsword becomes his front leg, and the candles burn again, black. Everything is thrown into
//       every blow, so every big miss leaves him open. His tell is the sword-leg: planted, he is about to
//       lunge; lifted, to swing; scraping the floor, to charge. He goes still just before each blow.
// So far he is fought in the proving ring only (G.PRACTICE_IDS).
'use strict';
(function () {
  const { wait } = G.seq;
  const E = G.ease, L = G.lerp, C = G.clamp, TAU = G.TAU, FLOOR = G.FLOOR, F = G.fx, H = G.hazards, K = G.kit, D = G.draw, DANGER = G.COL.danger;
  const N = G.vigil, AU = G.audio, S = AU.synth;
  const WL = G.WALL_L, WR = G.WALL_R;
  const INK = { boss: N.UV, hot: N.UHOT }, WAX = { boss: N.GOLD, hot: N.GHOT };
  let m = null;

  // ------------------------------------------------------------------ sounds
  AU.define('vFlame', (o) => { const v = (o && o.vol) || 1; S.noise({ dur: 0.3, vol: 0.1 * v, type: 'bandpass', f0: 700, f1: 2600, q: 0.8, attack: 0.08 }); S.tone({ type: 'sine', f0: 392, f1: 523, dur: 0.5, vol: 0.05 * v, attack: 0.05 }); });
  AU.define('vSnuff', () => { S.noise({ dur: 0.34, vol: 0.2, type: 'highpass', f0: 4200, f1: 1400 }); S.tone({ type: 'sine', f0: 523, f1: 196, dur: 0.7, vol: 0.09 }); S.tone({ type: 'sine', f0: 98, f1: 60, dur: 0.5, vol: 0.2 }); });
  AU.define('vSpill', (o) => { const v = (o && o.vol) || 1; S.noise({ dur: 0.5, vol: 0.26 * v, type: 'lowpass', f0: 1500, f1: 160, q: 1.4 }); S.tone({ type: 'sawtooth', f0: 92, f1: 44, dur: 0.45, vol: 0.12 * v }); });
  AU.define('vLash', () => { S.noise({ dur: 0.1, vol: 0.28, type: 'bandpass', f0: 900, f1: 4600, q: 1.2 }); S.tone({ type: 'sawtooth', f0: 260, f1: 70, dur: 0.14, vol: 0.1 }); });
  AU.define('vSpear', () => { S.noise({ dur: 0.14, vol: 0.2, type: 'lowpass', f0: 2600, f1: 500 }); S.tone({ type: 'triangle', f0: 120, f1: 310, dur: 0.1, vol: 0.12 }); });
  AU.define('vDrip', () => { S.tone({ type: 'sine', f0: 900, f1: 1500, dur: 0.06, vol: 0.07 }); });
  AU.define('vSwing', (o) => { const v = (o && o.vol) || 1; S.noise({ dur: 0.2, vol: 0.28 * v, type: 'bandpass', f0: 500, f1: 2400, q: 1 }); S.tone({ type: 'triangle', f0: 210, f1: 90, dur: 0.2, vol: 0.1 * v }); });
  AU.define('vGrowl', (o) => { const d = (o && o.dur) || 0.7; S.tone({ type: 'sawtooth', f0: 62, f1: 48, dur: d, vol: 0.15, attack: d * 0.3 }); S.tone({ type: 'sawtooth', f0: 64.5, f1: 51, dur: d, vol: 0.12, attack: d * 0.3 }); S.noise({ dur: d, vol: 0.08, type: 'bandpass', f0: 300, f1: 520, q: 2, attack: d * 0.3 }); });
  AU.define('vHowl', () => { for (const [f, d] of [[196, 0], [207, 0.02], [294, 0.1]]) S.tone({ type: 'sawtooth', f0: f * 0.6, f1: f, dur: 1.5, vol: 0.09, attack: 0.25, delay: d }); S.noise({ dur: 1.4, vol: 0.2, type: 'bandpass', f0: 500, f1: 1500, q: 0.8, attack: 0.2 }); S.tone({ type: 'sine', f0: 55, f1: 41, dur: 1.5, vol: 0.3 }); });
  AU.define('vScrape', () => { S.noise({ dur: 0.18, vol: 0.14, type: 'bandpass', f0: 3400, f1: 2300, q: 5 }); });
  for (const n of ['vLash', 'vSpear', 'vDrip', 'vSwing', 'vScrape']) AU.vary[n] = 2;
  // each move's own voice (movesfx.js): sfx('Rampage', 'Tell', { dur })
  const sfx = (mv, part, o) => AU.play('mV' + mv + part, o);

  // ------------------------------------------------------------------ the arena: a drowned nave
  const NAVE = {
    name: G.T('THE VIGIL'), scene: 'nave',
    sky: ['#04060b', '#090e18', '#151e2d', '#34435a'],
    far: '#1c2738', near: '#101826', pillar: '#101725', rim: '170,190,220',
    floorTop: '#4a5a70', floor: '#101824',
    boss: N.GOLD, hot: N.GHOT, ember: '255,200,120', stars: 0,
  };
  const DARK = {
    name: G.T('GIVEN IN'), scene: 'nave',
    sky: ['#030306', '#07080d', '#11121a', '#282a36'],
    far: '#181a24', near: '#0e0f17', pillar: '#08090e', rim: '136,140,158',
    floorTop: '#30313f', floor: '#09090f',
    boss: N.UV, hot: N.UHOT, ember: N.UV, stars: 0,
  };
  G.THEMES.vigil = [null, NAVE, DARK, DARK, G.THEMES.warden[4]];
  G.arena.WEATHER.vigil = { kind: 'ash', n: 34 };
  G.arena.BIRDS.vigil = null;
  G.arena.LAYOUTS.vigil = { 1: [[268, 120, 492], [892, 120, 492]], 2: [[575, 130, 470]] };
  // A great round window with its lights out, columns and arches, and mist for a dark figure to stand against.
  G.SCENES.nave = function (x, P, FL) {
    const X0 = -60, W = G.W + 120;
    const glow = x.createRadialGradient(640, 300, 0, 640, 300, 520);
    glow.addColorStop(0, G.rgba(P.rim, 0.22)); glow.addColorStop(1, G.rgba(P.rim, 0));
    x.fillStyle = glow; x.fillRect(X0, -60, W, FL + 60);
    x.save(); x.translate(640, 258);
    x.fillStyle = G.rgba(P.rim, 0.18); x.beginPath(); x.arc(0, 0, 176, 0, TAU); x.fill();
    x.strokeStyle = P.near; x.globalAlpha = 0.9; x.lineWidth = 12; x.beginPath(); x.arc(0, 0, 176, 0, TAU); x.stroke();
    x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 62, 0, TAU); x.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      x.beginPath(); x.moveTo(Math.cos(a) * 62, Math.sin(a) * 62); x.lineTo(Math.cos(a) * 172, Math.sin(a) * 172); x.stroke();
      x.beginPath(); x.arc(Math.cos(a + 0.26) * 128, Math.sin(a + 0.26) * 128, 27, 0, TAU); x.stroke();
    }
    x.restore();
    x.fillStyle = P.far; x.strokeStyle = P.far; x.globalAlpha = 0.8; x.lineWidth = 16;
    for (const cx of [210, 390, 890, 1070]) { x.fillRect(cx - 20, 60, 40, FL - 60); x.fillRect(cx - 32, 60, 64, 16); x.fillRect(cx - 30, FL - 24, 60, 24); }
    for (const [a, b] of [[210, 390], [890, 1070]]) { x.beginPath(); x.ellipse((a + b) / 2, 66, (b - a) / 2, 92, 0, Math.PI, TAU); x.stroke(); }
    x.globalAlpha = 1;
    const mist = x.createLinearGradient(0, FL - 230, 0, FL);
    mist.addColorStop(0, G.rgba(P.rim, 0)); mist.addColorStop(1, G.rgba(P.rim, 0.24));
    x.fillStyle = mist; x.fillRect(X0, FL - 230, W, 230);
  };

  // ------------------------------------------------------------------ the boss
  const B = {
    id: 'vigil', name: G.T('OREN, THE LAST VIGIL'), short: G.T('Oren'), theme: 'vigil', phases: 2,
    sub: G.T('He kept the dark in'), taunt: G.T('five candles, still lit'),
    blurb: G.T('A knight holding himself shut'),
    tips: [
      G.T('Watch the hand on his wound. If it slips, the wound strikes after his blow. His helm tips up for high, down for low.'),
      G.T('On all fours, his sword-leg says what is coming: planted, a lunge; lifted, a swing; scraping, a charge.'),
      G.T('His headlong run does not stop for the pillars. Let him hit one.'),
    ],
    hudCols: [null, ['#ffbe60', '#fff0d0'], ['#7a58ff', '#ded4ff'], ['#7a58ff', '#ded4ff']],
    BASE_HP: 5200, poise0: 430, w: 54, h: 170,
    answer: 'weeping', antiAir: 'upwell',
    gaps: [0, 0.55, 0.36, 0.36],
    bags: {
      1: ['cuts', 'vow', 'spill', 'breath', 'waxfall', 'flame', 'reach', 'dark', 'procession', 'cuts', 'breath'],
      2: ['rampage', 'thrash', 'headlong', 'howl', 'stilts', 'overhang', 'plough', 'blackflames', 'pivot', 'slump', 'rampage', 'headlong'],
      3: [],
    },
    extra: { 1: ['backlash', 'weeping', 'upwell'], 2: ['crown', 'retch'], 3: [] }, // (his answers: not in the bags. For tools/)
    cards: { 2: [G.T('GIVEN IN'), ''], 3: ['', ''] },
    first: { 1: 'cuts', 2: 'rampage' },
    bpm: [66, 92, 148, 148],
    staggerMult: 1.4,
  };

  // ------------------------------------------------------------------ poses (see KEYS in vigil-model.js)
  const POSE = (function () {
    const K0 = { hx: 0, hy: -92, sp: 0.1, ar: 3, nk: 0.36, hd: 0.2, jw: 0, fx: 17, fy: 0, bx: -17, by: 0, ax: 70, ay: -138, bl: -1.36, ox: 18, oy: -96, oc: 1 };
    const k = (o) => Object.assign({}, K0, o);
    const POSE = {
      stand: K0, // the sword carried upright, the free hand holding the wound shut
      cutUp: k({ hx: -10, hy: -80, sp: -0.2, ar: -2, nk: -0.06, hd: 0.0, fx: 26, bx: -30, ax: -16, ay: -176, bl: -2.75 }),
      cutDown: k({ hx: 22, hy: -72, sp: 0.6, ar: 8, nk: 0.85, hd: 0.36, fx: 54, bx: -36, ax: 80, ay: -84, bl: 0.6 }),
      riseGather: k({ hx: 12, hy: -67, sp: 0.66, ar: 11, nk: 0.8, hd: 0.2, fx: 50, bx: -30, ax: 54, ay: -62, bl: 0.5 }),
      riseUp: k({ hx: 14, hy: -87, sp: -0.16, ar: -6, nk: -0.2, hd: -0.22, fx: 40, bx: -24, ax: 30, ay: -198, bl: -2.1 }),
      thrustGather: k({ hx: -18, hy: -72, sp: 0.16, ar: 6, nk: 0.36, hd: 0.12, fx: 24, bx: -48, ax: -40, ay: -116, bl: -0.05 }),
      thrustOut: k({ hx: 26, hy: -66, sp: 0.84, ar: 2, nk: 1.0, hd: 0.2, fx: 66, bx: -28, ax: 128, ay: -108, bl: 0.02 }),
      wrench: k({ hx: -8, hy: -84, sp: -0.46, ar: -10, nk: -0.8, hd: -0.65, fx: 18, bx: -30, ax: -38, ay: -92, bl: 2.4 - TAU, ox: -54, oy: -168, oc: 0 }),
      buckle: k({ hx: -4, hy: -66, sp: 0.9, ar: 15, nk: 1.5, hd: 1.0, fx: 26, bx: -32, ax: 72, ay: -104, bl: 1.1 }),
      buckleDeep: k({ hx: -6, hy: -52, sp: 1.02, ar: 19, nk: 1.75, hd: 1.2, fx: 30, bx: -38, ax: 70, ay: -100, bl: 1.15 }),
      crouch: k({ hx: -4, hy: -58, sp: 0.62, ar: 12, nk: 0.6, hd: 0.1, fx: 26, bx: -28, ax: -22, ay: -96, bl: -2.9 }),
      leap: k({ hx: 0, hy: -92, sp: -0.12, ar: -8, nk: 0.3, hd: 0.45, fx: 24, fy: -36, bx: -26, by: -10, ax: 0, ay: -204, bl: -2.5, ox: -44, oy: -150, oc: 0 }),
      fallCut: k({ hx: 12, hy: -60, sp: 0.8, ar: 13, nk: 1.1, hd: 0.5, fx: 44, bx: -40, ax: 82, ay: -70, bl: 0.5, oc: 0.2, ox: -26, oy: -96 }),
      salute: k({ hx: 0, hy: -89, sp: -0.03, ar: 0, nk: 0.02, hd: 0.05, fx: 10, bx: -10, ax: 34, ay: -134, bl: -1.57, ox: 14, oy: -92, oc: 0.4 }),
      reach: k({ hx: -2, hy: -80, sp: 0.02, ar: -4, nk: -0.3, hd: -0.3, fx: 14, bx: -24, ax: 22, ay: -86, bl: 0.6, ox: -22, oy: -202, oc: 0 }),
      limp: k({ hx: 0, hy: -82, sp: 0.36, ar: 9, nk: 1.05, hd: 1.0, fx: 16, bx: -18, ax: 33, ay: -78, bl: 0.5, ox: 30, oy: -80, oc: 0 }),
      knees: k({ hx: -10, hy: -42, sp: 0.5, ar: 14, nk: 1.2, hd: 1.1, fx: 12, bx: -50, ax: 50, ay: -46, bl: 0.3, ox: 38, oy: -24, oc: 0 }),
      handsDown: k({ hx: -30, hy: -50, sp: 1.2, ar: 24, nk: 1.9, hd: 1.1, jw: 0, fx: -16, bx: -58, ax: 52, ay: -88, bl: 0.7, ox: 60, oy: 0, oc: 0 }),
    };
    // ------------------------------------------------------------------ and the thing on all fours
    const B0 = { hx: -50, hy: -67, sp: 1.42, ar: 17, nk: 1.86, hd: 0.2, jw: 0.35, fx: -22, fy: 0, bx: -74, by: 0, ax: 84, ay: -130, bl: 1.02, ox: 74, oy: 0, oc: 0 };
    const beast = (o) => Object.assign({}, B0, o);
    Object.assign(POSE, {
      prowl: B0, // the greatsword is his fourth leg, its elbow high over his back
      coil: beast({ hx: -66, hy: -50, sp: 1.6, ar: 26, nk: 1.5, hd: -0.08, jw: 0.1, ax: -2, ay: -104, bl: -2.7, ox: 62, fx: -32, bx: -84 }),
      air: beast({ hx: -38, hy: -74, sp: 1.02, ar: -14, nk: 0.9, hd: 0.1, jw: 1, ax: 4, ay: -206, bl: -2.4, ox: 112, oy: -138, fx: -84, fy: -24, bx: -116, by: -42 }),
      slam: beast({ hx: -40, hy: -62, sp: 1.84, ar: 24, nk: 1.9, hd: 0.5, jw: 0.8, ax: 104, ay: -60, bl: 0.42, ox: 66, fx: -10, bx: -66 }),
      skid: beast({ hx: -48, hy: -50, sp: 1.5, ar: 12, nk: 1.3, hd: -0.2, jw: 0.5, ax: 90, ay: -66, bl: 0.42, ox: 88, fx: 2, bx: -62 }),
      flailHigh: beast({ hx: -44, hy: -80, sp: 0.95, ar: -2, nk: 0.9, hd: -0.1, jw: 0.9, ax: -8, ay: -196, bl: -2.8, ox: 78, oy: -44, fx: -16, bx: -72 }),
      flailDown: beast({ hx: -34, hy: -56, sp: 1.72, ar: 27, nk: 2.1, hd: 0.75, jw: 0.5, ax: 108, ay: -52, bl: 0.36, ox: 44, fx: -6, bx: -78 }),
      flailBack: beast({ hx: -40, hy: -76, sp: 0.78, ar: -12, nk: 0.3, hd: -0.65, jw: 1, ax: 40, ay: -210, bl: -2.0, ox: -20, oy: -136, fx: -8, bx: -74 }),
      flailSide: beast({ hx: -28, hy: -60, sp: 1.3, ar: 8, nk: 1.6, hd: 0.3, jw: 1, ax: 136, ay: -76, bl: 0.1, ox: 36, oy: -14, fx: 4, bx: -76 }),
      sprawl: beast({ hx: -52, hy: -25, sp: 1.52, ar: 7, nk: 1.95, hd: 0.5, jw: 0.35, ax: 98, ay: -20, bl: 0.06, ox: 92, oy: 0, fx: 6, bx: -118 }),
      brace: beast({ hx: -62, hy: -56, sp: 1.62, ar: 24, nk: 1.95, hd: 0.5, jw: 0.15, ax: 72, ay: -120, bl: 1.2, ox: 70, fx: -28, bx: -92 }),
      crushed: beast({ hx: -30, hy: -74, sp: 1.2, ar: 34, nk: 1.1, hd: 0.9, jw: 0.2, ax: 30, ay: -140, bl: -1.3, ox: 46, oy: -70, fx: 22, fy: -3, bx: -86, by: -2 }),
      thrown: beast({ hx: -44, hy: -62, sp: 0.5, ar: -16, nk: -0.4, hd: -0.9, jw: 1, ax: 40, ay: -176, bl: -0.7, ox: 50, oy: -166, fx: 26, fy: -8, bx: -80, by: -14 }),
      rear: beast({ hx: -36, hy: -86, sp: 0.16, ar: -15, nk: -0.5, hd: -0.85, jw: 1, ax: 62, ay: -226, bl: -0.95, ox: -104, oy: -212, fx: -8, bx: -62 }),
      rearGather: beast({ hx: -56, hy: -48, sp: 1.5, ar: 34, nk: 2.2, hd: 1.2, jw: 0, ax: 40, ay: -112, bl: 1.2, ox: 52, fx: -26, bx: -82 }),
    });
    // (the fight's own: the thrust comes at the hero's height, where the study's went over it)
    Object.assign(POSE, {
      thrustGather: k({ hx: -22, hy: -66, sp: 0.34, ar: 8, nk: 0.5, hd: 0.14, fx: 26, bx: -52, ax: -38, ay: -78, bl: 0.02 }),
      thrustOut: k({ hx: 22, hy: -56, sp: 1.0, ar: 2, nk: 1.1, hd: 0.1, fx: 66, bx: -34, ax: 122, ay: -44, bl: 0.06 }),
      hush: k({ hx: -6, hy: -90, sp: -0.1, ar: -2, nk: 0.05, hd: 0.1, fx: 18, bx: -22, ax: -8, ay: -184, bl: -1.75 }),
      bow: k({ hx: -2, hy: -86, sp: 0.42, ar: 10, nk: 0.8, hd: 0.5, ax: 52, ay: -116, bl: 0.95 }),
      cupFlame: k({ hx: 0, hy: -90, sp: -0.02, ar: -2, nk: -0.1, hd: -0.2, ax: 58, ay: -104, bl: 0.7, ox: -22, oy: -200, oc: 0 }),
      tossFlame: k({ hx: 12, hy: -84, sp: 0.36, ar: 4, nk: 0.5, hd: 0.2, fx: 34, bx: -28, ax: 34, ay: -90, bl: 1.2, ox: 74, oy: -146, oc: 0 }),
      open: k({ hx: -8, hy: -86, sp: -0.3, ar: -8, nk: -0.2, hd: 0.0, ax: -34, ay: -104, bl: 2.6 - TAU, ox: -46, oy: -120, oc: 0 }),
      haul: k({ hx: -10, hy: -76, sp: 0.1, ar: 10, nk: 0.5, hd: 0.3, fx: 24, bx: -36, ax: -28, ay: -140, bl: -2.8 }),
      kneel: k({ hx: -10, hy: -44, sp: 0.62, ar: 14, nk: 1.1, hd: 0.8, fx: 24, bx: -44, ax: 52, ay: -100, bl: 1.2 }),
      sunk: k({ hx: -10, hy: -42, sp: 0.8, ar: 18, nk: 1.4, hd: 1.0, fx: 22, bx: -46, ax: 48, ay: -96, bl: 1.25 }),
      stabUp: beast({ hx: -46, hy: -72, sp: 1.14, ar: 8, nk: 1.5, hd: 0.3, jw: 0.5, ax: 96, ay: -188, bl: 1.1 }),
      low: beast({ hx: -66, hy: -54, sp: 1.6, ar: 24, nk: 1.9, hd: 0.4, jw: 0.2, ax: 70, ay: -86, bl: 0.62, ox: 70, fx: -30, bx: -92 }),
      lifted: beast({ hx: -64, hy: -52, sp: 1.42, ar: 22, nk: 1.4, hd: -0.15, jw: 0.5, ax: 66, ay: -158, bl: -0.5, ox: 64, fx: -32, bx: -90 }),
      fly: beast({ hx: -50, hy: -60, sp: 1.5, ar: -8, nk: 1.5, hd: 0.05, jw: 1, ax: 120, ay: -74, bl: 0.05, ox: 92, oy: -52, fx: -100, fy: -40, bx: -126, by: -46 }),
      plough: beast({ hx: -42, hy: -62, sp: 1.6, ar: 12, nk: 1.6, hd: 0.15, jw: 0.8, ax: 98, ay: -62, bl: 0.46, ox: 70, oy: -10, fx: -10, bx: -80 }),
      bristle: beast({ hx: -52, hy: -60, sp: 1.6, ar: 38, nk: 2.2, hd: 0.9, jw: 0.1, ax: 78, ay: -124, bl: 1.05 }),
      heave: beast({ hx: -56, hy: -58, sp: 1.3, ar: 30, nk: 1.1, hd: -0.3, jw: 0.2 }),
      retchLow: beast({ hx: -44, hy: -62, sp: 1.54, ar: 12, nk: 1.9, hd: 0.5, jw: 1 }),
      retchHigh: beast({ hx: -50, hy: -66, sp: 1.2, ar: 4, nk: 0.9, hd: -0.5, jw: 1 }),
    });
    POSE.man = k; POSE.beast = beast;
    return POSE;
  })();
  const beast = POSE.beast, man = POSE.man;

  // ------------------------------------------------------------------ building blocks
  const P = () => G.player;
  const facePlayer = () => { const b = B.body; if (Math.abs(P().x - b.x) > 12) b.face = P().x > b.x ? 1 : -1; };
  const edgeL = () => WL + L(60, 150, m.grow), edgeR = () => WR - L(60, 150, m.grow); // (how near a wall his body comes)
  const keep = (x) => C(x, edgeL(), edgeR());
  const at = (lx, ly) => m.K.W(lx, ly);
  const tip = () => at(m.K.bx, m.K.by);
  const go = (pose, w, z) => { m.target = typeof pose === 'string' ? POSE[pose] : pose; m.w = Math.min(w || 13, 36); m.z = z == null ? 0.82 : z; };
  const stone = () => (m.grow > 0.5 ? INK : WAX);
  // Carried along his facing while the pose does what it does.
  function* carry(dx, dur, ease, each) {
    const b = B.body, x0 = b.x, f = b.face; let e = 0;
    while (e < dur) { const dt = yield; e += dt; b.x = keep(x0 + f * dx * (ease || E.outCubic)(Math.min(1, e / dur))); if (each) each(dt); }
  }
  // Thrown through the air to x: an honest parabola, h high.
  function* leapTo(x1, h, dur, each) {
    const b = B.body, x0 = b.x, to = keep(x1); let e = 0;
    while (e < dur) { const dt = yield; e += dt; const q = Math.min(1, e / dur); b.x = L(x0, to, q); b.y = FLOOR - 4 * h * q * (1 - q); if (each) each(q, dt); }
    b.y = FLOOR;
  }
  function clank(s) { m.rig.kick('pdN', 46 * s); m.rig.kick('hdy', 50 * s); m.rig.kick('hd', 0.9 * s); for (let i = 0; i < 5; i++) m.rig.kick('candle' + i, (i % 2 ? -1 : 1) * 2.6 * s); }
  function spray(n, power) {
    const [x, y] = at(m.K.wx, m.K.wy);
    for (let i = 0; i < n && m.drops.length < 90; i++) m.drops.push({ x, y, vx: B.body.face * G.rand(-0.35, 1) * power, vy: -G.rand(0.15, 1.1) * power, r: G.rand(2, 5) });
  }
  // The blade meets the floor: what is seen, and (hw > 0) a shock that hurts close by.
  function land(p, hw, dmg) {
    const x = C(tip()[0], WL + 6, WR - 6);
    m.trailOn = 0;
    F.thud(x, FLOOR, p, { col: stone().boss }); F.shake(4 + 5 * p); F.kick(B.body.face * 2 * p, 4 * p); clank(0.5 * p);
    AU.play('slam');
    if (p > 1.3) F.ripple(x, FLOOR - 20, 320, 0.4, 1.1);
    if (hw) K.crush(x, FLOOR - 26, hw, 28, dmg);
    return x;
  }
  // A cut of the greatsword. The arc is where it hurts; what is drawn is the blade's own trail (the model's),
  // so the cut can never be seen where the sword was not. Angles are for facing right.
  function swing(o) {
    const b = B.body, f = b.face, mir = (a) => (f > 0 ? a : Math.PI - a), cx = o.cx == null ? 8 : o.cx, cy = o.cy || 130;
    return H.arc({
      x: b.x + f * cx, y: b.y - cy, r: o.r || 212, a0: mir(o.a0), a1: mir(o.a1), tele: o.tele, active: o.active || 0.13, fade: 0.14, dmg: o.dmg || 1, heavy: (o.dmg || 1) > 1, owner: b, tint: stone(),
      follow(h) { if (h.t < h.tele + h.active) { h.x = b.x + f * cx; h.y = b.y - cy; } }, // (it goes with him as he lunges)
      glintAt() { const [x, y] = at(L(m.K.armN.ex, m.K.bx, 0.75), L(m.K.armN.ey, m.K.by, 0.75)); return { x, y }; },
      drawCut() { },
      onFire() { AU.play('vSwing'); go(o.pose, o.w || 36, o.z || 0.6); m.trailOn = 1; F.shake(5); },
    });
  }
  // The blade itself, from the hand to the point, for dur seconds: a thrust, a stab, a fall onto the sword.
  // It is tested between where it was a step ago and where it is, so nothing slips through a fast one.
  function bladeHurts(dur, o) {
    o = o || {};
    // (from where his trail begins, a third of the way along)
    const line = () => { const [ax, ay] = at(L(m.K.armN.ex, m.K.bx, 0.3), L(m.K.armN.ey, m.K.by, 0.3)), [bx, by] = tip(); return [ax, ay, bx, by]; };
    let was = line(), now = was;
    return H.add({
      kind: 'vblade', layer: 'under', x: B.body.x, dmg: o.dmg || 1, owner: B.body,
      update() { was = now; now = line(); this.x = this.srcX = B.body.x; if (this.t > dur) this.dead = true; },
      hits(Pl) {
        for (let i = 0; i <= 4; i++) {
          const q = i / 4, s = [0, 1, 2, 3].map((j) => L(was[j], now[j], q));
          for (const py of [21, 36, 6]) if (G.distPointSeg(Pl.x, Pl.y - py, s[0], s[1], s[2], s[3]) < 14 + (Pl.pad || 0)) return true;
        }
        return false;
      },
      draw() { },
    });
  }
  // Nothing drawn and nothing hurt (Standard and Merciless read his body): where a body blow is about to come,
  // for Gentle's lane and for the scripted player in tools/. ask: 'jump', 'down' or 'dash'.
  function warn(x0, x1, dur, ask, h) {
    K.gentleLane(x0, x1, dur, { h: h || 80, tint: stone() });
    const cx = (x0 + x1) / 2, hw = Math.abs(x1 - x0) / 2;
    H.add({
      kind: 'vwarn', layer: 'under', x: cx,
      update() { if (this.t > dur) this.dead = true; },
      danger() { return ask ? null : [cx, hw + 14, dur - this.t]; },
      bot(Pl) { return ask && Math.abs(Pl.x - cx) < hw + 20 && dur - this.t < (ask === 'down' ? 0.8 : 0.16) ? ask : null; },
      draw() { },
    });
  }

  // A spear of ichor out of the floor. The floor darkens and wells up where it will come.
  let spearCd = 0;
  function spear(x, o) {
    if (x < WL + 16 || x > WR - 16) return null; // (none piled up against a wall)
    const h = o.h || 110, w = o.w || 28, lean = o.lean || 0, tele = o.tele, seed = Math.random() * 9;
    return H.add({
      kind: 'spear', layer: 'under', x, srcX: x, fired: false, tint: INK,
      update() {
        if (!this.fired && this.t >= tele) {
          this.fired = true;
          F.dust(x, FLOOR, 2, { speed: [30, 120], size: [4, 8] });
          F.burst(x, FLOOR - 4, { n: 4, color: N.UV, speed: [60, 260], angle: -Math.PI / 2, spread: 1.1, life: [0.25, 0.6], size: [1.5, 3], grav: 500 });
          F.shake(2);
          if (spearCd <= 0) { spearCd = 0.05; AU.play('vSpear'); }
        }
        if (this.t > tele + 0.85) this.dead = true;
      },
      out() { const e = this.t - tele; return e < 0 ? 0 : e < 0.09 ? E.outCubic(e / 0.09) : e < 0.4 ? 1 : Math.max(0, 1 - E.inQuad((e - 0.4) / 0.42)); },
      hits(Pl) {
        const k = this.out(), e = this.t - tele;
        if (k < 0.25 || o.harmless || e > 0.48) return false; // (nothing once it is sinking back)
        const bx = Pl.box(), top = h * k * 0.9;
        // three stacked boxes, narrowing to the point, leaning as it is drawn
        for (let i = 0; i < 3; i++) if (G.rectsOverlap(bx, { cx: x + lean * top * (i + 0.5) / 3, cy: FLOOR - top * (i + 0.5) / 3, hw: w * [0.4, 0.28, 0.13][i], hh: top / 6 })) return true;
        return false;
      },
      danger(Pl) { return !o.harmless && this.t < tele + 0.5 && Pl.y > FLOOR - h - 10 ? [x, w / 2 + 14, tele - this.t] : null; },
      draw(ctx) {
        ctx.lineJoin = 'round';
        if (this.t < tele) {
          const a = C(this.t / Math.min(0.3, tele), 0, 1), k = this.t / tele;
          ctx.fillStyle = 'rgba(3,2,8,' + 0.9 * a + ')'; ctx.beginPath(); ctx.ellipse(x, FLOOR + 1, w * 0.8 * a, 5 + 2 * k, 0, 0, TAU); ctx.fill();
          if (!o.harmless) { ctx.strokeStyle = G.rgba(DANGER, (0.35 + 0.55 * k) * a); ctx.lineWidth = 1.8; ctx.stroke(); }
          return;
        }
        const k = this.out(), hh = h * k, ww = w * (0.5 + 0.5 * k), j = Math.sin(seed) * 0.08;
        ctx.save(); ctx.translate(x, FLOOR + 3); ctx.transform(1, 0, -lean, 1, 0, 0);
        D.poly(ctx, [-ww * 0.5, 0, -ww * 0.28, -hh * (0.28 + j), -ww * 0.62, -hh * (0.4 + j), -ww * 0.18, -hh * 0.5, -ww * 0.05, -hh, ww * 0.14, -hh * (0.62 - j), ww * 0.5, -hh * (0.66 - j), ww * 0.22, -hh * 0.34, ww * 0.5, 0]);
        ctx.fillStyle = N.VOID; ctx.fill(); ctx.strokeStyle = G.rgba(N.UV, 0.85 * k); ctx.lineWidth = 1.4; ctx.stroke();
        ctx.restore();
      },
    });
  }

  // Spears out of him: from the wound (o.s null) or from his back, at a point along his spine. ang is in his
  // own frame (0 is forward, PI/2 down). Drawn by the model, and hurting along the part that is out.
  function lash(ang, len, o) {
    o = o || {};
    const l = { t: -(o.delay || 0), life: o.life || 0.62, ang, len, w: o.w || 18, bow: o.bow || 0, seed: Math.random() * 6, s: o.s };
    m.lashes.push(l);
    let cried = false;
    H.add({
      kind: 'lash', layer: 'under', x: B.body.x, owner: B.body, tint: INK,
      update() {
        this.x = this.srcX = B.body.x;
        if (!cried && l.t >= 0) { cried = true; AU.play('vLash'); F.shake(3); }
        if (l.t > l.life * 0.6 || !m.lashes.includes(l)) this.dead = true;
      },
      hits(Pl) {
        const k = N.lashOut(l);
        if (k < 0.15 || l.t > l.life * 0.56) return false;
        // along its drawn curve, in short straight pieces
        const [rx, ry] = N.lashRoot(m.K, l), n = l.ang + Math.PI / 2;
        let a = null;
        for (let i = 0; i <= 5; i++) {
          const q = i / 5, s = Math.sin(q * Math.PI) * l.bow, w = at(rx + Math.cos(l.ang) * q * len * k + Math.cos(n) * s, ry + Math.sin(l.ang) * q * len * k + Math.sin(n) * s);
          if (a) for (const py of [8, 22, 36]) if (G.distPointSeg(Pl.x, Pl.y - py, a[0], a[1], w[0], w[1]) < 11 + l.w * 0.4 * (1 - q) + (Pl.pad || 0)) return true;
          a = w;
        }
        return false;
      },
      draw() { },
    });
  }

  // ------------------------------------------------------------------ his tell: the hand, and the helm
  const candlesOut = () => m.candles.filter((n) => n.lit < 0.5).length;
  // Will the wound strike after this blow, and where? Decided before he winds up, and never changed after.
  function omen() { return { slip: K.chance(0.28 + 0.1 * candlesOut(), 'slip'), high: K.chance(0.5, 'high') }; }
  // A pose as the omen has it: the hand held to the wound, or slipping off it; the helm up or down.
  function told(name, om) {
    if (!om.slip) return POSE[name];
    const p = POSE[name];
    return Object.assign({}, p, { oc: 0.12, ox: p.hx + 34, oy: p.hy - 6, hd: p.hd + (om.high ? -0.62 : 0.55), nk: p.nk + (om.high ? -0.28 : 0.22) });
  }
  // After the blow: either he is simply open, or the wound strikes on its own. High leaves the floor safe;
  // low is jumped, or left behind.
  function* after(om, openT) {
    const b = B.body, T = K.T();
    if (!om.slip) {
      b.exposed = true; yield* wait(openT || 0.5); b.exposed = false;
      return;
    }
    const tele = 0.44 * T;
    m.jit = 1.8; m.spill = 0.6; sfx('Cuts', 'Tell', { dur: tele });
    go(told('stand', om), 14); // the helm still says which, right up to it
    const f = b.face;
    warn(b.x + f * 10, b.x + f * 290, tele, om.high ? 'down' : 'jump', om.high ? 190 : 60);
    yield* wait(tele * 0.72); m.jit = 0; yield* wait(tele * 0.28);
    go('wrench', 34, 0.5); AU.play('vSpill'); F.shake(7); clank(1); spray(14, 520); m.spill = 1.3;
    const [, wy] = at(m.K.wx, m.K.wy), low = Math.atan2(FLOOR - 26 - wy, 250);
    if (om.high) for (const [i, a] of [-0.5, -0.24, -0.02].entries()) lash(a, 270 - i * 14, { delay: i * 0.03, bow: -12 });
    else for (const [i, dy] of [0, 0.1, 0.24].entries()) lash(low + dy, 280 - i * 34, { delay: i * 0.03, bow: 12 });
    yield* wait(0.5);
    m.spill = 0.3; go('buckle', 15, 0.7);
    b.exposed = true; yield* wait(0.75); b.exposed = false;
    m.spill = 0;
  }
  // Walks up to the hero until he is dist away (or maxT has passed).
  function* approach(dist, maxT) {
    const b = B.body; let e = 0;
    while (e < maxT && Math.abs(P().x - b.x) > dist) { const dt = yield; e += dt; facePlayer(); stride(dt, m.grow > 0.5 ? 300 : 190); }
    facePlayer(); m.gv = 0;
  }

  // ------------------------------------------------------------------ phase I
  // Three clean strokes: down from high, up again on its own weight, and a long thrust at chest height.
  function* atkCuts() {
    const b = B.body, T = K.T(), om = omen();
    yield* approach(190, 1.1);
    const t1 = 0.56 * T;
    go(told('cutUp', om), 15, 0.74); sfx('Cuts', 'Tell', { dur: t1 });
    swing({ a0: -2.6, a1: 0.66, tele: t1, pose: told('cutDown', om) });
    yield* wait(t1);
    yield* carry(60, 0.12); land(0.8); yield* wait(0.1);
    const t2 = 0.36 * T;
    go(told('riseGather', om), 18, 0.8);
    swing({ a0: 0.66, a1: -2.2, tele: t2, pose: told('riseUp', om), z: 0.62 });
    yield* wait(t2);
    yield* carry(34, 0.2); m.trailOn = 0;
    yield* wait(0.1); facePlayer();
    const t3 = 0.5 * T, f = b.face;
    go(told('thrustGather', om), 17, 0.78);
    warn(b.x, keep(b.x + f * 170) + f * 266, t3, 'jump', 70);
    yield* wait(t3 - 0.2);
    { const [x, y] = tip(); F.glint(x, y, 28, N.GHOT); AU.play('glint'); }
    yield* wait(0.2);
    go(told('thrustOut', om), 36, 0.7); m.trailOn = 1; bladeHurts(0.22); sfx('Cuts', 'Go'); AU.play('vSwing');
    F.dust(b.x, FLOOR, 8, { dir: -f, speed: [80, 260], size: [6, 12] });
    yield* carry(170, 0.17); m.trailOn = 0; F.kick(f * 5, 0); clank(0.6);
    yield* wait(0.18);
    yield* after(om, 0.55);
  }

  // Leaps and comes down sword first, and what lands under him runs on ahead in a line of spears.
  // Its tell: if his hand slipped as he crouched, the line comes back from the wall, standing in the gaps of the first.
  function* atkVow() {
    const b = B.body, T = K.T(), om = omen();
    facePlayer();
    const tc = 0.58 * T;
    go(told('crouch', om), 14, 0.8); sfx('Vow', 'Tell', { dur: tc });
    yield* wait(tc - 0.14); { const [x, y] = tip(); F.glint(x, y, 28, N.GHOT); AU.play('glint'); } yield* wait(0.14);
    facePlayer();
    const f = b.face, x1 = keep(P().x - f * 150), dur = 0.76;
    warn(x1 + f * 20, x1 + f * 300, dur);
    go('leap', 20, 0.7); sfx('Vow', 'Go'); F.dust(b.x, FLOOR, 10, { speed: [60, 220], size: [6, 12] });
    let cut = false;
    yield* leapTo(x1, 190, dur, (q) => { if (q > 1 - 0.13 / dur && !cut) { cut = true; go('fallCut', 36, 0.62); m.trailOn = 1; bladeHurts(0.22, { dmg: 1 }); } });
    const x = land(1.7, 50); sfx('Vow', 'Hit'); spray(12, 420); m.spill = 0.8;
    const GAP = 64, first = x + f * 92;
    let last = first;
    for (let i = 0; i < 9; i++) { const sx = first + f * GAP * i; if (spear(sx, { tele: 0.34 * T + i * 0.085, h: 84 + i * 8, w: 26, lean: f * 0.16 })) last = sx; }
    if (om.slip) {
      const n = Math.round(Math.abs(last - first) / GAP), t0 = 0.34 * T + 9 * 0.085 + 0.5 * T;
      for (let i = 0; i < n; i++) spear(last - f * GAP * (i + 0.5), { tele: t0 + i * 0.085, h: 110, w: 26, lean: -f * 0.16 });
    }
    b.exposed = true; yield* wait(0.8); b.exposed = false;
    m.spill = 0;
    if (om.slip) { go('buckle', 12); yield* wait(0.85); }
  }

  // It comes up in him, and he cannot hold it: spears break out of the floor on both sides.
  // Its tell: helm down, it comes up close round him and the ends of the arena are safe; helm up, far out, and beside him is.
  function* atkSpill() {
    const b = B.body, T = K.T(), far = K.chance(0.5, 'far');
    const look = (name) => Object.assign({}, POSE[name], far ? { hd: POSE[name].hd - 1.1, nk: POSE[name].nk - 0.7 } : {});
    go(look('buckle'), 16, 0.7); m.spill = 0.5; m.jit = 1; sfx('Spill', 'Tell', { dur: 1.1 * T }); yield* wait(0.45 * T);
    go(look('buckleDeep'), 11, 0.8); m.jit = 2.2; m.spill = 1;
    const x0 = b.x, n0 = far ? 4 : 1, n1 = far ? 11 : 5;
    for (let i = n0; i <= n1; i++) for (const s of [-1, 1]) spear(x0 + s * (30 + i * 60), { tele: (0.92 + (i - n0) * 0.05) * T, h: 140 + (i % 2) * 40, w: 34, lean: s * 0.14 });
    let e = 0, d = 0; const t1 = 0.7 * T;
    while (e < t1) { const dt = yield; e += dt; d += dt; if (d > 0.08) { d = 0; spray(1, 200); } }
    m.jit = 0; yield* wait(0.2 * T); // still, and then it comes
    go('wrench', 34, 0.5); m.spill = 1.8; spray(30, 720); F.shake(10); F.kick(0, -6); clank(1.2); AU.play('vSpill', { vol: 1.3 }); sfx('Spill', 'Hit');
    { const [x, y] = at(m.K.wx, m.K.wy); F.ripple(x, y, 420, 0.5, 1.3); }
    for (const a of [-2.5, -1.9, -1.25, -0.7]) lash(a, 150, { w: 16, life: 0.7 });
    yield* wait(0.7);
    go('buckle', 17, 0.75); m.spill = 0.6;
    b.exposed = true; yield* wait(0.8); b.exposed = false; m.spill = 0;
  }

  // He raises the sword and holds his breath, and his candles are pressed low. The blow takes two health.
  // Its tell: it falls just after the flames stand up again, however long they have been down.
  function* atkBreath() {
    const b = B.body, T = K.T(), om = omen(), hold = K.chance(0.5, 'long') ? G.rrand(0.95, 1.25) : G.rrand(0.25, 0.45);
    yield* approach(170, 0.9);
    const up = 0.42 * T, rise = 0.4 * T, tele = up + hold + rise;
    go(told('hush', om), 12, 0.85); sfx('Breath', 'Tell', { dur: up });
    swing({ a0: -2.2, a1: 0.66, tele, dmg: 2, r: 218, pose: told('cutDown', om) });
    let e = 0, rose = false;
    while (e < tele) {
      const dt = yield; e += dt;
      const low = e < up + hold;
      for (const n of m.candles) n.dip = G.damp(n.dip, low ? 1 : 0, low ? 9 : 16, dt);
      if (!low && !rose) { rose = true; AU.play('vFlame'); sfx('Breath', 'Tick'); for (const n of m.candles) n.flare = 1; }
      if (e < up + hold + rise * 0.5) facePlayer();
    }
    yield* carry(40, 0.12); land(1.6, 34, 1); sfx('Breath', 'Hit');
    yield* wait(0.3);
    yield* after(om, 0.8);
  }

  // He bows his head and his candles flare, and burning wax is flung out in arcs on both sides. Where it lands, it burns for a while.
  // (Cut a drop out of the air and it makes no pool. Every candle that has gone out leaves wider gaps.)
  function* atkWaxfall() {
    const b = B.body, T = K.T(), tele = 0.7 * T;
    go('bow', 12, 0.85); sfx('Waxfall', 'Tell', { dur: tele });
    let e = 0;
    while (e < tele) { const dt = yield; e += dt; for (const n of m.candles) n.flare = Math.min(1.3, (n.flare || 0) + dt * 3); }
    const lit = m.candles.map((n, i) => (n.lit > 0.5 ? i : -1)).filter((i) => i >= 0), n = Math.max(3, lit.length);
    // (pools 60 wide and 118 or more apart: always room to stand between two)
    go('salute', 22, 0.6); AU.play('vFlame', { vol: 1.6 }); sfx('Waxfall', 'Go'); clank(0.9);
    const g = 900, step = 590 / n, shift = G.rrand(0, 50);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const [x, y] = at(...N.wick(m.K, lit[i % lit.length])), tx = b.x + s * (96 + shift + i * step), t = 1.02 + i * 0.07;
      if (tx < WL + 30 || tx > WR - 30) continue;
      H.orb(x, y, (tx - x) / t, (FLOOR - 10 - y) / t - g * t / 2, {
        r: 10, grav: g, tint: WAX,
        onPop(o) { if (o.y > FLOOR - 30) H.pool({ x: o.x, w: 60, hgt: 22, tele: 0.4, active: 1.8, tint: WAX }); },
      });
    }
    yield* wait(0.55);
    b.exposed = true; yield* wait(0.7); b.exposed = false;
  }

  // For a hero who stays behind him. He does not turn: his candles shake, and spines stab out of his back between them.
  function* atkBacklash() {
    const b = B.body, T = K.T(), tele = 0.5 * T, f = b.face;
    go(Object.assign({}, POSE.bow, { sp: 0.62, ar: 18 }), 15, 0.75); sfx('Backlash', 'Tell', { dur: tele }); m.wide = 0.6; m.jit = 1.2;
    for (const n of m.candles) n.shake = tele * 2.4;
    warn(b.x - f * 10, b.x - f * 215, tele, null, 170);
    yield* wait(tele * 0.8); m.jit = 0; yield* wait(tele * 0.2);
    go('bow', 34, 0.5); m.wide = 1; F.shake(7); sfx('Backlash', 'Go'); clank(0.8);
    [[0.2, -0.5], [0.4, -0.36], [0.6, -0.22], [0.8, 0.0], [0.95, 0.24]].forEach(([s, a], i) => lash(Math.PI + a, 190, { s, delay: i * 0.02, w: 15, bow: 6 }));
    yield* wait(0.5); m.wide = 0;
    b.exposed = true; yield* wait(0.5); b.exposed = false;
  }

  // He takes the flame off one of his candles in his hand and lobs it. It leaves a pool of burning wax.
  // Its tell: if he takes two flames, one after the other, he throws two, and the second is thrown to where you are by then.
  function* atkFlame() {
    const b = B.body, T = K.T(), two = K.chance(0.35 + 0.1 * candlesOut(), 'two');
    facePlayer();
    const lit = m.candles.map((n, i) => (n.lit > 0.5 ? i : -1)).filter((i) => i >= 0).reverse();
    const n = two && lit.length > 1 ? 2 : 1, taken = [];
    go('cupFlame', 13, 0.82); sfx('Flame', 'Tell', { dur: 0.5 * T }); yield* wait(0.42 * T);
    for (let i = 0; i < n; i++) { m.candles[lit[i]].away = 1; taken.push(m.candles[lit[i]]); B.held = i + 1; AU.play('vFlame'); sfx('Flame', 'Tick'); yield* wait(0.26 * T); }
    for (let i = 0; i < n; i++) {
      facePlayer();
      go(Object.assign({}, POSE.cupFlame, { ox: -40, oy: -156 }), 18, 0.7); yield* wait(0.2 * T);
      go('tossFlame', 34, 0.6); yield* wait(0.07);
      B.held--; sfx('Flame', 'Go');
      const [x, y] = at(m.K.armF.ex, m.K.armF.ey), t = 0.86, g = 1100, tx = C(P().x, WL + 60, WR - 60);
      H.orb(x, y, (tx - x) / t, (FLOOR - 14 - y) / t - g * t / 2, {
        r: 15, grav: g, tint: WAX,
        onPop(o) { if (o.y > FLOOR - 36) { H.pool({ x: o.x, w: 150, hgt: 30, tele: 0.28, active: 3, tint: WAX }); AU.play('vFlame', { vol: 1.5 }); F.scorch(o.x, 60, N.GOLD); } },
      });
      yield* wait(i < n - 1 ? 0.42 * T : 0.3);
    }
    b.exposed = true; yield* wait(0.45); b.exposed = false;
    for (const q of taken) { q.away = 0; q.flare = 0.6; }
    AU.play('vFlame', { vol: 0.7 });
  }

  // For a hero who keeps away: black tears well out of the wound, hang, and drift after you. Cut them down.
  function* atkWeeping() {
    const T = K.T(), n = 4 + Math.min(2, candlesOut());
    facePlayer(); go('open', 11, 0.85); m.spill = 0.8; sfx('Weeping', 'Tell', { dur: 0.6 * T }); yield* wait(0.6 * T);
    for (let i = 0; i < n; i++) {
      const [x, y] = at(m.K.wx + 8, m.K.wy), up = G.rrand(-1, 1);
      sfx('Weeping', 'Tick');
      const o = H.orb(x, y, B.body.face * (60 + (i * 137) % 260), -300 + (i * 190) % 420 + 30 * up, {
        r: 12, life: 4.4, tint: INK,
        steer(q, dt) {
          if (q.t < 0.75) { q.vx *= Math.exp(-2 * dt); q.vy *= Math.exp(-2.6 * dt); return; } // it hangs
          const Pl = P(), want = Math.atan2(Pl.y - 24 - q.y, Pl.x - q.x), sp = Math.min(235, Math.hypot(q.vx, q.vy) + 320 * dt);
          const a = Math.atan2(q.vy, q.vx), turn = C(G.angDiff(a, want), -1.7 * dt, 1.7 * dt);
          const na = q.woke ? a + turn : want; q.woke = true;
          q.vx = Math.cos(na) * sp; q.vy = Math.sin(na) * sp;
        },
      });
      o.draw = drawTear;
      yield* wait(0.2);
    }
    m.spill = 0; yield* wait(0.5);
  }
  function drawTear(ctx) {
    const r = this.r, a = Math.atan2(this.vy, this.vx);
    D.glow(ctx, N.UV, this.x, this.y, r * 2.2, 0.28);
    ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(-r * 2.1, 0); ctx.quadraticCurveTo(-r * 0.4, -r, r * 0.4, -r * 0.8); ctx.arc(r * 0.2, 0, r * 0.82, -1.3, 1.3); ctx.quadraticCurveTo(-r * 0.4, r, -r * 2.1, 0); ctx.closePath();
    ctx.fillStyle = N.VOID; ctx.fill(); ctx.strokeStyle = G.rgba(DANGER, 0.9); ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = G.rgba(N.UHOT, 0.9); ctx.beginPath(); ctx.arc(r * 0.4, -r * 0.25, r * 0.18, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // For a hero who stays over his head: the dark gathers on the floor below you, follows, stops, and goes up like a tower. Twice.
  function* atkUpwell() {
    const b = B.body, T = K.T();
    go('kneel', 13, 0.85); sfx('Upwell', 'Tell', { dur: 0.6 * T });
    for (let i = 0; i < 2; i++) {
      const follow = (i ? 0.4 : 0.6) * T, lock = 0.3 * T, mark = K.columnMark(P().x, 72);
      let e = 0;
      while (e < follow + lock) {
        const dt = yield; e += dt;
        if (e < follow) mark.x = C(P().x, WL + 30, WR - 30); else mark.locked = true;
        mark.k = Math.min(1, e / (follow + lock));
      }
      mark.dead = true; sfx('Upwell', 'Hit'); F.shake(6);
      for (const [dx, h] of [[-22, 250], [0, 360], [22, 280]]) spear(mark.x + dx, { tele: 0, h, w: 30, lean: dx * 0.002 });
      yield* wait(0.18);
    }
    b.exposed = true; yield* wait(0.5); b.exposed = false;
  }

  // An arm of ichor shoots out of the wound and takes hold of you, and he reels you in. Being pulled in costs one health.
  // Its tell: his helm. Up, the arm comes at the height of a jump and passes over anyone standing; down, it comes along the floor.
  function* atkReach() {
    const b = B.body, Pl = P(), T = K.T(), high = K.chance(0.5, 'high'), tele = 0.66 * T;
    facePlayer();
    const look = told('open', { slip: true, high });
    go(Object.assign({}, look, { oc: 0, ox: -46, oy: -120 }), 13, 0.82); m.spill = 0.9; sfx('Reach', 'Tell', { dur: tele });
    const f = b.face, REACH = 430;
    warn(b.x + f * 20, b.x + f * (REACH + 20), tele, high ? 'down' : 'jump', high ? 190 : 54);
    yield* wait(tele * 0.7); m.jit = 1.6; yield* wait(tele * 0.18); m.jit = 0; yield* wait(tele * 0.12);
    const y1 = high ? FLOOR - 112 : FLOOR - 22;
    const a = B.arm = { k: 0, y: y1, f, grip: 0 };
    sfx('Reach', 'Go'); AU.play('vLash'); F.shake(5);
    let e = 0, caught = false, done = false;
    const at1 = () => at(m.K.wx, m.K.wy);
    while (e < 0.42 && !caught) {
      const dt = yield; e += dt;
      a.k = e < 0.2 ? E.outCubic(e / 0.2) : e < 0.28 ? 1 : 1 - (e - 0.28) / 0.14;
      if (done || e > 0.3 || !G.canHurt()) continue;
      const [wx] = at1(), reach = REACH * a.k, d = (Pl.x - wx) * f;
      // (it leaves the wound and drops, or rises, to its height over its first stretch)
      const ya = L(at1()[1], y1, smoothK(d / 150));
      if (d > 20 && d < reach + 8 && Pl.y > ya - 12 && Pl.y - 43 < ya + 12) {
        // a dodge, a guard or a moment when nothing can touch them is answered as any blow is
        const guard = Pl.cast && Pl.cast.kind === 'guard';
        if (Pl.iframes > 0 || Pl.inv > 0 || Pl.ulting || Pl.seq || Pl.fly || Pl.hidden || guard || G.debug.god) { done = true; Pl.tryHit(1, b.x, { kind: 'reach', owner: b }); } else caught = true;
      }
    }
    if (caught) {
      const hold = Pl.grabbed = { x: Pl.x, y: Pl.y, src: 'vigil', face: -f }, sx = Pl.x, sy = Pl.y;
      a.grip = 1; AU.play('pull'); F.stop(0.06);
      go('haul', 20, 0.7);
      e = 0;
      while (e < 0.46 && Pl.grabbed === hold) {
        const dt = yield; e += dt;
        const q = E.inQuad(Math.min(1, e / 0.46)), [wx] = at1(), x1 = C(wx + f * 34, WL + 14, WR - 14);
        hold.x = L(sx, x1, q); hold.y = L(sy, FLOOR, q);
        a.y = hold.y - 22; a.k = C(Math.abs(hold.x - wx) / REACH, 0, 1);
      }
      if (Pl.grabbed === hold) { Pl.grabbed = null; Pl.inv = 0; Pl.iframes = 0; if (G.canHurt()) { sfx('Reach', 'Hit'); Pl.tryHit(1, b.x, { kind: 'reach', owner: b }); } }
      B.arm = null; m.spill = 0;
      yield* wait(0.6);
      return;
    }
    B.arm = null; m.spill = 0.3; go('buckle', 14, 0.75);
    b.exposed = true; yield* wait(0.9); b.exposed = false; m.spill = 0;
  }
  const smoothK = (k) => { k = C(k, 0, 1); return k * k * (3 - 2 * k); };

  // A patch of his dark comes loose and creeps after you along the floor. It stops, and spears come up out of it. Three times.
  function* atkDark() {
    const b = B.body, T = K.T();
    go('kneel', 13, 0.85); m.spill = 0.8; sfx('Dark', 'Tell', { dur: 0.7 * T }); yield* wait(0.5 * T);
    const patch = H.add({
      kind: 'vdark', layer: 'under', x: b.x, k: 0, stop: 0,
      update(dt) {
        if (this.done) { this.k -= dt * 4; if (this.k <= 0) { this.k = 0; this.dead = true; } return; }
        this.k = Math.min(1, this.k + dt * 3);
        if (this.stop > 0) { this.stop -= dt; return; }
        this.x += C(P().x - this.x, -235 * dt, 235 * dt);
        if (Math.random() < dt * 14) F.spawn({ x: this.x + G.rand(-40, 40), y: FLOOR - 2, vx: 0, vy: -G.rand(20, 60), life: 0.5, size: G.rand(1.5, 2.6), color: N.UV });
      },
      danger() { return this.stop > 0 && !this.done ? [this.x, 74, this.stop - 0.65] : null; },
      draw(ctx) {
        const w = 66 * this.k, t = G.t;
        ctx.beginPath();
        for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU, r = 1 + 0.09 * Math.sin(a * 5 + t * 5) + 0.06 * Math.sin(a * 8 - t * 3); ctx.lineTo(this.x + Math.cos(a) * w * r, FLOOR + 3 + Math.sin(a) * 6 * r); }
        ctx.closePath(); ctx.fillStyle = 'rgba(3,2,8,0.94)'; ctx.fill();
        ctx.strokeStyle = this.stop > 0 ? G.rgba(DANGER, 0.9) : G.rgba(N.UV, 0.7); ctx.lineWidth = this.stop > 0 ? 2.4 : 1.4; ctx.stroke();
      },
    });
    B.patch = patch;
    for (let i = 0; i < 3; i++) {
      yield* wait((i ? 1.0 : 0.9) * T);
      const lock = 0.52 * T; patch.stop = lock + 0.65; // (it waits for its spears to go down) sfx('Dark', 'Tick');
      for (const [dx, h] of [[-44, 96], [-15, 140], [15, 128], [44, 100]]) spear(patch.x + dx, { tele: lock, h, w: 28, lean: dx * 0.004 });
      yield* wait(lock); sfx('Dark', 'Hit'); yield* wait(0.3);
    }
    patch.done = true; B.patch = null; m.spill = 0;
    b.exposed = true; yield* wait(0.5); b.exposed = false;
  }

  // Two or three measured paces, each ending in a thrust at chest height.
  // Its tell: if his hand has slipped, his arm is drawn out on the last of them and the point comes far further.
  function* atkProcession() {
    const b = B.body, T = K.T(), om = omen(), n = K.chance(0.5, 'three') ? 3 : 2;
    facePlayer(); go(told('salute', om), 12, 0.85); sfx('Procession', 'Tell', { dur: 0.4 * T }); yield* wait(0.36 * T);
    for (let i = 0; i < n; i++) {
      facePlayer();
      const f = b.face, long = om.slip && i === n - 1, tele = (long ? 0.6 : 0.4) * T, dx = 96, ext = long ? 130 : 0;
      go(told('thrustGather', om), 18, 0.8); AU.play('stomp'); F.dust(b.x, FLOOR, 3, { speed: [20, 90], size: [4, 8], a: 0.32 });
      warn(b.x, keep(b.x + f * dx) + f * (266 + ext), tele, 'jump', 70);
      if (long) { m.jit = 1.6; m.spill = 0.7; }
      yield* wait(Math.max(0.05, tele - 0.2));
      { const [x, y] = tip(); F.glint(x, y, long ? 36 : 26, long ? N.UHOT : N.GHOT); AU.play('glint'); }
      yield* wait(0.2);
      m.jit = 0; m.stretch = ext;
      go(Object.assign({}, told('thrustOut', om), long ? { ax: POSE.thrustOut.ax + ext } : {}), 36, 0.74); m.trailOn = 1; bladeHurts(0.2); sfx('Procession', 'Go'); AU.play('vSwing', { vol: long ? 1.3 : 0.9 });
      yield* carry(dx, 0.15); m.trailOn = 0; clank(0.4);
      yield* wait(long ? 0.4 : 0.16);
      if (long) { let e = 0; while (e < 0.3) { const dt = yield; e += dt; m.stretch = Math.max(0, ext * (1 - e / 0.3)); } m.stretch = 0; m.spill = 0; }
    }
    go(om.slip ? 'buckle' : 'thrustOut', 10);
    b.exposed = true; yield* wait(0.7); b.exposed = false;
  }

  // ------------------------------------------------------------------ phase II
  // The stillness before a blow: for a moment nothing on him moves.
  function* still(t) { m.jit = 0; m.hush = t; yield* wait(t); }
  const bodyHurts = (dmg) => { B.body.hurt = !!dmg; B.body.hurtBy = Number(dmg) || 0; }; // (true is 1)
  // Down on the floor and wide open. (Truly down: the gold shows in his visor, as it never does in Slump.)
  function* sprawled(t) {
    const b = B.body;
    go('sprawl', 26, 0.55); m.trailOn = 0; m.down = true;
    b.exposed = true; yield* wait(t); m.down = false;
    m.jit = 1.8; go('rearGather', 12, 0.6); yield* wait(0.3); m.jit = 0;
    b.exposed = false;
  }

  // Three pounces, each thrown at where you stand as he springs, and the last is higher and breaks the floor.
  function* atkRampage() {
    const b = B.body, T = K.T(), n = 3 + (G.twist() ? 1 : 0); // (v3.3d: Ascension +3, its own way: G.twist()) a fourth pounce
    for (let i = 0; i < n; i++) {
      const big = i === n - 1, tele = (i ? 0.4 : 0.62) * T;
      facePlayer(); go('coil', i ? 24 : 16, 0.72); sfx('Rampage', i ? 'Tick' : 'Tell', { dur: tele });
      if (!i) m.jit = 1.6;
      yield* wait(tele - 0.2 * T); facePlayer(); yield* still(0.2 * T);
      const f = b.face, x1 = keep(P().x - f * 165), dur = big ? 0.74 : 0.54;
      warn(x1 - f * 10, x1 + f * (big ? 320 : 300), dur);
      go('air', 24, 0.6); sfx('Rampage', 'Go'); F.dust(b.x, FLOOR, 12, { dir: -f, speed: [80, 320], size: [7, 15] }); F.kick(-f * 3, 4); spray(5, 260);
      let cut = false;
      yield* leapTo(x1, big ? 220 : 130, dur, (q) => { if (q > 1 - 0.14 / dur && !cut) { cut = true; go('slam', 36, 0.58); m.trailOn = 1; bladeHurts(0.22, { dmg: big ? 2 : 1 }); bodyHurts(big ? 2 : 1); } });
      bodyHurts(false);
      const x = land(big ? 2 : 1.4, big ? 64 : 46); sfx('Rampage', 'Hit'); spray(10, 520);
      if (big) { F.impact(x, FLOOR - 30, 0.07); for (let j = 0; j < 4; j++) for (const s of [-1, 1]) spear(x + s * (118 + j * 64), { tele: (0.3 + j * 0.08) * T, h: 130 - j * 14, w: 32, lean: s * 0.3 }); }
      yield* wait(0.06);
      go('skid', 18, 0.5);
      yield* carry(big ? 46 : 60, 0.24, E.outQuad, sparks);
    }
    b.exposed = true; yield* wait(1.0); b.exposed = false;
  }
  function sparks(dt) {
    if (Math.random() < dt * 60) { const x = tip()[0]; F.burst(x, FLOOR - 3, { n: 2, color: N.UHOT, kind: 'spark', speed: [120, 420], angle: -Math.PI / 2 - B.body.face * 0.8, spread: 0.9, life: [0.15, 0.3], size: [1.2, 2], grav: 700 }); }
  }

  // Five wild swings, each dragging him after it, until the last takes his legs out from under him and he lies there.
  function* atkThrash() {
    const b = B.body, T = K.T();
    yield* approach(250, 0.7);
    const t0 = 0.66 * T;
    go('flailHigh', 17, 0.66); m.jit = 1.8; sfx('Thrash', 'Tell', { dur: t0 });
    const DOWN = [-2.2, 0.4], UP = [0.4, -1.9], SIDE = [-1.7, 0.34];
    const seq = [['flailDown', DOWN, 66, 1.1], ['flailBack', UP, 30, 0], ['flailDown', DOWN, 84, 1.2], ['flailBack', UP, 24, 0], ['flailSide', SIDE, 110, 0]];
    for (let i = 0; i < seq.length; i++) {
      const [pose, [a0, a1], dx, hit] = seq[i], tele = i ? (i === 4 ? 0.36 : 0.28) * T : t0;
      if (i && i % 2 === 0) facePlayer();
      swing({ a0, a1, tele, pose, r: 226, cx: 36, cy: 84, z: 0.5, dmg: i === 4 ? 2 : 1 });
      if (i) yield* wait(tele); else { yield* wait(tele - 0.2); yield* still(0.2); }
      spray(4, 480);
      yield* carry(dx, 0.18);
      if (hit) { const x = land(hit); spear(x + b.face * 60, { tele: 0.3 * T, h: 92, w: 28, lean: b.face * 0.3 }); } else { F.kick(b.face * 4, -2); F.shake(4); }
    }
    go('sprawl', 24, 0.55); yield* carry(80, 0.2, E.outQuad);
    F.thud(b.x + b.face * 30, FLOOR, 1.5, { col: N.UV }); F.shake(9); clank(1.3); spray(14, 420); sfx('Thrash', 'Hit'); AU.play('boom');
    yield* sprawled(1.5);
  }

  // He scrapes the floor and runs the whole arena down without looking where it ends.
  // Into a standing pillar, he brings it down and is stunned, and its rubble stays as a ledge. With no pillar there, he wheels round and runs back.
  function* atkHeadlong() {
    const b = B.body, T = K.T();
    facePlayer();
    for (let run = 0; run < 2; run++) {
      const tele = (run ? 0.62 : 0.95) * T, f = b.face, wall = f > 0 ? edgeR() : edgeL();
      go('brace', 14, 0.75); m.jit = 1.2; sfx('Headlong', run ? 'Tick' : 'Tell', { dur: tele });
      warn(b.x, wall + f * 110, tele, 'jump', 140);
      let e = 0, d = 0;
      while (e < tele - 0.2) {
        const dt = yield; e += dt; d += dt;
        go(Object.assign({}, POSE.brace, { ax: 72 + 14 * Math.sin(e * 13), bl: 1.1 + 0.1 * Math.sin(e * 13) }), 22, 0.7);
        if (d > 0.22) { d = 0; AU.play('vScrape'); F.dust(b.x - f * 70, FLOOR, 2, { dir: -f, speed: [60, 220], size: [5, 10] }); const x = tip()[0]; F.burst(x, FLOOR - 3, { n: 5, color: N.UHOT, kind: 'spark', speed: [100, 340], angle: -Math.PI / 2 - f * 0.8, spread: 1, life: [0.15, 0.3], size: [1.2, 2], grav: 700 }); }
      }
      yield* still(0.2);
      sfx('Headlong', 'Go'); AU.play('vGrowl', { dur: 0.6 }); bodyHurts(2); m.gph = 0.05;
      let v = 120, last = 0;
      while ((b.x - wall) * f < 0) {
        const dt = yield;
        v = G.damp(v, 780, 5, dt); b.x += f * v * dt; m.gph += v * dt * 0.34 / 150;
        if ((b.x - wall) * f > 0) b.x = wall;
        m.target = gallopPose(m.gph); m.target.stiff = 60; m.w = 26; m.z = 0.7;
        const n = Math.floor(m.gph * 2 + 0.2);
        if (n !== last) { last = n; hoof(n % 2 ? 110 : -50); spray(2, 180); }
      }
      bodyHurts(false);
      const side = f > 0 ? 1 : 0, standing = B.pillars[side].up, wx = f > 0 ? WR - 24 : WL + 24;
      go('crushed', 36, 0.55); F.shake(standing ? 16 : 9); F.kick(f * 11, 2); clank(1.5); spray(standing ? 30 : 12, 600); AU.play('slam'); sfx('Headlong', 'Hit');
      if (standing) {
        F.stop(0.1); F.impact(wx, FLOOR - 90, 0.08); AU.play('shatter'); AU.play('boom');
        B.pillars[side].up = false; B.pillars[side].t = 0;
        F.burst(wx, FLOOR - 120, { n: 24, color: '38,34,52', kind: 'chunk', speed: [160, 720], angle: f > 0 ? Math.PI : 0, spread: 2.4, life: [0.6, 1.2], size: [4, 11], grav: 1500, jitter: 80 });
        F.dust(wx, FLOOR - 60, 16, { dir: -f, speed: [60, 320], size: [9, 20], up: 120, jitter: 50 });
      }
      yield* wait(0.1);
      if (standing) {
        go('thrown', 20, 0.6); yield* leapTo(b.x - f * 190, 80, 0.5);
        F.thud(b.x, FLOOR, 1.4, { col: N.UV }); F.shake(7); clank(1.1); AU.play('boom');
        rubble(side);
        yield* sprawled(2.1);
        return;
      }
      go('skid', 16, 0.6); yield* wait(0.3); b.face = -f;
      if (run) { b.exposed = true; yield* wait(0.9); b.exposed = false; }
    }
  }
  function hoof(lx) {
    const x = at(lx, 0)[0], f = B.body.face;
    F.dust(x, FLOOR, 4, { dir: -f, speed: [60, 240], size: [6, 13], up: 60, a: 0.42 }); F.kick(0, 3); F.shake(2.2); AU.play('stomp');
    F.burst(x, FLOOR - 3, { n: 3, color: '30,26,40', kind: 'chunk', speed: [140, 380], angle: -Math.PI / 2 - f * 0.6, spread: 1.2, life: [0.4, 0.8], size: [2, 4], grav: 1500 });
  }
  // A fallen pillar leaves something to stand on, for the rest of the fight.
  function rubble(side) {
    const w = 104, x = side ? WR - w - 4 : WL + 4, top = 520;
    G.arena.platforms.push({ x, w, y: FLOOR + 40, top, rise: 0, target: 1, bob: 0, bv: 0, downT: 0 });
  }

  // He rears up on two legs, as he used to stand, and screams. Spears come up in rows, with room to stand between them.
  // Its tell: his tendrils. Trailing, the rows run out from him; spread wide, they come in from the walls.
  function* atkHowl() {
    const b = B.body, T = K.T(), inward = K.chance(0.5, 'inward'), tg = 0.7 * T;
    go('rearGather', 12, 0.8); m.jit = 1.5; m.wide = inward ? 1.4 : 0; sfx('Howl', 'Tell', { dur: tg });
    yield* wait(tg - 0.2); yield* still(0.2);
    go('rear', 24, 0.55); m.spill = 1.6; spray(24, 720); F.shake(8); F.kick(0, -5); clank(1); AU.play('vHowl'); sfx('Howl', 'Go');
    const GAP = 80, xs = [];
    for (let x = b.x + 140; x < WR; x += GAP) xs.push(x);
    for (let x = b.x - 140; x > WL; x -= GAP) xs.push(x);
    const far = Math.max(...xs.map((x) => Math.abs(x - b.x)), 1);
    for (const x of xs) { const d = Math.abs(x - b.x), q = inward ? far - d : d - 140; spear(x, { tele: 0.55 * T + q / 620, h: 150, w: 34, lean: G.sign(x - b.x) * 0.1 }); }
    let e = 0, d = 0.3;
    const end = 0.55 * T + (far - 140) / 620 + 0.1;
    while (e < Math.max(1, end)) { const dt = yield; e += dt; d += dt; if (d > 0.36) { d = 0; const [x, y] = at(m.K.ex, m.K.ey); F.ripple(x, y, 380, 0.5, 1.1); F.shake(5); m.rig.kick('hd', -1.2); } m.jit = 1.1; }
    m.jit = 0; m.wide = 0; m.spill = 0;
    warn(b.x, b.x + b.face * 290, 0.42);
    go('rearGather', 12, 0.8); yield* wait(0.24); // he gathers once more before he comes down
    go('slam', 30, 0.6); yield* wait(0.18); land(1.3, 44);
    b.exposed = true; yield* wait(0.9); b.exposed = false;
  }

  // Four stabs with the sword-leg, walked forward one after another, each down at where you stand.
  // Its tell: if he shudders before the last, he drives it in too deep and it sticks.
  function* atkStilts() {
    const b = B.body, T = K.T(), deep = K.chance(0.5, 'deep');
    yield* approach(200, 0.9);
    for (let i = 0; i < 4; i++) {
      const last = i === 3, tele = (i ? 0.44 : 0.6) * T;
      facePlayer(); go('stabUp', i ? 22 : 16, 0.75); sfx('Stilts', i ? 'Tick' : 'Tell', { dur: tele });
      if (last && deep) m.jit = 2;
      const dx = C(Math.abs(P().x - b.x) - 190, 0, 90);
      yield* carry(dx, tele * 0.6, E.inOutQuad);
      const d = C(Math.abs(P().x - b.x), 104, 226), f = b.face;
      warn(b.x + f * (d - 34), b.x + f * (d + 34), tele * 0.4, null, 150);
      yield* still(tele * 0.4);
      // the hand goes where the point will reach the floor at d
      const hx = C(d - 62, 56, 126), hy = -Math.sqrt(Math.max(900, 150 * 150 - (d - hx) * (d - hx)));
      go(beast({ hx: -40, hy: -64, sp: 1.6, ar: 20, nk: 1.9, hd: 0.5, jw: 0.8, ax: hx, ay: hy, bl: Math.atan2(-hy, d - hx) }), 36, 0.68);
      bladeHurts(0.17); sfx('Stilts', 'Go'); m.trailOn = 1;
      yield* wait(0.13); land(last ? 1.5 : 1, last && deep ? 54 : 30);
      yield* wait(last ? 0.1 : 0.12);
    }
    if (deep) { m.jit = 1.4; m.sink = 34; sfx('Stilts', 'Hit'); }
    b.exposed = true; yield* wait(deep ? 1.5 : 0.7); b.exposed = false; m.jit = 0; m.sink = 12;
  }

  // He springs up out of sight and crawls about overhead. Black drips fall from under him and show where he is.
  // Its tell: the drips. They stop just before he drops, and he drops where the last one fell.
  function* atkOverhang() {
    const b = B.body, T = K.T(), tg = 0.55 * T;
    go('coil', 18, 0.72); sfx('Overhang', 'Tell', { dur: tg }); yield* wait(tg - 0.15); yield* still(0.15);
    go('air', 26, 0.6); sfx('Overhang', 'Go'); F.dust(b.x, FLOOR, 14, { speed: [80, 320], size: [7, 15] }); F.shake(6);
    let e = 0;
    while (e < 0.36) { const dt = yield; e += dt; b.y = FLOOR - 820 * E.inQuad(Math.min(1, e / 0.36)); }
    b.hidden = true;
    const crawl = G.rrand(1.3, 2.1); let d = 0; e = 0;
    while (e < crawl) {
      const dt = yield; e += dt; d += dt;
      b.x = keep(b.x + C(P().x - b.x, -330 * dt, 330 * dt));
      if (d > 0.13) { d = 0; drip(b.x + G.rand(-26, 26)); }
    }
    const hold = 0.62 * T, x = b.x; // nothing falls: he has stopped
    const mark = K.columnMark(x, 190); mark.locked = true;
    e = 0; while (e < hold) { const dt = yield; e += dt; mark.k = e / hold; }
    mark.dead = true;
    b.hidden = false; facePlayer(); b.y = FLOOR - 700; go('slam', 30, 0.7); N.solve(m); m.turn = b.face;
    bodyHurts(2); e = 0;
    while (e < 0.2) { const dt = yield; e += dt; b.y = FLOOR - 700 * (1 - E.inQuad(Math.min(1, e / 0.2))); }
    b.y = FLOOR; bodyHurts(false);
    K.crush(x, FLOOR - 28, 102, 30, 2); K.impact(x, true, N.UV); sfx('Overhang', 'Hit'); clank(1.4); spray(24, 620);
    for (const s of [-1, 1]) for (let j = 0; j < 2; j++) spear(x + s * (150 + j * 62), { tele: (0.34 + j * 0.1) * T, h: 110, w: 30, lean: s * 0.3 });
    b.exposed = true; yield* wait(1.0); b.exposed = false;
  }
  function drip(x) {
    H.add({
      kind: 'drip', layer: 'over', x, y: -30, vy: 260,
      update(dt) { this.vy += 1500 * dt; this.y += this.vy * dt; if (this.y > FLOOR) { this.dead = true; m.splats.push({ x, w: 8, t: 0 }); AU.play('vDrip'); F.burst(x, FLOOR - 2, { n: 3, color: N.UV, speed: [40, 140], angle: -Math.PI / 2, spread: 1.6, life: [0.2, 0.4], size: [1.4, 2.4], grav: 500 }); } },
      draw(ctx) { ctx.fillStyle = N.VOID; ctx.strokeStyle = G.rgba(N.UV, 0.9); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(x, this.y, 3.4, 11, 0, 0, TAU); ctx.fill(); ctx.stroke(); },
    });
  }

  // He throws himself the length of the arena behind the sword.
  // Its tell: the sword-leg. Scraping the floor, he ploughs along it, and you go over or through him; lifted, he flies, and passes over anyone who stays down.
  function* atkPlough() {
    const b = B.body, T = K.T(), high = K.chance(0.5, 'high'), tele = 0.82 * T;
    facePlayer();
    const f = b.face, x0 = b.x, x1 = keep(x0 + f * Math.max(460, Math.abs(P().x - x0) + 220));
    go(high ? 'lifted' : 'low', 15, 0.76); sfx('Plough', 'Tell', { dur: tele });
    warn(x0, x1 + f * 250, tele, high ? 'down' : 'jump', high ? 190 : 120);
    let e = 0, d = 0;
    while (e < tele - 0.2) { const dt = yield; e += dt; d += dt; if (!high && d > 0.2) { d = 0; AU.play('vScrape'); sparks(1); } }
    yield* still(0.2);
    sfx('Plough', 'Go'); m.trailOn = 1;
    const dur = C(Math.abs(x1 - x0) / 980, 0.3, 0.9);
    if (high) {
      // up, and flat through the air well over a standing hero's head
      go('fly', 30, 0.66);
      e = 0; while (e < 0.13) { const dt = yield; e += dt; b.y = FLOOR - 112 * E.outQuad(Math.min(1, e / 0.13)); }
      bodyHurts(true); bladeHurts(dur);
      e = 0; while (e < dur) { const dt = yield; e += dt; b.x = L(x0, x1, Math.min(1, e / dur)); b.y = FLOOR - 112 - 10 * Math.sin(Math.PI * Math.min(1, e / dur)); }
      bodyHurts(false);
      go('skid', 22, 0.6);
      e = 0; while (e < 0.16) { const dt = yield; e += dt; b.y = FLOOR - 112 * (1 - E.inQuad(Math.min(1, e / 0.16))); }
      b.y = FLOOR; land(1.2); m.trailOn = 0;
      b.exposed = true; yield* wait(1.0); b.exposed = false;
      return;
    }
    go('plough', 30, 0.66); bodyHurts(true); bladeHurts(dur);
    e = 0; let c = 0;
    while (e < dur) {
      const dt = yield; e += dt; c += dt;
      b.x = L(x0, x1, Math.min(1, e / dur)); sparks(dt * 2);
      if (c > 0.05) { c = 0; const x = tip()[0]; F.burst(x, FLOOR - 4, { n: 3, color: '30,26,40', kind: 'chunk', speed: [160, 460], angle: -Math.PI / 2 - f * 0.5, spread: 1, life: [0.4, 0.8], size: [3, 6], grav: 1500 }); F.shake(3); }
    }
    bodyHurts(false); m.trailOn = 0; sfx('Plough', 'Hit'); land(1.2);
    go('skid', 18, 0.6);
    b.exposed = true; yield* wait(1.0); b.exposed = false;
  }

  // The five black flames leave their candles, hang over him in a row, and dive at you one after another.
  // Its tell: the next to dive swells first. Cut one as it comes and it goes out.
  function* atkBlackflames() {
    const b = B.body, T = K.T(), tg = 0.6 * T, list = [];
    go('bristle', 13, 0.8); sfx('Blackflames', 'Tell', { dur: tg }); m.wide = 0.6; yield* wait(tg);
    for (let i = 0; i < 5; i++) {
      const n = m.candles[i], [x, y] = at(...N.wick(m.K, i));
      n.away = 1; sfx('Blackflames', 'Tick');
      const o = H.orb(x, y, 0, 0, {
        r: 13, life: 12, tint: INK,
        steer(q, dt) {
          if (q.going) return;
          const hx = C(b.x, WL + 190, WR - 190) + (i - 2) * 74, hy = FLOOR - 296 - 22 * Math.cos((i - 2) * 0.8);
          q.vx = (hx - q.x) * 5; q.vy = (hy + Math.sin(G.t * 3 + i) * 6 - q.y) * 5;
          if (q.ready > 0) { q.ready -= dt; if (q.ready <= 0) { const Pl = P(), a = Math.atan2(q.aimY - q.y, q.aimX - q.x); q.going = true; q.vx = Math.cos(a) * 640; q.vy = Math.sin(a) * 640; sfx('Blackflames', 'Go'); void Pl; } else if (q.ready > 0.16) { q.aimX = P().x; q.aimY = P().y - 20; } }
        },
      });
      o.hits = function (Pl) { return !!this.going && G.circleRect(this.x, this.y, this.r * 0.75, Pl.box()); };
      o.draw = drawBlackflame; o.n = i;
      list.push(o);
      yield* wait(0.1);
    }
    m.wide = 0; go('prowl', 12);
    yield* wait(0.35 * T);
    const order = [0, 1, 2, 3, 4]; if (P().x > b.x) order.reverse();
    for (const i of order) {
      const o = list[i];
      if (o.dead) continue;
      o.ready = 0.5 * T; o.aimX = P().x; o.aimY = P().y - 20;
      facePlayer();
      yield* wait(0.5 * T + 0.06);
    }
    b.exposed = true; yield* wait(0.7); b.exposed = false;
    m.candles.forEach((n) => { n.away = 0; });
  }
  function drawBlackflame(ctx) {
    const up = this.going ? Math.atan2(this.vy, this.vx) + Math.PI / 2 + Math.PI : 0, k = this.ready > 0 ? 1.45 + 0.1 * Math.sin(G.t * 40) : 1, h = 34 * k, w = 10 * k;
    D.glow(ctx, N.UV, this.x, this.y, 30 * k, 0.16);
    if (this.ready > 0 && this.ready <= 0.16 && !this.going) {
      ctx.strokeStyle = G.rgba(DANGER, 0.7); ctx.lineWidth = 2; ctx.setLineDash([10, 8]);
      D.line(ctx, this.x, this.y, this.aimX, this.aimY); ctx.setLineDash([]);
    }
    ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.going ? up : Math.sin(G.t * 5 + this.n) * 0.1);
    ctx.beginPath(); ctx.moveTo(0, 12 * k); ctx.bezierCurveTo(-w * 1.4, 10 * k, -w, -h * 0.4, Math.sin(G.t * 9 + this.n) * 2, -h); ctx.bezierCurveTo(w, -h * 0.4, w * 1.4, 10 * k, 0, 12 * k); ctx.closePath();
    ctx.fillStyle = N.VOID; ctx.fill(); ctx.strokeStyle = this.ready > 0 || this.going ? G.rgba(DANGER, 0.95) : G.rgba(N.UV, 0.95); ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }

  // He plants the sword ahead of him and swings his whole body over it, and lands on the far side. Under the top of the swing is safe.
  // Its tell: the sword stays planted while he coils. If he coils a second time without letting go, he swings back again.
  function* atkPivot() {
    const b = B.body, T = K.T(), twice = K.chance(0.5, 'back');
    yield* approach(260, 0.7);
    for (let i = 0; i < (twice ? 2 : 1); i++) {
      const tele = (i ? 0.46 : 0.68) * T;
      if (!i) facePlayer(); else b.face = B.lastPivot;
      const f = b.face, R = 176;
      go(beast({ hx: -74, hy: -46, sp: 1.36, ar: 26, nk: 1.5, hd: 0.1, jw: 0.6, ax: 92, ay: -122, bl: 1.0, fx: -50, bx: -96 }), i ? 22 : 15, 0.76); sfx('Pivot', i ? 'Tick' : 'Tell', { dur: tele });
      // with a wall too near for the whole swing, he drags himself back from it as he coils
      const back = Math.max(0, (b.x + f * 2 * R - (f > 0 ? edgeR() : edgeL())) * f);
      warn(b.x + f * (2 * R - back) - 100, b.x + f * (2 * R - back) + 100, tele + 0.5);
      if (back > 1) yield* carry(-back, tele - 0.2, E.inOutQuad, sparks); else yield* wait(tele - 0.2);
      yield* still(0.2);
      const x0 = b.x, px = tip()[0], x1 = keep(2 * px - x0); // (over the very spot where the point is)
      sfx('Pivot', 'Go'); AU.play('vSwing', { vol: 1.4 }); bodyHurts(true); F.dust(b.x, FLOOR, 10, { dir: -f, speed: [80, 300], size: [7, 14] });
      let e = 0; const dur = 0.56;
      while (e < dur) {
        const dt = yield; e += dt;
        const q = E.inOutQuad(Math.min(1, e / dur)), th = Math.PI * q;
        m.stretch = 90 * Math.sin(th);
        b.x = keep(L(x0, x1, (1 - Math.cos(th)) / 2)); b.y = FLOOR - 170 * Math.sin(th);
        if (q > 0.5 && b.face === f) { b.face = -f; m.turn = -f; } // over the top: he comes down facing back the way he came
        // sword and arm in one line, from the planted point to his shoulder
        const dx = (px - b.x) * b.face, dy = FLOOR + 8 - b.y, sx = m.K.armN.x - dx, sy = m.K.armN.y - dy, dl = Math.hypot(sx, sy) || 1, bl = m.K.bladeL;
        go(Object.assign({}, POSE.air, { ax: dx + sx / dl * bl, ay: dy + sy / dl * bl, bl: Math.atan2(-sy, -sx), jw: 0.8 }), 36, 1); m.target.stiff = 90;
      }
      b.y = FLOOR; bodyHurts(false); m.stretch = 0;
      K.crush(b.x, FLOOR - 28, 96, 30); K.impact(b.x, false, N.UV); sfx('Pivot', 'Hit'); clank(1.2); spray(12, 520);
      go('skid', 22, 0.6); B.lastPivot = b.face;
      yield* wait(0.12);
    }
    b.exposed = true; yield* wait(0.9); b.exposed = false;
  }

  // For a hero who stays over his head: his back bristles, and his tendrils stab straight up in a fan.
  function* atkCrown() {
    const b = B.body, T = K.T(), tele = 0.55 * T;
    go('bristle', 16, 0.74); m.wide = 1; m.jit = 1.4; sfx('Crown', 'Tell', { dur: tele });
    const h = H.add({ kind: 'vwarn', layer: 'under', x: b.x, update() { this.x = b.x; if (this.t > tele) this.dead = true; }, danger(Pl) { return Pl.y < FLOOR - 70 ? [b.x, 190, tele - this.t] : null; }, draw() { } });
    void h;
    yield* wait(tele - 0.18); yield* still(0.18);
    m.wide = 1.6; F.shake(8); sfx('Crown', 'Go'); clank(0.9);
    [[0.05, -0.62], [0.2, -0.4], [0.36, -0.2], [0.52, 0], [0.68, 0.2], [0.84, 0.4], [0.98, 0.62]].forEach(([s, a], i) => lash(-Math.PI / 2 + a, 290, { s, delay: Math.abs(i - 3) * 0.02, w: 17, life: 0.72 }));
    yield* wait(0.6); m.wide = 0;
    b.exposed = true; yield* wait(0.6); b.exposed = false;
  }

  // For a hero who keeps away: he heaves, and spits a string of black globs that fall one after another in a line. Cut them out of the air.
  // Its tell: his head. Low, they fall near him first and walk outward; high, they fall far off first and walk in.
  function* atkRetch() {
    const b = B.body, T = K.T(), far = K.chance(0.5, 'far'), tele = 0.75 * T;
    facePlayer(); go('heave', 13, 0.8); sfx('Retch', 'Tell', { dur: tele }); AU.play('vGrowl', { dur: tele });
    yield* wait(tele * 0.45);
    go(Object.assign({}, POSE[far ? 'retchHigh' : 'retchLow'], { jw: 0.3 }), 16, 0.8); yield* wait(tele * 0.55 - 0.15); yield* still(0.15);
    const n = 9, f = b.face, d0 = 190, d1 = Math.min(820, (f > 0 ? WR - b.x : b.x - WL) - 20);
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1), d = L(far ? d1 : d0, far ? d0 : d1, q), [x, y] = at(m.K.ex + 22, m.K.ey + 8), t = 0.8 + d / 1500, g = 1000, tx = b.x + f * d;
      go(POSE[far ? 'retchHigh' : 'retchLow'], 24, 0.5); m.rig.kick('hd', -0.7); sfx('Retch', 'Tick'); m.spill = 0.6;
      const o = H.orb(x, y, (tx - x) / t, (FLOOR - 12 - y) / t - g * t / 2, { r: 13, grav: g, tint: INK });
      o.draw = drawTear;
      yield* wait(0.13);
    }
    m.spill = 0;
    b.exposed = true; yield* wait(0.8); b.exposed = false;
  }

  // He drops as if he is beaten, and lies still. Come close and he snaps at you; keep back and he springs.
  // Its tell: his eye. Truly down, the gold in his visor flickers back. When it stays dark, he is waiting.
  function* atkSlump() {
    const b = B.body, T = K.T();
    facePlayer(); go('sprawl', 20, 0.6); AU.play('boom'); sfx('Slump', 'Hit'); F.thud(b.x, FLOOR, 1, { col: N.UV }); clank(1.1);
    let e = 0; const lie = G.rrand(1.0, 1.5);
    while (e < lie) { const dt = yield; e += dt; if (e > 0.5 && Math.abs(P().x - b.x) < 210) break; }
    facePlayer();
    if (Math.abs(P().x - b.x) < 270) {
      // a shiver down the sword-leg, and the snap
      const tele = 0.5 * T;
      m.jit = 2.2; sfx('Slump', 'Tell', { dur: tele });
      swing({ a0: -2.0, a1: 0.36, tele, pose: 'flailSide', r: 222, cx: 36, cy: 78, z: 0.6 });
      yield* wait(tele * 0.3); go('flailHigh', 24, 0.7); m.jit = 0; yield* wait(tele * 0.7);
      yield* carry(90, 0.18); m.trailOn = 0; F.shake(5);
    } else {
      const tele = 0.56 * T;
      m.jit = 2.2; sfx('Slump', 'Tell', { dur: tele });
      yield* wait(tele * 0.3); go('coil', 22, 0.72); m.jit = 0; yield* wait(tele * 0.7);
      facePlayer();
      const f = b.face, x1 = keep(P().x - f * 165);
      warn(x1 - f * 10, x1 + f * 300, 0.56);
      go('air', 26, 0.6); sfx('Slump', 'Go');
      let cut = false;
      yield* leapTo(x1, 130, 0.56, (q) => { if (q > 0.75 && !cut) { cut = true; go('slam', 36, 0.58); m.trailOn = 1; bladeHurts(0.22); bodyHurts(true); } });
      bodyHurts(false); land(1.4, 46);
    }
    b.exposed = true; yield* wait(0.9); b.exposed = false;
  }

  B.ATTACKS = {
    cuts: atkCuts, vow: atkVow, spill: atkSpill, breath: atkBreath, waxfall: atkWaxfall, backlash: atkBacklash,
    flame: atkFlame, weeping: atkWeeping, upwell: atkUpwell, reach: atkReach, dark: atkDark, procession: atkProcession,
    rampage: atkRampage, thrash: atkThrash, headlong: atkHeadlong, howl: atkHowl, stilts: atkStilts, overhang: atkOverhang,
    plough: atkPlough, blackflames: atkBlackflames, pivot: atkPivot, crown: atkCrown, retch: atkRetch, slump: atkSlump,
  };
  // someone who stays at his back is answered without his turning round
  B.choose = function () {
    const b = B.body;
    if (B.phase === 1 && b.behindT > 0.9 && B.lastAtk !== 'backlash') { b.behindT = 0; return 'backlash'; }
    return '';
  };

  // ------------------------------------------------------------------ walking
  const footAt = (ph, duty, st, lift) => {
    ph = ((ph % 1) + 1) % 1;
    if (ph < duty) return [st / 2 - st * ph / duty, 0];
    const q = (ph - duty) / (1 - duty);
    return [-st / 2 + st * E.inOutQuad(q), -lift * Math.sin(Math.PI * q)];
  };
  // A lopsided bound: hind legs together, then the claw, then the sword stabbed down like a crutch.
  function gallopPose(ph) {
    const ST = 150, DU = 0.34;
    const h1 = footAt(ph, DU, ST, 15), h2 = footAt(ph + 0.1, DU, ST, 12), cl = footAt(ph + 0.5, DU, 128, 46), bd = footAt(ph + 0.62, 0.3, 120, 60);
    const fl = Math.sin(ph * TAU + 0.5), ay = -120 + bd[1] * 0.7;
    return beast({
      hx: -50 + 9 * fl, hy: -77 - 9 * Math.sin(ph * TAU + 1.9), sp: 1.44 + 0.22 * Math.sin(ph * TAU + 2.6), ar: 12 + 22 * fl, nk: 1.45 + 0.24 * Math.sin(ph * TAU - 0.6), hd: 0.05 + 0.2 * Math.sin(ph * TAU - 1.2), jw: 0.55 + 0.35 * Math.sin(ph * TAU),
      fx: -36 + h1[0] * 0.95, fy: h1[1], bx: -54 + h2[0] * 0.95, by: h2[1], ox: 62 + cl[0], oy: cl[1],
      ax: 64 + bd[0] * 0.5, ay, bl: bd[1] < -4 ? 0.75 - bd[0] * 0.004 : Math.asin(C(-ay / 154, -1, 1)) + (bd[0] < -10 ? 0.5 * (-10 - bd[0]) / 50 : 0),
    });
  }
  // One step of walking the way he faces, at up to v. As a man, he drops onto one leg and drags the other after
  // it. On all fours he stalks: opposite legs together, and the sword-leg set down like a stilt.
  function stride(dt, v) {
    const b = B.body, g = m.grow > 0.5;
    m.gv = G.damp(m.gv || 0, v * (g ? 1 : 1 + 0.28 * Math.sin((m.gph || 0) * TAU + 0.6)), 6, dt);
    const x0 = b.x;
    b.x = keep(b.x + b.face * m.gv * dt);
    const moved = Math.abs(b.x - x0), ST = g ? 96 : 62, DU = g ? 0.6 : 0.62, s = Math.min(1, m.gv / 60);
    m.gph = (m.gph || 0.1) + moved * DU / ST;
    const ph = m.gph, lurch = Math.sin(ph * TAU);
    if (!g) {
      const a = footAt(ph, DU, ST, 17), c = footAt(ph + 0.5, DU, ST, 5);
      go(man({ hx: 3 * lurch, hy: -87 + 3 * Math.cos(ph * 2 * TAU) * s + 2 * lurch, sp: 0.2 + 0.07 * lurch, ar: 6, nk: 0.5 + 0.1 * Math.sin(ph * TAU - 0.8), hd: 0.28, fx: L(17, a[0], s), fy: a[1] * s, bx: L(-17, c[0], s), by: c[1] * s, ax: 69 + 3 * Math.sin(ph * TAU + 2.6), ay: -132 + 3 * lurch, bl: -1.36 + 0.06 * lurch }), 12, 0.75);
    } else {
      const h1 = footAt(ph, DU, ST, 13), h2 = footAt(ph + 0.5, DU, ST, 13), cl = footAt(ph + 0.55, DU, ST, 24), bd = footAt(ph + 0.05, DU, ST * 0.8, 26), ay = -130 + bd[1];
      go(beast({ hx: -50 + 3 * lurch, hy: -68 + 3 * Math.cos(ph * 2 * TAU), sp: 1.42 + 0.05 * lurch, ar: 18 + 5 * lurch, nk: 1.8 + 0.08 * Math.sin(ph * TAU - 1), hd: 0.16 + 0.08 * Math.sin(ph * TAU - 1.6), jw: 0.4, fx: L(-22, -30 + h1[0], s), fy: h1[1] * s, bx: L(-74, -66 + h2[0], s), by: h2[1] * s, ox: 74 + cl[0] * s, oy: cl[1] * s, ax: 84 + bd[0] * 0.6 * s, ay, bl: Math.asin(C(-ay / 154, -1, 1)) }), 16, 0.75);
    }
    m.target.stiff = 46;
    const n = Math.floor(ph * 2);
    if (n !== m.stepN) {
      m.stepN = n;
      if (g) { F.dust(at(n % 2 ? 80 : -50, 0)[0], FLOOR, 2, { speed: [20, 90], size: [4, 8], a: 0.3 }); F.kick(0, 1); if (n % 2) AU.play('vScrape'); else AU.play('stomp'); } else { F.dust(b.x + b.face * 24, FLOOR, 3, { speed: [20, 90], size: [4, 8], a: 0.32 }); F.kick(0, n % 2 ? 0.7 : 1.4); clank(n % 2 ? 0.15 : 0.4); AU.play(n % 2 ? 'step' : 'stomp'); }
    }
  }
  B.idle = function (dt) {
    const b = B.body, d = Math.abs(P().x - b.x);
    if (b.y < FLOOR) b.y = Math.min(FLOOR, b.y + 1100 * dt);
    // as a man he is slow to turn to someone who has slipped behind him (that is what Backlash is for)
    const behind = (P().x - b.x) * b.face < -14;
    b.turnT = behind ? (b.turnT || 0) + dt : 0;
    if (!behind || m.grow > 0.5 || b.turnT > 1.1 || d > 260) facePlayer();
    if (d > (m.grow > 0.5 ? 270 : 210) && !((P().x - b.x) * b.face < 0)) { stride(dt, m.grow > 0.5 ? 210 : 112); return; }
    m.gv = 0;
    if (m.target !== POSE[restPose()]) go(restPose(), 10, 0.78);
  };
  const restPose = () => (m.grow > 0.5 ? 'prowl' : 'stand');

  // ------------------------------------------------------------------ what is true at any moment
  function snuff(i, hard) {
    const n = m.candles[i];
    if (!n || n.lit < 0.05 || n.going) return;
    const [x, y] = at(...N.wick(m.K, i));
    n.shake = 1; n.away = 0;
    if (hard) n.lit = 0; else n.going = true;
    AU.play('vSnuff');
    F.burst(x, y, { n: hard ? 16 : 10, color: N.GOLD, kind: 'spark', speed: [60, hard ? 380 : 240], life: [0.2, 0.55], size: [1.1, 2.1], grav: 500 });
    for (let j = 0; j < (hard ? 7 : 5); j++) F.spawn({ kind: 'smoke', color: '128,132,150', a: 0.5, x, y, vx: G.rand(-26, 26), vy: -G.rand(20, 80), life: G.rand(0.6, 1.2), size: G.rand(2, 4), grow: 10, drag: 1.4 });
    if (hard) { F.shake(6); F.kick(B.body.face * 3, -2); F.stop(0.06); F.ripple(x, y, 170, 0.32, 0.7); clank(0.9); }
  }
  B.setup = function () {
    const b = B.body;
    m = B.m = N.make();
    m.b = b; m.x = b.x; m.y = b.y; m.face = m.turn = b.face; m.corr = m.corrD = 0.25; m.stretch = 0; m.gv = 0; m.gph = 0.1;
    // (he is on his knees in the dark with his candles out until enter() lights them)
    m.eye = 0; for (const n of m.candles) n.lit = 0;
    N.setPose(m, POSE.sunk); m.target = POSE.sunk; N.solve(m);
    b.hurt = false; b.behindT = 0;
    B.w = 54; B.h = 170;
    B.pillars = [{ up: true, t: 9 }, { up: true, t: 9 }];
    B.arm = null; B.patch = null; B.held = 0; B.lastPivot = 1; B.inScene = true;
    spearCd = 0;
  };
  B.onRelease = function () {
    const b = B.body;
    b.hurt = false;
    Object.assign(m, { jit: 0, spill: 0, wide: 0, trailOn: 0, stretch: 0, hush: 0, gv: 0, down: false, sink: m.grow > 0.5 ? 12 : 4 });
    for (const n of m.candles) { n.dip = 0; n.away = 0; }
    B.held = 0; B.arm = null;
    go(restPose(), 10, 0.78);
  };
  B.onInterrupt = function () {
    m.lashes.length = 0; B.arm = null; B.patch = null; B.held = 0;
    if (G.player.grabbed && G.player.grabbed.src === 'vigil') { G.player.grabbed = null; G.player.vy = -160; }
  };
  B.recover = function* () { go(restPose(), m.grow > 0.5 ? 11 : 9, 0.74); m.trailOn = 0; yield* wait(0.3); };
  B.onBreak = function () { go(m.grow > 0.5 ? 'crushed' : 'wrench', 22, 0.6); };

  // Phase I: he goes to one knee over his sword and fights to close the wound. Phase II: he is thrown flat, and for
  // as long as he is down the gold comes back into his visor.
  Object.defineProperty(B, 'staggerWord', { get: () => (m && m.grow > 0.5 ? G.T('FELLED') : G.T('FALTERED')), configurable: true });
  B.onStagger = function () { m.trailOn = 0; };
  B.staggerIn = function* () {
    const b = B.body, two = m.grow > 0.5;
    go(two ? 'thrown' : 'wrench', 24, 0.6); spray(14, 420); AU.play('vSpill');
    if (b.y < FLOOR - 1) { const y0 = b.y; let e = 0; while (e < 0.26) { const dt = yield; e += dt; b.y = L(y0, FLOOR, E.inQuad(Math.min(1, e / 0.26))); } } else yield* wait(0.2);
    b.y = FLOOR;
    go(two ? 'sprawl' : 'kneel', 20, 0.62); m.spill = two ? 0.2 : 0.9;
    yield* wait(0.14);
    F.thud(b.x, FLOOR, two ? 1.5 : 1, { col: stone().boss }); F.shake(8); AU.play('boom'); clank(1.2);
  };
  B.staggerOut = function* () {
    if (m.grow > 0.5) { AU.play('vGrowl', { dur: 0.5 }); m.jit = 2; go('rearGather', 14, 0.62); yield* wait(0.35); m.jit = 0; } else { go('salute', 12, 0.7); AU.play('vFlame'); for (const n of m.candles) n.flare = 0.8; yield* wait(0.3); }
    go(restPose(), 12, 0.7);
  };
  B.dying0 = function () { m.trailOn = 0; B.arm = null; };

  // ------------------------------------------------------------------ hit areas, from his bones
  B.bodyBox = function () {
    const b = B.body, q = m && m.K;
    if (!q) return { cx: b.x, cy: b.y - 85, hw: 27, hh: 85 };
    // (as a man, only as far forward as the middle of his back: his chest is a target of its own, below, so that
    // when he leans into a blow there is no box of empty air under it)
    const g = m.grow, p = [[q.hx, q.hy], g < 0.5 ? q.T(0.45, 0) : [q.cx, q.cy], q.T(g < 0.5 ? 0.3 : 0.5, -8), q.T(g < 0.5 ? 0.3 : 0.5, 10)].map(([x, y]) => at(x, y));
    const xs = p.map((v) => v[0]), ys = p.map((v) => v[1]), px = L(14, 24, g);
    const l = Math.min(...xs) - px, r = Math.max(...xs) + px, t = Math.min(...ys) - 16, bt = Math.max(b.y - L(0, 10, g) - (b.y < FLOOR - 4 ? 34 : 0), Math.max(...ys) + 14);
    return { cx: (l + r) / 2, cy: (t + bt) / 2, hw: (r - l) / 2, hh: (bt - t) / 2 };
  };
  B.extraTargets = function (out) {
    const b = B.body, q = m && m.K;
    if (b.hidden || !q) return;
    const [x, y] = at(q.ex, q.ey), s = L(17, 27, m.grow);
    out.push({ id: 'body', kind: 'body', ref: b, cx: x, cy: y, hw: s, hh: s });
    if (m.grow < 0.5) { const [tx, ty] = at(...q.T(0.75, 0)); out.push({ id: 'body', kind: 'body', ref: b, cx: tx, cy: ty, hw: 21, hh: 24 }); }
  };
  // What hurts when he throws himself: discs along his spine and his head, where they are drawn.
  B.contactHits = function (box) {
    const q = m.K, r = L(17, 25, m.grow);
    for (let i = 0; i <= 5; i++) { const [x, y] = at(...q.T(i / 5, L(0, 5, m.grow))); if (G.circleRect(x, y, r, box)) return true; }
    const [hx, hy] = at(q.ex, q.ey);
    return G.circleRect(hx, hy, L(14, 22, m.grow), box);
  };
  // pressed against the wall he has come to a stop by, he is not kept away from
  B.kiting = (Pl, b) => Math.abs(Pl.x - b.x) > (m.grow > 0.5 ? 480 : 400) || (!Pl.onGround && Pl.y < FLOOR - 120 && Math.abs(Pl.x - b.x) > 200);

  B.tick = function (dt) {
    const b = B.body, Pl = P();
    if (!m) return;
    B.answer = B.phase === 1 ? 'weeping' : 'retch'; B.antiAir = B.phase === 1 ? 'upwell' : 'crown';
    B.w = L(54, 150, m.grow); B.h = L(170, 116, m.grow);
    spearCd -= dt;
    m.hush = Math.max(0, (m.hush || 0) - dt);
    const behind = B.active && Math.abs(Pl.x - b.x) < 260 && (Pl.x - b.x) * b.face < -14 && Pl.y > FLOOR - 170;
    b.behindT = C((b.behindT || 0) + (behind ? dt : -dt * 1.5), 0, 4);
    // every tenth of his bar puts a candle out. The fifth is the change of phase's own.
    if (B.phase === 1 && B.active && !B.inScene) {
      const out = C(Math.floor((1 - B.hp / B.maxHp) * 10 + 1e-6), 0, 4);
      for (let i = 0; i < out; i++) if (m.candles[i].lit > 0.5 && !m.candles[i].going) snuff(i);
      m.corr = 0.25 + 0.13 * out;
    }
    for (const n of m.candles) {
      if (n.going) { n.lit = G.damp(n.lit, 0, 4, dt); if (n.lit < 0.02) { n.lit = 0; n.going = false; } }
      n.flare = G.damp(n.flare || 0, 0, 3, dt);
    }
    // down for good or staggered on all fours, the man shows; pretending to be (Slump), he does not
    if (m.grow > 0.5 && !B.inScene) { const want = B.staggered || B.toppled || m.down ? 0.72 + 0.28 * Math.sin(G.t * 7) * Math.sin(G.t * 2.3) : 0; m.eye = G.damp(m.eye, Math.max(0, want), 8, dt); }
    m.x = b.x + b.kx; m.y = b.y; m.face = b.face;
    N.step(m, dt);
    if (B.staggered && !m.grow && Math.random() < dt * 8) spray(1, 160);
    for (const q of B.pillars) q.t += dt;
    if (b.hurt && !b.hidden && G.canHurt() && B.contactHits(Pl.box())) Pl.tryHit(b.hurtBy || 1, b.x, b);
  };

  // ------------------------------------------------------------------ scenes
  // He is kneeling in the dark with his candles out. They light one after another, and he gets up.
  B.enter = function* () {
    const b = B.body;
    b.x = 900; b.y = FLOOR; b.face = -1; m.face = m.turn = -1; m.eye = 0;
    for (const n of m.candles) n.lit = 0;
    B.inScene = true;
    N.setPose(m, POSE.sunk); m.x = b.x; N.solve(m);
    yield* wait(0.35);
    for (let i = 0; i < 5; i++) { m.candles[i].lit = 1; m.candles[i].flare = 1; AU.play('vFlame'); yield* wait(0.2); }
    yield* wait(0.15);
    let e = 0;
    AU.play('vFlame', { vol: 1.4 });
    while (e < 0.3) { const dt = yield; e += dt; m.eye = e / 0.3; }
    m.eye = 1;
    go('salute', 8, 0.9); yield* wait(0.75);
    go('stand', 9); yield* wait(0.4);
    B.inScene = false;
  };

  // The whole of a scene, or (once it has been seen through) as much of it as you let play: hold Jump to skip it.
  // A practice fight that starts in his second phase does not play it at all.
  const seen = () => !!(G.store.load('vigil', {}) || {}).seen;
  const brief = () => (G.practice && G.practice.phase >= 2 && B.t < 12);
  let held = 0;
  function* skippable(scene) {
    if (brief()) return true;
    const can = seen(), g = scene();
    held = 0;
    let r = g.next(0);
    while (!r.done) {
      const dt = yield;
      held = G.input.down.jump ? held + dt : 0;
      if (can && held > 0.7) { g.return(); return true; }
      r = g.next(dt);
    }
    return false;
  }
  const look = (on) => { F.cine.to = on ? 1 : 0; F.cine.z = 0.35; };
  B.phaseIn = function* () {
    const b = B.body;
    b.y = FLOOR; B.inScene = true; m.trailOn = 0;
    AU.setIntensity(0);
    B.skipped = yield* skippable(function* () {
      look(true);
      go('buckleDeep', 11); m.spill = 0.7; m.jit = 1.6; yield* wait(0.75);
      m.jit = 0; m.spill = 0.2;
      go('salute', 7, 0.95); yield* wait(1.15); // he stands straight, for the last time
      m.jit = 1.2; for (const n of m.candles) n.shake = 1.4; yield* wait(0.35);
      const hits = [
        man({ hx: -6, sp: 0.5, ar: 14, nk: 1.1, hd: 0.8, ax: 40, ay: -100, bl: -0.9 }),
        man({ hx: 4, sp: -0.34, ar: -8, nk: -0.6, hd: -0.5, ax: 4, ay: -96, bl: -2.3, ox: -40, oy: -130, oc: 0 }),
        man({ hx: -8, hy: -72, sp: 0.66, ar: 18, nk: 1.3, hd: 1.0, ax: 46, ay: -84, bl: -0.2 }),
        man({ hx: 2, sp: -0.4, ar: -11, nk: -0.8, hd: -0.7, ax: -10, ay: -90, bl: 2.6 - TAU, ox: -46, oy: -150, oc: 0 }),
      ];
      // (however many are left besides the last, they go here, quicker and quicker)
      const left = [0, 1, 2, 3].filter((i) => m.candles[i].lit > 0.05), gaps = [0.5, 0.34, 0.24, 0.4];
      for (let i = 0; i < 4; i++) { if (left[i] != null) snuff(left[i], true); else { AU.play('vSpill', { vol: 0.8 }); F.shake(5); } go(hits[i], 34, 0.5); spray(8 + i * 3, 360 + i * 60); m.spill = 0.5 + i * 0.3; m.corr = 0.7 + i * 0.06; yield* wait(gaps[i]); }
      // one left: he puts his hand round the flame
      go('reach', 8, 0.95); m.spill = 0.4; yield* wait(0.8); m.candles[4].shake = 1.2; yield* wait(0.4);
      snuff(4, true); { const [x, y] = at(m.K.cx, m.K.cy); F.impact(x, y, 0.08); } F.stop(0.12);
      go('limp', 8, 0.9); m.spill = 0;
      let e = 0;
      while (e < 0.6) { const dt = yield; e += dt; m.eye = Math.max(0, 1 - e / 0.5); }
      yield* wait(0.5); // and nothing moves
    });
    Object.assign(m, { jit: 0, eye: 0, spill: 0 });
    for (const n of m.candles) Object.assign(n, { lit: 0, going: false, away: 0, dip: 0 });
  };
  B.phaseOut = function* () {
    const b = B.body;
    b.x = C(b.x, WL + 190, WR - 190);
    const cut = B.skipped || (yield* skippable(function* () {
      look(true);
      go('knees', 16, 0.62); yield* wait(0.2); F.thud(b.x, FLOOR, 1, { col: N.UV }); F.shake(6); clank(1); m.corr = 1; m.spill = 1.2; spray(22, 420); AU.play('vSpill', { vol: 1.2 }); AU.play('boom');
      yield* wait(0.35);
      // it grows through him in heaves, not all at once
      const heave = function* (to, pose, dur) {
        const g0 = m.grow; go(pose, 22, 0.55); m.jit = 2.4; spray(12, 520); F.shake(5); F.kick(0, 3); AU.play('vSpill'); let t = 0;
        while (t < dur) { const dt = yield; t += dt; m.grow = L(g0, to, E.outCubic(Math.min(1, t / dur))); if (t > dur * 0.7) m.jit = 0; }
      };
      yield* heave(0.3, Object.assign({}, POSE.knees, { sp: 0.15, nk: -0.4, hd: -0.5, ar: -8, hy: -48 }), 0.45);
      yield* heave(0.58, POSE.handsDown, 0.42); F.thud(b.x + b.face * 60, FLOOR, 1.1, { col: N.UV }); m.sink = 12; AU.play('slam');
      yield* wait(0.12);
      yield* heave(0.82, Object.assign({}, POSE.rearGather, { ar: 40 }), 0.45);
      yield* heave(1, POSE.prowl, 0.4); land(1.2);
      m.spill = 0.3; yield* wait(0.3);
      go('rearGather', 14, 0.8); m.jit = 1.5; yield* wait(0.35); m.jit = 0; yield* wait(0.12);
      go('rear', 24, 0.55); m.wide = 1; m.spill = 1.6; spray(26, 720); AU.play('vHowl'); F.kick(0, -5); clank(1);
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) spear(b.x + s * (130 + i * 70), { tele: 0.14 + i * 0.07, h: 130 + (i % 2) * 60, w: 34, lean: s * 0.16, harmless: true });
      let e = 0, d = 0.3;
      while (e < 1) { const dt = yield; e += dt; d += dt; if (d > 0.34) { d = 0; const [x, y] = at(m.K.ex, m.K.ey); F.ripple(x, y, 380, 0.5, 1.2); F.shake(6); m.rig.kick('hd', -1.2); } m.jit = 1.2; }
    }));
    look(false);
    if (cut) { m.grow = 1; m.corr = m.corrD = 1; m.elbow = null; N.setPose(m, POSE.prowl); m.rig.reset(); N.solve(m); H.clear(true); F.flash(N.UHOT, 0.3, 0.4); AU.play('vHowl'); F.shake(10); }
    Object.assign(m, { grow: 1, corr: 1, jit: 0, wide: 0, spill: 0, sink: 12, eye: 0 });
    if (!cut && !G.debug.freeze) G.store.save('vigil', Object.assign({}, G.store.load('vigil', {}), { seen: true }));
    go('prowl', 12, 0.7);
    facePlayer();
    yield* wait(0.35);
    B.inScene = false;
  };

  // ------------------------------------------------------------------ drawing
  // The two pillars at the ends of the nave, until he brings them down.
  function pillar(ctx, side, q) {
    const pal = G.pal(), x = side ? WR - 22 : WL + 22, d = side ? -1 : 1;
    if (q.up) {
      const g = ctx.createLinearGradient(x - 22, 0, x + 22, 0);
      g.addColorStop(0, pal.pillar); g.addColorStop(0.5, pal.near); g.addColorStop(1, pal.pillar);
      ctx.fillStyle = g; ctx.fillRect(x - 22, -90, 44, FLOOR + 90);
      ctx.fillStyle = pal.near; ctx.fillRect(x - 30, FLOOR - 26, 60, 26); ctx.fillRect(x - 27, FLOOR - 36, 54, 10);
      ctx.strokeStyle = G.rgba(pal.rim, 0.28); ctx.lineWidth = 1.2; D.line(ctx, x + d * 22, -90, x + d * 22, FLOOR - 36);
      ctx.strokeStyle = G.rgba(pal.rim, 0.1); for (const o of [-9, 0, 9]) D.line(ctx, x + o, -90, x + o, FLOOR - 36);
      return;
    }
    // a broken stump, its top sheared away, and the part above hanging from the dark
    const k = E.inQuad(C(q.t / 0.5, 0, 1));
    ctx.fillStyle = pal.near;
    D.poly(ctx, [x - 30, FLOOR, x - 28, FLOOR - 60, x - 12, FLOOR - 96, x + 2, FLOOR - 74, x + 16, FLOOR - 112, x + 28, FLOOR - 52, x + 30, FLOOR]); ctx.fill();
    ctx.strokeStyle = G.rgba(pal.rim, 0.3); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = pal.pillar; D.poly(ctx, [x - 22, -90, x + 22, -90, x + 22, 40, x + 8, 92, x - 4, 58, x - 22, 110]); ctx.fill();
    if (k < 1) { ctx.save(); ctx.translate(x, 110 + k * (FLOOR - 160)); ctx.rotate(d * k * 1.1); ctx.globalAlpha = 1 - k * k; ctx.fillStyle = pal.near; D.poly(ctx, [-22, -90, 18, -70, 22, 110, -6, 140, -20, 96]); ctx.fill(); ctx.restore(); }
  }
  B.drawGround = function (ctx) {
    if (!m || !m.K) return;
    B.pillars.forEach((q, i) => pillar(ctx, i, q));
    if ((B.dead && !B.stays) || B.body.hidden) { for (const s of m.splats) { ctx.fillStyle = 'rgba(3,2,8,' + 0.9 * (1 - s.t / 2.2) + ')'; ctx.beginPath(); ctx.ellipse(s.x, FLOOR + 2, s.w, 1.8, 0, 0, TAU); ctx.fill(); } return; }
    N.ground(ctx, m);
  };
  B.draw = function (ctx) {
    if (!m || !m.K || (B.dead && !B.stays) || B.body.hidden) return; // (B.stays: his armour is left standing, vigil-end.js)
    N.draw(ctx, m);
    // the arm the wound throws out (Reach)
    if (B.arm) {
      const a = B.arm, [wx, wy] = at(m.K.wx, m.K.wy), pts = [], len = 430 * a.k;
      for (let i = 0; i <= 14; i++) { const d = len * i / 14; pts.push({ x: wx + a.f * d, y: L(wy, a.y, smoothK(d / 150)) + Math.sin(i * 0.9 + G.t * 22) * 3 * (1 - i / 14) }); }
      N.tentacle(ctx, pts, 26, 0.3); ctx.fillStyle = N.VOID; ctx.fill(); ctx.strokeStyle = G.rgba(N.UV, 0.95); ctx.lineWidth = 1.6; ctx.stroke();
      const e = pts[14];
      ctx.save(); ctx.translate(e.x, e.y); ctx.scale(a.f, 1); ctx.fillStyle = N.VOID;
      for (const s of [-1, -0.35, 0.35, 1]) { D.poly(ctx, [-12, s * 5 - 3, 6, s * (11 - 5 * a.grip), 22 - 6 * a.grip, s * (8 - 7 * a.grip), 4, s * 4, -12, s * 5 + 3]); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }
    // the flames he has taken in his hand (Borrowed Flame)
    if (B.held > 0) {
      const [x, y] = at(m.K.armF.ex, m.K.armF.ey);
      D.glow(ctx, N.GOLD, x, y - 8, 22 + 12 * B.held, 0.6);
      for (let i = 0; i < B.held; i++) {
        const ox = (i - (B.held - 1) / 2) * 9, h = 15 + 2 * Math.sin(G.t * 12 + i);
        ctx.fillStyle = G.rgba(N.GOLD, 0.95); ctx.beginPath(); ctx.moveTo(x + ox, y - 3); ctx.quadraticCurveTo(x + ox - 6, y - 8, x + ox, y - 3 - h); ctx.quadraticCurveTo(x + ox + 6, y - 8, x + ox, y - 3); ctx.fill();
        ctx.fillStyle = G.rgba(N.GHOT, 0.95); ctx.beginPath(); ctx.ellipse(x + ox, y - 7, 1.8, 4, 0, 0, TAU); ctx.fill();
      }
    }
  };

  // ------------------------------------------------------------------ music
  // One lament, twice: slow on an organ over a tolling bell while he keeps his vigil; then driven, low and
  // bent out of tune, when he no longer does.
  const BAR = [
    { root: 33, pad: [45, 52, 57, 60] }, // Am
    { root: 29, pad: [41, 48, 57, 60] }, // F
    { root: 38, pad: [50, 53, 57, 62] }, // Dm
    { root: 28, pad: [40, 47, 56, 59] }, // E
  ];
  const LAMENT = [
    [76, -1, -1, -1, 72, -1, -1, -1, 71, -1, 69, -1, -1, -1, -1, -1],
    [69, -1, -1, -1, 72, -1, 71, -1, 69, -1, -1, -1, 65, -1, -1, -1],
    [74, -1, -1, -1, 69, -1, -1, -1, 72, -1, 71, -1, 69, -1, -1, -1],
    [71, -1, -1, -1, 68, -1, -1, -1, 64, -1, -1, -1, 68, -1, 71, -1],
  ];
  B.music = function (step, t, sd, I, M) {
    const n = (step >> 4) & 3, bar = BAR[n], s = step & 15, dest = M.dest, note = LAMENT[n][s];
    if (I <= 1) {
      if (s === 0) { for (const p of bar.pad) M.tone({ at: t, type: 'triangle', f0: M.mtof(p), dur: sd * 16.4, vol: 0.026, attack: sd * 2, dest }); M.tone({ at: t, type: 'sine', f0: M.mtof(bar.root), dur: sd * 15, vol: 0.12, attack: sd, dest }); }
      if (step === 0) for (const k of [1, 2.4, 4.1]) M.tone({ at: t, type: 'sine', f0: 110 * k, dur: 2.8 / k, vol: 0.09 / k, dest }); // the bell
      if (s === 0 || s === 10) M.tone({ at: t, type: 'sine', f0: 86, f1: 40, dur: 0.3, vol: 0.34, dest });
      if (s === 8) M.noise({ at: t, dur: 0.1, vol: 0.05, type: 'bandpass', f0: 1400, q: 1, dest });
      if (s % 4 === 2) M.hat(t, 0.018);
      if (note > 0) { M.tone({ at: t, type: 'triangle', f0: M.mtof(note), dur: sd * 4.4, vol: 0.06, attack: 0.04, dest }); M.tone({ at: t, type: 'sine', f0: M.mtof(note + 12), dur: sd * 3.4, vol: 0.02, attack: 0.05, dest }); }
      return;
    }
    if (s === 0) M.pad({ root: bar.root, pad: bar.pad.slice(0, 3) }, t, sd * 16, 3);
    if (s % 4 === 0 || s === 7 || s === 14) M.kick(t);
    if (s === 4 || s === 12) M.snare(t, 1);
    if (s === 15 && n === 3) M.snare(t, 0.6);
    M.hat(t, s % 4 === 2 ? 0.07 : 0.03);
    if (s % 2 === 0 || s === 7) M.bass(bar.root + (s === 14 ? 13 : s === 6 ? 12 : 0), t, sd * 1.1); // (the last one a semitone sour)
    if (note > 0) {
      const f = M.mtof(note - 12);
      M.tone({ at: t, type: 'sawtooth', f0: f * 1.03, f1: f, dur: sd * 3, vol: 0.034, attack: 0.02, dest });
      M.tone({ at: t, type: 'sawtooth', f0: f * 0.985, f1: f * 0.992, dur: sd * 3, vol: 0.03, attack: 0.02, dest });
    }
    if (s === 0 && n % 2 === 0) M.noise({ at: t, dur: sd * 8, vol: 0.05, type: 'bandpass', f0: 300, f1: 1300, q: 1.5, attack: sd * 4, dest });
  };

  B.tools = { POSE, go, at, spear, spray, clank }; // (for vigil-end.js)
  G.makeBoss(B);
  // (not in G.BOSS_IDS: he is never drawn as a trial. Until the last fight is drawn by chance, he is met in practice.)
  G.PRACTICE_IDS.push('vigil');
})();
