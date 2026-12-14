// Pontifex Build 10: estimated real time to a first triumph (successors included), idle time and the free-edition session.
import { dynastyRun } from '../src/papal/autoplay';
const runs = Number(process.argv[2] ?? 40);
const q = (a: number[], p: number) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * p))] : NaN; };
console.log('difficulty | style | first win % (75y cap) | median months | median hours | p25-p75 hours | popes | idle months % | free 30 months: minutes, idle %');
for (const d of ['easy', 'normal', 'hard'] as const) for (const st of ['casual', 'thoughtful', 'strategic'] as const) {
  const o = Array.from({ length: runs }, (_, i) => dynastyRun(i + 1, st, d)); const w = o.filter((x) => x.won);
  const h = w.map((x) => x.seconds / 3600); const mo = w.map((x) => x.months);
  const idle = o.reduce((a, x) => a + x.idleMonths, 0) / o.reduce((a, x) => a + x.months, 0);
  console.log([d, st, Math.round((w.length / runs) * 100), q(mo, 0.5) || '-', h.length ? q(h, 0.5).toFixed(1) : '-', h.length ? q(h, 0.25).toFixed(1) + '-' + q(h, 0.75).toFixed(1) : '-', w.length ? q(w.map((x) => x.popes), 0.5) : '-', Math.round(idle * 100), Math.round(q(o.map((x) => x.freeSeconds / 60), 0.5)) + ' min, ' + Math.round((o.reduce((a, x) => a + x.freeIdle, 0) / (runs * 30)) * 100) + '%'].join(' | '));
}
