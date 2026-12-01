// Solfall - the new boss moves' own sounds (v3.2q).
// Asked: "new sounds completely please". The 49 moves of v3.2g to v3.2m borrowed the game's stock sounds (the
// same rising 'charge', the same 'boom'). Here each move has a voice of its own: a pitch, a tone and a grain
// that no other move has, and every sound the move makes is built from that voice. So a move can be told by
// ear: its wind-up, its going, its landing, its ring and its small tick all belong together and to nothing
// else. Only the shared 'glint' is kept (the game's one sound for "it is coming now").
//   name: 'm' + the move + the part, e.g. mKnockTell, mKnockHit.
//   parts: Tell (the wind-up; takes { dur }), Go (it leaves, it moves), Hit (it lands), Ring (a ring or a toll),
//          Tick (a small sharp sound: a tap, a crack, a pull).
// Each boss's moves share a colour (the Warden stone and sub-bass, the Veil thin steel, the Knight iron and
// bell, the Wolf a growl, the Leviathan water, the Magus glass, Kairo breath and bone).
'use strict';
(function () {
  const AU = G.audio, tone = (o) => AU.synth.tone(o), noise = (o) => AU.synth.noise(o);
  // a boss's colour: one more layer under each part
  const COLOUR = {
    warden: {
      Tell: (v, d) => tone({ type: 'sine', f0: v.f * 0.25, f1: v.f * 0.34, dur: d, vol: 0.2, attack: d * 0.5 }),
      Hit: (v) => tone({ type: 'sine', f0: 62, f1: 30, dur: 0.5, vol: 0.5 }),
      Go: (v) => noise({ dur: 0.22, vol: 0.14, type: 'lowpass', f0: 500, f1: 180 }),
    },
    assassin: {
      Tell: (v, d) => noise({ dur: d, vol: 0.05, type: 'highpass', f0: 5200, attack: d * 0.7 }),
      Hit: (v) => tone({ type: 'square', f0: v.f * 6, f1: v.f * 3.2, dur: 0.05, vol: 0.06 }),
      Go: (v) => tone({ type: 'triangle', f0: v.f * 5, f1: v.f * 7, dur: 0.09, vol: 0.05 }),
    },
    knight: {
      Tell: (v, d) => tone({ type: 'sawtooth', f0: v.f * 0.5, f1: v.f * 0.56, dur: d, vol: 0.05, attack: d * 0.6 }),
      Hit: (v) => { tone({ type: 'triangle', f0: v.f * 2.76, f1: v.f * 2.7, dur: 0.5, vol: 0.06 }); tone({ type: 'triangle', f0: v.f * 5.4, f1: v.f * 5.3, dur: 0.3, vol: 0.03 }); },
      Go: (v) => noise({ dur: 0.14, vol: 0.12, f0: 1800, f1: 5200, q: 2 }),
    },
    wolf: {
      Tell: (v, d) => { tone({ type: 'sawtooth', f0: v.f * 0.3, f1: v.f * 0.42, dur: d, vol: 0.09, attack: d * 0.4 }); tone({ type: 'sawtooth', f0: v.f * 0.31, f1: v.f * 0.44, dur: d, vol: 0.07, attack: d * 0.4, detune: 30 }); },
      Hit: (v) => noise({ dur: 0.3, vol: 0.2, type: 'lowpass', f0: 900, f1: 160, q: 0.8 }),
      Go: (v) => tone({ type: 'sawtooth', f0: v.f * 0.8, f1: v.f * 0.4, dur: 0.14, vol: 0.06 }),
    },
    leviathan: {
      Tell: (v, d) => { noise({ dur: d, vol: 0.12, type: 'lowpass', f0: 260, f1: 700, q: 1.6, attack: d * 0.5 }); tone({ type: 'sine', f0: v.f * 0.4, f1: v.f * 0.3, dur: d, vol: 0.1, attack: d * 0.3 }); },
      Hit: (v) => { noise({ dur: 0.45, vol: 0.26, type: 'lowpass', f0: 2400, f1: 300, q: 0.6 }); noise({ dur: 0.25, vol: 0.1, type: 'highpass', f0: 3600, delay: 0.04 }); },
      Go: (v) => tone({ type: 'sine', f0: v.f * 1.2, f1: v.f * 2.4, dur: 0.12, vol: 0.07 }),
    },
    mage: {
      Tell: (v, d) => { tone({ type: 'sine', f0: v.f * 3, f1: v.f * 3.02, dur: d, vol: 0.035, attack: d * 0.6 }); tone({ type: 'sine', f0: v.f * 4.5, f1: v.f * 4.52, dur: d, vol: 0.022, attack: d * 0.7 }); },
      Hit: (v) => { tone({ type: 'triangle', f0: v.f * 6, f1: v.f * 5.6, dur: 0.3, vol: 0.05 }); tone({ type: 'sine', f0: v.f * 9, f1: v.f * 8.8, dur: 0.2, vol: 0.025, delay: 0.02 }); },
      Go: (v) => tone({ type: 'sine', f0: v.f * 4, f1: v.f * 6, dur: 0.1, vol: 0.05 }),
    },
    // (v3.2r) the Champion: struck gold, a clear fifth over each part; Sol: a low gong and its shimmer
    champion: {
      Tell: (v, d) => tone({ type: 'triangle', f0: v.f * 1.5, f1: v.f * 1.5, dur: d, vol: 0.05, attack: d * 0.5 }),
      Hit: (v) => { tone({ type: 'triangle', f0: v.f * 3, f1: v.f * 2.96, dur: 0.4, vol: 0.06 }); tone({ type: 'sine', f0: v.f * 4.5, f1: v.f * 4.44, dur: 0.3, vol: 0.03, delay: 0.01 }); },
      Go: (v) => tone({ type: 'triangle', f0: v.f * 3, f1: v.f * 4.5, dur: 0.09, vol: 0.05 }),
    },
    sol: {
      Tell: (v, d) => { tone({ type: 'sine', f0: v.f * 0.25, f1: v.f * 0.25, dur: d, vol: 0.14, attack: d * 0.4 }); tone({ type: 'sine', f0: v.f * 2.01, f1: v.f * 2.04, dur: d, vol: 0.03, attack: d * 0.7 }); },
      Hit: (v) => { tone({ type: 'sine', f0: v.f * 0.5, f1: v.f * 0.49, dur: 0.7, vol: 0.16 }); tone({ type: 'sine', f0: v.f * 1.37, f1: v.f * 1.35, dur: 0.5, vol: 0.05 }); },
      Go: (v) => noise({ dur: 0.2, vol: 0.1, type: 'highpass', f0: 3000, attack: 0.05 }),
    },
    // (v3.3a) Oren: a church pipe, with something wet under it. His moves are named V + the move.
    vigil: {
      Tell: (v, d) => { tone({ type: 'triangle', f0: v.f, f1: v.f * 1.01, dur: d, vol: 0.04, attack: d * 0.4 }); noise({ dur: d, vol: 0.07, type: 'lowpass', f0: 240, f1: 620, q: 3, attack: d * 0.6 }); },
      Hit: (v) => { noise({ dur: 0.36, vol: 0.2, type: 'lowpass', f0: 1300, f1: 130, q: 1.6 }); tone({ type: 'triangle', f0: v.f * 1.5, f1: v.f * 1.42, dur: 0.5, vol: 0.05 }); },
      Go: (v) => noise({ dur: 0.16, vol: 0.14, type: 'bandpass', f0: 420, f1: 1700, q: 1.8 }),
    },
    kairo: {
      Tell: (v, d) => noise({ dur: d, vol: 0.1, f0: 500, f1: 1500, q: 0.7, attack: d * 0.6 }),
      Hit: (v) => { tone({ type: 'sine', f0: 190, f1: 60, dur: 0.16, vol: 0.4 }); noise({ dur: 0.03, vol: 0.3, type: 'highpass', f0: 4000 }); },
      Go: (v) => noise({ dur: 0.1, vol: 0.14, type: 'highpass', f0: 2400 }),
    },
  };
  // the parts, each built from a voice v = { f: pitch, t: tone, n: grain, q: how narrow the grain, k: how hard it lands }
  const PART = {
    Tell(v, o) {
      const d = Math.max(0.12, (o && o.dur) || 0.6);
      tone({ type: v.t, f0: v.f * 0.5, f1: v.f * 1.12, dur: d, vol: 0.085, attack: d * 0.55 });
      tone({ type: 'sine', f0: v.f * 0.75, f1: v.f * 1.68, dur: d, vol: 0.045, attack: d * 0.7 });
      noise({ dur: d, vol: 0.06, f0: v.n * 0.4, f1: v.n, q: v.q, attack: d * 0.6 });
      return d;
    },
    Go(v) {
      noise({ dur: 0.17, vol: 0.2, f0: v.n * 0.5, f1: v.n * 2.2, q: v.q });
      tone({ type: v.t, f0: v.f * 2, f1: v.f * 1.2, dur: 0.1, vol: 0.05 });
    },
    Hit(v) {
      tone({ type: 'sine', f0: v.f * 0.42, f1: Math.max(28, v.f * 0.12), dur: 0.2 + 0.12 * v.k, vol: 0.3 + 0.16 * v.k });
      noise({ dur: 0.14 + 0.1 * v.k, vol: 0.22 + 0.1 * v.k, type: 'lowpass', f0: v.n, f1: v.n * 0.2, q: 0.7 });
      tone({ type: v.t, f0: v.f * 3, f1: v.f, dur: 0.05, vol: 0.07 });
    },
    Ring(v) {
      tone({ type: 'triangle', f0: v.f * 2, f1: v.f * 1.96, dur: 0.55, vol: 0.1 });
      tone({ type: 'sine', f0: v.f * 3.01, f1: v.f * 2.95, dur: 0.42, vol: 0.05, delay: 0.01 });
      noise({ dur: 0.12, vol: 0.1, f0: v.n * 1.5, f1: v.n * 0.8, q: v.q + 1 });
    },
    Tick(v) {
      tone({ type: v.t, f0: v.f * 4, f1: v.f * 2.6, dur: 0.05, vol: 0.1 });
      noise({ dur: 0.03, vol: 0.12, type: 'highpass', f0: Math.min(7000, v.n * 2) });
    },
  };
  // every move's voice: [pitch (Hz), tone, grain (Hz), narrowness, weight]
  const VOICE = {
    warden: {
      Stormcell: [330, 'sine', 2600, 2.4, 0.3], Skyfall: [520, 'triangle', 5200, 1.2, 0.5], Boomerang: [150, 'triangle', 900, 1, 0.8], Seize: [98, 'sawtooth', 600, 0.8, 1],
      Knock: [124, 'square', 1500, 1.6, 0.7], Vice: [82, 'triangle', 700, 0.9, 0.9], Lidfall: [66, 'sine', 420, 0.7, 1],
    },
    assassin: {
      Ricochet: [880, 'triangle', 6200, 2.6, 0.2], Recall: [740, 'square', 5000, 2, 0.3], ThreeDrops: [392, 'triangle', 3000, 1.4, 0.6], Swap: [466, 'sine', 3800, 1.8, 0.4],
      WallDive: [587, 'triangle', 4400, 1.5, 0.6], SheathedCross: [1047, 'sine', 7000, 3, 0.3], FiveSteps: [659, 'square', 5600, 2.2, 0.3],
    },
    knight: {
      GraspingDead: [110, 'sawtooth', 700, 0.8, 0.6], BoneFurrow: [196, 'square', 2400, 2.4, 0.5], Riposte: [330, 'triangle', 4200, 2.8, 0.5], ThreeLeaps: [147, 'triangle', 1100, 1, 1],
      Pommel: [220, 'square', 1800, 1.6, 0.6], GraveCross: [87, 'triangle', 900, 1.1, 1], Bladefall: [262, 'triangle', 3400, 2.2, 0.7],
    },
    wolf: {
      Burrow: [130, 'sawtooth', 500, 0.9, 0.7], Backdraft: [174, 'sawtooth', 1300, 0.7, 0.9], Maul: [104, 'sawtooth', 800, 1, 0.8], Backsnap: [233, 'sawtooth', 1700, 1.3, 0.5],
      TailBrand: [311, 'triangle', 2600, 1.2, 0.4], Ledgefire: [155, 'sawtooth', 1100, 0.9, 0.8], Flashover: [92, 'sawtooth', 2000, 0.6, 1],
    },
    leviathan: {
      Whirlpool: [116, 'sine', 600, 1.8, 0.8], BrineRing: [440, 'sine', 2200, 2.6, 0.2], Swallow: [78, 'sine', 500, 1, 1], Lure: [554, 'sine', 3000, 3, 0.4],
      Deepsong: [208, 'sine', 900, 2.2, 0.4], Waterspout: [138, 'triangle', 1500, 0.7, 0.7], PincerCoils: [98, 'sine', 800, 1.2, 0.8],
    },
    mage: {
      Bellows: [262, 'triangle', 1600, 0.8, 0.5], Brand: [392, 'triangle', 2800, 1.6, 0.7], Shatter: [698, 'sine', 5600, 2.6, 0.8], ColdSnap: [523, 'sine', 4200, 3, 0.5],
      ThreeRunes: [311, 'sine', 3600, 2.4, 0.6], Prism: [830, 'triangle', 6400, 3.2, 0.4], Triad: [466, 'triangle', 3200, 1.8, 0.6],
    },
    kairo: {
      Sunwheel: [622, 'triangle', 4200, 2.4, 0.3], Starfield: [494, 'sine', 3400, 2, 0.6], StoneFist: [92, 'square', 700, 0.8, 1], Thunderclap: [185, 'square', 2600, 0.7, 0.9],
      Slide: [147, 'triangle', 1800, 0.9, 0.5], Quake: [70, 'square', 520, 0.7, 1], Whirlwind: [277, 'triangle', 2200, 0.6, 0.6],
    },
    champion: { LanceFlight: [349, 'triangle', 4600, 2.2, 0.5], Starfall: [117, 'triangle', 1000, 0.9, 1], Plunge: [247, 'square', 3000, 1.8, 0.6] },
    sol: { Sunskip: [415, 'sine', 3800, 2.4, 0.3], LongShadow: [104, 'triangle', 620, 0.8, 0.8], CirclingFlame: [554, 'sine', 5200, 2.8, 0.6] },
    vigil: {
      VCuts: [220, 'triangle', 3600, 2, 0.5], VVow: [165, 'triangle', 1500, 1, 1], VSpill: [73, 'sawtooth', 520, 1.4, 1], VBreath: [294, 'sine', 2000, 3, 1],
      VWaxfall: [523, 'sine', 4800, 1.2, 0.3], VBacklash: [185, 'sawtooth', 2900, 1.6, 0.5], VFlame: [659, 'triangle', 3900, 1, 0.5], VWeeping: [349, 'sine', 1200, 4, 0.2],
      VUpwell: [110, 'triangle', 800, 2, 0.8], VReach: [139, 'sawtooth', 1000, 2.6, 0.7], VDark: [98, 'sine', 460, 3, 0.6], VProcession: [247, 'triangle', 4200, 2.4, 0.4],
      VRampage: [87, 'sawtooth', 1100, 0.8, 1], VThrash: [123, 'sawtooth', 1900, 0.9, 0.8], VHeadlong: [65, 'sawtooth', 700, 0.7, 1], VHowl: [233, 'sawtooth', 1400, 1.2, 0.8],
      VStilts: [277, 'square', 2700, 2.8, 0.6], VOverhang: [104, 'square', 600, 2.2, 1], VPlough: [155, 'square', 2300, 1.1, 0.7], VBlackflames: [440, 'sawtooth', 3200, 1.4, 0.4],
      VPivot: [131, 'triangle', 1700, 0.8, 0.9], VCrown: [370, 'sawtooth', 3400, 1.8, 0.4], VRetch: [82, 'square', 380, 3, 0.5], VSlump: [117, 'sine', 900, 1.2, 0.9],
    },
  };
  for (const boss in VOICE) for (const mv in VOICE[boss]) {
    const a = VOICE[boss][mv], v = { f: a[0], t: a[1], n: a[2], q: a[3], k: a[4] }, C = COLOUR[boss];
    for (const part in PART) {
      const name = 'm' + mv + part;
      AU.define(name, (o) => { const d = PART[part](v, o); if (C[part]) C[part](v, d); });
      if (part === 'Hit' || part === 'Go' || part === 'Tick') AU.vary[name] = 1; // (a semitone either way each time, as blows have)
    }
  }
})();
