// Solfall - the frame shared by the duelling bosses (the Magus, the Veil, the Knight): health,
// three phases, stagger, attack selection and the script runner. Each boss file supplies its
// attacks, movement and drawing, and calls G.makeBoss with them. The Warden keeps its own file.
'use strict';
(function () {
  const { wait, tween } = G.seq;
  const E = G.ease, FLOOR = G.FLOOR, H = G.hazards;
  const KITE_T = 2.6; // seconds of keeping away before a boss answers at range
  const ABOVE_T = 1.4; // seconds of riding over its head (on it, hopping on it, or on a ledge above) before it answers

  // the bosses a run is drawn from. A boss file loaded later adds itself (G.BOSS_IDS.push), so a
  // missing or broken file simply leaves it out.
  G.BOSS_IDS = ['warden', 'mage', 'assassin', 'knight'];
  G.PRACTICE_IDS = []; // (v3.3a) others the proving ring offers, though a run never draws them as a trial
  G.setBoss = function (id) {
    G.boss = G.bosses[id] || G.bosses.warden;
    G.arena.setTheme(G.boss.theme || 'warden');
    return G.boss;
  };

  // (v3.3a) A boss has three phases, each a third of its bar, unless it says otherwise (B.phases = 2: halves).
  G.phasesOf = (B) => (B && B.phases) || 3;
  G.phaseFloor = (B, n) => Math.floor(B.maxHp * (G.phasesOf(B) - n) / G.phasesOf(B)); // the health phase n ends at

  // ------------------------------------------------------------------ helpers the boss files share
  const K = G.kit = {};
  K.hard = () => G.fierce();
  K.gentle = () => G.settings.difficulty === 0;
  // Tells: many attacks have two ways of going, and a small thing the boss does beforehand says which.
  // This decides the way: by chance p, or as forced for a test. G.debug.variant = 'plain' turns every
  // variant off; any other value turns on the variants it names ('fast', 'follow,blaze', ...).
  K.chance = function (p, tag) {
    const v = G.debug.variant;
    if (v) return v !== 'plain' && String(v).split(',').includes(tag);
    return G.rng() < p;
  };
  // (a boss may set teleK to shorten or lengthen its own warnings: v2.4d)
  K.T = () => { const t = G.diff().tele, k = (G.boss && G.boss.teleK) || 1; return k < 1 ? Math.max(Math.min(t, 0.6), t * k) : t * k; }; // (never below 0.6 for it)

  // One-step damage check for an impact.
  K.crush = function (x, cy, hw, hh, dmg) {
    H.add({
      kind: 'crush', x, dmg: dmg || 1,
      update() { if (this.t > 0.07) this.dead = true; },
      hits(P) { return G.rectsOverlap(P.box(), { cx: x, cy, hw, hh }); },
      // (v2.6f) the shock of the landing, over what it hits for the few frames it hits: only sparks and dust
      // used to show there, so the edge of a landing hit from empty air
      draw(ctx) {
        const c = (this.tint || G.pal()).boss, f = 1 - Math.min(1, this.t / 0.1);
        const g = ctx.createRadialGradient(x, cy, 0, x, cy, Math.hypot(hw, hh) + 6);
        g.addColorStop(0, G.rgba(c, 0.42 * f)); g.addColorStop(0.8, G.rgba(c, 0.28 * f)); g.addColorStop(1, G.rgba(c, 0.1 * f));
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g;
        ctx.beginPath(); ctx.roundRect(x - hw - 4, cy - hh - 4, hw * 2 + 8, hh * 2 + 8, Math.min(hw, hh) * 0.6); ctx.fill(); ctx.restore();
      },
    });
  };

  // (v2.6f) Gentle only: a soft lane along the floor where a body is about to come through (a dash, a
  // thrust, a flying knee), shown for dur seconds, in the boss's light. It hurts nothing: the body does.
  // Standard and Merciless read the body alone, so this does nothing there.
  K.gentleLane = function (x0, x1, dur, o) {
    if (!K.gentle() || dur <= 0) return null;
    o = o || {};
    const l = Math.min(x0, x1), r = Math.max(x0, x1), h = o.h || 80, dir = G.sign(x1 - x0) || 1;
    return H.add({
      kind: 'gentle', layer: 'under', x: (l + r) / 2, tint: o.tint,
      update() { if (this.t > dur) this.dead = true; },
      draw(ctx) {
        const c = (this.tint || G.pal()).hot, k = Math.min(1, this.t / dur), y = FLOOR - h;
        ctx.save();
        ctx.fillStyle = G.rgba(c, 0.05 + 0.08 * k); ctx.fillRect(l, y, r - l, h);
        ctx.strokeStyle = G.rgba(c, 0.2 + 0.3 * k); ctx.lineWidth = 1.5; ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(l, y); ctx.lineTo(r, y); ctx.moveTo(l, FLOOR - 1); ctx.lineTo(r, FLOOR - 1); ctx.stroke();
        ctx.setLineDash([]);
        // chevrons along it, the way it will come
        ctx.strokeStyle = G.rgba(c, 0.15 + 0.3 * k); ctx.lineWidth = 3;
        const cy = y + h / 2, s = Math.min(16, h * 0.25), gap = 70, off = (this.t * 160) % gap;
        for (let px = l + off; px < r; px += gap) {
          const cx = dir > 0 ? px : r - (px - l);
          ctx.beginPath(); ctx.moveTo(cx - dir * s * 0.6, cy - s); ctx.lineTo(cx + dir * s * 0.4, cy); ctx.lineTo(cx - dir * s * 0.6, cy + s); ctx.stroke();
        }
        ctx.restore();
      },
    });
  };

  K.impact = function (x, big, col) {
    const P = G.pal();
    G.fx.shake(big ? 20 : 12); G.fx.punch(big ? 0.03 : 0.015);
    G.audio.play('slam');
    G.fx.ring(x, FLOOR - 4, { r0: 20, r1: big ? 240 : 150, life: 0.4, color: col || P.hot, width: 8 });
    G.fx.thud(x, FLOOR, big ? 1.9 : 1.15, { col: col || P.boss });
    G.fx.light(x, FLOOR - 30, big ? 300 : 200, col || P.hot, 0.2, 0.5);
    G.fx.burst(x, FLOOR - 6, { n: big ? 12 : 6, color: '22,18,32', speed: [150, 560], angle: -Math.PI / 2, spread: 2.2, life: [0.6, 1.2], size: [5, 11], kind: 'chunk', grav: 1500 });
    G.fx.burst(x, FLOOR - 6, { n: big ? 20 : 10, color: col || P.boss, speed: [150, 600], angle: -Math.PI / 2, spread: 2.6, life: [0.2, 0.6], kind: 'spark', size: [2, 4], grav: 900 });
  };

  // A warning column that a script moves and fills by hand (k from 0 to 1), then removes.
  K.columnMark = function (x, w, quiet) {
    const DANGER = G.COL.danger;
    return H.add({
      kind: 'mark', layer: 'under', x, w, k: 0, locked: false,
      update() { },
      draw(ctx) {
        if (quiet) return; // a blow whose warning is the body that deals it
        const l = this.x - this.w / 2, top = FLOOR - 330;
        const late = this.locked ? 0.5 + 0.5 * Math.sin(this.t * 55) : 0;
        const g = ctx.createLinearGradient(0, top, 0, FLOOR);
        g.addColorStop(0, G.rgba(DANGER, 0));
        g.addColorStop(1, G.rgba(DANGER, 0.12 + 0.1 * this.k + 0.12 * late));
        ctx.fillStyle = g; ctx.fillRect(l, top, this.w, FLOOR - top);
        ctx.fillStyle = G.rgba(DANGER, 0.14 + 0.1 * late);
        ctx.beginPath(); ctx.ellipse(this.x, FLOOR - 1, this.w / 2, 10, 0, 0, G.TAU); ctx.fill();
        ctx.fillStyle = G.rgba(DANGER, 0.36);
        ctx.beginPath(); ctx.ellipse(this.x, FLOOR - 1, this.w / 2 * this.k, 10 * this.k, 0, 0, G.TAU); ctx.fill();
        ctx.strokeStyle = G.rgba(DANGER, 0.55 + 0.4 * this.k); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(this.x, FLOOR - 1, this.w / 2, 10, 0, 0, G.TAU); ctx.stroke();
      },
    });
  };

  // A thin dashed line from (ox, oy) that follows the hero and then holds still: where something
  // thrown is about to fly. Read its .ang when it has run out (tele); lock is how long it holds.
  K.aim = function (ox, oy, tele, lock) {
    const P = G.player, DANGER = G.COL.danger;
    return H.add({
      kind: 'aim', ox, oy, ang: Math.atan2(P.y - 24 - oy, P.x - ox),
      update() {
        if (this.t < tele - (lock || 0.16)) this.ang = Math.atan2(P.y - 24 - this.oy, P.x - this.ox);
        if (this.t >= tele) this.dead = true;
      },
      draw(ctx) {
        const k = Math.min(1, this.t / tele), held = this.t >= tele - (lock || 0.16);
        ctx.strokeStyle = G.rgba(DANGER, 0.25 + 0.5 * k); ctx.lineWidth = held ? 3 : 1.5 + k;
        ctx.setLineDash([10, 8]); ctx.lineDashOffset = -this.t * 90;
        ctx.beginPath(); ctx.moveTo(this.ox, this.oy); ctx.lineTo(this.ox + Math.cos(this.ang) * 1500, this.oy + Math.sin(this.ang) * 1500); ctx.stroke();
        ctx.setLineDash([]);
      },
    });
  };

  // An aura: streaks of the boss's light torn upward around it, for the moment it changes.
  // A boss that is struck rocks back from the blow about its feet and is pressed down for an
  // instant, then springs upright. Called by each boss's draw, right after it moves to its feet.
  // (The squash is set the moment the blow lands, so it is held for the whole of the hit-freeze.)
  K.recoil = function (ctx, b) {
    if (b.rec) ctx.rotate(b.rec);
    if (b.sq) ctx.scale(1 + b.sq * 0.7, 1 - b.sq);
  };

  // A boss that turns to face the other way turns; it does not flip in one frame. K.turn (run every
  // frame by the kit) notices the change of facing and K.faceX gives the drawn width: the figure
  // narrows through the turn and opens out the other way, eased in and out over TURN_T, as the hero's
  // does. Turning back mid-turn carries on from where it is. A boss that is out of sight just faces
  // the new way. (The Wolf has its own, slower turn: w.tf in wolf.js.)
  // (v2.5e) A boss with snapTurn: true flips at once instead, frame to frame, as the quick fighters in
  // Hollow Knight do: the user wanted to try it on the bosses that are not heavy (the Magus, the Veil,
  // the Knight, Kairo, Aurel). The Warden keeps the turn; the Wolf and the Leviathan have their own.
  K.STAGGER_GRACE = 4; // (v3.1i) seconds after a stagger in which the bar takes nothing
  const TURN_T = 0.16;
  K.turn = function (b, dt, snap) {
    if (b.tqf !== b.face) {
      const unseen = snap || b.tqf == null || b.hidden || b.alpha === 0;
      b.tq0 = unseen ? 1 : -K.turnK(b); b.tqP = unseen ? 1 : 0; b.tqf = b.face;
    }
    if (b.tqP < 1) b.tqP = Math.min(1, b.tqP + dt / TURN_T);
  };
  // the turn as a signed width: -1 still showing the old way, 1 settled the new way
  K.turnK = function (b) {
    if (b.tqP == null || b.tqP >= 1) return 1;
    const p = b.tqP, s = p * p * (3 - 2 * p);
    return b.tq0 + (1 - b.tq0) * s;
  };
  K.faceX = function (b, min) {
    const t = K.turnK(b), m = min || 0.22;
    return b.face * (Math.abs(t) < m ? m * (t < 0 ? -1 : 1) : t);
  };

  K.aura = function (x, y, col, w, h, n) {
    for (let i = 0; i < (n || 3); i++) {
      G.fx.spawn({ kind: 'spark', x: x + G.rand(-w, w), y: y - G.rand(0, h * 0.5), vx: G.rand(-30, 30), vy: -G.rand(500, 1100), life: G.rand(0.18, 0.4), size: G.rand(1.6, 3.4), color: col, len: 0.07 });
    }
  };

  // ------------------------------------------------------------------ the frame
  // B supplies: id, name, short, sub, taunt, theme, hudCols, BASE_HP, poise0, w, h (body size),
  // gaps, bags, cards, first, ATTACKS, and the hooks setup, enter, idle, tick, draw, drawGround.
  // Optional hooks: phaseIn, phaseOut, dying, onStagger, onRecover, onRelease, onInterrupt,
  // extraTargets, vuln, blocked, finale (name of a once-only attack below 12% health),
  // answer (the attack it uses on a hero who keeps away from it; kiting(P, b) overrides the test),
  // bounds() (walls of its own, kept up between attacks), drawOver (drawn above the arena and the boss).
  //
  // A change of phase is the boss's own scene. The frame stops the fight, runs phaseIn(n) (how it
  // falls), turns the arena's colours and shows the phase's name, runs phaseOut(n) (what it becomes),
  // then lets the fight go on. Nothing else is shared: no rings, no platforms, no second line of text.
  G.makeBoss = function (B) {
    G.bosses[B.id] = B;
    B.kit = true;

    B.reset = function () {
      B.maxHp = Math.round(B.BASE_HP * G.diff().bossHp);
      B.hp = B.maxHp;
      B.phase = 1; B.poise = 0; B.poiseMax = B.poise0 * G.POISE * (G.diff().poise || 1); B.staggered = false;
      B.invuln = true; B.active = false; B.dead = false; B.dying = false; B.toppled = false; B.down = false;
      B.script = null; B.attackName = ''; B.bag = []; B.lastAtk = ''; B.forceNext = G.corrupt.opener(B, 1) || (B.first && B.first[1]) || '';
      B.t = 0; B.lastStand = false; B.kite = 0; B.above = 0; B.breakAt = 0; B.graceAt = 0;
      B.body = { x: 900, y: FLOOR, face: -1, flash: 0, kick: 0, kx: 0, ctrl: true, hidden: false, exposed: false, jit: 0 };
      B.core = { x: 900, y: FLOOR - B.h * 0.55, r: B.w * 0.5 };
      G.bounds = null; G.wind = 0;
      G.arena.layout(B.id, 1); // (most have nothing in phase I)
      B.setup();
    };
    B.attract = function () { B.reset(); };

    // ---------------------------------------------------------------- targets and damage
    B.bodyBox = function () {
      const b = B.body;
      return { cx: b.x, cy: b.y - B.h / 2, hw: B.w / 2, hh: B.h / 2 };
    };
    B.targets = function () {
      const out = [];
      if (!B.active || B.dead || (B.dying && !B.toppled)) return out;
      if (!B.body.hidden) {
        const bb = B.bodyBox();
        out.push({ id: 'body', kind: 'body', ref: B.body, cx: bb.cx, cy: bb.cy, hw: bb.hw, hh: bb.hh });
      }
      if (B.extraTargets) B.extraTargets(out);
      return out;
    };

    B.damage = function (amount, t, info) {
      // toppled at nothing: any blow ends it, plainly (E is the finishing blow, see finish.js)
      // (blows still in the air as it goes down pass through: the choice comes once it is down)
      if (B.toppled) {
        if (!B.down) return false;
        B.body.flash = 1;
        if (B.onLastHit) B.onLastHit(); else B.finishOff(false); // (onLastHit: one whose end is always the hero's own last blow, Oren)
        return true;
      }
      if (!B.active || B.dead || B.dying || B.invuln) return false;
      // crystals, clones and the like take the blow themselves
      if (t.kind === 'extra') return t.ref.onHit(amount, info, t);
      // (an arrow already inside, info.inside, cannot be guarded or slipped: the blow it went in with could be. v3.4a)
      if (B.blocked && !(info.inside && !(B.bound && B.bound())) && B.blocked(t, info)) return false;
      const b = B.body;
      // a Reckoning's ward takes the blow; the one that breaks it throws the boss down
      if (B.ward) {
        b.flash = 1;
        if (G.moments.wardHit(B, amount, info)) { if (B.onReckon) B.onReckon(false); stagger(); }
        return true;
      }
      amount = G.sets.amp(amount, info); // (the Gloam mark: sets.js)
      let mult = B.staggered ? (B.staggerMult || 1.4) * G.relics.staggerK() : 1;
      if (b.exposed) mult *= 1.3;
      if (B.vuln) mult *= B.vuln(t, info);
      const dmg = Math.round(amount * mult);
      // (B.holdHp: health nothing takes it below until it has played out a scene of its own there, B.onHold: Oren)
      const hold = B.holdHp ? B.holdHp() : 0, floorHp = Math.max(G.phaseFloor(B, B.phase), hold);
      B.hp = Math.max(floorHp, B.hp - dmg);
      G.player.stats.dmg += dmg; G.flow.dealt(dmg); G.sets.dealt(amount, info); G.relics.dealt(amount, info); G.run.tally(dmg, info);
      // (an ember burning, info.tick, hurts without a flinch, a number or any stagger)
      if (!info.tick) {
        b.flash = 1;
        b.kx = G.clamp(b.kx + (info.dir || G.sign(b.x - G.player.x) || 1) * (info.lance ? 14 : info.heavy ? 10 : 5), -18, 18);
        // it rocks away from the blow and is pressed down by it (see K.recoil)
        const big = info.finisher ? 1.5 : info.lance ? 1.25 : info.heavy ? 1 : 0.45;
        b.recV = G.clamp((b.recV || 0) + (info.dir || G.sign(b.x - G.player.x) || 1) * 2.4 * big, -5, 5);
        b.sq = Math.max(b.sq || 0, 0.045 + 0.05 * big);
        if (G.settings.numbers) {
          G.fx.text(info.x + G.rand(-12, 12), info.y - 16, String(dmg), {
            color: (B.staggered || b.exposed || info.finisher) ? '255,226,140' : '255,255,255',
            size: info.finisher ? 28 : info.heavy ? 23 : 17, life: info.finisher ? 0.8 : 0.65, pop: true,
          });
        }
        if (!B.staggered && !(B.t < B.graceAt)) { // (v3.1i: nothing for a few seconds after a stagger, see staggerScript)
          B.poise += (amount * (B.poiseK || 1.15) * (info.poise || 1) + (info.lance ? 60 : 0)) * G.relics.poiseK();
        }
      }
      if (B.onHit && !info.tick) B.onHit(dmg, info);
      if (B.hp <= 0) die();
      else if (hold && B.hp <= hold) B.onHold();
      else if (B.phase < G.phasesOf(B) && B.hp <= floorHp) beginPhase(B.phase + 1);
      else if (!B.staggered && B.poise >= B.poiseMax && !B.steadfast) stagger(); // (B.steadfast: a working that no blow stops; the stagger waits for the next blow after it)
      return true;
    };

    // ---------------------------------------------------------------- script control
    function release() {
      const b = B.body;
      b.ctrl = false; b.exposed = false; b.jit = 0;
      G.wind = 0; G.bounds = B.bounds ? B.bounds() : null;
      if (B.onRelease) B.onRelease();
    }
    function interrupt() {
      B.script = null; B.attackName = '';
      release();
      H.clear(true);
      if (B.onInterrupt) B.onInterrupt();
    }
    B.release = release; B.interrupt = interrupt;

    B.pushPlayer = function (force, range) {
      const P = G.player, b = B.body;
      if (P.dead) return;
      if (Math.abs(P.x - b.x) < (range || 420)) {
        P.vx = (G.sign(P.x - b.x) || 1) * (force || 560); P.vy = -380; P.stun = 0.3;
        P.onGround = false; P.plat = null; P.dashT = 0; P.atk = null;
      }
    };

    function stagger() {
      interrupt();
      B.staggered = true; B.poise = B.poiseMax;
      const b = B.body, cy = b.y - B.h / 2;
      G.audio.play('stagger');
      G.fx.stop(0.12); G.fx.shake(14); G.fx.flash(G.COL.starHot, 0.3, 0.3); G.fx.impact(b.x, cy, 0.07);
      G.fx.ring(b.x, cy, { r0: 40, r1: 280, life: 0.6, color: G.COL.starHot, width: 10 });
      G.fx.burst(b.x, cy, { n: 26, color: G.pal().hot, speed: [200, 700], life: [0.3, 0.8], kind: 'spark', size: [2, 5] });
      G.fx.shatter(b.x, cy, G.pal().boss, 18, { hot: G.pal().hot, r: 300, jitter: B.w * 0.4 });
      G.fx.punch(0.022);
      G.ui.callout(B.staggerWord || G.T('STAGGERED'));
      G.relics.onStagger(); // (the Offered Hilt's echoes, the Sunstone: relics.js)
      G.motes.onStagger(); // (v2.9k: a few Motes shaken loose)
      G.feats.bump('stagger');
      B.script = staggerScript();
    }
    // thrown down from outside the fight (the Dying Light pair)
    B.forceStagger = function () {
      if (B.active && !B.dead && !B.dying && !B.invuln && !B.staggered && !B.ward && !(B.bound && B.bound())) stagger();
    };
    // (v3.1g) Its move is cut short from outside: Eos's Still Point, a blow turned at the last instant.
    // Not a stagger: whatever it was doing stops, what it had thrown is gone, and it rocks back and
    // stands for a moment before it thinks again. No blow stops a phase change, a ward, a stagger
    // already on, or a working that nothing stops (B.steadfast; B.unbreakable() for a boss's own),
    // and it cannot be done again for a few seconds. True if it broke.
    B.breakPattern = function (dir, quiet) {
      if (!B.active || B.dead || B.dying || B.invuln || B.staggered || B.ward || B.steadfast || B.toppled) return false;
      if (B.t < (B.breakAt || 0) || (B.unbreakable && B.unbreakable())) return false;
      interrupt();
      B.breakAt = B.t + 7;
      B.script = reelScript(dir || 1, quiet);
      return true;
    };
    function* reelScript(dir, quiet) {
      const b = B.body, cy = b.y - B.h / 2;
      b.ctrl = true; b.hidden = false;
      if (B.onBreak) B.onBreak(dir); // (its own pose for it)
      b.kx = G.clamp(dir * 18, -18, 18); b.recV = G.clamp((b.recV || 0) + dir * 5, -6, 6); b.sq = Math.max(b.sq || 0, 0.1);
      G.fx.shards(b.x, cy, 7, G.pal().boss, { speed: [140, 460], size: [2, 4.5] });
      // (quiet: Eos's Still Moment, where time has all but stopped and a flash or a ring would hang over it)
      if (!quiet) { b.flash = 1; G.fx.ring(b.x, cy, { r0: 30, r1: 170, life: 0.3, color: G.pal().hot, width: 5 }); }
      const ground = () => (B.groundY ? B.groundY(b.x) : FLOOR);
      let e = 0, vy = 500;
      while (e < 0.65) {
        const dt = yield;
        e += dt;
        b.jit = 0.7 * (1 - e / 0.65);
        // one caught in the air comes down, faster as it falls (not one that flies: B.floats)
        if (!(typeof B.floats === 'function' ? B.floats() : B.floats) && b.y < ground()) { vy += 2800 * dt; b.y = Math.min(ground(), b.y + vy * dt); }
      }
      b.jit = 0; B.recT = 0;
      release();
    }
    // What a full stagger bar does is each boss's own: staggerIn (how it goes down), staggerOut (how
    // it gets up), staggerMult (damage taken while down, 1.4 unless given) and staggerDur (a scale on
    // how long it lasts). The Knight is disarmed, the Veil is thrown into a wall, the Magus is grounded.
    function* staggerScript() {
      const b = B.body, dur = G.diff().stagger * (B.staggerDur || 1) + (B.staggerAdd || 0) + G.relics.staggerAdd(); // (staggerAdd: a boss's own seconds on top, Kairo's)
      b.ctrl = true; b.hidden = false;
      if (B.onStagger) B.onStagger();
      b.x = G.clamp(b.x, G.WALL_L + 90, G.WALL_R - 90);
      if (B.staggerIn) yield* B.staggerIn();
      else if (b.y < FLOOR - 1) {
        yield* tween(b, { y: FLOOR }, 0.3, E.inCubic);
        G.fx.shake(8); G.audio.play('boom');
        G.fx.thud(b.x, FLOOR, 1.2);
      }
      let e = 0;
      while (e < dur) {
        e += yield;
        B.poise = B.poiseMax * (1 - e / dur);
      }
      B.staggered = false; B.poise = 0;
      // (v3.1i) on its feet again, its bar takes nothing for four seconds: a hero who hits hard could
      // otherwise have it half full again before it had done anything (asked: "a grace period after a
      // stagger is done where it doesnt gain anything for like 3-5 seconds")
      B.graceAt = B.t + K.STAGGER_GRACE;
      B.poiseMax = Math.min(900 * G.POISE * (G.diff().poise || 1), B.poiseMax * 1.25);
      G.fx.ring(b.x, b.y - B.h / 2, { r0: 40, r1: 280, life: 0.45, color: G.pal().boss, width: 8 });
      G.audio.play('ring'); G.fx.shake(8);
      for (const d of [-1, 1]) G.fx.dust(b.x + d * 30, FLOOR, 5, { dir: d, speed: [120, 420], size: [7, 13], up: 40 });
      if (G.arena.gust) G.arena.gust(b.x, b.y - B.h / 2, 1.4);
      B.pushPlayer(480, 260);
      if (B.onRecover) B.onRecover();
      if (B.staggerOut) yield* B.staggerOut();
      yield* wait(0.45);
      release();
    }

    function beginPhase(n) {
      interrupt();
      B.invuln = true; B.staggered = false; B.poise = 0;
      B.phase = n; B.bag = [];
      G.player.onPhase(); // the Wardstone relic recharges each phase
      B.script = phaseScript(n);
    }
    function* phaseScript(n) {
      const b = B.body;
      b.ctrl = true; b.hidden = false;
      B.forceNext = G.corrupt.opener(B, n) || (B.first && B.first[n]) || '';
      G.ui.letterbox(true);
      G.fx.impact(b.x, b.y - B.h / 2, 0.09); G.fx.shake(16); G.fx.slow(0.25, 0.7);
      G.audio.play('stagger');
      B.pushPlayer();
      if (B.phaseIn) yield* B.phaseIn(n);
      G.arena.setPhase(n, 1.8);
      G.arena.layout(B.id, n); // the arena is laid out anew for each phase
      G.audio.setIntensity(n);
      G.audio.play('roar'); G.audio.play('card');
      G.ui.card('', B.cards[n][0], '');
      if (B.phaseOut) yield* B.phaseOut(n);
      G.ui.letterbox(false);
      B.poiseMax = (B.poise0 + 60 * (n - 1)) * G.POISE * (G.diff().poise || 1); B.invuln = false; B.kite = 0; B.above = 0;
      release();
    }

    // At nothing it does not die yet: it goes down in its own way and stays down (see finish.js).
    function die() {
      interrupt();
      B.dying = true; B.invuln = true; B.hp = 0; B.staggered = false; B.poise = 0;
      // a Dawnbreak that empties the bar is the ending itself: no topple, it dies when the Dawnbreak is done
      if (G.state !== 'fight' || G.player.ulting) { G.onBossDying(false); B.script = deathScript(); return; }
      B.toppled = true; B.down = false;
      G.onBossToppled();
      B.script = toppleScript();
    }
    B.fell = die;
    // fin: the hero's finishing blow (E); otherwise a plain blow ended it
    B.finishOff = function (fin) {
      if (!B.toppled) return false;
      B.toppled = false; B.down = false;
      G.onBossDying(fin);
      B.script = deathScript();
      return true;
    };
    function* toppleScript() {
      const b = B.body;
      b.ctrl = true; b.hidden = false;
      G.audio.play('stagger'); G.fx.stop(0.14); G.fx.shake(16); G.fx.punch(0.03);
      G.fx.impact(b.x, b.y - B.h / 2, 0.08);
      G.fx.shatter(b.x, b.y - B.h / 2, G.pal().boss, 18, { hot: G.pal().hot, r: 300, jitter: B.w * 0.4 });
      if (B.onStagger) B.onStagger();
      if (B.dying0) B.dying0();
      b.x = G.clamp(b.x, G.WALL_L + 90, G.WALL_R - 90);
      if (B.staggerIn) yield* B.staggerIn();
      else if (b.y < FLOOR - 1) {
        yield* tween(b, { y: FLOOR }, 0.3, E.inCubic);
        G.fx.shake(8); G.audio.play('boom');
        G.fx.thud(b.x, FLOOR, 1.2);
      }
      yield* wait(0.15);
      // down, breathing hard, until it is finished
      B.down = true;
      while (B.toppled) { yield; b.jit = 0.4; }
    }
    function* deathScript() {
      const b = B.body;
      b.ctrl = true; b.hidden = false;
      while (G.finish.busy || G.player.ulting) yield; // the hero's finishing blow (or Dawnbreak) first
      // (v3.2f) killed by the hero's own kill: it lies in pieces where it was left (kills.js), so it does not shake apart
      if (G.finish.taken) {
        if (B.dying0) B.dying0();
        G.audio.play('bossDie');
        yield* wait(0.5);
        G.fx.flash(G.PAL[4].hot, 0.55, 1.6); G.arena.setPhase(4, 2.6);
        B.dead = true; b.jit = 0;
        G.audio.play('victory');
        yield* wait(2.0);
        G.onBossDead();
        return;
      }
      // a boss that does not die has its own ending (the Champion: champion.js)
      if (B.deathScene) {
        if (B.dying0) B.dying0();
        yield* B.deathScene();
        B.dead = true; b.jit = 0;
        G.audio.play('victory');
        yield* wait(1.6);
        G.onBossDead();
        return;
      }
      G.fx.slow(0.12, 1.3); G.fx.shake(22);
      if (!G.finish.played) { G.fx.flash(G.COL.white, 0.8, 0.7); G.fx.stop(0.2); G.fx.impact(b.x, b.y - B.h / 2, 0.1); }
      G.audio.play('bossDie');
      if (B.dying0) B.dying0();
      if (b.y < FLOOR - 1) yield* tween(b, { y: FLOOR }, 0.5, E.inCubic);
      let e = 0, next = 0;
      while (e < 2.3) {
        const dt = yield;
        e += dt; next -= dt;
        b.jit = 1.5 + e * 2.5;
        if (next <= 0) {
          next = Math.max(0.07, 0.24 - e * 0.07);
          const bx = b.x + G.rand(-B.w / 2, B.w / 2), by = b.y - G.rand(0, B.h);
          G.fx.burst(bx, by, { n: 10, color: G.pal().hot, speed: [100, 600], life: [0.3, 0.8], size: [4, 10] });
          G.fx.shards(bx, by, 5, G.pal().boss, { speed: [140, 520] });
          G.fx.light(bx, by, 180, G.pal().hot, 0.18, 0.5);
          G.fx.dust(bx, by, 2, { speed: [20, 90], size: [8, 14], life: [0.6, 1.1], up: 70, a: 0.36, color: '84,78,100' });
          G.fx.shake(6 + e * 4);
        }
      }
      const cy = b.y - B.h / 2;
      G.fx.flash(G.PAL[4].hot, 1, 2.2); G.fx.shake(30);
      G.fx.burst(b.x, cy, { n: 80, color: G.PAL[4].boss, speed: [200, 1100], life: [0.6, 1.8], size: [4, 12], drag: 1.2 });
      G.fx.burst(b.x, cy, { n: 34, color: '18,14,24', speed: [200, 900], life: [1, 2], size: [6, 14], kind: 'chunk', grav: 1300 });
      G.fx.ring(b.x, cy, { r0: 30, r1: 900, life: 1.1, color: G.PAL[4].hot, width: 14 });
      G.fx.shatter(b.x, cy, G.PAL[4].boss, 40, { hot: G.PAL[4].hot, r: 520, speed: [200, 900], size: [4, 10], jitter: B.w * 0.5, r0: 60 });
      G.fx.boom(b.x, cy, 150, { col: G.PAL[4].boss, hot: G.PAL[4].hot });
      G.fx.thud(b.x, FLOOR, 2, { col: G.PAL[4].boss });
      G.fx.burst(b.x, cy, { n: 40, color: G.PAL[4].boss, speed: [30, 260], life: [1.4, 3], size: [1.6, 3.4], grav: -36, wob: 110, drag: 1.2, jitter: 60 });
      G.arena.setPhase(4, 2.6);
      B.dead = true; b.jit = 0;
      G.audio.play('victory');
      yield* wait(3.0);
      G.onBossDead();
    }

    // Reckoning: it goes to the middle of the arena, wards itself and gathers a blast (moments.js).
    // (v1.7b: not every boss needs it. It is the Warden's own moment now; a duelling boss only does
    // it if it sets B.reckons, and none of the three does.)
    B.ATTACKS.reckoning = function* () {
      const b = B.body, P = G.player;
      b.hidden = false; b.exposed = false;
      if (B.onReckon) B.onReckon(true);
      yield* tween(b, { x: 640, y: B.reckonY == null ? FLOOR : B.reckonY }, 0.7, E.inOutCubic);
      b.face = G.sign(P.x - b.x) || b.face;
      yield* G.moments.gather(B, () => ({ x: b.x, y: b.y - B.h / 2, r: Math.max(B.w, B.h) * 0.6 + 18 }));
      // only reached when the ward held
      if (B.onReckon) B.onReckon(false);
      if (b.y < FLOOR) yield* tween(b, { y: FLOOR }, 0.3, E.inCubic);
      yield* wait(0.5);
    };

    B.intro = function () { B.script = introScript(); };
    function* introScript() {
      const b = B.body;
      yield* wait(0.5);
      G.audio.play('charge', { dur: 1.4 });
      yield* B.enter();
      G.audio.play('roar'); G.audio.play('card');
      G.ui.card('', B.name, B.event ? B.sub : G.aspects.sub(G.run.trial > 1 ? G.T('Trial {0} · {1}', G.roman(G.run.trial), B.taunt) : B.sub)); // (v3.2f: its aspect, and whether it is roused)
      G.fx.shake(12);
      G.fx.ring(b.x, b.y - B.h / 2, { r0: 40, r1: 700, life: 0.9, color: G.pal().boss, width: 12, alpha: 0.7 });
      for (const d of [-1, 1]) G.fx.dust(b.x + d * 30, FLOOR, 6, { dir: d, speed: [140, 520], size: [7, 14], life: [0.6, 1.1], up: 44 });
      if (G.arena.gust) G.arena.gust(b.x, b.y - B.h / 2, 1.8);
      G.fx.jolt(1);
      yield* wait(1.0);
      B.active = true; B.invuln = false;
      release();
    }

    // ---------------------------------------------------------------- attack selection
    function refillBag() {
      const src = G.aspects.bag(B, B.bags[B.phase]).concat(G.corrupt.extra(B, B.phase)); // (its aspect's swaps, aspects.js; a corrupted boss's own two, corrupt.js)
      for (let tries = 0; tries < 8; tries++) {
        B.bag = G.shuffle(src.slice());
        let ok = B.bag[B.bag.length - 1] !== B.lastAtk;
        for (let i = 1; i < B.bag.length && ok; i++) if (B.bag[i] === B.bag[i - 1]) ok = false;
        if (ok) break;
      }
    }
    function nextAttack() {
      if (B.forceNext) { const f = B.forceNext; B.forceNext = ''; B.lastAtk = f; return f; }
      const ao = G.aspects.opener(B); // (v3.2q) an aspect's own move, once, early (aspects.js)
      if (ao) { B.lastAtk = ao; return ao; }
      if (B.choose) { const c = B.choose(); if (c) { B.lastAtk = c; return c; } }
      if (!B.bag.length) refillBag();
      B.lastAtk = B.bag.pop();
      return B.lastAtk;
    }
    function* think() {
      const low = B.phase === G.phasesOf(B) && B.hp < B.maxHp * 0.12;
      // (the time its last attack took to come back to rest is taken out of the wait, so the pace is as it was)
      yield* wait(Math.max(0.12, B.gaps[B.phase] * G.diff().pace * (low ? 0.6 : 1) - (B.recT || 0)));
      B.recT = 0;
      let name = G.debug.forceAttack || '';
      if (name === 'none') return; // tests: stand idle
      if (!name && low && B.finale && !B.lastStand) { B.lastStand = true; name = B.finale; }
      if (!name && B.reckons && G.moments.due(B)) name = 'reckoning';
      // a hero who keeps riding over its head (hopping on it, standing on it, or on a ledge just above)
      // is answered from below: each boss's B.antiAir, cast on where the hero is (before the keep-away
      // answer: it is the more particular of the two)
      if (!name && !B.forceNext && B.antiAir && B.above >= ABOVE_T && B.lastAtk !== B.antiAir && B.ATTACKS[B.antiAir]) { name = B.antiAir; B.lastAtk = name; B.above = 0; }
      // a hero who keeps away for too long is answered at range
      if (!name && !B.forceNext && B.answer && B.kite >= KITE_T && B.lastAtk !== B.answer) { name = B.answer; B.lastAtk = name; B.kite = 0; }
      if (!name) name = nextAttack();
      if (!B.ATTACKS[name]) name = B.bags[B.phase][0];
      B.attackName = name;
      G.meta.jot(B.id, name, 'seen'); // (v2.8a: the Boss Journal)
      B.body.ctrl = true;
      yield* B.ATTACKS[name]();
      // every attack ends in its own way back to rest (B.recover): the Knight shoulders its sword, the
      // Veil flicks its blades clean, the Magus lets the spell gutter out of its staff
      if (B.recover) {
        const t0 = B.t;
        B.body.exposed = false;
        yield* B.recover(name);
        B.recT = B.t - t0;
      }
      B.attackName = '';
      release();
    }

    B.update = function (dt) {
      B.t += dt;
      const b = B.body, P = G.player;
      // (the grace after a stagger, for whatever fills the bar without a blow: a clash, a turned blow, a boon.
      // Not a bar a boss is using for something of its own: Kairo's Gathered Sun)
      if (B.t < B.graceAt && !B.staggered && !B.sunBar) B.poise = 0;
      b.flash = Math.max(0, b.flash - dt * 6);
      b.kx *= Math.exp(-13 * dt);
      // the rock is a spring, a little under-damped, so it comes back past upright once and settles
      b.recV = (b.recV || 0) + (-(b.rec || 0) * 300 - (b.recV || 0) * 17) * dt;
      b.rec = (b.rec || 0) + b.recV * dt;
      b.sq = (b.sq || 0) * Math.exp(-15 * dt);
      if (Math.abs(b.rec) < 0.0005 && Math.abs(b.recV) < 0.01) { b.rec = 0; b.recV = 0; }
      if (b.sq < 0.002) b.sq = 0;
      if (B.script) {
        if (B.script.next(dt).done) B.script = null;
      }
      if (!B.script && B.active && !B.dead && !B.dying && G.state === 'fight' && !P.dead) B.script = think();
      if (!b.ctrl && !B.dead && !B.dying && !B.staggered) B.idle(dt);
      // keeping away: far off along the floor, or up in the air and out of reach, for a few seconds on end
      if (B.active && !B.invuln && !B.staggered && !P.dead && G.state === 'fight') {
        const away = B.kiting ? B.kiting(P, b) : (Math.abs(P.x - b.x) > 330 || (!P.onGround && P.y < FLOOR - 120 && Math.abs(P.x - b.x) > 140));
        B.kite = G.clamp(B.kite + (away ? dt : -dt * 0.7), 0, KITE_T + 1.5);
        // over its head: within its width (plus a little) and higher than its top. B.overhead(P, b) for a
        // boss whose body is not a box at b.x
        const over = B.overhead ? B.overhead(P, b) : (Math.abs(P.x - b.x) < B.w / 2 + 70 && P.y < b.y - B.h * 0.85 && P.y > b.y - B.h - 330);
        B.above = G.clamp(B.above + (over ? dt : -dt * 0.5), 0, ABOVE_T + 1);
      }
      B.tick(dt);
      K.turn(b, dt, B.snapTurn);
      B.core.x = b.x; B.core.y = b.y - B.h * 0.55;
    };

    B.drawDebug = function (ctx) {
      ctx.strokeStyle = '#0f0'; ctx.lineWidth = 1;
      for (const t of B.targets()) ctx.strokeRect(t.cx - t.hw, t.cy - t.hh, t.hw * 2, t.hh * 2);
      const pb = G.player.box();
      ctx.strokeStyle = '#0ff';
      ctx.strokeRect(pb.cx - pb.hw, pb.cy - pb.hh, pb.hw * 2, pb.hh * 2);
    };

    return B;
  };
})();
