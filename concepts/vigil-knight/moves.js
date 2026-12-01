// Solfall concept - the Last Vigil. How he moves. Each move is a generator fed the frame's dt, like the
// game's own boss attacks: a gather that is held, a strike that snaps, a follow-through, and a way back.
'use strict';
(function () {
  const N = G.vigil, L = G.lerp, C = G.clamp, E = G.ease, F = G.fx, FLOOR = G.FLOOR, TAU = G.TAU;
  const { GOLD, GHOT, UV, UHOT } = N; // (a blade angle less TAU goes up and over his back, never down through the floor)
  const WL = 190, WR = 1090; // where his body stops: his head reaches the pillars at each end

  // ------------------------------------------------------------------ poses: the knight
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
  const b = (o) => Object.assign({}, B0, o);
  Object.assign(POSE, {
    prowl: B0, // the greatsword is his fourth leg, its elbow high over his back
    coil: b({ hx: -66, hy: -50, sp: 1.6, ar: 26, nk: 1.5, hd: -0.08, jw: 0.1, ax: -2, ay: -104, bl: -2.7, ox: 62, fx: -32, bx: -84 }),
    air: b({ hx: -38, hy: -74, sp: 1.02, ar: -14, nk: 0.9, hd: 0.1, jw: 1, ax: 4, ay: -206, bl: -2.4, ox: 112, oy: -138, fx: -84, fy: -24, bx: -116, by: -42 }),
    slam: b({ hx: -40, hy: -62, sp: 1.84, ar: 24, nk: 1.9, hd: 0.5, jw: 0.8, ax: 104, ay: -60, bl: 0.42, ox: 66, fx: -10, bx: -66 }),
    skid: b({ hx: -48, hy: -50, sp: 1.5, ar: 12, nk: 1.3, hd: -0.2, jw: 0.5, ax: 90, ay: -66, bl: 0.42, ox: 88, fx: 2, bx: -62 }),
    flailHigh: b({ hx: -44, hy: -80, sp: 0.95, ar: -2, nk: 0.9, hd: -0.1, jw: 0.9, ax: -8, ay: -196, bl: -2.8, ox: 78, oy: -44, fx: -16, bx: -72 }),
    flailDown: b({ hx: -34, hy: -56, sp: 1.72, ar: 27, nk: 2.1, hd: 0.75, jw: 0.5, ax: 108, ay: -52, bl: 0.36, ox: 44, fx: -6, bx: -78 }),
    flailBack: b({ hx: -40, hy: -76, sp: 0.78, ar: -12, nk: 0.3, hd: -0.65, jw: 1, ax: 40, ay: -210, bl: -2.0, ox: -20, oy: -136, fx: -8, bx: -74 }),
    flailSide: b({ hx: -28, hy: -60, sp: 1.3, ar: 8, nk: 1.6, hd: 0.3, jw: 1, ax: 136, ay: -76, bl: 0.1, ox: 36, oy: -14, fx: 4, bx: -76 }),
    sprawl: b({ hx: -52, hy: -25, sp: 1.52, ar: 7, nk: 1.95, hd: 0.5, jw: 0.35, ax: 98, ay: -20, bl: 0.06, ox: 92, oy: 0, fx: 6, bx: -118 }),
    brace: b({ hx: -62, hy: -56, sp: 1.62, ar: 24, nk: 1.95, hd: 0.5, jw: 0.15, ax: 72, ay: -120, bl: 1.2, ox: 70, fx: -28, bx: -92 }),
    crushed: b({ hx: -30, hy: -74, sp: 1.2, ar: 34, nk: 1.1, hd: 0.9, jw: 0.2, ax: 30, ay: -140, bl: -1.3, ox: 46, oy: -70, fx: 22, fy: -3, bx: -86, by: -2 }),
    thrown: b({ hx: -44, hy: -62, sp: 0.5, ar: -16, nk: -0.4, hd: -0.9, jw: 1, ax: 40, ay: -176, bl: -0.7, ox: 50, oy: -166, fx: 26, fy: -8, bx: -80, by: -14 }),
    rear: b({ hx: -36, hy: -86, sp: 0.16, ar: -15, nk: -0.5, hd: -0.85, jw: 1, ax: 62, ay: -226, bl: -0.95, ox: -104, oy: -212, fx: -8, bx: -62 }),
    rearGather: b({ hx: -56, hy: -48, sp: 1.5, ar: 34, nk: 2.2, hd: 1.2, jw: 0, ax: 40, ay: -112, bl: 1.2, ox: 52, fx: -26, bx: -82 }),
  });

  // ------------------------------------------------------------------ the things a move does
  let m = null;
  const spines = [];
  const go = (pose, w, z) => { m.target = typeof pose === 'string' ? POSE[pose] : pose; m.w = Math.min(w || 13, 36); m.z = z == null ? 0.82 : z; };
  function* wait(t) { let e = 0; while (e < t) e += yield; }
  // Carry him dx along his facing (walls stop him), while the pose does what it does.
  function* carry(dx, dur, ease, each) {
    const x0 = m.x, f = m.face; let e = 0;
    while (e < dur) { const dt = yield; e += dt; m.x = C(x0 + f * dx * (ease || E.outCubic)(Math.min(1, e / dur)), WL, WR); if (each) each(dt); }
  }
  // Thrown through the air: an honest parabola.
  function* leap(dx, h, dur, each) {
    const x0 = m.x, f = m.face; let e = 0;
    while (e < dur) { const dt = yield; e += dt; const q = Math.min(1, e / dur); m.x = C(x0 + f * dx * q, WL, WR); m.y = FLOOR - 4 * h * q * (1 - q); if (each) each(q, dt); }
    m.y = FLOOR;
  }
  const at = (lx, ly) => m.K.W(lx, ly);
  const tip = () => at(m.K.bx, m.K.by);
  const clank = (s) => { m.rig.kick('pdN', 46 * s); m.rig.kick('hdy', 50 * s); m.rig.kick('hd', 0.9 * s); for (let i = 0; i < 5; i++) m.rig.kick('candle' + i, (i % 2 ? -1 : 1) * 2.6 * s); };
  function strike(p, o) { // the blade meets the floor
    const [x] = tip();
    m.trailOn = 0;
    F.thud(x, FLOOR, p, { col: (o && o.col) || (m.grow > 0.5 ? UV : GOLD) });
    F.shake(3 + 5 * p); F.kick(m.face * 2 * p, 4 * p); F.stop(0.03 + 0.03 * p); clank(0.5 * p);
    if (p > 1.3) { F.ripple(x, FLOOR - 20, 320, 0.4, 1.1); F.punch(0.02 * p); }
  }
  const glint = () => { const [x, y] = at(L(m.K.armN.ex, m.K.bx, 0.75), L(m.K.armN.ey, m.K.by, 0.75)); F.glint(x, y, 26, m.grow > 0.5 ? UHOT : GHOT); };
  function spray(n, power, lx, ly) { // ichor flung out of the wound
    const [x, y] = at(lx == null ? m.K.wx : lx, ly == null ? m.K.wy : ly);
    for (let i = 0; i < n; i++) m.drops.push({ x, y, vx: m.face * G.rand(-0.35, 1) * power, vy: -G.rand(0.15, 1.1) * power, r: G.rand(2, 5) });
  }
  function spear(x, h, delay, w, lean) { spines.push({ x: C(x, 30, 1250), h, t: -delay, w: w || 26, lean: lean || 0, seed: Math.random() * 9, up: false }); }
  // A candle goes out: pinched out by what is in him, or (hard) blown out all at once.
  function snuff(i, hard) {
    const n = m.candles[i]; if (!n || n.lit < 0.05) return;
    const [x, y] = at(...N.wick(m.K, i));
    n.shake = 1;
    if (hard) n.lit = 0; else (m.fading = m.fading || []).push(i);
    F.burst(x, y, { n: hard ? 16 : 8, color: GOLD, kind: 'spark', speed: [60, hard ? 380 : 220], life: [0.2, 0.55], size: [1.1, 2.1], grav: 500 });
    for (let j = 0; j < (hard ? 7 : 4); j++) F.spawn({ kind: 'smoke', color: '128,132,150', a: 0.5, x, y, vx: G.rand(-26, 26), vy: -G.rand(20, 80), life: G.rand(0.6, 1.2), size: G.rand(2, 4), grow: 10, drag: 1.4 });
    if (hard) { F.shake(6); F.kick(m.face * 3, -2); F.stop(0.06); F.ripple(x, y, 170, 0.32, 0.7); clank(0.9); }
  }
  function toWall() { if ((m.face > 0 && m.x > 800) || (m.face < 0 && m.x < 480)) m.face = -m.face; }

  // ------------------------------------------------------------------ walking and running
  const foot = (ph, duty, stride, lift) => {
    ph = ((ph % 1) + 1) % 1;
    if (ph < duty) return [stride / 2 - stride * ph / duty, 0];
    const q = (ph - duty) / (1 - duty);
    return [-stride / 2 + stride * E.inOutQuad(q), -lift * Math.sin(Math.PI * q)];
  };
  // He falls onto one leg and drags the other after it.
  function* walk(dur) {
    let e = 0, ph = 0.1, v = 0; const S = 62, DU = 0.62;
    let last = 0;
    while (e < dur) {
      const dt = yield; e += dt;
      const surge = 1 + 0.28 * Math.sin(ph * TAU + 0.6);
      v = G.damp(v, e > dur - 0.45 ? 0 : 92 * surge, 5, dt);
      m.x = C(m.x + m.face * v * dt, WL, WR); ph += v * dt * DU / S;
      const a = foot(ph, DU, S, 17), c = foot(ph + 0.5, DU, S, 5), lurch = Math.sin(ph * TAU);
      const s = Math.min(1, v / 60);
      go(k({ hx: 3 * lurch, hy: -87 + 3 * Math.cos(ph * 2 * TAU) * s + 2 * lurch, sp: 0.2 + 0.07 * lurch, ar: 6, nk: 0.5 + 0.1 * Math.sin(ph * TAU - 0.8), hd: 0.28, fx: L(19, a[0], s), fy: a[1] * s, bx: L(-18, c[0], s), by: c[1] * s, ax: 69 + 3 * Math.sin(ph * TAU + 2.6), ay: -132 + 3 * lurch, bl: -1.36 + 0.06 * lurch }), 12, 0.75);
      m.target.stiff = 46;
      const n = Math.floor(ph * 2);
      if (n !== last) { last = n; F.dust(m.x + m.face * 24, FLOOR, 3, { speed: [20, 90], size: [4, 8], a: 0.32 }); F.kick(0, n % 2 ? 0.7 : 1.5); clank(n % 2 ? 0.15 : 0.4); }
      if ((m.face > 0 && m.x > WR - 90) || (m.face < 0 && m.x < WL + 90)) break;
    }
    go('stand', 10); yield* wait(0.5);
  }
  // A lopsided bound: hind legs together, then the claw, then the sword stabbed down like a crutch.
  let gph = 0;
  function gallopPose(ph) {
    const S = 150, DU = 0.34;
    const h1 = foot(ph, DU, S, 15), h2 = foot(ph + 0.1, DU, S, 12), cl = foot(ph + 0.5, DU, 128, 46), bd = foot(ph + 0.62, 0.3, 120, 60);
    const fl = Math.sin(ph * TAU + 0.5); // gathered (+) and stretched (-)
    const hy = -77 - 9 * Math.sin(ph * TAU + 1.9), ax = 64 + bd[0] * 0.5, ay = -120 + bd[1] * 0.7;
    return b({
      hx: -50 + 9 * fl, hy, sp: 1.44 + 0.22 * Math.sin(ph * TAU + 2.6), ar: 12 + 22 * fl, nk: 1.45 + 0.24 * Math.sin(ph * TAU - 0.6), hd: 0.05 + 0.2 * Math.sin(ph * TAU - 1.2), jw: 0.55 + 0.35 * Math.sin(ph * TAU),
      fx: -36 + h1[0] * 0.95, fy: h1[1], bx: -54 + h2[0] * 0.95, by: h2[1], ox: 62 + cl[0], oy: cl[1],
      ax, ay, bl: bd[1] < -4 ? 0.75 - bd[0] * 0.004 : Math.asin(C(-ay / 154, -1, 1)) + (bd[0] < -10 ? 0.5 * (-10 - bd[0]) / 50 : 0),
    });
  }
  function* gallop(until, vmax) {
    let v = 60, last = 0; gph = 0.05;
    for (;;) {
      const dt = yield;
      v = G.damp(v, vmax, 4, dt); m.x += m.face * v * dt; gph += v * dt * 0.34 / 150;
      m.target = gallopPose(gph); m.target.stiff = 60; m.w = 26; m.z = 0.7;
      const n = Math.floor(gph * 2 + 0.2);
      if (n !== last) {
        last = n; const fore = n % 2, x = m.x + m.face * (fore ? 110 : -50);
        F.dust(x, FLOOR, 5, { dir: -m.face, speed: [60, 240], size: [6, 13], up: 60, a: 0.42 }); F.kick(0, 3.4); F.shake(2.4);
        F.burst(x, FLOOR - 3, { n: 4, color: '30,26,40', kind: 'chunk', speed: [140, 380], angle: -Math.PI / 2 - m.face * 0.6, spread: 1.2, life: [0.4, 0.8], size: [2, 4], grav: 1500 });
        if (fore) F.burst(x, FLOOR - 4, { n: 8, color: UHOT, kind: 'spark', speed: [160, 520], angle: -Math.PI / 2 - m.face * 0.9, spread: 0.9, life: [0.15, 0.35], size: [1.2, 2.2], grav: 700 });
        spray(2, 180);
      }
      if (until()) return v;
    }
  }

  // ------------------------------------------------------------------ the moves
  const MOVES = {
    idle1: { phase: 1, name: 'Stand', note: 'One hand for the sword, one to hold himself shut', *run() { go('stand', 9); yield* wait(5.2); } },
    walk: { phase: 1, name: 'Walk', note: 'Drops onto one leg and drags the other', *run() { toWall(); yield* walk(3.6); } },
    cuts: {
      phase: 1, name: 'Vigil cuts', note: 'Two clean cuts and a thrust. Then the wound strikes on its own',
      *run() {
        toWall();
        go('cutUp', 15, 0.74); yield* wait(0.46); glint(); yield* wait(0.14);
        go('cutDown', 42, 0.62); m.trailOn = 1; yield* carry(64, 0.11); strike(0.8); yield* wait(0.12); m.trailOn = 0;
        yield* wait(0.12);
        go('riseGather', 18, 0.8); yield* wait(0.24);
        go('riseUp', 36, 0.6); m.trailOn = 1; yield* carry(36, 0.2); m.trailOn = 0; yield* wait(0.18);
        go('thrustGather', 17, 0.78); yield* wait(0.4); glint(); yield* wait(0.14);
        go('thrustOut', 46, 0.66); m.trailOn = 1; F.dust(m.x, FLOOR, 8, { dir: -m.face, speed: [80, 260], size: [6, 12] });
        yield* carry(170, 0.17); m.trailOn = 0; F.kick(m.face * 5, 0); clank(0.6);
        yield* wait(0.3);
        // he goes to bring the sword back, and it does not let him
        go('stand', 9); m.jit = 1.6; m.spill = 0.5; yield* wait(0.34); m.jit = 0; yield* wait(0.16);
        go('wrench', 34, 0.5); F.shake(6); clank(1); spray(16, 520);
        [-0.5, -0.12, 0.3].forEach((a, i) => m.lashes.push({ t: -i * 0.03, life: 0.62, ang: a, len: 250 - i * 26, w: 19 - i * 2, bow: (i - 1) * 26, seed: i * 2 }));
        m.spill = 1.3; yield* wait(0.5); m.spill = 0.3;
        go('buckle', 15, 0.7); yield* wait(0.75);
        m.spill = 0; go('stand', 8); yield* wait(0.95);
      },
    },
    fall: {
      phase: 1, name: 'Falling vow', note: 'A leaping cut. What lands under him keeps going',
      *run() {
        toWall();
        go('crouch', 14, 0.8); yield* wait(0.5); glint(); yield* wait(0.12);
        go('leap', 20, 0.7); F.dust(m.x, FLOOR, 10, { speed: [60, 220], size: [6, 12] }); F.kick(0, 3);
        let cut = false;
        yield* leap(300, 190, 0.74, (q) => { if (q > 0.74 && !cut) { cut = true; go('fallCut', 44, 0.62); m.trailOn = 1; } });
        strike(1.7); spray(14, 420); m.spill = 1;
        const [x] = tip();
        for (let i = 0; i < 6; i++) spear(x + m.face * (24 + i * 52), 78 + i * 17, 0.16 + i * 0.075, 24, m.face * 0.2);
        yield* wait(0.14); m.trailOn = 0; yield* wait(0.62);
        m.spill = 0.2; m.jit = 1.2; yield* wait(0.3); m.jit = 0;
        go('buckle', 10); yield* wait(0.4); m.spill = 0;
        go('stand', 8); yield* wait(0.9);
      },
    },
    spill: {
      phase: 1, name: 'The spill', note: 'He cannot hold it. He forces it back, and it costs him a candle',
      *run() {
        go('buckle', 16, 0.7); m.spill = 0.5; m.jit = 1; yield* wait(0.5);
        go('buckleDeep', 11, 0.8); m.jit = 2.2; m.spill = 1; let e = 0, d = 0;
        while (e < 0.7) { const dt = yield; e += dt; d += dt; if (d > 0.06) { d = 0; spray(2, 200); } }
        m.jit = 0; yield* wait(0.2); // still, and then it comes
        go('wrench', 36, 0.46); m.spill = 2; spray(44, 760); F.shake(10); F.kick(0, -7); F.stop(0.06); clank(1.3);
        { const [x, y] = at(m.K.wx, m.K.wy); F.ripple(x, y, 420, 0.5, 1.4); F.punch(0.04); }
        for (let i = 0; i < 5; i++) for (const s of [-1, 1]) spear(m.x + s * (84 + i * 66), 150 - i * 14 + (i % 2) * 34, 0.08 + i * 0.09, 30, s * 0.22);
        [-2.6, -1.9, -1.2, -0.5].forEach((a, i) => m.lashes.push({ t: -i * 0.04, life: 0.8, ang: a, len: 170, w: 17, bow: (i % 2 ? 1 : -1) * 24, seed: i }));
        yield* wait(0.95);
        // he gets a hand to it, and one of the candles pays
        go('buckle', 17, 0.75); m.spill = 0.8; yield* wait(0.4);
        const i = m.candles.map((n, j) => (n.lit > 0.5 ? j : -1)).find((j) => j >= 0);
        if (i != null) { snuff(i); m.corr = Math.min(0.85, m.corr + 0.12); }
        go('stand', 15, 0.6); m.spill = 0; F.kick(0, 3); clank(0.8); yield* wait(1.3);
      },
    },
    change: {
      phase: 0, name: 'He gives in', note: 'One last salute. The candles go out, and then the light behind his visor',
      *run() {
        N.reset(1); m.corr = 0.6; F.cine.to = 1; F.cine.z = 0.35; cineOn = true;
        go('buckleDeep', 11); m.spill = 0.7; m.jit = 1.6; yield* wait(1.1);
        m.jit = 0; m.spill = 0.2;
        go('salute', 6, 0.95); yield* wait(1.5); // he stands straight, for the last time
        m.jit = 1.2; for (const n of m.candles) n.shake = 1.6; yield* wait(0.5);
        const hits = [k({ hx: -6, sp: 0.5, ar: 14, nk: 1.1, hd: 0.8, ax: 40, ay: -100, bl: -0.9 }), k({ hx: 4, sp: -0.34, ar: -8, nk: -0.6, hd: -0.5, ax: 4, ay: -96, bl: -2.3, ox: -40, oy: -130, oc: 0 }), k({ hx: -8, hy: -72, sp: 0.66, ar: 18, nk: 1.3, hd: 1.0, ax: 46, ay: -84, bl: -0.2 }), k({ hx: 2, sp: -0.4, ar: -11, nk: -0.8, hd: -0.7, ax: -10, ay: -90, bl: 2.6 - TAU, ox: -46, oy: -150, oc: 0 })];
        const gaps = [0.62, 0.4, 0.26, 0.5];
        for (let i = 0; i < 4; i++) { snuff(i, true); go(hits[i], 38, 0.46); spray(9 + i * 3, 360 + i * 60); m.spill = 0.5 + i * 0.3; m.corr = 0.6 + i * 0.08; yield* wait(gaps[i]); }
        m.jit = 0;
        // one left: he puts his hand round the flame
        go('reach', 7, 0.95); m.spill = 0.4; yield* wait(1.1); m.candles[4].shake = 1.4; yield* wait(0.5);
        snuff(4, true); F.impact(...at(m.K.cx, m.K.cy), 0.08); F.stop(0.12);
        let e = 0; go('limp', 8, 0.9); m.spill = 0;
        while (e < 0.75) { const dt = yield; e += dt; m.eye = Math.max(0, 1 - e / 0.6); } // and nothing moves
        yield* wait(0.7);
        m.eye = 0;
        go('knees', 15, 0.6); yield* wait(0.22); F.thud(m.x, FLOOR, 1, { col: UV }); F.shake(6); clank(1); m.corr = 1; m.spill = 1.2; spray(26, 420);
        yield* wait(0.5);
        // it grows through him in heaves, not all at once
        const heave = function* (to, pose, dur) {
          const g0 = m.grow; go(pose, 22, 0.5); m.jit = 2.4; spray(14, 520); F.shake(5); F.kick(0, 3); let t = 0;
          while (t < dur) { const dt = yield; t += dt; m.grow = L(g0, to, E.outCubic(Math.min(1, t / dur))); if (t > dur * 0.7) m.jit = 0; }
        };
        yield* heave(0.3, Object.assign({}, POSE.knees, { sp: 0.15, nk: -0.4, hd: -0.5, ar: -8, hy: -48 }), 0.5);
        yield* heave(0.58, POSE.handsDown, 0.46); F.thud(m.x + m.face * 60, FLOOR, 1.1, { col: UV }); m.sink = 12;
        yield* wait(0.2);
        yield* heave(0.82, Object.assign({}, POSE.rearGather, { ar: 40 }), 0.5);
        yield* heave(1, POSE.prowl, 0.42); strike(1.2);
        m.spill = 0.3; yield* wait(0.5);
        yield* howl();
        F.cine.to = 0; cineOn = false; m.spill = 0; yield* wait(0.5);
      },
    },
    idle2: { phase: 2, name: 'Prowl', note: 'The greatsword is his fourth leg', *run() { go('prowl', 10, 0.7); yield* wait(5.2); } },
    pounce: {
      phase: 2, name: 'Rampage', note: 'Three pounces. He does not wait to land well',
      *run() {
        toWall();
        for (let i = 0; i < 3; i++) {
          if (i) toWall();
          go('coil', i ? 26 : 16, 0.7); m.jit = i ? 0 : 1.6; yield* wait(i ? 0.2 : 0.42); m.jit = 0;
          glint(); yield* wait(i ? 0.14 : 0.24);
          go('air', 24, 0.6); F.dust(m.x, FLOOR, 14, { dir: -m.face, speed: [80, 320], size: [7, 15] }); F.kick(-m.face * 3, 4); spray(5, 260);
          let cut = false; const dur = i === 2 ? 0.72 : 0.52;
          yield* leap(i === 2 ? 340 : 270, i === 2 ? 230 : 130, dur, (q) => { if (q > 1 - 0.13 / dur && !cut) { cut = true; go('slam', 54, 0.55); m.trailOn = 1; } });
          strike(i === 2 ? 2 : 1.4); spray(12, 520);
          if (i === 2) { const [x] = tip(); F.impact(x, FLOOR - 30, 0.07); for (let j = 0; j < 4; j++) for (const s of [-1, 1]) spear(x + s * (34 + j * 58), 130 - j * 18, 0.04 + j * 0.06, 32, s * 0.4); }
          yield* wait(0.08); m.trailOn = 0;
          go('skid', 18, 0.5);
          yield* carry(i === 2 ? 70 : 100, 0.26, E.outQuad, (dt) => { if (Math.random() < dt * 60) { const [x] = tip(); F.burst(x, FLOOR - 3, { n: 2, color: UHOT, kind: 'spark', speed: [120, 420], angle: -Math.PI / 2 - m.face * 0.8, spread: 0.9, life: [0.15, 0.3], size: [1.2, 2], grav: 700 }); } });
        }
        yield* wait(0.25); go('prowl', 9, 0.6); yield* wait(0.9);
      },
    },
    thrash: {
      phase: 2, name: 'Thrash', note: 'Five swings, each dragging him after it, until he falls over',
      *run() {
        toWall();
        go('flailHigh', 17, 0.6); m.jit = 1.8; yield* wait(0.44); m.jit = 0; glint(); yield* wait(0.2);
        const seq = [['flailDown', 74, 0.17, 1.1, 0.12], ['flailBack', 34, 0.2, 0, 0.06], ['flailDown', 92, 0.15, 1.2, 0.1], ['flailBack', 26, 0.17, 0, 0.04], ['flailSide', 124, 0.2, 0, 0.03]];
        for (const [pose, dx, dur, hit, hold] of seq) {
          go(pose, hit || pose === 'flailSide' ? 50 : 34, 0.44); m.trailOn = 1; spray(5, 480);
          yield* carry(dx, dur); if (hit) { strike(hit); spear(tip()[0] + m.face * 30, 96, 0.05, 28, m.face * 0.4); } else { F.kick(m.face * 4, -2); F.shake(4); }
          yield* wait(hold);
        }
        // the last one takes his legs out from under him
        m.trailOn = 0; go('sprawl', 24, 0.5); yield* carry(80, 0.2, E.outQuad);
        F.thud(m.x + m.face * 30, FLOOR, 1.5, { col: UV }); F.shake(9); clank(1.3); spray(16, 420);
        yield* carry(44, 0.3, E.outQuad, (dt) => { if (Math.random() < dt * 50) F.dust(m.x + m.face * 60, FLOOR, 1, { dir: m.face, speed: [60, 200] }); });
        yield* wait(0.6); m.jit = 2; go('rearGather', 12, 0.6); yield* wait(0.4); m.jit = 0;
        go('prowl', 12, 0.55); yield* wait(0.9);
      },
    },
    charge: {
      phase: 2, name: 'Headlong', note: 'Runs the whole arena down, and does not stop for the wall',
      *run() {
        m.face = m.x < 640 ? 1 : -1;
        if (Math.abs(m.x - (m.face > 0 ? WL : WR)) > 140) { // back off to the far side first
          go('rearGather', 20, 0.7); yield* wait(0.12); go('coil', 22); yield* leap(-Math.abs(m.x - (m.face > 0 ? WL + 60 : WR - 60)), 70, 0.5); F.thud(m.x, FLOOR, 0.8, { col: UV });
        }
        go('brace', 14, 0.75); m.jit = 1.4; let e = 0;
        while (e < 0.6) { const dt = yield; e += dt; if (Math.random() < dt * 26) F.dust(m.x - m.face * 70, FLOOR, 2, { dir: -m.face, speed: [60, 220], size: [5, 10] }); }
        m.jit = 0; yield* wait(0.24);
        const wall = m.face > 0 ? WR : WL;
        yield* gallop(() => (m.x - wall) * m.face > 0, 840);
        m.x = wall;
        go('crushed', 50, 0.5); F.stop(0.11); F.shake(16); F.kick(m.face * 13, 2); F.punch(0.05); clank(1.6); spray(40, 640);
        const wx = wall + m.face * 88; F.impact(wx, FLOOR - 90, 0.08);
        F.burst(wx, FLOOR - 90, { n: 24, color: '38,34,52', kind: 'chunk', speed: [160, 720], angle: m.face > 0 ? Math.PI : 0, spread: 2.2, life: [0.6, 1.2], size: [3, 9], grav: 1500, jitter: 60 });
        F.dust(wx, FLOOR - 60, 16, { dir: -m.face, speed: [60, 320], size: [9, 20], up: 120, jitter: 50 });
        yield* wait(0.1);
        go('thrown', 20, 0.55); const f = m.face;
        yield* leap(-190, 84, 0.5); void f;
        go('sprawl', 30, 0.5); F.thud(m.x, FLOOR, 1.4, { col: UV }); F.shake(7); clank(1.1);
        yield* carry(-56, 0.3, E.outQuad); yield* wait(0.7);
        m.jit = 1.8; go('rearGather', 12, 0.6); yield* wait(0.35); m.jit = 0; m.face = -m.face;
        go('prowl', 12, 0.55); yield* wait(0.9);
      },
    },
    howl: { phase: 2, name: 'Howl', note: 'For a moment he stands up again. It is not him', *run() { yield* howl(); } },
  };
  function* howl() {
    go('rearGather', 12, 0.8); m.jit = 1.5; yield* wait(0.55); m.jit = 0; yield* wait(0.22);
    go('rear', 24, 0.5); m.wide = 1; m.spill = 1.6; spray(30, 720); F.shake(8); F.kick(0, -5); clank(1);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) spear(m.x + s * (120 + i * 64), 120 + (i % 2) * 70 + i * 8, 0.14 + i * 0.08, 34, s * 0.16);
    let e = 0, d = 0.3;
    while (e < 1.3) { const dt = yield; e += dt; d += dt; if (d > 0.34) { d = 0; const [x, y] = at(m.K.ex, m.K.ey); F.ripple(x, y, 380, 0.5, 1.2); F.shake(6); m.rig.kick('hd', -1.2); } m.jit = 1.2; }
    m.jit = 0; m.wide = 0; m.spill = 0;
    go('slam', 30, 0.55); m.trailOn = 1; yield* wait(0.17); strike(1.5); m.trailOn = 0; yield* wait(0.4);
    go('prowl', 10, 0.6); yield* wait(0.8);
  }
  let cineOn = false;

  // ------------------------------------------------------------------ running them
  let run = null;
  N.MOVES = MOVES; N.POSE = POSE; N.spines = spines;
  N.reset = function (phase) {
    const keepX = m ? m.x : 420, keepF = m ? m.face : 1, t = m ? m.t : 0;
    if (m) m.fading = null;
    const q = N.make(); q.x = C(keepX, 300, 980); q.face = q.turn = keepF; q.t = t;
    if (m) Object.assign(m, q); else m = q;
    N.m = m; spines.length = 0; cineOn = false; F.cine.to = 0;
    if (phase === 2) { m.grow = 1; m.corr = m.corrD = 1; m.eye = 0; m.sink = 12; for (const n of m.candles) n.lit = 0; N.setPose(m, POSE.prowl); } else N.setPose(m, POSE.stand);
    m.phase = phase; N.solve(m);
    return m;
  };
  N.play = function (name) {
    const mv = MOVES[name];
    if (!m) N.reset(mv.phase || 1);
    if (mv.phase && (m.grow > 0.5 ? 2 : 1) !== mv.phase) N.reset(mv.phase);
    Object.assign(m, { jit: 0, spill: 0, wide: 0, trailOn: 0, y: FLOOR }); m.lashes.length = 0;
    if (name !== 'change') { cineOn = false; F.cine.to = 0; }
    N.now = name; run = mv.run(); run.next();
  };
  // Returns true when the move has finished.
  N.tick = function (dt) {
    let done = false;
    G.t += dt; // (the cloth helpers read the game clock)
    if (run) { done = run.next(dt).done; if (done) run = null; }
    N.step(m, dt);
    if (m.fading) for (const i of m.fading) m.candles[i].lit = G.damp(m.candles[i].lit, 0, 4, dt);
    if (cineOn) { const [x, y] = at((m.K.hx + m.K.cx) / 2, (m.K.hy + m.K.cy) / 2); F.cine.x = G.damp(F.cine.x, x, 4, dt); F.cine.y = G.damp(F.cine.y, y - 20, 4, dt); }
    for (const s of spines) {
      s.t += dt;
      if (s.t > 0 && !s.up) { s.up = true; F.dust(s.x, FLOOR, 3, { speed: [30, 120], size: [4, 8] }); F.burst(s.x, FLOOR - 4, { n: 4, color: UV, speed: [60, 260], angle: -Math.PI / 2, spread: 1.1, life: [0.25, 0.6], size: [1.5, 3], grav: 500 }); F.shake(2); }
    }
    for (let i = spines.length - 1; i >= 0; i--) if (spines[i].t > 1.15) spines.splice(i, 1);
    return done;
  };
  N.drawSpines = function (ctx) {
    ctx.lineJoin = 'round';
    for (const s of spines) {
      if (s.t < 0) { // the floor darkens and wells up where it will come
        const a = C(1 + s.t / 0.25, 0, 1);
        ctx.fillStyle = 'rgba(3,2,8,' + 0.9 * a + ')'; ctx.beginPath(); ctx.ellipse(s.x, FLOOR + 1, s.w * 0.8 * a, 5 * a, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = G.rgba(UV, 0.9 * a); ctx.lineWidth = 1.2; ctx.stroke();
        continue;
      }
      const k1 = s.t < 0.09 ? E.outCubic(s.t / 0.09) : s.t < 0.62 ? 1 : 1 - E.inQuad(Math.min(1, (s.t - 0.62) / 0.5));
      const h = s.h * k1, w = s.w * (0.5 + 0.5 * k1);
      ctx.save(); ctx.translate(s.x, FLOOR + 3); ctx.transform(1, 0, -s.lean, 1, 0, 0);
      const P = [-w * 0.5, 0, -w * 0.28, -h * 0.28, -w * 0.62, -h * 0.4, -w * 0.18, -h * 0.5, -w * 0.05, -h, w * 0.14, -h * 0.62, w * 0.5, -h * 0.66, w * 0.22, -h * 0.34, w * 0.5, 0];
      G.draw.poly(ctx, P); ctx.fillStyle = N.VOID; ctx.fill();
      ctx.strokeStyle = G.rgba(UV, 0.85 * k1); ctx.lineWidth = 1.3; ctx.stroke();
      ctx.restore();
    }
  };
})();
