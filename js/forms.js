// Solfall - the second weapons' build-ups (v3.4b on): how they look and sound. What they do is in player.js.
// (Lune's yumi has a file of its own, kyudo.js.) Everything here only draws what it is given.
//   Eos: the greatsword, the cracks in it, and what he owes (Owed Blows).
//   Vesper: the cuts and X's left on the foe (Crosscut).   Aster: the punches lit over her head (Combinations).
'use strict';
(function () {
  const FM = G.forms = {};
  const TAU = G.TAU, GOLD = '255,214,140', INK = '#05030c', UV = '138,104,255';

  function shape(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); }

  // ------------------------------------------------------------------ Vesper: Crosscut
  // One cut, as a long thin blade of light through (0, 0). lean: which way it slants (1 is a cut from the left).
  // (v3.5) 'dark' is true in a corrupted skin, or a costume's record (looks.js), which draws its own where it has one.
  const own = (d, f) => (d && d !== true && d[f] ? d : null), black = (d) => d === true;
  function cut(ctx, r, lean, a, col, hot, dark) {
    ctx.save(); ctx.rotate(lean * -0.86);
    if (own(dark, 'cross')) { dark.cross(ctx, r, lean, a, col, hot); ctx.restore(); return; }
    dark = black(dark);
    const w = r * 0.13;
    shape(ctx, [-r, 0, -r * 0.3, -w, r * 0.55, -w * 0.8, r, 0, r * 0.3, w, -r * 0.55, w * 0.8]);
    ctx.fillStyle = dark ? INK : G.rgba(hot, 0.95 * a); if (dark) ctx.globalAlpha *= a; ctx.fill();
    ctx.strokeStyle = G.rgba(dark ? UV : col, 0.9 * a); ctx.lineWidth = dark ? 1.4 : 1.1; ctx.stroke();
    ctx.restore();
  }
  // One place on the foe: the cut from the left, the one from the right, or both (an X). pop: 1 as it closes, to 0.
  FM.cross = function (ctx, x, y, r, left, right, a, pop, full, col, hot, dark) {
    const c = full ? GOLD : col;
    ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round';
    const k = 1 + 0.55 * pop * pop;
    ctx.scale(k, k); ctx.rotate(0.5 * pop * pop);
    if (left) cut(ctx, r, 1, a, c, hot, dark);
    if (right) cut(ctx, r, -1, a, c, hot, dark);
    if (left && right) { shape(ctx, [0, -r * 0.2, r * 0.2, 0, 0, r * 0.2, -r * 0.2, 0]); ctx.fillStyle = G.rgba(black(dark) ? UV : c, a); ctx.fill(); }
    ctx.restore();
  };

  // ------------------------------------------------------------------ Aster: Combinations
  const TURN = { side: 0, up: -Math.PI / 2, down: Math.PI / 2 };
  // The last three punches that landed, in a row over her head, the oldest first. face: the way she faces (forward).
  // kind: what they make ('plain' until there are three). k: how long they have left, for the last second.
  FM.knuckles = function (ctx, x, y, face, list, kind, k, pop, col, hot, dark) {
    const n = list.length, all = kind === 'all', ready = kind !== 'plain', c = all ? GOLD : col;
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha *= k * (ready ? 1 : 0.8); ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round';
    list.forEach((p, i) => {
      const s = (ready ? 6 : 5) * (i === n - 1 ? 1 + 0.7 * pop : 1);
      ctx.save(); ctx.translate((i - (n - 1) / 2) * 16, ready ? Math.sin(G.t * 7 + i) * 0.5 : 0); if (p === 'side') ctx.scale(face, 1); else ctx.rotate(TURN[p]);
      if (own(dark, 'knuckle')) { dark.knuckle(ctx, s, ready, all, c, hot); ctx.restore(); return; }
      shape(ctx, [-s, -s, -s * 0.1, -s, s * 1.15, 0, -s * 0.1, s, -s, s, s * 0.1, 0]);
      ctx.fillStyle = black(dark) ? INK : G.rgba(ready ? hot : c, 1); ctx.fill();
      ctx.strokeStyle = G.rgba(black(dark) ? (all ? GOLD : UV) : all ? GOLD : '7,19,13', 1); ctx.lineWidth = 1.3; ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  };

  // ------------------------------------------------------------------ Eos: the greatsword and Owed Blows
  const OWE = '255,132,84', OWEHOT = '255,226,178';
  // Broad and single-edged, widest near its end, with a rising sun cut through it above the guard.
  // W.lenK: how much of its length shows (his level sweep), W.roll: which way its edge is turned.
  // (v3.4f) It comes apart. o: { pop: 1 as a blow is held, falling to 0 (the crack tears across, then opens), strain: 0
  // to 1 as the time runs out (it breaks at 36 first, then at 22 and 50 too), size: the great blade of a Reckoning with two cracks, stump: the pieces are elsewhere,
  // ghost: only its shape, for the smear of a swing }
  const cutAt = (x) => [x - 2, -16, x + 1.8, -5, x - 1.6, -0.6, x + 2.4, 3, x - 0.8, 15];
  const BLADE = { dark: [6, -3.6, 18, -4.4, 24, -7.4, 27, -4.8, 41, -6, 45, -9.4, 49, -6.6, 61, -2.4, 53, 7, 46, 6.4, 43, 9.4, 38, 6, 20, 5.4, 6, 4],
    own: [6, -3.6, 30, -4.6, 33, -3.2, 37, -5.2, 50, -6.4, 61, -1.6, 54, 5.6, 45, 8, 28, 6.2, 6, 4] };
  function bladeShape(ctx, gold, col, hot, dark, big) {
    const lw = 1 / Math.sqrt(big || 1);
    const c = gold ? GOLD : col;
    if (own(dark, 'great')) { dark.great.draw(ctx, gold, c, hot, lw, shape); return; }
    dark = black(dark);
    const edge = dark ? UV : c;
    shape(ctx, dark ? BLADE.dark : BLADE.own);
    ctx.fillStyle = dark ? INK : '#3a1727'; ctx.fill();
    ctx.strokeStyle = G.rgba(edge, 1); ctx.lineWidth = 1.1 * lw; ctx.stroke();
    if (!dark) { // the edge, ground bright
      shape(ctx, [8, 2.4, 28, 3.8, 45, 5, 53.4, 3, 61, -1.6, 54, 5.6, 45, 8, 28, 6.2, 8, 4]);
      ctx.fillStyle = G.rgba(gold ? GOLD : hot, 0.96); ctx.fill();
    }
    ctx.strokeStyle = G.rgba(dark ? '226,214,255' : c, 0.65); ctx.lineWidth = 0.8 * lw;
    ctx.beginPath(); ctx.moveTo(22, -0.6); ctx.lineTo(52, -1.8); ctx.stroke();
  }
  // the part of the blade between two breaks (null: an end of it), with the broken edges lit
  function bladePart(ctx, x0, x1, lit, gold, col, hot, dark, big) {
    const lw = 1 / Math.sqrt(big || 1);
    const a = x0 == null ? [-2, -16, -2, 15] : cutAt(x0), b = x1 == null ? [70, -16, 70, 15] : cutAt(x1), p = a.slice();
    for (let i = b.length - 2; i >= 0; i -= 2) p.push(b[i], b[i + 1]);
    ctx.save(); shape(ctx, p); ctx.clip();
    bladeShape(ctx, gold, col, hot, dark, big);
    shape(ctx, own(dark, 'great') ? dark.great.pts : black(dark) ? BLADE.dark : BLADE.own); ctx.clip(); // (the lit edges stay on the metal)
    dark = black(dark);
    for (const e of [x0, x1]) {
      if (e == null) continue;
      const q = cutAt(e), way = () => { ctx.beginPath(); ctx.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) ctx.lineTo(q[i], q[i + 1]); };
      if (dark) { ctx.strokeStyle = G.rgba(UV, 0.9 * lit); ctx.lineWidth = 2.6 * lw; way(); ctx.stroke(); }
      ctx.strokeStyle = G.rgba(OWE, 0.85 * lit); ctx.lineWidth = (dark ? 1.2 : 3.4) * lw; way(); ctx.stroke();
      ctx.strokeStyle = G.rgba(OWEHOT, lit); ctx.lineWidth = 1.2 * lw; if (!dark) { way(); ctx.stroke(); }
    }
    ctx.restore();
  }
  // one of the four pieces by itself, about its own middle (greatsword.js)
  FM.greatPiece = function (ctx, i, dark, col, hot) {
    const X = [null, 22, 36, 50, null], mid = [14, 29, 43, 55][i];
    ctx.save(); ctx.translate(-mid, 0); bladePart(ctx, X[i], X[i + 1], 1, false, col, hot, dark, 2); ctx.restore();
  };
  FM.greatsword = function (ctx, W, n, reck, gold, col, hot, dark, o) {
    o = o || {};
    const worn = dark, gs0 = own(worn, 'great'); // (v3.5: the metal is the costume's; what is read on it, the cracks and what he owes, is as it was)
    dark = black(worn);
    const c = gold ? GOLD : col, k = Math.max(0.08, W.lenK == null ? 1 : W.lenK), edge = dark ? UV : c, size = o.size || 1;
    ctx.save();
    ctx.translate(W.fx, W.fy); ctx.rotate(W.ang); const roll = W.roll == null ? 1 : W.roll; ctx.scale(k, Math.abs(roll) < 0.2 ? (roll < 0 ? -0.2 : 0.2) : roll);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.globalCompositeOperation = 'source-over';
    if (o.ghost) { bladeShape(ctx, gold, col, hot, worn); ctx.restore(); return; }
    if ((!dark || n) && !o.stump) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= (0.28 + 0.14 * n + (reck ? 0.15 : 0)) / Math.sqrt(size);
      ctx.drawImage(G.fx.glow(n ? OWE : c), 2, -24 * Math.sqrt(size), 62 * size, 48 * Math.sqrt(size)); ctx.restore();
    }
    // a long wrapped grip and a ring at its end
    ctx.strokeStyle = dark ? INK : '#1c0811'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(5, 0); ctx.stroke();
    ctx.strokeStyle = G.rgba(edge, 0.9); ctx.lineWidth = 0.9;
    for (let x = -11; x < 4; x += 3.2) { ctx.beginPath(); ctx.moveTo(x, -1.7); ctx.lineTo(x + 1.6, 1.7); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(-15.4, 0, 2.2, 0, TAU); ctx.stroke();
    // the blade, whole or in as many pieces as it is broken into
    const pop = o.pop || 0, strain = o.strain || 0, tear = G.clamp((1 - pop) / 0.5, 0, 1), opened = G.ease.outCubic(G.clamp((0.6 - pop) / 0.6, 0, 1));
    const near = strain > 0.66 ? 1 : 0, beat = 0.82 + 0.18 * Math.sin(G.t * (near ? 26 : 13));
    // how wide each break stands open, along the blade: [22, 36, 50]
    const g1 = 1.5 + 0.9 * strain, g2 = 2.4 + 2.6 * strain;
    const gaps = n >= 2 ? [g2 * opened, G.lerp(g1, g2, opened), g2 * opened] : n === 1 ? [0, g1 * opened, 0] : [0, 0, 0];
    ctx.save(); ctx.translate(6 * (1 - size), 0); ctx.scale(size, Math.max(size, o.thick || 0)); // (however great it grows, it grows out of the guard)
    if (o.stump) bladePart(ctx, null, 22, 1, gold, col, hot, worn);
    else if (gaps[0] + gaps[1] + gaps[2] < 0.05) bladeShape(ctx, gold, col, hot, worn, size);
    else {
      const X = [null]; const G0 = [0];
      [22, 36, 50].forEach((x, i) => { if (gaps[i] > 0.05) { X.push(x); G0.push(gaps[i]); } });
      X.push(null);
      let along = 0;
      const at = [];
      for (let i = 0; i + 1 < X.length; i++) {
        along += G0[i] || 0;
        const loose = Math.min(1, along / 6), sway = Math.sin(G.t * (2.1 + i * 0.7) + i * 2.3) * loose * (1.3 + strain) + (near ? Math.sin(G.t * 63 + i * 4) * 0.35 * loose : 0);
        at.push({ x0: X[i], x1: X[i + 1], dx: along, dy: sway + (i % 2 ? -1 : 1) * loose * 1.1 * (i ? 1 : 0), rot: i ? (i % 2 ? 1 : -1) * loose * (0.035 + 0.05 * strain) : 0 });
      }
      // what holds them: threads of what he owes, or in the corrupted skin black roots and torn strands
      for (let i = 1; i < at.length; i++) {
        const a = at[i - 1], b = at[i], x = b.x0;
        for (const [j, y] of [[0, -3], [1, 1], [2, 4]]) {
          const xa = x + a.dx - 1.5, xb = x + b.dx + 1.5, mid = (xa + xb) / 2, bend = Math.sin(G.t * 9 + i * 2 + j * 2) * (0.8 + gaps[1] * 0.35);
          ctx.beginPath(); ctx.moveTo(xa, y + a.dy); ctx.quadraticCurveTo(mid, y + (a.dy + b.dy) / 2 + bend, xb, y + b.dy);
          if (dark) { ctx.strokeStyle = G.rgba(UV, 0.8); ctx.lineWidth = 2.3 / Math.sqrt(size); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4 / Math.sqrt(size); ctx.stroke(); } else { ctx.strokeStyle = G.rgba(OWE, 0.85 * beat); ctx.lineWidth = 1.3 / Math.sqrt(size); ctx.stroke(); }
        }
      }
      for (const p of at) {
        const m = ((p.x0 == null ? 6 : p.x0) + (p.x1 == null ? 60 : p.x1)) / 2;
        ctx.save(); ctx.translate(m + p.dx, p.dy); ctx.rotate(p.rot); ctx.translate(-m, 0);
        bladePart(ctx, p.x0, p.x1, beat, gold, col, hot, worn, size);
        ctx.restore();
      }
    }
    // the newest crack, tearing across the metal before it opens
    if (n && pop > 0 && opened < 1 && !o.stump) {
      for (const x of n >= 2 ? [22, 50] : [36]) {
        const q = cutAt(x);
        ctx.setLineDash([34 * tear, 99]);
        const way = () => { ctx.beginPath(); ctx.moveTo(q[0], Math.max(-7, q[1])); for (let i = 2; i < q.length; i += 2) ctx.lineTo(q[i], Math.min(8, q[i + 1])); };
        ctx.globalAlpha *= 1; ctx.strokeStyle = G.rgba(OWE, 0.9 * (1 - opened)); ctx.lineWidth = 3.2; way(); ctx.stroke();
        ctx.strokeStyle = G.rgba(OWEHOT, 1 - opened); ctx.lineWidth = 1.2; way(); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
    if (gs0 && gs0.great.guard) { ctx.scale(1, 1 + 0.35 * (size - 1)); gs0.great.guard(ctx, gold, c, hot, shape); ctx.restore(); return; }
    // the sun, half risen, and the guard it rises from
    ctx.fillStyle = G.rgba(edge, 0.95); ctx.beginPath(); ctx.arc(9.5, 0, 3, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fill();
    for (const q of [-0.8, 0, 0.8]) { ctx.beginPath(); ctx.moveTo(9.5 + Math.cos(q) * 4, Math.sin(q) * 4); ctx.lineTo(9.5 + Math.cos(q) * 6.6, Math.sin(q) * 5.6); ctx.stroke(); }
    const gs = 1 + 0.35 * (size - 1);
    ctx.scale(1, gs);
    shape(ctx, [3.6, -9, 6.6, -6.6, 7.6, 0, 6.6, 6.6, 3.6, 9, 4.6, 0]);
    ctx.fillStyle = dark ? INK : G.rgba(c, 1); ctx.fill(); if (dark) { ctx.strokeStyle = G.rgba(UV, 0.9); ctx.stroke(); }
    ctx.restore();
  };
  // What he owes, over his head: one shard for each point of health (those of one blow stand together), over a line
  // that shortens until it is due. It beats faster near the end.
  FM.debt = function (ctx, x, y, list, t, T, pop, dark) {
    const n = list.reduce((s, v) => s + v, 0), near = t < 2, beat = near ? 0.6 + 0.4 * Math.sin(G.t * 22) : 1, gap = 11, blow = 6;
    let px = -((n - 1) * gap + (list.length - 1) * blow) / 2;
    ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round';
    const k = 1 + 0.4 * pop; ctx.scale(k, k);
    list.forEach((v) => {
      for (let i = 0; i < v; i++) {
        if (own(dark, 'debt')) { ctx.save(); ctx.translate(px, 0); dark.debt(ctx, beat, OWE, OWEHOT); ctx.restore(); px += gap; continue; }
        shape(ctx, [px, -8, px + 4.4, -1.4, px + 0.6, 7.4, px - 4.2, 0.6]);
        ctx.fillStyle = black(dark) ? INK : G.rgba(OWE, beat); ctx.fill();
        ctx.strokeStyle = black(dark) ? G.rgba(OWE, beat) : 'rgba(40,10,14,0.95)'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.strokeStyle = G.rgba(OWEHOT, beat); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px - 1, -4.6); ctx.lineTo(px + 1.4, -0.6); ctx.lineTo(px - 0.6, 3.6); ctx.stroke();
        px += gap;
      }
      px += blow;
    });
    const w = 24 * G.clamp(t / T, 0, 1);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(20,8,14,0.85)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-24, 14); ctx.lineTo(24, 14); ctx.stroke();
    ctx.strokeStyle = G.rgba(near ? '255,90,70' : OWEHOT, beat); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-w, 14); ctx.lineTo(w, 14); ctx.stroke();
    ctx.restore();
  };

  // ------------------------------------------------------------------ changing weapon (v3.4e)
  // Round the hand that holds the weapon. ready: two small arcs chase each other (a change now is a ready one); open:
  // a gold edge (Opening Blow waits); hand: a gold ring that runs out (Handover waits for a special).
  FM.swap = function (ctx, W, ready, open, hand, hot, dark, big) {
    if (!ready && !open && !(hand > 0)) return;
    const x = W.hx != null ? W.hx : W.fx, y = W.hy != null ? W.hy : W.fy, c = black(dark) ? UV : hot;
    ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round';
    const r1 = 10 * big, r2 = 10 * big + 5;
    if (ready || open) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha *= 0.32 + 0.1 * Math.sin(G.t * 6); ctx.drawImage(G.fx.glow(open ? GOLD : c), -19, -19, 38, 38); ctx.globalAlpha /= 0.32 + 0.1 * Math.sin(G.t * 6);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (ready) {
      ctx.strokeStyle = G.rgba(c, 0.95); ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 1.4;
      for (const o of [0, Math.PI]) {
        const a = G.t * 4 + o, e = a + 1.9;
        ctx.beginPath(); ctx.arc(0, 0, r1, a, e); ctx.stroke();
        ctx.save(); ctx.rotate(e); ctx.translate(r1, 0); shape(ctx, [-2.4, -0.6, 2.4, -0.6, 0, 3.4]); ctx.fill(); ctx.restore();
      }
    }
    if (open) { ctx.save(); ctx.rotate(W.ang || 0); ctx.strokeStyle = G.rgba(GOLD, 0.7 + 0.3 * Math.sin(G.t * 14)); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(9 * big, -5 * big); ctx.lineTo(9 * big + 14, -5 * big); ctx.moveTo(9 * big, 5 * big); ctx.lineTo(9 * big + 14, 5 * big); ctx.stroke(); ctx.restore(); }
    if (hand > 0) { ctx.strokeStyle = G.rgba(GOLD, 0.95); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r2, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, hand)); ctx.stroke(); }
    ctx.restore();
  };

  // ------------------------------------------------------------------ sounds, their own
  const A = G.audio, S = A.synth;
  // a cut left open, and one closed into an X (they climb: play's pitch)
  A.define('xOpen', () => { S.tone({ type: 'triangle', f0: 1500, f1: 1380, dur: 0.06, vol: 0.05 }); S.noise({ dur: 0.04, vol: 0.05, type: 'highpass', f0: 5200 }); });
  A.define('xClose', () => { for (let i = 0; i < 2; i++) S.noise({ dur: 0.07, delay: i * 0.035, vol: 0.12, f0: 2600 + 900 * i, f1: 5600, q: 2 }); S.tone({ type: 'triangle', f0: 880, f1: 1320, dur: 0.14, vol: 0.09 }); });
  // one X going off, and the third
  A.define('xCut', () => { S.noise({ dur: 0.1, vol: 0.24, f0: 1200, f1: 5200, q: 1.1 }); S.tone({ type: 'triangle', f0: 620, f1: 240, dur: 0.12, vol: 0.14 }); });
  A.define('xLast', () => { S.noise({ dur: 0.34, vol: 0.28, f0: 5200, f1: 500, q: 0.7 }); S.tone({ type: 'sine', f0: 190, f1: 48, dur: 0.36, vol: 0.4 }); S.tone({ type: 'triangle', f0: 1320, f1: 1240, dur: 0.4, vol: 0.05, delay: 0.03 }); });
  // a punch lit on the knuckles, higher for up and lower for down; three that make something; one of each
  A.define('pLoad', (o) => { const f = o && o.kind === 'up' ? 520 : o && o.kind === 'down' ? 260 : 390; S.tone({ type: 'square', f0: f, f1: f * 0.98, dur: 0.05, vol: 0.035 }); S.noise({ dur: 0.035, vol: 0.08, f0: 1500, f1: 900, q: 3 }); });
  A.define('pAll', () => { [260, 390, 520].forEach((f, i) => S.tone({ type: 'triangle', f0: f, f1: f, dur: 0.22, delay: i * 0.045, vol: 0.09 })); });
  // her fist driven out (the lunge, the uppercut), and come down
  A.define('pRush', () => { S.noise({ dur: 0.2, vol: 0.22, f0: 480, f1: 2600, q: 0.8 }); S.tone({ type: 'sawtooth', f0: 110, f1: 190, dur: 0.16, vol: 0.06 }); });
  A.define('pBlow', () => { S.noise({ dur: 0.12, vol: 0.3, type: 'lowpass', f0: 1500, f1: 240 }); S.tone({ type: 'sine', f0: 180, f1: 58, dur: 0.2, vol: 0.36 }); });
  // the greatsword through the air; a blow held in it, the seconds running out, and all of it due
  A.define('greatSwing', () => { S.noise({ dur: 0.3, vol: 0.3, f0: 260, f1: 1500, q: 0.7, attack: 0.06 }); S.tone({ type: 'sine', f0: 110, f1: 62, dur: 0.26, vol: 0.14 }); });
  A.define('oweHold', () => { S.tone({ type: 'triangle', f0: 420, f1: 396, dur: 0.5, vol: 0.14 }); S.tone({ type: 'triangle', f0: 631, f1: 600, dur: 0.32, vol: 0.07 }); S.noise({ dur: 0.07, vol: 0.3, f0: 3200, f1: 900, q: 1.5 }); S.tone({ type: 'sine', f0: 140, f1: 52, dur: 0.24, vol: 0.34 }); });
  A.define('oweTick', () => { S.tone({ type: 'sine', f0: 98, f1: 70, dur: 0.12, vol: 0.2 }); S.tone({ type: 'sine', f0: 92, f1: 64, dur: 0.12, delay: 0.15, vol: 0.14 }); });
  A.define('owePay', () => { for (let i = 0; i < 4; i++) S.noise({ dur: 0.06, delay: i * 0.03, vol: 0.2, f0: 4200 - 700 * i, f1: 1400, q: 2.4 }); S.tone({ type: 'sawtooth', f0: 180, f1: 60, dur: 0.3, vol: 0.12 }); });
  // Reckoning: raised, brought down, and everything cleared (heavier for each blow)
  A.define('reckRise', () => { S.noise({ dur: 0.46, vol: 0.1, type: 'bandpass', f0: 240, f1: 900, q: 1.4, attack: 0.3 }); S.tone({ type: 'sine', f0: 82, f1: 164, dur: 0.48, vol: 0.12 }); });
  A.define('reckSwing', () => { S.noise({ dur: 0.36, vol: 0.4, f0: 320, f1: 2600, q: 0.6 }); S.tone({ type: 'sine', f0: 150, f1: 40, dur: 0.4, vol: 0.4 }); });
  A.define('reckClear', (o) => { const n = (o && o.n) || 1; [0, 7, 12].slice(0, n + 1).forEach((st, i) => S.tone({ type: 'triangle', f0: 196 * Math.pow(2, st / 12), f1: 194 * Math.pow(2, st / 12), dur: 1, delay: i * 0.05, vol: 0.1 })); S.noise({ dur: 0.5, vol: 0.2 + 0.06 * n, type: 'lowpass', f0: 2400, f1: 180 }); S.tone({ type: 'sine', f0: 96, f1: 34, dur: 0.6, vol: 0.4 }); });
  // a change made ready, and made; Opening Blow; Handover into a special; Duet; Moonthread; something kept for the other weapon
  A.define('swReady', () => { S.tone({ type: 'sine', f0: 740, f1: 988, dur: 0.12, vol: 0.05 }); });
  A.define('swGo', () => { S.tone({ type: 'triangle', f0: 494, f1: 740, dur: 0.12, vol: 0.08 }); S.noise({ dur: 0.1, vol: 0.08, f0: 1800, f1: 4200, q: 2 }); });
  A.define('swOpen', () => { S.noise({ dur: 0.12, vol: 0.2, f0: 4200, f1: 1100, q: 1.2 }); S.tone({ type: 'triangle', f0: 330, f1: 165, dur: 0.16, vol: 0.14 }); });
  A.define('swHand', () => { [370, 554].forEach((f, i) => S.tone({ type: 'triangle', f0: f, f1: f * 1.01, dur: 0.3, delay: i * 0.06, vol: 0.08 })); });
  A.define('swDuet', () => { for (let i = 0; i < 2; i++) { S.noise({ dur: 0.12, delay: i * 0.06, vol: 0.2, f0: 1400 + 1600 * i, f1: 5200, q: 1 }); S.tone({ type: 'triangle', f0: 440 * (1 + 0.5 * i), f1: 438 * (1 + 0.5 * i), dur: 0.4, delay: i * 0.06, vol: 0.09 }); } });
  A.define('swThread', () => { S.tone({ type: 'sawtooth', f0: 220, f1: 660, dur: 0.16, vol: 0.05 }); S.tone({ type: 'sine', f0: 660, f1: 1320, dur: 0.3, delay: 0.04, vol: 0.07 }); });
  A.define('swBank', () => { S.tone({ type: 'sine', f0: 294, f1: 440, dur: 0.22, vol: 0.1 }); S.tone({ type: 'triangle', f0: 880, f1: 880, dur: 0.18, delay: 0.1, vol: 0.05 }); });
  Object.assign(A.vary, { swOpen: 0.6, swDuet: 0.4, greatSwing: 1.2, xOpen: 1, xClose: 0.4, xCut: 0.8, xLast: 0.4, pLoad: 0.3, pRush: 1, pBlow: 1 });
})();
