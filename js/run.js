// Solfall - the run: which hero and relic were chosen, the boons won so far, and how each
// trial scales the Warden. Heroes, relics and boons are all defined here as plain data.
'use strict';
(function () {
  const R = G.run = { trial: 1, hero: 'vesper', relic: null, boons: {}, order: [], offer: [], relicOffer: [], phoenixUsed: false, foes: [],
    omens: [], lastOmens: [], ult: 0, rerolls: 0 };

  // ------------------------------------------------------------------ heroes
  // combo: three steps of { dmg, cd (time to the next swing), dur, wind (wind-up), act (active time) }.
  // chain: how many swings make a chain (the last is the finisher, combo[2]); 3 unless given.
  // heavy: the maul's own rules (a wide sweep, a smash that can be charged, more weight in every step).
  // how: what each button does for this hero, for the Moves page.
  // hp is added to the difficulty's health; reach, thick and poise scale melee reach, arc width and stagger.
  G.HEROES = [
    {
      id: 'vesper', name: 'Vesper', title: 'The Starblade', col: '150,225,255', hot: '235,250,255', css: '#96e1ff',
      cloak: ['#22365e', '#0a1020'], build: 1, scarf: 10, scarfW: 1,
      hp: 0, run: 335, air: 1, weapon: 'sword', reach: 1, thick: 1, poise: 1,
      combo: [
        // (v1.4b: a little slower, with a wind-up long enough to see the blade go up; a little more per cut to match)
        { dmg: 10, cd: 0.27, dur: 0.26, wind: 0.06, act: 0.11 },
        { dmg: 12, cd: 0.29, dur: 0.26, wind: 0.05, act: 0.11 },
        { dmg: 26, cd: 0.5, dur: 0.38, wind: 0.1, act: 0.15 },
      ],
      down: 11, special: 'lance', specialName: 'Star Lance', verb: 'lance',
      blurb: 'Balanced and quick. The one to learn the fight with.',
      lines: ['Sword: a fast three-hit combo', 'Star Lance: it sticks where it hits. Special again to fly to it', 'A slash out of a dash becomes a thrust'],
      how: {
        attack: 'Sword: cut (10), cut (12), finisher (26). Hold to keep cutting.',
        aim: 'Up cuts overhead. Down in the air strikes below and bounces, giving back your jump and dash.',
        dash: 'Attack straight out of a dash for a thrust: 40% more damage and reach.',
        special: 'Star Lance: a piercing lance for 42. It stays where it hits for 7 seconds. Special again flies you to it through attacks, free, for 10 and 5 more for each cut you landed on that foe (35 at five). Dash during the throw to send it at once.',
        ult: 'Thousand Stars: eight cuts of 20, then one of 80.',
      },
    },
    {
      id: 'aster', name: 'Aster', title: 'The Starmaul', col: '140,245,185', hot: '232,255,240', css: '#8cf5b9',
      cloak: ['#1f4a3a', '#08160f'], build: 1.24, scarf: 6, scarfW: 1.7,
      hp: 1, run: 300, air: 1, weapon: 'maul', reach: 1.28, thick: 1.55, poise: 1.35, chain: 2, heavy: true, accel: 0.74,
      combo: [
        // (v2.4c: 20, 20, 40 before; she cleared the most fights and killed fastest of the four)
        { dmg: 18, cd: 0.44, dur: 0.36, wind: 0.08, act: 0.14 }, // the sweep
        { dmg: 18, cd: 0.44, dur: 0.36, wind: 0.08, act: 0.14 },
        { dmg: 34, cd: 0.66, dur: 0.5, wind: 0.16, act: 0.16 },  // the smash (v3.1l: 36; asked "aster is a bit strong too")
      ],
      down: 15, special: 'starfall', specialName: 'Starfall', verb: 'starfall',
      blurb: 'Slow, heavy and hard to kill. Every swing counts.',
      lines: ['Maul: a wide sweep, then a smash you can hold to charge', 'Starfall: a blast around you. It spends the maul\u2019s Heat to hit harder', 'One more health; she cannot be knocked back while charging'],
      how: {
        attack: 'Maul: sweep (18), then smash (34). Hold the smash to charge it to 61 with a floor wave (18); nothing knocks you back while you charge.',
        aim: 'Up swings overhead. Down in the air strikes below and bounces.',
        dash: 'Slower to start and stop. A sweep straight out of a dash hits 40% harder.',
        special: 'Starfall: a blast of 42 at your feet. In the air you plunge first, through attacks. It spends the maul\u2019s Heat: 10% more damage for each (67 at six), and at six it staggers hard. Heat: 1 for a blow landed, 3 for a full charge, 2 for a blow taken while charging.',
        ult: 'Worldbreaker: crash down for 250 and split the floor.',
      },
    },
    {
      id: 'lune', name: 'Lune', title: 'The Moonbow', col: '214,170,255', hot: '246,236,255', css: '#d6aaff',
      cloak: ['#3c2a5e', '#120a20'], build: 0.88, scarf: 14, scarfW: 0.7,
      hp: -2, run: 352, air: 2, weapon: 'bow', // (v2.4c: two less health, for more damage: was -1 with arrows of 4, 5, 10)
      reach: 1, thick: 1, poise: 0.7,
      combo: [
        { dmg: 6, cd: 0.28, wind: 0.03 }, // (v3.4i: 5, 6, 13; asked: "maybe bump up lune damage slightly")
        { dmg: 6, cd: 0.28, wind: 0.03 },
        { dmg: 14, cd: 0.56, wind: 0.1 },
      ],
      down: 4, special: 'burst', specialName: 'Moon Burst', verb: 'burst', // (v3.1f: was the Moon Volley, a fan of five arrows)
      blurb: 'Fragile and nimble. Fights from range, hits hardest up close.',
      lines: ['Moonbow: arrows in any direction, strongest up close and weaker at long range; she slows while firing', 'Arrows that hit stay in the foe. Moon Burst sets them all off', 'Triple jump; firing downward in the air lifts you; two less health'],
      how: {
        attack: 'Moonbow: two arrows (6 each), then a piercing arrow (14). Up to 60% stronger up close, weaker far off.',
        aim: 'Fires at the mouse or the way you hold. Firing down in the air lifts you.',
        dash: 'Three jumps instead of two, but two less health.',
        special: 'Moon Burst: every arrow stuck in the foe bursts, 6 each (12 for a piercing one), and you spring back. Up to 12 stay in, for 6 seconds. Not spent if none are in.',
        ult: 'Moonfall: an arrow for 26, fourteen moonbeams for 11, then a cut for 70.',
      },
    },
    {
      id: 'eos', name: 'Eos', title: 'The Sheathed Dawn', col: '255,146,172', hot: '255,238,242', css: '#ff92ac',
      cloak: ['#5e2238', '#200a12'], build: 0.98, scarf: 10, scarfW: 0.8,
      hp: 0, run: 338, air: 1, weapon: 'blade', draw: true, reach: 1.12, thick: 1.1, poise: 1.1,
      // only the string of presses uses these; the draw is in G.PLAYER (DRAW_DMG, SHEATH_COMBOS and the rest)
      // (v2.1b: a string of three, from three flicks of 11 every 0.36 s)
      combo: [
        { dmg: 10, cd: 0.27, dur: 0.22, wind: 0.04, act: 0.1 },  // out of the sheath, rising (v3.1i: 11, 13, 27; he killed a sixth faster than the others)
        { dmg: 12, cd: 0.29, dur: 0.24, wind: 0.05, act: 0.1 },  // back across, falling
        { dmg: 25, cd: 0.5, dur: 0.36, wind: 0.08, act: 0.14 },  // the finisher, wide, stepping in
      ],
      down: 11, special: 'guard', specialName: 'Still Point', verb: 'guard',
      blurb: 'Patient and exact. One cut, when it counts.',
      lines: ['Notched blade: every cut that lands notches the sheath, up to six', 'Hold attack for three chimes and let go to draw through the foe. Let go on the third chime for a True Draw', 'Still Point: turn a blow. If the foe struck with its body, he cuts through it'],
      how: {
        attack: 'Notched blade: cut (10), cut (12), finisher (25). Every cut that lands notches the sheath, up to six (all six, it glows gold). Hold attack for three chimes and let go to draw: he blinks through the foe for 20, and 10 more for every notch it spends (80 at six). Let go right on the third chime for a True Draw: 30% more, and it passes through attacks. A True Draw that carries him through a blow and cuts the foe is a Maelstrom: it lands as a riposte, for double.',
        aim: 'The draw goes where you aim. Down in the air strikes below and bounces.',
        dash: 'A dash does not end a charge. Only a True Draw passes through attacks.',
        special: 'Still Point: brace for two thirds of a second. A blow that lands is turned and fills the sheath. If the foe struck with its own body, he cuts through it for 14. Brace just as it lands: the cut deals 40 and stops the foe mid-move. If nothing lands, half the Starlight comes back.',
        ult: 'Horizon: one cut across the whole arena for 250.',
      },
    },
  ];
  // (v3.0e) Each hero's second weapon, unlocked by beating Sol with them and taken from the weapon rack in
  // the yard. A form is laid over the hero: the weapon, its string of attacks, the special and the words.
  // Each new weapon moves like one the game already has (wk in player.js: the twin blades, the gauntlets
  // and the greatsword swing like the sword, the yumi has its own draw), and is drawn as itself.
  G.FORMS = {
    vesper: { formName: 'Twin Blades', weapon: 'twin', reach: 0.92, special: 'cross', specialName: 'Crossing Stars', verb: 'cross', down: 9,
      combo: [{ dmg: 7, cd: 0.2, dur: 0.2, wind: 0.04, act: 0.09 }, { dmg: 8, cd: 0.21, dur: 0.2, wind: 0.04, act: 0.09 }, { dmg: 20, cd: 0.42, dur: 0.34, wind: 0.08, act: 0.14 }],
      blurb: 'Two short swords. Faster cuts, and light thrown in an X.',
      lines: ['Twin blades: cut a foe from both sides to leave X marks on it', 'Crossing Stars: two crescents. If one lands, every X goes off', 'A slash out of a dash becomes a thrust'],
      how: { attack: 'Twin blades: cut (7), cut (8), crossed finisher (20). A cut from the foe’s left and one from its right within 4 seconds make an X, up to three. They last 8 seconds after your last cut.', special: 'Crossing Stars: two crescents for 24 each. If one lands, every X goes off for 16. Three X marks do 20 more. If both miss, you keep them.' } },
    aster: { formName: 'Star Gauntlets', weapon: 'gauntlet', heavy: false, chain: 3, reach: 0.82, thick: 1.25, accel: 0.9, run: 312, special: 'fist', specialName: 'Meteor Fist', verb: 'fist', down: 16,
      combo: [{ dmg: 10, cd: 0.22, dur: 0.2, wind: 0.04, act: 0.09 }, { dmg: 10, cd: 0.24, dur: 0.22, wind: 0.05, act: 0.09 }, { dmg: 26, cd: 0.48, dur: 0.36, wind: 0.1, act: 0.14 }], // (v3.4d: a second weapon should do about 10% more than the first)
      blurb: 'Two great fists. Close, fast and hard-hitting.',
      lines: ['Gauntlets: your last three punches to land light up: forward, up or down', 'Meteor Fist: changes with the three that are lit', 'One more health, and lighter on her feet than with the maul'],
      how: { attack: 'Gauntlets: jab (10), cross (10), haymaker (26). Your last three punches to land light up (forward, up or down) for 7 seconds. Punch down in the air.', dash: 'A punch straight out of a dash hits 40% harder.', special: 'Meteor Fist: a burst for 56. With three punches lit, mostly forward: a lunge (86). Mostly up: a rising uppercut (86). Mostly down: a slam (86). One of each: all three in a row (40, 40, 80).' } },
    lune: { formName: 'Moon Yumi', weapon: 'yumi', special: 'moonlit', specialName: 'Moonlit Arrow', verb: 'moonlit',
      combo: [{ dmg: 9, cd: 0.4, wind: 0.2 }, { dmg: 19, cd: 0.4, wind: 0.5 }, { dmg: 32, cd: 0.5, wind: 0.9 }], // (only Mirror Step's arrow and the Wardrobe use these: its numbers are KY_ in player.js)
      blurb: 'A bow taller than she is. Long draws, huge arrows, best from far away.',
      lines: ['Yumi: hold to draw. Longer draws fire bigger arrows, which bore through the foe', 'Stronger from further away', 'Moonlit Arrow: enchants the next drawn arrow', 'Triple jump; firing downward in the air lifts you; two less health'],
      how: { attack: 'Yumi: hold to draw, let go to fire. You cannot walk or jump while drawing. A drawn arrow hits again and again while it passes through the foe. Longer draws and more distance do more damage. A tap fires a weak arrow (9).', dash: 'While you draw, a dash on the ground is a longer roll. Dashing or rolling keeps your draw; being hit loses it. Three jumps, but two less health.', special: 'Moonlit Arrow: your next drawn arrow is bigger, does 25% more damage and hits up to five more times inside the foe.' } },
    eos: { formName: 'Dawn Greatsword', weapon: 'greatsword', draw: false, reach: 1.3, thick: 1.35, down: 28, special: 'reckon', specialName: 'Reckoning', verb: 'reckon',
      combo: [{ dmg: 40, cd: 0.78, dur: 0.62, wind: 0.28, act: 0.14 }, { dmg: 43, cd: 0.8, dur: 0.64, wind: 0.28, act: 0.14 }, { dmg: 93, cd: 1.1, dur: 0.86, wind: 0.4, act: 0.16 }],
      blurb: 'A sword as tall as he is. Slow, heavy swings that hits do not stop.',
      lines: ['Greatsword: slow swings. Taking a hit as you wind one up cracks the sword instead', 'Up to two hits are held, and all are due in 6 seconds', 'Reckoning: land it and you owe nothing. Miss and you pay at once'],
      how: { attack: 'Greatsword: chop (40), sweep (43), rising cut (93). A hit during a wind-up does not stop the swing. It cracks the sword instead, up to two. You lose all that health 6 seconds after the first crack, and it can kill.', aim: 'Up cuts overhead. Down in the air chops below and bounces.', dash: 'You can dash out of a wind-up, but not once the blade moves.', special: 'Reckoning: a great chop for 55, and 55 more for each crack. If it lands on the foe, you owe nothing. If it misses, you pay at once. Stopped before the blade moves, it costs nothing.' } },
  };
  const heroById = {};
  for (const h of G.HEROES) heroById[h.id] = h;
  // (v3.5i) a run won with them on Standard or Merciless, whoever it ended in (asked: "standard or merciless"; Gentle no
  // longer does). Kept in 'forms'. The first time it is read, whoever had it before (Sol beaten, or Oren: v3.3d) keeps it.
  G.formsRec = () => {
    if (G.formsMemo) return G.formsMemo;
    let f = G.store.load('forms', null);
    if (!f) { f = {}; const sol = G.store.load('sol', {}) || {}; for (const h of G.HEROES) if (sol[h.id] || G.skins.won(h.id)) f[h.id] = true; G.store.save('forms', f); }
    return (G.formsMemo = f);
  };
  G.formOpen = (id) => !!G.formsRec()[id];
  G.formOn = (id) => !!(G.settings.form || {})[id] && G.formOpen(id) && !!G.FORMS[id];
  const formCache = {};
  G.formed = (h) => (h && G.formOn(h.id) ? formCache[h.id] || (formCache[h.id] = Object.assign({}, h, G.FORMS[h.id], { form: true, how: Object.assign({}, h.how, G.FORMS[h.id].how) })) : h);
  G.hero = () => { const h = G.formed(heroById[R.hero] || G.HEROES[0]); return G.costumed ? G.costumed(h) : h; }; // (v2.8a: as worn, costumes.js; v3.0e: in the form chosen)

  // ------------------------------------------------------------------ relics (one, chosen before the first trial)
  // Each one awakens on the road after trials II, IV and VI (relics.js, which also holds what they do).
  G.RELICS = [
    { id: 'chalice', name: 'Ember Chalice', desc: 'Mending restores 2 health instead of 1.' },
    { id: 'shard', name: 'Comet Shard', desc: 'Finishers deal 50% more damage.' },
    { id: 'moons', name: 'Twin Moons', desc: 'One more Starlight segment, and every trial starts with Starlight full.' },
    { id: 'crown', name: 'Thorn Crown', desc: 'All damage +15%, but 2 less health.' },
    { id: 'ward', name: 'Wardstone', desc: 'The first hit you take in each phase of a fight is blocked.' },
    { id: 'cloak', name: 'Feather Cloak', desc: 'One more jump in the air, and you move 12% faster.' },
    { id: 'storm', name: 'Stormcaller', desc: 'Every fifth hit calls lightning onto the target for 30 damage.' },
    { id: 'phoenix', name: 'Phoenix Feather', desc: 'Once per run, a killing blow leaves you on 3 health instead.' },
    { id: 'sunstone', name: 'Sunstone', desc: 'The stagger bar fills 40% faster, and each stagger lasts 1.5 seconds longer.' },
    // (v2.6a) relics that change how a fight is played rather than how hard you hit
    { id: 'hourglass', name: 'Still Hourglass', desc: 'A perfect dodge slows the foe, and all it has thrown, to half speed for 0.6 seconds.' },
    { id: 'anvil', name: 'Anvil Heart', desc: 'Blows no longer knock you back or break the attack you are making.' },
    { id: 'sun', name: 'Rising Sun', desc: 'Every blow you land adds 1% to everything you do, up to 30% a fight. Being struck loses it all.' },
    { id: 'quicksilver', name: 'Quicksilver', desc: 'Dashes recover twice as fast, each paid for with an eighth of a segment of Starlight (with none, as before).' },
    { id: 'lantern', name: 'Lantern of Hours', desc: 'In a fight, Starlight fills by itself: a segment every 10 seconds.' },
  ];
  const relicById = {};
  for (const r of G.RELICS) relicById[r.id] = r;
  G.relicDef = (id) => relicById[id] || G.RELICS.find((r) => r.id === id); // trophies are added later, in meta.js
  // the run's relic, and any won from a corrupted portal (see below)
  G.relic = (id) => R.relic === id || (R.extraRelics || []).includes(id);

  // ------------------------------------------------------------------ boons (one after each victory)
  // max is how many times a boon can be taken in one run; heroes limits a boon to some heroes.
  G.BOONS = [
    { id: 'wind', name: 'Third Wind', tag: 'Movement', max: 2, desc: 'One more jump in the air.' },
    { id: 'twin', name: 'Twin Dash', tag: 'Movement', max: 1, desc: 'A second dash before landing, and dashes recover 30% faster.' },
    { id: 'comet', name: 'Comet Step', tag: 'Movement', max: 2, desc: 'Dashing through a boss cuts it for 24 damage.' },
    { id: 'reach', name: 'Long Reach', tag: 'Weapon', max: 2, desc: 'Weapon reach +30%.' },
    { id: 'keen', name: 'Keen Edge', tag: 'Weapon', max: 3, desc: 'Weapon damage +25%.' },
    { id: 'quick', name: 'Quick Hands', tag: 'Weapon', max: 2, desc: 'Attack 18% faster.' },
    { id: 'crescent', name: 'Crescent', tag: 'Weapon', max: 1, desc: 'Each finisher also throws a wave of light.' },
    { id: 'vein', name: 'Bright Vein', tag: 'Starlight', max: 2, desc: 'Starlight fills 40% faster.' },
    { id: 'fourth', name: 'Fourth Star', tag: 'Starlight', max: 2, desc: 'One more Starlight segment.' },
    { id: 'split', name: 'Split Lance', tag: 'Starlight', max: 1, heroes: ['vesper'], desc: 'The Star Lance fires three at once, each at 60% strength.' },
    { id: 'aftershock', name: 'Aftershock', tag: 'Starlight', max: 1, heroes: ['aster'], desc: 'Starfall strikes a second time at half strength.' },
    { id: 'second', name: 'Second Light', tag: 'Starlight', max: 1, heroes: ['eos'], desc: 'A blow turned by Still Point is answered with a crescent of light across the arena, for 40.' },
    { id: 'quiver', name: 'Full Quiver', tag: 'Starlight', max: 1, heroes: ['lune'], desc: 'Up to 20 arrows stay in the foe, not 12, and twice as long.' },
    { id: 'swift', name: 'Swift Mend', tag: 'Starlight', max: 1, desc: 'Mending takes half as long.' },
    { id: 'mirror', name: 'Mirror Step', tag: 'Starlight', max: 1, heroes: ['vesper', 'lune'], desc: 'A perfect dodge fires a free shot at the boss.' },
    { id: 'heart', name: 'Steady Heart', tag: 'Survival', max: 3, desc: 'One more health.' },
    { id: 'dawn', name: 'Second Dawn', tag: 'Survival', max: 1, desc: 'Once per trial, a killing blow leaves you on 1 health.' },
    { id: 'glass', name: 'Glass Star', tag: 'Risk', max: 1, desc: 'All damage +25%, but one less health.' }, // (v2.9g: +35%)
    // signature boons (v2.2a): two for each hero that change how they play (player.js, "signature boons")
    { id: 'pinlance', name: 'Pinning Lance', tag: 'Signature', max: 1, heroes: ['vesper'], desc: 'When you fly to your Star Lance it bursts for 40 at everything near it.' },
    { id: 'stars', name: 'Constellation', tag: 'Signature', max: 1, heroes: ['vesper'], desc: 'Each finisher that lands sets a star on the foe. The third links them and bursts for 60.' },
    { id: 'fault', name: 'Fault Line', tag: 'Signature', max: 1, heroes: ['aster'], desc: 'A fully charged smash cracks the floor, and a second later the crack erupts for 45.' },
    { id: 'unbroken', name: 'Unbroken', tag: 'Signature', max: 1, heroes: ['aster'], desc: 'A blow taken while you charge the smash fills the charge at once, and the smash comes.' },
    { id: 'splitarrow', name: 'Splitting Arrow', tag: 'Signature', max: 1, heroes: ['lune'], desc: 'The heavy arrow splits into three where it first strikes.' },
    { id: 'glide', name: 'Moonglide', tag: 'Signature', max: 1, heroes: ['lune'], desc: 'Hold the attack in the air and you fall slowly while you fire.' },
    { id: 'drift', name: 'Drifting Step', tag: 'Signature', max: 1, heroes: ['lune'], desc: 'You can walk slowly while you draw the yumi.' }, // (v3.4a)
    { id: 'steady', name: 'Steady Draw', tag: 'Signature', max: 1, heroes: ['lune'], desc: 'The yumi draws 30% faster.' }, // (v3.5k)
    // (v3.0d) each hero's own boon, from Ascension +4 beaten with them
    { id: 'twinstar', name: 'Twin Stars', tag: 'Signature', max: 1, heroes: ['vesper'], asc: 4, desc: 'A second Star Lance trails the first, at half strength.' },
    { id: 'starborn', name: 'Starborn', tag: 'Signature', max: 1, heroes: ['aster'], asc: 4, desc: 'Starfall reaches 30% further, and one that strikes gives back half a segment of Starlight.' },
    { id: 'harvest', name: 'Harvest Moon', tag: 'Signature', max: 1, heroes: ['lune'], asc: 4, desc: 'Every third Moon Burst costs no Starlight.' },
    { id: 'patient', name: 'Patient Blade', tag: 'Signature', max: 1, heroes: ['eos'], asc: 4, desc: 'Still Point braces half again as long.' },
    { id: 'hanging', name: 'Hanging Cut', tag: 'Signature', max: 1, heroes: ['eos'], desc: 'The cut of a draw hangs in the air, and a second later cuts again for half.' },
    { id: 'secondsun', name: 'Second Sun', tag: 'Signature', max: 1, heroes: ['eos'], desc: 'A full draw leaves three notches on the sheath.' },
    // (v3.4e) boons for changing weapon (asked: "weapon switching encouraging boons", only once the second weapon is
    // unlocked: sw, G.boonOpen). Never more than one in an offering. The mechanics are by P.swapForm in player.js. A
    // ready switch: one made after landing a finisher, special or full draw with the weapon in hand.
    { id: 'swopen', name: 'Opening Blow', tag: 'Switch', max: 1, sw: true, desc: 'Land a finisher, special or full draw, then switch weapons: your next hit deals 20 more.' },
    { id: 'swhand', name: 'Handover', tag: 'Switch', max: 1, sw: true, desc: 'Land a finisher, special or full draw, then switch with a full build-up: a special within 4 seconds deals 60% more. Once every 8 seconds.' },
    { id: 'swduet', name: 'Duet', tag: 'Switch', max: 1, sw: true, desc: 'A finisher or special with one weapon, then one with the other within 6 seconds, strikes for 30 more.' },
    { id: 'swquick', name: 'Quick Change', tag: 'Switch', max: 1, sw: true, desc: 'Once a swing lands, you can switch weapons without finishing it.' },
    { id: 'swtrade', name: 'Trade Wind', tag: 'Switch', max: 1, sw: true, desc: 'Land a finisher, special or full draw, then switch weapons: gain a quarter of a segment of Starlight.' },
    { id: 'swlong', name: 'Long Memory', tag: 'Switch', max: 1, sw: true, desc: 'What a weapon has built up lasts 16 seconds after you switch, not 8.' },
    { id: 'swcross', name: 'Crossed Stars', tag: 'Signature', max: 1, sw: true, heroes: ['vesper'], desc: 'Your Star Lance and X marks stay when you switch. Flying to the lance sets off every X.' },
    { id: 'swforge', name: 'Forge Fists', tag: 'Signature', max: 1, sw: true, heroes: ['aster'], desc: 'Meteor Fist with three punches lit heats the maul fully. The Starfall that uses that heat gives back a segment of Starlight.' },
    { id: 'swthread', name: 'Moonthread', tag: 'Signature', max: 1, sw: true, heroes: ['lune'], desc: 'Arrows stay in the foe when you switch. A full draw of the yumi bursts them all, for three times the damage.' },
    { id: 'deepq', name: 'Deep Quiver', tag: 'Signature', max: 1, sw: true, heroes: ['lune'], desc: 'The yumi draws 20% faster. With the bow, 4 more arrows stay in the foe.' }, // (v3.5k)
    { id: 'swsteel', name: 'Paid in Steel', tag: 'Signature', max: 1, sw: true, heroes: ['eos'], desc: 'Each crack Reckoning clears becomes two notches on the sheath.' },
  ];
  // Sets (v2.3a): four kinds of boon, each leaving its own mark on the foe. A set boon fits one of five
  // slots (Strike, Special, Dash, Mend, and since v2.6c Jump), one boon to a slot: a new one for a full slot replaces the
  // old. Three of one set opens its crown, a move of its own on the crown key, charged by the set's
  // mark doing its work (the mechanics are in sets.js).
  G.SETS = {
    ember: { name: 'Ember', col: '255,132,64', css: '#ff8440', crown: 'Pyre',
      rule: 'Embers burn the foe, five at most, and die down unless more are set.',
      crownDesc: 'Tear every ember off the foe at once, each bursting for 20. Then your weapon burns for six seconds, and every blow sets an ember.' },
    storm: { name: 'Storm', col: '255,236,140', css: '#ffec8c', crown: 'Thunderstep',
      rule: 'Static builds on the foe. At ten, a bolt strikes it for 24.',
      crownDesc: 'Streak through the foe as lightning for 24, untouchable as you pass. Press again to streak back, up to three times within two seconds.' },
    tide: { name: 'Tide', col: '80,214,204', css: '#50d6cc', crown: 'Undertow',
      rule: 'A soaked foe moves and strikes slower, 6% for each layer, three at most. Soaking lasts four seconds.',
      crownDesc: 'A wave knocks the foe off its feet: it is staggered at once, and everything it has thrown is washed away.' },
    gloam: { name: 'Gloam', col: '168,120,240', css: '#a878f0', crown: 'Nightfall',
      rule: 'A dark ring marks the foe. Your next finisher or special deals double and spends it; it returns four seconds later.',
      crownDesc: 'The arena goes dark for three seconds. Every blow you land in the dark lands again when the light returns.' },
  };
  G.SET_IDS = ['ember', 'storm', 'tide', 'gloam'];
  // (v2.6c) a fifth slot, Jump: three boons of one set and two of another make a crown and a duo
  // (v3.4g) and a sixth, Switch, for a hero whose second weapon is unlocked (sw: true): three and three make two crowns
  G.SLOTS = ['strike', 'special', 'dash', 'mend', 'jump', 'switch'];
  G.SLOT_NAMES = { strike: 'Strike', special: 'Special', dash: 'Dash', mend: 'Mend', jump: 'Jump', switch: 'Switch' };
  for (const b of [
    { id: 'emstrike', set: 'ember', slot: 'strike', name: 'Searing Edge', desc: 'Finishers set two embers on the foe.' },
    { id: 'emspecial', set: 'ember', slot: 'special', name: 'Kindled Star', desc: 'Your special sets three embers on the foe.' },
    { id: 'emdash', set: 'ember', slot: 'dash', name: 'Ashen Trail', desc: 'A dash along the ground leaves fire on the floor. A foe that touches it catches an ember.' },
    { id: 'emmend', set: 'ember', slot: 'mend', name: 'Hearthwave', desc: 'Mending sends out a wave of heat: a foe close by catches three embers.' },
    { id: 'emjump', set: 'ember', slot: 'jump', name: 'Cinderfall', desc: 'Landing from a jump scatters cinders: a foe close by catches two embers.' },
    { id: 'emswitch', set: 'ember', slot: 'switch', sw: true, name: 'Passing Flame', desc: 'Land a finisher, special or full draw, then switch weapons: set two embers on the foe.' },
    { id: 'ststrike', set: 'storm', slot: 'strike', name: 'Charged Edge', desc: 'Every blow of your weapon builds static on the foe, and a finisher builds two.' },
    { id: 'stspecial', set: 'storm', slot: 'special', name: 'Thunderhead', desc: 'Your special leaves a storm cloud over the foe. It strikes four times for 10, each building two static.' },
    { id: 'stdash', set: 'storm', slot: 'dash', name: 'Lightning Step', desc: 'A perfect dodge calls a bolt down on the foe for 24.' },
    { id: 'stmend', set: 'storm', slot: 'mend', name: 'Quickening', desc: 'Mending takes 30% less time, and when it ends a bolt strikes the foe for 24.' },
    { id: 'stjump', set: 'storm', slot: 'jump', name: 'Skybreak', desc: 'A jump in the air sends lightning straight down: a foe below you takes 24, and static builds by two.' },
    { id: 'stswitch', set: 'storm', slot: 'switch', sw: true, name: 'Crosscurrent', desc: 'Land a finisher, special or full draw, then switch weapons: a bolt strikes the foe for 24.' },
    { id: 'tdstrike', set: 'tide', slot: 'strike', name: 'Undercurrent', desc: 'Finishers soak the foe.' },
    { id: 'tdspecial', set: 'tide', slot: 'special', name: 'Breaking Wave', desc: 'Your special soaks the foe twice, and washes away what it has thrown near you.' },
    { id: 'tddash', set: 'tide', slot: 'dash', name: 'Slack Water', desc: 'A perfect dodge soaks the foe, and the attack you slipped runs at half speed for a second.' },
    { id: 'tdmend', set: 'tide', slot: 'mend', name: 'Tidewall', desc: 'Mending raises a wall of water around you that turns the next blow aside.' },
    { id: 'tdjump', set: 'tide', slot: 'jump', name: 'Splashdown', desc: 'Landing from a jump throws up a splash: a foe close by is soaked.' },
    { id: 'tdswitch', set: 'tide', slot: 'switch', sw: true, name: 'Turning Tide', desc: 'Land a finisher, special or full draw, then switch weapons: soak the foe twice.' },
    { id: 'glswitch', set: 'gloam', slot: 'switch', sw: true, name: 'Second Shadow', desc: 'Land a finisher, special or full draw, then switch weapons: the dark mark returns at once.' },
    { id: 'glstrike', set: 'gloam', slot: 'strike', name: 'Nightblade', desc: 'A finisher that spends the mark gives back a third of a segment of Starlight.' },
    { id: 'glspecial', set: 'gloam', slot: 'special', name: 'Shadow Star', desc: 'Your special hits 30% harder and marks the foe at once.' },
    { id: 'gldash', set: 'gloam', slot: 'dash', name: 'Umbral Step', desc: 'A perfect dodge marks the foe at once, and its Riposte waits twice as long.' },
    { id: 'glmend', set: 'gloam', slot: 'mend', name: 'Fade', desc: 'When mending ends you fade for a second and a half, and blows pass through you.' },
    { id: 'gljump', set: 'gloam', slot: 'jump', name: 'Nightglide', desc: 'In the air, the dark mark is spent for triple, not double.' },
  ]) { b.tag = G.SETS[b.set].name; b.max = 1; G.BOONS.push(b); }
  // Pairs: a boon only offered once you hold both of the boons it joins. When one is open to you it
  // takes the place of one of the cards on half the offers, and a card that would open one says so.
  G.PAIRS = [
    { id: 'shooting', name: 'Shooting Star', of: ['twin', 'comet'], desc: 'Comet Step cuts twice as hard, and every cut gives you your dashes back.' },
    { id: 'tidecut', name: 'Tidecutter', of: ['crescent', 'reach'], desc: 'Crescent waves fly twice as far and hit twice as hard.' },
    { id: 'well', name: 'Wellspring', of: ['vein', 'fourth'], desc: 'A perfect dodge fills a whole segment of Starlight.' },
    { id: 'emberward', name: 'Ember Ward', of: ['swift', 'heart'], desc: 'Mending also wards you: the next blow within 4 seconds is turned aside.' },
    { id: 'dying', name: 'Dying Light', of: ['dawn', 'glass'], desc: 'When Second Dawn saves you, the boss is thrown down at once.' },
    { id: 'dayedge', name: 'Edge of Day', of: ['keen', 'quick'], desc: 'Finishers deal 60% more.' },
  ];
  for (const p of G.PAIRS) { p.tag = 'Pair'; p.max = 1; p.pair = true; }
  // Duos (v2.6c): what two sets do together. Not taken from the road: a duo is simply on while two
  // boons of each of its sets sit in their slots (2 + 2, 3 + 2 or 2 + 2 + 1), and off again if a swap
  // breaks that. Six slots (v3.4g) allow two crowns and their duo (3 + 3), or three duos (2 + 2 + 2).
  // The mechanics are in sets.js, which asks G.boon(id) like any boon.
  G.DUOS = [
    { id: 'heat', name: 'Heat Lightning', of: ['ember', 'storm'], desc: 'Every bolt sets three embers and hits a burning foe 30% harder; static builds twice as fast on it.' }, // (v2.9g: two embers, no extra damage)
    { id: 'scald', name: 'Scald', of: ['ember', 'tide'], desc: 'On a soaked foe, embers burn as steam for double, and do not die down while it stays soaked.' },
    { id: 'blackflame', name: 'Black Flame', of: ['ember', 'gloam'], desc: 'Spending the dark mark makes every ember on the foe burst for 12, and they burn on.' },
    { id: 'conductor', name: 'Conductor', of: ['storm', 'tide'], desc: 'A bolt on a soaked foe strikes twice, and every blow on it builds one static for each layer of soak.' },
    { id: 'nightthunder', name: 'Night Thunder', of: ['storm', 'gloam'], desc: 'Bolts can spend the dark mark too, for double, and the mark comes back in 2 seconds, not 4.' },
    { id: 'abyss', name: 'Abyss', of: ['tide', 'gloam'], desc: 'Spending the dark mark on a foe soaked three deep fills a quarter of its stagger bar.' },
  ];
  for (const d of G.DUOS) { d.tag = 'Duo'; d.max = 1; d.duo = true; }
  // Corrupted boons: far stronger than the others, each with a drawback (its bane) that the Cleansing
  // Fountain can purge. Each is a twisted form of an ordinary boon (`from`), and on the road it first
  // stands on its plinth looking like that boon, then turns as you come near (rest.js). The
  // Fountain is at the crossroads; it costs Sunshards (rest.js, R.cleanse). From the second offer of
  // a run, now and then one takes a card's place. The banes are worked in player.js and hexes.js.
  G.CURSED = [
    { id: 'bloodedge', from: 'keen', name: 'Bloodied Edge', desc: 'Weapon damage +60%.', bane: 'Every blow you take costs one more health.' },
    { id: 'hollow', from: 'heart', name: 'Hollow Crown', desc: 'Three more health.', bane: 'You cannot mend.' },
    { id: 'voidstep', from: 'twin', name: 'Void Step', desc: 'Dashes recover twice as fast, and a dash through the boss cuts it for 40.', bane: 'Where a dash begins, the floor scars, and bursts a moment later.' },
    { id: 'starving', from: 'vein', name: 'Starving Star', desc: 'Starlight fills twice as fast.', bane: 'Land no blow for three seconds and your Starlight starts to drain.' },
    { id: 'whisper', from: 'reach', name: 'Whispering Dark', desc: 'Everything you do deals 30% more.', bane: 'Now and then the void marks the ground where you stand, and bursts.' },
    { id: 'borrowed', from: 'dawn', name: 'Borrowed Time', desc: 'Once per trial, a killing blow leaves you on 2 health and throws the boss down.', bane: 'After two minutes in a fight, the void takes a health every eight seconds (never the last).' },
    { id: 'feral', from: 'quick', name: 'Feral Rhythm', desc: 'Attack 35% faster.', bane: 'A blow you take empties your Starlight.' },
    { id: 'ravenous', from: 'swift', name: 'Ravenous Light', desc: 'Every twelfth blow you land mends one health.', bane: 'Each blow you take gives the boss back 4% of its health.' },
  ];
  for (const b of G.CURSED) { b.tag = 'Corrupted'; b.max = 1; b.cursed = true; }
  const boonById = {};
  for (const b of G.BOONS.concat(G.PAIRS, G.CURSED, G.DUOS)) boonById[b.id] = b;
  const duoById = {};
  for (const d of G.DUOS) duoById[d.id] = d;
  G.boonDef = (id) => boonById[id];
  // (v3.2f) what a boon's number is now and what taking it makes it, for its card (asked: "what changed is good").
  // Only the boons whose effect is one plain number.
  const pct = (per) => (n) => ['+' + per * n + '%', '+' + per * (n + 1) + '%'];
  const DELTA = {
    keen: [() => G.T('Weapon damage'), pct(25)], reach: [() => G.T('Reach'), pct(30)], quick: [() => G.T('Attack speed'), pct(18)],
    vein: [() => G.T('Starlight gain'), pct(40)], glass: [() => G.T('All damage'), pct(25)],
    comet: [() => G.T('Dash cut'), (n) => [24 * n, 24 * (n + 1)]],
    heart: [() => G.T('Health'), () => [G.player.maxHp, G.player.maxHp + 1]],
    fourth: [() => G.T('Starlight segments'), () => [G.player.segs, G.player.segs + 1]],
    wind: [() => G.T('Air jumps'), (n) => { const base = G.hero().air + (G.relic('cloak') ? 1 : 0) + n; return [base, base + 1]; }],
  };
  G.boonDelta = function (b) {
    const d = b && DELTA[b.id];
    if (!d || G.boon(b.id) >= b.max) return '';
    const v = d[1](G.boon(b.id));
    return G.T('{0}: {1} → {2}', d[0](), v[0], v[1]);
  };
  // the pairs a boon can lead to, and the ones open to you now
  G.pairsOf = (id) => G.PAIRS.filter((p) => p.of.includes(id));
  const openPairs = () => G.PAIRS.filter((p) => !G.boon(p.id) && p.of.every((id) => G.boon(id)));

  // How many of a boon the hero holds, and the damage multiplier that applies to everything.
  G.boon = (id) => R.boons[id] || (duoById[id] && duoById[id].of.every((s) => R.setCount(s) >= 2) ? 1 : 0); // (a duo is on while its sets are slotted)
  // a corrupted boon's drawback, while it is held and has not been cleansed
  G.bane = (id) => !!R.boons[id] && !(R.purged || []).includes(id);
  // Boons and relics, the Shrine's Whetstone, the Flow rank, and the two trophies that depend on the moment.
  G.dmgMult = () => (1 + 0.25 * G.boon('glass')) * (G.boon('whisper') ? 1.3 : 1)
    * (1 + 0.04 * G.up('edge')) * (1 + 0.03 * G.flow.rank)
    * G.relics.dmgK(); // every relic's share (Thorn Crown, the Shroud, the Oath, the Wraps...): relics.js

  G.roman = function (n) {
    const t = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let s = '';
    for (const [v, r] of t) while (n >= v) { s += r; n -= v; }
    return s;
  };

  R.reset = function () {
    R.solRetried = false; // (v3.3d: it was never cleared, so only the first run after the page loaded had its rise again)
    R.finalRoll = Math.random(); // (v3.3d) the hidden roll for who the run ends in (finals.js), saved with it
    R.trial = 1; R.boons = {}; R.order = []; R.offer = []; R.relic = null; R.relicOffer = []; R.phoenixUsed = false; R.phoenixN = 0;
    R.awake = 0; R.sun = 0; // the relics' awakening (0 to 3) and the Rising Sun's measure: relics.js
    R.omens = []; R.lastOmens = []; R.ult = 0;
    // (v2.6e) every run has one redraw of the offering (the standing stone; the Shrine's Second Thoughts
    // adds more); banishes (a boon struck from the run, its plinth drawn again) come only from the
    // Shrine's Banishment, which unlocks them
    R.rerolls = 1 + G.up('reroll'); R.banishes = G.up('banish'); R.banned = [];
    R.hero = heroById[G.settings.hero] ? G.settings.hero : 'vesper';
    R.foes = [];
    // the portals (rest.js): bosses beaten this run, the one being fought, whether it is corrupted,
    // the portals corrupted and waiting, those already cleansed, and the relics they paid
    R.beaten = []; R.current = null; R.corrupt = false; R.corrupted = []; R.cleansed = []; R.extraRelics = [];
    R.corruptMiss = 0; // (v3.5f) forks in a row with no corrupted way
    R.offerKind = 'boon';
    R.purged = []; R.cleanses = 0; // corrupted boons cleansed at the fountain, and how often it has been used
    // who was met on the road last (rest.js), boons tempered by the smith, and an omen pledged at the altar
    R.lastEvent = null; R.tempers = 0; R.pledge = false;
    // (v3.2a) the fork on the road in hand (rest.js): the two ways offered, the one taken, the bosses it showed;
    // and the way taken after each trial, for the map
    R.fork = null; R.ways = [];
    // (v3.2c) a wager made at the Wager Stone (the trial it is on), how it came out, and whether the boss
    // being fought was roused (its portal said so: it fights its own way, and pays more)
    R.wager = 0; R.wagerRes = null; R.roused = false;
    R.aspect = null; // (v3.2f) the aspect of the boss being fought (aspects.js); each revealed portal's is kept on the fork
    R.champMet = false; R.champFight = false; R.champUlt = 0; // the Champion's doorway: met this run, being fought, the meter before (champion.js, rest.js)
    R.crowns = {}; R.crownSel = null; R.swPicked = false; // (v3.4h) each crown's charge by its set, the crown chosen, and (v3.4g) whether the Switch offering has been made
    R.replaced = null; // the crowns' charge carries over like Dawnbreak; the set boon a take just pushed out
    // (v2.7a) what the run has dealt and taken, by source, for the recap on the result screens: the whole run,
    // and the fight in hand (game.js starts it afresh)
    R.stats = { dealt: {}, taken: {} }; R.fight = { dealt: {}, taken: {} };
    R.daily = null; R.dn = {}; // (v2.8a) the day of a daily trial, and how often each of its picks has been drawn
    // (v2.9k) Motes, the run's own currency, the two consumables held, the road merchant's stock, and
    // what was bought from it (motes.js)
    R.motes = 0; R.motesEarned = 0; R.items = G.ascBest(R.hero) >= 3 ? [null, null, null] : [null, null]; R.merch = null; R.mendsBought = 0; R.thorns = 0; R.bonusHp = 0; // (v3.0d: a third slot from Ascension +3)
    R.sum = { t: 0, hits: 0, perfect: 0, shards: 0 }; R.champWon = false; R.lastWarned = false; // (v3.0a) the run's totals, for the end screen
    if (typeof document !== 'undefined') document.documentElement.style.setProperty('--herocol', G.hero().css); // (a hero's own boons wear the hero's colour)
  };

  // (v2.7a) A run is saved as it goes (game.js): this is what it holds, as plain data. The offering and
  // the relics on offer are kept by id and looked up again; everything else is plain already.
  R.snapshot = function () {
    const out = {};
    for (const k of Object.keys(R)) {
      const v = R[k];
      if (typeof v === 'function') continue;
      if (k === 'offer') out.offer = (v || []).map((b) => ({ id: b.id, relic: !!b.relicReward }));
      else if (k === 'relicOffer') out.relicOffer = (v || []).map((r) => r.id);
      else if (k === 'replaced') out.replaced = v ? v.id : null;
      else out[k] = v;
    }
    return JSON.parse(JSON.stringify(out));
  };
  R.restore = function (s) {
    for (const k of Object.keys(s || {})) {
      if (k === 'offer') R.offer = s.offer.map((o) => (o.relic ? (G.relicDef(o.id) ? Object.assign({ tag: 'Relic', relicReward: true }, G.relicDef(o.id)) : null) : G.boonDef(o.id))).filter(Boolean);
      else if (k === 'relicOffer') R.relicOffer = s.relicOffer.map((id) => G.relicDef(id)).filter(Boolean);
      else if (k === 'replaced') R.replaced = s.replaced ? G.boonDef(s.replaced) || null : null;
      else R[k] = s[k];
    }
    // (v3.4h: a save from before there could be two crowns holds one charge, and whose it was)
    if (s && !s.crowns && s.crown > 0 && s.crownOf) R.crowns = { [s.crownOf]: s.crown };
    delete R.crown; delete R.crownOf;
    if (!R.crowns) R.crowns = {};
    // (a boon that no longer exists, from an older build, is dropped)
    R.order = (R.order || []).filter((id) => G.boonDef(id));
    for (const id of Object.keys(R.boons || {})) if (!G.boonDef(id)) delete R.boons[id];
    R.corruptMiss = (s && s.corruptMiss) || 0;
    if (!R.stats) R.stats = { dealt: {}, taken: {} };
    if (!R.fight) R.fight = { dealt: {}, taken: {} };
    if (!R.sum) R.sum = { t: 0, hits: 0, perfect: 0, shards: 0 };
  };
  // (v2.8a) The daily trial. Every pick a run makes (the first boss, each offering and redraw, the omens,
  // a corrupted portal, a road's meeting, a banish's replacement, the relic) is drawn from the day itself and
  // how many times that kind of pick has been drawn this run, so the same day and the same choices give the
  // same run on anyone's screen. Outside a daily trial nothing changes. (The fights are seeded too: game.js.)
  R.dayKey = function () { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  R.hashSeed = function (s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  R.seeded = function (tag, fn) {
    if (!R.daily) return fn();
    R.dn = R.dn || {};
    const n = R.dn[tag] = (R.dn[tag] || 0) + 1;
    const rng0 = G.rng, pick0 = G.pick, rand0 = Math.random;
    G.seed(R.hashSeed(R.daily + '|' + tag + '|' + n));
    const rr = G.rng;
    Math.random = rr; G.pick = (arr) => arr[(rr() * arr.length) | 0];
    try { return fn(); } finally { G.rng = rng0; G.pick = pick0; Math.random = rand0; }
  };

  // (v2.7a) Damage dealt, by where it came from, and blows taken, by the boss's attack: for the recap.
  R.source = (info) => (G.player.ulting ? 'Dawnbreak' : info.crown ? 'Crown' : info.src ? info.src : info.tick ? 'Embers' : info.set ? 'Set'
    : info.relic ? 'Relic' : info.flow ? 'Flow' : info.lance ? 'Special' : info.finisher ? 'Finishers' : 'Blows');
  R.tally = function (dmg, info) {
    if (G.practice || !(dmg > 0)) return;
    const k = R.source(info || {});
    for (const o of [R.stats.dealt, R.fight.dealt]) o[k] = (o[k] || 0) + dmg;
  };
  R.hurtBy = function (dmg) {
    if (G.practice || !(dmg > 0)) return;
    const B = G.boss, k = (B.id || '?') + ':' + (B.attackName || '');
    for (const o of [R.stats.taken, R.fight.taken]) o[k] = (o[k] || 0) + dmg;
  };

  // A run is six trials, then the final boss behind the Last Portal (finals.js). The first is
  // drawn at random; after each, on the road between (rest.js), you choose the next by walking into
  // its portal. Each boss is fought once. One of a fork's two ways may be corrupted: down it waits an optional,
  // far harder fight with a boss already beaten, for a second relic (see G.diff and rollCorruption).
  G.RUN_FIGHTS = 7;
  // (v2.9a) Six of the seven bosses, then the last portal opens on Sol (sol.js): she is the seventh fight,
  // and the run is won when she is beaten. One boss is left out of every run again.
  G.TRIALS = 6;
  // (v3.3d) or on another final: who it is, is finals.js's to say. solOpen: the last portal is open.
  R.final = () => G.finals.pick(R);
  R.trialsWon = () => R.beaten.filter((id) => !G.isFinal(id)).length;
  R.solOpen = () => R.trialsWon() >= G.TRIALS && !R.runWon();
  R.left = () => (R.trialsWon() >= G.TRIALS ? [] : G.BOSS_IDS.filter((id) => !R.beaten.includes(id)));
  R.foe = function () {
    if (!R.current) { const left = R.left(); R.current = R.solOpen() ? R.final() : G.pick(left.length ? left : G.BOSS_IDS); }
    return R.current;
  };
  R.runWon = () => R.beaten.some(G.isFinal);
  // (v3.5f) Asked: "there should be a different calc to get the corrupted portal now". It was 30% after each win,
  // past the fork whichever way was taken. Now a fork may have a corrupted way (rest.js): no meeting, and a corrupted
  // boss past it. The chance is 40% at a fork, 20% more for each fork since the last that had one, and 10% more for
  // each corrupted boon whose drawback is still on you. There are four such forks in a run (after trials II to V), so
  // a run that comes to the fourth has been shown at least one.
  const TURN = { BASE: 40, MISS: 20, BANE: 10 }; // (in hundredths)
  // who could wait down one: beaten this run, but not the last beaten, nor one already cleansed or (an old save) waiting
  const turnable = () => { const b = R.beaten.filter((id) => !G.isFinal(id)); return b.filter((id, i) => i < b.length - 1 && !R.corrupted.includes(id) && !R.cleansed.includes(id)); };
  R.corruptChance = () => Math.min(100, TURN.BASE + TURN.MISS * (R.corruptMiss || 0) + TURN.BANE * R.banes().length) / 100;
  // Once for each fork. Which of its two ways is corrupted (never the one given in keep), or -1. With nobody to wait
  // there it is not a miss, nor with two already open, which only an old save can have.
  R.rollCorruption = function (keep) {
    const roll = Math.random(), side = Math.random() < 0.5 ? 0 : 1;
    if (!turnable().length || R.corrupted.length >= 2) return -1;
    if (roll >= R.corruptChance() && !G.debug.corruptWay) { R.corruptMiss = (R.corruptMiss || 0) + 1; return -1; }
    R.corruptMiss = 0;
    return keep === 0 || keep === 1 ? 1 - keep : side;
  };
  // The corrupted way is taken: only now is it settled who waits. Its portal closes when the next trial is entered.
  R.openCorrupt = function () {
    const pool = turnable(), id = pool.length ? G.pick(pool) : null;
    if (id) R.corrupted.push(id);
    return id;
  };
  R.closeCorrupt = function () {
    const id = R.fork && R.fork.foe;
    if (id) R.corrupted = R.corrupted.filter((x) => x !== id);
  };
  // A corrupted portal's reward: a second relic, chosen from three you do not hold.
  R.rollRelicReward = function () {
    const pool = G.RELICS.filter((r) => G.meta.unlocked(r) && !G.relic(r.id) && r.id !== 'crown' && r.id !== 'phoenix');
    R.offer = G.shuffle(pool.slice()).slice(0, 3).map((r) => Object.assign({ tag: 'Relic', relicReward: true }, r));
    R.offerKind = 'relic';
    return R.offer;
  };

  // Health before boons, for deciding whether a health-costing pick may be offered.
  const baseHp = () => (G.DIFFS[G.settings.difficulty] || G.DIFFS[1]).hp + G.hero().hp + G.boon('heart') + G.up('vigor') - G.relics.crownCost();

  // Three relics to choose from before the first trial.
  R.rollRelics = function () {
    const pool = G.RELICS.filter((r) => G.meta.unlocked(r) && (r.id !== 'crown' || baseHp() >= 4));
    R.relicOffer = G.shuffle(pool.slice()).slice(0, 3 + G.up('relics'));
    return R.relicOffer;
  };
  // Three boons to choose from after a victory.
  // what may be offered: not held to its limit, the hero's own, not banished this run
  const offerable = (b) => G.boon(b.id) < b.max && (!b.heroes || b.heroes.includes(R.hero)) && G.boonOpen(b)
    && (b.id !== 'glass' || baseHp() - G.boon('glass') >= 3) && !(R.banned || []).includes(b.id);
  R.rollOffer = function (avoid) {
    let pool = G.BOONS.filter((b) => offerable(b) && G.boon(b.id) < b.max
      && (!b.heroes || b.heroes.includes(R.hero))
      && (b.id !== 'glass' || baseHp() - G.boon('glass') >= 3));
    const n = 3 + G.up('choice') - (base().lean ? 1 : 0); // (v3.0c: Ascension +4 offers one fewer)
    // a redraw shows different boons where there are enough left to do so
    const fresh = avoid ? pool.filter((b) => !avoid.includes(b)) : pool;
    if (fresh.length >= n) pool = fresh;
    R.offer = [];
    // set boons come from one set at a time (v2.3a): up to two of them, more often from a set you
    // already lean on, so a set can be gathered without being forced. (v2.6c) Within the set, a boon
    // for a slot still empty is four times as likely as one that would replace what a slot holds.
    const bySet = {};
    for (const b of pool) if (b.set) (bySet[b.set] = bySet[b.set] || []).push(b);
    const sets = Object.keys(bySet);
    if (sets.length) {
      const leaned = sets.filter((s) => R.setCount(s) > 0);
      const set = leaned.length && Math.random() < 0.6 ? G.pick(leaned) : G.pick(sets);
      const slots = R.slots(), w = (b) => (slots[b.slot] ? 1 : 4);
      const drawn = bySet[set].map((b) => ({ b, k: Math.pow(Math.random(), 1 / w(b)) })).sort((x, y) => y.k - x.k); // (a weighted draw)
      R.offer.push(...drawn.slice(0, Math.min(2, n - 1)).map((x) => x.b));
    }
    // the rest are ordinary boons, never more than one of the hero's own (v2.2a)
    let own = false, sw = R.offer.some((b) => b.sw);
    for (const b of G.shuffle(pool.filter((q) => !q.set))) {
      if (R.offer.length >= n) break;
      if ((b.sw && sw) || (b.heroes && own)) continue; // (v3.4e: nor more than one for changing weapon)
      if (b.sw) sw = true;
      if (b.heroes) own = true;
      R.offer.push(b);
    }
    R.offer = G.shuffle(R.offer);
    R.offerKind = 'boon';
    // a pair you have earned takes one card's place, on half the offers
    const open = openPairs().filter((p) => (!avoid || !avoid.includes(p)) && !(R.banned || []).includes(p.id));
    if (open.length && Math.random() < 0.5) R.offer[Math.min(R.offer.length, n - 1)] = G.pick(open);
    // and once a boss has fallen, a corrupted boon takes the first card's place on one offer in five
    // (v3.1i: from two in five; a run could hold three by trial V)
    const cursed = G.CURSED.filter((b) => !G.boon(b.id) && (!avoid || !avoid.includes(b)) && !(R.banned || []).includes(b.id));
    if (R.beaten.length && cursed.length && Math.random() < R.CURSED_CHANCE) R.offer[0] = G.pick(cursed);
    return R.offer;
  };
  R.CURSED_CHANCE = 0.2;
  // (v3.4g) The Switch offering: once in a run, after the first trial, three of the four boons for the Switch slot come
  // before the road's own offering (rest.js), so that filling the slot need not cost a pick. Only for a hero with both
  // weapons, and not in a daily trial, which is the same for everyone.
  R.swDue = () => !R.daily && !G.practice && !R.swPicked && R.trialsWon() === 1 && G.boonOpen({ sw: true });
  R.rollSwitch = function () {
    const pool = G.BOONS.filter((b) => b.slot === 'switch' && offerable(b));
    R.swPicked = true;
    if (!pool.length) return R.rollOffer();
    R.offer = G.shuffle(pool.slice()).slice(0, 3);
    R.offerKind = 'switch';
    return R.offer;
  };
  // The Cleansing Fountain (rest.js): purge a corrupted boon's bane for Motes (v2.9k: was Sunshards).
  // The price doubles with each use in a run.
  R.cleanseCost = () => 80 * Math.pow(2, R.cleanses); // (v3.1i: 80, 160, 320; it was 50, 100, 200)
  R.banes = () => R.order.filter((id) => boonById[id] && boonById[id].cursed && G.bane(id));
  R.cleanse = function (id) {
    const cost = R.cleanseCost();
    if (!G.bane(id) || !G.motes.spend(cost)) return false;
    R.purged.push(id); R.cleanses++;
    return true;
  };
  // The wandering smith (rest.js): one more of a boon you hold, even past its limit (one past at most),
  // for Motes (v2.9k: was Sunshards). Only boons that grow with each one held can be tempered. The price
  // doubles each time.
  R.temperCost = () => 60 * Math.pow(2, R.tempers || 0);
  R.temperable = () => R.held().filter((h) => h.def.max >= 2 && !h.def.cursed && !h.def.pair && h.n < h.def.max + 1).map((h) => h.def);
  R.temper = function (id) {
    const cost = R.temperCost(), b = boonById[id];
    if (!b || !R.temperable().includes(b) || !G.motes.spend(cost)) return false;
    R.boons[id] = G.boon(id) + 1; R.order.push(id); R.tempers = (R.tempers || 0) + 1;
    return true;
  };
  // The fortune-teller's cards (rest.js): a boon not on the offering, or a corrupted one not held.
  R.freeBoon = function () {
    const ids = (R.offer || []).map((b) => b.id);
    const pool = G.BOONS.filter((b) => G.boon(b.id) < b.max && !ids.includes(b.id) && (!b.heroes || b.heroes.includes(R.hero)) && G.boonOpen(b) && b.id !== 'glass' && !(R.banned || []).includes(b.id));
    if (!pool.length) return null;
    const b = G.pick(pool);
    R.grant(b);
    return b;
  };
  R.freeCurse = function () {
    const ids = (R.offer || []).map((b) => b.id);
    const pool = G.CURSED.filter((b) => !G.boon(b.id) && !ids.includes(b.id));
    if (!pool.length) return null;
    const b = G.pick(pool);
    R.boons[b.id] = 1; R.order.push(b.id);
    return b;
  };
  // Second Thoughts (the Shrine): draw the offer again.
  R.reroll = function () {
    if (R.rerolls <= 0) return false;
    R.rerolls--;
    R.rollOffer(R.offer);
    return true;
  };
  // (v2.6e) Banish the boon on plinth i: it is never offered again this run, and the plinth draws
  // another in its place (of the same kind where it can: a set boon for a set boon, else anything).
  // Returns the new boon, or null.
  R.banish = function (i) {
    const b = R.offer[i];
    if (!b || R.banishes <= 0 || R.offerKind !== 'boon') return null;
    R.banishes--; R.banned.push(b.id);
    const shown = R.offer.map((o) => o.id);
    const sw = R.offer.some((o, j) => j !== i && o.sw);
    const pool = G.BOONS.filter((o) => offerable(o) && !shown.includes(o.id) && !(sw && o.sw));
    const like = pool.filter((o) => !!o.set === !!b.set);
    const nb = (like.length ? G.pick(like) : pool.length ? G.pick(pool) : null);
    if (nb) R.offer[i] = nb; else R.offer.splice(i, 1);
    return nb;
  };
  R.take = function (i) {
    const b = R.offer[i];
    if (!b) return;
    R.grant(b);
  };
  // Add a boon to the run. A set boon takes its slot, and whatever was in that slot is given up.
  R.grant = function (b) {
    R.replaced = null;
    if (b.slot) {
      const old = R.slots()[b.slot];
      if (old && old !== b.id) { delete R.boons[old]; R.order = R.order.filter((id) => id !== old); R.replaced = boonById[old]; }
    }
    R.boons[b.id] = G.boon(b.id) + 1;
    R.order.push(b.id);
  };
  // The set boon in each slot: { strike: id, ... }.
  R.slots = function () {
    const out = {};
    for (const id of R.order) { const b = boonById[id]; if (b && b.slot) out[b.slot] = id; }
    return out;
  };
  R.setCount = (set) => Object.values(R.slots()).filter((id) => boonById[id].set === set).length;
  // The sets whose crowns are open (three of their boons held), the first opened first. (v3.4h) With six slots
  // there can be two. crownSet() is the one chosen: the first, until it is changed (sets.js, turnCrown).
  R.crownSets = function () {
    const n = {}, list = [];
    for (const id of R.order) { const b = boonById[id]; if (b && b.slot && (n[b.set] = (n[b.set] || 0) + 1) === 3) list.push(b.set); }
    return list;
  };
  R.crownSet = function () { const list = R.crownSets(); return list.includes(R.crownSel) ? R.crownSel : list[0] || null; };
  // The duos that are on: two boons of each of their sets in their slots (v3.4g: 2 + 2 + 2 wakes three).
  // R.duosOf(count) asks it of other counts per set: what taking a card would leave you with.
  R.duosOf = (count) => G.DUOS.filter((d) => d.of.every((s) => count(s) >= 2));
  R.duos = () => R.duosOf(R.setCount);
  R.duo = () => R.duos()[0] || null;
  // Boons held, in the order taken, with counts: [{ def, n }].
  R.held = function () {
    const out = [];
    for (const id of R.order) {
      const e = out.find((x) => x.def.id === id);
      if (e) e.n++; else out.push({ def: boonById[id], n: 1 });
    }
    return out;
  };

  // Difficulty for the current trial: the chosen setting, stepped up once per trial cleared.
  const base = () => G.DIFFS[G.settings.difficulty] || G.DIFFS[1];
  G.diff = function () {
    const d = diff0(), m = G.settings.difficulty >= 2 && G.boss && G.MERCY[G.boss.id];
    if (!m) return d;
    // (v3.1p) Merciless, eased for this boss: G.MERCY (util.js)
    return Object.assign({}, d, { bossHp: d.bossHp * m.hp, tele: d.tele * m.tele, pace: d.pace * m.pace });
  };
  function diff0() {
    const b = base(), n = R.trial - 1, cor = G.corrupt ? G.corrupt.on() : R.corrupt && !G.practice;
    if (n <= 0 && !R.omens.length && !cor) return b;
    const bulwark = R.omens.includes('bulwark'), frenzy = R.omens.includes('frenzy');
    // a corrupted boss: half again the health, shorter warnings, far less rest
    return Object.assign({}, b, {
      bossHp: b.bossHp * (1 + 0.15 * Math.min(n, 3) + 0.22 * Math.max(0, n - 3)) * (bulwark ? 1.2 : 1) * (cor ? 1.5 : 1), // (v3.5j: 0.15 a trial all the way; a good build outgrew the last three)
      tele: Math.max((cor ? 0.62 : 0.7) * (b.asc ? 0.85 : 1), b.tele * (1 - 0.04 * n) * (cor ? 0.85 : 1)), // (v3.0c: Ascension's floors are lower too)
      pace: Math.max((cor ? 0.42 : 0.5) * (b.asc ? 0.9 : 1), Math.max(0.55 * (b.asc ? 0.9 : 1), b.pace * (1 - 0.06 * n)) * (frenzy ? 0.75 : 1) * (cor ? 0.78 : 1)),
      stagger: b.stagger - (bulwark ? 0.8 : 0),
    });
  }
  // (v2.8a: in a daily trial these picks come from the day: R.seeded)
  for (const k of ['foe', 'rollCorruption', 'openCorrupt', 'rollRelicReward', 'rollOffer', 'freeBoon', 'freeCurse', 'banish']) {
    const f = R[k];
    if (f) R[k] = function () { const a = arguments; return R.seeded(k, () => f.apply(R, a)); };
  }
  // From the fifth trial (of seven, the last three met) they also use their Merciless patterns.
  G.fierce = () => G.settings.difficulty >= 2 || R.trial >= 5 || (G.corrupt && G.corrupt.on());
})();
