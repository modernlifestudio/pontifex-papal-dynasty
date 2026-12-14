// Pontifex Build 11: what the free 30 months give the player, and how the free time compares with the time to a first triumph.
import * as P from '../src/papal/engine';
import { dynastyRun, playMonth, type Style, type RunStats } from '../src/papal/autoplay';
const runs = Number(process.argv[2] ?? 40);
const q = (a: number[], p: number) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * p))] : NaN; };
const rng = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const FACTORS = [0.7, 1, 1.5, 2];
console.log('FREE 30 MONTHS, Standard: best path progress reached, still reigning at month 30, and free minutes at different reading speeds (x0.7 fast, x1 model, x1.5 slow, x2 first-time explorer)');
for (const style of ['thoughtful', 'strategic'] as Style[]) {
  const best: number[] = [], alive: number[] = [], mins: number[] = [], goalsAt30: number[] = [];
  for (let i = 1; i <= runs; i++) {
    const d = dynastyRun(i, style, 'normal', P.FREE_MONTHS); mins.push(d.freeSeconds / 60);
    const s = P.newGame({ name: 'Leo', origin: 'europe', trait: 'pastor', difficulty: 'normal', seed: i }); const r = rng(i * 31 + 5); const st: RunStats = { submits: 0, passes: 0, path: P.TRIUMPHS[i % 5].id }; let b = 0;
    for (let m = 0; m < P.FREE_MONTHS && !s.ended; m++) { playMonth(s, style, r, st); if (!s.ended) P.advanceMonth(s); b = Math.max(b, ...P.TRIUMPHS.map((t) => P.triumphProgress(s, t).met)); }
    best.push(b); alive.push(s.ended ? 0 : 1); goalsAt30.push(Math.max(...P.TRIUMPHS.map((t) => P.triumphProgress(s, t).met)));
  }
  console.log(style, '| best goals met on one path at any point (of 4), median', q(best, 0.5), '| at month 30, median', q(goalsAt30, 0.5), '| reigning at month 30:', Math.round((alive.reduce((a, b) => a + b, 0) / runs) * 100) + '%', '| free minutes (model) median', q(mins, 0.5).toFixed(0), 'range', q(mins, 0.1).toFixed(0) + '-' + q(mins, 0.9).toFixed(0), '| by factor:', FACTORS.map((f) => 'x' + f + '=' + (q(mins, 0.5) * f).toFixed(0) + 'min').join(' '));
}
console.log('FIRST TRIUMPH, Standard focused (strategic) player, full dynasty: hours at each reading speed');
const o = Array.from({ length: runs }, (_, i) => dynastyRun(i + 1, 'strategic', 'normal')).filter((x) => x.won); const h = o.map((x) => x.seconds / 3600);
console.log('won', o.length + '/' + runs, FACTORS.map((f) => 'x' + f + ': median ' + (q(h, 0.5) * f).toFixed(1) + 'h (middle half ' + (q(h, 0.25) * f).toFixed(1) + '-' + (q(h, 0.75) * f).toFixed(1) + 'h)').join(' | '));
const free = Array.from({ length: runs }, (_, i) => dynastyRun(i + 1, 'strategic', 'normal', P.FREE_MONTHS).freeSeconds); console.log('free share of the time to a first triumph (model): ' + Math.round((q(free, 0.5) / (q(h, 0.5) * 3600)) * 100) + '%');
