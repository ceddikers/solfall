// Solfall - Lune's costumes as whole skins (v3.5): Shrine Archer, Starlight Idol, Ascendant.
// What each name is for, and the rules they keep, are in looks.js. The strings of both bows, the arrow on the moonbow's
// and the light at the nock of one standing in a foe are drawn by player.js and kyudo.js as they always were: they are read.
'use strict';
(function () {
  const LK = G.looks, { path, line, glow, solid, outline, along, mid, hash, rnd, L } = LK;
  const SHY = -39, TAU = Math.PI * 2, GOLD = LK.GOLD;
  const out3 = (k) => G.ease.outCubic(G.clamp(k, 0, 1));
  const seg = (u, a, b) => { const x = G.clamp((u - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  // kneeling, what hangs lies back along the floor rather than going through it (o: what player.js gives outBack)
  const laid = (o) => (x, y) => { const over = Math.max(0, y - o.low); return [x - over * 1.1, y - over]; };
  // the moonbow's two limbs, for ctx.stroke(): the same curve as the plain one's
  const limb = (ctx, s) => { ctx.beginPath(); ctx.moveTo(2, 0); ctx.quadraticCurveTo(4, s * 9, -0.8, s * 15.4); ctx.quadraticCurveTo(-3.8, s * 19, -7.5, s * 18.2); ctx.stroke(); };
  function quiver(ctx, o, fill, edge, fletch) {
    ctx.save(); ctx.translate(-4.6, SHY + 6); ctx.rotate(-0.5 + o.qa);
    solid(ctx, [-1.7, -8, -1.9, -10.6, 1.9, -11.4, 1.7, -8], fletch, 1, edge, 0.3);
    solid(ctx, [-2.2, -8, 2.2, -8, 1.6, 7, -1.6, 7], fill, 1, edge, 0.6);
    ctx.restore();
  }
  // A yumi arrow: shaft, three vanes and a head. vane(u), head(u): lists of points, for the costume. (The plain one's size.)
  function shaft(ctx, len, u, o) {
    const w = Math.max(0.9, u * 0.26), v = Math.min(len * 0.3, 8 + u * 1.6), h = Math.max(2.2, u * 0.62);
    ctx.lineCap = 'round';
    ctx.strokeStyle = o.edge; ctx.lineWidth = w + 1.6; line(ctx, [-len, 0, -u, 0]);
    ctx.strokeStyle = o.wood; ctx.lineWidth = w; line(ctx, [-len, 0, -u, 0]);
    for (const s of [-1, 1]) solid(ctx, [-len, s * w * 0.4, -len - v * 0.16, s * h, -len + v * 0.72, s * h * 0.86, -len + v, s * w * 0.4], o.vane, 1, o.rim, 0.8);
    solid(ctx, o.head(u), o.fill, 1, o.rim, Math.max(0.8, u * 0.12));
  }
  // A vortex seen from the side: n arms, each a band wound into a dark eye. arm(ctx, pts, j)
  function vortex(ctx, R, t, a, n, arm) {
    ctx.save(); ctx.scale(0.5, 1);
    const g = ctx.createRadialGradient(0, 0, R * 0.08, 0, 0, R * 0.95);
    g.addColorStop(0, 'rgba(6,4,18,' + 0.85 * a + ')'); g.addColorStop(0.6, 'rgba(10,8,30,' + 0.42 * a + ')'); g.addColorStop(1, 'rgba(10,8,30,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 0.95, 0, TAU); ctx.fill();
    ctx.restore();
    for (let j = 0; j < n; j++) {
      const pts = [];
      for (let i = 0; i <= 12; i++) { const q = i / 12, an = j * TAU / n + t * 15 + q * 2.7, r = R * (0.96 - 0.8 * q) * a; pts.push({ x: Math.cos(an) * r * 0.5 - R * 0.3 * (1 - q), y: Math.sin(an) * r, w: R * 0.085 * Math.sin(Math.PI * Math.min(0.97, q + 0.06)) * a }); }
      arm(ctx, pts, j);
    }
  }
  // what stands in a foe: a short shaft and its fletching. (x, y): its point, (nx, ny): its nock
  function stuck(ctx, x, y, nx, ny, ang, a, heavy, wood, vane, rim) {
    const c = Math.cos(ang), s = Math.sin(ang);
    ctx.lineCap = 'round'; ctx.strokeStyle = G.rgba(rim, a); ctx.lineWidth = heavy ? 4 : 3; line(ctx, [x, y, nx, ny]);
    ctx.globalAlpha *= a; ctx.strokeStyle = wood; ctx.lineWidth = heavy ? 2.4 : 1.6; line(ctx, [x, y, nx, ny]); ctx.globalAlpha /= Math.max(a, 1e-4);
    solid(ctx, [nx, ny, nx - c * 6 - s * 4, ny - s * 6 + c * 4, nx + c * 3, ny + s * 3, nx - c * 6 + s * 4, ny - s * 6 - c * 4], vane, a, rim, 0.6);
  }
  // an arrow in flight: streak behind, then the arrow. draw(ctx, len, w): its head and shaft, point at (0, 0)
  function flight(T, ctx, x, y, tx, ty, k, heavy, draw) {
    const len = Math.max(16, Math.hypot(x - tx, y - ty)), w = heavy ? 1.5 : 1, pts = [];
    for (let i = 0; i <= 7; i++) pts.push({ x: -len * (1 - i / 7), y: 0, w: (heavy ? 5 : 3.2) * Math.sin(Math.PI * (0.06 + 0.8 * i / 7)) });
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(y - ty, x - tx));
    T.band(ctx, pts, { a: k * 0.85, k: 0, seed: 5, kind: 'streak', heavy });
    draw(ctx, len, w, k);
    ctx.restore();
  }

  // ================================================================== Shrine Archer
  {
    const RED = '255,110,130', FOX = '130,196,255', FHOT = '214,238,255', CLOTH = '#b9b2b4', SHADE = '#857d88', HAK = '#8c1c2a', HAK2 = '#64121e', WOOD = '#7d2a26', PAPER = '#c4beb2', INKY = '150,30,44';
    // a flame that floats: round at its foot, thin at its tip, which lies along ang
    const fire = (x, y, r, ang, bend) => {
      const p = new Path2D(), c = Math.cos(ang), s = Math.sin(ang), at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
      p.moveTo(...at(-r * 0.8, 0)); p.bezierCurveTo(...at(-r * 0.7, -r), ...at(r * 0.5, -r * 1.1), ...at(r * 2.1, bend)); p.bezierCurveTo(...at(r * 0.7, r * 0.1), ...at(r * 0.4, r * 1.1), ...at(-r * 0.8, 0));
      return p;
    };
    const foxfire = (ctx, x, y, r, ang, a, b) => { solid(ctx, fire(x, y, r, ang, b || 0), '#2f6aa8', a, FOX, 0.9); ctx.save(); ctx.globalAlpha *= Math.min(1, a); ctx.fillStyle = G.rgba(FHOT, 0.9); ctx.fill(fire(x, y, r * 0.45, ang, (b || 0) * 0.4)); ctx.restore(); };
    // a strip of paper with a mark brushed on it, hung from (x, y)
    function charm(ctx, x, y, w, h, rot, a, burn) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      const b = h * (1 - (burn || 0));
      if (b > 0.5) {
        solid(ctx, [-w / 2, 0, w / 2, 0, w / 2, b, -w / 2, b], PAPER, a, INKY, 0.5);
        ctx.strokeStyle = G.rgba(INKY, a); ctx.lineWidth = w * 0.16; if (b > h * 0.5) { line(ctx, [-w * 0.2, h * 0.2, w * 0.2, h * 0.2]); line(ctx, [0, h * 0.14, 0, Math.min(b, h * 0.84)]); if (b > h * 0.66) line(ctx, [-w * 0.24, h * 0.5, w * 0.24, h * 0.56]); }
      }
      if (burn > 0 && burn < 1) foxfire(ctx, 0, b, w * 0.6, -Math.PI / 2 + 0.2 * Math.sin(G.t * 20), a, 0);
      ctx.restore();
    }
    // a folded paper streamer
    const zig = (ctx, x, y, s, sway, a) => solid(ctx, [x - s, y, x + s * 0.4, y, x - s * 0.2 + sway * 0.4, y + s * 1.6, x + s * 1.2 + sway * 0.4, y + s * 1.7, x + s * 0.4 + sway * 0.8, y + s * 3.4, x + s * 1.6 + sway, y + s * 3.6, x + s * 0.2 + sway, y + s * 5.6, x - s * 0.6 + sway * 0.8, y + s * 3.9, x - s * 1.2 + sway * 0.5, y + s * 2.1], PAPER, a == null ? 1 : a, INKY, 0.35);
    // a fox of fire at a run, its nose at (0, 0), drawn back along -x, about L long. t: its stride
    function fox(ctx, Ln, t, a) {
      const z = Ln / 100, g = Math.sin(t), q = (v) => v.map((n) => n * z);
      const tail = (o, l) => solid(ctx, q([-58, -4, -74, -18 + o, -98 - l, -22 + o * 2, -118 - l, -8 + o * 2.6, -96 - l, -10 + o * 1.5, -74, 2 + o * 0.4]), '#27598f', a, FOX, 1.2);
      tail(-6 + 5 * Math.sin(t * 0.7), 0); tail(10 + 5 * Math.sin(t * 0.7 + 1), -12);
      for (const [x, o] of [[-22, g], [-28, -g], [-56, -g], [-61, g]]) solid(ctx, q([x - 4, 2, x + 5, 2, x + 3 + 12 * o, 15, x + 9 + 20 * o, 25, x + 3 + 19 * o, 26, x - 3 + 10 * o, 16]), '#214b7a', a, FOX, 1);
      solid(ctx, q([0, 0, -9, -8, -12, -20, -18, -9, -22, -19, -27, -8, -44, -9 - 2 * g, -60, -8, -66, 2, -56, 7, -40, 4 + 2 * g, -24, 8, -12, 4]), '#34699f', a, FHOT, 1.3);
      ctx.fillStyle = G.rgba(INKY, a); ctx.fill(path(q([-8, -5, -13, -7, -11, -3.6])));
    }
    const T = LK.add('shrine', {
      limb: { mid: '#a39ca8' },
      // a ribbon of fox-fire: red at its heart, blue tongues lifting off it
      band(ctx, pts, o) {
        const s = o.flip ? -1 : 1, two = o.kind !== 'cut' && o.kind !== 'wave', n = o.kind === 'streak' ? 3 : o.kind === 'slit' ? 10 : 8;
        solid(ctx, path(outline(pts, (u) => 0.6 + 0.25 * Math.sin(u * 13 + G.t * 16), (u) => 0.6 + 0.25 * Math.sin(u * 11 - G.t * 14)).all), '#2f6aa8', o.a, FOX, 1.1);
        if (o.kind !== 'streak') for (let i = 0; i < n; i++) { const p = along(pts, (i + 0.5) / n), sd = two && i % 2 ? -1 : 1, r = Math.min(5, p.w * 0.36); if (r > 0.8) solid(ctx, fire(p.x + p.nx * s * sd * p.w * 0.3, p.y + p.ny * s * sd * p.w * 0.3, r, Math.atan2(p.ny * s * sd - p.ty * 1.3, p.nx * s * sd - p.tx * 1.3), 0), '#24578c', o.a, FOX, 0.7); }
        solid(ctx, path(outline(pts, () => 0.26, () => 0.26).all), '#a52c40', o.a, FHOT, 0.6);
      },
      outBack(ctx, h, sw, hip, o) {
        const lay = laid(o), k = o.len;
        quiver(ctx, o, HAK2, '230,180,170', PAPER);
        // the back panels of her split skirt, and the streamers tied over them
        solid(ctx, [-4.4, hip - 2, 1.4, hip - 2].concat(lay(1 - sw.b * 0.6 * k, hip + 17 * k), lay(-3 - sw.b * 0.8 * k, hip + 15 * k), lay(-5.4 - sw.c * k, hip + 19.6 * k), lay(-10 - sw.c * 1.1 * k, hip + 16 * k)), HAK2, 1, RED, 0.5);
        ctx.strokeStyle = 'rgba(30,4,10,0.6)'; ctx.lineWidth = 0.6; line(ctx, [-2.4, hip].concat(lay(-5 - sw.c * 0.8 * k, hip + 15 * k)));
        if (o.low > 50) { ctx.save(); zig(ctx, -6, hip - 1, 1.5, -sw.c * 0.8, 1); ctx.restore(); }
      },
      outBody(ctx, h, sw, hip) {
        // a split skirt, pleated, tied high; a white robe crossed over
        solid(ctx, [-4.4, hip - 3, 4.4, hip - 3, 6.4 - sw.b * 0.3, hip + 6, 5.6 - sw.b * 0.4, hip + 13, 0.8 - sw.b * 0.4, hip + 11.4, -1 - sw.b * 0.5, hip + 13.4, -6 - sw.b * 0.6, hip + 11.6], HAK, 1, RED, 0.5);
        ctx.strokeStyle = 'rgba(40,4,12,0.7)'; ctx.lineWidth = 0.6; for (const x of [-2.6, 0.4, 2.8]) line(ctx, [x, hip - 2, x * 1.5 - sw.b * 0.4, hip + 11]);
        solid(ctx, [-3.6, hip - 2, 3.8, hip - 2, 5.2, SHY + 1, 3, SHY - 2.6, -3.8, SHY - 2.2, -4.8, SHY + 2], CLOTH, 1, '130,90,100', 0.5);
        ctx.fillStyle = SHADE; ctx.fill(path([-3.4, hip - 2.4, -0.6, hip - 2.4, -1.4, SHY + 2, -3.8, SHY - 1.8, -4.6, SHY + 2]));
        ctx.lineCap = 'round'; ctx.strokeStyle = '#a52c40'; ctx.lineWidth = 1.2; line(ctx, [2.4, SHY - 2.2, 0.4, SHY + 4, -2.6, hip - 4]); line(ctx, [0, SHY - 2, 1.6, SHY + 2.6]);
        solid(ctx, [-4.2, hip - 4, 4.2, hip - 4.4, 4.4, hip - 1.2, -4.2, hip - 1], HAK2, 1, RED, 0.4);
        solid(ctx, [2, hip - 3.6, 5.8, hip - 5.4, 5, hip - 2.6, 6, hip - 0.4], '#a52c40', 1, RED, 0.4);
        solid(ctx, [2.2, hip - 2, 3.6, hip - 2, 4.6 - sw.c * 0.5, hip + 7, 3 - sw.c * 0.5, hip + 6], '#a52c40', 1, RED, 0.4);
      },
      outPlate() {},
      sleeve(ctx, h, o) {
        // wide hanging sleeves, laced in red
        const k = o.k, mx = L(k.jx, k.ex, 0.62), my = L(k.jy, k.ey, 0.62), hx = L(k.jx, k.ex, 0.4) - 2 - o.sw.b * 0.6, hy = L(k.jy, k.ey, 0.4) + (o.front ? 11 : 10);
        solid(ctx, [o.sx - 1.6, o.sy - 0.6, o.sx + 1.6, o.sy - 1, k.jx + 1, k.jy - 2, mx + 0.8, my - 1.8, mx + 1, my + 2, hx + 3.6, hy, hx - 1.4, hy + 0.6, k.jx - 2.4, k.jy + 3], o.front ? CLOTH : SHADE, 1, '130,90,100', 0.5);
        ctx.strokeStyle = '#a52c40'; ctx.lineWidth = 0.9; line(ctx, [hx + 3, hy - 1.6, hx - 1, hy - 1]);
      },
      outHead(ctx, h, mo) {
        // a crescent behind the head; black hair in a straight fringe; a fox mask worn high on the side
        const m = mo || [0, 0], bx = -3.4 + m[0], by = -6.4 + m[1] + Math.sin(G.t * 2.4) * 0.5, cr = new Path2D();
        cr.arc(bx, by, 8.2, Math.PI * 0.62, Math.PI * 1.98); cr.arc(bx + 2.6, by + 2.4, 7.4, Math.PI * 1.83, Math.PI * 0.76, true); cr.closePath();
        solid(ctx, cr, '#a52c40', 1, RED, 0.6);
        solid(ctx, [-5.8, 6.4, -7.2, -1.4, -5.2, -6.6, -0.6, -8.6, 4.6, -7, 6.8, -2.6, 5.6, -2.8, 1, -3.2, 0, 0, 0.4, 6, -2.4, 4.8, -3, 7], '#171019', 1, '120,90,120', 0.5);
        ctx.fillStyle = '#0c070d'; ctx.fill(path([0, -3.4, 5.8, -3, 6.2, -0.6, 5.6, 3, 3.2, 5.2, 0.2, 3.6]));
        solid(ctx, [0.4, 1, 6, 0.2, 5.6, 3.2, 3.2, 5.6, 0.2, 3.8], CLOTH, 1, '130,90,100', 0.35);
        ctx.fillStyle = '#a52c40'; ctx.fill(path([-5.6, 2.2, -2.6, 1.8, -2.6, 3.4, -5.6, 3.8]));
        // the mask
        ctx.save(); ctx.translate(-5.2, -5); ctx.rotate(-0.5); ctx.scale(0.82, 0.98);
        solid(ctx, [-3.6, 2.4, -4.6, -2, -4.2, -8, -1.6, -3.8, 1.6, -3.8, 4.2, -8, 4.6, -2, 3.6, 2.4, 0.8, 5.6, -0.8, 5.6], '#c8c1ba', 1, '120,40,50', 0.5);
        ctx.fillStyle = '#a52c40'; ctx.fill(path([-3.8, -6, -3.8, -3, -2.4, -3.8])); ctx.fill(path([3.8, -6, 3.8, -3, 2.4, -3.8])); ctx.fill(path([0, -3.2, 0.7, -1.2, 0, -0.2, -0.7, -1.2]));
        ctx.fillStyle = '#12080c'; ctx.fill(path([-3.2, -0.4, -1, 0.6, -2.6, 0.9])); ctx.fill(path([3.2, -0.4, 1, 0.6, 2.6, 0.9])); ctx.fill(path([-0.7, 4.2, 0.7, 4.2, 0, 5.4]));
        ctx.restore();
        LK.eyes(ctx, h, 1.1, -1.6, 0.8);
      },
      tail(ctx, h, pts) {
        // long straight black hair, bound in white paper near its root
        const n = pts.length, P1 = pts.map((p, i) => ({ x: p.x, y: p.y, w: i < 1 ? 1.6 : L(3.2, 2, i / (n - 1)) })), o = outline(P1), e = along(P1, 0.9);
        solid(ctx, path(o.up.concat([e.x, e.y], o.dn)), '#171019', 1, '120,90,120', 0.6);
        const a = along(P1, 0.2), b = along(P1, 0.34);
        solid(ctx, [a.x + a.nx * 4, a.y + a.ny * 4, b.x + b.nx * 4, b.y + b.ny * 4, b.x - b.nx * 4, b.y - b.ny * 4, a.x - a.nx * 4, a.y - a.ny * 4], PAPER, 1, INKY, 0.5);
        return true;
      },
      bow(ctx, gold) {
        for (const s of [-1, 1]) {
          ctx.strokeStyle = gold ? G.rgba(GOLD, 1) : '#d8584c'; ctx.lineWidth = 2.9; limb(ctx, s); ctx.strokeStyle = WOOD; ctx.lineWidth = 1.6; limb(ctx, s);
          ctx.strokeStyle = PAPER; ctx.lineWidth = 1.2; for (const [x, y] of [[3, 6], [2, 11]]) line(ctx, [x - 1.8, s * y, x + 1.6, s * y]);
        }
        ctx.save(); zig(ctx, -6.8, 18.4, 0.9, Math.sin(G.t * 4) * 0.8); ctx.restore();
      },
      arrow(ctx, x, y, tx, ty, k, heavy) {
        flight(T, ctx, x, y, tx, ty, k, heavy, (c, len, w) => { solid(c, [5, 0, -5, -3 * w, -3, 0, -5, 3 * w], '#c8c1ba', k, heavy ? GOLD : RED, 1); if (heavy) for (const s of [-1, 1]) foxfire(c, -len * 0.5, s * 5, 3, Math.PI + s * 0.3, k, 0); });
      },
      rooted(ctx, x, y, nx, ny, ang, a, heavy, seed, grow) {
        stuck(ctx, x, y, nx, ny, ang, a, heavy, WOOD, '#c8c1ba', heavy ? GOLD : RED);
        charm(ctx, L(x, nx, 0.6), L(y, ny, 0.6), heavy ? 7 : 5, (heavy ? 15 : 11) * grow, 0.12 * Math.sin(G.t * 3 + seed), a, 0);
      },
      yumi: {
        limbs(ctx, limbs, p, c, gold) {
          ctx.strokeStyle = gold ? G.rgba(GOLD, 1) : '#d8584c'; ctx.lineWidth = 3; limbs(); ctx.strokeStyle = WOOD; ctx.lineWidth = 1.8; limbs();
          ctx.lineCap = 'butt'; ctx.strokeStyle = PAPER; ctx.lineWidth = 1.7; for (const [x, y] of [[1.8 - p * 1.2, -35.5], [3.4 - p * 0.6, -27], [3.9 - p * 0.6, -18], [3.2, 9]]) line(ctx, [x - 2, y, x + 2, y]);
          ctx.fillStyle = '#c8c1ba'; ctx.fillRect(0.1, -3, 3, 6.4); ctx.lineCap = 'round';
          ctx.save(); zig(ctx, -5.6 - 5 * p, -47 + 3 * p, 1.2, Math.sin(G.t * 3) * 1.4 - 2); ctx.restore();
          ctx.globalCompositeOperation = 'source-over';
        },
        shaft(ctx, len, u, c) { shaft(ctx, len, u, { edge: G.rgba(c, 1), wood: WOOD, vane: '#c8c1ba', rim: c, fill: '#c8c1ba', head: (v) => [0, 0, -v * 1.4, -v * 0.62, -v * 2.2, -v * 0.3, -v * 2.7, 0, -v * 2.2, v * 0.3, -v * 1.4, v * 0.62] }); },
        vortex(ctx, R, c, hot, t, a) {
          vortex(ctx, R, t, a, 5, (x, pts, j) => { solid(x, path(outline(pts).all), j % 2 ? '#24578c' : '#8c2438', 0.9 * a, FOX, 0.9); const p = pts[1]; solid(x, fire(p.x, p.y, R * 0.07 * a, t * 15 + j * TAU / 5 - 1.6, 0), '#34699f', a, FHOT, 0.6); });
        },
      },
      smear(ctx, x, y, f, k, seed) { for (let i = 0; i < 5; i++) solid(ctx, fire(x - f * (4 + 10 * hash(seed + i)), y - 10 - 11 * i, 5.4 * k, f > 0 ? Math.PI - 0.2 : 0.2, 0), i % 2 ? '#7a2034' : '#24578c', 0.65 * k, FOX, 0.7); },
      marks: {
        // Moon Burst: the charm on each arrow burns, and fox-fire opens out of it
        bloom(ctx, m, q) {
          const k = out3(q / 0.4), a = Math.min(1, (1 - q) * 2.2), n = m.heavy ? 7 : 5;
          for (let i = 0; i < n; i++) { const b = m.seed + i * TAU / n + 1.2 * q, r = m.r * 0.62 * k; solid(ctx, fire(m.x + Math.cos(b) * r * 0.5, m.y + Math.sin(b) * r * 0.5, m.r * 0.2 * (1 - 0.4 * q), b + 0.5, 0), i % 2 ? '#8c2438' : '#2f6aa8', a, m.heavy ? GOLD : FOX, 1); }
          charm(ctx, m.x, m.y - 10, 8, 18, 0.2 * Math.sin(m.seed), a, Math.min(0.98, q * 1.6));
        },
        run(ctx, m, q) { // a fox along a beam
          const k = Math.min(1, q * 1.5), a = Math.min(1, (1 - q) * 3);
          ctx.translate(L(m.x, m.hx, k), L(m.y, m.hy, k)); ctx.rotate(m.ang); if (Math.cos(m.ang) < 0) ctx.scale(1, -1);
          fox(ctx, 74, G.t * 26 + m.seed, a);
        },
        burn(ctx, m, q) { for (let i = 0; i < 12; i++) { const b = i * TAU / 12 + 0.8 * q, r = 34 + 150 * out3(q); foxfire(ctx, m.x + Math.cos(b) * r, m.y + Math.sin(b) * r * 0.8, 12 * (1 - q) + 2, b + 0.6, Math.min(1, (1 - q) * 2), 0); } },
      },
      ult: {
        // a row of red gates stands back into the dark under a red moon; foxes of fire run out of it
        start(o) {
          const m = o.m;
          LK.scene(6, (ctx, age, me) => {
            if (G.flow.moon !== m) { if (!me.off) me.off = G.t; if (G.t - me.off > 0.3) { me.life = 0; return; } ctx.globalAlpha *= 1 - (G.t - me.off) / 0.3; }
            const x0 = m.x;
            for (let i = 0; i < 5; i++) {
              const k = out3((age - 0.07 * (4 - i)) / 0.3), d = 0.34 + 0.2 * i, W = 300 * d, H = 350 * d, y = G.FLOOR + 6 - (4 - i) * 12, top = y - H * k;
              if (k <= 0) continue;
              ctx.globalAlpha *= 1; ctx.fillStyle = ['#2c0c14', '#3a0f18', '#4a121d', '#5c1622', '#701a28'][i];
              const w = 15 * d;
              for (const s of [-1, 1]) ctx.fill(path([x0 + s * W * 0.5 - w, y, x0 + s * W * 0.46 - w, top, x0 + s * W * 0.46 + w, top, x0 + s * W * 0.5 + w, y]));
              ctx.fillRect(x0 - W * 0.55, top + 34 * d, W * 1.1, 17 * d);
              ctx.fill(path([x0 - W * 0.74, top - 24 * d, x0 - W * 0.3, top - 10 * d, x0 + W * 0.3, top - 10 * d, x0 + W * 0.74, top - 24 * d, x0 + W * 0.68, top + 8 * d, x0 - W * 0.68, top + 8 * d]));
            }
          });
        },
        moon(ctx, m, y) {
          const r = m.r, d = new Path2D(); d.arc(m.x, y, r, 0, TAU);
          ctx.fillStyle = '#7c1f30'; ctx.fill(d);
          ctx.save(); ctx.clip(d);
          ctx.fillStyle = '#92283a'; for (const [cx, cy, cr] of [[-0.35, -0.3, 0.2], [0.3, 0.1, 0.27], [-0.1, 0.45, 0.15], [0.5, -0.45, 0.11]]) { ctx.beginPath(); ctx.arc(m.x + cx * r, y + cy * r, cr * r, 0, TAU); ctx.fill(); }
          // foxes go round inside it
          for (let i = 0; i < 3; i++) { const b = G.t * 1.3 + i * TAU / 3; ctx.save(); ctx.translate(m.x + Math.cos(b) * r * 0.66, y + Math.sin(b) * r * 0.66); ctx.rotate(b + Math.PI / 2); fox(ctx, 84, G.t * 14 + i * 2, 0.9); ctx.restore(); }
          if (m.wane > 0.001) { ctx.fillStyle = 'rgb(7,5,18)'; ctx.beginPath(); ctx.arc(m.x + m.side * r * (2.05 - 1.72 * m.wane), y - r * 0.1 * m.wane, r * 1.02, 0, TAU); ctx.fill(); }
          ctx.restore();
          ctx.strokeStyle = G.rgba(RED, 0.9); ctx.lineWidth = 2.5; ctx.stroke(d);
        },
        shot(o) { LK.slit(T, o.x, o.y, o.ang, o.len, 30, { life: 0.5 }); LK.mark(T, 'run', o.sx, o.sy, { hx: o.bx, hy: o.by, ang: o.ang, life: 0.5 }); },
        beam(o) { if (o.i % 2 === 0) LK.slit(T, (o.x + o.hx) / 2, (o.y + o.hy) / 2, o.ang, o.len, 10, { life: 0.26 }); LK.mark(T, 'run', o.x, o.y, { hx: o.hx, hy: o.hy, ang: o.ang, life: 0.42 }); },
        end(o) { LK.mark(T, 'burn', o.x, o.y, { life: 0.9 }); G.audio.play('lkFoxes'); },
      },
      // at rest: she holds out a hand, and a small flame settles over it and goes
      fidget: (u, p) => { const e = seg(u, 0, 0.25) * (1 - seg(u, 0.75, 1)); return { fx: L(p.fx, 4, e), fy: L(p.fy, -27, e), bx: L(p.bx, 13, e), by: L(p.by, -36, e), ang: L(p.ang, 0.35, e) }; },
      fidgetFx(ctx, u) { const a = seg(u, 0.22, 0.4) * (1 - seg(u, 0.68, 0.85)); if (a > 0.02) { ctx.save(); foxfire(ctx, 16 + Math.sin(G.t * 3), SHY - 6 - 3 * u, 3.4 * a, -Math.PI / 2, a, Math.sin(G.t * 9)); ctx.restore(); } },
      // the flourish: the bow drawn up in a slow half-circle and held high, three flames round it
      flourish: (k) => { const a = seg(k, 0, 0.8); return { fx: L(6, 7, a), fy: L(-24, -52, a), ang: L(0.9, -0.35, a), bx: L(-4, -7, a), by: L(-24, -42, a), pull: 0 }; },
      flourishFx(ctx, k) { const a = seg(k, 0.35, 0.8); if (a > 0.02) { ctx.save(); for (let i = 0; i < 3; i++) { const b = -Math.PI / 2 + (i - 1) * 1.25 * a; foxfire(ctx, 1 + Math.cos(b) * 24, -46 + Math.sin(b) * 24, 3.6 * a, -Math.PI / 2, a, Math.sin(G.t * 9 + i)); } ctx.restore(); } },
      snd: { arrow: 'lkFox', arrowHeavy: 'lkFox2', dash: 'lkFox', kyRoll: 'lkFox', kyLoose: 'lkFox2', kyOut: 'lkFox2', moonPop: 'lkFox', moonBurst: 'lkFoxes', flare: 'lkFox2', ult: 'lkBellSmall', swOpen: 'lkFox2', swDuet: 'lkFox2', flourish: 'lkBellSmall' },
    });
  }

  // ================================================================== Starlight Idol
  {
    const PINK = '255,150,220', HOT = '255,214,240', P0 = '#3a1a42', P1 = '#6c3470', P2 = '#b2629c', P3 = '#c39ab8', CYAN = '120,214,255', BLUE = '#3f86ae', YEL = '#d1ae52';
    const star = (x, y, r, rot, n, inn) => { const p = []; n = n || 5; for (let i = 0; i < n * 2; i++) { const a = rot - Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * (inn || 0.45) : r; p.push(x + Math.cos(a) * q, y + Math.sin(a) * q); } return p; };
    const ribbon = (ctx, pts, a, front, back) => { // a flat ribbon, seen turning over along its length
      const n = pts.length - 1;
      for (let i = 0; i < n; i++) {
        const t0 = Math.cos(i * 0.9 + (pts.ph || 0)), t1 = Math.cos((i + 1) * 0.9 + (pts.ph || 0)), p = along(pts, i / n), q = along(pts, (i + 1) / n);
        solid(ctx, [p.x + p.nx * p.w * t0, p.y + p.ny * p.w * t0, q.x + q.nx * q.w * t1, q.y + q.ny * q.w * t1, q.x - q.nx * q.w * t1, q.y - q.ny * q.w * t1, p.x - p.nx * p.w * t0, p.y - p.ny * p.w * t0], t0 + t1 > 0 ? front : back, a, PINK, 0.5);
      }
    };
    const T = LK.add('idol', {
      limb: { plate: '#b5709f', hi: '#b9a4b4' },
      // a ribbon turning over as it goes, cut-out stars along it
      band(ctx, pts, o) {
        const fine = [], N = o.kind === 'streak' ? 6 : 13;
        for (let i = 0; i <= N; i++) { const p = along(pts, i / N); fine.push({ x: p.x, y: p.y, w: p.w * 0.95 }); }
        fine.ph = o.seed + G.t * 5;
        ribbon(ctx, fine, o.a, '#a3578f', '#3f7fa5');
        if (o.kind !== 'streak') for (let i = 0; i < (o.heavy ? 5 : 3); i++) { const p = along(pts, (i + 0.8) / (o.heavy ? 5.6 : 3.6)); if (p.w > 2) solid(ctx, star(p.x, p.y, Math.min(9, p.w * 0.8) * (1 - 0.4 * o.k), o.seed + i + 2 * o.k), YEL, o.a, '110,70,20', 0.7); }
      },
      outBack(ctx, h, sw, hip, o) {
        const lay = laid(o), k = o.len;
        quiver(ctx, o, P1, PINK, P3);
        // the train of the dress, in three layers
        for (const [len, x, f] of [[19, -12, P0], [15, -10, P1], [10.4, -8, '#8c4a82']]) solid(ctx, [-3.4, hip - 2, 1.6, hip - 2].concat(lay(1 - sw.b * 0.4 * k, hip + len * 0.62 * k), lay(x * 0.3 - sw.b * k, hip + len * 0.9 * k), lay(x * 0.62 - sw.c * k, hip + len * 0.84 * k), lay(x - sw.c * 1.2 * k, hip + len * k), lay(x * 0.86 - sw.b * k, hip + len * 0.5 * k)), f, 1, PINK, 0.5);
      },
      outBody(ctx, h, sw, hip) {
        // a short flared skirt in two layers over a fitted bodice
        for (const [d, w, f] of [[8.6, 8.4, P1], [5.6, 7.2, P2]]) { const p = [-3.4, hip - 2, 3.6, hip - 2, w - sw.a * 0.2, hip + d - 1]; for (let i = 1; i < 7; i++) p.push(L(w, -w, i / 7) - sw.b * 0.3, hip + d + (i % 2 ? 1.4 : -0.6)); p.push(-w - sw.b * 0.3, hip + d - 1); solid(ctx, p, f, 1, PINK, 0.5); }
        solid(ctx, [-2.9, hip - 1, 3.2, hip - 1, 5, SHY + 1.4, 3, SHY - 2.2, -3.6, SHY - 1.8, -4.4, SHY + 2], P0, 1, PINK, 0.4);
        ctx.fillStyle = P3; ctx.fill(path([4.8, SHY + 1.4, 3, SHY - 2, 0, SHY - 1.8, 1, hip - 1.4, 2.8, hip - 1.4]));
        ctx.strokeStyle = P1; ctx.lineWidth = 0.7; for (const y of [3.4, 6, 8.6]) line(ctx, [0.8, SHY + y, 3.8 - y * 0.08, SHY + y + 1]);
        solid(ctx, [1.6, SHY - 0.4, -1.6, SHY - 3, -2, SHY + 2.4], BLUE, 1, CYAN, 0.4); solid(ctx, [1.6, SHY - 0.4, 5, SHY - 2.8, 5, SHY + 2.2], BLUE, 1, CYAN, 0.4);
        ctx.fillStyle = YEL; ctx.fill(path(star(1.7, SHY - 0.3, 2, 0)));
        solid(ctx, [-3.4, hip - 3, 3.6, hip - 3.2, 3.6, hip - 0.8, -3.4, hip - 0.6], BLUE, 1, CYAN, 0.4);
      },
      sleeve(ctx, h, o) {
        // a puffed shoulder, and a frilled cuff
        const k = o.k, p = new Path2D(); p.ellipse(o.sx, o.sy + 1.6, 3.5, 3.1, 0.2, 0, TAU);
        solid(ctx, p, o.front ? P2 : P1, 1, PINK, 0.5);
        const x = L(k.jx, k.ex, 0.72), y = L(k.jy, k.ey, 0.72), dx = k.ex - k.jx, dy = k.ey - k.jy, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, u = dx / d, v = dy / d;
        solid(ctx, [x - u * 1.6 + nx * 1.8, y - v * 1.6 + ny * 1.8, x + u + nx * 3.2, y + v + ny * 3.2, x + u * 0.4 + nx, y + v * 0.4 + ny, x + u * 1.4, y + v * 1.4, x + u * 0.4 - nx, y + v * 0.4 - ny, x + u - nx * 3.2, y + v - ny * 3.2, x - u * 1.6 - nx * 1.8, y - v * 1.6 - ny * 1.8], o.front ? P3 : P2, 1, PINK, 0.4);
      },
      outHead(ctx, h, mo) {
        const m = mo || [0, 0], bx = -3 + m[0], by = -7.6 + m[1] + Math.sin(G.t * 2.4) * 0.5, cr = new Path2D();
        cr.arc(bx, by, 7.4, Math.PI * 0.62, Math.PI * 1.98); cr.arc(bx + 2.6, by + 2.4, 6.6, Math.PI * 1.83, Math.PI * 0.76, true); cr.closePath();
        solid(ctx, cr, YEL, 1, '110,70,20', 0.5);
        // a bow at the back of the head: two loops drawn out to points
        const w = Math.sin(G.t * 3) * 0.6 + m[1] * 0.3, loop = (x, y, ang, l, f) => {
          const b = new Path2D(), c = Math.cos(ang), n = Math.sin(ang), at = (u, v) => [x + c * u - n * v, y + n * u + c * v];
          b.moveTo(...at(0, 0)); b.quadraticCurveTo(...at(l * 0.45, -l * 0.46), ...at(l, -l * 0.3)); b.lineTo(...at(l * 0.84, l * 0.02)); b.lineTo(...at(l * 0.96, l * 0.28)); b.quadraticCurveTo(...at(l * 0.5, l * 0.3), ...at(0, 0));
          solid(ctx, b, f, 1, CYAN, 0.5); ctx.strokeStyle = '#173a50'; ctx.lineWidth = 0.5; line(ctx, [...at(l * 0.1, 0), ...at(l * 0.62, -l * 0.12)]);
        };
        loop(-5, -5, Math.PI + 0.16 + w * 0.05, 11, BLUE); loop(-4.6, -5.6, -1.95 + w * 0.05, 10, '#316c92');
        solid(ctx, [-5, 5.6, -6.6, 1, -6, -4.6, -3, -8, 0.8, -8.8, 4.6, -7.4, 6.8, -4, 8.8, 0.4, 5.8, -2.2, 4.8, -4.6, 3.8, -1.8, 2.4, -4.4, 0.4, -1.6, -0.2, -3.8, -1.4, 0.4, -1, 8.4, -2.8, 4.4, -3.6, 9.6], '#7c3f70', 1, PINK, 0.45);
        ctx.strokeStyle = '#b472a4'; ctx.lineWidth = 0.6; line(ctx, [-3.6, -5.8, -0.4, -7.2, 3.4, -6]); line(ctx, [-4.8, -2, -3.8, -4.4]);
        ctx.fillStyle = '#12081a'; ctx.fill(path([-0.6, -1.4, 0.4, -1.8, 2.4, -3.4, 3.8, -1.8, 4.8, -3.6, 6.2, -1.2, 5.8, 3, 3.2, 5.2, -0.4, 3.8]));
        solid(ctx, [0.4, 1.4, 6, 0.6, 5.6, 3.2, 3.2, 5.4, 0, 3.8], P0, 1, PINK, 0.35);
        ctx.strokeStyle = BLUE; ctx.lineWidth = 0.9; line(ctx, [-1.8, 1, 1.6, 3.6, 4.6, 3]); ctx.fillStyle = G.rgba(CYAN, 1); ctx.beginPath(); ctx.arc(5, 2.9, 0.9, 0, TAU); ctx.fill();
        ctx.fillStyle = YEL; ctx.fill(path(star(-4.8, -5.2, 1.9, 0.2)));
        LK.eyes(ctx, h, 1.1, -1.7, 0.8);
      },
      tail(ctx, h, pts) {
        // hair in one long curl, and the bow's two ribbons beside it
        const n = pts.length, A1 = pts.map((p, i) => ({ x: p.x, y: p.y, w: 2.7 * Math.sin(Math.PI * (0.22 + 0.74 * i / (n - 1))) + 0.2 }));
        for (const [o, ph] of [[7, 0.4], [-5, 2]]) { const R = pts.map((p, i) => { const q = along(A1, i / (n - 1)); return { x: p.x + q.nx * o * i / n + Math.sin(G.t * 4 + i * 0.7 + ph), y: p.y + q.ny * o * i / n, w: 1.7 }; }); R.ph = ph + G.t * 2; ribbon(ctx, R, 1, BLUE, '#285977'); }
        solid(ctx, path(outline(A1).all), '#7c3f70', 1, PINK, 0.6);
        ctx.strokeStyle = G.rgba(HOT, 0.6); ctx.lineWidth = 0.7; line(ctx, mid(A1, 0.05, 0.9, 9));
        return true;
      },
      bow(ctx, gold) {
        // a bow whose limbs end in stars
        for (const s of [-1, 1]) {
          ctx.strokeStyle = gold ? G.rgba(GOLD, 1) : G.rgba(PINK, 1); ctx.lineWidth = 2.9; limb(ctx, s); ctx.strokeStyle = P1; ctx.lineWidth = 1.5; limb(ctx, s);
          solid(ctx, star(-7, s * 18.4, 4.2, G.t * 0.5 * s), YEL, 1, '110,70,20', 0.5);
          solid(ctx, star(3, s * 8, 2, 0.3), '#316c92', 1, CYAN, 0.4);
        }
        solid(ctx, star(1.4, 0, 5, 0), gold ? '#e6bf6a' : P2, 1, gold ? GOLD : PINK, 0.6);
      },
      arrow(ctx, x, y, tx, ty, k, heavy) { flight(T, ctx, x, y, tx, ty, k, heavy, (c, len, w) => solid(c, star(-2, 0, 5.4 * w, Math.PI / 2 + G.t * 14), heavy ? '#e6bf6a' : YEL, k, heavy ? GOLD : HOT, 0.9)); },
      rooted(ctx, x, y, nx, ny, ang, a, heavy, seed, grow) {
        stuck(ctx, x, y, nx, ny, ang, a, heavy, P2, BLUE, heavy ? GOLD : PINK);
        solid(ctx, star(L(x, nx, 0.45), L(y, ny, 0.45), (heavy ? 8.4 : 6) * grow, seed + 0.4 * Math.sin(G.t * 3 + seed)), heavy ? YEL : P2, a, heavy ? GOLD : HOT, 0.7);
      },
      yumi: {
        limbs(ctx, limbs, p, c, gold) {
          ctx.strokeStyle = gold ? G.rgba(GOLD, 1) : G.rgba(PINK, 1); ctx.lineWidth = 3; limbs(); ctx.strokeStyle = P1; ctx.lineWidth = 1.7; limbs();
          for (const [x, y, r] of [[-7.5 - 6.5 * p, -50 + 4 * p, 4.2], [3.2 - p * 0.6, -27, 2.4], [3.2, 10, 2.4]]) solid(ctx, star(x, y, r, 0.2), r > 3 ? YEL : '#316c92', 1, r > 3 ? '110,70,20' : CYAN, 0.5);
          solid(ctx, star(1.4, 0, 4.4, 0), P3, 1, PINK, 0.5);
        },
        shaft(ctx, len, u, c) { shaft(ctx, len, u, { edge: G.rgba(c, 1), wood: P1, vane: BLUE, rim: c, fill: YEL, head: (v) => [0, 0, -v * 0.8, -v * 0.34, -v * 1.2, -v * 1.1, -v * 1.6, -v * 0.4, -v * 2.7, 0, -v * 1.6, v * 0.4, -v * 1.2, v * 1.1, -v * 0.8, v * 0.34] }); },
        vortex(ctx, R, c, hot, t, a) { vortex(ctx, R, t, a, 4, (x, pts, j) => { pts.ph = t * 8 + j; ribbon(x, pts, 0.9 * a, j % 2 ? '#a3578f' : '#3f7fa5', j % 2 ? P1 : '#285977'); solid(x, star(pts[2].x, pts[2].y, R * 0.11 * a, t * 8 + j), YEL, a, '110,70,20', 0.6); }); },
      },
      smear(ctx, x, y, f, k, seed) {
        const R = []; for (let i = 0; i <= 7; i++) R.push({ x: x - f * i * 8, y: y - 32 + 13 * Math.sin(i * 0.9 + seed), w: 3.2 * k }); R.ph = seed;
        ribbon(ctx, R, 0.65 * k, '#a3578f', '#3f7fa5');
        for (let i = 0; i < 3; i++) solid(ctx, star(x - f * (14 + 18 * i), y - 12 - 40 * hash(seed + i), 4.4 * k, seed + i + 3 * k), YEL, 0.7 * k, '110,70,20', 0.5);
      },
      marks: {
        // Moon Burst: each star pops, one after the next, into a ring of smaller ones
        bloom(ctx, m, q) {
          const k = out3(q / 0.45), a = Math.min(1, (1 - q) * 2.2), n = m.heavy ? 7 : 5;
          solid(ctx, star(m.x, m.y, m.r * 0.62 * Math.min(1, q * 6) * (1 - q), m.seed + q), m.heavy ? YEL : P2, a, HOT, 1);
          for (let i = 0; i < n; i++) { const b = m.seed + i * TAU / n; solid(ctx, star(m.x + Math.cos(b) * m.r * 0.85 * k, m.y + Math.sin(b) * m.r * 0.85 * k, m.r * 0.17, b + 4 * q), [YEL, '#3f7fa5', P2][i % 3], a, HOT, 0.6); }
        },
        pop(ctx, m, q) { for (let i = 0; i < 22; i++) { const b = m.seed + i * 2.4, r = (40 + 190 * hash(m.seed + i)) * out3(q / 0.6); solid(ctx, star(m.x + Math.cos(b) * r, m.y + Math.sin(b) * r * 0.8 + 60 * q * q, 5 + 7 * hash(i), b + 5 * q), [YEL, '#3f7fa5', P2, '#a3578f'][i % 4], Math.min(1, (1 - q) * 2.4), HOT, 0.7); } },
      },
      ult: {
        // the moon is a ball of mirrors, and ribbons sweep across the stage behind
        start(o) {
          const m = o.m;
          LK.scene(6, (ctx, age, me) => {
            if (G.flow.moon !== m) { if (!me.off) me.off = G.t; if (G.t - me.off > 0.3) { me.life = 0; return; } ctx.globalAlpha *= 1 - (G.t - me.off) / 0.3; }
            const k = out3(age / 0.7);
            // soft beams from the ball down to the floor, kept dim
            for (let i = 0; i < 5; i++) { const x = m.x + Math.sin(G.t * 0.9 + i * 1.4) * 520; ctx.fillStyle = i % 2 ? 'rgba(130,60,120,0.2)' : 'rgba(40,96,134,0.2)'; ctx.fill(path([m.x - 8, m.y, m.x + 8, m.y, x + 70 * k, G.FLOOR, x - 70 * k, G.FLOOR])); }
            for (let j = 0; j < 4; j++) {
              const R = []; for (let i = 0; i <= 26; i++) { const q = i / 26; R.push({ x: G.cam.x - 60 + (G.W + 120) * q * k, y: 150 + j * 105 + 46 * Math.sin(q * 7 + G.t * 2.2 + j * 1.7), w: 13 }); } R.ph = j + G.t * 2;
              const a = ctx.globalAlpha; ctx.globalAlpha = a * 0.75;
              for (let i = 0; i < 26; i++) { const t0 = Math.cos(i * 0.6 + R.ph), t1 = Math.cos((i + 1) * 0.6 + R.ph), p = R[i], q = R[i + 1]; ctx.fillStyle = t0 + t1 > 0 ? (j % 2 ? '#5d2f66' : '#24536f') : (j % 2 ? '#3a1a42' : '#17384c'); ctx.fill(path([p.x, p.y - p.w * t0, q.x, q.y - q.w * t1, q.x, q.y + q.w * t1, p.x, p.y + p.w * t0])); }
              ctx.globalAlpha = a;
            }
          });
        },
        moon(ctx, m, y) {
          const r = m.r, d = new Path2D(), N = 9; d.arc(m.x, y, r, 0, TAU);
          ctx.save(); ctx.clip(d); ctx.fillStyle = '#1c1030'; ctx.fillRect(m.x - r, y - r, r * 2, r * 2);
          for (let j = 0; j < N; j++) {
            const a0 = -Math.PI / 2 + Math.PI * j / N, a1 = a0 + Math.PI / N, y0 = y + Math.sin(a0) * r, y1 = y + Math.sin(a1) * r, w0 = Math.cos(a0) * r, w1 = Math.cos(a1) * r;
            for (let i = 0; i < 12; i++) {
              const b0 = -Math.PI / 2 + Math.PI * ((i + (G.t * 1.1) % 1) / 12), b1 = b0 + Math.PI / 12 * 0.9, id = i - Math.floor(G.t * 1.1), v = hash(id * 3.3 + j * 7.7);
              ctx.fillStyle = v > 0.84 ? '#b693bd' : v > 0.6 ? '#85507f' : v > 0.34 ? '#3d6d90' : '#4a2c5c';
              ctx.fill(path([m.x + Math.sin(b0) * w0, y0 + 1, m.x + Math.sin(b1) * w0, y0 + 1, m.x + Math.sin(b1) * w1, y1 - 1, m.x + Math.sin(b0) * w1, y1 - 1]));
            }
          }
          if (m.wane > 0.001) { ctx.fillStyle = 'rgb(7,5,18)'; ctx.beginPath(); ctx.arc(m.x + m.side * r * (2.05 - 1.72 * m.wane), y - r * 0.1 * m.wane, r * 1.02, 0, TAU); ctx.fill(); }
          ctx.restore();
          ctx.strokeStyle = G.rgba(PINK, 0.9); ctx.lineWidth = 2.5; ctx.stroke(d);
        },
        shot(o) { LK.slit(T, o.x, o.y, o.ang, o.len, 30, { life: 0.5 }); },
        beam(o) { LK.slit(T, (o.x + o.hx) / 2, (o.y + o.hy) / 2, o.ang, o.len, 11, { life: 0.3 }); LK.mark(T, 'bloom', o.hx, o.hy, { r: 22, life: 0.4 }); },
        end(o) { LK.mark(T, 'pop', o.x, o.y, { life: 1 }); G.audio.play('lkStage'); },
      },
      // at rest: a wave to the far seats, and a star off her fingertips
      fidget: (u, p) => { const e = seg(u, 0, 0.22) * (1 - seg(u, 0.78, 1)), w = Math.sin(u * 30) * 2.4; return { fx: L(p.fx, 5, e), fy: L(p.fy, -26, e), bx: L(p.bx, -3 + w, e), by: L(p.by, -53, e), ang: L(p.ang, 0.3, e) }; },
      fidgetFx(ctx, u) { const t = G.clamp((u - 0.45) / 0.45, 0, 1); if (t > 0 && t < 1) { ctx.save(); solid(ctx, star(-3 + 22 * t, -58 - 14 * Math.sin(Math.PI * t), 3.4 * Math.min(1, t * 5, (1 - t) * 4), t * 5), YEL, 1, '110,70,20', 0.5); ctx.restore(); } },
      // the flourish: the bow spun round once, thrown up to a point overhead, a star at its tip
      flourish: (k) => { const a = seg(k, 0, 0.6), b = seg(k, 0.55, 0.85); return { fx: L(8, 6, b), fy: L(-32, -54, b), ang: L(0, TAU, a) - 0.3 * b, bx: L(-4, -9, b), by: L(-25, -33, b), pull: 0 }; },
      flourishFx(ctx, k) { const a = seg(k, 0.7, 0.9); if (a > 0.02) { ctx.save(); for (let i = 0; i < 5; i++) { const b = -Math.PI / 2 + (i - 2) * 0.6; solid(ctx, star(5 + Math.cos(b) * 30 * a, -56 + Math.sin(b) * 22 * a, (i === 2 ? 6 : 3.6) * a, b), i % 2 ? '#3f7fa5' : YEL, 1, HOT, 0.5); } ctx.restore(); } },
      snd: { arrow: 'lkStar', arrowHeavy: 'lkStar2', dash: 'lkStar', kyRoll: 'lkStar', kyLoose: 'lkStar2', kyOut: 'lkStar2', moonPop: 'lkStar', moonBurst: 'lkStage', flare: 'lkStar2', ult: 'lkStage', swOpen: 'lkStar2', swDuet: 'lkStar2', flourish: 'lkStar2' },
    });
  }

  // ================================================================== Ascendant: the moon's phases, on their way to an eclipse
  {
    const VIO = '226,200,255', SUN = '255,222,150', PALE = '#b8abd0', SHADE = '#75669c', NIGHT = '#181130', MIDV = '#4f4178', GOLDF = '#d0aa5e', RIM = '160,126,60';
    // a moon of radius r, lit by p (0: dark, 1: full), the light coming from the right
    function phase(ctx, x, y, r, p, a, rot) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
      const d = new Path2D(); d.arc(0, 0, r, 0, TAU);
      solid(ctx, d, NIGHT, a, SUN, Math.max(0.5, r * 0.07));
      if (p > 0.02) { const l = new Path2D(); l.arc(0, 0, r * 0.94, -Math.PI / 2, Math.PI / 2); l.ellipse(0, 0, Math.abs(1 - 2 * p) * r * 0.94, r * 0.94, 0, Math.PI / 2, -Math.PI / 2, p < 0.5); l.closePath(); ctx.globalAlpha *= a; ctx.fillStyle = PALE; ctx.fill(l); }
      ctx.restore();
    }
    const crescent = (x, y, r, rot, thin) => { const p = new Path2D(), c = Math.cos(rot), s = Math.sin(rot), t = thin || 0.36; p.arc(x, y, r, rot + 0.5, rot + TAU - 0.5); p.arc(x + c * r * t, y + s * r * t, r * (1 - t * 0.42), rot + TAU - 0.64, rot + 0.64, true); p.closePath(); return p; };
    const T = LK.add('ascendant-lune', {
      limb: { plate: '#ada0c6', hi: '#c9b27a' },
      // a run of moons through their phases, over a dark band
      band(ctx, pts, o) {
        solid(ctx, path(outline(pts, () => 0.7, () => 0.7).all), NIGHT, o.a, VIO, o.heavy ? 1.5 : 1);
        ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = G.rgba(SUN, o.a); ctx.lineWidth = o.heavy ? 2 : 1.3; ctx.lineCap = 'round'; line(ctx, mid(pts, 0.05, 0.95, 10));
        if (o.kind === 'streak') return;
        const n = o.kind === 'slit' ? 9 : 6;
        for (let i = 0; i < n; i++) { const p = along(pts, (i + 0.5) / n), r = Math.min(9, p.w * 0.85); if (r > 1.6) phase(ctx, p.x, p.y, r, (i + 0.5) / n, o.a, Math.atan2(p.ty, p.tx)); }
      },
      outBack(ctx, h, sw, hip, o) {
        const lay = laid(o), k = o.len;
        quiver(ctx, o, MIDV, SUN, GOLDF);
        for (const [x, y, s, f] of [[-9.4, 20, sw.c * 1.3, NIGHT], [-5.6, 17, sw.c, '#2b2148'], [0.6, 14, sw.b, NIGHT]]) {
          const tip = lay((x - s) * k, hip + y * k), a = lay((x * 0.7 + 2.6 - s * 0.6) * k, hip + y * 0.62 * k), b = lay((x * 0.7 - 2.6 - s * 0.6) * k, hip + y * 0.62 * k);
          solid(ctx, [-2.8, hip - 2, 2, hip - 2].concat(a, tip, b), f, 1, SUN, 0.5);
        }
      },
      outBody(ctx, h, sw, hip) {
        solid(ctx, [-3.2, hip - 2, 3.6, hip - 2, 5 - sw.b * 0.3, hip + 7, 1.6 - sw.b * 0.4, hip + 11.6, -1.2 - sw.b * 0.4, hip + 7.4, -4.6 - sw.b * 0.5, hip + 9.4], MIDV, 1, SUN, 0.5);
        solid(ctx, [-2.8, hip + 1, 3, hip + 1, 5, SHY + 1, 3, SHY - 2.4, -3.6, SHY - 2, -4.4, SHY + 2], '#352a56', 1, VIO, 0.4);
        solid(ctx, [5, SHY + 1, 3, SHY - 2.4, -0.4, SHY - 2.2, -1, SHY + 3, 1.6, SHY + 8, 3.8, SHY + 6], PALE, 1, RIM, 0.5);
        ctx.strokeStyle = G.rgba(SUN, 1); ctx.lineWidth = 1.2; line(ctx, [-2.8, hip - 0.8, 3.2, hip - 1.2]);
        // the phases, down her front
        for (let i = 0; i < 4; i++) phase(ctx, 1.9 - i * 0.16, SHY + 1.4 + i * 3.2, 1.25, [0.15, 0.5, 0.85, 1][i], 1, 0);
      },
      outPlate() {},
      sleeve(ctx, h, o) {
        const k = o.k;
        if (o.front) { solid(ctx, crescent(o.sx + 2, o.sy + 0.6, 5, 2.2, 0.42), GOLDF, 1, '80,56,20', 0.5); }
        // a long split sleeve falls from the elbow
        solid(ctx, [k.jx - 1.8, k.jy - 1.4, k.jx + 1.4, k.jy - 2, L(k.jx, k.ex, 0.6), L(k.jy, k.ey, 0.6) - 1.6, L(k.jx, k.ex, 0.5) + 0.4, L(k.jy, k.ey, 0.5) + 2, k.jx - 1 - o.sw.c * 0.8, k.jy + 12, k.jx - 2.4 - o.sw.b * 0.4, k.jy + 5], o.front ? PALE : SHADE, 1, RIM, 0.5);
      },
      outHead(ctx, h, mo) {
        // seven small moons go round behind her head, each a phase on from the last
        const m = mo || [0, 0], cx = -1.8 + m[0] * 0.8, cy = -5.4 + m[1] * 0.8, all = [];
        for (let i = 0; i < 7; i++) { const b = G.t * 0.35 + i * TAU / 7; all.push([cx + Math.cos(b) * 13.6, cy + Math.sin(b) * 13.6, i < 4 ? i / 3 : (7 - i) / 3.2, b]); }
        ctx.strokeStyle = G.rgba(SUN, 0.85); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(cx, cy, 13.6, 0, TAU); ctx.stroke();
        for (const [x, y, p] of all) if (y < 2) phase(ctx, x, y, 2.3, p, 1, 0); // (those that would cross her body are left out)
        solid(ctx, crescent(-2.6 + m[0], -6 + m[1], 7.8, 0.5, 0.34), GOLDF, 1, '80,56,20', 0.5);
        solid(ctx, [-5.8, 4, -7.4, -1.4, -5.4, -6, -0.6, -8, 4.4, -6.6, 7, -2.4, 5, -3.6, 1.6, -3.6, -0.4, -1, -1.6, 5], PALE, 1, RIM, 0.5);
        ctx.fillStyle = SHADE; ctx.fill(path([-5.6, 3.6, -7, -1.4, -5.2, -5.6, -2, -7, -3, -1, -2.4, 4.4]));
        ctx.fillStyle = '#0a0716'; ctx.fill(path([-0.6, -2.4, 1.8, -4, 4.6, -4, 6.2, -1.4, 5.8, 3, 3.2, 5.2, -0.4, 3.8]));
        solid(ctx, [0.4, 1, 6, 0.2, 5.7, 3.2, 3.2, 5.4, 0, 3.6], '#352a56', 1, SUN, 0.35);
        ctx.fillStyle = GOLDF; ctx.fill(path([1.4, -8.2, 3, -11.6, 4.2, -7.2]));
        LK.eyes(ctx, h, 1.1, -1.8, 0.8);
      },
      tail(ctx, h, pts) {
        const n = pts.length, A1 = pts.map((p, i) => ({ x: p.x, y: p.y, w: 3 * Math.sin(Math.PI * Math.min(0.96, 0.3 + 0.7 * i / (n - 1))) + 0.2 }));
        solid(ctx, path(outline(A1).all), PALE, 1, RIM, 0.6);
        for (let i = 1; i < 5; i++) { const p = along(A1, i * 0.19); phase(ctx, p.x, p.y, 2.1 - i * 0.2, i / 4, 1, Math.atan2(p.ty, p.tx)); }
        return true;
      },
      bow(ctx, gold) {
        // the bow is itself a thin moon, with a dark one at its grip
        const c = gold ? GOLD : SUN;
        for (const s of [-1, 1]) { ctx.strokeStyle = G.rgba(c, 1); ctx.lineWidth = 2.7; limb(ctx, s); ctx.strokeStyle = gold ? '#8a6220' : MIDV; ctx.lineWidth = 1.5; limb(ctx, s); solid(ctx, crescent(-7.4, s * 18.4, 3, s > 0 ? -0.9 : 0.9, 0.4), GOLDF, 1, '80,56,20', 0.4); }
        phase(ctx, 2, 0, 3.7, 0, 1, 0);
      },
      arrow(ctx, x, y, tx, ty, k, heavy) { flight(T, ctx, x, y, tx, ty, k, heavy, (c, len, w) => { solid(c, crescent(-5, 0, 5.4 * w, Math.PI, 0.4), heavy ? '#e6bf6a' : PALE, k, heavy ? GOLD : SUN, 0.8); }); },
      rooted(ctx, x, y, nx, ny, ang, a, heavy, seed, grow) {
        stuck(ctx, x, y, nx, ny, ang, a, heavy, NIGHT, PALE, heavy ? GOLD : SUN);
        solid(ctx, crescent(x, y, (heavy ? 9 : 6.6) * grow, ang + Math.PI, 0.4), heavy ? GOLDF : PALE, a, heavy ? GOLD : SUN, 0.7);
      },
      yumi: {
        limbs(ctx, limbs, p, c, gold) {
          ctx.strokeStyle = gold ? G.rgba(GOLD, 1) : G.rgba(SUN, 1); ctx.lineWidth = 2.8; limbs(); ctx.strokeStyle = MIDV; ctx.lineWidth = 1.6; limbs();
          [[1.8 - p * 1.2, -35.5, 0.1], [3.4 - p * 0.6, -27, 0.35], [3.9 - p * 0.6, -18, 0.65], [3.2, -9, 1], [3.2, 10, 0.5]].forEach(([x, y, q]) => phase(ctx, x, y, 2.1, q, 1, 0));
          ctx.fillStyle = MIDV; ctx.fillRect(0.1, -3, 3, 6.4);
        },
        shaft(ctx, len, u, c) { shaft(ctx, len, u, { edge: G.rgba(c, 1), wood: NIGHT, vane: PALE, rim: c, fill: PALE, head: (v) => [0, 0, -v * 1.3, -v * 0.9, -v * 2.7, -v * 0.86, -v * 1.8, 0, -v * 2.7, v * 0.86, -v * 1.3, v * 0.9] }); },
        vortex(ctx, R, c, hot, t, a) {
          vortex(ctx, R, t, a, 5, (x, pts, j) => { solid(x, path(outline(pts).all), j % 2 ? PALE : MIDV, 0.85 * a, SUN, 0.8); });
          const d = new Path2D(); d.ellipse(0, 0, R * 0.15, R * 0.3, 0, 0, TAU); solid(ctx, d, '#050310', a, SUN, 1.2);
        },
      },
      smear(ctx, x, y, f, k, seed) { for (let i = 0; i < 4; i++) phase(ctx, x - f * (4 + 15 * i), y - 32, 10.5 * k * (1 - 0.1 * i), 1 - i / 3.4, 0.6 * k, f > 0 ? 0 : Math.PI); void seed; },
      marks: {
        // Moon Burst: each crescent fills to a full moon, and goes out
        bloom(ctx, m, q) {
          const p = Math.min(1, q / 0.45), a = Math.min(1, (1 - q) * 2.4), r = m.r * 0.6 * (0.5 + 0.5 * out3(q / 0.4));
          phase(ctx, m.x, m.y, r, p, a, m.seed);
          ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = G.rgba(m.heavy ? GOLD : SUN, a); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(m.x, m.y, r + m.r * 0.4 * out3(q), 0, TAU); ctx.stroke();
        },
        small(ctx, m, q) { phase(ctx, m.x, m.y, m.r * Math.min(1, q * 6), Math.max(0, 1 - q * 1.3), Math.min(1, (1 - q) * 3), 0); },
        ring(ctx, m, q) {
          const r = 60 + 120 * out3(q), a = Math.min(1, (1 - q) * 2.2);
          ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = G.rgba(SUN, a); ctx.lineWidth = 4 * (1 - q) + 1; ctx.beginPath(); ctx.arc(m.x, m.y, r, 0, TAU); ctx.stroke();
          for (let i = 0; i < 8; i++) { const b = i * TAU / 8 + 0.7 * q; phase(ctx, m.x + Math.cos(b) * r, m.y + Math.sin(b) * r, 12 * (1 - 0.5 * q), i < 5 ? i / 4 : (8 - i) / 4, a, 0); }
        },
      },
      ult: {
        // a dark moon slides across the sun until only its edge is left: the eclipse is whole when the cut lands
        start(o) { T.end0 = 0; void o; },
        moon(ctx, m, y) {
          const r = m.r, w = m.wane, whole = w > 0.97, d = new Path2D(); d.arc(m.x, y, r, 0, TAU);
          // its rays, only once it is covered
          const k = G.clamp((w - 0.8) / 0.2, 0, 1);
          if (k > 0) for (let i = 0; i < 26; i++) {
            const b = i * TAU / 26 + G.t * 0.06, c = Math.cos(b), n = Math.sin(b), e = r + (i % 2 ? 26 : 58) * k * (0.9 + 0.1 * Math.sin(G.t * 3 + i));
            ctx.fillStyle = i % 2 ? '#6d5430' : '#8f7040'; ctx.fill(path([m.x + c * r * 0.97 - n * 7, y + n * r * 0.97 + c * 7, m.x + c * e, y + n * e, m.x + c * r * 0.97 + n * 7, y + n * r * 0.97 - c * 7]));
          }
          ctx.fillStyle = '#a98443'; ctx.fill(d);
          ctx.save(); ctx.clip(d); ctx.fillStyle = '#0a0718'; ctx.beginPath(); ctx.arc(m.x + m.side * r * 2 * (1 - w), y - r * 0.2 * (1 - w), r * 0.965, 0, TAU); ctx.fill(); ctx.restore();
          ctx.strokeStyle = G.rgba(SUN, whole ? 0.95 : 0.6); ctx.lineWidth = whole ? 3.5 : 2; ctx.stroke(d);
          const g = ctx.globalAlpha;
          for (let i = 0; i < 7; i++) { const b = -Math.PI + Math.PI * (i + 0.5) / 7; phase(ctx, m.x + Math.cos(b) * (r + 92), y + Math.sin(b) * (r + 92) + 30, 13, i / 6, G.clamp(m.k * 8 - i, 0, 1) * 0.8, 0); }
          ctx.globalAlpha = g;
        },
        shot(o) { LK.slit(T, o.x, o.y, o.ang, o.len, 30, { life: 0.5 }); },
        beam(o) { LK.slit(T, (o.x + o.hx) / 2, (o.y + o.hy) / 2, o.ang, o.len, 9, { life: 0.28 }); LK.mark(T, 'small', o.x, o.y, { r: rnd(9, 14), life: 0.7 }); },
        end(o) { LK.mark(T, 'ring', o.x, o.y, { life: 1 }); G.audio.play('lkEclipse'); },
      },
      // at rest: she lifts a hand, and one of the moons comes down and fills over it
      fidget: (u, p) => { const e = seg(u, 0, 0.25) * (1 - seg(u, 0.75, 1)); return { fx: L(p.fx, 3, e), fy: L(p.fy, -26, e), bx: L(p.bx, 12, e), by: L(p.by, -40, e), ang: L(p.ang, 0.5, e) }; },
      fidgetFx(ctx, u) { const a = seg(u, 0.15, 0.35) * (1 - seg(u, 0.72, 0.9)); if (a > 0.02) { ctx.save(); phase(ctx, 15, SHY - 12 - 10 * (1 - a), 4.4 * (0.5 + 0.5 * a), seg(u, 0.3, 0.65), a, 0); ctx.restore(); } },
      // the flourish: the bow laid flat overhead, a thin moon, with a full one rising under it
      flourish: (k) => { const a = seg(k, 0, 0.7); return { fx: L(6, 3, a), fy: L(-28, -55, a), ang: L(0, -Math.PI / 2, a), bx: L(-4, -5, a), by: L(-25, -50, a), pull: 0 }; },
      flourishFx(ctx, k) { const a = seg(k, 0.4, 0.9); if (a > 0.02) { ctx.save(); phase(ctx, 3, -72 - 6 * a, 8 * a, a, a, 0); ctx.restore(); } },
      snd: { arrow: 'lkMoon', arrowHeavy: 'lkMoon2', dash: 'lkMoon', kyRoll: 'lkMoon', kyLoose: 'lkMoon2', kyOut: 'lkMoon2', moonPop: 'lkMoon', moonBurst: 'lkEclipse', flare: 'lkMoon2', ult: 'lkEclipse', swOpen: 'lkMoon2', swDuet: 'lkMoon2', flourish: 'lkMoon2' },
    });
  }

  // ------------------------------------------------------------------ sounds, all quiet
  const A = G.audio, S = A.synth;
  A.define('lkFox', () => { S.noise({ dur: 0.15, vol: 0.035, type: 'bandpass', f0: 900, f1: 2200, q: 1.6, attack: 0.04 }); S.tone({ type: 'sine', f0: 520, f1: 780, dur: 0.12, vol: 0.016, attack: 0.03 }); });
  A.define('lkFox2', () => { S.noise({ dur: 0.26, vol: 0.05, type: 'bandpass', f0: 700, f1: 2000, q: 1.2, attack: 0.05 }); S.tone({ type: 'sine', f0: 392, f1: 660, dur: 0.22, vol: 0.026, attack: 0.04 }); });
  A.define('lkBellSmall', () => { for (const d of [0, 0.1, 0.2]) S.tone({ type: 'triangle', f0: 2093, f1: 2080, dur: 0.16, vol: 0.02, delay: d }); });
  A.define('lkFoxes', () => { for (let i = 0; i < 4; i++) S.tone({ type: 'sine', f0: 480 + i * 130, f1: 900 + i * 150, dur: 0.18, vol: 0.026, delay: i * 0.06, attack: 0.04 }); S.noise({ dur: 0.5, vol: 0.05, type: 'bandpass', f0: 600, f1: 1800, q: 0.8, attack: 0.1 }); });
  A.define('lkStar', () => S.tone({ type: 'triangle', f0: 1568, f1: 2093, dur: 0.1, vol: 0.02 }));
  A.define('lkStar2', () => { for (const [f, d] of [[1047, 0], [1319, 0.04], [1568, 0.08]]) S.tone({ type: 'triangle', f0: f, dur: 0.16, vol: 0.022, delay: d }); });
  A.define('lkStage', () => { for (const [f, d] of [[523, 0], [659, 0.07], [784, 0.14], [1047, 0.21]]) { S.tone({ type: 'triangle', f0: f, dur: 0.5, vol: 0.036, delay: d }); S.tone({ type: 'sine', f0: f * 2, dur: 0.3, vol: 0.012, delay: d }); } });
  A.define('lkMoon', () => S.tone({ type: 'sine', f0: 880, f1: 831, dur: 0.2, vol: 0.022, attack: 0.02 }));
  A.define('lkMoon2', () => { S.tone({ type: 'sine', f0: 587, f1: 554, dur: 0.4, vol: 0.028, attack: 0.03 }); S.tone({ type: 'sine', f0: 880, f1: 831, dur: 0.34, vol: 0.016, attack: 0.05 }); });
  A.define('lkEclipse', () => { for (const [f, v] of [[110, 0.08], [165, 0.05], [277, 0.03], [554, 0.016]]) S.tone({ type: 'sine', f0: f, f1: f * 0.98, dur: 1.2, vol: v, attack: 0.12 }); });
  Object.assign(A.vary, { lkFox: 2, lkFox2: 1.5, lkStar: 2, lkStar2: 1, lkMoon: 1.5, lkMoon2: 1 });
})();
