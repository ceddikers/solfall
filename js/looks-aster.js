// Solfall - Aster's costumes as whole skins (v3.5): Oni Breaker, Steel Frame, Ascendant.
// What each name is for, and the rules they keep, are in looks.js. Her maul's head is at len along the haft, about
// 13 to each side of it. What is read on it (Heat) is drawn over it, by player.js.
'use strict';
(function () {
  const LK = G.looks, { path, line, glow, solid, outline, along, mid, hash, rnd, L } = LK;
  const SHY = -39, TAU = Math.PI * 2, GOLD = LK.GOLD;
  const out3 = (k) => G.ease.outCubic(G.clamp(k, 0, 1));
  const seg = (u, a, b) => { const x = G.clamp((u - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const off = (pts, dx, dy) => pts.map((v, i) => (i % 2 ? v + dy : v + dx));
  const inView = (x, y) => x > G.cam.x - 200 && x < G.cam.x + G.W + 200 && y > -400;
  // a jagged crack from (x, y) along ang, as a list for line()
  function crack(x, y, ang, len, seed, n) {
    const o = [x, y];
    for (let i = 1; i <= n; i++) { const q = i / n, j = (hash(seed + i) - 0.5) * len * 0.22; o.push(x + Math.cos(ang) * len * q - Math.sin(ang) * j, y + Math.sin(ang) * len * q + Math.cos(ang) * j); }
    return o;
  }

  // ================================================================== Oni Breaker
  {
    const FIRE = '255,112,60', HOT = '255,206,140', COAL = '#1c0a08', LACQ = '#7a1d10', RED = '#a83220', IRON = '#2a2022', ROPE = '#b59a6a', BONE = '#b8a88e';
    // a tongue of flame: its foot at (x, y), up along ang
    const tongue = (x, y, len, w, ang, bend) => {
      const p = new Path2D(), c = Math.cos(ang), s = Math.sin(ang), at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
      p.moveTo(...at(0, -w)); p.quadraticCurveTo(...at(len * 0.5, -w * 1.1 + bend), ...at(len, bend * 1.6)); p.quadraticCurveTo(...at(len * 0.42, w * 0.5 + bend * 0.4), ...at(0, w)); p.closePath();
      return p;
    };
    LK.add('oni', {
      // a slab of cooling iron, still alight along its outer edge
      band(ctx, pts, o) {
        const s = o.flip ? -1 : 1, two = o.kind === 'slit' || o.kind === 'thrust' || o.kind === 'streak', n = two ? 12 : o.heavy ? 13 : 9;
        const fl = new Path2D();
        for (const sd of two ? [1, -1] : [s]) for (let i = 0; i < n; i++) {
          const p = along(pts, (i + 0.6) / n), flick = 0.75 + 0.25 * Math.sin(G.t * 24 + i * 1.9 + o.seed), len = p.w * 1.02 * flick;
          fl.addPath(tongue(p.x, p.y, len, Math.min(6, p.w * 0.4), Math.atan2(p.ny * sd - p.ty * 0.9, p.nx * sd - p.tx * 0.9), 0));
        }
        solid(ctx, fl, '#d2502a', o.a, null);
        const rough = (q, i) => 0.45 + 0.28 * hash(o.seed + i * 2);
        solid(ctx, path(outline(pts, two || s > 0 ? rough : () => 0.9, two || s < 0 ? rough : () => 0.9).all), COAL, o.a, FIRE, o.heavy ? 1.8 : 1.2);
        // the cracks in it, where the heat shows
        ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        const c = []; for (let i = 0; i <= 12; i++) { const p = along(pts, 0.1 + 0.85 * i / 12), j = (hash(o.seed + i * 5) - 0.5) * p.w * 0.7; c.push(p.x + p.nx * j, p.y + p.ny * j); }
        ctx.strokeStyle = G.rgba(HOT, o.a * (1 - 0.7 * o.k)); ctx.lineWidth = o.heavy ? 1.8 : 1.2; line(ctx, c);
      },
      outBody(ctx, h, sw, hip) {
        // a hide kilt, torn, under plates laced with cord
        solid(ctx, [-7, hip - 1, 7, hip - 1, 8.6 - sw.b * 0.3, hip + 8, 5.6 - sw.b * 0.4, hip + 6.6, 3.6 - sw.c * 0.4, hip + 11.6, 0.6 - sw.b * 0.4, hip + 7, -2.6 - sw.c * 0.5, hip + 12, -5 - sw.b * 0.4, hip + 7.4, -8.4 - sw.b * 0.4, hip + 9.6], '#4a3320', 1, '200,150,90', 0.5);
        ctx.fillStyle = '#1d100a'; for (const [x, y] of [[-5, 4], [-1.4, 6.4], [2.4, 3.6], [5.4, 5.4]]) { ctx.beginPath(); ctx.ellipse(x - sw.a * 0.2, hip + y, 1.1, 0.7, 0.4, 0, TAU); ctx.fill(); }
        solid(ctx, [-6, hip + 1, 6.2, hip + 1, 10.8, SHY + 1, 7.4, SHY - 3, -7.4, SHY - 3, -10.8, SHY + 1], '#2e0d09', 1, FIRE, 0.5);
        for (let i = 0; i < 4; i++) {
          const y = SHY - 1.6 + i * 3.7, w = 8.6 - i * 0.95;
          solid(ctx, [-1, y, w, y, w + 0.6, y + 2.2, w - 0.4, y + 3.6, -1, y + 3.6], i % 2 ? LACQ : RED, 1, '40,8,6', 0.6);
          ctx.strokeStyle = ROPE; ctx.lineWidth = 0.7; for (const x of [1, 3.4, 5.8]) line(ctx, [x, y + 2.6, x + 0.7, y + 4.6]);
        }
        // a belt of thick rope, knotted, with paper hung from it
        ctx.lineCap = 'round'; ctx.strokeStyle = '#6a5434'; ctx.lineWidth = 5.2; line(ctx, [-5.8, hip - 0.6, 6, hip - 0.8]);
        ctx.strokeStyle = ROPE; ctx.lineWidth = 1.6; for (let x = -5.8; x < 6; x += 2.4) line(ctx, [x, hip + 1.2, x + 1.6, hip - 2.4]);
        solid(ctx, [1, hip - 2.6, 4.6, hip - 2, 4.4, hip + 1.6, 0.8, hip + 1.2], ROPE, 1, '84,62,32', 0.6);
        for (const [x, s] of [[1.2, sw.b], [4.2, sw.c]]) solid(ctx, [x, hip + 1, x + 1.8, hip + 1, x + 0.8 - s * 0.3, hip + 4, x + 2.4 - s * 0.4, hip + 4.4, x + 1 - s * 0.6, hip + 8.6, x - 0.4 - s * 0.5, hip + 5.6, x + 0.6 - s * 0.3, hip + 5], '#c9bfae', 1, '110,90,70', 0.4);
      },
      pauldron(ctx, h, x, y, s, front) {
        // a lacquered shoulder that curves over and tapers, an iron horn out of it
        solid(ctx, [x - 1 * s, y - 4, x + 3.4 * s, y - 13.6, x + 4.2 * s, y - 3.6], BONE, 1, '60,30,20', 0.5);
        const R = [[-6.6, -4.4, 5, -5.4, 7.4, -1.6, -6.8, -0.4], [-7, -0.6, 7.6, -1.8, 8.2, 2, -5.6, 3], [-5.6, 2.8, 8.2, 1.8, 6.6, 6, -2, 6.4]];
        R.forEach((q, i) => solid(ctx, q.map((v, j) => (j % 2 ? y + v : x + v * s)), front ? ['#b5402a', RED, LACQ][i] : ['#5a1a10', '#4c140c', '#3e100a'][i], 1, '40,8,6', 0.7));
        ctx.strokeStyle = G.rgba(FIRE, front ? 0.9 : 0.5); ctx.lineWidth = 0.8; line(ctx, [x - 6.6 * s, y - 4.4, x + 5 * s, y - 5.4, x + 8.2 * s, y + 2, x + 6.6 * s, y + 6]);
      },
      outHead(ctx) {
        // wild hair behind; a horned half-mask over the eyes, tusks at the jaw
        const w = Math.sin(G.t * 3) * 0.6;
        solid(ctx, [-3.6, 7, -8.6, 8.4, -7.2, 4.4, -12.4, 4.4 + w, -8.6, 0.8, -14, -2 + w, -8.6, -3.4, -12.6, -8.8 + w, -6, -7.6, -7.4, -12, -1.4, -9, 2, -10, 5, -7, 3, 4], '#2a0c08', 1, FIRE, 0.5);
        ctx.fillStyle = '#100504'; ctx.fill(path([-2.6, -4, 5.6, -5, 6.8, 0, 6.2, 5, 2.6, 7.6, -2.4, 6.4]));
        solid(ctx, [-3.6, -6.8, 1, -9, 5.6, -7.6, 8.2, -3.2, 7.4, 0.6, 5.6, 0, 4.6, 2, 2.6, 0.2, -0.6, 1.8, -3.6, -1], RED, 1, '30,6,4', 0.6);
        ctx.fillStyle = LACQ; ctx.fill(path([-3.6, -6.8, 1, -9, 2, -5, 0.4, 0.8, -0.6, 1.8, -3.6, -1]));
        ctx.strokeStyle = '#2c0805'; ctx.lineWidth = 0.9; line(ctx, [1, -5.2, 4, -3.4, 7.6, -5]);
        // the horns, long and uneven
        solid(ctx, [-1.6, -8, -4.4, -14, -2.6, -21.6, -0.8, -14.6, 1.8, -9], BONE, 1, '60,30,20', 0.6);
        solid(ctx, [3, -8.8, 7, -12.4, 12.8, -18.4, 10.2, -11, 6, -7], BONE, 1, '60,30,20', 0.6);
        ctx.fillStyle = RED; ctx.fill(path([-1.8, -8, -2.4, -10.4, 0.8, -11, 1.8, -9])); ctx.fill(path([3, -8.8, 5, -10.8, 7.6, -8.8, 6, -7]));
        ctx.fillStyle = '#100504'; ctx.fill(path([1, -3.8, 3.8, -2.6, 1.6, -1.6])); ctx.fill(path([4.8, -2.6, 7.2, -3.8, 6.8, -1.6]));
        ctx.fillStyle = BONE; ctx.fill(path([2, 5.6, 2.4, 1.6, 3.6, 5.2])); ctx.fill(path([5, 5, 5.9, 1.4, 6.4, 4.4]));
        LK.eyes(ctx, { col: FIRE, hot: HOT }, 1.2, -2.6, 0.95);
      },
      tail(ctx, h, pts) {
        // a torn cape of hide, its spots still on it
        const n = pts.length, P1 = pts.map((p, i) => ({ x: p.x, y: p.y, w: L(6.5, 11, i / (n - 1)) })), o = outline(P1), e = along(P1, 1), hem = [];
        for (let i = 0; i <= 7; i++) { const s = L(11, -11, i / 7), d = i % 2 ? 4 + 6 * hash(i) : -4 * hash(i + 4); hem.push(e.x + e.nx * s + e.tx * d, e.y + e.ny * s + e.ty * d); }
        solid(ctx, path(o.up.concat(hem, o.dn)), '#4a3320', 1, '200,150,90', 0.7);
        ctx.fillStyle = '#1d100a';
        for (let i = 0; i < 9; i++) { const p = along(P1, 0.15 + 0.8 * hash(i * 3)), d = (hash(i) - 0.5) * p.w * 1.4; ctx.beginPath(); ctx.ellipse(p.x + p.nx * d, p.y + p.ny * d, 2.2, 1.3, i, 0, TAU); ctx.fill(); }
        return true;
      },
      // an iron club, thick at its end and studded all round
      maul(ctx, len, gold) {
        const c = gold ? GOLD : FIRE;
        ctx.lineCap = 'round'; ctx.strokeStyle = '#120a0a'; ctx.lineWidth = 4.4; line(ctx, [-16, 0, len - 16, 0]);
        ctx.strokeStyle = ROPE; ctx.lineWidth = 1.1; for (let x = -14; x < 3; x += 2.6) line(ctx, [x, -2, x + 1.8, 2]);
        glow(ctx, c, len + 2, 0, 24, 0.3);
        const st = new Path2D();
        for (let i = 0; i < 5; i++) { const x = len - 14 + i * 6, w = 6.2 + i * 1.3; for (const s of [-1, 1]) st.addPath(path([x - 2.2, s * (w - 1), x + 0.6, s * (w + 5), x + 2.6, s * (w - 1)])); }
        st.addPath(path([len + 13, -5, len + 18.6, -3, len + 13, -1])); st.addPath(path([len + 13, 1, len + 18.6, 3, len + 13, 5]));
        solid(ctx, st, BONE, 1, '50,26,18', 0.6);
        solid(ctx, [len - 18, -4, len - 10, -7.4, len + 9, -12.6, len + 13, -9.6, len + 14, 0, len + 13, 9.6, len + 9, 12.6, len - 10, 7.4, len - 18, 4], IRON, 1, c, 1.2);
        ctx.fillStyle = '#463639'; ctx.fill(path([len - 16, -3, len - 9, -6, len + 9, -11, len + 12, -8.6, len - 8, -2.6]));
        ctx.fillStyle = BONE; for (const [x, y] of [[-9, 2], [-2, -1.6], [5, 3.6], [9, -4.4], [0, 5.2]]) { ctx.beginPath(); ctx.arc(len + x, y, 1.7, 0, TAU); ctx.fill(); }
        ctx.strokeStyle = G.rgba(c, 0.95); ctx.lineWidth = 1; line(ctx, [len - 10, -1, len - 5, 1.6, len + 1, -0.6, len + 6, 1.4, len + 12, 0]);
      },
      gauntlet(ctx, gold) {
        const c = gold ? GOLD : FIRE;
        glow(ctx, c, 3, 0, 20, gold ? 0.6 : 0.25);
        solid(ctx, [5, -5.6, 13, -5, 7, -2.8, 14.4, -1.2, 14.4, 1, 7, 2.6, 13, 5, 5, 5.6], BONE, 1, '50,26,18', 0.5); // claws
        solid(ctx, [-6, -5.6, 2, -7.4, 7.6, -5.2, 8, 5.2, 2, 7.4, -6, 5.6], RED, 1, c, 0.9);
        ctx.fillStyle = LACQ; ctx.fill(path([-5, 0.4, 7.4, 0.8, 7.2, 4.6, 2, 6.6, -5.4, 5]));
        ctx.lineCap = 'round'; ctx.strokeStyle = ROPE; ctx.lineWidth = 1.6; for (const x of [-9.4, -7.2, -5]) line(ctx, [x, -4.6, x + 0.8, 4.6]);
        ctx.strokeStyle = G.rgba(gold ? GOLD : HOT, 1); ctx.lineWidth = 1; line(ctx, [-2, -3, 1.2, -0.4, -0.4, 1.4, 3.6, 3.4]);
      },
      knuckle(ctx, s, ready, all, c) { solid(ctx, tongue(-s, 0, s * 2.3, s * 1.15, 0, 0), ready ? '#e8783c' : '#8a3018', 1, all ? GOLD : HOT, 1.2); void c; },
      smear(ctx, x, y, f, k, seed) {
        for (let i = 0; i < 5; i++) solid(ctx, tongue(x - f * 2, y - 8 - i * 11, (26 + 26 * hash(seed + i)) * (0.5 + 0.5 * k), 4.4 * k, f > 0 ? Math.PI - 0.16 : 0.16, 0), i % 2 ? '#b53e1e' : '#5a1a10', 0.6 * k, FIRE, 0.5);
      },
      marks: {
        // Starfall: the floor round her breaks like cooling lava, and flame stands up out of it
        slam(ctx, m, q, age) {
          const k = out3(age / 0.14), a = Math.min(1, (1 - q) * 2.6), n = 9 + 2 * m.heat, fl = new Path2D();
          for (let i = 0; i < n; i++) {
            const s = (i + 0.5) / n * 2 - 1, tall = (16 + 6 * m.heat) * (0.6 + 0.6 * hash(m.seed + i)) * k * (1 - q);
            fl.addPath(tongue(m.x + s * m.R * k, m.y + 2, tall, 5, -Math.PI / 2 + s * 0.3, 2 * Math.sin(G.t * 20 + i)));
          }
          solid(ctx, fl, '#c9482a', a, HOT, 0.8);
          const r = []; for (let i = 0; i <= 14; i++) r.push(m.x + (i / 7 - 1) * m.R * k, m.y + 1 + 3 * (i % 2) * hash(m.seed + i));
          ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round';
          ctx.strokeStyle = G.rgba('28,10,8', a); ctx.lineWidth = 7; line(ctx, r); ctx.strokeStyle = G.rgba(FIRE, a); ctx.lineWidth = 2.4; line(ctx, r); ctx.strokeStyle = G.rgba(HOT, a * (1 - q)); ctx.lineWidth = 1; line(ctx, r);
        },
        // Worldbreaker: the whole floor, the same
        lava(ctx, m, q, age) {
          const g = out3(age / 0.36), a = Math.min(1, (1 - q) * 3), l = L(m.x, m.l, g), r = L(m.x, m.r, g), N = 40, up = [], dn = [], md = [];
          for (let i = 0; i <= N; i++) { const u = i / N, s = Math.pow(Math.sin(Math.PI * u), 0.6), x = L(l, r, u); up.push(x, m.y + 4 - 6 * s * hash(m.seed + i)); dn.unshift(x, m.y + 8 + 20 * s * hash(m.seed + i * 3)); md.push(x, m.y + 6 + 5 * s * (hash(m.seed + i * 7) - 0.5)); }
          solid(ctx, up.concat(dn), COAL, a, FIRE, 1.8);
          ctx.lineJoin = 'round'; ctx.strokeStyle = G.rgba('210,80,42', a); ctx.lineWidth = 5 * (1 - 0.6 * q); line(ctx, md);
          ctx.strokeStyle = G.rgba(HOT, a * (1 - q)); ctx.lineWidth = 2; line(ctx, md);
        },
        pillar(ctx, m, q) {
          const k = out3(q / 0.3), a = Math.min(1, (1 - q) * 2.2);
          for (let i = 0; i < 3; i++) solid(ctx, tongue(m.x + (i - 1) * m.w * 0.5, m.y + 4, m.h * k * (i === 1 ? 1 : 0.6) * (1 - 0.3 * q), m.w * 0.5, -Math.PI / 2, (i - 1) * 8 + 5 * Math.sin(G.t * 16 + i)), i === 1 ? '#d2502a' : '#7a2414', a, i === 1 ? HOT : FIRE, 1);
        },
      },
      ult: {
        // a giant hand rises with her, and comes down with her
        start(o) {
          const s = this.st = { x: o.x, y: o.y, hit: 0 };
          LK.scene(4, (ctx, age, m) => {
            const t = s.hit ? G.t - s.hit : 0, up = out3(age / 0.42), P = G.player;
            if (t > 0.85) { m.life = 0; return; }
            const y = s.hit ? s.y - 34 : Math.max(60, P.y - 70 - 80 * up), x = s.x, z = 1.5 + 0.5 * up;
            ctx.globalAlpha *= Math.min(1, up * 1.3) * (1 - out3((t - 0.35) / 0.5));
            ctx.translate(x, y); ctx.scale(z, z);
            // the forearm out of the dark above, then the fist, each finger by itself
            ctx.lineJoin = 'round'; ctx.lineWidth = 2; ctx.strokeStyle = G.rgba(FIRE, 0.8);
            const put = (pts, fill) => { const p = path(pts); ctx.fillStyle = fill; ctx.fill(p); ctx.stroke(p); };
            put([-40, -60, -50, -330, 52, -330, 42, -60], '#2e0f0b');
            for (let i = 0; i < 3; i++) put([-50, -82 - i * 24, 50, -90 - i * 24, 52, -76 - i * 24, -52, -68 - i * 24], i % 2 ? '#6a5434' : '#80683f');
            put([-66, -60, -44, -84, 46, -84, 68, -58, 70, -8, 50, 14, -54, 14, -72, -12], '#561a12');
            for (let i = 0; i < 4; i++) { const fx = -54 + i * 28; put([fx - 13, -34, fx + 11, -38, fx + 14, 6, fx + 9, 26, fx - 9, 26, fx - 15, 4], i % 2 ? '#6b2217' : '#792a1c'); put([fx - 7, 22, fx, 42, fx + 7, 22], '#8d7f6a'); }
            put([30, -30, 62, -24, 76, 0, 60, 14, 34, 2], '#8a3322');
          });
        },
        slam(o) { if (this.st) { this.st.hit = G.t; this.st.x = o.x; } LK.mark(this, 'lava', o.x, o.y, { l: o.l, r: o.r, life: 1.2 }); G.audio.play('lkOni'); },
        pillar(o) { LK.mark(this, 'pillar', o.x, o.y, { h: o.h, w: o.w * 1.5, life: 0.5 }); },
      },
      // at rest: she swings the club down in front of her and hefts it, twice
      fidget: (u, p, h) => {
        const e = seg(u, 0, 0.3) * (1 - seg(u, 0.72, 1));
        if (h.weapon === 'gauntlet') { const t = seg(u, 0.35, 0.45) - seg(u, 0.55, 0.65); return { fx: L(p.fx, 9 - 2.5 * t, e), fy: L(p.fy, -32, e), bx: L(p.bx, 5 + 2.5 * t, e), by: L(p.by, -32, e), ang: L(p.ang, 0.4, e) }; }
        const t = seg(u, 0.36, 0.43) - seg(u, 0.46, 0.54) + seg(u, 0.56, 0.62) - seg(u, 0.64, 0.72); return { fx: L(p.fx, 6, e), fy: L(p.fy, -28, e), ang: L(p.ang, -0.95 + 0.3 * t, e) };
      },
      fidgetFx(ctx, u) {
        const a = seg(u, 0.35, 0.5) * (1 - seg(u, 0.6, 0.75));
        if (a > 0.02) { ctx.save(); for (let i = 0; i < 3; i++) solid(ctx, tongue(7.6 + i * 1.6, -41 - 4 * i * a, 7 * a, 1.7, -0.5 - 0.3 * i, 1), '#d2502a', a, HOT, 0.4); ctx.restore(); }
      },
      // the flourish: the club whirled once overhead and planted on her shoulder, with a roar of flame
      flourish: (k) => { const a = seg(k, 0, 0.75), ang = -2.42 + a * TAU + 0.5 * seg(k, 0.75, 1); return { fx: 5 + Math.cos(ang) * 3, fy: -50 + Math.sin(ang), ang, bx: -5, by: -42 }; },
      flourishFx(ctx, k) {
        const a = seg(k, 0.6, 0.9);
        if (a > 0.02) { ctx.save(); for (let i = -2; i <= 2; i++) solid(ctx, tongue(i * 4.6, -52, (12 - 2 * Math.abs(i)) * a * (1 + 0.12 * Math.sin(G.t * 22 + i)), 2.6, -Math.PI / 2 + i * 0.22, 1), i % 2 ? '#8a2c18' : '#d2502a', 0.9 * a, HOT, 0.5); ctx.restore(); }
      },
      snd: { slash: 'lkFlame', slash3: 'lkFlame2', dash: 'lkFlame', slam: 'lkLava', flare: 'lkLava', pRush: 'lkFlame', pBlow: 'lkFlame2', ult: 'lkFlame2', swOpen: 'lkFlame2', swDuet: 'lkFlame2', flourish: 'lkFlame2' },
    });
  }

  // ================================================================== Steel Frame
  {
    const CY = '96,222,255', CHOT = '206,240,250', D0 = '#0f1722', D1 = '#22324a', D2 = '#3a526e', D3 = '#7793ab', WARN = '#c98d2e', JOIN = '74,132,164';
    const hex = (x, y, r, rot) => { const p = []; for (let i = 0; i < 6; i++) p.push(x + Math.cos(rot + i * TAU / 6) * r, y + Math.sin(rot + i * TAU / 6) * r); return p; };
    const live = () => { const P = G.player; return P && P.hero && P.hero.id === 'aster' ? G.clamp((P.heat || 0) / G.PLAYER.HEAT_MAX, 0, 1) : 0; };
    LK.add('frame', {
      // hard plates with gaps between, that lock together at the head and break off at the tail
      band(ctx, pts, o) {
        const len = Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y), n = o.kind === 'slit' || o.kind === 'streak' ? Math.round(G.clamp(len / 42, 5, 24)) : o.kind === 'ring' ? 10 : o.heavy ? 8 : 6;
        for (let i = 0; i < n; i++) {
          const u0 = i / n, u1 = (i + 0.86) / n, a = along(pts, u0), b = along(pts, u1), gone = o.kind === 'slit' && o.held ? 0 : G.clamp(o.k * 1.5 - u0, 0, 1), d = 0.12 * gone * Math.max(a.w, b.w), sk = 0.1 * Math.max(a.w, b.w);
          const P = (p, s, t) => [p.x + p.nx * p.w * s * 0.96 + p.tx * t + p.nx * d * 0.2, p.y + p.ny * p.w * s * 0.96 + p.ty * t];
          solid(ctx, [...P(a, 1, sk), ...P(b, 1, sk), ...P(b, 0, 2 * sk), ...P(b, -1, 0), ...P(a, -1, 0), ...P(a, 0, 2 * sk)], i % 2 ? D1 : D2, o.a * (1 - 0.6 * gone), CY, o.heavy ? 1.5 : 1.1);
        }
        ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'butt'; ctx.setLineDash([9, 4]);
        ctx.strokeStyle = G.rgba(CHOT, 0.9 * o.a); ctx.lineWidth = o.heavy ? 1.8 : 1.2; line(ctx, mid(pts, 0.12, 0.96, 12)); ctx.setLineDash([]);
      },
      outBack(ctx, h, sw) {
        // a pack on her back with two thrusters, burning harder as she moves
        const go = LK.faint() ? 0 : Math.min(1, Math.abs(sw.a) / 5);
        for (const [x, y, r] of [[-12, SHY + 4, 0.5], [-9, SHY + 11, 0.3]]) {
          ctx.save(); ctx.translate(x, y); ctx.rotate(r);
          const f = 5 + 9 * go + Math.sin(G.t * 40 + x) * 1.2;
          solid(ctx, [-5, -2.2, -5 - f * 0.4, -2.6, -5 - f, 0, -5 - f * 0.4, 2.6, -5, 2.2], '#3fa4c4', 0.85, CHOT, 0.6);
          solid(ctx, [6, -3.4, -2, -3.8, -6, -5, -6, 5, -2, 3.8, 6, 3.4], D1, 1, JOIN, 0.7);
          ctx.fillStyle = D3; ctx.fillRect(-1, -3.4, 1.8, 6.8);
          ctx.restore();
        }
        solid(ctx, [-9, SHY - 3, -2, SHY - 4, -2, SHY + 12, -8, SHY + 11], D0, 1, JOIN, 0.7);
      },
      outBody(ctx, h, sw, hip) {
        for (const [x0, x1, s] of [[-7, -1, sw.b], [1, 7.4, sw.a]]) solid(ctx, [x0, hip - 1, x1, hip - 1, x1 + 1 - s * 0.15, hip + 5, (x0 + x1) / 2 - s * 0.15, hip + 8.4, x0 - 0.8 - s * 0.15, hip + 5.4], D2, 1, JOIN, 0.7);
        solid(ctx, [-5, hip + 1, 5.4, hip + 1, 6.4, SHY + 9, 10.8, SHY + 1, 7.4, SHY - 3, -7.4, SHY - 3, -10.8, SHY + 1, -6.4, SHY + 9], D0, 1, JOIN, 0.6);
        solid(ctx, [0, SHY - 3, 7.4, SHY - 3, 11, SHY + 1, 8.4, SHY + 6, 3, SHY + 8.4, 0, SHY + 5], D3, 1, '20,36,52', 0.7);
        solid(ctx, [0, SHY - 3, -6.6, SHY - 3, -9.6, SHY + 1, -6, SHY + 6.4, 0, SHY + 5], D1, 1, JOIN, 0.6);
        ctx.fillStyle = WARN; ctx.fill(path([6.2, SHY - 2.4, 8, SHY - 2, 10, SHY + 0.6, 8.4, SHY + 0.8]));
        // the waist is bare machinery: rods and a ring
        ctx.strokeStyle = D3; ctx.lineWidth = 1.6; for (const x of [-2.6, 0.6, 3.8]) line(ctx, [x, SHY + 9, x * 0.8, hip - 1]);
        solid(ctx, [-6.4, hip - 2.4, 6.6, hip - 2.6, 6.2, hip + 1.6, -6, hip + 1.6], D2, 1, JOIN, 0.6);
        // the core: its shutters stand wider open with Heat
        const k = live(), r = 2.3 + 1.2 * k;
        glow(ctx, CY, 4, SHY + 2.4, 7 + 4 * k, 0.6);
        ctx.fillStyle = D0; ctx.fill(path(hex(4, SHY + 2.4, 4, 0)));
        ctx.fillStyle = G.rgba(CHOT, 1); ctx.fill(path(hex(4, SHY + 2.4, r, 0.5)));
      },
      pauldron(ctx, h, x, y, s, front) {
        // a square block, split; its two halves part with Heat, and there is light between
        const k = live() * 2.2, f = front ? D3 : D1;
        ctx.fillStyle = G.rgba(CY, front ? 0.95 : 0.5); ctx.fillRect(x - 4.6 * s, y - 2 - k * 0.5, 10 * s, 1.6 + k);
        solid(ctx, [x - 5 * s, y - 1.6 - k, x - 4 * s, y - 4.6 - k, x + 2 * s, y - 4.6 - k, x + 6 * s, y - 2.6 - k, x + 6.6 * s, y - 1 - k], f, 1, JOIN, 0.7);
        solid(ctx, [x - 5.4 * s, y - 0.4, x + 6.8 * s, y, x + 7.4 * s, y + 6, x + 4 * s, y + 9.4, x - 1 * s, y + 7.6, x - 4.6 * s, y + 8], front ? D2 : D0, 1, JOIN, 0.7);
        if (front) { ctx.fillStyle = WARN; ctx.fill(path([x + 3, y + 1.4, x + 5, y + 1.6, x + 5, y + 6, x + 3, y + 6])); ctx.strokeStyle = G.rgba(CY, 0.9); ctx.lineWidth = 0.8; line(ctx, [x - 4 * s, y - 4.6 - k, x + 2 * s, y - 4.6 - k, x + 6 * s, y - 2.6 - k]); }
      },
      outHead(ctx, h) {
        // a narrow, angular helm, one fin swept back, the visor a single bar
        solid(ctx, [-3.4, -6.4, -7, -8.6, -16, -15.6, -11.4, -8.4, -6.2, -3.4], D2, 1, JOIN, 0.7);
        solid(ctx, [1.6, -7.6, 2.4, -14.6, 4.4, -13.8, 5, -6.6], WARN, 1, '60,36,8', 0.5);
        solid(ctx, [-5.6, 5.4, -6.4, -2.4, -3.6, -7.4, 2.6, -8.6, 7, -6, 8.4, -2.6, 8, 1.4, 5, 7.6, -1.6, 7], D1, 1, JOIN, 0.7);
        ctx.fillStyle = D3; ctx.fill(path([-3.4, -7, 2.6, -8.4, 7, -6, 8, -3.6, 1, -4.2, -2, -2.4]));
        ctx.fillStyle = D2; ctx.fill(path([0.4, 1, 7.8, 0.4, 5, 7.2, 1.4, 6.4]));
        ctx.strokeStyle = D0; ctx.lineWidth = 0.8; line(ctx, [2.4, 2.4, 6.6, 2]); line(ctx, [2.6, 4.2, 5.8, 4]);
        ctx.fillStyle = D0; ctx.fill(path([-1.4, -3.6, 8.4, -3.4, 8, 0.6, -0.6, -0.2]));
        if (!LK.faint()) { glow(ctx, CY, 5, -1.8, 9, 0.85); const p = 2.2 + 4 * (0.5 + 0.5 * Math.sin(G.t * 1.6)); ctx.fillStyle = G.rgba(CY, 0.9); ctx.fill(path([0, -2.5, 8, -2.4, 7.8, -0.9, 0.3, -1.2])); ctx.fillStyle = '#fff'; ctx.fillRect(p, -2.4, 1.6, 1.4); }
        void h;
      },
      tail(ctx, h, pts) {
        // four plates hung one from the next, in place of a cape
        const P1 = pts.map((p, i) => ({ x: p.x, y: p.y, w: L(6, 10, i / (pts.length - 1)) }));
        for (let i = 3; i >= 0; i--) {
          const a = along(P1, i * 0.25), b = along(P1, i * 0.25 + 0.27), c = along(P1, i * 0.25 + 0.13);
          solid(ctx, [a.x + a.nx * a.w * 0.8, a.y + a.ny * a.w * 0.8, c.x + c.nx * c.w, c.y + c.ny * c.w, b.x + b.nx * b.w * 0.7, b.y + b.ny * b.w * 0.7, b.x - b.nx * b.w * 0.7, b.y - b.ny * b.w * 0.7, c.x - c.nx * c.w, c.y - c.ny * c.w, a.x - a.nx * a.w * 0.8, a.y - a.ny * a.w * 0.8], i % 2 ? D1 : D2, 1, CY, 0.8);
        }
        return true;
      },
      // a piston hammer: the head slides on two rods, and stands further off with Heat
      maul(ctx, len, gold) {
        const c = gold ? GOLD : CY, k = live() * 3;
        ctx.lineCap = 'butt'; ctx.strokeStyle = D0; ctx.lineWidth = 4.6; line(ctx, [-17, 0, len - 6, 0]);
        ctx.strokeStyle = D3; ctx.lineWidth = 1.8; line(ctx, [-16, -0.6, len - 8, -0.6]);
        ctx.fillStyle = WARN; for (const x of [-11, -2, 7]) ctx.fillRect(x, -2.6, 2, 5.2);
        glow(ctx, c, len + 2, 0, 24, 0.3);
        ctx.fillStyle = G.rgba(gold ? GOLD : CHOT, 1); ctx.fillRect(len - 5, -8.4, 9 + k * 0.4, 16.8);
        solid(ctx, [len - 9, -12.6, len - 1, -14, len - 1, 14, len - 9, 12.6], D1, 1, c, 1);
        solid(ctx, [len + 2 + k * 0.5, -14, len + 9 + k, -13, len + 12 + k, -8, len + 12 + k, 8, len + 9 + k, 13, len + 2 + k * 0.5, 14], D2, 1, c, 1.1);
        ctx.strokeStyle = D3; ctx.lineWidth = 2; for (const y of [-10.6, 10.6]) line(ctx, [len - 3, y, len + 4 + k, y]);
        for (const s of [-1, 1]) solid(ctx, [len - 7, s * 12.6, len - 4, s * 18, len + 5, s * 19, len + 2, s * 13.6], D3, 1, c, 0.6);
        ctx.fillStyle = G.rgba(c, 1); ctx.fill(path(hex(len + 7 + k * 0.8, 0, 3.4, 0)));
        ctx.fillStyle = D0; ctx.fill(path(hex(len + 7 + k * 0.8, 0, 1.6, 0)));
      },
      gauntlet(ctx, gold) {
        const c = gold ? GOLD : CY, k = live() * 1.6;
        glow(ctx, c, 3, 0, 20, gold ? 0.6 : 0.3);
        solid(ctx, [-10, -5, -4.6, -6, -4.6, 6, -10, 5], D1, 1, c, 0.7);
        ctx.fillStyle = G.rgba(gold ? GOLD : CHOT, 1); ctx.fillRect(-4.8, -3.6, 2 + k, 7.2);
        solid(ctx, [-3 + k, -6.4, 6 + k, -7, 9 + k, -4, 9 + k, 4, 6 + k, 7, -3 + k, 6.4], D2, 1, c, 0.9);
        ctx.fillStyle = D3; for (const y of [-5, -1.6, 1.8]) ctx.fillRect(7 + k, y, 4, 2.8);
        ctx.fillStyle = G.rgba(c, 1); ctx.fill(path(hex(2 + k, 0, 2.6, 0.5)));
      },
      knuckle(ctx, s, ready, all, c) { solid(ctx, [-s, -s, s * 0.2, -s, s * 1.2, 0, s * 0.2, s, -s, s], ready ? D3 : D1, 1, all ? GOLD : c, 1.4); ctx.fillStyle = G.rgba(all ? GOLD : CHOT, 1); ctx.fill(path([-s * 0.4, -s * 0.5, s * 0.6, 0, -s * 0.4, s * 0.5])); },
      smear(ctx, x, y, f, k, seed) {
        for (let i = 0; i < 6; i++) solid(ctx, hex(x - f * (6 + 10 * i + 6 * hash(seed + i)), y - 14 - 40 * hash(seed + i * 3), (3 + 4 * hash(seed + i * 5)) * k, 0.3 * i), i % 2 ? D2 : '#2f86a4', 0.65 * k, CY, 0.7);
      },
      marks: {
        // Starfall: plates of the floor are driven up round her, the middle ones last
        slam(ctx, m, q, age) {
          const n = 9 + 2 * m.heat, a = Math.min(1, (1 - q) * 3);
          for (let i = 0; i < n; i++) {
            const s = (i + 0.5) / n * 2 - 1, k = out3((age - Math.abs(s) * 0.08) / 0.08) * Math.min(1, (1 - q) * 3), tall = (10 + 5 * m.heat) * (0.6 + 0.6 * hash(m.seed + i)) * k, x = m.x + s * m.R, w = m.R / n * 0.82;
            if (k > 0) solid(ctx, [x - w, m.y + 3, x - w, m.y - tall * 0.7, x - w * 0.5, m.y - tall, x + w * 0.5, m.y - tall, x + w, m.y - tall * 0.7, x + w, m.y + 3], i % 2 ? D1 : D2, a, CY, 1.2);
          }
        },
        floor(ctx, m, q, age) {
          const g = out3(age / 0.36), a = Math.min(1, (1 - q) * 3), w = 46;
          for (let x = m.l; x < m.r - w * 0.5; x += w) {
            const d = Math.abs(x + w / 2 - m.x) / 660, k = G.clamp((g - d) * 6, 0, 1) * a, i = Math.round(x / w);
            if (k > 0.02) solid(ctx, hex(x + w / 2, m.y + 12 - 7 * k * hash(i), w * 0.52 * k, 0).map((v, j) => (j % 2 ? m.y + 10 + (v - m.y - 10) * 0.42 : v)), i % 2 ? D1 : D2, a, CY, 1.3);
          }
        },
        pillar(ctx, m, q) {
          // a column of plates, stacked at once and let go from the top
          const n = Math.max(3, Math.round(m.h / 38)), a = Math.min(1, (1 - q) * 2.6);
          for (let i = 0; i < n; i++) {
            const k = out3((q * 5 - i * 0.18)) * (1 - G.clamp(q * 2.2 - 1.2 + i / n, 0, 1)), y = m.y - (i + 0.5) * m.h / n;
            if (k > 0.02) solid(ctx, [m.x - m.w * 0.5 * k, y + 15, m.x - m.w * 0.62 * k, y, m.x - m.w * 0.5 * k, y - 15, m.x + m.w * 0.5 * k, y - 15, m.x + m.w * 0.62 * k, y, m.x + m.w * 0.5 * k, y + 15], i % 2 ? D1 : D2, a, CY, 1.2);
          }
        },
        vent(ctx, m, q) { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const d = 30 + 90 * out3(q) * (1 + i * 0.4); solid(ctx, hex(m.x + s * d, m.y - 20 - i * 16 - 30 * q, 9 * (1 - q) + 2, q * 4 + i), '#2f86a4', 1 - q, CHOT, 0.8); } },
      },
      ult: {
        // plates lock round the hammer, one after the next, as she rises; then the whole block is fired down
        start(o) {
          const s = this.st = { x: o.x, y: o.y, hit: 0 };
          LK.scene(4, (ctx, age, m) => {
            const t = s.hit ? G.t - s.hit : 0, P = G.player;
            if (t > 0.8) { m.life = 0; return; }
            const x = s.x, y = s.hit ? s.y - 60 : P.y - 120;
            ctx.globalAlpha *= 1 - out3((t - 0.3) / 0.5);
            ctx.translate(x, y);
            ctx.lineJoin = 'miter'; ctx.strokeStyle = G.rgba(CY, 0.9); ctx.lineWidth = 2;
            const PART = [[0, 10, [-70, -46, 70, -46, 84, -20, 84, 22, 62, 50, -62, 50, -84, 22, -84, -20]], [-150, 0, [-116, -40, -84, -52, -84, 40, -116, 28]], [150, 0, [116, -40, 84, -52, 84, 40, 116, 28]], [0, -170, [-44, -46, -34, -110, 34, -110, 44, -46]], [-90, 120, [-60, 50, -20, 50, -26, 72, -52, 72]], [90, 120, [60, 50, 20, 50, 26, 72, 52, 72]]];
            PART.forEach(([dx, dy, pts], i) => {
              const k = s.hit ? 1 : out3((age - i * 0.055) / 0.16);
              if (k <= 0) return;
              const apart = s.hit ? out3(t / 0.7) * 0.5 : 1 - k;
              const p = path(off(pts, dx * apart, dy * apart)); ctx.fillStyle = i % 2 ? D1 : D2; ctx.fill(p); ctx.stroke(p);
            });
            ctx.fillStyle = G.rgba(CY, 0.7); ctx.fill(path(hex(0, 2, 17, 0))); ctx.fillStyle = D0; ctx.fill(path(hex(0, 2, 10, 0)));
            if (!s.hit && age > 0.36) for (const sd of [-1, 1]) { ctx.fillStyle = '#3fa4c4'; ctx.fill(path([sd * 88, -30, sd * 112, -30, sd * 100, -110 - 14 * Math.sin(G.t * 60)])); }
          });
        },
        slam(o) { if (this.st) { this.st.hit = G.t; this.st.x = o.x; } LK.mark(this, 'floor', o.x, o.y, { l: o.l, r: o.r, life: 1.1 }); LK.mark(this, 'vent', o.x, o.y, { life: 0.6 }); G.audio.play('lkPiston'); },
        pillar(o) { LK.mark(this, 'pillar', o.x, o.y, { h: o.h, w: o.w * 1.6, life: 0.5 }); },
        end(o) { LK.mark(this, 'vent', o.x, o.y - 10, { life: 0.5 }); G.audio.play('lkVent'); },
      },
      // at rest: the hammer is held level and cycled, once, and a puff let out
      fidget: (u, p, h) => {
        const e = seg(u, 0, 0.25) * (1 - seg(u, 0.75, 1)), t = seg(u, 0.4, 0.46) - seg(u, 0.5, 0.62);
        if (h.weapon === 'gauntlet') return { fx: L(p.fx, 10 + 3 * t, e), fy: L(p.fy, -34, e), bx: p.bx, by: p.by, ang: L(p.ang, -1.2, e) };
        return { fx: L(p.fx, 5 + 2 * t, e), fy: L(p.fy, -28, e), ang: L(p.ang, -0.28, e) };
      },
      fidgetFx(ctx, u) {
        const t = G.clamp((u - 0.46) / 0.34, 0, 1);
        if (t > 0 && t < 1) { ctx.save(); for (let i = 0; i < 3; i++) solid(ctx, hex(-14 - 10 * t - i * 4, SHY - 2 - 8 * t * i, 3.4 * (1 - t), t * 3 + i), '#2f86a4', 1 - t, CHOT, 0.4); ctx.restore(); }
      },
      // the flourish, in three hard steps: level, upright, and locked overhead
      flourish: (k) => { const a = seg(k, 0.05, 0.2), b = seg(k, 0.35, 0.5), c = seg(k, 0.65, 0.8); return { fx: L(L(6, 8, b), 4, c), fy: L(L(-30, -34, b), -45, c), ang: L(L(L(-2.2, -0.1, a), -1.1, b), -1.57, c), bx: L(-2, 6, b), by: L(-28, -36, c) }; },
      flourishFx(ctx, k) {
        const a = seg(k, 0.8, 0.86) * (1 - seg(k, 0.94, 1));
        if (a > 0.02) { ctx.save(); for (const s of [-1, 1]) solid(ctx, [s * 10, SHY - 4, s * (14 + 16 * a), SHY - 12, s * (12 + 10 * a), SHY - 2], '#3fa4c4', 0.8 * a, CHOT, 0.5); ctx.restore(); }
      },
      snd: { slash: 'lkServo', slash3: 'lkServo2', dash: 'lkVent', slam: 'lkPiston', flare: 'lkPiston', pRush: 'lkVent', pBlow: 'lkServo2', ult: 'lkServo2', swOpen: 'lkServo2', swDuet: 'lkServo2', flourish: 'lkServo' },
    });
  }

  // ================================================================== Ascendant: a broken sun
  {
    const VIO = '226,200,255', SUN = '255,222,150', PALE = '#b3a6cc', NIGHT = '#1b1430', MIDV = '#584a80', GOLDF = '#d9b264', RIM = '176,138,62';
    // the disc on her back, in its pieces (a0, a1, r0, r1), each a little out of place
    const PIECE = [[-2.9, -1.95, 9, 17, 0], [-1.88, -0.9, 10, 18, 1], [-0.8, 0.3, 9, 16, 2], [0.5, 1.3, 10, 16, 3], [1.5, 2.6, 9, 17, 4], [2.75, 3.3, 10, 15.4, 5]];
    const arcPiece = (x, y, a0, a1, r0, r1) => { const p = new Path2D(); p.arc(x, y, r1, a0, a1); p.arc(x, y, r0, a1, a0, true); p.closePath(); return p; };
    LK.add('ascendant-aster', {
      limb: { plate: '#a397c0', hi: '#c9ac70' },
      // dark stone split along its length, with gold in the splits
      band(ctx, pts, o) {
        const rough = (u, i) => 0.78 + 0.2 * hash(o.seed + i * 3);
        solid(ctx, path(outline(pts, rough, rough).all), NIGHT, o.a, VIO, o.heavy ? 1.6 : 1.1);
        ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.strokeStyle = G.rgba('217,178,100', o.a); ctx.lineWidth = o.heavy ? 2.6 : 1.8;
        const c = []; for (let i = 0; i <= 14; i++) { const p = along(pts, 0.06 + 0.9 * i / 14), j = (hash(o.seed + i * 5) - 0.5) * p.w * 0.8; c.push(p.x + p.nx * j, p.y + p.ny * j); }
        line(ctx, c);
        ctx.lineWidth = 1.1;
        for (let i = 0; i < (o.kind === 'ring' ? 5 : 8); i++) { const p = along(pts, 0.12 + 0.8 * i / 8), s = i % 2 ? 1 : -1, e = p.w * 0.85; line(ctx, [p.x, p.y, p.x + p.nx * s * e * 0.5 + p.tx * 3, p.y + p.ny * s * e * 0.5 + p.ty * 3, p.x + p.nx * s * e, p.y + p.ny * s * e]); }
      },
      outBack(ctx, h, sw) {
        // a sun's disc, broken, its pieces drifting together and apart behind her
        ctx.save(); ctx.translate(-5 - sw.a * 0.2, SHY + 1);
        PIECE.forEach(([a0, a1, r0, r1, i]) => {
          const m = (a0 + a1) / 2, d = 2.2 + 0.9 * Math.sin(G.t * 1.4 + i * 1.7);
          solid(ctx, arcPiece(Math.cos(m) * d, Math.sin(m) * d, a0, a1, r0, r1), i % 2 ? GOLDF : '#b98f48', 1, '80,56,20', 0.6);
          const c = Math.cos(m), s = Math.sin(m), b = r1 + d;
          solid(ctx, [c * b - s * 2.4, s * b + c * 2.4, c * (b + 6.6), s * (b + 6.6), c * b + s * 2.4, s * b - c * 2.4], GOLDF, 1, '80,56,20', 0.5);
        });
        ctx.restore();
      },
      outBody(ctx, h, sw, hip) {
        for (const [x0, x1, s] of [[-7, -0.6, sw.b], [0.6, 7, sw.a]]) solid(ctx, [x0, hip - 1, x1, hip - 1, x1 + 0.4 - s * 0.2, hip + 6, (x0 + x1) / 2 - s * 0.3, hip + 10.6, x0 - 0.4 - s * 0.2, hip + 6], MIDV, 1, SUN, 0.5);
        solid(ctx, [-6, hip + 1, 6.2, hip + 1, 10.8, SHY + 1, 7.4, SHY - 3, -7.4, SHY - 3, -10.8, SHY + 1], '#3b3058', 1, VIO, 0.5);
        solid(ctx, [10.8, SHY + 1, 7.4, SHY - 3, -0.4, SHY - 3, 1.4, SHY + 6, 1, hip + 1, 6.2, hip + 1], PALE, 1, RIM, 0.6);
        ctx.strokeStyle = G.rgba('217,178,100', 1); ctx.lineWidth = 1.1; ctx.lineJoin = 'round';
        line(ctx, [4.2, SHY + 3, 6.4, SHY + 5.4, 5.2, SHY + 8, 6.4, SHY + 11]); line(ctx, [4.2, SHY + 3, 6, SHY, 9, SHY - 0.6]); line(ctx, [4.2, SHY + 3, 1.6, SHY + 5, 2.4, SHY + 9]);
        ctx.fillStyle = NIGHT; ctx.beginPath(); ctx.arc(4.2, SHY + 3, 2.6, 0, TAU); ctx.fill(); ctx.strokeStyle = G.rgba(SUN, 1); ctx.lineWidth = 0.9; ctx.stroke();
        solid(ctx, [-6.4, hip - 2.6, 6.6, hip - 2.6, 6.6, hip + 1.6, -6.4, hip + 1.6], NIGHT, 1, SUN, 0.5);
        ctx.fillStyle = GOLDF; ctx.fill(arcPiece(1.2, hip + 0.6, Math.PI, TAU, 0, 2.8));
      },
      pauldron(ctx, h, x, y, s, front) {
        // half a sun, rising off the shoulder
        for (let i = 0; i < 5; i++) { const a = Math.PI + 0.35 + i * 0.6, c = Math.cos(a), n = Math.sin(a); solid(ctx, [x + (c * 6 - n * 1.6) * s, y + 1 + n * 6 + c * 1.6, x + c * (i % 2 ? 11 : 13.6) * s, y + 1 + n * (i % 2 ? 11 : 13.6), x + (c * 6 + n * 1.6) * s, y + 1 + n * 6 - c * 1.6], front ? GOLDF : '#8f7040', 1, '80,56,20', 0.4); }
        solid(ctx, [x - 7.2 * s, y + 4, x - 7 * s, y - 1.6, x - 3 * s, y - 6, x + 3.6 * s, y - 6, x + 7.4 * s, y - 1.4, x + 7 * s, y + 5, x, y + 2.6], front ? PALE : '#4c3f70', 1, RIM, 0.7);
        ctx.strokeStyle = G.rgba('217,178,100', 1); ctx.lineWidth = 0.9; line(ctx, [x - 3 * s, y - 5, x - 1 * s, y - 1.6, x - 2.4 * s, y + 2]);
      },
      outHead(ctx, h) {
        // a great helm with a dark face, gold run into one long break, and a broken crown
        for (const [a, r] of [[-2.5, 14], [-2.05, 17.5], [-1.2, 18.5], [-0.7, 14.5]]) { const c = Math.cos(a), n = Math.sin(a); solid(ctx, [c * 8 - n * 1.7, n * 8 + c * 1.7, c * r, n * r, c * 8 + n * 1.7, n * 8 - c * 1.7], GOLDF, 1, '80,56,20', 0.5); }
        solid(ctx, [-5.6, 6, -6.4, -2, -4, -7, 1, -8.6, 5.6, -7, 7.6, -1.4, 6.6, 4.6, 3.2, 7.8, -2, 7.6], PALE, 1, RIM, 0.7);
        ctx.fillStyle = '#7c6da2'; ctx.fill(path([-5.4, 5.6, -6, -2, -4, -6.6, -1, -7.6, -2, 0, -1.4, 7.2]));
        ctx.fillStyle = '#0a0716'; ctx.fill(path([0.2, -4.6, 6.8, -3.8, 7, 0.4, 5, 5.4, 2.6, 5.8, 1.2, 1]));
        ctx.strokeStyle = G.rgba('217,178,100', 1); ctx.lineWidth = 1; ctx.lineJoin = 'round'; line(ctx, [-0.6, -8, -2, -5, 0, -2.4, -2.6, 0.6, -1.4, 4, -2.8, 7]);
        LK.eyes(ctx, h, 1.8, -1.6, 0.8);
      },
      tail(ctx, h, pts) {
        const n = pts.length, P1 = pts.map((p, i) => ({ x: p.x, y: p.y, w: L(6.5, 11, i / (n - 1)) })), o = outline(P1), e = along(P1, 1), hem = [];
        for (let i = 0; i <= 8; i++) { const s = L(11, -11, i / 8), d = i % 2 ? 7 - Math.abs(i - 4) : 1; hem.push(e.x + e.nx * s + e.tx * d, e.y + e.ny * s + e.ty * d); }
        solid(ctx, path(o.up.concat(hem, o.dn)), NIGHT, 1, SUN, 0.9);
        ctx.strokeStyle = G.rgba('217,178,100', 0.4); ctx.lineWidth = 0.6; for (const k of [0]) { const l = []; for (let i = 0; i <= 6; i++) { const p = along(P1, 0.35 + 0.65 * i / 6); l.push(p.x + p.nx * p.w * k * (i / 6), p.y + p.ny * p.w * k * (i / 6)); } line(ctx, l); }
        return true;
      },
      maul(ctx, len, gold) {
        // half a sun for a head: a dark drum, rays round its far side, gold in its breaks
        const c = gold ? GOLD : SUN;
        ctx.lineCap = 'round'; ctx.strokeStyle = NIGHT; ctx.lineWidth = 4.4; line(ctx, [-16, 0, len - 6, 0]);
        ctx.strokeStyle = PALE; ctx.lineWidth = 1.8; line(ctx, [-16, 0, len - 8, 0]);
        solid(ctx, [-20, 0, -17.4, -2.6, -14.8, 0, -17.4, 2.6], GOLDF, 1, '80,56,20', 0.5);
        glow(ctx, c, len + 2, 0, 24, 0.3);
        for (const [a, r] of [[-1.9, 18], [-1.35, 20], [-0.8, 19], [-0.27, 17], [0.27, 17], [0.8, 19], [1.35, 20], [1.9, 18]]) { const x = Math.cos(a), n = Math.sin(a); solid(ctx, [len + x * 10 - n * 2.4, n * 10 + x * 2.4, len + x * r, n * r, len + x * 10 + n * 2.4, n * 10 - x * 2.4], gold ? '#ffdc94' : GOLDF, 1, '80,56,20', 0.5); }
        solid(ctx, [len - 9, -8, len - 5, -12.4, len + 5, -12.4, len + 11, -7, len + 12, 0, len + 11, 7, len + 5, 12.4, len - 5, 12.4, len - 9, 8], NIGHT, 1, c, 1.3);
        ctx.strokeStyle = G.rgba(gold ? GOLD : '217,178,100', 1); ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
        line(ctx, [len - 5, -11, len - 1, -5, len + 2, -1, len - 1.4, 4, len + 2, 11]); line(ctx, [len + 2, -1, len + 10, 1.6]);
      },
      gauntlet(ctx, gold) {
        const c = gold ? GOLD : SUN;
        glow(ctx, c, 3, 0, 20, gold ? 0.6 : 0.25);
        for (const y of [-5, -1.7, 1.7, 5]) solid(ctx, [5.6, y - 1.6, 13.4 - Math.abs(y) * 0.4, y, 5.6, y + 1.6], gold ? '#ffdc94' : GOLDF, 1, '80,56,20', 0.4);
        solid(ctx, [-9.6, -4.8, -5, -5.8, 3, -7.2, 8, -4.6, 8, 4.6, 3, 7.2, -5, 5.8, -9.6, 4.8], NIGHT, 1, c, 0.9);
        solid(ctx, [-9.6, -4.8, -5, -5.8, -5, 5.8, -9.6, 4.8], PALE, 1, RIM, 0.6);
        ctx.strokeStyle = G.rgba(gold ? GOLD : '217,178,100', 1); ctx.lineWidth = 1.2; ctx.lineJoin = 'round'; line(ctx, [-3, -3.4, 0.6, -0.8, -1, 1.6, 4.4, 3.6]);
      },
      knuckle(ctx, s, ready, all, c) { const p = new Path2D(); p.arc(-s * 0.2, 0, s * 0.85, 0, TAU); p.addPath(path([s * 0.3, -s * 0.7, s * 1.5, 0, s * 0.3, s * 0.7])); solid(ctx, p, ready ? GOLDF : MIDV, 1, all ? GOLD : c, 1.2); ctx.fillStyle = NIGHT; ctx.beginPath(); ctx.arc(-s * 0.2, 0, s * 0.45, 0, TAU); ctx.fill(); },
      smear(ctx, x, y, f, k, seed) {
        for (let i = 0; i < 4; i++) {
          const a0 = (f > 0 ? Math.PI : 0) + (i - 1.5) * 0.62, r = 26 + 10 * (1 - k);
          solid(ctx, arcPiece(x - f * 6 * i * hash(seed + i), y - 32, a0 - 0.26, a0 + 0.26, r - 7 * k, r), i % 2 ? '#8f7040' : NIGHT, 0.65 * k, SUN, 0.8);
        }
      },
      marks: {
        // Starfall: the floor breaks, gold in every break, and shards of it stand up
        slam(ctx, m, q, age) {
          const k = out3(age / 0.14), a = Math.min(1, (1 - q) * 2.6), n = 7 + 2 * m.heat;
          for (let i = 0; i < n; i++) { const s = (i + 0.5) / n * 2 - 1, x = m.x + s * m.R * k, t = (16 + 6 * m.heat) * (0.5 + 0.7 * hash(m.seed + i)) * k * Math.min(1, (1 - q) * 2); solid(ctx, [x - 5, m.y + 2, x - 3 + s * 4, m.y - t * 0.7, x + s * t * 0.5, m.y - t, x + 4 + s * 3, m.y - t * 0.4, x + 5, m.y + 2], NIGHT, a, SUN, 1.1); }
          ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round'; ctx.strokeStyle = G.rgba('217,178,100', a); ctx.lineWidth = 2.6;
          for (const s of [-1, 1]) line(ctx, crack(m.x, m.y + 3, s > 0 ? 0 : Math.PI, m.R * k, m.seed + s, 8).map((v, i) => (i % 2 ? m.y + 3 + (v - m.y - 3) * 0.2 : v)));
        },
        breaks(ctx, m, q, age) {
          const g = out3(age / 0.36), a = Math.min(1, (1 - q) * 3);
          ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          for (let j = 0; j < 8; j++) {
            const s = j % 2 ? 1 : -1, len = (s > 0 ? m.r - m.x : m.x - m.l) * g * (j < 2 ? 1 : 0.35 + 0.5 * hash(m.seed + j)), c = crack(m.x, m.y + 3, s > 0 ? 0 : Math.PI, len, m.seed + j * 9, 12).map((v, i) => (i % 2 ? m.y + 3 + Math.abs(v - m.y - 3) * 0.24 + j * 1.2 * (i / 24) : v));
            ctx.strokeStyle = G.rgba('27,20,48', a); ctx.lineWidth = 7; line(ctx, c); ctx.strokeStyle = G.rgba('217,178,100', a); ctx.lineWidth = 2.4; line(ctx, c);
          }
        },
        pillar(ctx, m, q) {
          const k = out3(q / 0.25), a = Math.min(1, (1 - q) * 2.2), t = m.h * k * (1 - 0.25 * q);
          solid(ctx, [m.x - m.w * 0.5, m.y + 4, m.x - m.w * 0.4, m.y - t * 0.6, m.x + m.w * 0.06 * m.side, m.y - t, m.x + m.w * 0.44, m.y - t * 0.5, m.x + m.w * 0.5, m.y + 4], NIGHT, a, SUN, 1.3);
          ctx.strokeStyle = G.rgba('217,178,100', a); ctx.lineWidth = 2; line(ctx, crack(m.x, m.y, -Math.PI / 2, t * 0.92, m.seed, 7).map((v, i) => (i % 2 ? v : m.x + (v - m.x) * 0.4)));
        },
      },
      ult: {
        // the pieces of the disc draw together behind her as she rises. As she lands it is whole, and its rays go out.
        start(o) {
          const s = this.st = { x: o.x, y: o.y, hit: 0 };
          LK.scene(4, (ctx, age, m) => {
            const t = s.hit ? G.t - s.hit : 0;
            if (t > 0.95) { m.life = 0; return; }
            const k = s.hit ? 1 : 0.85 * out3(age / 0.5), y = s.y - 190, R = 150;
            ctx.globalAlpha *= Math.min(1, age * 5) * (1 - out3((t - 0.45) / 0.5));
            ctx.translate(s.x, y);
            if (s.hit) for (let i = 0; i < 20; i++) { const a = i * TAU / 20, c = Math.cos(a), n = Math.sin(a), r = R + (i % 2 ? 50 : 100) * out3(t / 0.25); ctx.fillStyle = i % 2 ? '#8f7040' : '#b98f48'; ctx.fill(path([c * R - n * 11, n * R + c * 11, c * r, n * r, c * R + n * 11, n * R - c * 11])); }
            ctx.lineWidth = 2; ctx.strokeStyle = G.rgba(SUN, 0.8);
            for (let i = 0; i < 6; i++) {
              const a0 = i * TAU / 6, a1 = a0 + TAU / 6 - 0.1 * (1 - k), a = (a0 + a1) / 2, d = 170 * (1 - k) + 6 * (s.hit ? 0 : 1);
              ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d); ctx.rotate((1 - k) * (i % 2 ? 0.7 : -0.7));
              const p = arcPiece(0, 0, a0, a1, R * 0.62, R); ctx.fillStyle = i % 2 ? '#8f7040' : '#a98243'; ctx.fill(p); ctx.stroke(p); ctx.restore();
            }
            ctx.fillStyle = '#0a0718'; ctx.beginPath(); ctx.arc(0, 0, R * 0.6, 0, TAU); ctx.fill();
          });
        },
        slam(o) { if (this.st) { this.st.hit = G.t; this.st.x = o.x; } LK.mark(this, 'breaks', o.x, o.y, { l: o.l, r: o.r, life: 1.2 }); G.audio.play('lkDisc'); },
        pillar(o) { if (inView(o.x, o.y)) LK.mark(this, 'pillar', o.x, o.y, { h: o.h, w: o.w * 1.5, side: o.side, life: 0.5 }); },
      },
      // at rest: she holds out a hand, and a piece of the disc comes round to it and goes back
      fidget: (u, p, h) => {
        const e = seg(u, 0, 0.3) * (1 - seg(u, 0.72, 1));
        if (h.weapon === 'gauntlet') return { fx: L(p.fx, 12, e), fy: L(p.fy, -36, e), bx: p.bx, by: p.by, ang: L(p.ang, -0.6, e) };
        return { fx: L(p.fx, 6, e), fy: L(p.fy, -30, e), ang: L(p.ang, -1.5, e) };
      },
      fidgetFx(ctx, u) {
        const t = G.clamp((u - 0.15) / 0.7, 0, 1);
        if (t <= 0 || t >= 1) return;
        const a = -2.6 + 2.4 * seg(t, 0, 0.45) - 2.4 * seg(t, 0.6, 1), x = Math.cos(a) * 23, y = SHY - 2 + Math.sin(a) * 19;
        ctx.save(); ctx.translate(x, y); ctx.rotate(G.t * 1.5); solid(ctx, arcPiece(-8, 0, -0.4, 0.4, 6, 12), GOLDF, Math.min(1, t * 6, (1 - t) * 6), '80,56,20', 0.5); ctx.restore();
      },
      // the flourish: the hammer raised straight up in both hands, with the sun standing whole behind it
      flourish: (k) => { const a = seg(k, 0, 0.5); return { fx: L(2, 5, a), fy: L(-28, -46, a), ang: L(-2.42, -1.57, a), bx: 4, by: -41 }; },
      flourishFx(ctx, k) {
        const a = seg(k, 0.35, 0.7);
        if (a <= 0.02) return;
        ctx.save(); ctx.globalAlpha *= a; ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = G.rgba('217,178,100', 1); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(5, -80, 23, -Math.PI / 2 - Math.PI * a, -Math.PI / 2 + Math.PI * a); ctx.stroke();
        for (let i = 0; i < 12; i++) { const b = i * TAU / 12, c = Math.cos(b), n = Math.sin(b); line(ctx, [5 + c * 26, -80 + n * 26, 5 + c * (26 + 6 * a), -80 + n * (26 + 6 * a)]); }
        ctx.restore();
      },
      snd: { slash: 'lkStone', slash3: 'lkStone2', dash: 'lkStone', slam: 'lkDisc', flare: 'lkDisc', pRush: 'lkStone', pBlow: 'lkStone2', ult: 'lkDisc', swOpen: 'lkStone2', swDuet: 'lkStone2', flourish: 'lkStone' },
    });
  }

  // ------------------------------------------------------------------ sounds, all quiet
  const A = G.audio, S = A.synth;
  A.define('lkFlame', () => S.noise({ dur: 0.2, vol: 0.06, type: 'bandpass', f0: 500, f1: 1100, q: 0.8, attack: 0.05 }));
  A.define('lkFlame2', () => { S.noise({ dur: 0.34, vol: 0.075, type: 'bandpass', f0: 420, f1: 1300, q: 0.7, attack: 0.06 }); S.tone({ type: 'triangle', f0: 98, f1: 73, dur: 0.3, vol: 0.06 }); });
  A.define('lkLava', () => { S.noise({ dur: 0.4, vol: 0.09, type: 'lowpass', f0: 620, f1: 160, q: 2, attack: 0.02 }); for (let i = 0; i < 4; i++) S.noise({ dur: 0.04, delay: 0.08 + i * 0.07, vol: 0.045, type: 'bandpass', f0: 1500 - i * 190, q: 3 }); });
  A.define('lkOni', () => { for (const d of [0, 0.16]) { S.tone({ type: 'sine', f0: 110, f1: 46, dur: 0.5, vol: 0.14, delay: d }); S.noise({ dur: 0.1, vol: 0.07, delay: d, type: 'lowpass', f0: 800, f1: 200, q: 1 }); } });
  A.define('lkServo', () => S.tone({ type: 'sawtooth', f0: 240, f1: 420, dur: 0.11, vol: 0.016, attack: 0.02 }));
  A.define('lkServo2', () => { S.tone({ type: 'sawtooth', f0: 170, f1: 380, dur: 0.17, vol: 0.02, attack: 0.02 }); S.tone({ type: 'square', f0: 900, f1: 620, dur: 0.05, vol: 0.016, delay: 0.16 }); });
  A.define('lkVent', () => S.noise({ dur: 0.3, vol: 0.05, type: 'highpass', f0: 2600, f1: 4600, q: 0.7, attack: 0.02 }));
  A.define('lkPiston', () => { S.tone({ type: 'square', f0: 120, f1: 52, dur: 0.16, vol: 0.05 }); S.noise({ dur: 0.07, vol: 0.09, type: 'bandpass', f0: 1800, f1: 700, q: 1.4 }); S.noise({ dur: 0.36, delay: 0.14, vol: 0.05, type: 'highpass', f0: 2600, f1: 5200, q: 0.7, attack: 0.03 }); });
  A.define('lkStone', () => S.noise({ dur: 0.13, vol: 0.06, type: 'lowpass', f0: 900, f1: 340, q: 2.2, attack: 0.02 }));
  A.define('lkStone2', () => { S.noise({ dur: 0.2, vol: 0.07, type: 'lowpass', f0: 980, f1: 260, q: 2.4 }); S.tone({ type: 'sine', f0: 587, dur: 0.4, vol: 0.025, attack: 0.02, delay: 0.04 }); });
  A.define('lkDisc', () => { S.noise({ dur: 0.24, vol: 0.08, type: 'lowpass', f0: 700, f1: 180, q: 2 }); for (const [f, v] of [[147, 0.07], [294, 0.045], [441, 0.03], [735, 0.014]]) S.tone({ type: 'sine', f0: f, dur: 1.2, vol: v, attack: 0.01, delay: 0.05 }); });
  Object.assign(A.vary, { lkFlame: 2, lkFlame2: 1.5, lkServo: 2, lkServo2: 1.5, lkVent: 1.5, lkStone: 2, lkStone2: 1.5 });
})();
