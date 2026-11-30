// Solfall - Aster's kills (v3.2f): one for each boss, made from kills.js. She does not cut. Things are flattened,
// driven into the floor, sent across the arena, and broken.
'use strict';
(function () {
  const FLOOR = G.FLOOR, P = G.player, F = G.fx, rnd = G.rand, FN = G.finish, K = FN.kit, A = FN.KILLS.aster;
  const { wait } = G.seq;
  const GOLD = K.GOLD;
  const pose = (dir, t) => ({ kind: 'side', idx: 2, heavy: true, t, a0: 0.2, a1: 0.3, dur: 0.6, dir, hit: new Set(), swung: true, charge: 1, hold: 0 });
  // the maul through its swing, from t0 to t1 of the pose, over dur seconds
  function* heave(dir, t0, t1, dur, kind) {
    const a = P.atk = pose(dir, t0);
    if (kind) a.kind = kind;
    P.facing = dir;
    let e = 0;
    while (e < dur) { e += yield; a.t = G.lerp(t0, t1, Math.min(1, e / dur)); }
  }
  function* wrench() { P.atk = null; const r = P.recov = { kind: 'smash', t: 0, dur: 0.5, at: 0.3 }; while (r.t < r.dur) r.t += yield; }
  function boom(x, y, H, big) {
    F.hit(x, y, Math.PI / 2, { heavy: true, power: big ? 1.2 : 1, col: GOLD, hot: H.hot });
    F.thud(x, FLOOR, big ? 2.4 : 1.4, { col: H.col });
    F.ring(x, FLOOR - 4, { r0: 20, r1: big ? 560 : 300, life: 0.55, color: H.col, width: big ? 12 : 7 });
    F.shake(big ? 28 : 14); F.stop(big ? 0.16 : 0.09); F.punch(big ? 0.06 : 0.03);
    G.audio.play('slam'); if (big) G.audio.play('boom');
  }
  function cracks(x, H, n) {
    for (let d = 1; d <= n; d++) for (const s of [-1, 1]) {
      const px = x + s * d * 110;
      if (px < K.left() || px > K.right()) continue;
      F.crack(px, 1.1, H.col);
      F.burst(px, FLOOR - 6, { n: 5, color: '22,18,32', speed: [160, 480], angle: -Math.PI / 2, spread: 0.8, life: [0.5, 0.9], size: [3, 7], kind: 'chunk', grav: 1400 });
    }
  }

  // ---- the Warden: LIGHTS OUT. She climbs the air above the eye and puts it out: one blow presses it flat into the
  // floor, and the second, swung level, breaks the flat of it into a hundred pieces.
  A.warden = function* (H, c, box) {
    const dir = P.facing, x = box.cx;
    yield* K.toFloor();
    P.squash = -0.34; G.audio.play('charge', { dur: 0.3 });
    yield* wait(0.25);
    P.squash = 0.3; P.atk = pose(dir, 0.05); G.audio.play('jump2');
    yield* K.go(x - dir * 20, box.t - 220, 0.3, { ease: G.ease.outCubic });
    K.cam(x, box.cy, 0.2, 2);
    // (it is broken already, into a dozen staves, but nothing shows until the second blow)
    for (let i = 1; i < 12; i++) K.cut(box.l + box.w * i / 12 + rnd(-6, 6), box.cy, Math.PI / 2 + rnd(-0.3, 0.3), { quiet: true });
    yield* wait(0.3);
    yield* K.go(x - dir * 20, Math.max(box.t, FLOOR - 40), 0.1, { ease: G.ease.inQuad, atk: pose(dir, 0.22) });
    P.atk = pose(dir, 0.3); boom(x, box.cy, H, false);
    yield* K.squash(K.all(), 0.3, 0.12);
    yield* K.toFloor(0.08);
    yield* wait(0.55);
    // level, from the hip
    K.camOut(3);
    yield* heave(dir, 0.05, 0.3, 0.2);
    K.reveal();
    K.blast(K.all(), x - dir * 80, FLOOR + 40, 760, 420);
    boom(x, FLOOR - 20, H, true); cracks(x, H, 6);
    K.end(x, FLOOR - 30, { r: 600 });
    yield* wrench();
    yield* wait(0.5);
  };

  // ---- the Magus: THE NAIL. Three blows on the top of its head. Each drives it a third of its height into the floor.
  A.mage = function* (H, c, box) {
    const dir = P.facing, x = box.cx;
    yield* K.toFloor();
    yield* K.go(K.clampX(x - dir * 70), FLOOR, 0.14);
    K.cam(x, box.cy, 0.35, 2);
    const depth = [0.3, 0.6, 0.84];
    for (let i = 0; i < 3; i++) {
      yield* heave(dir, 0.02, 0.2, 0.3 + (i === 2 ? 0.35 : 0), 'up');
      yield* heave(dir, 0.2, 0.32, 0.07);
      boom(x, box.t + box.h * depth[i], H, i === 2);
      // into the ground: what is below the floor is gone
      const all = K.all(), sunk = box.h * (depth[i] - (i ? depth[i - 1] : 0));
      yield* K.move(all, 0, sunk, 0.07, G.ease.outCubic);
      const cut = K.cut(x, FLOOR + 1, 0, { quiet: true });
      for (const p of cut[1]) p.gone = true;
      F.crack(x, 1 + i * 0.4, H.col);
      F.dust(x, FLOOR, 6 + i * 3, { speed: [60, 300], size: [7, 13], up: 50 });
      if (i < 2) yield* wait(0.32);
    }
    K.camOut(3);
    cracks(x, H, 5);
    K.end(x, FLOOR - 10, { r: 520 });
    // its hat, or whatever is left above ground, tips over
    K.fling(K.all(), dir * 60, -220, dir * 3);
    yield* wrench();
    yield* wait(0.6);
  };

  // ---- the Veil: SWATTED. One swing, level. It crosses the arena and meets the far wall. She walks after it,
  // and the second swing leaves the shape of it in the stone.
  A.assassin = function* (H, c, box) {
    const dir = P.facing, wall = dir > 0 ? K.right() : K.left();
    yield* K.toFloor();
    yield* K.go(K.clampX(box.cx - dir * 80), FLOOR, 0.14);
    yield* heave(dir, 0.02, 0.2, 0.4);
    yield* heave(dir, 0.2, 0.32, 0.06);
    boom(box.cx, box.cy, H, false); G.audio.play('hitHeavy');
    const all = K.all(), dist = wall - dir * (box.w / 2 + 14) - box.cx;
    yield* K.move(all, dist, -70, 0.16, (k) => k, dir * 5.5);
    F.hit(wall, box.cy - 70, dir > 0 ? 0 : Math.PI, { heavy: true, col: H.col, hot: H.hot }); F.shake(16); F.stop(0.1); G.audio.play('boom');
    F.burst(wall, box.cy - 70, { n: 14, color: '22,18,32', speed: [120, 520], angle: dir > 0 ? Math.PI : 0, spread: 1.2, life: [0.4, 0.9], size: [3, 8], kind: 'chunk', grav: 1300 });
    yield* wait(0.25);
    yield* K.move(all, 0, 70, 0.22, G.ease.inQuad, -dir * 0.6);
    F.dust(wall - dir * 30, FLOOR, 4, { speed: [30, 160], size: [6, 11], up: 40 });
    // she walks
    yield* wrench();
    P.atk = null; P.recov = null;
    const tx = K.clampX(wall - dir * (box.w + 100));
    K.cam((tx + wall) / 2, FLOOR - 70, 0.3, 1.4);
    let e = 0; const x0 = P.x;
    while (e < 1.1) { const dt = yield; e += dt; P.x = G.lerp(x0, tx, Math.min(1, e / 1.1)); P.runT = (P.runT || 0) + dt * 6; P.vx = dir * 120; }
    P.vx = 0;
    yield* heave(dir, 0.02, 0.2, 0.45);
    yield* heave(dir, 0.2, 0.32, 0.06);
    K.camOut(3);
    const bits = K.shards(K.all(), 12);
    K.blast(bits, wall, FLOOR - 40, 420, 260);
    boom(wall - dir * 30, FLOOR - 50, H, true);
    K.end(wall - dir * 30, FLOOR - 50, { r: 500 });
    yield* wrench();
    yield* wait(0.5);
  };

  // ---- the Knight: THE LONG WAIT. An uppercut sends it out of the top of the screen. She sets the maul on her
  // shoulder and waits for it. When it comes back down she is ready, and it does not land.
  A.knight = function* (H, c, box) {
    const dir = P.facing, x = box.cx;
    yield* K.toFloor();
    yield* K.go(K.clampX(x - dir * 70), FLOOR, 0.14);
    yield* heave(dir, 0.02, 0.2, 0.36, 'up');
    yield* heave(dir, 0.2, 0.32, 0.06, 'up');
    boom(x, box.b - 10, H, false);
    const all = K.all();
    yield* K.move(all, 0, -(box.b + 260), 0.32, G.ease.outQuad, dir * 3);
    // she waits
    yield* wrench();
    P.atk = null; P.recov = null;
    K.cam(P.x, FLOOR - 60, 0.4, 2);
    yield* wait(1.3);
    K.camOut(4);
    yield* heave(dir, 0.02, 0.18, 0.35);
    // down it comes
    const fall = K.move(all, 0, box.b + 260 - box.h * 0.9, 0.22, G.ease.inQuad, dir * 2);
    let d = fall.next(0);
    const sw = heave(dir, 0.18, 0.32, 0.08);
    while (!d.done) { const dt = yield; d = fall.next(dt); sw.next(dt); }
    const bits = K.shards(K.all(), 14);
    for (const p of bits) K.fling([p], dir * rnd(500, 1200), rnd(-520, -60), rnd(-9, 9));
    boom(x, FLOOR - box.h, H, true); G.audio.play('hitHeavy');
    F.cut(x, FLOOR - box.h, dir > 0 ? -0.15 : Math.PI + 0.15, 1100, 26, H.col, H.hot, 0.4);
    K.end(x, FLOOR - box.h, { r: 560 });
    yield* wrench();
    yield* wait(0.7);
  };

  // ---- the Wolf: BROUGHT TO HEEL. The first blow is on its head, and the head stays in the floor. The second comes
  // round from behind her and takes the rest of it away from the head.
  A.wolf = function* (H, c, box) {
    const dir = P.facing, head = dir > 0 ? box.l + box.w * 0.22 : box.r - box.w * 0.22;
    yield* K.toFloor();
    yield* K.go(K.clampX(head - dir * 70), FLOOR, 0.14);
    K.cam(head, box.cy, 0.35, 2);
    yield* heave(dir, 0.02, 0.2, 0.4, 'up');
    yield* heave(dir, 0.2, 0.32, 0.06);
    const split = K.cut(head + dir * box.w * 0.14, box.cy, Math.PI / 2, { quiet: true });
    const front = dir > 0 ? split[1] : split[0], rest = dir > 0 ? split[0] : split[1];
    boom(head, box.cy, H, false); F.crack(head, 1.4, H.col);
    yield* K.squash(front, 0.28, 0.08);
    yield* K.rattle(rest, 5, 0.3);
    yield* wait(0.5);
    // all the way round
    K.camOut(3);
    yield* heave(-dir, 0.02, 0.16, 0.22);
    yield* heave(dir, 0.1, 0.32, 0.1);
    K.reveal(rest);
    for (const p of K.shards(rest, 3)) K.fling([p], dir * rnd(700, 1100), rnd(-420, -160), dir * rnd(3, 8));
    boom(head + dir * 80, box.cy, H, true); G.audio.play('hitHeavy');
    F.cut(box.cx, box.cy, dir > 0 ? -0.1 : Math.PI + 0.1, 1000, 24, H.col, H.hot, 0.4);
    K.end(box.cx, box.cy, { r: 540 });
    yield* wrench();
    yield* wait(0.6);
  };

  // ---- the Leviathan: THE ANVIL OF THE SEA. One blow, at one end of it. The shock runs down its whole length
  // and every part of it leaves the ground in turn.
  A.leviathan = function* (H, c, box) {
    const dir = P.facing, near = dir > 0 ? box.l : box.r, n = 6;
    yield* K.toFloor();
    yield* K.go(K.clampX(near - dir * 50), FLOOR, 0.14);
    for (let i = 1; i < n; i++) K.cut(near + dir * box.w * i / n, box.cy, Math.PI / 2, { quiet: true });
    K.cam(box.cx, box.cy, 0.15, 2);
    P.squash = -0.3; G.audio.play('charge', { dur: 0.6 });
    yield* heave(dir, 0.02, 0.2, 0.7, 'up');
    P.squash = 0.2;
    yield* heave(dir, 0.2, 0.32, 0.06);
    boom(near + dir * 20, FLOOR - 10, H, true); cracks(near, H, 3);
    K.camOut(2.5);
    for (let i = 0; i < n; i++) {
      const a = near + dir * box.w * i / n, b = near + dir * box.w * (i + 1) / n;
      const seg = K.where((px) => px >= Math.min(a, b) - 1 && px <= Math.max(a, b) + 1 && true).filter((p) => !p.grav);
      K.reveal(seg);
      K.fling(seg, dir * 30, -(520 + i * 60), dir * rnd(0.6, 2.4));
      const mx = (a + b) / 2;
      F.thud(mx, FLOOR, 1, { col: H.col }); F.crack(mx, 1, H.col); F.shake(8); G.audio.play('hit', { pitch: 0.7 + i * 0.08 });
      yield* wait(0.09);
    }
    K.end(box.cx, FLOOR - 40, { r: 620 });
    yield* wrench();
    yield* wait(0.9);
  };

  // ---- Kairo: THE BELL. She rings him: from the left, from the right, and then, when he has stopped swaying, once
  // from above.
  A.kairo = function* (H, c, box) {
    const dir = P.facing, x = box.cx, all = K.all();
    yield* K.toFloor();
    yield* K.go(K.clampX(x - dir * 80), FLOOR, 0.14);
    K.cam(x, box.cy - 30, 0.35, 2);
    yield* K.move(all, 0, -box.h * 0.2, 0.2, G.ease.outCubic); // (she hooks him up off the floor with the head of the maul)
    for (let i = 0; i < 2; i++) {
      const f = i ? -dir : dir;
      yield* heave(f, 0.02, 0.2, 0.3);
      yield* heave(f, 0.2, 0.32, 0.06);
      boom(x, box.cy - 30, H, false); G.audio.play('clash', { pitch: 0.7 + i * 0.2 });
      F.ring(x, box.cy - 30, { r0: 20, r1: 260, life: 0.5, color: GOLD, width: 5 });
      yield* K.move(all, f * 120, -40, 0.14, G.ease.outCubic, f * 1.3);
      if (!i) K.blink(K.clampX(x + dir * 220), FLOOR, -dir);
      yield* wait(0.22);
    }
    // he hangs, turning
    yield* K.move(all, dir * 0, 40, 0.5, G.ease.inOutCubic, -dir * 1.3 + 0);
    yield* wait(0.35);
    P.squash = -0.3;
    yield* heave(-dir, 0.02, 0.2, 0.5, 'up');
    K.camOut(3);
    P.squash = 0.3;
    yield* K.go(P.x, FLOOR - 150, 0.16, { ease: G.ease.outCubic });
    yield* K.go(K.at(all[0])[0] + dir * 40, FLOOR, 0.1, { ease: G.ease.inQuad, atk: pose(-dir, 0.22) });
    P.atk = pose(-dir, 0.3);
    const px = K.at(all[0])[0];
    yield* K.move(all, 0, FLOOR - K.at(all[0])[1] - 8, 0.05);
    for (const p of all) p.rot = 0;
    yield* K.squash(all, 0.36, 0.07);
    boom(px, FLOOR - 10, H, true); cracks(px, H, 5); G.audio.play('clash', { pitch: 0.5 });
    K.end(px, FLOOR - 10, { r: 560 });
    yield* wrench();
    yield* wait(0.7);
  };
})();
