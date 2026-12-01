// Solfall - clear-rates.js without a person at the console: tools/run-page.html?js=clear-page.js&heroes=lune&forms=0,1&trials=1,3,5&runs=3
// (run it in a throwaway browser profile.) Options: heroes, bosses, trials, skills, forms, runs, god=1, boons=0,
// maxT, difficulty. Prints bySkill() and the win rate by boss as it ends.
window.PAGE = async function (q) {
  'use strict';
  (0, eval)(await (await fetch('/tools/clear-rates.js')).text());
  const list = (k, f) => (q.get(k) ? q.get(k).split(',').map(f || ((x) => x)) : undefined), o = { runs: Number(q.get('runs') || 2) };
  for (const [k, f] of [['heroes'], ['bosses'], ['skills'], ['trials', Number], ['forms', (x) => x === '1'], ['swap', (x) => x === '1']]) if (q.get(k)) o[k] = list(k, f);
  if (q.get('god')) o.god = true;
  if (q.get('plus')) o.plus = true;
  if (q.get('build')) o.build = q.get('build'); // (duo, pair or one: rates by duo are then printed too)
  if (q.get('boons') === '0') o.boons = false;
  if (q.get('sw')) o.sw = Number(q.get('sw'));
  if (q.get('pick')) o.pick = q.get('pick').split(','); // (the boons for changing weapon by name: own,swopen,swduet; none,none,none only takes three away)
  if (q.get('maxT')) o.maxT = Number(q.get('maxT'));
  if (q.get('difficulty')) o.difficulty = Number(q.get('difficulty'));
  console.log('RATES ' + CLEAR.start(o));
  let n = 0;
  while (!CLEAR.status().startsWith('done')) { await new Promise((r) => setTimeout(r, 1000)); if (++n % 60 === 0) console.log('RATES ' + CLEAR.status()); }
  for (const r of CLEAR.bySkill()) console.log('RATES ' + JSON.stringify(r));
  const rs = CLEAR.results(), by = {};
  for (const r of rs) { const k = r.hero + (r.form ? '+2' : '') + (r.swap ? '~' : ''), b = (by[k] = by[k] || {}), c = (b[r.boss] = b[r.boss] || { n: 0, won: 0, t: 0, d: 0 }); c.n++; c.won += r.won ? 1 : 0; c.t += r.time; c.d += r.dmg; }
  for (const k in by) console.log('RATES ' + k + ': ' + Object.keys(by[k]).map((b) => { const c = by[k][b]; return b + ' ' + Math.round(100 * c.won / c.n) + '% ' + (c.d / c.t).toFixed(1); }).join(', ') + '  (win rate, damage a second)');
  if (o.build) { const bd = {}; for (const r of rs) { const c = (bd[r.duo] = bd[r.duo] || { n: 0, won: 0, t: 0, d: 0, h: 0 }); c.n++; c.won += r.won ? 1 : 0; c.t += r.time; c.d += r.dmg; c.h += r.hits; } for (const k in bd) { const c = bd[k]; console.log('RATES duo ' + k + ': n ' + c.n + ', won ' + Math.round(100 * c.won / c.n) + '%, ' + (c.d / c.t).toFixed(1) + ' a second, hits ' + (c.h / c.n).toFixed(1)); } }
  const Y = CLEAR.yumi;
  if (Y) console.log('RATES yumi: ' + (Y.n / Y.t * 60).toFixed(0) + ' shots a minute, drawing ' + Math.round(100 * Y.draw / Y.t) + '% of the time, kept from it ' + Math.round(100 * Y.idle / Y.t) + '%; charge ' + (Y.k / Y.n).toFixed(2) + ', full ' + Math.round(100 * Y.full / Y.n) + '%, hit ' + Math.round(100 * Y.hit / Y.n) + '%, ticks ' + (Y.ticks / Y.hit).toFixed(1) + ', distance x' + (Y.mult / Y.hit).toFixed(2) + ', draws lost ' + Y.cut);
  if (CLEAR.sw) console.log('RATES switches: ' + (CLEAR.sw.n / CLEAR.sw.t * 60).toFixed(1) + ' a minute');
  if (CLEAR.owe) console.log('RATES owed: ' + JSON.stringify(CLEAR.owe));
  console.log('RATES ' + CLEAR.status() + ' ' + CLEAR.errors.slice(0, 3).join(' | '));
};
