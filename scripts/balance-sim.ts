import { summarise, STYLES, DIFFICULTIES } from '../src/papal/autoplay';
const runs = Number(process.argv[2] ?? 40);
console.log('difficulty | style | thriving% | crisis% | bankrupt% | surplus>150% | budget pass% | avg core | avg treasury | avg approval | 2+ KPIs >=95 | any KPI <=15');
for (const d of DIFFICULTIES) for (const st of STYLES) { const x = summarise(d, st, runs); console.log([d, st, x.thriving, x.crisis, x.bankrupt, x.surplus, x.budgetPass ?? '-', x.avgCore, x.avgTreasury, x.avgApproval, x.maxedRuns, x.flooredRuns].join(' | ')); }
