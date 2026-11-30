// Solfall - Lune's kills (v3.2f): one for each boss, made from kills.js. She does it from a distance, and the
// arrows stay where they went in.
'use strict';
(function () {
  const FLOOR = G.FLOOR, P = G.player, F = G.fx, rnd = G.rand, FN = G.finish, K = FN.kit, L = FN.KILLS.lune;
  const { wait } = G.seq;
  const GOLD = K.GOLD;
  // One arrow: she draws for o.draw seconds and looses at (tx, ty). It sticks in the piece there and stays.
  // o.heavy: a heavy one; o.through: how far past the point its head ends up; o.free: it sticks in nothing.
  function* shoot(H, tx, ty, o) {
    o = o || {};
    const sx = P.x, sy = P.y - 36, d = Math.hypot(tx - sx, ty - sy) || 1, dx = (tx - sx) / d, dy = (ty - sy) / d, ang = Math.atan2(dy, dx);
    if (Math.abs(dx) > 0.1) P.facing = dx > 0 ? 1 : -1;
    const cast = P.cast = { kind: 'draw', t: 0, wind: 0, dur: 9, thrown: true, dx, dy, pull: 0 };
    let e = 0;
    const draw = o.draw == null ? 0.16 : o.draw;
    while (e < draw) { e += yield; cast.pull = G.ease.outCubic(Math.min(1, e / draw)); if (o.heavy) F.light(sx + dx * 26, sy + dy * 26, 30 + 90 * cast.pull, H.col, 0.05, 0.4); }
    cast.pull = 0; cast.twang = 1;
    G.audio.play(o.heavy ? 'arrowHeavy' : 'slash', { pitch: o.pitch || 1.3 });
    F.kick(-dx * (o.heavy ? 8 : 3), -dy * (o.heavy ? 8 : 3));
    F.cut((sx + tx) / 2, (sy + ty) / 2, ang, d, o.heavy ? 4 : 2, GOLD, H.hot, o.heavy ? 0.5 : 0.25);
    F.hit(tx, ty, ang, { heavy: !!o.heavy, col: H.col, hot: H.hot });
    F.shake(o.heavy ? 9 : 3); if (o.heavy) F.stop(0.07);
    const th = o.through == null ? 14 : o.through, near = K.where((x, y) => Math.hypot(x - tx, y - ty) < 500);
    return K.line(tx - dx * (o.len || 46), ty - dy * (o.len || 46), tx + dx * th, ty + dy * th, { w: o.heavy ? 3.4 : 2.2, head: true, stick: o.free ? null : K.biggest(near) });
  }
  function* lower() { const c = P.cast; P.cast = null; P.recov = c ? { kind: 'spin', t: 0, dur: 0.4, at: 0.05, dx: c.dx, dy: c.dy } : null; const r = P.recov; if (r) while (r.t < r.dur) r.t += yield; }
  // back away from it to shooting distance
  function* back(c, dist) {
    const dir = P.facing, tx = K.clampX(c.x - dir * dist);
    G.audio.play('jump2'); P.squash = 0.2;
    yield* K.go(tx, FLOOR, 0.26, { arc: 70, ease: (k) => k });
    P.facing = dir; P.squash = -0.2; F.land(P.x, FLOOR, 0.7); G.audio.play('land');
  }

  // ---- the Warden: BULLSEYE. Three arrows round the pupil, each a little nearer. The fourth is the heavy one and
  // goes through the middle, and the eye breaks from the middle outward like a dropped plate.
  L.warden = function* (H, c, box) {
    const x = box.cx, y = box.cy, r = Math.min(box.w, box.h) * 0.3;
    yield* back({ x }, 430);
    K.cam(x, y, 0.2, 2);
    for (let i = 0; i < 3; i++) { const a = -2.4 + i * 2.1; yield* shoot(H, x + Math.cos(a) * r * (1 - i * 0.2), y + Math.sin(a) * r * (1 - i * 0.2), { draw: 0.2, pitch: 1.2 + i * 0.12 }); yield* wait(0.14); }
    yield* wait(0.3);
    G.audio.play('charge', { dur: 0.6 });
    for (let i = 0; i < 5; i++) K.cut(x + rnd(-4, 4), y + rnd(-4, 4), i / 5 * Math.PI + rnd(-0.15, 0.15), { quiet: true });
    yield* shoot(H, x, y, { draw: 0.7, heavy: true, through: 40, pitch: 0.8 });
    yield* K.rattle(K.all(), 4, 0.4);
    yield* wait(0.3);
    K.camOut(3);
    K.reveal(); K.blast(K.all(), x, y, 330, 160);
    K.end(x, y, { r: 520 });
    yield* lower();
    yield* wait(0.7);
  };

  // ---- the Magus: PINNED. Four arrows through its robe and into the air behind it: it is lifted and held there,
  // spread like a moth on a board. The fifth goes in at the crown and comes out at the hem.
  L.mage = function* (H, c, box) {
    const dir = P.facing, x = box.cx;
    yield* back({ x }, 360);
    K.cam(x, box.cy - 60, 0.25, 2);
    const all = K.all(), lift = K.move(all, dir * 50, -150, 0.5, G.ease.outCubic, dir * -0.5);
    const pins = [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]];
    for (let i = 0; i < 4; i++) {
      const w = K.at(all[0]);
      const g = shoot(H, w[0] + pins[i][0] * box.w, w[1] + pins[i][1] * box.h, { draw: 0.1, pitch: 1.2 + i * 0.1, through: 40 });
      let d = g.next(0);
      while (!d.done) { const dt = yield; lift.next(dt); d = g.next(dt); }
    }
    let d = lift.next(0);
    while (!d.done) d = lift.next(yield);
    yield* wait(0.6);
    // up, over it
    yield* lower();
    P.squash = 0.3; G.audio.play('jump2');
    const top = K.at(all[0]);
    yield* K.go(top[0], top[1] - box.h - 150, 0.3, { ease: G.ease.outCubic });
    G.audio.play('charge', { dur: 0.4 });
    const halves = K.cut(top[0], top[1], Math.PI / 2, { quiet: true });
    (yield* shoot(H, top[0], top[1], { draw: 0.45, heavy: true, through: box.h, free: true, len: box.h })).life = 0.9; // (the line of it fades: it went through)
    K.camOut(3);
    K.reveal();
    K.fling(halves[0], 200, -120, 2.4); K.fling(halves[1], -200, -120, -2.4);
    K.end(top[0], top[1], { r: 460 });
    yield* K.go(K.clampX(top[0] - dir * 160), FLOOR, 0.3, { arc: 30, ease: (k) => k });
    F.land(P.x, FLOOR, 0.7);
    yield* lower();
    yield* wait(0.5);
  };

  // ---- the Veil: NO SHADOW. One arrow, straight up, and she turns her back. It comes down as rain: a dozen lines
  // through the Veil, which stands a moment in strips before the strips lean and fall like a cut blind.
  L.assassin = function* (H, c, box) {
    const dir = P.facing, x = box.cx, n = 7;
    yield* back({ x }, 300);
    K.cam((P.x + x) / 2, FLOOR - 120, 0.2, 2);
    yield* shoot(H, P.x + dir * 30, -80, { draw: 0.5, heavy: true, free: true, pitch: 0.9 });
    yield* lower();
    P.facing = -dir; // her back to it
    yield* wait(0.8);
    K.cam(x, box.cy, 0.4, 3);
    for (let i = 1; i < n; i++) {
      const px = box.l + box.w * i / n;
      K.cut(px, box.cy, Math.PI / 2, { soft: true, len: 760, pitch: 1.5 - i * 0.05 });
      K.line(px, -40, px, FLOOR + 4, { w: 2, life: 0.5 });
      K.line(px, FLOOR - 44, px, FLOOR + 4, { w: 2.2, head: true });
      F.dust(px, FLOOR, 1, { speed: [20, 90], size: [4, 8], up: 30 });
      yield* wait(0.05);
    }
    yield* wait(0.6);
    K.camOut(3);
    let i = 0;
    for (const p of K.all().sort((a, b) => K.at(a)[0] - K.at(b)[0])) { K.fling([p], (i % 2 ? 1 : -1) * 40, -60, (i % 2 ? 1 : -1) * rnd(1.6, 3)); i++; G.audio.play('hit', { pitch: 0.8 + i * 0.06 }); yield* wait(0.06); }
    K.end(x, box.cy, { stop: 0.06, shake: 12 });
    yield* wait(0.9);
  };

  // ---- the Knight: THE GAP IN THE ARMOUR. She walks a slow half circle looking for it. One arrow, through the visor.
  // The helm comes off with the arrow in it; the rest kneels there a while, and then goes over.
  L.knight = function* (H, c, box) {
    const dir = P.facing, x = box.cx, hy = box.t + box.h * 0.2;
    yield* back({ x }, 280);
    K.cam(x - dir * 60, hy + 20, 0.5, 1.6);
    const cast = P.cast = { kind: 'draw', t: 0, wind: 0, dur: 9, thrown: true, dx: dir, dy: -0.1, pull: 0 };
    let e = 0;
    G.audio.play('charge', { dur: 1.2 });
    while (e < 1.3) { e += yield; cast.pull = Math.min(1, e / 1.1); const d = Math.hypot(x - P.x, hy - (P.y - 36)); cast.dx = (x - P.x) / d; cast.dy = (hy - (P.y - 36)) / d + Math.sin(e * 5) * 0.02 * (1 - e / 1.3); }
    const helm = K.cut(x, box.t + box.h * 0.34, -0.1 * dir, { quiet: true })[0];
    yield* shoot(H, x, hy, { draw: 0, heavy: true, through: 30, pitch: 1 });
    K.restick();
    K.reveal(helm);
    K.fling(helm, dir * 520, -380, dir * 9);
    F.stop(0.1);
    yield* wait(0.9);
    K.camOut(2.4);
    const body = K.where((px, py, p) => !helm.includes(p));
    yield* K.move(body, 0, 6, 0.5, G.ease.inOutCubic, dir * 0.12);
    yield* wait(0.4);
    yield* K.move(body, dir * 20, 10, 0.5, G.ease.inQuad, dir * 1.1);
    K.fling(body, dir * 40, 0, dir * 1.5);
    F.thud(x + dir * 40, FLOOR, 1.4, { col: H.col }); G.audio.play('slam');
    K.end(x, box.cy, { stop: 0.06, shake: 14 });
    yield* lower();
    yield* wait(0.7);
  };

  // ---- the Wolf: HUNTER'S MOON. Up and over it in one long arc, and three arrows go down into its back as she
  // passes. She lands on the far side, and when she lowers the bow the three of them burst.
  L.wolf = function* (H, c, box) {
    const dir = P.facing, x = box.cx, far = K.clampX(x + dir * (box.w / 2 + 200));
    yield* K.toFloor();
    K.cam(x, box.cy - 80, 0.15, 2);
    P.squash = 0.3; G.audio.play('jump2');
    const x0 = P.x, pts = [];
    let e = 0, shot = 0;
    const T = 0.9;
    P.onGround = false;
    while (e < T) {
      const dt = yield;
      e += dt;
      const k = Math.min(1, e / T);
      P.x = G.lerp(x0, far, k); P.y = FLOOR - Math.sin(k * Math.PI) * (box.h + 260);
      if (shot < 3 && k > 0.3 + shot * 0.17) {
        const tx = box.l + box.w * (dir > 0 ? 0.25 + shot * 0.25 : 0.75 - shot * 0.25), ty = box.cy;
        const g = shoot(H, tx, ty, { draw: 0, through: 10, pitch: 1.1 + shot * 0.15 });
        g.next(0); g.next(0);
        pts.push([tx, ty]); shot++;
      }
    }
    P.y = FLOOR; P.onGround = true; P.facing = -dir; P.squash = -0.3; F.land(P.x, FLOOR, 1); G.audio.play('land');
    yield* wait(0.8);
    K.camOut(3);
    yield* lower();
    for (let i = 0; i < pts.length; i++) {
      K.cut(pts[i][0], pts[i][1], Math.PI / 2 + rnd(-0.3, 0.3), { pitch: 0.8 + i * 0.15 });
      F.ring(pts[i][0], pts[i][1], { r0: 10, r1: 200, life: 0.4, color: H.col, width: 6 }); F.light(pts[i][0], pts[i][1], 220, H.hot, 0.2, 0.5); G.audio.play('boom');
      yield* wait(0.12);
    }
    K.blast(K.all(), x, FLOOR + 60, 380, 200);
    K.end(x, box.cy, { r: 520 });
    yield* wait(0.8);
  };

  // ---- the Leviathan: HARPOON. A heavy arrow with a line of light behind it. She hauls, and the head of the thing
  // is dragged across the floor to her feet. The second arrow is put in from an arm's length.
  L.leviathan = function* (H, c, box) {
    const dir = P.facing, hx = dir > 0 ? box.l + box.w * 0.25 : box.r - box.w * 0.25, hy = box.cy;
    yield* back({ x: hx }, 380);
    K.cam((P.x + hx) / 2, hy, 0.15, 2);
    const split = K.cut(box.cx, hy, Math.PI / 2, { quiet: true });
    const head = dir > 0 ? split[1] : split[0];
    G.audio.play('charge', { dur: 0.5 });
    yield* shoot(H, hx, hy, { draw: 0.6, heavy: true, through: 30, pitch: 0.8 });
    K.restick();
    const rope = K.line(P.x + dir * 20, P.y - 36, hx, hy, { w: 2 });
    yield* K.rattle(K.all(), 4, 0.35);
    yield* wait(0.3);
    // she hauls: three pulls
    K.reveal(head);
    const stop = P.x + dir * (box.w * 0.25 + 70);
    let hauled = 0;
    const total = stop - hx;
    for (let i = 0; i < 3; i++) {
      P.squash = -0.25; G.audio.play('whoosh'); F.shake(6);
      const step = total / 3, mv = K.move(head, step, 0, 0.26, G.ease.outCubic, -dir * 0.05);
      let d = mv.next(0);
      while (!d.done) { const dt = yield; d = mv.next(dt); hauled += 0; rope.b = [K.at(head[0])[0], hy]; if (Math.random() < 0.5) F.dust(K.at(head[0])[0], FLOOR, 1, { dir, speed: [30, 140], size: [5, 9], up: 20 }); }
      P.squash = 0;
      yield* wait(0.16);
    }
    rope.life = 0.01;
    K.cam(P.x + dir * 60, hy, 0.4, 3);
    yield* wait(0.3);
    const w = K.at(head[0]);
    const parts = K.cut(w[0], w[1], dir > 0 ? 0.05 : Math.PI - 0.05, { quiet: true });
    yield* shoot(H, w[0], w[1], { draw: 0.5, heavy: true, through: 60, pitch: 0.7 });
    K.reveal();
    K.camOut(3);
    K.fling(parts[0], dir * 80, -300, -dir * 2); K.drop(K.all());
    K.end(w[0], w[1], { r: 520 });
    yield* lower();
    yield* wait(0.8);
  };

  // ---- Kairo: CARRIED. The first arrow lifts him off his feet and carries him to the wall, and holds him there.
  // The second and third are for his sleeves. The last she does not hurry.
  L.kairo = function* (H, c, box) {
    const dir = P.facing, wall = dir > 0 ? K.right() : K.left(), all = K.all();
    yield* back({ x: box.cx }, 260);
    K.cam(box.cx, box.cy - 40, 0.2, 2);
    yield* shoot(H, box.cx, box.cy, { draw: 0.3, heavy: true, through: 26 });
    const dist = wall - dir * (box.w / 2 + 6) - box.cx;
    yield* K.move(all, dist, -120, Math.max(0.12, Math.abs(dist) / 2600), (k) => k, dir * -1.57);
    F.hit(wall, box.cy - 120, dir > 0 ? 0 : Math.PI, { heavy: true, col: H.col, hot: H.hot }); F.shake(12); F.stop(0.08); G.audio.play('boom');
    K.cam(wall - dir * 120, box.cy - 120, 0.4, 3);
    yield* wait(0.3);
    for (let i = 0; i < 2; i++) { const w = K.at(all[0]); yield* shoot(H, w[0] - dir * 4, w[1] + (i ? 34 : -34), { draw: 0.18, through: 22, pitch: 1.3 + i * 0.1 }); yield* wait(0.16); }
    yield* wait(0.5);
    G.audio.play('charge', { dur: 0.9 });
    const w = K.at(all[0]);
    const parts = K.cut(w[0], w[1], 0, { quiet: true });
    yield* shoot(H, w[0], w[1], { draw: 1.0, heavy: true, through: 30, pitch: 0.7 });
    K.restick(); K.reveal();
    F.stop(0.12);
    yield* wait(0.5);
    K.camOut(3);
    K.fling(parts[1], -dir * 30, 0, -dir * 0.8);
    K.end(w[0], w[1], { r: 420, stop: 0.06 });
    yield* lower();
    yield* wait(0.8);
  };
})();
