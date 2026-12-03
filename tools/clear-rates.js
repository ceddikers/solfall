// Solfall - clear rates: a scripted player fights whole boss fights, for every boss, hero and trial,
// and reports how often it wins. Run in the page console (through tools/serve.js):
//   fetch('/tools/clear-rates.js').then(r => r.text()).then(t => (0, eval)(t))
// then CLEAR.start({ runs: 10 }) and read CLEAR.status() / CLEAR.table() as it goes.
// Options to start(): bosses, heroes, trials (1..G.RUN_FIGHTS), runs per cell, difficulty (0..2),
// maxT (seconds of fight before it counts as a stalemate), boons (true: trial n starts with n - 1
// random boons and a random relic, as a real run would have; false: bare hero), god (true: the hero
// cannot be hurt, so the time to win measures damage alone), draws (false: Eos only taps his string,
// never holds for a draw), relic (v2.9f: the relic every fight carries, at the stage awake gives; null for none).
// (v2.6c) build: 'duo' gives every fight a crown + duo build instead (three set boons of one set and
// two of another, in shuffled slots, turning through all six duos and which set is the crown), a
// random relic at stage awake (0..3, default 3; with the ordinary boons, awake sets the relic's stage too), and the bosses before it as beaten; the Champion (name him in
// bosses) is then met with every boss beaten, his full seven-stone second phase.
// (v2.6f) The Champion is fought as he is met: no omens, and at trial V at most (his doorway opens only on
// the roads after trials II to V). champMax: true fights him at the trial asked, with omens, as v2.6c did.
//
// The fights run in small slices on a message loop, so the page stays usable and a hidden pane keeps
// going. Everything the fights write to localStorage is put back when they finish (CLEAR.restore()).
//
// The scripted player is the one from tools/boss-tests.js (step off marked ground, jump low things,
// stay down for high things, dash when there is no time to walk) taught to fight: it closes on the
// nearest part of the boss that can be hit, attacks it aimed like a mouse click, mends when low and
// safe, spends spare Starlight on its special, and fires Dawnbreak and crowns when they are ready.
// It also knows three answers the plain rules miss: up onto a platform for the Warden's tide, a
// double jump on Kairo's crouch for his spin throw, and behind him for his sweeping wave. Eos plays his
// own way: a short string, then the stance and a draw at three marks (or sooner, as a way out).
// (v2.6f) It plays to its set a little: with Gloam it saves the special for the dark mark, and with a
// jump boon it jumps beside the foe now and then (for Nightglide, only while the mark is up).
// Held in a struggle (Kairo's Last Wave), it mashes the attack at about eight presses a second.
// It is a steady, mediocre player: read its clear rates as a comparison between bosses, heroes and
// trials, not as what a person will see.
//
// (v3.1k) skills: ['poor', 'standard', 'human', 'bot'] to start() plays every fight at each of four levels
// of play (asked: "average damage on poor/standard human/optimal human/optimal bot damage and clear rates").
// With no skills given it plays as it always did. A level is four things:
//   miss   the share of threats it never reacts to (rolled once for each thing thrown and each move)
//   up     the share of the time it presses its attack at all (rolled every half second)
//   mash   presses a second in a struggle (Kairo's Last Wave)
//   kit    how much of the hero's own loop it uses: 0-1 the special whenever it can; 2-3 the loop played
//          properly (Vesper cuts her planted lance to five before she flies, Aster saves Starfall for a
//          hot maul, Eos meets the boss's own swings with Still Point: guard = how long before the blow
//          the guard goes up, and how far that wanders; a late guard is the perfect one)
// (v3.4a) forms: [false, true] to start() plays every fight with the first weapon and with the second; the rows of
// bySkill() then name the weapon. With the yumi it keeps well back, draws to the full, dashes out of trouble with
// the string drawn, lets go early when it has to jump, and enchants an arrow when it has Starlight to spare.
// (v3.4b, c) With the twin blades it changes sides to close an X (dashing through, or walking round) and keeps Crossing
// Stars for two or more. With the gauntlets it mixes in punches upward when the foe is tall enough, hops to punch down
// now and then, and keeps Meteor Fist for three lit punches.
// (v3.4e) swap: [false, true] plays every fight on one weapon and changing between them (rows then end in ~): it changes
// once it has landed a finisher, special or full draw, with nothing about to land, and (v3.4f) when it is worth it: once
// what the weapon builds up is spent, or to go back for what the other has built up before it fades, or sooner with
// boons that pay for a change. It never drops a planted lance or stuck arrows, and with Handover it carries one full
// build-up into the other's special. sw: n gives n boons for changing weapon (the hero's own first) in place of as many
// of the others, never more boons than the other fights have (so none at trial 1); without it there are none.
// (v3.4g) plus: true adds a Switch boon at random to every fight, over what the others have, as the Switch offering does.
// (v3.4h) build: 'pair' gives every fight two crowns (three boons each of a duo's two sets, one of the six in the Switch
// slot), and build: 'one' the same six slots with one crown and a duo (three, two, and a Switch boon of a third set), to
// compare. With two crowns it uses the one that is ready, changing to it first.
// These are a model, not a measurement of people: read the levels against each other.
(function () {
  'use strict';
  const I = G.input, P = G.player, D = 1 / 120, FLOOR = G.FLOOR, WL = G.WALL_L + 20, WR = G.WALL_R - 20;

  const SKILLS = {
    poor: { miss: 0.35, up: 0.55, mash: 5, kit: 0 },
    standard: { miss: 0.15, up: 0.8, mash: 7, kit: 1 },
    human: { miss: 0.04, up: 0.95, mash: 9, kit: 2, guard: [0.13, 0.1] },
    bot: { miss: 0, up: 1, mash: 12, kit: 3, guard: [0.04, 0] },
  };
  let SK = null, guarding = false;
  // a threat this level of play never reacts to (decided once, the first time it is looked at)
  const blind = (h) => { if (!SK || !SK.miss) return false; if (h._bl == null) h._bl = Math.random() < SK.miss; return h._bl; };

  function hold(l, r) { I.down.left = !!l; I.down.right = !!r; }
  function press(a) { if (!I.down[a]) I.pressed[a] = true; I.down[a] = true; }
  function lift(a) { I.down[a] = false; }

  // ---------------------------------------------------------------- where it is unsafe (boss-tests.js)
  function dangers(B) {
    const out = [], py = P.y - 22;
    for (const p of G.arena.pits || []) out.push([(p.l + p.r) / 2, (p.r - p.l) / 2 + 16, 0.1]);
    for (const h of G.hazards.list) {
      if (h.dead || blind(h)) continue;
      if (guarding && h.kind === 'arc' && h.owner === B.body) continue; // (Eos means to meet this one, not leave it)
      switch (h.kind) {
        case 'strike': if (h.t < h.tele + h.active) out.push([h.x, h.w / 2 + 18, h.tele - h.t]); break;
        case 'zone': if (h.style !== 'tide' && h.t < h.tele + h.active) out.push([h.x + h.w / 2, h.w / 2 + 18, h.tele - h.t]); break;
        case 'meteor': out.push([h.x, h.blastR + 16, h.tele - h.t + 0.3]); break;
        case 'blast': if (h.y > FLOOR - 200) out.push([h.x, h.r + 18, h.tele - h.t]); break;
        case 'pool': if (h.t < h.tele + h.active && P.y > FLOOR - 60) out.push([h.x, h.w / 2 + 14, h.tele - h.t]); break;
        case 'mark': out.push([h.x, h.w / 2 + 20, 0.3]); break;
        // (v2.9a) Sol's: her rays and lens, the sky's falling pieces, her pillars
        case 'ray': if (h.t < h.tele + 0.2) out.push([h.x, h.w / 2 + 18, h.tele - h.t]); break;
        case 'fragment': out.push([h.x, h.w / 2 + 18, h.delay - h.t]); break;
        case 'pillar': out.push([h.x, 44, h.tele - h.t]); break;
        case 'cloud': if (h.mark) out.push([h.mark.x, 34 + 18, h.mark.tele - h.mark.t]); else out.push([h.x, 20, 2]); break;
        case 'arc': if (h.t < h.tele + h.active && Math.abs(h.y - py) < h.r + 40) out.push([h.x, h.r + 30, h.tele - h.t]); break;
        case 'whirl': if (P.y > FLOOR - 110) out.push([B.body.x, h.r + 44, 0.2]); break;
        case 'beam': {
          if (h.t >= h.tele + h.active) break;
          // a beam that sweeps (Kairo's): every height in front of it is struck, so the whole front is unsafe
          if (h.spin) { const dir = Math.cos(h.ang) >= 0 ? 1 : -1, end = dir > 0 ? WR : WL, a = h.ox - dir * 10; out.push([(a + end) / 2, Math.abs(end - a) / 2 + 16, h.tele - h.t]); break; }
          if (h.follow && !h.locked) break;
          const s = Math.sin(h.ang), c = Math.cos(h.ang);
          if (Math.abs(s) > 0.3) {
            const t = (py - h.oy) / s;
            if (t > -30 && t < h.maxLen + 30) out.push([h.ox + c * t, (h.width / 2 + 16) / Math.abs(s) + 14, h.tele - h.t]);
          }
          break;
        }
        case 'aim': break;
        case 'orb': {
          if (h.roller) break;
          if (h.vy > 60 || h.grav) {
            const g = h.grav || 0, dy = (FLOOR - 20) - h.y;
            const t = g ? (-h.vy + Math.sqrt(Math.max(0, h.vy * h.vy + 2 * g * dy))) / g : dy / h.vy;
            if (t > 0 && t < 1.2) out.push([h.x + h.vx * t, h.r + (h.r > 28 ? 70 : 26), t]);
          }
          const dx = P.x - h.x;
          if (Math.abs(h.y - py) < 46 && Math.abs(dx) < 150 && dx * h.vx > 0 && Math.abs(h.vx) > 120) out.push([P.x, 24, 0]);
          break;
        }
        default: if (h.danger) { const d = h.danger(P); if (d) out.push(d); } break;
      }
    }
    return out;
  }
  const unsafe = (x, ds) => ds.some((d) => Math.abs(x - d[0]) < d[1]);
  function nearestSafe(ds, lo, hi) {
    let best = null, bestD = 1e9;
    for (let x = lo; x <= hi; x += 8) {
      if (unsafe(x, ds)) continue;
      const d = Math.abs(x - P.x);
      if (d < bestD) { bestD = d; best = x; }
    }
    return best;
  }
  const pathClear = (a, b, ds) => { for (let x = Math.min(a, b); x <= Math.max(a, b); x += 12) if (unsafe(x, ds)) return false; return true; };

  // the part of the boss to go for: the nearest one within a jump's height
  function pickTarget(B) {
    let best = null, bestD = 1e9;
    for (const t of B.targets()) {
      const half = t.hw != null ? t.hw : (t.r || 0);
      const vy = Math.max(0, (P.y - 24) - (t.cy + (t.hh != null ? t.hh : (t.r || 0))));
      if (vy > 230) continue; // out of reach overhead
      const d = Math.max(0, Math.abs(t.cx - P.x) - half) + vy * 0.6 + (t.kind === 'core' || t.kind === 'body' ? 0 : 20);
      if (d < bestD) { bestD = d; best = t; }
    }
    return best;
  }

  // ---------------------------------------------------------------- one step of the scripted player
  function act(st, B) {
    const b = B.body || { x: B.core ? B.core.x : G.W / 2, y: 0, hidden: true }, list = G.hazards.list, H = G.hero(), C = G.PLAYER;
    // (v3.1k) the level of play: a move it never reacts to, and whether it is pressing its attack just now
    let ba = false, idle = false;
    if (SK) {
      if (st.atkName !== B.attackName) { st.atkName = B.attackName; st.blindAtk = Math.random() < SK.miss; }
      ba = st.blindAtk;
      st.upT = (st.upT || 0) - D;
      if (st.upT <= 0) { st.upT = 0.5; st.busy = Math.random() < SK.up; }
      idle = !st.busy;
    }
    guarding = !!(SK && SK.guard && H.special === 'guard' && P.ember >= C.SEG && !(P.inv > 0));
    const ds = dangers(B);
    if (st.swap) {
      st.swT = (st.swT || 0) + D;
      const CS = CLEAR.sw = CLEAR.sw || { t: 0, n: 0 };
      CS.t += D;
      const near = ds.some((d) => Math.abs(P.x - d[0]) < d[1] + 120 && d[2] < 0.5);
      const id = H.id, two = !!H.form, bn = (k) => G.boon(k), stuck = id === 'lune' && !two ? P.stuckN() : 0;
      const spend = P.ember >= C.SEG && ((P.cross && P.cross.n >= 3 && two) || (P.punch && P.punch.list.length >= 3) || (P.heat >= C.HEAT_MAX) || P.moon || P.reck || (stuck >= 8 && !bn('swthread')));
      // what a change would throw away, whether what this weapon builds up is spent, and what the other has waiting
      const lost = (id === 'vesper' && !two && P.pin && !bn('swcross')) || (stuck > 2 && !bn('swthread')) || (two && P.debt && bn('swsteel'));
      const spent = id === 'vesper' ? (two ? !P.cross || !P.cross.n : true) : id === 'aster' ? (two ? !P.punch || !P.punch.list.length : P.heat <= 1)
        : id === 'lune' ? (two ? !P.moon : stuck <= 2 || stuck >= 8) : two ? !P.debt : !P.sheath;
      const full = id === 'vesper' ? (two ? !!P.cross && P.cross.n >= C.CROSS_MAX : !!P.pin && P.pin.n >= C.PIN_MAX) : id === 'aster' ? (two ? !!P.punch && P.punch.list.length >= 3 : P.heat >= C.HEAT_MAX)
        : id === 'lune' ? (two ? !!P.moon : stuck >= C.STUCK_MAX) : two ? !!P.debt && P.debt.list.length >= C.OWE_MAX : P.sheath >= C.SHEATH_COMBOS;
      const v = P.stash && P.stash.t > 0 ? P.stash.v : null, waits = !!v && ((v.cross && v.cross.n > 0) || (v.punch && v.punch.list && v.punch.list.length > 0) || v.heat > 1 || v.sheath > 0 || v.moon);
      const back = waits && P.stash.t < 2.2, pays = bn('swopen') || bn('swtrade') || (bn('swduet') && P.sw.duet && P.sw.duet.form === two);
      const hand = bn('swhand') && P.sw.cd <= 0 && full && P.ember >= C.SEG && (waits || id === 'lune' || id === 'vesper');
      I.pressed.swap = !!(P.ready && st.swT > (id === 'lune' ? 4 : 2.5) && !near && !lost && (hand || (!spend && !(H.draw && P.sheath >= 3 && !back) && (spent || back || pays))));
      if (st.swForm !== !!H.form) { if (st.swForm != null) { CS.n++; st.swT = 0; lift('attack'); } st.swForm = !!H.form; }
    }
    let lo = WL, hi = WR;
    if (G.bounds) { lo = G.bounds.l + 8; hi = G.bounds.r - 8; }
    let jump = false, stayDown = false, high = false;

    for (const h of list) {
      if (h.dead || blind(h)) continue;
      // (v3.2r) a hazard may say itself what a player does about it: 'jump', 'down' (stay on the floor) or 'dash'
      const say = h.bot ? h.bot(P) : null;
      if (say === 'jump') { jump = true; high = true; } else if (say === 'down') stayDown = true; else if (say === 'dash') st.dashDir = G.sign(h.x != null ? h.x - P.x : 1) || 1;
      if (h.kind === 'wave') {
        const dx = P.x - h.x;
        if (dx * h.dir > 0 && Math.abs(dx) < 105) jump = true;
      } else if (h.kind === 'box' && h.dir && h.q) {
        // (Sol's hands sweeping along the ridge: over a low one, under a high one)
        const dx = P.x - h.q.cx;
        if (dx * h.dir > -h.q.hw && Math.abs(dx) < h.q.hw + 150) { if (h.low) { jump = true; high = true; } else stayDown = true; }
      } else if (h.kind === 'tear' && h.rolling) {
        // (Sol's tears, rolling along the ridge)
        const dx = P.x - h.x;
        if (dx * h.dir > 0 && Math.abs(dx) < 100) jump = true;
      } else if (h.kind === 'rime') {
        for (const c of h.cells) if (Math.abs(c.x - P.x) < h.cw / 2 + 26 && c.at - h.t < 0.17 && c.at + h.active - h.t > 0) jump = true;
      } else if (h.kind === 'lane') {
        const low = h.y + h.h > FLOOR - 4;
        if (!low) continue;
        if (h.h > 80) high = true;
        if (h.dur - h.t < 0.1 && h.h <= 80 && B.id === 'assassin') jump = true;
      } else if (h.kind === 'firewall') {
        const dx = P.x - h.x;
        if (h.started && dx * h.dir > 0 && Math.abs(dx) < 120) { jump = true; high = true; }
      } else if (h.kind === 'flycut') {
        const dx = P.x - h.x;
        // (v3.1f) a cut aimed at the hero (the Knight's Sever: it comes down at a slant, wherever they are)
        // can't be jumped, since it was aimed there: dash through it as it arrives
        if (Math.abs(h.vy || 0) > 0.25 * Math.hypot(h.vx || 0, h.vy || 0)) {
          const sp = Math.hypot(h.vx, h.vy), dy = (P.y - 22) - h.y, along = (dx * h.vx + dy * h.vy) / sp;
          const off = Math.abs(dx * h.vy - dy * h.vx) / sp;
          if (along > 0 && off < 60 && along / sp < 0.16) st.dashDir = G.sign(-h.vx) || 1;
        } else if (dx * h.vx > 0 && Math.abs(dx) < 210 && Math.abs(h.y - (P.y - 22)) < 90) jump = true;
      } else if (h.kind === 'crescent') {
        if ((P.x - h.x) * h.dir > -40 && Math.abs(P.x - h.x) < 230) stayDown = true;
      } else if (h.kind === 'beam') {
        const sn = Math.sin(h.ang), cs = Math.cos(h.ang);
        if (Math.abs(sn) <= 0.3 && Math.abs(cs) > 0.01 && h.t < h.tele + h.active && h.tele - h.t < 0.2) {
          const yAt = h.oy + (P.x - h.ox) / cs * sn;
          if ((P.x - h.ox) * cs > -20 && Math.abs(yAt - (FLOOR - 22)) < 70) jump = true;
        }
      } else if (h.kind === 'ring') {
        const d = Math.hypot(P.x - h.x, P.y - 22 - h.y) - h.r;
        if (d > 0 && d < 70) st.dashDir = G.sign(h.x - P.x) || 1;
        else if (h.speed < 0 && d < 0 && d > -70) st.dashDir = G.sign(P.x - h.x) || 1; // (v3.2q: a ring closing in, the Magus's Cold Snap: out through it)
      } else if (h.kind === 'brand') {
        if (!h.burst && h.at - h.t < 0.07) st.dashDir = P.x < 640 ? 1 : -1; // (v3.2q: the Magus's Brand: dash as the third light goes out)
      } else if (h.kind === 'blade') {
        if (h.state === 'wait') {
          // a shade about to cut through (the Champion's borrowed move)
          if (h.delay - h.t < 0.16 && (P.x - h.x) * h.dir > 0 && Math.abs(P.x - h.x) < 600) jump = true;
        } else if (h.state !== 'stuck') {
          const d = h.state === 'out' ? h.dir : -h.dir, dx = P.x - h.x;
          if (dx * d > 0 && Math.abs(dx) < 190) jump = true;
        } else {
          const ln = list.find((l) => l.kind === 'lane' && l.dur - l.t < 0.12);
          if (ln && Math.abs(P.x - h.x) < 300) jump = true;
        }
      } else if (h.kind === 'orb' && !h.grav) {
        const dx = P.x - h.x, big = Math.max(0, (h.r || 21) - 21);
        if (Math.abs(h.y - (P.y - 22)) < 44 + big * 2 && Math.abs(dx) < 170 + big * 4 && dx * h.vx > 0 && Math.abs(h.vx) > 300) { jump = true; if (big > 8) high = true; }
      }
    }
    const whirl = list.find((h) => h.kind === 'whirl');
    if (whirl) {
      const room = P.x < b.x ? P.x - lo : hi - P.x;
      if (!st.over && room < 150 && Math.abs(b.x - P.x) < 250) st.over = G.sign(b.x - P.x) || 1;
      if (st.over && (P.x - b.x) * st.over > 190) st.over = 0;
    } else st.over = 0;
    let charging = !ba && b.hurt && !b.hidden && Math.abs(b.x - P.x) < 330 && Math.abs(b.y - FLOOR) < 4;
    // the Champion's thrust and draw: the glint as he sets is the moment to jump (his body comes through)
    if (!ba && B.id === 'champion' && b.set && Math.abs(b.x - P.x) < (b.pose === 'thrustC' || b.pose === 'thrustP' ? 470 : [0, 260, 380, 560][b.set] || 300) && (P.x - b.x) * b.face > -20) charging = true;
    // the Warden's hands, borrowed: over them as they close
    for (const h of list) if (h.kind === 'clap' && !h.dead) { const c = h.t - h.follow - h.hold; if (c > -0.2 && c < 0.1 && Math.abs(P.x - h.cx) < h.gap + 20) { jump = true; high = true; } }
    if (charging) { jump = true; if (B.h > 100) high = true; }
    for (const c of (B.clones || [])) if (c.hurt && !c.echo && Math.abs(c.x - P.x) < 330 && Math.abs(c.y - P.y) < 30) jump = true;
    // (v3.1f) the Warden's charge: once its aim holds (the core trembles), step out of the line with a dash,
    // away from where the line meets the hero's height. The core itself is the danger, not a hazard.
    if (!ba && B.id === 'warden' && B.attackName === 'charge' && B.core) {
      const c = B.core;
      if (c.jit > 0 && !st.wDodge) {
        const ax = -Math.cos(c.flA), ay = -Math.sin(c.flA), py = P.y - 22;
        const off = Math.abs((P.x - c.x) * ay - (py - c.y) * ax);
        if (off < c.r + 40) {
          const cross = Math.abs(ay) > 0.15 ? c.x + ax * (py - c.y) / ay : c.x;
          st.dashDir = G.sign(P.x - cross) || -G.sign(c.x - P.x) || 1;
          if ((st.dashDir < 0 && P.x < WL + 160) || (st.dashDir > 0 && P.x > WR - 160)) st.dashDir = -st.dashDir; // (not into a wall)
          st.wDodge = true;
        }
      } else if (!(c.jit > 0)) st.wDodge = false;
    }
    // Kairo's spin throw: he leaps low with open hands; dashing does not save you, jumping over him does
    // (the crouch before it is the moment: a double jump started then clears him every time)
    if (!ba && B.id === 'kairo' && B.attackName === 'throw' && Math.abs(P.x - b.x) < 470) {
      if (!st.kThrow) { st.kThrow = true; jump = true; high = true; }
      else if (!P.onGround) high = true;
      st.noDash = true;
    } else { st.noDash = false; if (B.attackName !== 'throw') st.kThrow = false; }
    // the Warden's tide burns the whole floor: get up onto a platform
    const tide = list.find((h) => !h.dead && h.kind === 'zone' && h.style === 'tide' && h.t < h.tele + h.active);
    let perch = null;
    if (tide) {
      let bd = 1e9;
      for (const p of G.arena.platforms || []) {
        if (p.gone || p.rise < 0.95) continue;
        const d = Math.abs(p.x + p.w / 2 - P.x);
        if (d < bd) { bd = d; perch = p; }
      }
    }

    // (v2.9a) Sol's light burns: into the shade (at noon) or into the light (in the eclipse), and wait there
    // (v2.9a) her last light: climb the steps of light, one above another, to the top
    if (B.id === 'sol' && B.lastLightOn) {
      const steps = (G.arena.platforms || []).filter((p) => !p.gone && p.rise > 0.9 && p.top < P.y - 20).sort((p, q) => Math.abs(p.x + p.w / 2 - P.x) + (p.top - q.top) * 0 - Math.abs(q.x + q.w / 2 - P.x) || q.top - p.top);
      const next = steps.sort((p, q) => q.top - p.top)[0];
      if (next) {
        const cx = next.x + next.w / 2, d = cx - P.x;
        hold(d < -20, d > 20);
        if (Math.abs(d) < next.w / 2 + 60 && P.onGround) press('jump');
        else if (!P.onGround && P.vy > 0 && P.y > next.top - 10) press('jump');
        else lift('jump');
      } else hold(false, false);
      if (P.ult >= 100) press('ult');
      return;
    }
    if (B.id === 'sol' && G.sol && G.sol.safeX) {
      const sx = G.sol.safeX();
      if (sx != null) { const d = sx - P.x; hold(d < -12, d > 12); return; }
    }
    // ---- what to go for
    const bow = H.weapon === 'bow', yu = H.weapon === 'yumi';
    let tg = B.active && !B.invuln ? pickTarget(B) : (B.toppled ? pickTarget(B) : null);
    if (yu && B.active && !B.invuln) tg = B.targets().find((t) => t.kind === 'core') || tg; // (from out there she shoots the Warden's eye, not a hand)
    const reach = bow ? 150 : H.heavy ? 92 : 74;
    let edge = 1e9, vgap = 1e9, half = 0;
    if (tg) {
      half = tg.hw != null ? tg.hw : (tg.r || 0);
      edge = Math.abs(tg.cx - P.x) - half;
      const tv = tg.hh != null ? tg.hh : (tg.r || 0);
      vgap = Math.max(0, Math.abs(tg.cy - (P.y - 30)) - tv);
    }
    const danger = unsafe(P.x, ds);
    const soonest = ds.reduce((m, d) => Math.min(m, Math.abs(P.x - d[0]) < d[1] + 120 ? d[2] : 9), 9);

    // ---- mend: low on health, Starlight to spare, nothing about to land, the boss not close
    const segs = Math.floor(P.ember / C.SEG);
    const low = P.hp <= Math.max(2, P.maxHp - 3) && P.hp < P.maxHp;
    const bossNear = tg ? edge < 170 && vgap < 120 : false;
    const owes = H.weapon === 'greatsword' && P.debt; // (v3.4d: what is owed is cleared before anything is mended)
    if (H.weapon === 'greatsword') { // (what became of the blows held: CLEAR.owe)
      const O = CLEAR.owe = CLEAR.owe || { held: 0, clear: 0, paid: 0, down: 0, reck: 0, miss: 0 }, n = P.debt ? P.debt.list.length : 0;
      if (n > (st.on || 0)) O.held += n - (st.on || 0);
      if (!n && st.on) { const k = P.hp < st.ohp ? 'paid' : B.toppled || B.dead || !G.canHurt() ? 'down' : 'clear'; O[k] += st.on; }
      if (P.reck && P.reck !== st.ork) { st.ork = P.reck; O.reck++; st.orl = false; }
      if (st.ork && !st.orl) { if (st.ork.landed) st.orl = true; else if (!P.reck) { st.orl = true; O.miss++; } }
      st.on = n; st.ohp = P.hp;
    }
    const healing = low && segs >= (owes ? 2 : 1) && !danger && soonest > P.healTime + 0.25 && !bossNear && !charging && P.onGround && !G.bane('hollow');

    // ---- movement
    let goal = null;
    if (danger) goal = nearestSafe(ds, lo, hi);
    else if (healing) goal = null;
    else if (yu && tg && !charging) {
      // the yumi: well back, on the side with more room; once she is there she stands and draws
      if (!P.kyu && edge < 380) {
        const side = edge > 60 ? (P.x >= tg.cx ? 1 : -1) : (hi - tg.cx > tg.cx - lo ? 1 : -1), want = G.clamp(tg.cx + side * (half + 600), lo, hi);
        if (Math.abs(want - P.x) > 40 && pathClear(P.x, want, ds)) goal = want;
      }
    } else if (tg && !charging) {
      // stand at a little under reach from its edge, on the side we are on; switch sides if cornered
      let side = P.x >= tg.cx ? 1 : -1;
      const X = H.weapon === 'twin' ? P.cross : null;
      if (X && X.open > 0.3 && X.side === side && X.n < 3) {
        const far = tg.cx - side * (half + 50);
        if (far > lo && far < hi && !unsafe(far, ds)) { side = -side; if (edge < 70 && half < 70 && P.dashCd <= 0 && P.onGround) st.dashDir = side; }
      }
      const dist = half + reach * (bow ? 0.75 : 0.55);
      let want = tg.cx + side * dist;
      if (want < lo || want > hi) { side = -side; want = tg.cx + side * dist; }
      want = G.clamp(want, lo, hi);
      if (Math.abs(want - P.x) > 14 && !unsafe(want, ds) && pathClear(P.x, want, ds)) goal = want;
    } else if (charging) {
      // a body coming through: jumping it is handled above; drift away from it
      goal = null;
    }
    if (st.over) { goal = P.x + st.over * 200; jump = true; high = true; }
    if (perch) {
      const onIt = P.onGround && P.y < FLOOR - 10 && P.x > perch.x + 6 && P.x < perch.x + perch.w - 6;
      const mid = perch.x + perch.w / 2;
      if (onIt) { goal = Math.abs(P.x - mid) > perch.w / 4 ? mid : null; jump = false; high = false; }
      else {
        goal = mid;
        if (Math.abs(P.x - mid) < perch.w / 2 - 12 && P.y > perch.top) { jump = true; high = FLOOR - perch.top > 90; }
      }
    }
    if (goal != null && Math.abs(goal - P.x) > 5) hold(goal < P.x, goal > P.x); else hold(0, 0);


    if (goal != null && !st.over && danger) {
      const soon = ds.filter((d) => Math.abs(P.x - d[0]) < d[1]).reduce((m, d) => Math.min(m, d[2]), 9);
      const need = Math.abs(goal - P.x) / 300;
      if ((soon < need + 0.06 || P.kyu) && soon < 0.3) st.dashDir = G.sign(goal - P.x) || 1;
    }
    // (with the string drawn, what she would jump she dashes through)
    if (P.kyu && jump && P.dashCd <= 0 && (P.onGround || P.airDashes > 0)) { st.dashDir = st.dashDir || (tg && Math.abs(tg.cx - P.x) < 260 ? (hi - P.x > P.x - lo ? 1 : -1) : G.sign(P.x - (lo + hi) / 2) * -1 || 1); jump = false; high = false; }
    if (st.noDash) st.dashDir = 0;
    if (st.dashDir) { hold(st.dashDir < 0, st.dashDir > 0); press('dash'); st.dashDir = 0; } else lift('dash');

    // Aster's gauntlets: a hop over it now and then, for a punch down
    if (H.weapon === 'gauntlet' && P.fistKind && tg && !danger && !healing && !charging && !stayDown && !perch) {
      const L = P.punch ? P.punch.list : [];
      st.hopCd = (st.hopCd || 0) - D;
      if (P.onGround && edge < 40 && tg.cy - (tg.hh || 0) > FLOOR - 190 && L.length >= 2 && !L.slice(-2).includes('down') && st.hopCd <= 0 && soonest > 0.8) { jump = true; high = true; st.hopCd = 2.5; }
    }
    // a target overhead and close: jump up to it
    if (tg && !yu && !danger && !healing && P.onGround && edge < reach && tg.cy < P.y - 120 && vgap > 30) jump = true;
    // (v2.6f) play to the set, as a person building one would: a jump boon pays on a jump beside the foe
    // (the landing for Cinderfall and Splashdown, a jump in the air over it for Skybreak, a blow from the
    // air while the dark mark is up for Nightglide)
    const jb = ['emjump', 'tdjump', 'stjump', 'gljump'].find((id) => G.boon(id)), sst = G.sets.state() || {};
    st.setJumpCd = (st.setJumpCd || 0) - D;
    if (jb && tg && !danger && !healing && !charging && !stayDown && !perch && P.onGround && edge < reach * 0.9 && vgap < 60 && st.setJumpCd <= 0 && soonest > 0.6
      && (jb !== 'gljump' || sst.mark)) {
      jump = true; st.setJumpCd = jb === 'gljump' ? 0.8 : 1.6; if (jb === 'stjump') high = true;
    }

    if (stayDown) jump = false;
    const letGo = P.kyu && (jump || (danger && soonest < 0.25 && P.dashCd > 0.05 && P.dashT <= 0)); // (a dash keeps the draw; only with none to hand does she let go and run)
    // (a fresh press every time: one held over from the last jump would not count)
    if (jump && P.onGround) { I.pressed.jump = true; I.down.jump = true; st.second = false; }
    else if (high && !P.onGround && P.vy > -260 && P.vy < 60 && P.airJumps > 0 && !st.second) { lift('jump'); st.second = true; }
    else if (st.second) { I.pressed.jump = true; I.down.jump = true; st.second = false; }
    else if (P.onGround) lift('jump');
    else I.down.jump = true;

    if (healing && !perch) { I.down.heal = true; lift('attack'); return; }
    I.down.heal = !!B.toppled && edge < 80; // E by a toppled boss: the finishing blow

    // ---- aim like a mouse click at whatever is being fought
    const aimAt = (x, y) => { I.mx = x - G.cam.x; I.my = y - G.cam.y; };

    // anything that can be cut down, is
    let cutting = null;
    for (const o of G.hazards.slashables()) if (Math.abs(o.x - P.x) < 74 + (bow ? 120 : 0) && Math.abs(o.y - (P.y - 24)) < 60 + (bow ? 80 : 0)) { cutting = o; break; }
    let inReach = tg && edge < reach && vgap < (bow ? 220 : 70);
    // (v3.1k) Eos, played properly: the boss's own swing is met with Still Point. The guard goes up a little
    // before the blow (how little is the level of play: late is the perfect one), and the string stops for it
    let wait = false;
    I.pressed.flare = false;
    if (guarding) for (const h of list) {
      if (h.kind !== 'arc' || h.dead || h.owner !== B.body || h._g || h.t >= h.tele + h.active || blind(h)) continue;
      if (Math.hypot(P.x - h.x, (P.y - 22) - h.y) > h.r + 24) continue;
      if (h._lead == null) h._lead = Math.max(0.02, SK.guard[0] + (Math.random() * 2 - 1) * SK.guard[1]);
      const left = h.tele - h.t;
      if (left < h._lead + 0.3) wait = true;
      if (left <= h._lead && !P.cast) { I.pressed.flare = true; h._g = true; st.guards = (st.guards || 0) + 1; }
    }
    if (wait || idle) inReach = false;
    // the Champion's guard (all four dark, standing still): a blow on his front is turned, so wait it out
    if (B.guardOn && (P.x - b.x) * b.face > -6) inReach = false;
    if (yu) {
      // (what became of its shots: CLEAR.yumi)
      const Y = CLEAR.yumi = CLEAR.yumi || { t: 0, draw: 0, idle: 0, n: 0, hit: 0, full: 0, k: 0, ticks: 0, mult: 0, cut: 0 };
      Y.t += D; if (P.kyu) Y.draw += D; else if (danger || charging) Y.idle += D;
      for (const s of G.shots) if (s.yumi && !s._y) { s._y = true; Y.n++; Y.k += s.k; if (s.full) Y.full++; (st.ys = st.ys || []).push(s); }
      if (st.ys) st.ys = st.ys.filter((s) => { if (G.shots.includes(s)) return true; if (s.struck) { Y.hit++; Y.ticks += s.n; Y.mult += s.mult; } return false; });
      if (st.kyWas && !P.kyu && I.down.attack) Y.cut++; // (lost without being let go: hit, or a scene)
      st.kyWas = !!P.kyu;
      const gap = tg ? Math.abs(tg.cx - P.x) : 0;
      if (tg) { const l = gap / 1600; aimAt(tg.cx + (tg.ref && tg.ref.vx || 0) * l * 0.5, tg.cy); I.aim.attack = true; }
      if (P.kyu) { if (letGo || !tg || P.kyu.t > C.KY_FULL * 1.02 + (st.kyWait || 0)) { lift('attack'); st.kyWait = Math.random() * 0.15; } }
      else if (tg && !wait && !idle && !danger && !charging && !jump && goal == null && P.atkCd <= 0 && P.dashT <= 0 && !(B.guardOn && (P.x - b.x) * b.face > -6)) press('attack');
      else lift('attack');
    } else if (H.draw && st.draws && !cutting && !wait && !idle && eosDraw(st, tg, edge, vgap, inReach, danger || charging, soonest, aimAt)) {
      // (Eos's string and draw: eosDraw below)
    } else if (cutting || inReach) {
      if (cutting) aimAt(cutting.x, cutting.y); else aimAt(tg.cx, G.clamp(P.y - 36, tg.cy - (tg.hh || tg.r || 0) * 0.7, tg.cy + (tg.hh || tg.r || 0) * 0.7));
      I.aim.attack = true;
      if (H.weapon === 'gauntlet' && P.fistKind && tg && !cutting) {
        const L = P.punch ? P.punch.list : [], top = tg.cy - (tg.hh || tg.r || 0);
        if (!P.onGround && P.y < top + 30 && Math.abs(P.x - tg.cx) < half + 20) aimAt(P.x, P.y + 200);
        else if (top < P.y - 80 && !L.slice(-2).includes('up') && Math.abs(P.x - tg.cx) < half + 34) aimAt(P.x, P.y - 300);
      }
      if (H.draw) { // Eos: a string of taps
        if (st.tap) lift('attack'); else press('attack');
        st.tap = !st.tap;
      } else press('attack');
    } else lift('attack');

    // ---- special, Dawnbreak, crown
    // (v2.6f) with Gloam, the special waits for the dark mark (it deals double), and goes at once when it is up
    const gl = G.run.setCount && G.run.setCount('gloam') > 0, markUp = gl && !!sst.mark;
    if (tg && !danger && segs >= (markUp || owes || (st.swap && P.sw.hand > 0) ? 1 : P.hp < P.maxHp || gl ? 2 : 1) && H.special !== 'guard') {
      // (v3.1f) Lune's Moon Burst: at any range, once eight arrows stand in the foe (or some are about to fall out)
      let ok = H.special === 'moonlit' ? !P.moon : H.special === 'burst' ? P.stuckN() >= 8 || (P.stuckN() >= 3 && G.stuck.some((a) => a.life - a.t < 0.5))
        : H.special === 'lance' ? vgap < 200 : H.special === 'starfall' ? edge < 60 && vgap < 60 : edge < 140 && vgap < 120;
      // (v3.1k) the loop played properly: a planted lance is left in until it is charged; Starfall waits for a hot maul
      const proper = SK && SK.kit >= 2;
      if (proper && H.special === 'lance' && P.pin) ok = false;
      if (proper && H.special === 'starfall' && (P.heat || 0) < 5 && segs < P.segs) ok = false;
      if (H.weapon === 'twin' && G.forms) ok = ok && !!P.cross && (P.cross.n >= 3 || (P.cross.n >= 1 && segs >= P.segs)); // (G.forms: only where there are X's and lit punches)
      if (H.weapon === 'gauntlet' && P.fistKind) ok = ok && (P.fistKind() !== 'plain' || segs >= P.segs);
      if (H.weapon === 'greatsword') ok = edge < 80 && vgap < 60 && P.onGround && (!!P.debt || segs >= P.segs); // (v3.4d: to clear what is owed, or with Starlight to spare)
      if (idle && !owes) ok = false;
      // (v3.4f: with Crossed Stars, the lance is flown to for the X's; Handover is not let go to waste)
      if (st.swap && G.boon('swcross') && P.pin && H.special === 'lance') ok = (P.cross && P.cross.n >= 2) || P.pin.n >= C.PIN_MAX || P.pin.t < 1;
      if (st.swap && P.sw.hand > 0 && P.sw.hand < 1.2 && H.special !== 'lance') ok = ok || (edge < 80 && vgap < 60);
      if (ok && (st.flareCd || 0) <= 0) { aimAt(tg.cx, tg.cy); I.aim.flare = true; I.pressed.flare = true; st.flareCd = 0.8; }
    }
    // Vesper's flight, played properly: once the lance has its five cuts, or is about to fade (it costs nothing)
    if (SK && SK.kit >= 2 && H.special === 'lance' && P.pin && !danger && !idle && (P.pin.n >= C.PIN_MAX || P.pin.t < 1) && (st.flareCd || 0) <= 0) { I.pressed.flare = true; st.flareCd = 0.4; st.flights = (st.flights || 0) + 1; }
    st.flareCd = (st.flareCd || 0) - D;
    I.pressed.ult = !!(tg && P.ult >= 100 && !B.toppled);
    I.pressed.crown = !!(tg && edge < 300);
    { // (v3.4h) of two crowns, the one that is ready
      const R = G.run, list = R.crownSets ? R.crownSets() : [], on = list.length > 1 && R.crownSet(), stepping = G.sets.state().step;
      I.pressed.crownSwap = !!(on && !stepping && !(R.crowns[on] >= 1) && list.some((s) => s !== on && R.crowns[s] >= 1));
      if (I.pressed.crownSwap) I.pressed.crown = false;
      if (I.pressed.crown && on && R.crowns[on] >= 1 && !stepping && P.stun <= 0) CLEAR.crowns = (CLEAR.crowns || 0) + 1;
    }
  }

  // Eos (v2.9c): whole strings up close until the sheath is full; then one press is the full draw, let go
  // once the boss is within its carry, or at once to pass through something about to land. Returns false to
  // leave the attack button to the plain rules (out of reach, nothing to do).
  function eosDraw(st, tg, edge, vgap, inReach, threat, soonest, aimAt) {
    const C = G.PLAYER;
    if (!tg) return false;
    aimAt(tg.cx, G.clamp(P.y - 36, tg.cy - (tg.hh || tg.r || 0) * 0.7, tg.cy + (tg.hh || tg.r || 0) * 0.7));
    I.aim.attack = true;
    const full = (P.sheath || 0) >= C.SHEATH_COMBOS; // (v3.1e: six notches; the bot draws only from a full sheath)
    if (!full) {
      if (!inReach) return false;
      if (st.tap) lift('attack'); else press('attack');
      st.tap = !st.tap;
      return true;
    }
    const half = tg.hw != null ? tg.hw : (tg.r || 0);
    const carry = C.DRAW_STEP[2] * (P.onGround ? 1 : C.AIR_REACH) + half - 10;
    // (v3.1d) the draw is a charge: hold until all three marks are lit, then let go. It is only begun when nothing is
    // about to land (the charge cannot be dodged out of without losing it), and given up if something comes.
    const near = Math.abs(tg.cx - P.x) < carry && vgap < 150;
    G.drawStats = G.drawStats || { n: 0, lv: [0, 0, 0, 0], escape: 0 };
    if (P.hold) {
      if (P.focus >= C.FOCUS[2] && near) { lift('attack'); G.drawStats.n++; G.drawStats.lv[3]++; return true; }
      if (threat && soonest < 0.45) { lift('attack'); G.drawStats.escape++; return false; }
      I.down.attack = true; return true;
    }
    if (near && !(threat && soonest < 0.8)) {
      if (!P.atk && !I.pressed.attack) { I.down.attack = true; return true; } // (held, not pressed: a press would be a cut)
    }
    if (!inReach) { lift('attack'); return false; }
    if (st.tap) lift('attack'); else press('attack');
    st.tap = !st.tap;
    return true;
  }

  // ---------------------------------------------------------------- one whole fight
  const tally = {};
  // (v3.5j) smart: picks as a person building a run would: a boon of the set it holds most (towards a crown and a duo),
  // and otherwise one of a set it holds at all, before anything else
  function pickOffer(offer, smart) {
    if (!smart) return Math.floor(Math.random() * offer.length);
    const R = G.run, sl = R.slots(), setOf = (id) => G.boonDef(id) && G.boonDef(id).set;
    const sc = (b) => (!b.set ? 0 : b.slot && sl[b.slot] && setOf(sl[b.slot]) === b.set ? -5 : 10 * R.setCount(b.set) + 1 + (b.slot && !sl[b.slot] ? 5 : 0)) + Math.random();
    let best = 0;
    offer.forEach((b, i) => { if (sc(b) > sc(offer[best])) best = i; });
    return best;
  }
  function fight(job) {
    const R = G.run;
    G.settings.hero = job.hero; G.settings.difficulty = job.diff;
    G.settings.form = { [job.hero]: !!job.form };
    G.debug.boss = job.boss; G.debug.forceAttack = ''; G.debug.god = !!job.god;
    for (const k in I.down) I.down[k] = false;
    R.reset();
    if (job.build === 'pair' || job.build === 'one') {
      const rel = R.rollRelics();
      R.relic = rel.length ? G.pick(rel).id : null; R.awake = job.awake == null ? 3 : job.awake;
      const d = G.DUOS[job.duo % G.DUOS.length], main = d.of[job.flip ? 1 : 0], side = d.of[job.flip ? 0 : 1], third = G.pick(G.SET_IDS.filter((s) => !d.of.includes(s)));
      const slots = G.shuffle(G.SLOTS.filter((s) => s !== 'switch')), give = (set, slot) => R.grant(G.BOONS.find((b) => b.set === set && b.slot === slot));
      for (let i = 0; i < 5; i++) give(i < 3 ? main : side, slots[i]);
      give(job.build === 'pair' ? side : third, 'switch');
      R.beaten = G.shuffle(G.BOSS_IDS.filter((id) => id !== job.boss)).slice(0, job.trial - 1);
    } else if (job.build === 'duo') {
      const rel = R.rollRelics();
      R.relic = rel.length ? G.pick(rel).id : null; R.awake = job.awake == null ? 3 : job.awake;
      const d = G.DUOS[job.duo % G.DUOS.length], main = d.of[job.flip ? 1 : 0], side = d.of[job.flip ? 0 : 1];
      const slots = G.shuffle(G.SLOTS.filter((s) => s !== 'switch'));
      for (let i = 0; i < 5; i++) { const set = i < 3 ? main : side; R.grant(G.BOONS.find((b) => b.set === set && b.slot === slots[i])); }
      R.beaten = job.boss === 'champion' ? G.BOSS_IDS.slice() : G.shuffle(G.BOSS_IDS.filter((id) => id !== job.boss)).slice(0, job.trial - 1);
    } else if (job.boons) {
      const rel = R.rollRelics();
      R.relic = rel.length ? G.pick(rel).id : null;
      // the bosses met before this one, and a boon after each
      const others = G.shuffle(G.BOSS_IDS.filter((id) => id !== job.boss));
      // (the Champion is met on the road after a trial is won: one more boss beaten than his trial number's road)
      for (let t = 1; t < job.trial + (job.boss === 'champion' ? 1 : 0); t++) {
        R.beaten.push(others[(t - 1) % others.length]);
        R.banned = G.BOONS.filter((b) => b.sw).map((b) => b.id);
        const offer = R.rollOffer();
        if (offer && offer.length) R.take(pickOffer(offer, job.smart));
        R.lastOmens = [];
      }
    }
    G.meta.up.edge = job.real ? (job.edge == null ? 3 : job.edge) : 0; // (v3.5j: the Whetstone only where asked for, so rows compare)
    if (job.real && job.boons && !job.build) { // (v3.5j) as a real run has it: the opening boon, one more from the road for every two trials, the relic awakened on time, the Whetstone
      R.banned = G.BOONS.filter((b) => b.sw).map((b) => b.id);
      const more = 1 + Math.floor((job.trial - 1) / 2);
      for (let i = 0; i < more; i++) { const offer = R.rollOffer(); if (offer && offer.length) R.take(pickOffer(offer, job.smart)); }
      R.awake = G.relics.AT.filter((at) => job.trial - 1 >= at).length;
    }
    if (job.boons && !job.build) { // (v3.4e: how many boons for changing weapon)
      const pool = G.shuffle(G.BOONS.filter((b) => b.sw && !b.heroes)), own = G.BOONS.filter((b) => b.sw && b.heroes && b.heroes.includes(job.hero));
      // (pick: these boons, in this order, 'own' being the hero's; a name that is no boon only takes one away: the control)
      const want = job.pick ? job.pick.map((k) => (k === 'own' ? own[0] : G.BOONS.find((b) => b.id === k) || null)) : own.concat(pool).slice(0, job.sw || 0);
      for (const b of want.slice(0, R.order.length)) {
        const old = R.order.find((id) => !G.boonDef(id).sw);
        if (old) { R.order.splice(R.order.indexOf(old), 1); R.boons[old] = Math.max(0, (R.boons[old] || 1) - 1); if (!R.boons[old]) delete R.boons[old]; }
        if (b) R.grant(b);
      }
    }
    if (job.plus) R.grant(G.pick(G.BOONS.filter((b) => b.slot === 'switch'))); // (v3.4g: the Switch offering's, which takes the place of none)
    if (job.relic !== undefined) R.relic = job.relic || null; // (v2.9f: a relic chosen for the test, or none)
    if (job.awake != null && !job.build) R.awake = job.awake; // (the relic's stage, if asked for)
    R.trial = job.trial; R.current = job.boss;
    // (v2.6f) the Champion as he is met: his duel is fought clean (no omens), and his doorway opens only on
    // the roads after trials II to V, so his health and pace are never past trial V's. champMax: true
    // fights him at the trial asked, with omens (the v2.6c test of him after seven trials).
    if (job.boss === 'champion' && !job.champMax) { R.champFight = true; R.trial = Math.min(job.trial, 5); }
    G.startFight();
    SK = job.skill ? SKILLS[job.skill] : null;
    const B = G.boss, st = { draws: job.draws, swap: !!job.swap };
    let t = 0, hits = 0, cause = {};
    P.tryHit = function (dmg, srcX, src) {
      const before = P.hp, r = realHit.call(P, dmg, srcX, src);
      if (P.hp < before) { hits++; const k = (B.attackName || '?') + ':' + ((src && (src.kind || src.pose)) || 'body'); cause[k] = (cause[k] || 0) + 1; }
      return r;
    };
    let won = false, lost = false, maxPhase = 1;
    try {
      while (t < job.maxT) {
        if (P.grabbed && P.grabbed.mash && B.bd) {
          // the Champion's Black Dawn: one press per flash, on the beat, as a person would (a little early or late)
          const fl = B.bd.flash;
          if (fl && !fl.done) {
            if (st.bdFl !== fl) { st.bdFl = fl; st.bdAt = fl.run + G.clamp((Math.random() + Math.random() + Math.random() - 1.5) * 0.17, -0.3, 0.3); }
            if (fl.t >= st.bdAt && !st.bdDone) { I.pressed.attack = true; st.bdDone = true; }
          } else st.bdDone = false;
        } else if (P.grabbed && P.grabbed.mash) {
          // a struggle (Kairo's Last Wave): mash the attack at a person's pace, about eight presses a second
          st.mashT = (st.mashT || 0) - D;
          if (st.mashT <= 0) { I.pressed.attack = true; I.down.attack = true; st.mashT = SK ? 1 / SK.mash : 0.125; } else I.down.attack = false;
          I.pressed.ult = P.ult >= 100;
        } else if (G.state === 'fight' && !P.dead) act(st, B);
        G.step(D); t += D;
        // (v3.5j) out of reach: time the boss is hidden (the Leviathan under the sea), and long dry spells with no damage landed
        if (B.body && B.body.hidden) { st.hid = (st.hid || 0) + D; const an = B.attackName || (B.staggered ? '(stagger)' : B.dying ? '(dying)' : B.script ? '(script)' : '(idle)'); st.hidBy = st.hidBy || {}; st.hidBy[an] = (st.hidBy[an] || 0) + D; }
        if (P.stats.dmg > (st.lastDmg || 0)) { const gap = t - (st.dmgAt || 0); if (gap > 2) st.dry = (st.dry || 0) + gap; st.lastDmg = P.stats.dmg; st.dmgAt = t; }
        maxPhase = Math.max(maxPhase, B.phase || 1);
        if (G.state === 'won' || B.dead || B.dying) { won = true; break; }
        if (G.state === 'dead' || P.dead) { lost = true; break; }
      }
    } catch (e) { errors.push(job.boss + '/' + job.hero + '/T' + job.trial + ': ' + e.message); CLEAR.stacks = (CLEAR.stacks || []).concat([String(e.stack).slice(0, 700)]); lost = true; }
    P.tryHit = realHit; SK = null; guarding = false;
    const killer = lost ? Object.keys(cause).sort((a, b2) => cause[b2] - cause[a])[0] : '';
    return {
      boss: job.boss, hero: job.hero, trial: job.trial, form: !!job.form, swap: !!job.swap, skill: job.skill || '', dmg: Math.round(P.stats.dmg), guards: st.guards || 0, flights: st.flights || 0, won, timeout: !won && !lost,
      time: +G.time.toFixed(1), hid: +(st.hid || 0).toFixed(1), hidBy: st.hidBy || {}, dry: +(st.dry || 0).toFixed(1), phase: maxPhase, bossLeft: B.maxHp ? +(B.hp / B.maxHp).toFixed(2) : 0,
      hpLeft: P.hp, maxHp: P.maxHp, hits, killer, cause, omens: (R.omens || []).slice(), boons: R.order.slice(), relic: R.relic,
      duo: R.duo && R.duo() ? R.duo().id : null, crown: R.crownSet ? R.crownSet() : null, awake: R.awake || 0,
    };
  }

  // ---------------------------------------------------------------- the queue, run in slices
  const realHit = P.tryHit;
  const errors = [];
  let saved = null, queue = [], results = [], running = false, started = 0;
  const ch = new MessageChannel();
  ch.port1.onmessage = slice;
  function slice() {
    if (!running) return;
    const until = performance.now() + 250;
    while (queue.length && performance.now() < until) results.push(fight(queue.shift()));
    if (queue.length) ch.port2.postMessage(0);
    else finish();
  }
  function finish() {
    running = false;
    CLEAR.restore();
    CLEAR.doneAt = performance.now();
  }

  const CLEAR = window.CLEAR = {
    results: () => results, errors, act, // (act: one step of the scripted player, for looking into one attack)
    start(o) {
      o = o || {};
      if (running) return 'already running';
      const keys = Object.keys(localStorage).filter((k) => k.startsWith('solfall.'));
      saved = { ls: {}, freeze: G.debug.freeze, boss: G.debug.boss, hero: G.settings.hero, diff: G.settings.difficulty, form: G.settings.form, formOpen: G.formOpen };
      if (o.forms) G.formOpen = () => true;
      for (const k of keys) saved.ls[k] = localStorage.getItem(k);
      G.debug.freeze = true;
      const bosses = o.bosses || G.BOSS_IDS.slice(), heroes = o.heroes || G.HEROES.map((h) => h.id);
      const trials = o.trials || Array.from({ length: G.RUN_FIGHTS }, (_, i) => i + 1);
      const runs = o.runs || 10;
      queue = []; results = []; errors.length = 0;
      // interleaved, so a partial run already covers every cell a little
      for (let r = 0; r < runs; r++) for (const boss of bosses) for (const [hi, hero] of heroes.entries()) for (const trial of trials) for (const skill of (o.skills || [undefined])) for (const form of (o.forms || [!!(G.settings.form || {})[hero]])) for (const swap of (o.swap || [false]))
        queue.push({ boss, hero, trial, skill, form, diff: o.difficulty == null ? 1 : o.difficulty, maxT: o.maxT || 420, boons: o.boons !== false, god: !!o.god, draws: o.draws !== false, swap, sw: o.sw || 0, pick: o.pick || null, plus: !!o.plus, champMax: !!o.champMax,
          build: o.build, real: !!o.real, smart: !!o.smart, edge: o.edge, awake: o.awake, relic: o.relic, duo: r, flip: (r + hi) % 2 === 1 });
      CLEAR.total = queue.length;
      running = true; started = performance.now();
      ch.port2.postMessage(0);
      return 'queued ' + queue.length + ' fights';
    },
    stop() { queue = []; },
    status() {
      const el = ((CLEAR.doneAt || performance.now()) - started) / 1000;
      return (running ? 'running' : 'done') + ': ' + results.length + ' / ' + CLEAR.total + ' fights, ' + el.toFixed(0) + ' s' + (errors.length ? ', ' + errors.length + ' errors' : '');
    },
    restore() {
      if (!saved) return;
      for (const k of Object.keys(localStorage)) if (k.startsWith('solfall.') && !(k in saved.ls)) localStorage.removeItem(k);
      for (const k in saved.ls) localStorage.setItem(k, saved.ls[k]);
      G.debug.freeze = saved.freeze; G.debug.boss = saved.boss; G.debug.god = false; G.settings.hero = saved.hero; G.settings.difficulty = saved.diff; G.settings.form = saved.form; G.formOpen = saved.formOpen;
      for (const k in I.down) I.down[k] = false;
      I.aim.attack = false; I.aim.flare = false;
      saved = null;
      G.toTitle();
    },
    // (v3.1k) by level of play and hero: fights, win rate, damage a second while the fight ran, damage dealt, blows taken
    bySkill() {
      const out = [];
      for (const sk of [...new Set(results.map((r) => r.skill))]) for (const he of [...new Set(results.map((r) => r.hero + (r.form ? '+2' : '') + (r.swap ? '~' : '')))].concat(['all'])) {
        const rs = results.filter((r) => r.skill === sk && (he === 'all' || r.hero + (r.form ? '+2' : '') + (r.swap ? '~' : '') === he));
        if (!rs.length) continue;
        const sum = (f) => rs.reduce((a, r) => a + f(r), 0);
        out.push({ skill: sk, hero: he, n: rs.length, win: Math.round(100 * sum((r) => (r.won ? 1 : 0)) / rs.length), dps: +(sum((r) => r.dmg) / Math.max(1, sum((r) => r.time))).toFixed(1),
          dmg: Math.round(sum((r) => r.dmg) / rs.length), hits: +(sum((r) => r.hits) / rs.length).toFixed(1), secs: Math.round(sum((r) => r.time) / rs.length) });
      }
      return out;
    },
    // win rate per boss (rows) and trial (columns), for one hero or all
    table(hero) {
      const rs = results.filter((r) => !hero || r.hero === hero);
      const bosses = [...new Set(rs.map((r) => r.boss))], trials = [...new Set(rs.map((r) => r.trial))].sort((a, b) => a - b);
      const lines = ['boss'.padEnd(11) + trials.map((t) => ('T' + t).padStart(6)).join('') + '   all'];
      for (const bo of bosses) {
        const row = trials.map((t) => { const c = rs.filter((r) => r.boss === bo && r.trial === t); return c.length ? (Math.round(100 * c.filter((r) => r.won).length / c.length) + '%').padStart(6) : '     -'; });
        const all = rs.filter((r) => r.boss === bo);
        lines.push(bo.padEnd(11) + row.join('') + (Math.round(100 * all.filter((r) => r.won).length / all.length) + '%').padStart(6));
      }
      return lines.join('\n');
    },
  };
  return CLEAR;
})();
