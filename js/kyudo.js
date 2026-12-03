// Solfall - Lune's yumi (v3.4a): how the tall bow, its arrow and the vortex look and sound. What they do is in
// player.js ("the yumi"). Everything here is drawn from what it is given and changes nothing in the fight.
// k is the charge, 0 to 1; moon is true for an arrow under her enchantment (the special, Moonlit Arrow).
'use strict';
(function () {
  const KY = G.kyudo = {};
  const TAU = G.TAU, GOLD = '255,214,140', MOON = '196,222,255', INK = '#05030c', UV = '138,104,255', UVHOT = '226,214,255';
  const smooth = (x) => { x = G.clamp(x, 0, 1); return x * x * (3 - 2 * x); };

  // The arrow, in the world: its length behind the head, and half its thickness. What it strikes with is this
  // too (player.js), so what is seen is what hits.
  KY.size = (k, moon) => ({ len: (34 + 92 * k) * (moon ? 1.2 : 1), th: (6 + 15 * k) * (moon ? 1.25 : 1) });

  KY.LOW = 26.5;
  function line(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke(); }
  function shape(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); }
  function glow(ctx, col, x, y, r, a) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= a;
    ctx.drawImage(G.fx.glow(col), x - r, y - r, r * 2, r * 2); ctx.restore();
  }

  // One arrow along +x with its point at (0, 0): a leaf-shaped head, a shaft and three long vanes. u is the
  // half-width of the head, so the whole of it grows with the charge.
  // (v3.5) 'dark' is true in a corrupted skin, or a costume's record, with a yumi of its own: { shaft, vortex, limbs }
  const own = (d, f) => (d && d !== true && d.yumi && d.yumi[f] ? d.yumi : null);
  function shaft(ctx, len, u, col, hot, dark) {
    if (own(dark, 'shaft')) { ctx.globalCompositeOperation = 'source-over'; dark.yumi.shaft(ctx, len, u, col, hot); return; }
    dark = dark === true;
    const w = Math.max(0.9, u * 0.26);
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineCap = 'round';
    ctx.strokeStyle = dark ? UV : G.rgba(col, 1); ctx.lineWidth = w + 1.6;
    if (dark) ctx.strokeStyle = G.rgba(UV, 0.95);
    line(ctx, [-len, 0, -u, 0]);
    ctx.strokeStyle = dark ? INK : G.rgba(hot, 1); ctx.lineWidth = w;
    line(ctx, [-len, 0, -u, 0]);
    // the vanes
    const v = Math.min(len * 0.3, 8 + u * 1.6), h = Math.max(2.2, u * 0.62);
    for (const s of [-1, 1]) {
      shape(ctx, [-len, s * w * 0.4, -len - v * 0.16, s * h, -len + v * 0.72, s * h * 0.86, -len + v, s * w * 0.4]);
      ctx.fillStyle = dark ? INK : '#1b1230'; ctx.fill();
      ctx.strokeStyle = G.rgba(dark ? UV : col, 0.95); ctx.lineWidth = 0.9; ctx.stroke();
      ctx.lineWidth = Math.max(0.8, h * 0.16); line(ctx, [-len + v * 0.28, s * h * 0.2, -len + v * 0.22, s * h * 0.88]);
    }
    // the head: long, like a willow leaf (in a skin, splintered)
    shape(ctx, dark ? [0, 0, -u * 0.9, -u * 0.5, -u * 0.8, -u * 0.95, -u * 1.9, -u * 0.6, -u * 2.7, -u * 0.2, -u * 2.7, u * 0.2, -u * 1.7, u * 0.5, -u * 1.9, u, -u * 0.7, u * 0.42]
      : [0, 0, -u * 1.1, -u * 0.52, -u * 2, -u * 0.42, -u * 2.7, -u * 0.14, -u * 2.7, u * 0.14, -u * 2, u * 0.42, -u * 1.1, u * 0.52]);
    ctx.fillStyle = dark ? INK : G.rgba(hot, 1); ctx.fill();
    ctx.strokeStyle = G.rgba(dark ? UV : col, 1); ctx.lineWidth = Math.max(0.8, u * 0.12); ctx.stroke();
    if (!dark && u > 5) { ctx.strokeStyle = G.rgba(col, 0.9); ctx.lineWidth = u * 0.07; line(ctx, [-u * 0.3, 0, -u * 2.4, 0]); }
  }

  // air wound round the shaft: threads that run along it, passing behind and then in front
  function threads(ctx, len, r, col, t, a, n) {
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let j = 0; j < n; j++) {
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) {
        const q = i / 14, ang = q * 7 - t * 17 + j * TAU / n, rr = r * (0.35 + 0.65 * q);
        const x = -len * (0.04 + 0.92 * q) + Math.cos(ang) * rr * 0.2, y = Math.sin(ang) * rr;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.strokeStyle = G.rgba(col, 0.55 * a); ctx.lineWidth = 1.4 + r * 0.06; ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // The vortex where it bores: a dark eye with arms wound into it, seen from the side (so it is narrow along
  // the flight and drawn out behind like a funnel). a: how far it has opened.
  function vortex(ctx, R, col, hot, t, a, dark) {
    if (own(dark, 'vortex')) { ctx.save(); ctx.globalCompositeOperation = 'source-over'; dark.yumi.vortex(ctx, R, col, hot, t, a); ctx.restore(); return; }
    dark = dark === true;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.scale(0.5, 1);
    const g = ctx.createRadialGradient(0, 0, R * 0.08, 0, 0, R * 0.95);
    g.addColorStop(0, 'rgba(6,4,18,' + 0.82 * a + ')'); g.addColorStop(0.6, 'rgba(10,8,30,' + 0.42 * a + ')'); g.addColorStop(1, 'rgba(10,8,30,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 0.95, 0, TAU); ctx.fill();
    ctx.restore();
    // six blades of it, each a sweep that is broad in the middle and thin at both ends
    const at = (q, ang) => { const r = R * (1 - 0.86 * q) * a; return [Math.cos(ang) * r * 0.5 - R * 0.3 * (1 - q), Math.sin(ang) * r]; };
    ctx.lineJoin = 'round';
    for (let j = 0; j < 6; j++) {
      const base = j * TAU / 6 + t * 15, big = j % 2 === 0, wide = big ? 0.62 : 0.34, out = [], inn = [];
      for (let i = 0; i <= 18; i++) {
        const q = i / 18, ang = base + q * 3.1;
        out.push(at(q, ang)); inn.push(at(q, ang + wide * Math.sin(Math.PI * Math.min(1, q * 1.1))));
      }
      ctx.beginPath(); out.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      for (let i = inn.length - 1; i >= 0; i--) ctx.lineTo(inn[i][0], inn[i][1]);
      ctx.closePath();
      const g2 = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R);
      const tint = dark ? '5,3,12' : big ? col : hot;
      g2.addColorStop(0, G.rgba(tint, (dark ? 0.95 : 0.85) * a)); g2.addColorStop(0.55, G.rgba(tint, (dark ? 0.8 : 0.42) * a)); g2.addColorStop(1, G.rgba(tint, dark ? 0.15 * a : 0));
      ctx.fillStyle = g2; ctx.fill();
      if (dark) { ctx.strokeStyle = G.rgba(UV, 0.65 * a); ctx.lineWidth = 1; ctx.stroke(); }
    }
    ctx.restore();
  }

  // an arrow in flight, or boring through a foe (s.open: how far its vortex has opened, 0 to 1)
  // (v3.5h) pass: 'back' is the arrow itself, drawn behind the foe while it is inside one (s.was), so the foe's own
  // body hides what is in it and only the tail and head stick out; 'front' is the rest (the torn air, the vortex)
  KY.drawShot = function (ctx, s, col, hot, worn, pass) {
    const dark = worn === true, back = pass !== 'front', front = pass !== 'back';
    const z = KY.size(s.k, s.moon), c = s.moon ? MOON : s.full ? GOLD : col, a = Math.min(1, s.t / 0.03 + 0.4);
    if (pass === 'front' && s.at) through(ctx, s, z, c, hot, worn);
    ctx.save();
    ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vy, s.vx));
    ctx.globalAlpha = a;
    if (back && !s.tap) glow(ctx, c, -z.len * 0.3, 0, z.th * 2.6, dark ? 0.22 : 0.4);
    // the air it leaves torn behind it, longer the faster it goes
    if (front && !dark) {
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      ctx.strokeStyle = G.rgba(c, 0.3); ctx.lineWidth = z.th * 0.7;
      line(ctx, [-z.len - 60 * s.sp * (0.4 + s.k) * Math.min(1, s.t * 14), 0, -z.len * 0.5, 0]);
    }
    if (front && s.vort > 0.02) { // (it stays in the foe while the arrow goes on through it: s.back is how far behind the head)
      ctx.save(); ctx.translate(-(s.back || 0), 0);
      vortex(ctx, (16 + 34 * s.k) * (s.moon ? 1.3 : 1), c, hot, s.t, smooth(s.vort), worn);
      ctx.restore();
    }
    if (back) {
      shaft(ctx, z.len, s.tap ? 3.2 : z.th * 0.66, c, hot, worn);
      if (!s.tap) threads(ctx, z.len, z.th * 1.15, dark ? UV : c, s.t, 0.35 + 0.65 * s.k, s.moon ? 4 : s.k > 0.6 ? 3 : 2);
      if (s.moon) crescent(ctx, -z.len * 0.34, 0, z.th * 1.15, s.t * 5, dark, 0.8);
    }
    ctx.restore();
  };

  // (v3.5h) run through: drawn behind the foe ('back'), the arrow is hidden by its body; here, over it, go the parts of it
  // outside the foe's middle (the head out of its back, the tail in front) and a wound of light where it goes in and out
  function through(ctx, s, z, c, hot, worn) {
    const b = s.at, ang = Math.atan2(s.vy, s.vx), ux = Math.cos(ang), uy = Math.sin(ang), m = 0.7; // (m: how much of the box is its body)
    const L = b.cx - b.hw * m, R = b.cx + b.hw * m, T = b.cy - b.hh * m, Bm = b.cy + b.hh * m;
    ctx.save();
    ctx.beginPath(); ctx.rect(s.x - 600, s.y - 600, 1200, 1200); ctx.rect(L, T, R - L, Bm - T); ctx.clip('evenodd');
    ctx.translate(s.x, s.y); ctx.rotate(ang);
    shaft(ctx, z.len, z.th * 0.66, c, hot, worn);
    if (worn !== true) threads(ctx, z.len, z.th * 1.15, c, s.t, 0.35 + 0.65 * s.k, s.moon ? 4 : s.k > 0.6 ? 3 : 2);
    ctx.restore();
    // where the line of it crosses the body's edges, while some of it is on that side
    if (worn === true || Math.abs(ux) < 0.2) return;
    const tail = s.x - ux * z.len, edge = [ux > 0 ? L : R, ux > 0 ? R : L];
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    edge.forEach((ex, i) => {
      const on = i === 0 ? (tail - ex) * ux < 0 : (s.x - ex) * ux > 0; // (the tail still out in front; the head out of its back)
      if (!on) return;
      const ey = s.y + (ex - s.x) * uy / ux, r = z.th * (i ? 1.5 : 1.1), fl = 0.75 + 0.25 * Math.sin(s.t * 60 + i * 2);
      glow(ctx, i ? hot : c, ex, ey, r * 2.4, 0.55 * fl);
      ctx.strokeStyle = G.rgba(i ? hot : c, 0.85 * fl); ctx.lineWidth = 1.4; ctx.lineCap = 'round';
      for (let j = 0; j < 5; j++) { // torn edges, flung the way it goes (out of the back, wider)
        const q = ang + (i ? 0 : Math.PI) + (j - 2) * (i ? 0.45 : 0.3) + Math.sin(s.t * 23 + j) * 0.12, l = r * (i ? 1.6 : 1) * (0.7 + 0.3 * ((j * 7 + Math.floor(s.t * 30)) % 3) / 2);
        line(ctx, [ex + Math.cos(q) * r * 0.4, ey + Math.sin(q) * r * 0.4, ex + Math.cos(q) * l, ey + Math.sin(q) * l]);
      }
    });
    ctx.restore();
  }

  // a thin crescent moon
  function crescent(ctx, x, y, r, rot, dark, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= a; ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath(); ctx.arc(0, 0, r, 0.6, TAU - 0.6); ctx.arc(r * 0.26, 0, r * 0.8, TAU - 0.78, 0.78, true); ctx.closePath();
    ctx.fillStyle = dark ? INK : G.rgba(MOON, 0.9); ctx.fill();
    ctx.strokeStyle = G.rgba(dark ? UV : '255,255,255', 0.8); ctx.lineWidth = 0.8; ctx.stroke();
    ctx.restore();
  }

  // The bow in her hand, in her own frame. It is taller than she is and gripped a third of the way up, as a yumi
  // is. Standing, she carries it tipped forward, clear of the floor; she kneels to draw, and then its foot rests on
  // the floor (asked, from a photograph of kneeling archers). LOW: from the grip down to its foot, which is how
  // high her hand is when she kneels (KNEEL in player.js). o: { k, nock (an arrow is on the string), moon, pull, twang, nx (where the string is held) }
  KY.drawBow = function (ctx, W, h, o, gold, worn) {
    const dark = worn === true;
    ctx.save();
    ctx.translate(W.fx, W.fy); ctx.rotate(W.ang);
    const c = o.moon ? MOON : gold ? GOLD : h.col, hot = dark ? UVHOT : h.hot, p = o.pull || 0;
    glow(ctx, c, 0, 0, 18 + 8 * o.k, 0.3 + 0.12 * o.k);
    // drawn, the limbs bend: the tips come back and in
    const ux = -7.5 - 6.5 * p, uy = -50 + 4 * p, lx = -7 - 5 * p, ly = KY.LOW - 0.4 * p, bulge = 6 - 1.8 * p;
    const limbs = () => {
      ctx.beginPath(); ctx.moveTo(ux, uy);
      ctx.quadraticCurveTo(-2 - 2.4 * p, -45, 1.6 - 1.2 * p, -35); ctx.quadraticCurveTo(bulge, -19, 1.4, 0);
      ctx.quadraticCurveTo(bulge - 0.6, 11, 0.8 - p, 18); ctx.quadraticCurveTo(-1.6 - 1.4 * p, 24, lx, ly); ctx.stroke();
    };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (own(worn, 'limbs')) worn.yumi.limbs(ctx, limbs, p, c, gold); else {
    ctx.strokeStyle = G.rgba(dark ? UV : c, 0.95); ctx.lineWidth = 4; limbs();
    ctx.strokeStyle = dark ? INK : '#150d26'; ctx.lineWidth = 2.7; limbs();
    // the bindings, and the wrapped grip
    ctx.strokeStyle = G.rgba(dark ? UV : hot, 0.85); ctx.lineWidth = 1;
    for (const [x, y] of [[1.8 - p * 1.2, -35.5], [3.4 - p * 0.6, -27], [3.9 - p * 0.6, -18], [3.2, -9], [3.2, 9], [1.8 - p * 0.8, 16]]) line(ctx, [x - 1.8, y, x + 1.8, y]);
    ctx.fillStyle = dark ? INK : G.rgba(hot, 1); ctx.fillRect(0.1, -3, 3, 6.4);
    ctx.strokeStyle = G.rgba(c, 1); ctx.lineWidth = 0.7; line(ctx, [0.2, -1, 3, 0.2]); line(ctx, [0.2, 1.2, 3, 2.4]);
    }
    if (dark) G.skins.thorny(ctx, [[3.6, -21, 4, -7], [0.4, -38, 1.5, -8], [3.2, 10, 4.5, 5], [0.2, 19.5, 4, 4]], gold);
    const nx = p > 0.02 ? o.nx : -5.8 + (o.twang ? Math.sin(G.t * 90) * 2.6 * o.twang : 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = G.rgba(hot, 0.85); ctx.lineWidth = 0.8; line(ctx, [ux, uy, nx, 0, lx, ly]);
    ctx.globalCompositeOperation = 'source-over';
    if (o.nock) {
      // the arrow on the string: it grows out past the bow as she draws
      const len = 24 + 26 * o.k, u = 1.9 + 4.4 * o.k;
      ctx.save(); ctx.translate(nx + len, 0);
      shaft(ctx, len, u, c, hot, worn);
      if (o.k > 0.12) threads(ctx, len, 2 + 7 * o.k, dark ? UV : c, G.t, 0.6 * o.k, 2);
      if (o.k >= 1) vortex(ctx, 12 + Math.sin(G.t * 9), c, hot, G.t, 0.7, worn);
      ctx.restore();
    }
    if (o.moon) crescent(ctx, 2 + Math.cos(G.t * 2.4) * 9, Math.sin(G.t * 2.4) * 11, 4.6, G.t * 1.4, dark, 0.95);
    ctx.restore();
  };

  // ------------------------------------------------------------------ sounds, her own
  const A = G.audio, S = A.synth;
  // the bow takes the strain: wood and cord
  A.define('kyDraw', () => { for (let i = 0; i < 4; i++) S.noise({ dur: 0.05, delay: 0.05 + i * 0.13, vol: 0.05, type: 'bandpass', f0: 520 + i * 90, f1: 380 + i * 80, q: 7 }); S.tone({ type: 'sine', f0: 92, f1: 150, dur: 0.6, vol: 0.06 }); });
  // full: one low, soft bell, nothing like Eos's three
  A.define('kyFull', () => { S.tone({ type: 'sine', f0: 392, f1: 388, dur: 0.7, vol: 0.07 }); S.tone({ type: 'sine', f0: 587, f1: 584, dur: 0.5, vol: 0.03 }); });
  // let go: the string's clear note, and weight under it with the charge
  A.define('kyLoose', (o) => {
    const k = (o && o.k) || 0;
    S.tone({ type: 'triangle', f0: 880 - 240 * k, f1: 620 - 250 * k, dur: 0.16 + 0.14 * k, vol: 0.14 });
    S.noise({ dur: 0.1 + 0.16 * k, vol: 0.16 + 0.12 * k, f0: 3800, f1: 700, q: 0.8 });
    if (k > 0.3) S.tone({ type: 'sine', f0: 170, f1: 48, dur: 0.14 + 0.24 * k, vol: 0.34 * k });
  });
  // each turn inside the foe (it climbs as it bores: play's pitch)
  A.define('kyTick', () => { S.noise({ dur: 0.055, vol: 0.15, type: 'bandpass', f0: 1500, f1: 620, q: 2.4 }); S.tone({ type: 'triangle', f0: 250, f1: 175, dur: 0.06, vol: 0.12 }); });
  // the roll: cloth, then her shoulder on the floor
  A.define('kyRoll', () => { S.noise({ dur: 0.2, vol: 0.13, type: 'bandpass', f0: 500, f1: 1300, q: 0.9, attack: 0.03 }); S.noise({ dur: 0.09, delay: 0.13, vol: 0.16, type: 'lowpass', f0: 420, f1: 150 }); S.tone({ type: 'sine', f0: 120, f1: 62, dur: 0.1, delay: 0.13, vol: 0.14 }); });
  // out of the far side
  A.define('kyOut', (o) => {
    const k = (o && o.k) || 0;
    S.noise({ dur: 0.24 + 0.2 * k, vol: 0.24, f0: 700, f1: 4600, q: 0.7 });
    S.tone({ type: 'sine', f0: 210, f1: 52, dur: 0.26 + 0.16 * k, vol: 0.2 + 0.2 * k });
  });
  // the enchantment settling on the bow
  A.define('kyMoon', () => { [523, 784, 1047].forEach((f, i) => S.tone({ type: 'sine', f0: f, f1: f * 0.995, dur: 0.5, delay: i * 0.05, vol: 0.05 })); S.noise({ dur: 0.3, vol: 0.06, type: 'highpass', f0: 5000 }); });
  Object.assign(A.vary, { kyLoose: 0.6, kyRoll: 1.2, kyTick: 0.8, kyOut: 0.6, kyDraw: 1 });
})();
