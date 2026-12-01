// Solfall - Vesper's costumes as whole skins (v3.5): Crimson Ronin, Starlit Paladin, Ascendant.
// What each name is for, and the rules they keep, are in looks.js.
'use strict';
(function () {
  const LK = G.looks, { path, line, glow, solid, outline, along, mid, hash, rnd, L } = LK;
  const SHY = -39, TAU = Math.PI * 2, GOLD = LK.GOLD;
  const out3 = (k) => G.ease.outCubic(G.clamp(k, 0, 1));
  const seg = (u, a, b) => { const x = G.clamp((u - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  // ================================================================== Crimson Ronin
  {
    const RED = '255,96,112', PINK = '255,182,204', PALE = '255,222,226', DEEP = '#7c1324', CLOTH = '#4a1220', WHITE = '#efe6dc', STRAW = '#b8935a';
    // a petal, its point along ang
    const petal = (x, y, r, ang) => {
      const p = new Path2D(), c = Math.cos(ang), s = Math.sin(ang), at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
      p.moveTo(...at(-r, 0)); p.quadraticCurveTo(...at(-r * 0.2, -r * 0.9), ...at(r, -r * 0.28)); p.lineTo(...at(r * 0.66, 0)); p.lineTo(...at(r, r * 0.28)); p.quadraticCurveTo(...at(-r * 0.2, r * 0.9), ...at(-r, 0));
      return p;
    };
    LK.add('ronin', {
      // a stroke of a loaded brush: full at the head, dry and split at the tail. As it goes, it comes apart into petals.
      band(ctx, pts, o) {
        const held = o.kind === 'slit' && o.held, gone = held ? 0 : G.clamp((o.k - 0.25) / 0.75, 0, 1), a = o.a * (1 - gone * 0.75);
        const o1 = outline(pts, (u, i) => 1 - 0.3 * hash(o.seed + i) * (1 - u), (u, i) => 0.9 - 0.5 * hash(o.seed + i * 3) * (1 - u * 0.6));
        solid(ctx, path(o1.all), DEEP, a, RED, o.heavy ? 1.8 : 1.2);
        // the dry hairs of the brush, showing through
        ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'round';
        const g = ctx.globalAlpha; ctx.globalAlpha = g * a;
        for (let j = 0; j < (o.kind === 'ring' || o.kind === 'slit' ? 1 : 3); j++) {
          const off = (hash(o.seed + j * 5) - 0.4) * 0.9, u1 = 0.35 + 0.4 * hash(o.seed + j * 7), pp = [];
          for (let i = 0; i <= 8; i++) { const q = along(pts, u1 * i / 8); pp.push(q.x + q.nx * q.w * off, q.y + q.ny * q.w * off); }
          ctx.strokeStyle = 'rgba(30,4,10,0.85)'; ctx.lineWidth = 1 + 1.4 * hash(o.seed + j); line(ctx, pp);
        }
        ctx.strokeStyle = G.rgba(PALE, 0.95); ctx.lineWidth = o.heavy ? 1.8 : 1.2; line(ctx, mid(pts, 0.45, 0.97, 8));
        ctx.globalAlpha = g;
        if (gone > 0 && o.kind !== 'streak') for (let i = 0; i < (o.heavy ? 11 : 7); i++) {
          const q = along(pts, (i + 0.5) / (o.heavy ? 11 : 7)), d = q.w * (hash(o.seed + i) - 0.2) * 1.4 + 12 * gone * hash(o.seed + i * 2);
          solid(ctx, petal(q.x + q.nx * d - q.tx * 10 * gone, q.y + q.ny * d + 16 * gone * gone, (3.2 + 2.6 * hash(o.seed + i * 4)) * Math.min(1, gone * 4), o.seed + i + 4 * gone), '#f2a9bf', o.a * 1.2, PALE, 0.5);
        }
      },
      outBack(ctx, h, sw, hip) {
        // a long coat, torn at the hem, nearly to the floor
        solid(ctx, [-5.2, SHY - 1, 3, SHY, 2, hip + 2, -0.6 - sw.b, hip + 12, -3.4 - sw.c, hip + 18.6, -4.8 - sw.c, hip + 13.5, -7.6 - sw.c * 1.3, hip + 20, -9 - sw.c * 1.1, hip + 14.4, -12.6 - sw.c * 1.5, hip + 17.6, -12.4 - sw.b * 1.3, hip + 7, -9.6 - sw.a, hip - 4, -7.6, SHY + 5], '#1d070d', 1, RED, 0.5);
        ctx.fillStyle = CLOTH; ctx.fill(path([-6.6, SHY + 2, -3, SHY + 2, -4.2 - sw.b, hip + 9, -6.6 - sw.c, hip + 15, -8.8 - sw.b, hip + 4]));
        // the empty scabbard, thrust through the sash
        ctx.save(); ctx.translate(-2, hip - 1); ctx.rotate(2.62 - sw.a * 0.02);
        solid(ctx, [-5, -1.5, 25, -2.6, 26.6, -0.6, 25, 0.8, -5, 1.5], '#16060a', 1, RED, 0.6);
        ctx.fillStyle = WHITE; ctx.fillRect(1, -2, 2.2, 3.8); ctx.fillRect(4.4, -2.1, 1, 3.8);
        ctx.restore();
      },
      outBody(ctx, h, sw, hip) {
        // wide split trousers
        solid(ctx, [-4.4, hip - 1, 4.4, hip - 1, 6.6 - sw.b * 0.4, hip + 11, 2 - sw.b * 0.4, hip + 9, -0.6 - sw.b * 0.5, hip + 12, -5.6 - sw.b * 0.6, hip + 10], '#2a0b13', 1, RED, 0.45);
        ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 0.7; line(ctx, [1, hip + 1, 1.6 - sw.b * 0.4, hip + 9]);
        // the chest, bound in white cloth, and the coat off that shoulder
        ctx.fillStyle = '#2b1216'; ctx.fill(path([-3.4, hip + 1, 3.8, hip + 1, 5.9, SHY + 1, 3.4, SHY - 2.6, -4.4, SHY - 2, -5.2, SHY + 2]));
        ctx.fillStyle = WHITE; ctx.fill(path([-1.4, SHY + 3.2, 5.4, SHY + 2.2, 4.4, hip - 2.6, -2.6, hip - 2.2]));
        ctx.strokeStyle = 'rgba(96,50,52,0.75)'; ctx.lineWidth = 0.5;
        for (const y of [5, 7.4, 9.6]) line(ctx, [-2, SHY + y + 0.7, 5, SHY + y - 0.8]);
        solid(ctx, [-5.4, SHY + 1, -4.4, SHY - 2.6, 1.6, SHY - 2.4, -0.6, SHY + 4, -2.6, hip - 1.4, -4.4, hip - 1], '#7c2032', 1, RED, 0.5);
        ctx.strokeStyle = WHITE; ctx.lineWidth = 1.1; line(ctx, [1.4, SHY - 2, -0.9, SHY + 4, -2.8, hip - 2]);
        // a rope sash, and the loose sleeve hung over it
        solid(ctx, [-4.2, hip - 2.8, 4.4, hip - 3, 4.4, hip + 0.8, -4.2, hip + 1], '#12060a', 1, RED, 0.5);
        solid(ctx, [1.2, hip - 2, 4.8, hip - 2.4, 7.8 - sw.c * 0.6, hip + 9, 5.6 - sw.c * 0.7, hip + 10.4, 3.8 - sw.c * 0.7, hip + 8.6, 2.2 - sw.b * 0.4, hip + 3], '#962a40', 1, PINK, 0.5);
      },
      outPlate(ctx) {
        // a short cape of straw over the back shoulder, its ends uneven
        const p = [-8.4, SHY - 0.6, -4.6, SHY - 4.4, 1.2, SHY - 4.2, 2.6, SHY - 1.6];
        for (let i = 0; i <= 9; i++) { const q = i / 9; p.push(L(1.4, -10, q), SHY + (i % 2 ? 2.4 : 5.6 + 2.4 * hash(i))); }
        solid(ctx, p, STRAW, 1, '70,46,24', 0.5);
        ctx.strokeStyle = 'rgba(84,56,28,0.85)'; ctx.lineWidth = 0.55;
        for (let i = 0; i < 7; i++) line(ctx, [L(1, -5.6, i / 6), SHY - 3.8, L(1, -9, i / 6), SHY + 3.6]);
        ctx.strokeStyle = '#e3c48c'; line(ctx, [-5.2, SHY - 3.4, 1.4, SHY - 3.4]);
        ctx.strokeStyle = '#8c1c30'; ctx.lineWidth = 1; line(ctx, [0.6, SHY - 3.6, 4, SHY + 0.8]);
      },
      sleeve(ctx, h, o) {
        const k = o.k;
        if (o.front) { // bare, bound from the elbow to the wrist
          ctx.strokeStyle = WHITE; ctx.lineWidth = 1.5; ctx.lineCap = 'butt';
          const dx = k.ex - k.jx, dy = k.ey - k.jy, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
          for (let i = 0; i < 4; i++) { const q = 0.16 + 0.2 * i, x = L(k.jx, k.ex, q), y = L(k.jy, k.ey, q); line(ctx, [x + nx * 2.2, y + ny * 2.2, x - nx * 2.2 + dx / d, y - ny * 2.2 + dy / d]); }
          ctx.lineCap = 'round';
        } else solid(ctx, [o.sx - 1.6, o.sy + 0.4, k.jx + 1, k.jy - 2.4, L(k.jx, k.ex, 0.7), L(k.jy, k.ey, 0.7) - 1.4, L(k.jx, k.ex, 0.6) - 1 - o.sw.b * 0.4, L(k.jy, k.ey, 0.6) + 7, k.jx - 2.6, k.jy + 4], '#5a1626', 1, RED, 0.5);
      },
      outHead(ctx, h, hp) {
        // hair swept back and tied high, its long tail thrown out behind; no hood
        const tx = hp[0] * 1.2, ty = hp[1] * 0.9, w0 = Math.sin(G.t * 3.1) * 0.8;
        solid(ctx, [-3.6, -8.6, -8 + tx * 0.4, -13 + ty * 0.5, -14 + tx, -13.4 + ty + w0, -20.6 + tx * 1.4, -8.6 + ty * 1.4 + w0 * 1.6, -15.4 + tx, -10.4 + ty + w0, -17 + tx * 1.2, -5.6 + ty + w0 * 1.4, -11.6 + tx * 0.8, -9.6 + ty * 0.6, -6, -6.4], '#1a080d', 1, RED, 0.45);
        solid(ctx, [-4.8, 4.8, -6.4, 0.6, -6, -4.4, -3.4, -8.4, 1, -9.6, 5, -8, 7.2, -4.8, 9, -1.6, 5.8, -3.8, 4.6, -1.4, 3.4, -4.4, 0.4, -4.2, -1.4, -1, -2.4, 3.8], '#1a080d', 1, RED, 0.45);
        ctx.fillStyle = '#8c1c30'; ctx.fill(path([-5, -8.8, -3, -9.6, -2.6, -7, -4.6, -6.4]));
        ctx.fillStyle = '#0c0407'; ctx.fill(path([-1.6, -4, 4, -4.6, 6.4, -1.6, 6, 2, 3, 4.4, -0.6, 3.2, -2.4, 0.6]));
        solid(ctx, [-4.4, 3.2, -1, 1.8, 2.8, 1.2, 6.6, 0.2, 5.8, 3.4, 3, 6, -2.8, 6.2], '#5f1526', 1, RED, 0.4); // the scarf, up over her mouth
        // the headband, knotted behind, its tails in the wind
        const w1 = Math.sin(G.t * 7) * 1.2 + hp[1] * 0.4, w2 = Math.sin(G.t * 7 + 1.4) * 1.8;
        solid(ctx, [-6.2, -5.6, 6, -6.4, 6.7, -4.7, -6.2, -3.7], WHITE, 1, '150,60,74', 0.35);
        ctx.fillStyle = WHITE; ctx.fill(path([-5.8, -5.2, -11, -5.4 + w1, -16, -2.6 + w1 * 1.6, -10.6, -3.4 + w1, -5.8, -3.8]));
        ctx.fill(path([-5.8, -4.6, -10, -1.6 + w2, -13.4, 3 + w2 * 1.3, -9, 0.4 + w2 * 0.6, -5.8, -3.6]));
        LK.eyes(ctx, h, 1.5, -1.9, 0.8);
      },
      tail(ctx, h, pts) {
        // her scarf: red cloth, frayed to nothing
        const P1 = pts.map((p, i) => ({ x: p.x, y: p.y, w: L(3.4, 1.6, i / (pts.length - 1)) }));
        const o = outline(P1, (u, i) => (i % 3 === 2 && u > 0.5 ? 0.3 : 1), (u, i) => (i % 2 && u > 0.6 ? 0.2 : 1));
        solid(ctx, path(o.all), '#8f2438', 1, RED, 0.6);
        const P2 = pts.slice(0, 7).map((p, i) => ({ x: p.x, y: p.y + 2 + i * 1.5, w: 2.2 * (1 - i / 7) + 0.3 }));
        solid(ctx, path(outline(P2).all), '#5a1626', 1, RED, 0.6);
        return true;
      },
      // a worn katana: round guard, wrapped grip, its edge nicked
      sword(ctx, len, gold) {
        const c = gold ? GOLD : RED;
        glow(ctx, c, len * 0.55, 0, len * 0.5, gold ? 0.4 : 0.2);
        ctx.fillStyle = '#16060a'; ctx.fillRect(-9, -1.4, 10, 2.8);
        ctx.strokeStyle = WHITE; ctx.lineWidth = 0.7; for (const x of [-7.6, -5.2, -2.8]) { line(ctx, [x, -1.4, x + 1.6, 1.4]); line(ctx, [x + 1.6, -1.4, x, 1.4]); }
        solid(ctx, [2, -1.5, len * 0.5, -2.6, len * 0.82, -4, len, -6, len - 3, -2.4, len * 0.74, -0.4, len * 0.72, -1, len * 0.69, 0, len * 0.46, 1, len * 0.44, 0.3, len * 0.41, 1.3, 2, 1.7], gold ? '#ffdc94' : '#d9cfd3', 1, gold ? '140,84,16' : '120,44,60', 0.45);
        ctx.strokeStyle = gold ? '#8a5a10' : '#8d5a64'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(3, -0.4); ctx.quadraticCurveTo(len * 0.6, -0.8, len - 4, -4); ctx.stroke();
        solid(ctx, [0.2, -3.8, 1.9, -3.4, 2, 3.4, 0.2, 3.8, -0.4, 0], '#2a0c13', 1, c, 0.6);
      },
      // her lance: a plain spear with a red tassel, and paper tied to it
      spear(ctx, len, a, gold) {
        const c = gold ? GOLD : RED;
        solid(ctx, [-12, -1.6, -len, -1.2, -len, 1.2, -12, 1.6], '#30101a', a, c, 0.8);
        solid(ctx, [14, 0, 0, -4.6, -14, -2.4, -17, 0, -14, 2.4, 0, 4.6], gold ? '#ffdc94' : '#efe3e6', a, c, 1.2);
        ctx.strokeStyle = G.rgba('120,30,48', a); ctx.lineWidth = 0.9; line(ctx, [10, 0, -13, 0]);
        for (let i = 0; i < 3; i++) { const s = (i - 1) * 4 + Math.sin(G.t * 9 + i) * 1.4; solid(ctx, [-15, -1, -28 - 3 * i, s - 1.6, -32 - 2 * i, s, -15, 1.4], '#b02840', a, PINK, 0.5); }
      },
      cross(ctx, r, lean, a, c) {
        const pts = [{ x: -r, y: 0, w: 0 }, { x: -r * 0.4, y: 1, w: r * 0.16 }, { x: r * 0.3, y: -1, w: r * 0.12 }, { x: r, y: 0, w: 0.4 }];
        solid(ctx, path(outline(pts, null, (u, i) => 0.5 + 0.5 * hash(i)).all), DEEP, a, c, 1.2);
        ctx.strokeStyle = G.rgba(PALE, a); ctx.lineWidth = 1; line(ctx, [-r * 0.5, 0.6, r * 0.9, -0.2]);
      },
      smear(ctx, x, y, f, k, seed) {
        for (let i = 0; i < 4; i++) {
          const yy = y - 12 - i * 13, len = (30 + 36 * hash(seed + i)) * (0.5 + 0.5 * k), pts = [];
          for (let j = 0; j <= 5; j++) pts.push({ x: x - f * len * (1 - j / 5), y: yy + 2 * Math.sin(j + seed), w: 2.6 * k * (j / 5) });
          solid(ctx, path(outline(pts).all), DEEP, 0.6 * k, RED, 0.6);
          solid(ctx, petal(x - f * len * (1.1 + 0.3 * (1 - k)), yy + 10 * (1 - k), 3, seed + i + 5 * k), '#f2a9bf', 0.8 * k);
        }
      },
      marks: {
        // where the hanging lines open: blossom, thrown out in a wheel
        blossom(ctx, m, q) {
          const k = out3(q / 0.5), a = Math.min(1, (1 - q) * 2.4);
          for (let i = 0; i < 34; i++) {
            const b = m.seed + i * 2.399, r = (20 + 210 * hash(m.seed + i)) * k, x = m.x + Math.cos(b + 0.7 * q) * r, y = m.y + Math.sin(b + 0.7 * q) * r * 0.8 + 70 * q * q;
            solid(ctx, petal(x, y, 5 + 5 * hash(m.seed + i * 3), b + 5 * q), i % 4 ? '#f2a9bf' : '#fbe3ea', a, '196,60,90', 0.6);
          }
        },
      },
      ult: {
        // every cut hangs as a thin red line, and all of them burst into blossom on the last
        cut(o) { LK.slit(this, o.x, o.y, o.ang, 600, 16, { hold: true, gold: o.i % 2 === 0 }); },
        end(o) {
          for (const a of [-0.62, Math.PI + 0.62]) LK.slit(this, o.x, o.y, a, 960, 26, { hold: true, gold: true });
          LK.split(); LK.mark(this, 'blossom', o.x, o.y, { life: 1.15 }); G.audio.play('lkPetals');
        },
      },
      // at rest: she turns the blade over and brushes a petal from it. (p: the pose as it stands; u: 0 to 1)
      fidget: (u, p) => { const e = seg(u, 0, 0.25) * (1 - seg(u, 0.75, 1)), t = seg(u, 0.35, 0.55) * (1 - seg(u, 0.6, 0.75)); return { fx: L(p.fx, 8, e), fy: L(p.fy, -27, e), bx: L(p.bx, 13 + 7 * t, e), by: L(p.by, -31 - 3 * t, e), ang: L(p.ang, -0.5, e) }; },
      fidgetFx(ctx, u) {
        const t = G.clamp((u - 0.2) / 0.75, 0, 1);
        if (t <= 0 || t >= 1) return;
        const on = Math.min(1, t / 0.3), off = Math.max(0, (t - 0.55) / 0.45);
        ctx.save(); solid(ctx, petal(20 + 12 * off + 5 * Math.sin(t * 9), -62 + 26 * on - 14 * off * (1 - off) + 26 * off * off, 2.4, t * 7), '#f2a9bf', Math.min(1, (1 - t) * 5), PALE, 0.4); ctx.restore();
      },
      // the flourish: the blade swept low behind her, flicked clean, and brought level before her face
      flourish: (k) => { const a = seg(k, 0, 0.45), b = seg(k, 0.45, 1); return { fx: L(L(6, -8, a), 8, b), fy: L(L(-30, -24, a), -37, b), bx: L(-4, 12, b), by: L(-25, -38, b), ang: L(L(2.45, 2.75, a), TAU - 0.12, b) }; }, // (it goes over the top, clear of the floor)
      snd: { slash: 'lkBrush', slash3: 'lkBrush2', dash: 'lkBrush', xCut: 'lkBrush', xLast: 'lkPetals', flare: 'lkBrush2', ult: 'lkBrush2', swOpen: 'lkBrush2', swDuet: 'lkBrush2', flourish: 'lkBrush' },
    });
  }

  // ================================================================== Starlit Paladin
  {
    const LIGHT = '255,214,120', IVORY = '#b9bcc4', SHADE = '#565d70', STEEL = '#858c9e', RIM = '150,112,40', BLUE = '#31406e';
    // one feather: its root at (x, y), along ang
    const feather = (x, y, len, w, ang) => {
      const p = new Path2D(), c = Math.cos(ang), s = Math.sin(ang), at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
      p.moveTo(...at(0, 0)); p.quadraticCurveTo(...at(len * 0.35, -w), ...at(len, 0)); p.lineTo(...at(len * 0.72, w * 0.42)); p.lineTo(...at(len * 0.68, w * 0.2)); p.quadraticCurveTo(...at(len * 0.3, w * 0.8), ...at(0, 0));
      return p;
    };
    // a wing: rows of feathers fanned from (x, y). f: which way it opens, k: how open, n: how many feathers have come
    function wing(ctx, x, y, R, f, k, n, a) {
      for (let row = 1; row >= 0; row--) {
        const N = row ? 9 : 7;
        for (let i = 0; i < N; i++) {
          const show = G.clamp(n * N - i, 0, 1);
          if (show <= 0) continue;
          const q = i / (N - 1), up = -1.32 + q * 1.75, shut = 1.25 + q * 0.2, an = L(shut, up, k), len = R * (row ? 1 - 0.42 * q : 0.58 - 0.2 * q) * show;
          const px = x + f * Math.cos(an) * R * 0.1, py = y + Math.sin(an) * R * 0.1;
          const ang = f > 0 ? an : Math.PI - an;
          solid(ctx, feather(px, py, len, R * 0.065 * f, ang), row ? '#434b66' : '#626b86', a, RIM, 1.6);
          ctx.strokeStyle = G.rgba(LIGHT, 0.4 * a); ctx.lineWidth = 1; line(ctx, [px, py, px + Math.cos(ang) * len * 0.85, py + Math.sin(ang) * len * 0.85]);
        }
      }
    }
    LK.add('paladin', {
      limb: { plate: '#a8a3b4', hi: '#b9b29c' },
      // a cut of overlapping feathers, spread like a wing along the way it goes
      band(ctx, pts, o) {
        const long = o.kind === 'slit' || o.kind === 'streak', n = long ? Math.round(G.clamp(Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) / 26, 8, 40)) : o.kind === 'ring' ? 14 : o.heavy ? 15 : 11, lift = 0.5 * o.k;
        // the bone runs down the inner edge; from it each feather reaches to the outer one, swept back along the cut
        const both = long || o.kind === 'thrust', sg = o.flip ? -1 : 1;
        if (both) solid(ctx, path(outline(pts, () => 0.3, () => 0.3).all), SHADE, o.a, LIGHT, 0.7);
        for (const s of both ? [1, -1] : [sg]) for (let i = 0; i < n; i++) {
          const u = 0.08 + 0.9 * (i + 0.5) / n, p = along(pts, u), w = p.w;
          if (w < 0.7) continue;
          const back = (both ? 2.4 : 1.5) - lift, root = both ? 0 : -0.95, deep = (both ? 0.95 : 1.85) * w;
          const rx = p.x + p.nx * s * w * root, ry = p.y + p.ny * s * w * root, dx = p.nx * s * deep - p.tx * deep * back, dy = p.ny * s * deep - p.ty * deep * back;
          solid(ctx, feather(rx, ry, Math.hypot(dx, dy), Math.max(1.6, w * 0.42) * -s, Math.atan2(dy, dx)), i % 2 ? IVORY : '#9aa0b0', o.a, RIM, 0.8);
        }
        ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'round';
        ctx.strokeStyle = G.rgba(LIGHT, 0.95 * o.a); ctx.lineWidth = o.heavy ? 2 : 1.3;
        const e = []; for (let i = 0; i <= 10; i++) { const p = along(pts, 0.2 + 0.78 * i / 10); const q = both ? 0 : -sg * 0.9; e.push(p.x + p.nx * p.w * q, p.y + p.ny * p.w * q); }
        line(ctx, e);
      },
      outBack(ctx, h, sw, hip) {
        // half a cape, from the far shoulder only
        solid(ctx, [-6.4, SHY - 1, -0.6, SHY - 1, -1.2, hip + 2, -3 - sw.b, hip + 13, -4.4 - sw.c, hip + 19, -13.4 - sw.c * 1.4, hip + 17, -12 - sw.b * 1.2, hip + 5, -8.8, SHY + 5], BLUE, 1, LIGHT, 0.8);
        ctx.strokeStyle = G.rgba(LIGHT, 0.75); ctx.lineWidth = 0.7; line(ctx, [-5.2 - sw.c, hip + 16.6, -12.6 - sw.c * 1.35, hip + 14.8]);
        ctx.strokeStyle = 'rgba(10,14,34,0.6)'; line(ctx, [-5, SHY + 4, -6.6 - sw.b, hip + 12]); line(ctx, [-7, SHY + 6, -10 - sw.b * 1.1, hip + 10]);
      },
      outBody(ctx, h, sw, hip) {
        // a skirt of plates, one over the next
        for (let r = 2; r >= 0; r--) for (const s of [0, 1]) {
          const y = hip - 1 + r * 3.1, x0 = s ? 0.2 : -5, x1 = s ? 5.2 : 0.6, d = (s ? sw.a : sw.b) * 0.14 * r;
          solid(ctx, [x0 - d, y, x1 - d + r * (s ? 0.6 : 0), y, x1 + 0.5 - d + r * (s ? 0.6 : 0), y + 3.4, (x0 + x1) / 2 - d, y + 5.2, x0 - 0.4 - d - r * (s ? 0 : 0.5), y + 3.4], r % 2 ? STEEL : IVORY, 1, RIM, 0.5);
        }
        // the breastplate, keeled, with a star cut in it
        solid(ctx, [-3.6, hip + 1, 3.9, hip + 1, 7, SHY + 3, 5.6, SHY - 1, 3, SHY - 3, -4.6, SHY - 2.4, -5.8, SHY + 2.4], SHADE, 1, RIM, 0.6);
        ctx.fillStyle = IVORY; ctx.fill(path([0.6, SHY - 2.8, 3, SHY - 3, 5.6, SHY - 1, 7, SHY + 3, 4.6, SHY + 8, 1.4, SHY + 9.6, 0.2, SHY + 3]));
        ctx.strokeStyle = G.rgba(RIM, 0.9); ctx.lineWidth = 0.6; line(ctx, [-4.8, SHY + 6, 0.4, SHY + 7.6, 5.4, SHY + 6.4]);
        ctx.fillStyle = BLUE; ctx.fill(path([3.2, SHY, 3.9, SHY + 2.7, 6, SHY + 3.4, 3.9, SHY + 4.2, 3.2, SHY + 7.2, 2.5, SHY + 4.2, 0.6, SHY + 3.4, 2.5, SHY + 2.7]));
        ctx.fillStyle = BLUE; ctx.fill(path([-3.8, hip - 2, 4.2, hip - 2.2, 4.2, hip + 0.4, -3.8, hip + 0.6]));
        ctx.fillStyle = G.rgba(LIGHT, 1); ctx.fillRect(1, hip - 2.3, 2.4, 3);
      },
      outPlate(ctx) {
        // three plates down the sword shoulder, each with a rim of gold
        for (let i = 2; i >= 0; i--) {
          const y = SHY - 3.6 + i * 2.6, g = 1 - 0.12 * i;
          solid(ctx, [0.4, y, 7.6 * g, y - 0.4, 11 * g, y + 3.2, 10.2 * g, y + 5, 5, y + 3.4, 0.6, y + 4], i % 2 ? STEEL : IVORY, 1, RIM, 0.6);
        }
        ctx.strokeStyle = G.rgba(LIGHT, 0.95); ctx.lineWidth = 0.8; line(ctx, [0.8, SHY - 3.4, 7.4, SHY - 3.8, 10.8, SHY - 0.5]);
      },
      outHead(ctx, h, hp) {
        // a closed helm, a cross of light in it, and a wing swept back from each side
        const w = hp[0] * 0.06 - 0.04 * hp[1];
        for (let i = 3; i >= 0; i--) solid(ctx, feather(-0.6, -2.4 + i * 0.5, 19 - 3.4 * i, 5.6 - 0.5 * i, Math.PI + 0.86 - i * 0.24 + w * (1 + i * 0.3)), i % 2 ? STEEL : '#c9ccd2', 1, RIM, 0.5);
        solid(ctx, [-5.2, 6.2, -6, -1.6, -4, -6.8, 0.4, -8.6, 4.8, -6.8, 7.2, -1.4, 6.6, 3.6, 3.6, 7.4, -1.6, 7], STEEL, 1, RIM, 0.7);
        ctx.fillStyle = IVORY; ctx.fill(path([0.2, -8.4, 4.8, -6.8, 7.2, -1.4, 6.6, 3.6, 3.6, 7.2, 2.2, 1, 1, -4]));
        ctx.fillStyle = '#0c0d1c'; ctx.fill(path([0, -3.3, 7, -2.7, 6.9, -0.9, 0.6, -1.3]));
        ctx.fill(path([3.4, -4.4, 4.7, -4.3, 4.7, 4.6, 3.6, 4.4]));
        solid(ctx, [-2.6, -7.4, 0.8, -11.2, 3.4, -7.4], '#c9ccd2', 1, RIM, 0.5);
        if (!LK.faint()) { glow(ctx, LIGHT, 4, -2, 8, 0.8); ctx.fillStyle = G.rgba('255,250,226', 1); ctx.fill(path([1.2, -2.7, 6.6, -2.3, 6.5, -1.4, 1.6, -1.7])); }
        ctx.strokeStyle = G.rgba(LIGHT, 0.95); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(-0.6, -15.4 + 0.5 * Math.sin(G.t * 2), 6.4, 1.8, -0.12, 0, TAU); ctx.stroke();
      },
      tail(ctx, h, pts) {
        // a long pennant in blue, hemmed in gold, forked at its end
        const n = pts.length, P1 = pts.map((p, i) => ({ x: p.x, y: p.y, w: L(2.6, 3.8, i / (n - 1)) })), o = outline(P1), e = along(P1, 0.86);
        solid(ctx, path(o.up.concat([e.x, e.y], o.dn)), BLUE, 1, LIGHT, 0.9);
        return true;
      },
      sword(ctx, len, gold) {
        // a broad, straight blade with a hollow down it, and a wide cross for a guard
        const c = gold ? GOLD : LIGHT;
        glow(ctx, c, len * 0.5, 0, len * 0.45, gold ? 0.4 : 0.18);
        ctx.fillStyle = '#26305a'; ctx.fillRect(-7, -1.3, 8, 2.6);
        solid(ctx, [-9.8, 0, -8.2, -2.1, -6.4, 0, -8.2, 2.1], '#f2d690', 1, RIM, 0.5);
        solid(ctx, [2, -3.4, len - 8, -2.9, len, 0, len - 8, 2.9, 2, 3.4], gold ? '#ffdc94' : IVORY, 1, gold ? '140,84,16' : RIM, 0.7);
        ctx.fillStyle = gold ? '#c98a2a' : SHADE; ctx.fill(path([3, -0.9, len * 0.66, -0.5, len * 0.72, 0, len * 0.66, 0.5, 3, 0.9]));
        solid(ctx, [0, -1.6, 0.6, -8.6, -0.8, -10, 3.6, -9.4, 3.2, -1.6, 3.2, 1.6, 3.6, 9.4, -0.8, 10, 0.6, 8.6, 0, 1.6], '#f2d690', 1, RIM, 0.6);
        ctx.fillStyle = BLUE; ctx.fill(path([0.2, 0, 1.7, -1.6, 3.2, 0, 1.7, 1.6]));
      },
      spear(ctx, len, a, gold) {
        // a banner spear: winged at the head, its banner streaming back
        const c = gold ? GOLD : LIGHT;
        solid(ctx, [-10, -1.5, -len, -1.2, -len, 1.2, -10, 1.5], '#d8c48c', a, RIM, 0.7);
        const b = [-15, 1.4];
        for (let i = 0; i <= 5; i++) b.push(-17 - i * 4, 9 + 1.8 * Math.sin(G.t * 11 - i * 1.1) - (i === 5 ? 3 : 0));
        b.push(-33, 5, -38, 1.4);
        solid(ctx, b, BLUE, a, LIGHT, 0.8);
        for (const s of [-1, 1]) solid(ctx, feather(-5, 0, 15, 3.4 * s, Math.PI + 0.55 * s), IVORY, a, RIM, 0.6);
        solid(ctx, [14, 0, 0, -4.8, -12, -2, -12, 2, 0, 4.8], gold ? '#ffdc94' : '#cfc6de', a, c, 1.2);
      },
      cross(ctx, r, lean, a, c) {
        for (const s of [-1, 1]) solid(ctx, feather(-r, 0, r * 2, r * 0.2 * s, 0), s > 0 ? IVORY : STEEL, a, RIM, 0.8);
        ctx.strokeStyle = G.rgba(c, a); ctx.lineWidth = 1.1; line(ctx, [-r, 0, r, 0]);
      },
      smear(ctx, x, y, f, k, seed) {
        for (let i = 0; i < 5; i++) solid(ctx, feather(x - f * 4, y - 12 - i * 10, (28 + 26 * hash(seed + i)) * (0.5 + 0.5 * k), 5 * k * (i % 2 ? 1 : -1), f > 0 ? Math.PI + 0.1 * (i - 2) : -0.1 * (i - 2)), i % 2 ? IVORY : STEEL, 0.55 * k, RIM, 0.5);
      },
      marks: {
        fall(ctx, m, q) { // feathers let go as the wings fold
          for (let i = 0; i < 18; i++) {
            const s = hash(m.seed + i), x = m.x + (s - 0.5) * 430 + 16 * Math.sin(q * 7 + i * 2), y = m.y - 130 + 170 * hash(m.seed + i * 3) + 150 * q * (0.5 + s);
            solid(ctx, feather(x, y, 15 + 8 * s, 4.4, 1.2 + 0.8 * Math.sin(q * 6 + i)), i % 3 ? IVORY : STEEL, Math.min(1, (1 - q) * 3) * Math.min(1, q * 8), RIM, 0.6);
          }
        },
      },
      ult: {
        // each cut sets more of the feathers of two great wings behind the foe. The last folds them shut on it.
        start(o) {
          this.st = { x: o.x, y: o.y, n: 0, shown: 0, end: 0 };
          const s = this.st;
          LK.scene(6, (ctx, age, m) => {
            s.shown += (s.n - s.shown) * 0.2;
            const t = s.end ? G.t - s.end : 0, k = s.end ? 1 - out3(t / 0.2) : 0.55 + 0.45 * out3(age / 0.8), a = s.end ? Math.max(0, 1 - Math.max(0, t - 0.35) / 0.4) : 1;
            if (s.end && t > 0.75) m.life = 0;
            for (const f of [-1, 1]) wing(ctx, s.x + f * 16, s.y - 20, 350, f, k, s.shown, a);
          });
        },
        cut(o) { if (this.st) { this.st.n = (o.i + 1) / 8; this.st.x = o.bx; this.st.y = o.by; } LK.slit(this, o.x, o.y, o.ang, 600, 20, { life: 0.3 }); },
        end(o) {
          if (this.st) { this.st.end = G.t; this.st.x = o.x; this.st.y = o.y; }
          for (const a of [-0.62, Math.PI + 0.62]) LK.slit(this, o.x, o.y, a, 960, 30, { life: 0.4, gold: true });
          LK.mark(this, 'fall', o.x, o.y, { life: 1.3 }); G.audio.play('lkWings');
        },
      },
      // at rest: the sword stood upright before her, both hands on it, her head bowed to it
      fidget: (u, p) => { const e = seg(u, 0, 0.28) * (1 - seg(u, 0.74, 1)); return { fx: L(p.fx, 9, e), fy: L(p.fy, -31, e), bx: L(p.bx, 8.6, e), by: L(p.by, -27.5, e), ang: L(p.ang, -Math.PI / 2, e) }; },
      fidgetFx(ctx, u) { const e = seg(u, 0.25, 0.45) * (1 - seg(u, 0.6, 0.8)); if (e > 0.02) glow(ctx, LIGHT, 9, -70, 9 * e, 0.8 * e); },
      // the flourish: out in a salute, up before the helm, and raised
      flourish: (k) => { const a = seg(k, 0, 0.4), b = seg(k, 0.5, 1); return { fx: L(L(11, 7, a), 6, b), fy: L(L(-30, -35, a), -47, b), bx: L(-5, 4, b * 0.3), by: -26, ang: L(L(0.1, -1.5, a), -1.4, b) }; },
      snd: { slash: 'lkFeather', slash3: 'lkFeather2', dash: 'lkFeather', xCut: 'lkFeather', xLast: 'lkWings', flare: 'lkFeather2', ult: 'lkWings', swOpen: 'lkFeather2', swDuet: 'lkFeather2', flourish: 'lkFeather' },
    });
  }

  // ================================================================== Ascendant: the sun's crown round a dark moon
  {
    const VIO = '226,200,255', SUN = '255,222,150', PALE = '#bcb0d4', NIGHT = '#1a1330', MIDV = '#5b4a86', RIM = '190,150,70';
    const ray = (x, y, a, r0, r1, w) => [x + Math.cos(a - w) * r0, y + Math.sin(a - w) * r0, x + Math.cos(a) * r1, y + Math.sin(a) * r1, x + Math.cos(a + w) * r0, y + Math.sin(a + w) * r0];
    LK.add('ascendant-vesper', {
      limb: { plate: '#a99dc4', hi: '#c9ac70' },
      // a dark crescent with the sun's edge on it, and short rays off its outer side
      band(ctx, pts, o) {
        const n = o.kind === 'slit' || o.kind === 'streak' ? 0 : o.heavy ? 9 : 6, all = new Path2D();
        for (let i = 0; i < n; i++) {
          const p = along(pts, 0.14 + 0.8 * i / n), s = o.flip ? -1 : 1, b = p.w * 0.35, t = p.w * (0.62 + 0.38 * hash(o.seed + i)), hw = Math.min(2.6, p.w * 0.2);
          all.addPath(path([p.x - p.tx * hw - p.nx * b * -s, p.y - p.ty * hw - p.ny * b * -s, p.x + p.nx * s * t, p.y + p.ny * s * t, p.x + p.tx * hw - p.nx * b * -s, p.y + p.ty * hw - p.ny * b * -s]));
        }
        if (n) solid(ctx, all, '#f0cf86', o.a, null);
        const body = outline(pts, () => (n ? 0.6 : 0.95), () => 0.95);
        solid(ctx, path(body.all), NIGHT, o.a, VIO, o.heavy ? 1.6 : 1.1);
        ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'round';
        ctx.strokeStyle = G.rgba(SUN, o.a); ctx.lineWidth = o.heavy ? 2.6 : 1.7;
        const e = o.flip ? body.dn.slice() : body.up.slice(); line(ctx, n ? e.slice(4, -4) : mid(pts, 0.08, 0.92, 8));
      },
      outBack(ctx, h, sw, hip) {
        // a cloak cut into broad rays, each its own length and tipped in gold
        for (const [x0, x1, tip, y, s, lit] of [[-9.6, -5.2, -13.6, 13, sw.c * 1.4, 0], [-3.4, 2.6, 0.4, 11, sw.b, 0], [-8, -2.4, -9.6, 21, sw.c * 1.3, 1], [-5.4, 0.6, -4.2, 19, sw.c, 0]]) {
          const tx = tip - s, ty = hip + y, at = (q, e) => [L(e, tx, q), L(SHY + 4, ty, q)];
          solid(ctx, [x0, SHY + 2, x1, SHY + 1, ...at(0.6, x1 + 0.6), tx, ty, ...at(0.6, x0 - 0.8)], lit ? '#2c2250' : NIGHT, 1, VIO, 0.4);
          solid(ctx, [...at(0.72, x1), tx, ty, ...at(0.72, x0), ...at(0.8, (x0 + x1) / 2)], '#e2bd70', 1, RIM, 0.3);
        }
      },
      outBody(ctx, h, sw, hip) {
        solid(ctx, [-3.6, hip - 1.5, 4, hip - 1.5, 4.6 - sw.c * 0.5, hip + 9, 2.4 - sw.b * 0.5, hip + 5.6, 0.2 - sw.c * 0.7, hip + 13, -1.8 - sw.b * 0.7, hip + 6, -4.4 - sw.c, hip + 10], MIDV, 1, SUN, 0.6);
        ctx.fillStyle = '#3a2f5c'; ctx.fill(path([-3.3, hip + 2, 3.7, hip + 2, 5.9, SHY + 1, 3.4, SHY - 2.6, -4.4, SHY - 2, -5.4, SHY + 2]));
        solid(ctx, [6.2, SHY + 1, 3.4, SHY - 2.8, -0.8, SHY - 2.5, -1.6, SHY + 4, 1.8, SHY + 9.4, 5, SHY + 7], PALE, 1, RIM, 0.6);
        ctx.strokeStyle = G.rgba(SUN, 1); ctx.lineWidth = 1.4; line(ctx, [-3.4, hip - 1, 3.8, hip - 1.6]);
        // an eclipse on the breast
        const r = new Path2D(); for (let i = 0; i < 8; i++) r.addPath(path(ray(2.6, SHY + 3.4, i * TAU / 8 + 0.2, 2, i % 2 ? 3.4 : 4.4, 0.24)));
        ctx.fillStyle = G.rgba(SUN, 1); ctx.fill(r);
        ctx.fillStyle = NIGHT; ctx.beginPath(); ctx.arc(2.6, SHY + 3.4, 2, 0, TAU); ctx.fill();
      },
      outPlate(ctx) {
        // a dark crescent over a pale plate, its upper horn standing clear of the shoulder
        solid(ctx, [0.6, SHY - 3.4, 6, SHY - 4, 9.6, SHY - 1, 10, SHY + 3.2, 5.6, SHY + 2, 1.6, SHY + 3], PALE, 1, RIM, 0.6);
        solid(ctx, [10.6, SHY - 10, 9.4, SHY - 5.4, 5.6, SHY - 1.8, 0.8, SHY - 0.6, 5, SHY + 1.2, 9.8, SHY - 0.8, 12, SHY - 5], NIGHT, 1, SUN, 0.6);
      },
      outHead(ctx, h, hp) {
        // a ring of rays stands behind the hood
        const all = new Path2D(), br = Math.sin(G.t * 2) * 0.5;
        for (let i = 0; i < 9; i++) all.addPath(path(ray(-2, -4.4, -Math.PI * 0.98 + i * 0.36, 9, (i % 2 ? 13 : 17) + br, 0.1)));
        solid(ctx, all, '#f0cf86', 1, RIM, 0.4);
        ctx.strokeStyle = G.rgba(SUN, 1); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(-2, -4.4, 9.4, -Math.PI * 1.04, -0.02); ctx.stroke();
        solid(ctx, [-5.6, 5.4, -7.4, -0.6, -5.8 + hp[0] * 0.3, -6.4 + hp[1] * 0.3, -9.6 + hp[0] * 0.7, -10.6 + hp[1] * 0.7, -2, -9.6, 3.6, -8.4, 8, -3.4, 7.1, 2.8, 4.4, 6.6, 0, 4.8], PALE, 1, RIM, 0.7);
        ctx.fillStyle = '#8573b2'; ctx.fill(path([-5.6, 5, -7, -0.6, -5.6, -6, -1.4, -7.6, -2.6, -1, -1, 4.6]));
        ctx.fillStyle = '#0a0716'; ctx.fill(path([0.6, -5.8, 5.2, -4.8, 7, -0.8, 6.2, 3.2, 3.4, 4.8, 1.2, 1.4]));
        solid(ctx, [1, 1, 6.7, -0.2, 6.2, 3.2, 3.4, 5], '#3a2f5c', 1, SUN, 0.4);
        LK.eyes(ctx, h, 1.8, -2, 0.75);
      },
      tail(ctx, h, pts) {
        // two streams of the corona, one long and one short
        const n = pts.length;
        const P1 = pts.map((p, i) => ({ x: p.x, y: p.y, w: 3.4 * Math.sin(Math.PI * Math.min(0.94, 0.25 + 0.75 * i / (n - 1))) + 0.2 }));
        const P2 = pts.slice(0, 8).map((p, i) => ({ x: p.x, y: p.y + 2.6 + 1.7 * i, w: 2.2 * (1 - i / 8) + 0.2 }));
        solid(ctx, path(outline(P2).all), '#f0cf86', 1, RIM, 0.5);
        solid(ctx, path(outline(P1).all), PALE, 1, RIM, 0.7);
        ctx.strokeStyle = G.rgba(SUN, 0.9); ctx.lineWidth = 0.8; line(ctx, mid(P1, 0.05, 0.9, 10));
        return true;
      },
      sword(ctx, len, gold) {
        // a narrow blade with a dark heart, and half a sun for a guard
        const c = gold ? GOLD : SUN;
        glow(ctx, c, len * 0.5, 0, len * 0.42, gold ? 0.4 : 0.18);
        ctx.fillStyle = NIGHT; ctx.fillRect(-7, -1.2, 8, 2.4);
        solid(ctx, [2, -2.6, len * 0.6, -2.2, len, 0, len * 0.6, 2.2, 2, 2.6], gold ? '#ffdc94' : PALE, 1, gold ? '140,84,16' : RIM, 0.6);
        ctx.fillStyle = gold ? '#b5761c' : NIGHT; ctx.fill(path([4, -0.9, len * 0.5, -0.8, len * 0.8, 0, len * 0.5, 0.8, 4, 0.9]));
        const g = new Path2D(); for (const s of [-1, 1]) { g.addPath(path([0, s * 1.2, 3, s * 1.4, 6.4, s * 7.6, 1.8, s * 4.8])); g.addPath(path([2.4, s * 1.2, 5, s * 1.4, 9, s * 4.4])); }
        solid(ctx, g, '#f0cf86', 1, RIM, 0.5);
        ctx.fillStyle = NIGHT; ctx.beginPath(); ctx.arc(1, 0, 2, 0, TAU); ctx.fill(); ctx.strokeStyle = G.rgba(c, 1); ctx.lineWidth = 0.7; ctx.stroke();
      },
      spear(ctx, len, a, gold) {
        solid(ctx, [-10, -1.4, -len, 0, -10, 1.4], PALE, a, RIM, 0.6);
        const g = new Path2D(); for (let i = -2; i <= 2; i++) if (i) g.addPath(path(ray(-9, 0, Math.PI + i * 0.5, 4, 13 - Math.abs(i) * 1.4, 0.2)));
        solid(ctx, g, '#f0cf86', a, RIM, 0.5);
        solid(ctx, [14, 0, -2, -4.4, -9, -5.4, -13, 0, -9, 5.4, -2, 4.4], NIGHT, a, gold ? GOLD : SUN, 1.5);
        solid(ctx, [10, 0, -2, -1.6, -8, 0, -2, 1.6], gold ? '#ffdc94' : PALE, a);
      },
      cross(ctx, r, lean, a, c) {
        solid(ctx, [-r, 0, -r * 0.2, -r * 0.17, r, 0, -r * 0.2, r * 0.1], NIGHT, a, c, 1.2);
        ctx.strokeStyle = G.rgba(SUN, a); ctx.lineWidth = 1.3; line(ctx, [-r * 0.9, -0.6, -r * 0.2, -r * 0.15, r * 0.92, -0.4]);
      },
      smear(ctx, x, y, f, k, seed) {
        for (let i = 0; i < 3; i++) {
          const r = 17 + 2 * i, cx = x - f * (10 + 15 * i), p = new Path2D(), b = f > 0 ? Math.PI : 0;
          p.arc(cx, y - 32, r, b - 1.15, b + 1.15); p.arc(cx + f * 6, y - 32, r * 0.93, b + 1.02, b - 1.02, true); p.closePath();
          solid(ctx, p, i % 2 ? '#f0cf86' : NIGHT, 0.6 * k * (1 - 0.22 * i), SUN, 0.8);
        }
      },
      marks: {
        // the ring, whole: its rays go out from it and it closes
        corona(ctx, m, q) {
          const k = out3(q / 0.3), a = Math.min(1, (1 - q) * 2.2), all = new Path2D();
          for (let i = 0; i < 24; i++) all.addPath(path(ray(m.x, m.y, i * TAU / 24 + 0.25 * q, 132, 132 + (i % 2 ? 34 : 72) * k * (1 - 0.5 * q), 0.035)));
          solid(ctx, all, '#f0cf86', a, RIM, 0.8);
          ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = G.rgba(SUN, a); ctx.lineWidth = 5 * (1 - q) + 1;
          ctx.beginPath(); ctx.arc(m.x, m.y, 130, 0, TAU); ctx.stroke();
        },
      },
      ult: {
        // each cut leaves an arc of one ring round the foe; the last closes it, with a dark moon behind
        start(o) {
          const s = this.st = { x: o.x, y: o.y, n: 0, shown: 0, end: 0 };
          LK.scene(6, (ctx, age, m) => {
            s.shown += (s.n - s.shown) * 0.25;
            const t = s.end ? G.t - s.end : 0, a = s.end ? Math.max(0, 1 - Math.max(0, t - 0.3) / 0.5) : 1;
            if (s.end && t > 0.8) m.life = 0;
            const d = new Path2D(); d.arc(s.x, s.y, 126 * out3(age / 0.4), 0, TAU);
            ctx.globalAlpha *= a; ctx.fillStyle = '#0a0718'; ctx.fill(d);
            ctx.lineCap = 'butt';
            for (let i = 0; i < 8; i++) {
              const g = G.clamp(s.shown * 8 - i, 0, 1);
              if (g <= 0) continue;
              const b = (i * 5 % 8) * TAU / 8 - Math.PI / 2;
              ctx.strokeStyle = '#5b4a86'; ctx.lineWidth = 15; ctx.beginPath(); ctx.arc(s.x, s.y, 130, b, b + TAU / 8 * g * 0.97); ctx.stroke();
              ctx.strokeStyle = G.rgba(SUN, 1); ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(s.x, s.y, 131, b, b + TAU / 8 * g * 0.97); ctx.stroke();
            }
          });
        },
        cut(o) { if (this.st) { this.st.n = (o.i + 1) / 8; this.st.x = o.bx; this.st.y = o.by; } LK.slit(this, o.x, o.y, o.ang, 600, 16, { life: 0.3 }); },
        end(o) {
          if (this.st) { this.st.end = G.t; this.st.x = o.x; this.st.y = o.y; }
          for (const a of [-0.62, Math.PI + 0.62]) LK.slit(this, o.x, o.y, a, 960, 26, { life: 0.45, gold: true });
          LK.mark(this, 'corona', o.x, o.y, { life: 0.9 }); G.audio.play('lkCorona');
        },
      },
      // at rest: she traces a small ring in the air with the point, and it lights
      fidget: (u, p) => { const e = seg(u, 0, 0.2) * (1 - seg(u, 0.8, 1)), t = G.clamp((u - 0.2) / 0.5, 0, 1) * TAU; return { fx: L(p.fx, 9 + 1.6 * Math.cos(t), e), fy: L(p.fy, -33 + 1.6 * Math.sin(t), e), bx: p.bx, by: p.by, ang: L(p.ang, -0.5 + 0.16 * Math.sin(t), e) }; },
      fidgetFx(ctx, u) {
        const t = G.clamp((u - 0.2) / 0.5, 0, 1), a = 1 - seg(u, 0.72, 0.95);
        if (t <= 0 || a <= 0.01) return;
        ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha *= a; ctx.strokeStyle = G.rgba(SUN, 1); ctx.lineWidth = 1.3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(46, -52, 5.6, 0, TAU * t); ctx.stroke(); ctx.restore();
      },
      // the flourish: the blade goes once round in front of her, a full ring, and stops overhead
      flourish: (k) => { const a = seg(k, 0, 1), ang = -1.5 + a * TAU; return { fx: 7 + Math.cos(ang) * 4, fy: -47 + Math.sin(ang) * 2, bx: -5, by: L(-24, -32, a), ang }; }, // (high, so that the point clears the floor)
      snd: { slash: 'lkSun', slash3: 'lkSun2', dash: 'lkSun', xCut: 'lkSun', xLast: 'lkCorona', flare: 'lkSun2', ult: 'lkCorona', swOpen: 'lkSun2', swDuet: 'lkSun2', flourish: 'lkSun' },
    });
  }

  // ------------------------------------------------------------------ sounds, all quiet
  const A = G.audio, S = A.synth;
  A.define('lkBrush', () => S.noise({ dur: 0.13, vol: 0.05, type: 'bandpass', f0: 2100, f1: 800, q: 1.2, attack: 0.02 }));
  A.define('lkBrush2', () => { S.noise({ dur: 0.2, vol: 0.06, type: 'bandpass', f0: 2400, f1: 520, q: 1, attack: 0.02 }); S.tone({ type: 'triangle', f0: 330, f1: 294, dur: 0.22, vol: 0.03 }); });
  A.define('lkPetals', () => { for (let i = 0; i < 9; i++) S.noise({ dur: 0.07, delay: i * 0.035, vol: 0.045, type: 'bandpass', f0: 1700 + 300 * ((i * 4) % 7), q: 1.4, attack: 0.015 }); for (const [f, d] of [[440, 0], [523, 0.09], [698, 0.18]]) S.tone({ type: 'triangle', f0: f, dur: 0.6, vol: 0.035, delay: d }); });
  A.define('lkFeather', () => S.noise({ dur: 0.12, vol: 0.05, type: 'lowpass', f0: 1300, f1: 500, q: 0.8, attack: 0.03 }));
  A.define('lkFeather2', () => { S.noise({ dur: 0.2, vol: 0.06, type: 'lowpass', f0: 1500, f1: 420, q: 0.8, attack: 0.04 }); S.tone({ type: 'sine', f0: 880, dur: 0.3, vol: 0.02 }); });
  A.define('lkWings', () => { for (let i = 0; i < 3; i++) S.noise({ dur: 0.22, delay: i * 0.12, vol: 0.08 - i * 0.015, type: 'lowpass', f0: 900, f1: 240, q: 1, attack: 0.06 }); for (const f of [523, 659, 784]) S.tone({ type: 'sine', f0: f, dur: 0.9, vol: 0.028, attack: 0.08 }); });
  A.define('lkSun', () => S.tone({ type: 'sine', f0: 1180, f1: 1320, dur: 0.14, vol: 0.022, attack: 0.02 }));
  A.define('lkSun2', () => { S.tone({ type: 'sine', f0: 660, f1: 740, dur: 0.26, vol: 0.03, attack: 0.03 }); S.tone({ type: 'sine', f0: 990, f1: 1110, dur: 0.24, vol: 0.018, attack: 0.04 }); });
  A.define('lkCorona', () => { for (const [f, d] of [[294, 0], [440, 0.05], [587, 0.1], [880, 0.15]]) S.tone({ type: 'sine', f0: f, f1: f * 1.01, dur: 1, vol: 0.035, attack: 0.1, delay: d }); });
  Object.assign(A.vary, { lkBrush: 2, lkBrush2: 1.5, lkFeather: 2, lkFeather2: 1.5, lkSun: 2, lkSun2: 1.5 });
})();
