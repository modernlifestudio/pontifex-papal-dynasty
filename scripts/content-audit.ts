// Pontifex content audit: what a player sees in the first N months (default 30, the free edition).
import * as P from '../src/papal/engine';
import { simulate, playMonth, STYLES } from '../src/papal/autoplay';
const months = Number(process.argv[2] ?? 30); const runs = Number(process.argv[3] ?? 20);
function rng(seed: number) { let x = (seed * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const EV = (P as any).EVENTS as any[]; const DE = P.DECREES as any[]; const AC = P.ACTIONS as any[]; const WA = P.WORLD_ACTIONS as any[];
const totals = { events: EV.length, chainChapters: EV.filter((e) => e.chainOnly).length, decrees: DE.length, decreesFull: DE.filter((d) => d.full).length, actions: AC.length, actionsFull: AC.filter((a) => a.full).length, missions: WA.length, missionsFull: WA.filter((w) => w.full).length, objectives: P.OBJECTIVES.length };
console.log('TOTALS', JSON.stringify(totals));
for (const style of ['casual', 'thoughtful'] as const) {
  const acc = { decrees: 0, actionsUnique: 0, actionUses: 0, missionTypes: 0, missionUses: 0, events: 0, ended: 0 };
  for (let seed = 1; seed <= runs; seed++) {
    const s = P.newGame({ name: 'Leo XV', origin: 'europe', trait: 'pastor', difficulty: 'normal', seed }); (s as any).free = true; const r = rng(seed * 31 + 7); const st = { submits: 0, passes: 0 };
    const seenEv = new Set<string>();
    for (let m = 0; m < months; m++) { s.pending.forEach((p) => seenEv.add(p.id)); playMonth(s, style, r, st); if (s.ended) break; P.advanceMonth(s); if (s.ended) break; }
    const ck = Object.keys(s.cooldowns);
    acc.decrees += s.promulgated.length + s.drafting.length; acc.actionsUnique += ck.filter((k) => k.startsWith('a:')).length; acc.actionUses += s.stats.actions;
    acc.missionTypes += new Set(ck.filter((k) => k.startsWith('w:')).map((k) => k.split(':')[2])).size; acc.missionUses += s.stats.world; acc.events += seenEv.size; acc.ended += s.ended ? 1 : 0;
  }
  const a = (v: number) => Math.round((v / runs) * 10) / 10;
  console.log(style.toUpperCase(), months + ' months:', 'decrees drafted', a(acc.decrees), '/', totals.decrees, '| actions used (unique)', a(acc.actionsUnique), '/', totals.actions, '(uses', a(acc.actionUses) + ')', '| mission types', a(acc.missionTypes), '/', totals.missions, '(uses', a(acc.missionUses) + ')', '| matters seen', a(acc.events), '/', totals.events, '| ended early', acc.ended, '/', runs);
}
