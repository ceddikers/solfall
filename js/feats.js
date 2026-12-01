// Solfall - feats: things worth doing once. Four for each boss and two in the camp; each pays
// Sunshards the first time and is kept on the Tally stone in the Vigil.
'use strict';
(function () {
  const M = G.meta;
  // what every boss asks, then what only that boss asks. ok(c): c is this fight's counters (see FE.bump).
  const EVERY = [
    { k: 'clean', name: G.T('Untouched'), desc: G.T('Win without losing any health'), pay: 30, ok: (c) => !c.hurt },
    { k: 'swift', name: G.T('Swift'), desc: G.T('Win in under 2:30'), pay: 20, ok: () => G.time < 150 },
    { k: 'brazen', name: G.T('Brazen'), desc: G.T('Win after three brazen flourishes'), pay: 20, ok: (c) => (c.brazen || 0) >= 3 },
  ];
  const OWN = {
    warden: { k: 'own', name: G.T('An eye for an eye'), desc: G.T('Land three Ripostes'), pay: 20, ok: (c) => (c.riposte || 0) >= 3 },
    mage: { k: 'own', name: G.T('Return to sender'), desc: G.T('Send two Comets back into it'), pay: 20, ok: (c) => (c.comet || 0) >= 2 },
    assassin: { k: 'own', name: G.T('Faster than silence'), desc: G.T('Reach Flow rank S'), pay: 20, ok: () => G.flow.peak >= 4 },
    knight: { k: 'own', name: G.T('Disarmed'), desc: G.T('Strike it eight times while its sword is away'), pay: 20, ok: (c) => (c.unarmed || 0) >= 8 },
    wolf: { k: 'own', name: G.T('Floored'), desc: G.T('Throw it onto its back three times in one fight'), pay: 20, ok: (c) => (c.stagger || 0) >= 3 },
    leviathan: { k: 'own', name: G.T('Hold fast'), desc: G.T('Win without using Dawnbreak'), pay: 20, ok: (c) => !c.ult },
    kairo: { k: 'own', name: G.T('Sunbreaker'), desc: G.T('Break the Gathered Sun within three seconds'), pay: 20, ok: (c) => (c.sunbreak || 0) >= 1 },
    champion: { k: 'own', name: G.T('Read the rack'), desc: G.T('Beat Aurel without being caught by a feint'), pay: 25, ok: (c) => !c.feintHit },
    vigil: { k: 'own', name: G.T('Five for five'), desc: G.T('Turn all five flames gold without being hit'), pay: 25, ok: (c) => (c.flames || 0) >= 1 },
  };
  // a last boss's fight is longer (v3.3d)
  const LONG = { vigil: { k: 'swift', name: G.T('Swift'), desc: G.T('Win in under 5:00'), pay: 20, ok: () => G.time < 300 } };
  // (v3.2q) one more for each of the seven run bosses, for answering one of its new moves (v3.2g to v3.2m) well.
  // Some belong to an aspect's own move, so they wait for a run that meets that aspect.
  const NEW = {
    warden: { k: 'new', name: G.T('Out of the vice'), desc: G.T('Be outside the Vice as it shuts, unhurt'), pay: 20, ok: (c) => (c.vice || 0) >= 1 },
    assassin: { k: 'new', name: G.T('No echo'), desc: G.T('Strike down the echo before a Swap (Many Faces)'), pay: 25, ok: (c) => (c.echo || 0) >= 1 },
    knight: { k: 'new', name: G.T('Patience'), desc: G.T('Let two Ripostes pass without striking (Oathblade)'), pay: 25, ok: (c) => (c.patience || 0) >= 2 },
    wolf: { k: 'new', name: G.T('Firewalker'), desc: G.T('Come through a Flashover unhurt'), pay: 20, ok: (c) => (c.flashover || 0) >= 1 },
    leviathan: { k: 'new', name: G.T('Popped'), desc: G.T('Cut three bubbles out of Brine Rings (Deep Tide)'), pay: 25, ok: (c) => (c.bubble || 0) >= 3 },
    mage: { k: 'new', name: G.T('A good memory'), desc: G.T('Come through Three Runes unhurt twice'), pay: 20, ok: (c) => (c.runes || 0) >= 2 },
    kairo: { k: 'new', name: G.T('Eye of the wind'), desc: G.T('Come through a Whirlwind unhurt'), pay: 20, ok: (c) => (c.whirl || 0) >= 1 },
  };
  const CAMP = [
    { id: 'camp.bell', name: G.T('Bellringer'), desc: G.T('Ring the old bell five times without letting it fall quiet'), pay: 10 },
    { id: 'camp.keep', name: G.T('Lamplighter'), desc: G.T('Keep the lantern off the ground for ten blows'), pay: 10 },
  ];
  const BOSSES = ['warden', 'mage', 'assassin', 'knight', 'wolf', 'leviathan', 'kairo', 'champion', 'vigil'];

  const FE = G.feats = { c: {} };
  FE.BOSSES = BOSSES; FE.CAMP = CAMP;
  FE.of = (boss) => EVERY.map((f) => (f.k === 'swift' && LONG[boss]) || f).concat(OWN[boss], NEW[boss] || []).map((f) => Object.assign({ id: boss + '.' + f.k }, f));
  FE.done = (id) => !!M.feats[id];
  FE.count = () => Object.keys(M.feats).filter((k) => M.feats[k]).length;
  FE.total = BOSSES.length * (EVERY.length + 1) + Object.keys(NEW).length + CAMP.length;
  // counters for the fight in hand: hurt, brazen, riposte, comet, unarmed, stagger, ult
  FE.reset = function () { FE.c = {}; };
  FE.bump = function (k) { FE.c[k] = (FE.c[k] || 0) + 1; };
  // (v3.2q) a move come through unhurt: h0 is FE.hurts() as the move began
  FE.hurts = () => FE.c.hurt || 0;
  FE.clean = function (k, h0) { if ((FE.c.hurt || 0) === h0) FE.bump(k); };

  // A boss fell: mark and return the feats that were done for the first time. The caller pays.
  FE.win = function (boss) {
    if (!OWN[boss]) return [];
    const got = FE.of(boss).filter((f) => !M.feats[f.id] && f.ok(FE.c));
    for (const f of got) M.feats[f.id] = 1;
    return got;
  };
  // A camp feat, done on the spot. Returns the feat if this was the first time.
  FE.camp = function (id) {
    const f = CAMP.find((x) => x.id === id);
    if (!f || M.feats[id] || !M.earning()) return null;
    M.feats[id] = 1; M.shards += f.pay; M.earned += f.pay; M.save();
    return f;
  };
})();
