// Pontifex Build 9 strategy sims: win rate, time to win and how reigns end over 20-year reigns.
import { winSummary } from '../src/papal/autoplay';
const runs = Number(process.argv[2] ?? 40); const months = Number(process.argv[3] ?? 240);
console.log('difficulty | style | win% | median months to win | fastest | wins by path | how reigns ended (%)');
for (const d of ['easy', 'normal', 'hard'] as const) for (const st of ['casual', 'thoughtful', 'strategic'] as const) { const x = winSummary(d, st, runs, months); console.log([d, st, x.win, x.medianWinMonth ?? '-', x.fastestWin ?? '-', JSON.stringify(x.byPath), JSON.stringify(x.ended)].join(' | ')); }
