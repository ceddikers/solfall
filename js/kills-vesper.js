// Solfall - Vesper's kills (v3.2f): one for each boss, made from kills.js. She is the quick one: the lance thrown
// and flown to, many cuts where another hero would make one.
'use strict';
(function () {
  const FLOOR = G.FLOOR, P = G.player, F = G.fx, rnd = G.rand, FN = G.finish, K = FN.kit, V = FN.KILLS.vesper;
  const { wait } = G.seq;
  const GOLD = K.GOLD;
  const flick = function* () { P.atk = null; const r = P.recov = { kind: 'fin', t: 0, dur: 0.4, at: 0.2 }; G.audio.play('glint'); while (r.t < r.dur) r.t += yield; };
  // the Star Lance thrown from her hand to a point: it sticks in whatever is there, and stays
  function* throwLance(H, tx, ty, o) {
    o = o || {};
    yield* K.swing(P.facing, false, 0.2);
    const sx = P.x + P.facing * 26, sy = o.level ? ty : P.y - 36, ang = Math.atan2(ty - sy, tx - sx);
    G.audio.play('arrowHeavy'); F.kick(-Math.cos(ang) * 6, -Math.sin(ang) * 6);
    F.cut((sx + tx) / 2, (sy + ty) / 2, ang, Math.hypot(tx - sx, ty - sy), 4, GOLD, H.hot, 0.35);
    F.hit(tx, ty, ang, { heavy: true, col: H.col, hot: H.hot }); F.stop(0.07); F.shake(9);
    const tip = [tx + Math.cos(ang) * (o.through || 26), ty + Math.sin(ang) * (o.through || 26)];
    return K.line(tx - Math.cos(ang) * 70, ty - Math.sin(ang) * 70, tip[0], tip[1], { w: 4, stick: o.free ? null : K.biggest(K.where((x, y) => Math.hypot(x - tx, y - ty) < 400)), head: true });
  }

  // ---- the Warden: PUPIL. The lance into the eye; she flies to it; the sword goes in beside it and is dragged down.
  V.warden = function* (H, c, box) {
    const dir = P.facing, ex = box.cx, ey = box.cy;
    yield* K.toFloor();
    K.cam(ex, ey, 0.22, 2);
    yield* throwLance(H, ex, ey);
    yield* K.rattle(K.all(), 4, 0.3);
    yield* wait(0.3);
    // she is at the lance
    P.atk = K.swingPose(dir, true, 0.1);
    yield* K.go(ex - dir * 34, Math.min(FLOOR, ey + 30), 0.1);
    F.hit(ex, ey, 0, { heavy: true, col: GOLD, hot: H.hot }); F.stop(0.12); F.shake(10); G.audio.play('hitHeavy');
    K.cam(ex, ey, 0.5, 3);
    yield* K.rattle(K.all(), 6, 0.45);
    yield* wait(0.2);
    // and down
    const halves = K.cut(ex, ey, Math.PI / 2, { len: box.h + 200, w: 5 });
    K.camOut(2);
    yield* K.go(P.x, FLOOR, 0.12, { ease: G.ease.inQuad });
    F.land(P.x, FLOOR, 1); G.audio.play('slam');
    yield* wait(0.25);
    K.fling(halves[0], 230, -230, 2.2); K.fling(halves[1], -230, -230, -2.2);
    K.end(ex, ey);
    yield* flick();
    yield* wait(0.5);
  };

  // ---- the Magus: UNWRITTEN. Its staff hand goes first, then an X through what is left: four pieces that slide apart.
  V.mage = function* (H, c, box) {
    const dir = P.facing, x = box.cx, top = box.t + box.h * 0.3;
    yield* K.toFloor();
    yield* K.go(K.clampX(x - dir * 90), FLOOR, 0.12);
    K.cam(x, box.cy, 0.35, 2.4);
    // one: the top of it, off
    yield* K.swing(dir, false, 0.16);
    const up = K.cut(x, top, -0.12 * dir, { len: box.w + 160, soft: true })[0];
    yield* K.move(up, dir * 10, -8, 0.12);
    yield* wait(0.3);
    // two, three: the X, from either side of it
    P.atk = K.swingPose(dir, true); K.blink(K.clampX(x + dir * 90), FLOOR - 60, -dir);
    K.cut(x, box.cy + 10, dir > 0 ? 0.9 : Math.PI - 0.9, { len: box.h + 260, pitch: 1.1 }); F.stop(0.05);
    yield* wait(0.1);
    P.atk = K.swingPose(-dir, true); K.blink(K.clampX(x - dir * 90), FLOOR - 60, dir);
    K.cut(x, box.cy + 10, dir > 0 ? Math.PI - 0.9 : 0.9, { len: box.h + 260, pitch: 1.2 }); F.stop(0.05);
    yield* K.toFloor(0.1);
    yield* wait(0.5);
    // the last word: the pieces go their four ways
    K.camOut(3);
    K.fling(up, dir * 220, -420, dir * 5);
    for (const p of K.where((px, py) => py < box.cy - 6).filter((p) => !up.includes(p))) K.fling([p], 0, -260, rnd(-2, 2));
    for (const p of K.where((px) => px < x - 14)) K.fling([p], -230, -80, -2);
    for (const p of K.where((px) => px > x + 14)) K.fling([p], 230, -80, 2);
    K.drop(K.all());
    K.end(x, box.cy);
    yield* flick();
    yield* wait(0.5);
  };

  // ---- the Veil: OUTPACED. She is gone. Five cuts arrive one after another with nobody making them; then she is
  // behind it, and only when she flicks the blade clean does it come apart.
  V.assassin = function* (H, c, box) {
    const dir = P.facing, x = box.cx, y = box.cy;
    yield* K.toFloor();
    K.cam(x, y, 0.3, 2);
    P.atk = K.swingPose(dir, true, 0.02); F.glint(P.x + dir * 38, P.y - 34, 26, H.hot, 0.26); G.audio.play('glint');
    yield* wait(0.35);
    P.vanish = true; G.audio.play('whoosh');
    const angs = [0.5, -0.7, 2.2, 1.35, 0.05];
    for (let i = 0; i < angs.length; i++) {
      yield* wait(0.11);
      K.cut(x + rnd(-box.w * 0.2, box.w * 0.2), y + rnd(-box.h * 0.25, box.h * 0.25), angs[i], { quiet: true });
      F.cut(x, y, angs[i], box.h + 260, 2, GOLD, H.hot, 0.9); G.audio.play('slash', { pitch: 1 + i * 0.07 }); F.shake(3);
    }
    yield* wait(0.2);
    // behind it, her back turned
    P.vanish = false; K.blink(K.clampX(x + dir * (box.w / 2 + 120)), FLOOR, dir); P.atk = K.swingPose(dir, true, 0.2);
    F.land(P.x, FLOOR, 0.6);
    yield* wait(0.7);
    K.camOut(3);
    P.atk = null; const r = P.recov = { kind: 'fin', t: 0, dur: 0.4, at: 0.2 }; G.audio.play('glint');
    K.reveal(); K.blast(K.all(), x, y + 40, 260, 180);
    K.end(x, y);
    while (r.t < r.dur) r.t += yield;
    yield* wait(0.6);
  };

  // ---- the Knight: UNHORSED. A rising cut lifts it off the floor; three more keep it in the air; the lance comes
  // down through all of it and nails it there.
  V.knight = function* (H, c, box) {
    const dir = P.facing, x = box.cx;
    yield* K.toFloor();
    yield* K.go(K.clampX(x - dir * 80), FLOOR, 0.12);
    yield* K.swing(dir, true, 0.2, 'up');
    F.hit(x, box.b - 20, -Math.PI / 2, { heavy: true, col: H.col, hot: H.hot }); F.stop(0.08); F.shake(9); G.audio.play('hitHeavy');
    yield* K.move(K.all(), 0, -210, 0.28, G.ease.outCubic, dir * 0.25);
    K.cam(x, box.cy - 210, 0.3, 3);
    for (let i = 0; i < 3; i++) {
      const f = i % 2 ? dir : -dir;
      P.atk = K.swingPose(f, true); K.blink(K.clampX(x - f * 70), box.cy - 190 + i * 14, f);
      K.cut(x, box.cy - 210 + (i - 1) * box.h * 0.22, (i - 1) * 0.5 + (f > 0 ? 0 : Math.PI), { len: box.w + 220, pitch: 1 + i * 0.1 });
      F.stop(0.04);
      yield* K.move(K.all(), f * 14, -26, 0.16);
    }
    // up, over it, and the lance down through the lot
    yield* K.go(x, box.t - 330, 0.16, { ease: G.ease.outCubic });
    yield* wait(0.22);
    K.camOut(3);
    F.cut(x, (box.t - 330 + FLOOR) / 2, Math.PI / 2, FLOOR - box.t + 330, 5, GOLD, H.hot, 0.5); G.audio.play('arrowHeavy');
    K.fling(K.all(), 0, 1500, 0);
    yield* wait(0.1);
    K.line(x, FLOOR - 250, x, FLOOR + 6, { w: 5, head: true });
    F.thud(x, FLOOR, 1.8, { col: H.col }); G.audio.play('slam');
    K.end(x, FLOOR - 60, { shake: 26 });
    yield* K.go(K.clampX(x - dir * 150), FLOOR, 0.3, { arc: 60, ease: (k) => k });
    F.land(P.x, FLOOR, 0.6);
    yield* flick();
    yield* wait(0.4);
  };

  // ---- the Wolf: SPITTED. The lance goes in at the jaw and out at the tail; she follows it through, and the cut she
  // leaves runs the whole length of it. The top half slides off the bottom.
  V.wolf = function* (H, c, box) {
    const dir = P.facing, y = box.cy + 4;
    yield* K.toFloor();
    const near = dir > 0 ? box.l : box.r, far = dir > 0 ? box.r : box.l;
    yield* K.go(K.clampX(near - dir * 170), FLOOR, 0.14);
    K.cam(box.cx, y, 0.25, 2);
    const lance = yield* throwLance(H, near + dir * 10, y, { through: box.w + 40, level: true });
    yield* K.rattle(K.all(), 5, 0.4);
    yield* wait(0.3);
    // through it, along the lance
    P.atk = K.swingPose(dir, true); P.vanish = true;
    lance.life = lance.t + 0.14; // (she takes it with her)
    const top = K.cut(box.cx, y, dir > 0 ? 0.04 : Math.PI - 0.04, { len: box.w + 320, w: 4 })[dir > 0 ? 0 : 1];
    F.stop(0.1);
    K.blink(K.clampX(far + dir * 130), FLOOR, dir); P.vanish = false; P.atk = K.swingPose(dir, true, 0.2);
    F.land(P.x, FLOOR, 0.8);
    yield* wait(0.6);
    // it slides
    K.camOut(2.4);
    G.audio.play('sheath');
    yield* K.move(top, -dir * box.w * 0.45, 8, 0.9, G.ease.inQuad, -dir * 0.06);
    K.fling(top, -dir * 120, 0, -dir * 1.2);
    K.end(box.cx, y, { stop: 0.08 });
    yield* flick();
    yield* wait(0.6);
  };

  // ---- the Leviathan: SCALE BY SCALE. She runs its length. A cut every few paces; when she lands at its far end and
  // turns the blade over, the slices fall like a deck of cards, one after another.
  V.leviathan = function* (H, c, box) {
    const dir = P.facing, n = 6, near = dir > 0 ? box.l : box.r;
    yield* K.toFloor();
    yield* K.go(K.clampX(near - dir * 60), FLOOR, 0.12);
    K.cam(box.cx, box.cy, 0.12, 2);
    const xs = [];
    for (let i = 1; i <= n; i++) {
      const x = near + dir * box.w * i / (n + 1);
      xs.push(x);
      P.atk = K.swingPose(dir, i % 2 === 0, 0.1);
      yield* K.go(K.clampX(x), Math.max(box.t - 10, FLOOR - 200), 0.09, { atk: K.swingPose(dir, true) });
      K.cut(x, box.cy, Math.PI / 2 + dir * 0.22, { len: box.h + 200, soft: true, pitch: 0.9 + i * 0.06, quiet: false });
    }
    yield* K.go(K.clampX(near + dir * (box.w + 110)), FLOOR, 0.18, { arc: 50, ease: (k) => k });
    F.land(P.x, FLOOR, 0.9); P.atk = K.swingPose(dir, true, 0.2);
    yield* wait(0.7);
    K.camOut(2.4);
    P.atk = null; const r = P.recov = { kind: 'fin', t: 0, dur: 0.4, at: 0.2 }; G.audio.play('glint');
    // they fall in turn, from the far end back
    for (let i = n; i >= 0; i--) {
      const lo = i === 0 ? -1e9 : Math.min(xs[i - 1], xs[i - 1]), hi = i === n ? 1e9 : xs[i];
      const a = Math.min(i === 0 ? -1e9 : xs[i - 1], i === n ? 1e9 : xs[i]), b = Math.max(i === 0 ? -1e9 : xs[i - 1], i === n ? 1e9 : xs[i]);
      const slab = K.where((px) => px > Math.min(a, b) && px < Math.max(a, b));
      K.fling(slab, dir * 40, -120, dir * 1.6);
      G.audio.play('hit', { pitch: 0.8 + (n - i) * 0.07 }); F.shake(5);
      let e = 0;
      while (e < 0.09) { const dt = yield; e += dt; r.t = Math.min(r.dur, r.t + dt * 0.5); }
      void lo; void hi;
    }
    K.drop(K.all());
    K.end(box.cx, box.cy, { stop: 0.1 });
    while (r.t < r.dur) r.t += yield;
    yield* wait(0.6);
  };

  // ---- Kairo: THE LAST BOUT. No tricks for him. One thrust, held; she takes the blade back, and bows; and then one
  // cut from shoulder to hip, and the two halves part along it.
  V.kairo = function* (H, c, box) {
    const dir = P.facing, x = box.cx, y = box.cy;
    yield* K.toFloor();
    yield* K.go(K.clampX(x - dir * 96), FLOOR, 0.16);
    K.cam(x - dir * 30, y, 0.5, 2.4);
    yield* K.swing(dir, true, 0.18);
    F.hit(x, y, dir > 0 ? 0 : Math.PI, { heavy: true, col: GOLD, hot: H.hot }); F.stop(0.14); F.shake(8); G.audio.play('hitHeavy');
    const stuck = K.line(P.x + dir * 20, P.y - 34, x + dir * 30, y, { w: 3 });
    yield* K.rattle(K.all(), 2, 0.2);
    yield* wait(0.7); // (the quiet)
    stuck.life = 0.01; G.audio.play('sheath'); P.atk = null;
    yield* wait(0.35);
    P.squash = -0.2; // the bow
    yield* wait(0.5);
    P.squash = 0;
    yield* K.swing(dir, true, 0.16);
    const ang = dir > 0 ? 0.75 : Math.PI - 0.75, parts = K.cut(x, y, ang, { len: box.h + 240, w: 4 });
    F.stop(0.12);
    yield* wait(0.5);
    K.camOut(3);
    const upper = parts[0].concat(parts[1]).filter((p) => K.at(p)[1] < y);
    yield* K.move(upper, Math.cos(ang) * 60, Math.abs(Math.sin(ang)) * 60, 0.7, G.ease.inQuad);
    K.fling(upper, dir * 60, 0, dir * 1.4); K.drop(K.all());
    K.end(x, y, { stop: 0.06, shake: 12 });
    yield* flick();
    yield* wait(0.6);
  };
})();
