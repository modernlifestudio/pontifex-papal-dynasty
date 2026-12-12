import { loadContent } from '../src/content/loader';
import * as G from '../src/engine';
import type { StrategyId } from '../src/engine';
const db = loadContent(); const TURNS = 150; const SEEDS = [11, 22, 33];
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
console.log('## 24 campaigns (8 scenarios x 3 difficulties, balanced autoplayer, 150 turns, mean of 3 seeds)\n');
console.log('| scenario | difficulty | final year | popes | distinct cards | start Catholics (M) | end Catholics (M) | treasury-debt | collapses/3 | legacy score |'); console.log('|---|---|---|---|---|---|---|---|---|---|');
const order: Record<string, Record<string, number>> = {};
for (const sc of db.scenarios) for (const diff of ['easy', 'normal', 'hard'] as const) {
  const runs = SEEDS.map((seed) => { const s0 = G.startCampaign(db, sc.id, diff, seed); const c0 = s0.ind.catholicPopulation; const s = G.autoCampaign(db, sc.id, diff, 'balanced', TURNS, seed); return { s, c0, L: G.legacyReport(db, s) }; });
  const m = { year: mean(runs.map((r) => r.s.year)), popes: mean(runs.map((r) => r.s.popes.length)), cards: mean(runs.map((r) => Object.keys(r.s.seenCount).length)), c0: runs[0].c0, c1: mean(runs.map((r) => r.s.ind.catholicPopulation)), net: mean(runs.map((r) => r.s.finance.treasury - r.s.finance.debt)), fail: runs.filter((r) => r.s.gameOver).length, score: mean(runs.map((r) => r.L.score)) };
  (order[sc.id] ??= {})[diff] = m.score;
  console.log('| ' + [sc.id, diff, Math.round(m.year), m.popes.toFixed(1), Math.round(m.cards), m.c0.toFixed(3), m.c1.toFixed(1), Math.round(m.net), m.fail, Math.round(m.score)].join(' | ') + ' |');
}
console.log('\nDifficulty ordering (mean legacy score, Easy > Normal > Hard): ' + Object.entries(order).map(([k, v]) => k + ' ' + (v.easy > v.normal && v.normal > v.hard ? 'OK' : 'NOT ORDERED')).join(', '));
console.log('\n## Seven Church strategies (medieval scenario, normal, 150 turns, mean of 3 seeds)\n');
const strategies: StrategyId[] = ['missionary', 'educational', 'reforming', 'charitable', 'diplomatic', 'traditionalist', 'modernising'];
const res: Record<string, Record<string, number>> = {};
for (const st of strategies) { const runs = SEEDS.map((seed) => G.autoCampaign(db, 'medieval', 'normal', st, TURNS, seed)); const keys = Array.from(new Set(strategies.flatMap((x) => G.PROFILES[x].focus)));
  res[st] = Object.fromEntries(keys.map((k) => [k, mean(runs.map((r) => r.ind[k]))])); res[st]._fail = runs.filter((r) => r.gameOver).length; res[st]._cath = mean(runs.map((r) => r.ind.catholicPopulation)); res[st]._score = mean(runs.map((r) => G.legacyReport(db, r).score)); }
console.log('| strategy | focus index (own) | focus index (others avg) | distinct? | Catholics (M) | collapses/3 | legacy |'); console.log('|---|---|---|---|---|---|---|');
for (const st of strategies) { const f = G.PROFILES[st].focus; const own = mean(f.map((k) => res[st][k])); const others = mean(strategies.filter((x) => x !== st).map((x) => mean(f.map((k) => res[x][k])))); console.log('| ' + [st, own.toFixed(1), others.toFixed(1), own > others + 2 ? 'YES' : 'no', res[st]._cath.toFixed(1), res[st]._fail, Math.round(res[st]._score)].join(' | ') + ' |'); }
