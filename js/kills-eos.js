// Solfall - Eos's kills (v3.2f): one for each boss, made from kills.js. With him the cut is never seen. He is on
// the other side, the blade goes home, and only at the click does anything come apart.
'use strict';
(function () {
  const FLOOR = G.FLOOR, P = G.player, F = G.fx, rnd = G.rand, FN = G.finish, K = FN.kit, E = FN.KILLS.eos;
  const { wait } = G.seq;
  const GOLD = K.GOLD;
  const mouth = () => ({ x: P.x + P.facing * 9, y: P.y - 31 });
  // his stance: the three marks come up over t seconds
  function* stance(H, t) {
    const C = G.PLAYER;
    P.hold = { t: 0 }; P.focus = 0;
    let e = 0, mark = 0;
    while (e < t) {
      e += yield;
      P.focus = Math.min(1, e / (t * 0.9)) * C.FOCUS[2];
      const now = P.focusMark();
      if (now > mark) { mark = now; G.audio.play('focus', { n: now }); const m = mouth(); F.glint(m.x, m.y, 16 + 8 * now, now >= 3 ? GOLD : H.hot, 0.2); }
    }
  }
  // the draw: he is simply somewhere else, and there is a thin line where he passed
  function drawTo(H, x, y, lx, ly, ang, len, f) {
    P.hold = null; P.focus = 0;
    K.blink(x, y, f || P.facing);
    G.audio.play('draw', { pitch: 0.85 });
    F.cut(lx, ly, ang, len || 2200, 1.8, GOLD, H.hot, 1.4);
    F.stop(0.06);
  }
  // the blade goes home. Runs until the click, plays it, and hands back the pose so the caller can let it finish.
  function* home(H, dur) {
    const r = P.recov = { kind: 'noto', t: 0, dur: dur || 1.0, at: 0.86, ang: 0, lvl: 3 };
    while (r.t < r.dur * r.at) r.t += yield;
    G.audio.play('sheath');
    const m = mouth(); F.glint(m.x, m.y, 30, H.hot, 0.24);
    return r;
  }
  function* rest(r, t) { while (r.t < r.dur) r.t += yield; yield* wait(t == null ? 0.5 : t); }
  const lvl = (dir) => (dir > 0 ? 0 : Math.PI);

  // ---- the Warden: THE CLOSED EYE. One level draw, exactly through the pupil. At the click the lid comes down:
  // the top half of the eye slides along the cut, off the lower, and falls shut on the floor.
  E.warden = function* (H, c, box) {
    const dir = P.facing, x = box.cx, y = box.cy;
    yield* K.toFloor();
    K.cam(x, y, 0.2, 2);
    yield* stance(H, 0.6);
    yield* wait(0.2);
    const top = K.cut(x, y, lvl(dir), { quiet: true })[dir > 0 ? 0 : 1];
    drawTo(H, K.clampX(x + dir * (box.w / 2 + 130)), FLOOR, x, y, lvl(dir));
    const r = yield* home(H, 1.1);
    yield* wait(0.1);
    K.reveal(); K.cutFx(x, y, lvl(dir), { len: box.w + 300, w: 5 });
    G.flow.split = { t0: performance.now(), x: x - G.cam.x, y: y - G.cam.y, ang: lvl(dir), dur: 0.6, amp: 1.4 };
    K.camOut(2.4);
    yield* K.move(top, -dir * box.w * 0.55, 6, 1.0, G.ease.inQuad, -dir * 0.05); // (away from him)
    K.fling(top, -dir * 160, 0, -dir * 0.9);
    K.end(x, y, { stop: 0.08 });
    yield* rest(r, 0.8);
  };

  // ---- the Magus: THREE LIGHTS. Three draws, three heights, from one side and the other and the first again; it
  // has three lights and each cut is for one. At the click the slices go their separate ways.
  E.mage = function* (H, c, box) {
    const dir = P.facing, x = box.cx;
    yield* K.toFloor();
    K.cam(x, box.cy, 0.3, 2);
    yield* stance(H, 0.5);
    for (let i = 0; i < 3; i++) {
      const f = i % 2 ? -dir : dir, y = box.t + box.h * (0.25 + i * 0.25);
      K.cut(x, y, lvl(f) + f * 0.06, { quiet: true });
      drawTo(H, K.clampX(x + f * (box.w / 2 + 110)), FLOOR, x, y, lvl(f) + f * 0.06, 900, f);
      F.glint(x + rnd(-10, 10), y, 22, i === 0 ? '255,150,90' : i === 1 ? '150,220,255' : '200,160,255', 0.3);
      yield* wait(0.24);
    }
    const r = yield* home(H, 1.0);
    yield* wait(0.1);
    K.reveal(); K.camOut(3);
    const slices = K.all().sort((a, b) => K.at(a)[1] - K.at(b)[1]);
    for (let i = 0; i < slices.length; i++) {
      const s = i % 2 ? 1 : -1;
      K.cutFx(K.at(slices[i])[0], K.at(slices[i])[1], 0, { soft: true, len: box.w + 120, pitch: 1.3 - i * 0.12 });
      const mv = K.move([slices[i]], s * (44 + i * 6), 0, 0.22, G.ease.outCubic);
      let d = mv.next(0);
      while (!d.done) d = mv.next(yield);
    }
    yield* wait(0.3);
    slices.forEach((p, i) => K.fling([p], (i % 2 ? 1 : -1) * 60, -40, (i % 2 ? 1 : -1) * 1.6));
    K.end(x, box.cy, { stop: 0.08 });
    yield* rest(r, 0.8);
  };

  // ---- the Veil: FASTER. He does not draw at all, that anyone sees. He walks past it, at a walk, and stops with his
  // back to it, and thumbs the guard home. Nine pieces.
  E.assassin = function* (H, c, box) {
    const dir = P.facing, x = box.cx, tx = K.clampX(x + dir * (box.w / 2 + 120));
    yield* K.toFloor();
    yield* K.go(K.clampX(x - dir * (box.w / 2 + 110)), FLOOR, 0.14);
    K.cam(x, box.cy, 0.35, 1.6);
    yield* wait(0.3);
    let e = 0; const x0 = P.x, T = 1.3;
    while (e < T) { const dt = yield; e += dt; P.x = G.lerp(x0, tx, Math.min(1, e / T)); P.runT = (P.runT || 0) + dt * 5; P.vx = dir * 90; if (Math.abs(P.x - x) < 6) F.glint(x, box.cy, 10, H.hot, 0.12); }
    P.vx = 0;
    for (const k of [1 / 3, 2 / 3]) { K.cut(box.l + box.w * k, box.cy, Math.PI / 2 + 0.08, { quiet: true }); K.cut(x, box.t + box.h * k, 0.06, { quiet: true }); }
    yield* wait(0.5);
    const r = yield* home(H, 0.5);
    K.reveal();
    for (const k of [1 / 3, 2 / 3]) { F.cut(box.l + box.w * k, box.cy, Math.PI / 2 + 0.08, box.h + 300, 2, GOLD, H.hot, 0.8); F.cut(x, box.t + box.h * k, 0.06, box.w + 300, 2, GOLD, H.hot, 0.8); }
    G.audio.play('hit'); F.shake(8); F.stop(0.1);
    yield* wait(0.45);
    K.camOut(3);
    K.blast(K.all(), x, box.cy + 30, 200, 140);
    K.end(x, box.cy, { stop: 0.06, shake: 14 });
    yield* rest(r, 0.9);
  };

  // ---- the Knight: THROUGH THE SWORD. The draw goes up: from under its guard to over its head, and he is standing
  // on the air above it. Sword, helm, breastplate: one line through all three. The halves lean away from each other.
  E.knight = function* (H, c, box) {
    const dir = P.facing, x = box.cx;
    yield* K.toFloor();
    yield* K.go(K.clampX(x - dir * 60), FLOOR, 0.14);
    K.cam(x, box.cy - 40, 0.3, 2);
    P.squash = -0.3;
    yield* stance(H, 0.7);
    yield* wait(0.15);
    P.squash = 0.3;
    const halves = K.cut(x, box.cy, Math.PI / 2, { quiet: true });
    drawTo(H, x + dir * 10, box.t - 150, x, box.cy, -Math.PI / 2, 1600);
    P.onGround = false;
    const r = P.recov = { kind: 'noto', t: 0, dur: 1.2, at: 0.86, ang: 0, lvl: 3 };
    // he comes down slowly as the blade goes home
    const y0 = P.y, land = K.clampX(x + dir * 110);
    while (r.t < r.dur * r.at) { const dt = yield; r.t += dt; const k = r.t / (r.dur * r.at); P.y = G.lerp(y0, FLOOR, k * k); P.x = G.lerp(x + dir * 10, land, k); }
    P.y = FLOOR; P.onGround = true; F.land(P.x, FLOOR, 0.5);
    G.audio.play('sheath'); const m = mouth(); F.glint(m.x, m.y, 30, H.hot, 0.24);
    yield* wait(0.1);
    K.reveal(); K.cutFx(x, box.cy, Math.PI / 2, { len: box.h + 300, w: 5 });
    K.camOut(2.4);
    const lean = [K.move(halves[0], 16, 0, 0.9, G.ease.inQuad, 0.5), K.move(halves[1], -16, 0, 0.9, G.ease.inQuad, -0.5)];
    let live = true;
    lean.forEach((g) => g.next(0));
    while (live) { const dt = yield; live = false; for (const g of lean) if (!g.next(dt).done) live = true; }
    K.fling(halves[0], 60, 0, 1.6); K.fling(halves[1], -60, 0, -1.6);
    K.end(x, box.cy, { stop: 0.08 });
    yield* rest(r, 0.9);
  };

  // ---- the Wolf: FIVE PETALS. One draw, and five lines, all through the same point behind its jaw. At the click it
  // opens the way a flower does.
  E.wolf = function* (H, c, box) {
    const dir = P.facing, px = dir > 0 ? box.l + box.w * 0.3 : box.r - box.w * 0.3, py = box.cy + 6;
    yield* K.toFloor();
    K.cam(box.cx, box.cy, 0.2, 2);
    yield* stance(H, 0.6);
    yield* wait(0.2);
    const angs = [0.02, 0.62, 1.25, 1.9, 2.52];
    for (const a of angs) K.cut(px, py, a, { quiet: true });
    drawTo(H, K.clampX((dir > 0 ? box.r : box.l) + dir * 130), FLOOR, px, py, lvl(dir));
    const r = yield* home(H, 1.1);
    for (let i = 0; i < angs.length; i++) { F.cut(px, py, angs[i], box.w * 2 + 200, 2, GOLD, H.hot, 0.9); G.audio.play('slash', { pitch: 1 + i * 0.1 }); yield* wait(0.07); }
    K.reveal();
    yield* wait(0.3);
    K.camOut(2.6);
    const petals = K.all(), open = petals.map((p) => { const w = K.at(p), dx = w[0] - px, dy = w[1] - py, d = Math.hypot(dx, dy) || 1; return K.move([p], dx / d * 46, dy / d * 30, 0.7, G.ease.outCubic, (dx > 0 ? 1 : -1) * 0.25); });
    let live = true;
    open.forEach((g) => g.next(0));
    while (live) { const dt = yield; live = false; for (const g of open) if (!g.next(dt).done) live = true; }
    K.drop(petals);
    F.light(px, py, 300, H.col, 0.3, 0.6);
    K.end(px, py, { stop: 0.06, shake: 12 });
    yield* rest(r, 0.9);
  };

  // ---- the Leviathan: THE TIDE PARTED. The longest draw he has, from the floor in front of it to the air behind
  // it. The whole picture slips along the line, and then the thing itself does, both halves, opposite ways.
  E.leviathan = function* (H, c, box) {
    const dir = P.facing, x = box.cx, y = box.cy, ang = dir > 0 ? -0.42 : Math.PI + 0.42;
    yield* K.toFloor();
    yield* K.go(K.clampX((dir > 0 ? box.l : box.r) - dir * 120), FLOOR, 0.14);
    K.cam(x, y, 0.1, 2);
    yield* stance(H, 0.9);
    yield* wait(0.25);
    const halves = K.cut(x, y, ang, { quiet: true });
    drawTo(H, K.clampX((dir > 0 ? box.r : box.l) + dir * 90), Math.max(120, box.t - 120), x, y, ang, 2800);
    P.onGround = false;
    const r = P.recov = { kind: 'noto', t: 0, dur: 1.3, at: 0.86, ang: 0, lvl: 3 };
    const y0 = P.y;
    while (r.t < r.dur * r.at) { const dt = yield; r.t += dt; const k = r.t / (r.dur * r.at); P.y = G.lerp(y0, FLOOR, k * k); }
    P.y = FLOOR; P.onGround = true; F.land(P.x, FLOOR, 0.6);
    G.audio.play('sheath'); const m = mouth(); F.glint(m.x, m.y, 30, H.hot, 0.24);
    yield* wait(0.1);
    K.reveal();
    G.flow.split = { t0: performance.now(), x: x - G.cam.x, y: y - G.cam.y, ang, dur: 0.9, amp: 2.4 };
    F.cut(x, y, ang, 2800, 30, H.col, H.hot, 0.5); F.cut(x, y, ang, 2800, 10, GOLD, H.hot, 0.7);
    G.audio.play('slam'); F.shake(18); F.stop(0.14);
    K.camOut(2);
    const cs = Math.cos(ang), sn = Math.sin(ang);
    const slip = [K.move(halves[0], cs * 90, sn * 90, 1.0, G.ease.inOutCubic), K.move(halves[1], -cs * 90, -sn * 90, 1.0, G.ease.inOutCubic)];
    let live = true;
    slip.forEach((g) => g.next(0));
    while (live) { const dt = yield; live = false; for (const g of slip) if (!g.next(dt).done) live = true; }
    K.fling(halves[0], cs * 120, 0, dir * 0.5); K.fling(halves[1], -cs * 120, 0, -dir * 0.5);
    K.end(x, y, { r: 620 });
    yield* rest(r, 0.9);
  };

  // ---- Kairo: FROM THE KNEES. He kneels in front of him, as for a lesson, and waits. The draw is made kneeling
  // and he does not get up. One draw: three bands, and each turns the other way from the one below as it falls.
  E.kairo = function* (H, c, box) {
    const dir = P.facing, x = box.cx;
    yield* K.toFloor();
    yield* K.go(K.clampX(x - dir * (box.w / 2 + 70)), FLOOR, 0.16);
    K.cam((P.x + x) / 2, box.cy, 0.5, 1.4);
    P.squash = -0.42; G.audio.play('land');
    yield* wait(1.1); // (the quiet)
    yield* stance(H, 0.5);
    const ys = [box.t + box.h * 0.33, box.t + box.h * 0.66];
    for (const y of ys) K.cut(x, y, lvl(dir) - dir * 0.08, { quiet: true });
    P.hold = null; P.focus = 0;
    G.audio.play('draw', { pitch: 0.8 });
    F.cut(x, box.cy, lvl(dir) - dir * 0.08, 1400, 1.8, GOLD, H.hot, 1.2); F.stop(0.08);
    const r = yield* home(H, 1.0);
    yield* wait(0.1);
    K.reveal(); K.camOut(3);
    const bands = K.all().sort((a, b) => K.at(a)[1] - K.at(b)[1]);
    for (let i = 0; i < bands.length; i++) { F.cut(x, K.at(bands[i])[1], lvl(dir), box.w + 240, 2, GOLD, H.hot, 0.7); G.audio.play('slash', { pitch: 1.2 - i * 0.12 }); K.fling([bands[i]], dir * (bands.length - i) * 50, -120 - (bands.length - i) * 50, (i % 2 ? -1 : 1) * 5); yield* wait(0.12); }
    K.end(x, box.cy, { stop: 0.08, shake: 12 });
    while (r.t < r.dur) r.t += yield;
    yield* wait(0.5);
    P.squash = 0;
    yield* wait(0.4);
  };
})();
