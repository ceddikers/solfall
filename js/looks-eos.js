// Solfall - Eos's costumes as whole skins (v3.5): Thunder Iaido, Ink Wanderer, Ascendant.
// What each name is for, and the rules they keep, are in looks.js. The notches and the gold on his sheath, the cracks
// in his greatsword, and the line under what he owes are drawn over these as they always were: they are read.
'use strict';
(function () {
  const LK = G.looks, { path, line, glow, solid, outline, along, mid, hash, rnd, L } = LK;
  const SHY = -39, TAU = Math.PI * 2, GOLD = LK.GOLD;
  const out3 = (k) => G.ease.outCubic(G.clamp(k, 0, 1));
  const seg = (u, a, b) => { const x = G.clamp((u - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  // the sheath's own outline (player.js drawScabbard), and the katana's, as much of it as shows (len)
  const sheath = (Ln) => { const p = new Path2D(); p.moveTo(-0.6, -2.1); p.quadraticCurveTo(Ln * 0.6, -2.3, Ln, -3.1); p.lineTo(Ln + 1.2, -1.2); p.quadraticCurveTo(Ln * 0.6, 1.7, -0.6, 2.1); p.closePath(); return p; };
  function steel(len, tip) {
    const p = new Path2D(), e = 1.8 + len, b = len * 0.045;
    p.moveTo(1.8, -1.5);
    if (tip) { p.quadraticCurveTo(1.8 + len * 0.6, -1.5 - b * 0.2, e, -1.2 - b); p.lineTo(e - 3, 1.2 - b * 0.8); p.quadraticCurveTo(1.8 + len * 0.55, 1.5 - b * 0.1, 1.8, 1.5); } else { p.lineTo(e, -1.5); p.lineTo(e, 1.5); p.lineTo(1.8, 1.5); }
    p.closePath();
    return p;
  }
  const temper = (ctx, len) => { const b = len * 0.045; ctx.beginPath(); ctx.moveTo(3.2, -0.3); ctx.quadraticCurveTo(1.8 + len * 0.6, -0.4 - b * 0.15, len - 2.2, -0.3 - b * 0.7); ctx.stroke(); };
  function grip(ctx, wrap, dark) {
    ctx.fillStyle = dark; ctx.fillRect(-9.6, -1.4, 9.8, 2.8);
    ctx.strokeStyle = wrap; ctx.lineWidth = 0.7; for (const x of [-8.4, -6, -3.6]) { line(ctx, [x, -1.4, x + 1.8, 1.4]); line(ctx, [x + 1.8, -1.4, x, 1.4]); }
  }
  // the hilt of the greatsword is drawn by forms.js. A costume's: { pts: its outline, draw, guard, metal }
  // His flourish: the blade comes out of the sheath in the first fifth, then goes where the costume says: [fx, fy, ang]
  const drawn = (k, p) => { const a = seg(k, 0, 0.22); return { free: [L(9.1, p[0], a), L(-23.3, p[1], a), L(2.72, p[2], a)], vis: 36 * a }; };

  // ================================================================== Thunder Iaido
  {
    const YEL = '255,232,110', HOT = '255,246,190', D0 = '#0c0b20', D1 = '#1d1b4a', D2 = '#37318a', D3 = '#5f57b4', BRASS = '#c9a640', RIM = '104,78,20';
    // a jagged line from (x0, y0) to (x1, y1)
    const zag = (x0, y0, x1, y1, amp, n, seed) => { const o = [], dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1; for (let i = 0; i <= n; i++) { const q = i / n, j = i && i < n ? (i % 2 ? 1 : -1) * amp * (0.4 + 0.6 * hash(seed + i)) : 0; o.push(x0 + dx * q - dy / d * j, y0 + dy * q + dx / d * j); } return o; };
    // a drum, seen nearly from the side, with three commas turning on its face
    function drum(ctx, x, y, r, rot, front) {
      const p = new Path2D(); p.ellipse(x, y, r, r * 0.92, 0, 0, TAU);
      solid(ctx, p, front ? D2 : D1, 1, YEL, 0.7);
      ctx.fillStyle = front ? BRASS : '#75602a'; ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0, TAU); ctx.fill();
      ctx.fillStyle = D0;
      for (let i = 0; i < 3; i++) { const a = rot + i * TAU / 3, cx = x + Math.cos(a) * r * 0.34, cy = y + Math.sin(a) * r * 0.34; ctx.beginPath(); ctx.arc(cx, cy, r * 0.19, 0, TAU); ctx.fill(); ctx.fill(path([cx + Math.cos(a) * r * 0.18, cy + Math.sin(a) * r * 0.18, x + Math.cos(a + 1.15) * r * 0.64, y + Math.sin(a + 1.15) * r * 0.64, cx - Math.cos(a) * r * 0.1, cy - Math.sin(a) * r * 0.1])); }
    }
    // a curl of cloud
    const cloud = (x, y, r, seed) => { const p = new Path2D(); for (let i = 0; i < 5; i++) { const a = seed + i * 1.3; p.moveTo(x + Math.cos(a) * r * 0.7 + r * 0.6, y + Math.sin(a) * r * 0.35); p.arc(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.35, r * (0.45 + 0.2 * hash(seed + i)), 0, TAU); } return p; };
    const T = LK.add('thunder', {
      // a jagged blade of indigo, yellow along one edge; a fork opens off it and snaps shut
      band(ctx, pts, o) {
        const z = (u, i) => (i % 2 ? 0.98 : 0.42), y = (u, i) => (i % 2 ? 0.3 : 0.9), fine = [], N = o.kind === 'slit' ? 18 : 11;
        for (let i = 0; i <= N; i++) { const p = along(pts, i / N); fine.push({ x: p.x, y: p.y, w: p.w }); }
        const b = outline(fine, z, y);
        solid(ctx, path(b.all), D1, o.a, D3, 1);
        ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
        ctx.strokeStyle = G.rgba(YEL, o.a); ctx.lineWidth = o.heavy ? 2.2 : 1.5;
        const c = []; for (let i = 0; i <= N; i++) { const p = along(pts, i / N), j = (i % 2 ? 0.34 : -0.34) * p.w; c.push(p.x + p.nx * j, p.y + p.ny * j); }
        line(ctx, c);
        if (o.kind !== 'streak' && !o.held) { // the fork: open at first, shut by the middle of its life
          const open = Math.max(0, 1 - o.k * 2.4);
          if (open > 0.05) for (const u of o.heavy ? [0.35, 0.55, 0.74] : [0.45, 0.68]) { const p = along(pts, u), s = hash(o.seed + u) > 0.5 ? 1 : -1, l = p.w * open; line(ctx, [p.x, p.y, p.x + p.nx * s * l * 0.5 + p.tx * l * 0.5, p.y + p.ny * s * l * 0.5 + p.ty * l * 0.5, p.x + p.nx * s * l * 0.5 + p.tx * l * 0.15, p.y + p.ny * s * l * 0.5 + p.ty * l * 0.15, p.x + p.nx * s * l * 0.96 + p.tx * l * 0.7, p.y + p.ny * s * l * 0.96 + p.ty * l * 0.7]); }
        }
      },
      outBack(ctx, h, sw, hip) {
        // a coat split to the waist, its two tails thrown out on the wind and cut like bolts
        const g = 1.4 * Math.sin(G.t * 5);
        solid(ctx, [-4.6, SHY + 2, 1, SHY + 1, 0.6, hip, -2 - sw.b, hip + 7, 0.4 - sw.b, hip + 9, -3.6 - sw.c + g * 0.4, hip + 18, -4.4 - sw.c, hip + 11, -6 - sw.b, hip + 10], D0, 1, YEL, 0.6);
        solid(ctx, [-4.8, SHY + 2, -1.4, SHY + 4, -4, hip + 1, -9 - sw.b, hip + 7, -7.4 - sw.b, hip + 9.4, -16 - sw.c * 1.2, hip + 16 + g, -12 - sw.c, hip + 9 + g * 0.5, -14.4 - sw.c, hip + 7.6 + g * 0.5, -9.6 - sw.a, hip - 3, -7.8, SHY + 8], D1, 1, YEL, 0.7);
        drum(ctx, -7, SHY + 0.6, 4.6, G.t * 0.8, false);
      },
      outBody(ctx, h, sw, hip) {
        solid(ctx, [-4.6, hip - 1, 4.8, hip - 1, 6.4 - sw.a * 0.3, hip + 10, 3 - sw.a * 0.3, hip + 7.6, 1.2 - sw.a * 0.3, hip + 10.4, -1.2 - sw.a * 0.5, hip + 7.8, -3 - sw.a * 0.5, hip + 10.8, -6 - sw.a * 0.6, hip + 8.6], D1, 1, YEL, 0.5);
        solid(ctx, [-3.6, hip + 1, 4, hip + 1, 6, SHY + 1, 3.6, SHY - 2.6, -4.4, SHY - 2, -5.2, SHY + 2], D2, 1, D3, 0.4);
        ctx.fillStyle = D0; ctx.fill(path([6, SHY + 1, 3.6, SHY - 2.6, 0.6, SHY - 2.4, -0.6, SHY + 4, 1.2, SHY + 5, -1.8, hip - 2, 4, hip - 2]));
        ctx.lineJoin = 'miter'; ctx.strokeStyle = G.rgba(YEL, 0.95); ctx.lineWidth = 1; line(ctx, [0.8, SHY - 2.2, -0.6, SHY + 4, 1.4, SHY + 5.2, -1.8, hip - 2.4]);
        // a wide sash of brass cloth, tied in two sharp ends
        solid(ctx, [-4.2, hip - 3.2, 4.6, hip - 3.4, 4.6, hip + 1, -4.2, hip + 1.2], BRASS, 1, RIM, 0.5);
        ctx.strokeStyle = G.rgba(RIM, 1); ctx.lineWidth = 0.6; line(ctx, [-4, hip - 1, -2, hip - 2, 0, hip - 0.4, 2, hip - 1.8, 4.4, hip - 0.8]);
        solid(ctx, [-2, hip - 2, 0, hip - 1.4, -2 - sw.c * 0.5, hip + 3.6, -0.4 - sw.c * 0.5, hip + 4.2, -3.6 - sw.c * 0.8, hip + 10, -3 - sw.c * 0.6, hip + 5, -4.2 - sw.c * 0.5, hip + 4.4], BRASS, 1, RIM, 0.5);
      },
      sleeve(ctx, h, o) {
        const k = o.k, mx = L(k.jx, k.ex, 0.5), my = L(k.jy, k.ey, 0.5), b = o.sw.b;
        if (o.front) drum(ctx, o.sx + 0.4, o.sy + 0.6, 4.8, -G.t * 0.8, true);
        solid(ctx, [k.jx - 0.4, k.jy - 2, L(k.jx, k.ex, 0.78), L(k.jy, k.ey, 0.78) - 1.4, mx + 0.6 - b * 0.2, my + 4, mx + 1.4 - b * 0.2, my + 4.6, mx - 1.6 - b * 0.4, my + 8.6, mx - 1.8 - b * 0.3, my + 5.6, k.jx - 2.2, k.jy + 3], o.front ? D2 : D1, 1, YEL, 0.5);
      },
      outHead(ctx, h, hat) {
        solid(ctx, [-5.6, 3.8, -7.2, -1, -4.8, -4.8, 3.6, -5, 5.6, -1.8, 2.4, -3.2, -1.6, -2.6, -3, 1.2, -5.6, 7.4], '#0f0e26', 1, D3, 0.4);
        ctx.fillStyle = '#07060f'; ctx.fill(path([-0.8, -3.6, 4, -4, 6.2, -1.2, 5.8, 3.2, 3.2, 5.4, -0.2, 3.6]));
        solid(ctx, [0.2, 1.4, 3, 0.4, 4, 1.4, 6.1, 0.4, 5.8, 3.4, 3.2, 5.6, 0, 3.6], D2, 1, YEL, 0.35);
        LK.eyes(ctx, h, 1.1, -1.3, 0.9);
        ctx.save(); ctx.translate(0, -3.2); ctx.rotate(0.07 + hat);
        // a pointed hat, its brim notched, a bolt standing from its crown
        solid(ctx, [-14, -0.6, -8.6, -3.4, -9, -4.4, -1.4, -10.6, 1.2, -10.8, 8, -5.4, 7.6, -4.4, 16, -1.6, 14.6, -0.2, 8, 0.2, 7, 1, -5, 1, -6, 0.2, -12.6, 0.4], D2, 1, YEL, 0.8);
        ctx.fillStyle = D3; ctx.fill(path([1.2, -10.8, 8, -5.4, 7.6, -4.4, 15.4, -1.6, 5, -4.2]));
        ctx.strokeStyle = 'rgba(6,5,20,0.6)'; ctx.lineWidth = 0.6; line(ctx, [-0.8, -10, -6, -0.2]); line(ctx, [0.2, -10, 1.6, -0.2]);
        solid(ctx, [0.6, -10, -2.6, -15, 0.2, -14.8, -1.8, -20.4, 4, -13.6, 1.4, -13.8, 3.2, -10], BRASS, 1, RIM, 0.5);
        ctx.restore();
      },
      tail(ctx, h, pts) {
        for (const [n0, o, w, f] of [[8, 5, 1.6, D2], [pts.length, 0, 2.3, BRASS]]) {
          const P1 = pts.slice(0, n0).map((p, i) => ({ x: p.x, y: p.y + o * i / n0 + (i % 2 ? 1.5 : -1.5) * Math.min(1, i / 3), w: w * (1 - 0.8 * i / n0) + 0.2 }));
          solid(ctx, path(outline(P1).all), f, 1, f === D2 ? YEL : RIM, 0.5);
        }
        return true;
      },
      katana(ctx, len, gold, tip) {
        const c = gold ? GOLD : YEL;
        grip(ctx, BRASS, D0);
        if (len > 0.4) { glow(ctx, c, 2 + len * 0.55, 0, Math.max(5, len * 0.5), gold ? 0.45 : 0.25); solid(ctx, steel(len, tip), gold ? '#ffdc94' : '#a9a8c8', 1, gold ? '140,84,16' : '70,64,150', 0.6); if (len > 8) { ctx.lineJoin = 'miter'; ctx.strokeStyle = gold ? '#8a5a10' : D2; ctx.lineWidth = 0.8; line(ctx, zag(4, -0.2, len - 3, -0.3 - len * 0.03, 0.7, 12, 2)); } }
        solid(ctx, [0.2, -5.4, 2.6, -1.8, 1.4, -1.4, 2.4, 2, 0.6, 5.4, 0.8, 1.6, -0.6, 1.2], gold ? '#ffdc94' : BRASS, 1, RIM, 0.5); // the guard, a bolt
      },
      scabbard(ctx, Ln) {
        solid(ctx, sheath(Ln), D0, 1, YEL, 0.6);
        ctx.fillStyle = BRASS; ctx.fillRect(-0.8, -2.5, 2.6, 5); ctx.fill(path([Ln - 6, -2.9, Ln - 3, -1.4, Ln - 4, -0.8, Ln - 1, 0, Ln + 1.4, -1.2, Ln, -3.1]));
      },
      great: {
        metal: '55,49,138',
        pts: [6, -3.8, 20, -4.6, 24, -7.4, 27, -5, 38, -6, 43, -9, 46, -6.6, 62, -2.6, 55, 2.6, 57, 4.4, 45, 8.2, 41, 5.4, 37, 7.6, 22, 5, 18, 6.4, 6, 4],
        draw(ctx, gold, c, hot, lw, shape) {
          shape(ctx, this.pts); ctx.fillStyle = D1; ctx.fill(); ctx.strokeStyle = G.rgba(c, 1); ctx.lineWidth = 1 * lw; ctx.lineJoin = 'miter'; ctx.stroke();
          shape(ctx, [8, 2, 20, 3, 24, 5, 38, 5.4, 41, 3.6, 46, 6, 54, 3.6, 52, 1.6, 61, -2.4, 55, 2.6, 57, 4.4, 45, 8.2, 41, 5.4, 37, 7.6, 22, 5, 18, 6.4, 8, 4]); ctx.fillStyle = gold ? '#ffdc94' : '#9b9ac0'; ctx.fill();
          ctx.strokeStyle = G.rgba(c, 0.9); ctx.lineWidth = 1 * lw; ctx.beginPath(); const z = zag(14, -0.8, 55, -2, 1.7, 9, 4); ctx.moveTo(z[0], z[1]); for (let i = 2; i < z.length; i += 2) ctx.lineTo(z[i], z[i + 1]); ctx.stroke();
        },
        guard(ctx, gold, c, hot, shape) {
          // storm cloud gathered round the guard, lit now and then from inside
          const lit = Math.sin(G.t * 7) > 0.86 || Math.sin(G.t * 11.3) > 0.93;
          for (const [x, y, r, s] of [[7, -8, 5, 1], [9, 7, 5, 4], [3, 0, 5.6, 2]]) { const p = cloud(x + Math.sin(G.t + s) * 0.6, y, r, s); ctx.fillStyle = lit ? D3 : '#17153c'; ctx.fill(p); }
          shape(ctx, [3.6, -9.4, 8, -5, 5.8, -4, 8.2, 1, 6, 1.6, 7.6, 9.4, 3.4, 3, 4.6, 2, 2.8, -3]); ctx.fillStyle = gold ? '#ffdc94' : BRASS; ctx.fill(); ctx.strokeStyle = G.rgba(RIM, 1); ctx.lineWidth = 0.6; ctx.stroke();
        },
      },
      debt(ctx, beat, OWE, OWEHOT) { solid(ctx, [1.6, -8.4, -4.2, 0.6, -0.6, 0.2, -2.2, 7.6, 4.2, -1.6, 0.6, -1.2], G.rgba(OWE, beat), 1, '40,10,14', 1.1); ctx.strokeStyle = G.rgba(OWEHOT, beat); ctx.lineWidth = 0.8; line(ctx, [0.4, -5, -2.2, -0.4]); },
      smear(ctx, x, y, f, k, seed) {
        for (let i = 0; i < 3; i++) { const z = zag(x + f * 6, y - 14 - 17 * i, x - f * (42 + 22 * hash(seed + i)), y - 12 - 17 * i, 4, 6, seed + i), pts = []; for (let j = 0; j < z.length; j += 2) pts.push({ x: z[j], y: z[j + 1], w: 2.6 * k * (1 - j / z.length) + 0.1 }); solid(ctx, path(outline(pts).all), i === 1 ? BRASS : D2, 0.65 * k, i === 1 ? YEL : D3, 0.7); }
      },
      marks: {
        // the one line across the arena. It only hangs there. (o.gone: it has been let go)
        bolt(ctx, m, q) {
          const a = m.gone ? Math.max(0, 1 - (G.t - m.gone) / 0.2) : 1;
          ctx.translate(m.x, m.y); ctx.rotate(m.ang); ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
          const g = out3(q * m.life / 0.07), z = zag(-1400 * g, 0, 1400 * g, 0, 13, 46, m.seed);
          ctx.strokeStyle = G.rgba('55,49,138', a); ctx.lineWidth = 6; line(ctx, z); ctx.strokeStyle = G.rgba(YEL, a); ctx.lineWidth = 1.8; line(ctx, z);
        },
        // when it lands: the same line, broad, with forks off it that shut one after the next
        strike(ctx, m, q) {
          const a = Math.min(1, (1 - q) * 2), w = 17 * (1 - q) + 2;
          ctx.translate(m.x, m.y); ctx.rotate(m.ang);
          const z = zag(-1400, 0, 1400, 0, 20, 34, m.seed), pts = []; for (let j = 0; j < z.length; j += 2) pts.push({ x: z[j], y: z[j + 1], w });
          solid(ctx, path(outline(pts).all), D1, a, YEL, 2);
          ctx.lineJoin = 'miter'; ctx.strokeStyle = G.rgba(YEL, a); ctx.lineWidth = 2.4;
          for (let i = 0; i < 12; i++) {
            const open = 1 - G.clamp(q * 2.6 - i * 0.1, 0, 1), s = i % 2 ? 1 : -1, x = (i - 5.5) * 130;
            if (open > 0.03) line(ctx, zag(x, 0, x + 90 * open, s * 170 * open * (0.6 + 0.5 * hash(m.seed + i)), 13 * open, 6, m.seed + i));
          }
        },
      },
      ult: {
        // storm cloud closes over the whole arena, behind everything that fights. One line, in silence, and the thunder late.
        start() {
          const s = this.st = { end: 0 };
          LK.scene(7, (ctx, age, m) => {
            const t = s.end ? G.t - s.end : 0, k = out3(age / 0.5) * (s.end ? 1 - G.clamp((t - 0.35) / 0.5, 0, 1) : 1);
            if (s.end && t > 0.85) { m.life = 0; return; }
            ctx.globalAlpha *= k; ctx.fillStyle = 'rgba(4,4,16,0.72)'; ctx.fillRect(G.cam.x - 80, -80, G.W + 160, G.H + 160);
            const lit = s.end && t < 0.4 ? 1 - t / 0.4 : 0;
            for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) {
              const x = G.cam.x - 60 + i * 175 + 60 * j + 26 * Math.sin(G.t * 0.5 + i + j), y = 34 + j * 64 - 120 * (1 - k) + 12 * Math.sin(i * 2.3);
              ctx.fillStyle = lit && (i + j) % 3 === 0 ? D2 : j ? '#15133a' : '#0f0d2a'; ctx.fill(cloud(x, y, 92 - 14 * j, i * 1.7 + j));
            }
          });
        },
        line(o) { if (LK.marks.length < 30) LK.mark(T, 'bolt', o.x, o.y, { ang: o.ang, life: 3 }); },
        end(o) {
          if (this.st) this.st.end = G.t;
          for (const m of LK.marks) if (m.kind === 'bolt') { m.gone = G.t; m.life = G.t - m.t0 + 0.25; }
          LK.mark(T, 'strike', o.x, o.y, { ang: o.ang, life: 0.75 }); G.audio.play('lkThunder');
        },
      },
      // at rest: the guard thumbed well clear, a spark along the bare steel, and home
      fidget: (u, p, h) => {
        const e = seg(u, 0, 0.22) * (1 - seg(u, 0.74, 0.86));
        if (h.weapon === 'greatsword') return { fx: L(p.fx, 8, e), fy: L(p.fy, -30, e), ang: L(p.ang, -1.3, e) };
        return { out: 8 * e, tilt: 0.28 * e, dx: 2 * e };
      },
      fidgetFx(ctx, u, h) {
        const t = G.clamp((u - 0.28) / 0.34, 0, 1);
        if (t <= 0 || t >= 1) return;
        ctx.save(); ctx.lineJoin = 'miter'; ctx.strokeStyle = G.rgba(YEL, 1 - t * 0.6); ctx.lineWidth = 1.1;
        if (h.weapon === 'greatsword') line(ctx, zag(12, -46 - 34 * t, 14, -58 - 34 * t, 3, 5, Math.floor(G.t * 24))); else line(ctx, zag(8, -24, 17, -29 - 4 * t, 2, 5, Math.floor(G.t * 24)));
        ctx.restore();
      },
      // the flourish: three still points with nothing between them, and a spark at each
      flourish: (k, p, h) => {
        const a = seg(k, 0.3, 0.36), b = seg(k, 0.62, 0.68), q = [L(L(11, 9, a), 5, b), L(L(-30, -41, a), -47, b), L(L(0.15, -0.8, a), -1.5, b)];
        return h.weapon === 'greatsword' ? { fx: q[0] - 1, fy: Math.min(-30, q[1]), ang: L(L(-2.5, -0.3, seg(k, 0, 0.2)), q[2], a) } : drawn(k, q);
      },
      flourishFx(ctx, k) {
        ctx.save(); ctx.lineJoin = 'miter'; ctx.lineWidth = 1.3;
        for (const [at, x0, y0, x1, y1] of [[0.3, 20, -32, 48, -24], [0.62, 18, -50, 38, -72], [0.9, 2, -70, 8, -98]]) { const a = 1 - Math.abs(k - at - 0.05) / 0.07; if (a > 0) { ctx.strokeStyle = G.rgba(YEL, a); line(ctx, zag(x0, y0, x1, y1, 4, 6, at * 20)); } }
        ctx.restore();
      },
      snd: { slash: 'lkSpark', slash3: 'lkSpark2', dash: 'lkSpark', iai: 'lkSpark2', draw: 'lkSpark', flare: 'lkSpark2', greatSwing: 'lkRumble', greatRip: 'lkSpark2', reckSplit: 'lkThunder', ult: 'lkRumble', swOpen: 'lkSpark2', swDuet: 'lkSpark2', flourish: 'lkSpark' },
    });
  }

  // ================================================================== Ink Wanderer
  {
    const PAPER = '#b4b0a8', PAPER2 = '#87837d', INK = '#0b0a0e', INK2 = '#25232a', EDGE = '214,210,204', SEAL = '#a8242e', SEALRGB = '230,40,50';
    // a brush stroke along points, with dry hairs at its end. rim: a thin line of paper round it, so it shows on the dark
    function stroke(ctx, pts, a, seed, o) {
      o = o || {};
      const b = outline(pts, (u, i) => 0.84 + 0.16 * Math.sin(u * 5 + seed) - 0.4 * hash(seed + i) * u, (u, i) => 0.92 - 0.42 * hash(seed + i * 3) * u);
      solid(ctx, path(b.all), o.fill || INK, a, o.rim || EDGE, o.w || 0.9);
      ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'butt';
      const g = ctx.globalAlpha; ctx.globalAlpha = g * a;
      for (let j = 0; j < (o.hairs == null ? 5 : o.hairs); j++) {
        const off = -0.75 + 1.5 * (j + 0.5) / 5, u0 = 0.35 + 0.35 * hash(seed + j * 7), l = [];
        for (let i = 0; i <= 5; i++) { const p = along(pts, L(u0, Math.min(1, u0 + 0.3 + 0.2 * hash(seed + j)), i / 5)); l.push(p.x + p.nx * p.w * off, p.y + p.ny * p.w * off); }
        ctx.strokeStyle = o.hair || 'rgba(190,186,178,0.7)'; ctx.lineWidth = 0.6 + 0.7 * hash(seed + j * 2); line(ctx, l);
      }
      ctx.globalAlpha = g;
    }
    const blot = (x, y, r, seed) => { const p = new Path2D(); for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU, q = r * (0.75 + 0.4 * hash(seed + i % 10)); if (i) p.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else p.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); return p; };
    // a red seal, its mark his own: a low sun over two strokes
    function seal(ctx, x, y, r, rot, a) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      solid(ctx, [-r, -r * 0.94, r * 0.96, -r, r, r * 0.97, -r * 0.95, r], SEAL, a, SEALRGB, Math.max(0.4, r * 0.06));
      ctx.globalAlpha *= a; ctx.strokeStyle = '#d3c5ba'; ctx.lineWidth = r * 0.17; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.arc(0, -r * 0.04, r * 0.42, Math.PI, TAU); ctx.stroke();
      line(ctx, [-r * 0.64, r * 0.14, r * 0.64, r * 0.1]); line(ctx, [-r * 0.4, r * 0.54, r * 0.44, r * 0.5]);
      ctx.restore();
    }
    const T = LK.add('ink', {
      limb: { plate: '#8f8b85', hi: '#a5a19a' },
      // one stroke of a dry brush. It drips, and fades.
      band(ctx, pts, o) {
        stroke(ctx, pts, o.a, o.seed, { w: o.heavy ? 1.2 : 0.9, hairs: o.kind === 'streak' ? 2 : 5 });
        if (o.kind === 'streak' || o.kind === 'ring') return;
        for (let i = 0; i < (o.heavy ? 6 : 4); i++) {
          const p = along(pts, 0.2 + 0.7 * hash(o.seed + i * 3)), f = (8 + 22 * hash(o.seed + i)) * o.k;
          if (o.kind === 'cut') solid(ctx, [p.x - 1, p.y, p.x + 1, p.y, p.x + 0.6, p.y + f, p.x, p.y + f + 3, p.x - 0.6, p.y + f], INK, o.a, EDGE, 0.4);
        }
      },
      outBack(ctx, h, sw, hip) {
        // a loose robe, left as separate strokes of the brush at its hem
        for (const [x, y, s, w, f] of [[-13, 15, sw.c * 1.3, 3.4, INK2], [-8.6, 19, sw.c * 1.1, 3.8, INK], [-4, 16, sw.c, 3.4, INK2], [0.4, 13, sw.b, 3, INK]]) {
          const pts = []; for (let i = 0; i <= 6; i++) { const q = i / 6; pts.push({ x: L(-4 + x * 0.14, x - s, q * q * 0.5 + q * 0.5), y: L(SHY + 4, hip + y, q), w: w * (0.8 + 0.4 * Math.sin(q * 3)) * (1 - 0.7 * q * q * q) }); }
          stroke(ctx, pts, 1, x * 3 + 60, { w: 0.4, hairs: 2, fill: f });
        }
        seal(ctx, -5.8 - sw.a * 0.5, SHY + 9.4, 2.9, 0.08, 1);
      },
      outBody(ctx, h, sw, hip) {
        solid(ctx, [-4.6, hip - 1, 4.8, hip - 1, 6.2 - sw.a * 0.3, hip + 9.5, 3.6 - sw.a * 0.3, hip + 8, 1.4 - sw.a * 0.3, hip + 10.6, -1.4 - sw.a * 0.5, hip + 8.6, -3.4 - sw.a * 0.5, hip + 11, -6 - sw.a * 0.6, hip + 8.6], INK2, 1, EDGE, 0.4);
        solid(ctx, [-3.6, hip + 1, 4, hip + 1, 6, SHY + 1, 3.6, SHY - 2.6, -4.4, SHY - 2, -5.2, SHY + 2], INK, 1, EDGE, 0.4);
        ctx.fillStyle = PAPER; ctx.fill(path([6, SHY + 1, 3.6, SHY - 2.6, 1, SHY - 2.4, -2, hip - 2, 3.8, hip - 2]));
        // the folds, put in with the point of the brush
        for (const [x0, y0, x1, y1, w] of [[3.8, SHY - 2, 0.8, SHY + 7, 0.9], [5, SHY + 2, 1.6, hip - 3, 0.7], [0.8, SHY - 2.2, -2.2, hip - 2, 1.2]]) { const p = []; for (let i = 0; i <= 4; i++) p.push({ x: L(x0, x1, i / 4) + Math.sin(i * 1.4) * 0.3, y: L(y0, y1, i / 4), w: w * (1 - 0.7 * i / 4) }); ctx.fillStyle = INK; ctx.fill(path(outline(p).all)); }
        solid(ctx, [-4.2, hip - 2.8, 4.6, hip - 3, 4.6, hip + 0.6, -4.2, hip + 0.8], PAPER2, 1, '40,38,42', 0.5);
        solid(ctx, [-1.4, hip - 2, 0.2, hip - 1.4, -0.6 - sw.c * 0.6, hip + 7.4, -1.8 - sw.c * 0.6, hip + 8.6, -2 - sw.c * 0.5, hip + 5], SEAL, 1, SEALRGB, 0.4);
      },
      sleeve(ctx, h, o) {
        const k = o.k, pts = [], b = o.sw.b;
        for (let i = 0; i <= 5; i++) { const q = i / 5; pts.push({ x: L(L(o.sx, k.jx, Math.min(1, q * 2)), L(k.jx, k.ex, 0.6), Math.max(0, q * 2 - 1)) - 1.4 * q - b * 0.3 * q, y: L(L(o.sy, k.jy, Math.min(1, q * 2)), L(k.jy, k.ey, 0.6), Math.max(0, q * 2 - 1)) + 3.4 * q, w: 2.2 + 2.6 * q }); }
        stroke(ctx, pts, 1, o.front ? 11 : 23, { w: 0.45, hairs: o.front ? 3 : 1, fill: o.front ? INK : INK2 });
      },
      outHead(ctx, h, hat) {
        ctx.fillStyle = INK; ctx.fill(path([-5.6, 3.8, -7.4, -1, -4.8, -4.8, 3.6, -5, 5.6, -1.8, 2.4, -3.2, -1.6, -2.6, -3.4, 1.2, -4.4, 6.4]));
        ctx.fillStyle = '#060508'; ctx.fill(path([-0.8, -3.6, 4, -4, 6.2, -1.2, 5.8, 3.2, 3.2, 5.4, -0.2, 3.6, -3, 0.6]));
        solid(ctx, [0.4, 1, 6.1, 0.2, 5.8, 3.2, 3.2, 5.4, 0, 3.4], INK2, 1, EDGE, 0.35);
        LK.eyes(ctx, h, 1.1, -1.3, 0.85);
        ctx.save(); ctx.translate(0, -3.2); ctx.rotate(0.07 + hat);
        // a hat of torn paper over bent ribs: a piece is gone from its brim, and one rib shows
        ctx.strokeStyle = PAPER2; ctx.lineWidth = 0.7; line(ctx, [0, -9.4, -10.8, 0.6]); line(ctx, [0.6, -9.4, -7.4, 0.8]);
        solid(ctx, [-14, -1, -10, -4, -9.2, -2.4, -7.8, -3.4, -7, -1.6, -5, -3, -1.6, -9.6, 1.4, -10, 6.6, -6.4, 15, -2, 13.4, -1.2, 14.2, -0.2, 8, 0.4, 6.6, -0.4, 4.4, 0.6, -4, 0.6, -5.4, -0.8, -7.4, 0.4], PAPER, 1, '30,28,32', 0.7);
        ctx.fillStyle = PAPER2; ctx.fill(path([-1.6, -9.6, 0, -9.8, 0.4, 0.4, -4, 0.6, -5, -3]));
        const p = []; for (let i = 0; i <= 5; i++) p.push({ x: 3 + i * 1.8, y: -6.6 + i * 1.1, w: 0.9 * (1 - i / 6) }); ctx.fillStyle = INK; ctx.fill(path(outline(p).all));
        // a long red cord
        const w = Math.sin(G.t * 4) * 1.4;
        ctx.strokeStyle = G.rgba(SEALRGB, 0.95); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6, 0.4); ctx.quadraticCurveTo(-11, 6 + w, -9.5 + w, 15); ctx.stroke();
        ctx.fillStyle = SEAL; ctx.beginPath(); ctx.ellipse(-9.5 + w, 16.6, 1.3, 2.4, 0, 0, TAU); ctx.fill();
        ctx.restore();
      },
      tail(ctx, h, pts) {
        const n = pts.length;
        stroke(ctx, pts.slice(0, 7).map((p, i) => ({ x: p.x, y: p.y + 2 + i * 1.6, w: 1.8 * (1 - i / 7) + 0.2 })), 1, 8, { w: 0.4, hairs: 0, fill: INK2 });
        stroke(ctx, pts.map((p, i) => ({ x: p.x, y: p.y, w: 2.9 * Math.sin(Math.PI * Math.min(0.97, 0.2 + 0.8 * i / (n - 1))) + 0.2 })), 1, 4, { w: 0.6, hairs: 4 });
        return true;
      },
      katana(ctx, len, gold, tip) {
        const c = gold ? GOLD : EDGE;
        grip(ctx, PAPER, INK);
        if (len > 0.4) { glow(ctx, c, 2 + len * 0.55, 0, Math.max(5, len * 0.5), gold ? 0.45 : 0.16); solid(ctx, steel(len, tip), gold ? '#ffdc94' : INK, 1, gold ? '140,84,16' : EDGE, 0.8); if (len > 8) { ctx.strokeStyle = gold ? '#8a5a10' : PAPER; ctx.lineWidth = 0.6; temper(ctx, len); } }
        const g = new Path2D(); g.ellipse(1, 0, 1.3, 3.8, 0, 0, TAU); solid(ctx, g, gold ? '#ffdc94' : INK2, 1, c, 0.6);
      },
      scabbard(ctx, Ln) {
        solid(ctx, sheath(Ln), INK, 1, EDGE, 0.7);
        ctx.fillStyle = PAPER2; ctx.fillRect(-0.8, -2.5, 2.4, 5); ctx.strokeStyle = G.rgba(SEALRGB, 1); ctx.lineWidth = 1; line(ctx, [2.6, -2.2, 3.2, 2.6]); line(ctx, [3, 2.4, 4.4, 6.4]);
      },
      great: {
        metal: '37,35,42',
        // one great brush stroke: loaded at the guard, dry and split at its end
        pts: [6, -4, 14, -5.4, 28, -5, 40, -6.6, 50, -6.2, 62, -3.4, 54, -2.4, 63, -0.6, 53, 0.8, 60, 3, 50, 3.4, 54, 6.6, 42, 6.6, 34, 7.8, 20, 6, 6, 4.4],
        draw(ctx, gold, c, hot, lw, shape) {
          shape(ctx, this.pts); ctx.fillStyle = gold ? '#4a3510' : INK; ctx.fill(); ctx.strokeStyle = G.rgba(gold ? c : EDGE, 1); ctx.lineWidth = 0.9 * lw; ctx.stroke();
          ctx.strokeStyle = gold ? G.rgba(GOLD, 0.9) : 'rgba(190,186,178,0.75)'; ctx.lineWidth = 0.8 * lw; ctx.beginPath();
          for (const [x0, x1, y] of [[34, 58, -3.8], [28, 60, -1], [38, 56, 1.8], [24, 46, 4.4], [12, 30, -3]]) { ctx.moveTo(x0, y); ctx.lineTo(x1, y - 0.4); }
          ctx.stroke();
        },
        guard(ctx, gold, c, hot, shape) {
          shape(ctx, [3.4, -8.6, 6.8, -8, 7.4, 0, 6.6, 8.4, 3.6, 8.8, 4.4, 0]); ctx.fillStyle = gold ? '#ffdc94' : PAPER; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.7; ctx.stroke();
          seal(ctx, 13, -0.2, 2.9, Math.PI / 2, 1);
        },
      },
      debt(ctx, beat) { ctx.globalAlpha *= beat; seal(ctx, 0, 0, 5, 0.1, 1); },
      smear(ctx, x, y, f, k, seed) {
        for (let i = 0; i < 3; i++) { const pts = []; for (let j = 0; j <= 6; j++) pts.push({ x: x + f * (8 - j * (9 + 4 * hash(seed + i))), y: y - 14 - 17 * i + 2 * Math.sin(j + seed), w: (4.2 - 0.5 * j) * k }); stroke(ctx, pts, 0.65 * k, seed + i, { w: 0.6, hairs: 3 }); }
      },
      marks: {
        wash(ctx, m, q) { // ink thrown out from where the stroke lands
          const k = out3(q / 0.3), a = Math.min(1, (1 - q) * 2);
          for (let i = 0; i < 26; i++) { const b = m.seed + i * 2.4, r = (30 + 230 * hash(m.seed + i)) * k; solid(ctx, blot(m.x + Math.cos(b) * r, m.y + Math.sin(b) * r * 0.7 + 50 * q * q, (3 + 9 * hash(i * 3)) * (1 - 0.5 * q), i), INK, a, EDGE, 0.7); }
        },
        hang(ctx, m, q) { // the line, before it lands: a hair of ink
          const a = m.gone ? Math.max(0, 1 - (G.t - m.gone) / 0.15) : 1;
          ctx.translate(m.x, m.y); ctx.rotate(m.ang); const g = out3(q * m.life / 0.08);
          ctx.strokeStyle = G.rgba(EDGE, a); ctx.lineWidth = 4.4; line(ctx, [-1400 * g, 0, 1400 * g, 0]); ctx.strokeStyle = INK; ctx.globalAlpha *= a; ctx.lineWidth = 2.6; line(ctx, [-1400 * g, 0, 1400 * g, 0]);
        },
      },
      ult: {
        // the arena becomes a painting, behind everything that fights, kept dim. One stroke splits it, and a seal is set in the corner.
        start() {
          const s = this.st = { end: 0, x: 0, y: 0, ang: 0 };
          LK.scene(8, (ctx, age, m) => {
            const t = s.end ? G.t - s.end : 0, k = out3(age / 0.6), x0 = G.cam.x - 80, W = G.W + 160;
            if (s.end && t > 1.05) { m.life = 0; return; }
            ctx.globalAlpha *= k * (s.end ? 1 - G.clamp((t - 0.65) / 0.4, 0, 1) : 1);
            const paint = () => {
              ctx.fillStyle = '#413f3d'; ctx.fillRect(x0, -80, W, G.H + 160);
              ctx.fillStyle = '#3a3836'; for (let i = 0; i < 24; i++) ctx.fillRect(x0 + hash(i) * W, hash(i * 3) * G.H, 40 + 90 * hash(i * 7), 1.2);
              // a red sun, and hills in washes, darker as they come nearer
              ctx.fillStyle = '#6e1c24'; ctx.beginPath(); ctx.arc(G.cam.x + 890, 205, 84 * k, 0, TAU); ctx.fill();
              for (let j = 0; j < 3; j++) {
                const base = 420 + j * 92, p = [x0, G.H + 80];
                for (let i = 0; i <= 26; i++) { const u = i / 26; p.push(x0 + W * u, base - (150 - 34 * j) * k * Math.pow(Math.abs(Math.sin(u * (3.3 + j * 1.6) + j * 2.1)), 1.5) - 16 * hash(i + j * 40)); }
                p.push(x0 + W, G.H + 80); ctx.fillStyle = ['#302e2f', '#211f22', '#131216'][j]; ctx.fill(path(p));
              }
              // one bare branch, put in with a few strokes
              ctx.fillStyle = '#0d0c10';
              for (const [ax, ay, bx, by, w] of [[-40, 60, 330, 150, 13], [150, 106, 300, 40, 7], [230, 126, 400, 250, 6], [90, 92, 140, 200, 5]]) { const pts = []; for (let i = 0; i <= 7; i++) { const u = i / 7; if (u > k * 1.4) break; pts.push({ x: G.cam.x + L(ax, bx, u), y: L(ay, by, u) + 9 * Math.sin(u * 7 + ax), w: w * (1 - 0.85 * u) }); } if (pts.length > 1) ctx.fill(path(outline(pts).all)); }
            };
            if (!s.end) paint();
            else {
              // the halves either side of the stroke come apart
              const d = 34 * out3(t / 0.2), c = Math.cos(s.ang), n = Math.sin(s.ang), R = 2600;
              for (const sd of [-1, 1]) {
                ctx.save(); ctx.beginPath(); ctx.moveTo(s.x - c * R, s.y - n * R); ctx.lineTo(s.x + c * R, s.y + n * R); ctx.lineTo(s.x + c * R - n * R * sd, s.y + n * R + c * R * sd); ctx.lineTo(s.x - c * R - n * R * sd, s.y - n * R + c * R * sd); ctx.closePath();
                ctx.clip(); ctx.translate(c * d * sd - n * d * 0.6 * sd, n * d * sd + c * d * 0.6 * sd); paint(); ctx.restore();
              }
              const z = t < 0.28 ? 0 : 1 + 0.9 * Math.max(0, 1 - (t - 0.28) / 0.09);
              if (z) seal(ctx, G.cam.x + G.W - 120, 600, 40 * z, -0.06, 1);
            }
          });
        },
        line(o) { LK.mark(T, 'hang', o.x, o.y, { ang: o.ang, life: 3 }); },
        end(o) {
          if (this.st) Object.assign(this.st, { end: G.t, x: o.x, y: o.y, ang: o.ang });
          for (const m of LK.marks) if (m.kind === 'hang') { m.gone = G.t; m.life = G.t - m.t0 + 0.2; }
          LK.slit(T, o.x, o.y, o.ang, 2800, 44, { life: 0.6, gold: true }); LK.mark(T, 'wash', o.x, o.y, { life: 0.9 }); G.audio.play('lkSeal');
        },
      },
      // at rest: one hand lifted, a single stroke drawn on the air, left there to fade
      fidget: (u, p, h) => {
        const e = seg(u, 0, 0.2) * (1 - seg(u, 0.72, 0.95)), t = seg(u, 0.22, 0.55);
        if (h.weapon === 'greatsword') return { fx: L(p.fx, 7, e), fy: L(p.fy, -29, e), ang: L(p.ang, L(-1.1, -0.5, t), e) };
        return { hand: [9 + 4 * t, -44 + 6 * Math.sin(Math.PI * t) + 4 * t, e] };
      },
      fidgetFx(ctx, u, h) {
        const t = seg(u, 0.22, 0.55), a = 1 - seg(u, 0.75, 0.98), big = h.weapon === 'greatsword';
        if (t <= 0.04 || a <= 0.02) return;
        const pts = []; for (let i = 0; i <= 8; i++) { const q = i / 8 * t, b = -1.1 + 0.6 * q; pts.push({ x: big ? 7 + 66 * Math.cos(b) : 19 + 19 * q, y: big ? -29 + 66 * Math.sin(b) : -50 + 9 * q * q, w: 1.9 * Math.sin(Math.PI * (0.15 + 0.75 * i / 8)) }); }
        ctx.save(); stroke(ctx, pts, a, 6, { w: 0.5, hairs: 2 }); ctx.restore();
      },
      // the flourish: one slow, round stroke in front of him, all but closed, and the blade held where it ends
      flourish: (k, p, h) => {
        const a = seg(k, 0.15, 0.85), ang = -0.2 - a * 5.6;
        if (h.weapon === 'greatsword') return { fx: 4 + Math.cos(ang) * 2, fy: -50, ang: -2.4 + 2.1 * a };
        return drawn(k, [8 + Math.cos(ang) * 3, -50 + Math.sin(ang) * 1.5, ang]);
      },
      flourishFx(ctx, k, h) {
        const a = seg(k, 0.15, 0.85), big = h.weapon === 'greatsword', b0 = big ? -2.4 : -0.2, db = big ? 2.1 : -5.6, r = big ? 66 : 41;
        if (a <= 0.03) return;
        const pts = []; for (let i = 0; i <= 22; i++) { const b = b0 + db * a * i / 22; pts.push({ x: (big ? 4 : 8) + Math.cos(b) * r, y: -50 + Math.sin(b) * r, w: 2.8 * Math.sin(Math.PI * (0.12 + 0.8 * i / 22)) }); }
        ctx.save(); stroke(ctx, pts, 0.9, 3, { w: 0.6, hairs: 4 }); ctx.restore();
      },
      snd: { slash: 'lkInk', slash3: 'lkInk2', dash: 'lkInk', iai: 'lkInk2', draw: 'lkInk', flare: 'lkInk2', greatSwing: 'lkInk2', greatRip: 'lkInk2', oweHold: 'lkStamp', reckSplit: 'lkInk2', ult: 'lkInk2', swOpen: 'lkInk2', swDuet: 'lkInk2', flourish: 'lkInk2' },
    });
  }

  // ================================================================== Ascendant: a thin ring of sun, and the horizon it makes
  {
    const VIO = '226,200,255', SUN = '255,222,150', PALE = '#b5a9cd', SHADE = '#6c5f93', NIGHT = '#17112c', MIDV = '#4b3f72', GOLDF = '#d2ac60', RIM = '160,126,60';
    const T = LK.add('ascendant-eos', {
      limb: { plate: '#a99dc4', hi: '#c9ac70' },
      // a narrow arc: dark within, one clean edge of sun, and a finer one beside it
      band(ctx, pts, o) {
        const s = o.flip ? -1 : 1, thin = (u) => 0.3 + 0.5 * Math.sin(Math.PI * u);
        solid(ctx, path(outline(pts, thin, thin).all), NIGHT, o.a, VIO, 0.8);
        ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'round';
        for (const [off, w, c] of [[0.62, o.heavy ? 2.6 : 1.8, SUN], [0.95, 0.8, VIO], [-0.7, 0.8, SUN]]) {
          const l = []; for (let i = 0; i <= 14; i++) { const p = along(pts, 0.04 + 0.92 * i / 14); l.push(p.x + p.nx * p.w * off * s, p.y + p.ny * p.w * off * s); }
          ctx.strokeStyle = G.rgba(c, o.a); ctx.lineWidth = w; line(ctx, l);
        }
      },
      outBack(ctx, h, sw, hip) {
        // one thin, perfect ring stands behind him and his hat, with one bead going round it
        for (const [c, w] of [['110,80,30', 2.2], [SUN, 1.1]]) { ctx.strokeStyle = G.rgba(c, 1); ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, -52.6, 17.4, 0, TAU); ctx.stroke(); }
        const bd = G.t * 0.5; ctx.fillStyle = GOLDF; ctx.beginPath(); ctx.arc(Math.cos(bd) * 17.4, -52.6 + Math.sin(bd) * 17.4, 1.7, 0, TAU); ctx.fill();
        // a long straight coat, hemmed in gold, its back panel standing apart
        solid(ctx, [-4.6, SHY + 2, 2.6, SHY + 1, 2, hip + 2, -0.8 - sw.b, hip + 15, -5.4 - sw.c, hip + 18, -7, SHY + 8], NIGHT, 1, SUN, 0.6);
        solid(ctx, [-5, SHY + 1, -2, SHY + 3, -5 - sw.b, hip + 4, -7.4 - sw.c, hip + 19, -11.6 - sw.c * 1.3, hip + 17.4, -9.8 - sw.a, hip, -7.6, SHY + 6], '#2a2148', 1, SUN, 0.6);
        ctx.strokeStyle = G.rgba(SUN, 0.95); ctx.lineWidth = 1.2; line(ctx, [-7.2 - sw.c, hip + 17, -11.2 - sw.c * 1.25, hip + 15.4]);
      },
      outBody(ctx, h, sw, hip) {
        solid(ctx, [-4.6, hip - 1, 4.8, hip - 1, 5.6 - sw.a * 0.3, hip + 10.4, 0.4 - sw.a * 0.4, hip + 9, -5.6 - sw.a * 0.6, hip + 10], MIDV, 1, SUN, 0.5);
        ctx.strokeStyle = G.rgba('23,17,44', 0.8); ctx.lineWidth = 0.7; line(ctx, [1.4, hip + 1, 1.6 - sw.a * 0.3, hip + 9]); line(ctx, [-1.8, hip + 1, -2 - sw.a * 0.5, hip + 9.4]);
        solid(ctx, [-3.6, hip + 1, 4, hip + 1, 6, SHY + 1, 3.6, SHY - 2.6, -4.4, SHY - 2, -5.2, SHY + 2], '#352b58', 1, VIO, 0.4);
        solid(ctx, [6, SHY + 1, 3.6, SHY - 2.6, 0.4, SHY - 2.4, -2.4, hip - 1.5, 4, hip - 1.5], PALE, 1, RIM, 0.5);
        ctx.strokeStyle = G.rgba(SUN, 1); ctx.lineWidth = 1.1; line(ctx, [0.6, SHY - 2.2, -2.2, hip - 2]);
        // a half sun over a line, on the breast
        ctx.fillStyle = GOLDF; ctx.beginPath(); ctx.arc(2.8, SHY + 5, 2, Math.PI, TAU); ctx.fill(); ctx.strokeStyle = G.rgba('110,80,30', 1); ctx.lineWidth = 0.7; line(ctx, [0.2, SHY + 5.2, 5, SHY + 5]);
        solid(ctx, [-4, hip - 2.8, 4.6, hip - 3, 4.6, hip + 0.8, -4, hip + 1], NIGHT, 1, SUN, 0.6);
        solid(ctx, [-1.6, hip - 2, 0.4, hip - 1.4, -0.6 - sw.c * 0.6, hip + 8.6, -2 - sw.c * 0.6, hip + 7.4], GOLDF, 1, '80,56,20', 0.4);
      },
      sleeve(ctx, h, o) {
        const k = o.k, mx = L(k.jx, k.ex, 0.5), my = L(k.jy, k.ey, 0.5), b = o.sw.b;
        const hem = [mx + 0.6 - b * 0.2, my + 7.6, mx - 3 - b * 0.4, my + 6.4];
        solid(ctx, [o.sx - 1.6, o.sy + 0.4, k.jx + 0.6, k.jy - 2.6, L(k.jx, k.ex, 0.8), L(k.jy, k.ey, 0.8) - 1.4, ...hem, k.jx - 2.4, k.jy + 3.4], o.front ? PALE : SHADE, 1, RIM, 0.5);
        ctx.strokeStyle = G.rgba(SUN, 0.95); ctx.lineWidth = 0.9; line(ctx, hem);
      },
      outHead(ctx, h, hat) {
        solid(ctx, [-5.6, 3.8, -7, -1, -4.8, -4.8, 3.6, -5, 5.6, -1.8, 2.4, -3.2, -1.6, -2.6, -3.4, 1.2], SHADE, 1, VIO, 0.3);
        ctx.fillStyle = '#080512'; ctx.fill(path([-0.8, -3.6, 4, -4, 6.2, -1.2, 5.8, 3.2, 3.2, 5.4, -0.2, 3.6, -3, 0.6]));
        solid(ctx, [0.4, 1, 6.1, 0.2, 5.8, 3.2, 3.2, 5.4, 0, 3.4], '#352b58', 1, SUN, 0.35);
        LK.eyes(ctx, h, 1.1, -1.3, 0.85);
        ctx.save(); ctx.translate(0, -3.2); ctx.rotate(0.07 + hat);
        // a low, wide hat, banded dark: the line of a horizon
        solid(ctx, [-15, -1, -2.4, -7.6, 2.6, -8, 16.6, -1.6, 15, -0.2, -13.6, 0.4], PALE, 1, RIM, 0.7);
        ctx.fillStyle = SHADE; ctx.fill(path([-15, -1, -2.4, -7.6, -0.6, -7.8, -1.6, 0.2, -13.6, 0.4]));
        ctx.fillStyle = NIGHT; ctx.fill(path([-6.4, -5.4, -4.6, -6.4, 5.4, -6.7, 7.4, -5.8]));
        ctx.strokeStyle = G.rgba(SUN, 1); ctx.lineWidth = 1; line(ctx, [-13.8, 0.2, 15, -0.4]);
        ctx.restore();
      },
      tail(ctx, h, pts) {
        const n = pts.length;
        for (const [m, dy, w, f, e] of [[8, 2.2, 1.5, MIDV, SUN], [n, 0, 2.2, PALE, RIM]]) solid(ctx, path(outline(pts.slice(0, m).map((p, i) => ({ x: p.x, y: p.y + dy * i * 0.6, w: w * (1 - 0.7 * i / m) }))).all), f, 1, e, 0.6);
        return true;
      },
      katana(ctx, len, gold, tip) {
        const c = gold ? GOLD : SUN;
        grip(ctx, GOLDF, NIGHT);
        if (len > 0.4) { glow(ctx, c, 2 + len * 0.55, 0, Math.max(5, len * 0.5), gold ? 0.45 : 0.18); solid(ctx, steel(len, tip), gold ? '#ffdc94' : PALE, 1, gold ? '140,84,16' : RIM, 0.6); if (len > 8) { ctx.strokeStyle = gold ? '#8a5a10' : NIGHT; ctx.lineWidth = 1; temper(ctx, len); } }
        ctx.strokeStyle = gold ? '#ffdc94' : GOLDF; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(1, 0, 1.5, 4, 0, 0, TAU); ctx.stroke(); // the guard, a ring
      },
      scabbard(ctx, Ln) {
        solid(ctx, sheath(Ln), NIGHT, 1, SUN, 0.7);
        ctx.fillStyle = GOLDF; ctx.fillRect(-0.8, -2.5, 2.2, 5); ctx.fill(path([Ln - 3, -3.2, Ln + 1.4, -2.2, Ln + 0.6, -0.8, Ln - 3.4, -0.4]));
      },
      great: {
        metal: '75,63,114',
        pts: [6, -4, 16, -6.4, 32, -7.8, 48, -6.4, 62, -1, 55, 3.6, 44, 6.4, 24, 6, 6, 4],
        draw(ctx, gold, c, hot, lw, shape) {
          shape(ctx, this.pts); ctx.fillStyle = NIGHT; ctx.fill(); ctx.strokeStyle = G.rgba(c, 1); ctx.lineWidth = 1 * lw; ctx.stroke();
          shape(ctx, [8, 2, 26, 3.8, 43, 4.2, 53, 2, 61.6, -1, 55, 3.6, 44, 6.4, 24, 6, 8, 4]); ctx.fillStyle = gold ? '#ffdc94' : PALE; ctx.fill();
          // an arc of sun laid into it, the whole length of the blade
          ctx.strokeStyle = G.rgba(gold ? GOLD : SUN, 0.95); ctx.lineWidth = 1.2 * lw; ctx.beginPath(); ctx.moveTo(9, -0.8); ctx.quadraticCurveTo(32, -7, 57, -1.6); ctx.stroke();
        },
        guard(ctx, gold, c, hot, shape) {
          ctx.lineWidth = 1.8; ctx.strokeStyle = gold ? '#ffdc94' : GOLDF; ctx.beginPath(); ctx.arc(5, 0, 8.4, -Math.PI / 2, Math.PI / 2); ctx.stroke();
          shape(ctx, [3.6, -9, 6, -7.6, 6.4, 7.6, 3.6, 9, 4.4, 0]); ctx.fillStyle = gold ? '#ffdc94' : PALE; ctx.fill();
          ctx.fillStyle = GOLDF; ctx.beginPath(); ctx.arc(6, 0, 3, -Math.PI / 2, Math.PI / 2); ctx.fill();
        },
      },
      debt(ctx, beat, OWE, OWEHOT) { ctx.globalAlpha *= beat; const p = new Path2D(); p.arc(0, 2, 5.2, Math.PI, TAU); p.closePath(); solid(ctx, p, G.rgba(OWE, 1), 1, '40,10,14', 1); ctx.strokeStyle = G.rgba(OWEHOT, 1); ctx.lineWidth = 1.5; line(ctx, [-6, 5, 6, 5]); },
      smear(ctx, x, y, f, k, seed) {
        ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'round';
        for (let i = 0; i < 4; i++) { const b = f > 0 ? Math.PI : 0, r = 22 + 7 * i + 8 * (1 - k); ctx.strokeStyle = G.rgba(i % 2 ? SUN : '75,63,114', 0.75 * k); ctx.lineWidth = i % 2 ? 1.2 : 3.4; ctx.beginPath(); ctx.arc(x, y - 32, r, b - 0.85, b + 0.85); ctx.stroke(); }
        ctx.restore(); void seed;
      },
      marks: {
        hang(ctx, m, q) {
          const a = m.gone ? Math.max(0, 1 - (G.t - m.gone) / 0.2) : 1, g = out3(q * m.life / 0.08);
          ctx.translate(m.x, m.y); ctx.rotate(m.ang);
          ctx.strokeStyle = G.rgba('23,17,44', a); ctx.lineWidth = 5; line(ctx, [-1400 * g, 0, 1400 * g, 0]); ctx.strokeStyle = G.rgba(SUN, a); ctx.lineWidth = 1.6; line(ctx, [-1400 * g, 0, 1400 * g, 0]);
        },
      },
      ult: {
        // arcs of sun stand open round him; on the cut they close along the line into one horizon, with the sun half over it
        start(o) {
          const s = this.st = { x: o.x, y: o.y, end: 0, ang: 0, tx: 0, ty: 0 };
          LK.scene(8, (ctx, age, m) => {
            const t = s.end ? G.t - s.end : 0, k = out3(age / 0.6);
            if (s.end && t > 1) { m.life = 0; return; }
            ctx.globalAlpha *= Math.min(1, k * 1.5) * (s.end ? 1 - G.clamp((t - 0.55) / 0.45, 0, 1) : 1);
            const c = s.end ? out3(t / 0.2) : 0;
            ctx.translate(L(s.x, s.tx, c), L(s.y, s.ty, c));
            let a = s.ang; if (Math.cos(a) < 0) a += Math.PI; ctx.rotate(a * c);
            ctx.lineCap = 'butt';
            for (let i = 0; i < 5; i++) {
              // opened: part of a ring, each turned its own way. closed: a half circle, flat along the line
              const r = L(90 + i * 46, 120 + i * 62, c), w = L(0.9 + 0.22 * i, Math.PI, c), at = L(-Math.PI / 2 + (i % 2 ? 1 : -1) * (1.2 + 0.4 * i) * (1 - 0.3 * k) + 0.2 * Math.sin(G.t + i), -Math.PI / 2, c);
              ctx.strokeStyle = G.rgba('75,63,114', 0.9); ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 0, r, at - w / 2, at + w / 2); ctx.stroke();
              ctx.strokeStyle = G.rgba('190,154,88', 0.95); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(0, 0, r + 4, at - w / 2, at + w / 2); ctx.stroke();
            }
            if (c > 0) { ctx.fillStyle = '#a98443'; ctx.beginPath(); ctx.arc(0, 0, 108 * c, Math.PI, TAU); ctx.fill(); ctx.strokeStyle = G.rgba(SUN, 1); ctx.lineWidth = 3; line(ctx, [-1400 * c, 0, 1400 * c, 0]); }
          });
        },
        line(o) { LK.mark(T, 'hang', o.x, o.y, { ang: o.ang, life: 3 }); },
        end(o) {
          if (this.st) Object.assign(this.st, { end: G.t, tx: o.x, ty: o.y, ang: o.ang });
          for (const m of LK.marks) if (m.kind === 'hang') { m.gone = G.t; m.life = G.t - m.t0 + 0.2; }
          LK.slit(T, o.x, o.y, o.ang, 2800, 34, { life: 0.6, gold: true }); G.audio.play('lkHorizon');
        },
      },
      // at rest: the sheath raised before him, and a thin ring of light goes once round it
      fidget: (u, p, h) => {
        const e = seg(u, 0, 0.25) * (1 - seg(u, 0.72, 0.95));
        if (h.weapon === 'greatsword') return { fx: L(p.fx, 7, e), fy: L(p.fy, -31, e), ang: L(p.ang, -1.57, e) };
        return { dx: 3 * e, dy: -12 * e, tilt: -0.6 * e, out: 2 * e };
      },
      fidgetFx(ctx, u) {
        const t = G.clamp((u - 0.28) / 0.42, 0, 1);
        if (t <= 0 || t >= 1) return;
        ctx.save(); ctx.globalAlpha *= Math.min(1, (1 - t) * 4); ctx.strokeStyle = G.rgba(SUN, 1); ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(8, -34, 13, 4, -0.1, -1.6, -1.6 + TAU * Math.min(1, t * 1.4)); ctx.stroke(); ctx.restore();
      },
      // the flourish: from level, one slow quarter-turn up, leaving the edge of a sun behind it
      flourish: (k, p, h) => {
        const a = seg(k, 0.25, 0.9), ang = -0.05 - 1.52 * a;
        if (h.weapon === 'greatsword') return { fx: 6, fy: L(-31, -46, a), ang: L(L(-2.5, -0.1, seg(k, 0, 0.25)), ang, a) };
        return drawn(k, [8 - 3 * a, L(-33, -47, a), ang]);
      },
      flourishFx(ctx, k, h) {
        const a = seg(k, 0.25, 0.9), far = h.weapon === 'greatsword' ? 18 : 0;
        if (a <= 0.03) return;
        ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'round';
        for (const [r, w] of [[47, 2], [51, 0.8]]) { ctx.strokeStyle = G.rgba(SUN, 0.9); ctx.lineWidth = w; ctx.beginPath(); ctx.arc(5, -40, r + far, -0.05 - 1.52 * a, -0.05); ctx.stroke(); }
        ctx.restore();
      },
      snd: { slash: 'lkArc', slash3: 'lkArc2', dash: 'lkArc', iai: 'lkArc2', draw: 'lkArc', flare: 'lkArc2', greatSwing: 'lkArc2', greatRip: 'lkArc2', reckSplit: 'lkHorizon', ult: 'lkArc2', swOpen: 'lkArc2', swDuet: 'lkArc2', flourish: 'lkArc2' },
    });
  }

  // ------------------------------------------------------------------ sounds, all quiet
  const A = G.audio, S = A.synth;
  A.define('lkSpark', () => { for (let i = 0; i < 3; i++) S.noise({ dur: 0.02, delay: i * 0.026, vol: 0.06 - i * 0.012, type: 'highpass', f0: 3200 + i * 700 }); });
  A.define('lkSpark2', () => { for (let i = 0; i < 6; i++) S.noise({ dur: 0.022, delay: i * 0.024 * (1 + (i % 2) * 0.6), vol: 0.07 - i * 0.008, type: 'bandpass', f0: 2600 + ((i * 5) % 4) * 800, q: 1.2 }); S.noise({ dur: 0.2, delay: 0.1, vol: 0.05, type: 'lowpass', f0: 420, f1: 140, q: 1 }); });
  A.define('lkRumble', () => S.noise({ dur: 0.6, vol: 0.1, type: 'lowpass', f0: 260, f1: 90, q: 1.2, attack: 0.12 }));
  // (late: the cut has landed before it is heard)
  A.define('lkThunder', () => { S.noise({ dur: 0.1, vol: 0.12, delay: 0.3, type: 'bandpass', f0: 2100, f1: 700, q: 0.8 }); for (let i = 0; i < 4; i++) S.noise({ dur: 0.5, vol: 0.15 - 0.03 * i, delay: 0.32 + i * 0.16, type: 'lowpass', f0: 520 - i * 90, f1: 80, q: 1, attack: 0.02 }); });
  A.define('lkInk', () => S.noise({ dur: 0.15, vol: 0.05, type: 'bandpass', f0: 1300, f1: 2400, q: 0.9, attack: 0.03 }));
  A.define('lkInk2', () => { S.noise({ dur: 0.28, vol: 0.06, type: 'bandpass', f0: 900, f1: 2300, q: 0.8, attack: 0.04 }); S.tone({ type: 'sine', f0: 620, f1: 300, dur: 0.06, vol: 0.03, delay: 0.2 }); });
  A.define('lkStamp', () => { S.tone({ type: 'sine', f0: 170, f1: 90, dur: 0.1, vol: 0.09 }); S.noise({ dur: 0.04, vol: 0.05, type: 'lowpass', f0: 1200 }); });
  A.define('lkSeal', () => { S.noise({ dur: 0.34, vol: 0.09, type: 'bandpass', f0: 700, f1: 2500, q: 0.7, attack: 0.03 }); S.tone({ type: 'sine', f0: 150, f1: 70, dur: 0.22, vol: 0.16, delay: 0.3 }); S.noise({ dur: 0.05, vol: 0.09, delay: 0.3, type: 'lowpass', f0: 1400 }); });
  A.define('lkArc', () => S.tone({ type: 'sine', f0: 1480, f1: 1245, dur: 0.18, vol: 0.018, attack: 0.015 }));
  A.define('lkArc2', () => { S.tone({ type: 'sine', f0: 740, f1: 698, dur: 0.5, vol: 0.028, attack: 0.03 }); S.tone({ type: 'sine', f0: 1109, f1: 1047, dur: 0.4, vol: 0.015, attack: 0.05 }); });
  A.define('lkHorizon', () => { for (const [f, v] of [[196, 0.07], [294, 0.045], [392, 0.03], [587, 0.02]]) S.tone({ type: 'sine', f0: f, dur: 1.3, vol: v, attack: 0.14 }); });
  Object.assign(A.vary, { lkSpark: 2, lkSpark2: 1.5, lkInk: 2, lkInk2: 1.5, lkStamp: 1, lkArc: 1.5, lkArc2: 1 });
})();
