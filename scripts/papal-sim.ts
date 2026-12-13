import * as P from '../src/papal/engine';
function bot(s: P.PapalState, smart: boolean) {
  for (const p of [...s.pending]) { const e = P.eventDef(p.id); let best = 0, bv = -1e9; e.choices.forEach((c, i) => { const v = smart ? P.fxList(c.fx).reduce((a, x) => a + x.v * (x.key === 'treasury' ? 0.3 : 1), 0) : Math.random(); if (v > bv) { bv = v; best = i; } }); P.resolveEvent(s, p.id, best); }
  if (smart) { for (const a of P.ACTIONS) P.doAction(s, a.id); for (const r of P.REGION_IDS) for (const w of P.WORLD_ACTIONS) if (s.kpi.treasury > 40) P.doWorld(s, r, w.id);
    if (s.drafting.length < 3) { const d = P.DECREES.find((d) => !P.canDraft(s, d.id)); if (d && s.kpi.treasury > 30) P.startDraft(s, d.id); } }
}
for (const smart of [true, false]) { let ends: Record<string, number> = {}; let sum: Record<string, number> = {}; const N = 40;
  for (let seed = 1; seed <= N; seed++) { const s = P.newGame({ name: 'Leo XV', origin: 'europe', trait: 'pastor', difficulty: 'normal', seed });
    let m = 0; for (; m < 120; m++) { bot(s, smart); if (s.ended) break; P.advanceMonth(s); if (s.ended) break; }
    ends[s.ended?.reason ?? 'alive'] = (ends[s.ended?.reason ?? 'alive'] ?? 0) + 1; for (const k of P.KPI_IDS) sum[k] = (sum[k] ?? 0) + s.kpi[k] / N; sum.appr = (sum.appr ?? 0) + P.approval(s) / N; sum.inf = (sum.inf ?? 0) + s.influence / N; sum.months = (sum.months ?? 0) + m / N; sum.obj=(sum.obj??0)+s.completed/N; }
  console.log(smart ? 'SMART' : 'RANDOM', JSON.stringify(ends), JSON.stringify(Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, Math.round(v)])))); }
const s = P.newGame({ name: 'Leo XV', origin: 'europe', trait: 'pastor', difficulty: 'normal', seed: 3 }); console.log('odds one step', (s.draft.charity = 3, P.budgetOdds(s).odds), 'net', P.monthlyNet(s), 'inc', P.influencePerMonth(s));
