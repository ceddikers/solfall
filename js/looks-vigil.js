// Solfall - the corrupted skins' own idle moves and flourishes (v3.5). Everything else about them is in skins.js and
// is as it was. In each, what is in them stirs, and they master it: a tremor, black threads, and then still.
// Called from player.js by the names in looks.js: fidget, fidgetFx, flourish, flourishFx, for both weapons.
'use strict';
(function () {
  const SK = G.skins, { solid, path, outline, hash, L } = G.looks;
  const INK = SK.INK, UV = SK.UV;
  const seg = (u, a, b) => { const x = G.clamp((u - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const shake = (e, n) => Math.sin(G.t * (47 + n * 9)) * 0.45 * e;
  // a black thread, edged in violet, that stands up out of (x, y) and sways
  function thread(ctx, x, y, ang, len, seed, a) {
    if (len < 1.5 || a <= 0.02) return;
    const pts = [];
    for (let i = 0; i <= 8; i++) { const q = i / 8, b = Math.sin(G.t * 6 + seed + q * 4) * 1.7 * q * q; pts.push({ x: x + Math.cos(ang) * len * q - Math.sin(ang) * b, y: y + Math.sin(ang) * len * q + Math.cos(ang) * b, w: 2.1 * (1 - q) + 0.1 }); }
    solid(ctx, path(outline(pts).all), INK, a, UV, 0.6);
  }
  // black drops that fall from (x, y)
  function drops(ctx, x, y, spread, n, u, a) {
    for (let i = 0; i < n; i++) { const q = (u * 2.2 + hash(i * 7)) % 1, px = x + (hash(i * 3) - 0.5) * spread, p = new Path2D(); p.ellipse(px, y + 20 * q * q, 0.9, 1.9, 0, 0, G.TAU); solid(ctx, p, INK, a * (1 - q), UV, 0.4); }
  }
  // how far what is in them has the upper hand: it rises, and is put down all at once
  const stir = (u) => seg(u, 0.15, 0.5) * (1 - seg(u, 0.62, 0.7));

  SK.fidget = (u, p, h) => {
    const e = seg(u, 0, 0.22) * (1 - seg(u, 0.76, 1)), s = stir(u), j = shake(s, 0), j2 = shake(s, 1);
    if (h.id === 'vesper') return { fx: L(p.fx, 8 + j, e), fy: L(p.fy, -29 - 3 * s + j2, e), bx: L(p.bx, 5 + j, e), by: L(p.by, -30.5 - 3 * s + j2, e), ang: L(p.ang, -0.5 - 0.35 * s + j * 0.05, e) }; // her other hand takes hold of her wrist
    if (h.id === 'aster') {
      if (h.weapon === 'gauntlet') return { fx: L(p.fx, 10 + j, e), fy: L(p.fy, -33 - 2 * s + j2, e), bx: L(p.bx, 7 + j, e), by: L(p.by, -30.5 - 2 * s + j2, e), ang: L(p.ang, -0.9 - 0.3 * s, e) };
      return { fx: L(p.fx, 6 + j, e), fy: L(p.fy, -29 + j2, e), ang: L(p.ang, -1.2 + 0.22 * s + j * 0.04, e) };
    }
    if (h.id === 'lune') return { fx: L(p.fx, 5, e), fy: L(p.fy, -26, e), bx: L(p.bx, 12 + j - 3 * seg(u, 0.62, 0.7), e), by: L(p.by, -38 + j2 + 4 * seg(u, 0.62, 0.7), e), ang: L(p.ang, 0.45, e) }; // a hand held up and looked at, then shut
    if (h.weapon === 'greatsword') return { fx: L(p.fx, 8 + j, e), fy: L(p.fy, -29 + j2, e), ang: L(p.ang, -0.9 + 0.2 * s + j * 0.03, e) };
    return { out: (12 + j) * s, tilt: 0.16 * e + j * 0.03, dx: 1.5 * e }; // the blade pushes itself out, and he drives it home
  };
  SK.fidgetFx = (ctx, u, h) => {
    const s = stir(u);
    if (s <= 0.02) return;
    ctx.save();
    const at = h.id === 'vesper' ? [10, -34, -0.9] : h.id === 'lune' ? [12, -40, -1.5] : h.id === 'aster' ? (h.weapon === 'gauntlet' ? [12, -38, -1] : [9, -38, -1.2]) : h.weapon === 'greatsword' ? [12, -35, -0.9] : [9, -27, -0.6];
    for (let i = -1; i <= 1; i++) thread(ctx, at[0] + i * 3, at[1], at[2] + i * 0.8, (20 - 5 * Math.abs(i)) * s, i * 3 + 5, Math.min(1, s * 2));
    if (h.id === 'lune' || h.id === 'eos') drops(ctx, at[0], at[1] + 5, 7, 4, u, s);
    ctx.restore();
  };

  SK.flourish = (k, p, h) => {
    const a = seg(k, 0, 0.6), j = shake(seg(k, 0.45, 0.6) * (1 - seg(k, 0.8, 0.9)), 0);
    if (h.id === 'vesper') return { fx: L(6, 4, a) + j, fy: L(-30, -49, a), bx: L(-5, 2, a) + j, by: L(-25, -44, a), ang: L(2.5, -1.75, a) }; // dragged up, both hands to it
    if (h.id === 'aster') {
      if (h.weapon === 'gauntlet') return { fx: L(8, 7, a) + j, fy: L(-29, -50, a), bx: L(4, -6, a), by: L(-29, -22, a), ang: L(0.3, -1.4, a) };
      return { fx: L(4, 6, a) + j, fy: L(-30, -47, a), ang: L(-2.42, -1.25, a) };
    }
    if (h.id === 'lune') return { fx: L(8, 9, a) + j, fy: L(-29, -50, a), ang: L(0.1, -0.85, a), bx: L(-4, -8, a), by: L(-25, -24, a), pull: 0 };
    const b = seg(k, 0.2, 0.75);
    if (h.weapon === 'greatsword') return { fx: L(5, 5, b) + j, fy: L(-30, -48, b), ang: L(-2.5, -1.2, b) };
    const o = seg(k, 0, 0.22); // out of the sheath first, then raised across his face
    return { free: [L(L(9.1, 9, o), 3, b) + j, L(L(-23.3, -31, o), -49, b), L(L(2.72, 0.1, o), -0.55, b)], vis: 36 * o };
  };
  SK.flourishFx = (ctx, k, h) => {
    const s = seg(k, 0.4, 0.65) * (1 - 0.6 * seg(k, 0.8, 0.95));
    if (s <= 0.02) return;
    ctx.save();
    for (const i of [-1, 1]) for (let j = 0; j < 3; j++) thread(ctx, i * 8, -38 + j * 4, i > 0 ? -0.75 + j * 0.5 : Math.PI + 0.75 - j * 0.5, (30 - 6 * j) * s, i * 2.7 + j * 4 + 9, Math.min(1, s * 1.5)); // from both shoulders, outward: never over the face
    drops(ctx, 5, -44, 12, 5, k, s);
    ctx.restore(); void h;
  };
})();
