// Pontifex balance harness: three autoplay styles used by the balance tests and scripts/balance-sim.ts.
// Not used by the app at runtime. Bots use their own seeded generator so runs are reproducible.
import * as P from './engine';

export type Style = 'passive' | 'casual' | 'thoughtful' | 'strategic';
export const STYLES: Style[] = ['passive', 'casual', 'thoughtful'];
export const DIFFICULTIES: P.Difficulty[] = ['easy', 'normal', 'hard'];
const CORE: P.KpiId[] = ['faith', 'unity', 'reach', 'stability', 'authority'];

function rng(seed: number) { let x = (seed * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }

/** How much a bundle of effects helps, weighting the player's weakest measures most. */
function value(s: P.PapalState, fx: P.Fx): number {
  let v = 0;
  for (const [k, d] of Object.entries(fx.k ?? {}) as [P.KpiId, number][]) { if (k === 'treasury') { v += d * (s.kpi.treasury < 30 ? 0.6 : 0.15); continue; } const need = s.kpi[k] < 40 ? 2.2 : s.kpi[k] < 55 ? 1.4 : s.kpi[k] > 85 ? 0.2 : 1; v += d * need; }
  for (const [g, d] of Object.entries(fx.g ?? {}) as [P.GroupId, number][]) v += d * P.GROUP_INFO[g].weight * (s.groups[g] < 45 ? 2.4 : 1.4);
  if (fx.inf) v += fx.inf * 0.5;
  for (const d of Object.values(fx.region ?? {})) v += (d ?? 0) * 0.15;
  return v;
}

/** A thoughtful human is good but not perfect: some matters misjudged, some months skipped. */
export const THOUGHTFUL_SLIP = 0.2; export const THOUGHTFUL_BUSY = 0.25;
/** A strategic (expert) player misjudges fewer matters, skips fewer months and leans towards the nearest path to triumph. */
export const STRATEGIC_SLIP = 0.1; export const STRATEGIC_BUSY = 0.12;
export interface RunStats { submits: number; passes: number; path?: string }
/** Build 9: a strategic player is a thoughtful player who also chases one path to triumph. */
const FOCUS: Record<string, { k?: Partial<Record<P.KpiId, number>>; g?: Partial<Record<P.GroupId, number>>; region?: Partial<Record<'strength' | 'ties' | 'freedom', number>>; cat: P.DecreeDef['cat'] }> = {
  unity: { k: { unity: 1.6 }, g: { trad: 1.6, bishops: 1.4 }, cat: 'doctrine' },
  mission: { k: { reach: 1.4 }, region: { strength: 0.6, ties: 0.4 }, cat: 'missions' },
  reform: { k: { stability: 1.4, authority: 1.2, treasury: 0.25 }, cat: 'curia' },
  poor: { k: { faith: 1.3 }, g: { south: 1.4, laity: 1.4 }, cat: 'charity' },
  peace: { k: { authority: 1.2 }, region: { freedom: 0.6, ties: 0.6 }, cat: 'peace' },
};
/** A strategic player re-reads the paths each year and chases the one closest to completion. */
export function closestPath(s: P.PapalState) { let best = P.TRIUMPHS[0].id, bv = -1; for (const t of P.TRIUMPHS) { const v = t.conds.reduce((acc, c) => acc + Math.min(1, Math.max(0, c.now(s)) / P.triumphTarget(s, c.target)), 0); if (v > bv) { bv = v; best = t.id; } } return best; }
function focusValue(fx: P.Fx, path?: string): number {
  const f = path ? FOCUS[path] : undefined; if (!f) return 0; let v = 0;
  for (const [k, d] of Object.entries(fx.k ?? {}) as [P.KpiId, number][]) v += d * (f.k?.[k] ?? 0);
  for (const [g, d] of Object.entries(fx.g ?? {}) as [P.GroupId, number][]) v += d * (f.g?.[g] ?? 0);
  for (const [k, d] of Object.entries(fx.region ?? {})) v += (d ?? 0) * ((f.region as Record<string, number> | undefined)?.[k] ?? 0);
  return v;
}

export function playMonth(s: P.PapalState, style: Style, r: () => number, st: RunStats) {
  // Events
  for (const p of [...s.pending]) { const e = P.eventDef(p.id, s); let best = 0;
    if (style === 'passive') best = Math.floor(r() * e.choices.length);
    else if (style === 'casual') { if (r() < 0.45) best = Math.floor(r() * e.choices.length); else { let bv = -1e9; e.choices.forEach((c, i) => { const v = P.fxList(c.fx).reduce((a, x) => a + x.v, 0); if (v > bv) { bv = v; best = i; } }); } }
    else if (r() < (style === 'strategic' ? STRATEGIC_SLIP : THOUGHTFUL_SLIP)) best = Math.floor(r() * e.choices.length); // even careful players misjudge some matters
    else { let bv = -1e9; e.choices.forEach((c, i) => { const v = value(s, c.fx) + (style === 'strategic' ? focusValue(c.fx, st.path) : 0); if (v > bv) { bv = v; best = i; } }); }
    P.resolveEvent(s, p.id, best); }
  if (style === 'passive') return;
  if (style === 'strategic' && s.turn % 12 === 0) st.path = closestPath(s);
  const val = (fx: P.Fx) => value(s, fx) + (style === 'strategic' ? focusValue(fx, st.path) : 0);
  if (style === 'casual') {
    // A casual player taps something every couple of months and starts a decree when the desk is empty.
    if (r() < 0.5) { const opts = P.ACTIONS.filter((a) => !P.actionStatus(s, a)); if (opts.length) P.doAction(s, opts[Math.floor(r() * opts.length)].id); }
    if (r() < 0.25) { const rid = P.REGION_IDS[Math.floor(r() * 6)]; const w = P.WORLD_ACTIONS.filter((w) => !P.worldStatus(s, rid, w.id)); if (w.length) P.doWorld(s, rid, w[Math.floor(r() * w.length)].id); }
    if (!s.drafting.length && r() < 0.5) { const opts = P.DECREES.filter((d) => !P.canDraft(s, d.id)); if (opts.length) P.startDraft(s, opts[Math.floor(r() * opts.length)].id); }
    if (s.kpi.treasury < 5 && r() < 0.5) P.doFundraiser(s, 'appeal');
    return;
  }
  if (r() < (style === 'strategic' ? STRATEGIC_BUSY : THOUGHTFUL_BUSY)) return; // a busy month: no time at the desk beyond answering matters
  // Thoughtful: keep the books healthy, spend Influence on the weakest areas, plan decrees and budgets.
  const net = P.monthlyNet(s);
  if (s.kpi.treasury < 25 || net < -1.5) { for (const id of ['appeal', 'gala', 'audit']) P.doFundraiser(s, id); if (s.kpi.treasury < 0) P.doFundraiser(s, 'bond'); }
  if (s.budgetTried !== s.turn && s.turn % 3 === 0) {
    s.draft = { ...s.levers }; s.incDraft = { ...s.inc };
    const weakest = [...CORE].sort((a, b) => s.kpi[a] - s.kpi[b])[0];
    const lever: Record<P.KpiId, P.LeverId> = { faith: 'media', unity: 'curia', reach: 'missions', stability: 'seminaries', authority: 'charity', treasury: 'heritage' };
    const l = lever[weakest];
    if (s.draft[l] < 4) s.draft[l]++;
    const strongest = [...CORE].sort((a, b) => s.kpi[b] - s.kpi[a])[0]; const sl = lever[strongest]; if (s.kpi[strongest] > 75 && s.draft[sl] > 1 && sl !== l) s.draft[sl]--;
    if (P.monthlyNet(s, P.draftPlan(s)) < 0.5) { if (s.incDraft.museums < 3) s.incDraft.museums++; else if (s.incDraft.pence < 3) s.incDraft.pence++; }
    if (s.kpi.treasury > 120 && s.incDraft.pence > 2) s.incDraft.pence--;
    if (P.budgetChange(s) > 0) {
      if (P.budgetOdds(s).odds < 70) for (const n of P.NEGOTIATIONS) if (P.budgetOdds(s).odds < 70 && s.influence > n.inf + 6 && s.kpi.treasury > n.cost + 20) P.negotiate(s, n.id);
      st.submits++; if (P.submitBudget(s, r()).ok) st.passes++;
    }
  }
  if (s.drafting.length < P.DECREE_CAP && s.kpi.treasury > 15) { let best: P.DecreeDef | null = null, bv = 0; for (const d of P.DECREES) { if (P.canDraft(s, d.id)) continue; const v = (val(P.decreeForecast(d)) + (style === 'strategic' && FOCUS[st.path ?? '']?.cat === d.cat ? 2 : 0)) / (P.decreeCost(s, d).inf + 1); if (v > bv) { bv = v; best = d; } } if (best && bv > 0.6) P.startDraft(s, best.id); }
  const acts = P.ACTIONS.filter((a) => !P.actionStatus(s, a) && (a.cost === 0 || s.kpi.treasury > a.cost + 20)).map((a) => ({ a, v: val(a.fx) / (a.inf + a.cost * 0.3 + 1) })).sort((x, y) => y.v - x.v);
  for (const { a, v } of acts.slice(0, 2)) if (v > 0.5 && s.influence > a.inf + 3) P.doAction(s, a.id);
  if (s.kpi.treasury > 30) { const rid = [...P.REGION_IDS].sort((a, b) => s.regions[a].strength - s.regions[b].strength)[0];
    if (style === 'strategic') { const opts = P.WORLD_ACTIONS.filter((w) => !P.worldStatus(s, rid, w.id) && s.influence > w.inf + 5 && s.kpi.treasury > w.cost + 25).map((w) => ({ w, v: (val(w.fx) + focusValue({ region: w.fx.region }, st.path) + 0.3 * Object.values(w.fx.region ?? {}).reduce((a, x) => a + (x ?? 0), 0)) / (w.inf + w.cost * 0.3 + 1) })).sort((a, b) => b.v - a.v); if (opts[0] && opts[0].v > 0.3) P.doWorld(s, rid, opts[0].w.id); }
    else for (const w of P.WORLD_ACTIONS) if (!P.worldStatus(s, rid, w.id) && s.influence > w.inf + 5) { P.doWorld(s, rid, w.id); break; } }
}

export interface Outcome { style: Style; difficulty: P.Difficulty; seed: number; months: number; ended: string; thriving: boolean; crisis: boolean; bankrupt: boolean; surplus: boolean; minTreasury: number; kpi: Record<P.KpiId, number>; approval: number; maxed: number; floored: number; submits: number; passes: number; avgCore: number; won: string; wonMonth: number }

/** Thriving: still in office (or died peacefully) with sound books, an approving Church and healthy core measures. */
export const THRIVE = { avg: 60, approval: 58, min: 35 };
export function isThriving(s: P.PapalState) { const avg = CORE.reduce((a, k) => a + s.kpi[k], 0) / 5; return (!s.ended || s.ended.reason === 'death' || s.ended.reason === 'triumph') && s.kpi.treasury >= 0 && P.approval(s) >= THRIVE.approval && avg >= THRIVE.avg && Math.min(...CORE.map((k) => s.kpi[k])) >= THRIVE.min; }

export function simulate(seed: number, style: Style, difficulty: P.Difficulty, months = 120): Outcome {
  const s = P.newGame({ name: 'Leo XV', origin: 'europe', trait: 'pastor', difficulty, seed }); const r = rng(seed * 31 + STYLES.indexOf(style)); const st: RunStats = { submits: 0, passes: 0, path: P.TRIUMPHS[seed % P.TRIUMPHS.length].id };
  let m = 0, minT = s.kpi.treasury, debtMonths = 0;
  for (; m < months; m++) { playMonth(s, style, r, st); if (s.ended) break; P.advanceMonth(s); minT = Math.min(minT, s.kpi.treasury); if (s.kpi.treasury < 0) debtMonths++; if (s.ended) break; }
  const avg = CORE.reduce((a, k) => a + s.kpi[k], 0) / 5;
  return { style, difficulty, seed, months: m, ended: s.ended?.reason ?? 'alive', thriving: isThriving(s), crisis: s.ended?.reason === 'crisis', bankrupt: debtMonths >= 6 || s.kpi.treasury < 0, surplus: s.kpi.treasury > 150, minTreasury: minT, kpi: { ...s.kpi }, approval: P.approval(s), maxed: CORE.filter((k) => s.kpi[k] >= 95).length, floored: CORE.filter((k) => s.kpi[k] <= 15).length, submits: st.submits, passes: st.passes, avgCore: avg, won: s.ended?.reason === 'triumph' ? (s.triumphs ?? []).slice(-1)[0] ?? '' : '', wonMonth: s.ended?.reason === 'triumph' ? m + 1 : 0 };
}

export interface Summary { difficulty: P.Difficulty; style: Style; runs: number; thriving: number; crisis: number; bankrupt: number; surplus: number; budgetPass: number | null; avgCore: number; avgTreasury: number; avgApproval: number; maxedRuns: number; flooredRuns: number }
export function summarise(difficulty: P.Difficulty, style: Style, runs = 40, months = 120): Summary {
  const o = Array.from({ length: runs }, (_, i) => simulate(i + 1, style, difficulty, months)); const pct = (n: number) => Math.round((n / runs) * 100);
  const sub = o.reduce((a, x) => a + x.submits, 0), pass = o.reduce((a, x) => a + x.passes, 0);
  return { difficulty, style, runs, thriving: pct(o.filter((x) => x.thriving).length), crisis: pct(o.filter((x) => x.crisis).length), bankrupt: pct(o.filter((x) => x.bankrupt).length), surplus: pct(o.filter((x) => x.surplus).length), budgetPass: sub ? pct2(pass, sub) : null,
    avgCore: Math.round(o.reduce((a, x) => a + x.avgCore, 0) / runs), avgTreasury: Math.round(o.reduce((a, x) => a + x.kpi.treasury, 0) / runs), avgApproval: Math.round(o.reduce((a, x) => a + x.approval, 0) / runs), maxedRuns: pct(o.filter((x) => x.maxed >= 2).length), flooredRuns: pct(o.filter((x) => x.floored >= 1).length) };
}
const pct2 = (a: number, b: number) => Math.round((a / b) * 100);

/** Build 9: wins, time to win and how reigns end, over long reigns. */
export interface WinSummary { difficulty: P.Difficulty; style: Style; runs: number; win: number; medianWinMonth: number | null; fastestWin: number | null; byPath: Record<string, number>; ended: Record<string, number> }
export function winSummary(difficulty: P.Difficulty, style: Style, runs = 40, months = 240): WinSummary {
  const o = Array.from({ length: runs }, (_, i) => simulate(i + 1, style, difficulty, months)); const pct = (n: number) => Math.round((n / runs) * 100);
  const wins = o.filter((x) => x.won).map((x) => x.wonMonth).sort((a, b) => a - b); const byPath: Record<string, number> = {}; const ended: Record<string, number> = {};
  for (const x of o) { if (x.won) byPath[x.won] = (byPath[x.won] ?? 0) + 1; ended[x.ended] = (ended[x.ended] ?? 0) + 1; }
  for (const k of Object.keys(ended)) ended[k] = pct(ended[k]);
  return { difficulty, style, runs, win: pct(wins.length), medianWinMonth: wins.length ? wins[Math.floor(wins.length / 2)] : null, fastestWin: wins.length ? wins[0] : null, byPath, ended };
}


// ---------- Build 10: playtime and idle-time model ----------
/** Estimated seconds a real player spends on each kind of step. Assumptions, documented in BUILD-10-FULL-GAME.md. */
export const SECONDS = { month: 8, matter: 25, decree: 15, action: 8, mission: 8, budget: 30, conclave: 45 };
export interface DynastyRun { seed: number; style: Style; difficulty: P.Difficulty; won: string; months: number; seconds: number; popes: number; endings: string[]; idleMonths: number; freeSeconds: number; freeIdle: number }
/** True when the player has nothing to decide and nothing they can afford or start this month. */
export function isIdle(s: P.PapalState) {
  if (s.pending.length) return false;
  if (P.DECREES.some((d) => !P.canDraft(s, d.id))) return false;
  if (P.ACTIONS.some((a) => !P.actionStatus(s, a))) return false;
  if (P.REGION_IDS.some((r) => P.WORLD_ACTIONS.some((w) => !P.worldStatus(s, r, w.id)))) return false;
  return true;
}
/** Plays a whole dynasty (successors included, as a Full Game player would) until the first triumph or maxMonths. */
export function dynastyRun(seed: number, style: Style, difficulty: P.Difficulty, maxMonths = 900): DynastyRun {
  const s = P.newGame({ name: 'Leo', origin: 'europe', trait: 'pastor', difficulty, seed }); const r = rng(seed * 31 + STYLES.indexOf(style) + 7);
  const st: RunStats = { submits: 0, passes: 0, path: P.TRIUMPHS[seed % P.TRIUMPHS.length].id };
  let sec = 0, idle = 0, popes = 1, freeSec = 0, freeIdle = 0; const endings: string[] = [];
  for (let m = 0; m < maxMonths; m++) {
    const matters = s.pending.length; const d0 = s.drafting.length + s.promulgated.length, a0 = s.stats.actions, w0 = s.stats.world, b0 = st.submits;
    if (isIdle(s)) { idle++; if (m < P.FREE_MONTHS) freeIdle++; }
    playMonth(s, style, r, st);
    const t = SECONDS.month + matters * SECONDS.matter + Math.max(0, s.drafting.length + s.promulgated.length - d0) * SECONDS.decree + (s.stats.actions - a0) * SECONDS.action + (s.stats.world - w0) * SECONDS.mission + (st.submits - b0) * SECONDS.budget;
    sec += t; if (m < P.FREE_MONTHS) freeSec += t;
    if (!s.ended) P.advanceMonth(s);
    if (s.ended) { endings.push(s.ended.reason); if (s.ended.reason === 'triumph') return { seed, style, difficulty, won: (s.triumphs ?? []).slice(-1)[0] ?? '', months: m + 1, seconds: sec, popes, endings, idleMonths: idle, freeSeconds: freeSec, freeIdle };
      const c = P.candidates(s)[0]; P.successor(s, c, 'Gregory ' + (popes + 1)); popes++; sec += SECONDS.conclave; }
  }
  return { seed, style, difficulty, won: '', months: maxMonths, seconds: sec, popes, endings, idleMonths: idle, freeSeconds: freeSec, freeIdle };
}
