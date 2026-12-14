import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as P from '../src/papal/engine';

const mk = (seed = 7, difficulty: P.Difficulty = 'normal') => P.newGame({ name: 'Leo XV', origin: 'europe', trait: 'pastor', difficulty, seed });
function bot(s: P.PapalState, smart: boolean) {
  for (const p of [...s.pending]) { const e = P.eventDef(p.id); let best = 0, bv = -1e9; e.choices.forEach((c, i) => { const v = smart ? P.fxList(c.fx).reduce((a, x) => a + x.v * (x.key === 'treasury' ? 0.3 : 1), 0) : (s.turn * 7 + i * 13) % 5; if (v > bv) { bv = v; best = i; } }); P.resolveEvent(s, p.id, best); }
  if (!smart) return;
  if (s.kpi.treasury < 40) for (const f of P.FUNDRAISERS) if (f.id !== 'bond' || s.kpi.treasury < 10) P.doFundraiser(s, f.id);
  for (const a of P.ACTIONS) if (s.kpi.treasury > 25 || !a.cost) P.doAction(s, a.id);
  for (const r of P.REGION_IDS) for (const w of P.WORLD_ACTIONS) if (s.kpi.treasury > 40) P.doWorld(s, r, w.id);
  if (s.drafting.length < P.DECREE_CAP && s.kpi.treasury > 30) { const d = P.DECREES.find((d) => !P.canDraft(s, d.id)); if (d) P.startDraft(s, d.id); }
}
function run(seed: number, months: number, smart: boolean, difficulty: P.Difficulty = 'normal') { const s = mk(seed, difficulty); let m = 0; for (; m < months; m++) { bot(s, smart); if (s.ended) break; expect(P.canAdvance(s, true).ok).toBe(true); P.advanceMonth(s); if (s.ended) break; } return { s, m }; }

describe('Papal Desk content', () => {
  it('has plenty of content in clean categories', () => {
    expect(P.DECREES.length).toBeGreaterThanOrEqual(40); expect(P.ACTIONS.length).toBe(60); expect(P.EVENTS.length).toBeGreaterThanOrEqual(45); expect(P.OBJECTIVES.length).toBeGreaterThanOrEqual(15);
    for (const c of Object.keys(P.CATEGORY_INFO)) expect(P.DECREES.filter((d) => d.cat === c).length).toBeGreaterThanOrEqual(8);
    for (const k of Object.keys(P.ACTION_KINDS)) expect(P.ACTIONS.filter((a) => a.kind === k).length).toBe(10);
  });
  it('ids are unique and every choice has a visible effect', () => {
    for (const list of [P.DECREES, P.ACTIONS, P.EVENTS, P.OBJECTIVES]) { const ids = list.map((x) => x.id); expect(new Set(ids).size).toBe(ids.length); }
    for (const e of P.EVENTS) { expect(e.choices.length).toBeGreaterThanOrEqual(2); expect(e.choices.length).toBeLessThanOrEqual(3); for (const c of e.choices) expect(P.fxList(c.fx).length).toBeGreaterThan(0); }
    for (const d of P.DECREES) { expect(P.fxList(P.decreeForecast(d)).length).toBeGreaterThan(0); expect(d.tags).not.toContain(d.cat); }
  });
  it('uses British English in player-facing text', () => {
    const txt = readFileSync('src/papal/content.ts', 'utf8') + readFileSync('src/papal/engine.ts', 'utf8') + readFileSync('App.tsx', 'utf8');
    const words = (readFileSync('src/papal/content.ts', 'utf8').match(/'[^']{12,}'/g) ?? []).join(' ');
    expect(words).not.toMatch(/\b(color|honor|favor|center|program|organization|canonization|defense)\b/i);
  });
});

describe('Papal Desk loop', () => {
  it('starts in Jan 2029, Year 1 with a first matter on the desk', () => { const s = mk(); expect(P.dateLabel(s)).toBe('Jan 2029 · Year 1'); expect(s.pending[0].id).toBe('first-blessing'); expect(s.objectives).toHaveLength(3); });
  it('blocks advancing until matters are answered, then moves one month', () => {
    const s = mk(); expect(P.canAdvance(s, true).reason).toBe('pending'); P.resolveEvent(s, 'first-blessing', 0); expect(P.canAdvance(s, true).ok).toBe(true);
    P.advanceMonth(s); expect(P.dateLabel(s)).toBe('Feb 2029 · Year 1'); expect(s.report).not.toBeNull(); expect(s.history.faith.length).toBe(2); expect(s.pending.length).toBeGreaterThan(0);
  });
  it('free edition stops after the free months and the Full Game continues', () => { const s = mk(); s.pending = []; s.turn = P.FREE_MONTHS; expect(P.canAdvance(s, false).reason).toBe('free'); expect(P.canAdvance(s, true).ok).toBe(true); });
  it('reaches Year 2 after twelve months', () => { const { s } = run(3, 12, true); expect(P.dateLabel(s)).toBe('Jan 2030 · Year 2'); });
});

describe('Treasury and Council', () => {
  it('a modest change starts comfortably passable', () => { const s = mk(); s.draft.charity = 3; const o = P.budgetOdds(s).odds; expect(o).toBeGreaterThanOrEqual(65); expect(o).toBeLessThanOrEqual(97); });
  it('bigger changes and deficits lower the odds; negotiation raises them', () => {
    const s = mk(); s.draft.charity = 5; s.draft.missions = 5; s.draft.media = 5; const big = P.budgetOdds(s).odds; s.draft.missions = 2; s.draft.media = 2; expect(big).toBeLessThan(P.budgetOdds(s).odds);
    s.draft = { ...s.draft, missions: 5, media: 5 }; const before = P.budgetOdds(s).odds; expect(P.negotiate(s, 'council')).toBeNull(); expect(P.budgetOdds(s).odds).toBeGreaterThan(before); expect(P.negotiate(s, 'council')).toMatch(/Already/);
  });
  it('approves with a good roll and rejects with a bad one, once per month', () => {
    const s = mk(); s.draft.media = 3; expect(P.submitBudget(s, 0.01).ok).toBe(true); expect(s.levers.media).toBe(3);
    s.draft.media = 4; expect(P.submitBudget(s, 0.01).ok).toBe(false); expect(s.levers.media).toBe(3);
  });
  it('live preview: more missionary funding projects more Reach and less Treasury', () => { const s = mk(); const now = P.project(s, 12); const more = P.project(s, 12, { ...s.levers, missions: 5 }); expect(more.reach[11]).toBeGreaterThan(now.reach[11]); expect(more.treasury[11]).toBeLessThan(now.treasury[11]); });
  it('heritage boosts museum income and the starting budget roughly balances', () => { const s = mk(); expect(Math.abs(P.monthlyNet(s))).toBeLessThanOrEqual(2.5); const mus = (x: P.PapalState, h: number) => P.incomeStreams(x, { levers: { ...x.levers, heritage: h }, inc: x.inc }).parts.find((p) => p.id === 'museums')!.value; expect(mus(s, 4)).toBeGreaterThan(mus(s, 2)); });
});

describe('Decrees', () => {
  it('drafting cap of three is enforced and communicated', () => {
    const s = mk(); s.influence = 60; s.kpi.treasury = 200; const ids = P.DECREES.slice(0, 4).map((d) => d.id);
    for (const id of ids.slice(0, 3)) expect(P.startDraft(s, id)).toBeNull(); expect(P.startDraft(s, ids[3])).toMatch(/desk is full/);
  });
  it('promulgates after its drafting months and applies lasting effects', () => {
    const s = mk(); s.pending = []; s.influence = 30; const d = P.decree('year-eucharist'); expect(P.startDraft(s, d.id)).toBeNull();
    for (let i = 0; i < d.months; i++) { s.pending = []; P.advanceMonth(s); }
    expect(s.promulgated.map((p) => p.id)).toContain(d.id); expect(s.ongoing.some((o) => o.label === d.title)).toBe(true); expect(s.drafting).toHaveLength(0);
  });
  it('decree fatigue raises the cost after four in a year', () => { const s = mk(); const d = P.DECREES[10]; const base = P.decreeCost(s, d).inf; s.promulgated = P.DECREES.slice(0, 4).map((x) => ({ id: x.id, turn: s.turn })); expect(P.decreeCost(s, d).inf).toBe(base + 2); });
});

describe('Faithful and World', () => {
  it('actions cost, apply and cool down; seasonal ones respect the calendar', () => {
    const s = mk(); s.influence = 20; expect(P.doAction(s, 'general-audience')).toBeNull(); expect(P.doAction(s, 'general-audience')).toMatch(/Available in/);
    expect(P.actionStatus(s, P.action('midnight-mass'))).toMatch(/December/); s.turn = 11; expect(P.actionStatus(s, P.action('midnight-mass'))).toBeNull();
    const before = s.kpi.treasury; s.turn = 0; expect(P.doAction(s, 'benefactors')).toBeNull(); expect(s.kpi.treasury).toBeGreaterThan(before);
  });
  it('world actions move regions and persecution actions need persecution', () => {
    const s = mk(); s.influence = 30; const st = s.regions.africa.strength; expect(P.doWorld(s, 'africa', 'missionaries')).toBeNull(); expect(s.regions.africa.strength).toBeGreaterThan(st);
    expect(P.worldStatus(s, 'latam', 'persecution')).toMatch(/persecuted/); expect(P.doWorld(s, 'mideast', 'persecution')).toBeNull();
  });
  it('metric inspector data: history, 6-month projection and drivers', () => { const { s } = run(5, 6, true); for (const k of P.KPI_IDS) { expect(P.project(s, 6)[k]).toHaveLength(6); expect(s.history[k].length).toBeGreaterThan(5); } expect(Object.values(s.report!.drivers).some((d) => (d ?? []).length > 0)).toBe(true); });
});

describe('Succession and saves', () => {
  it('a successor continues the dynasty after the pontificate ends', () => {
    const s = mk(); P.renounce(s); expect(P.canAdvance(s, true).reason).toBe('ended'); const c = P.candidates(s); expect(c).toHaveLength(3);
    P.successor(s, c[0], 'Gregory XVII'); expect(s.ended).toBeUndefined(); expect(s.popes).toHaveLength(1); expect(P.pontificateYear(s)).toBe(1); expect(s.pending[0].id).toBe('first-blessing');
  });
  it('saves round-trip and reject junk', () => { const { s } = run(9, 8, true); const back = P.deserialise(P.serialise(s))!; expect(back.turn).toBe(s.turn); expect(P.deserialise('{"x":1}')).toBeNull(); expect(P.deserialise('nope')).toBeNull(); });
});

describe('Balance soak (multi-year autoplay)', () => {
  it('a thoughtful player thrives for ten years without everything maxing out', () => {
    let maxed = 0, alive = 0; for (let seed = 1; seed <= 20; seed++) { const { s } = run(seed, 120, true); if (!s.ended || s.ended.reason === 'death') alive++; if (P.KPI_IDS.filter((k) => k !== 'treasury' && s.kpi[k] >= 99.5).length >= 3) maxed++;
      for (const k of P.KPI_IDS) expect(Number.isFinite(s.kpi[k])).toBe(true); expect(P.approval(s)).toBeGreaterThan(50); }
    expect(alive).toBeGreaterThanOrEqual(18); expect(maxed).toBeLessThanOrEqual(4);
  });
  it('a passive player slowly declines rather than winning by doing nothing', () => {
    let faithDown = 0; for (let seed = 1; seed <= 20; seed++) { const { s } = run(seed, 120, false); if (s.kpi.faith < 55) faithDown++; expect(s.kpi.treasury).toBeLessThan(200); }
    expect(faithDown).toBeGreaterThanOrEqual(14);
  });
  it('hardcore is harder than gentle', () => {
    let easy = 0, hard = 0; for (let seed = 1; seed <= 10; seed++) { easy += run(seed, 60, false, 'easy').s.kpi.faith; hard += run(seed, 60, false, 'hard').s.kpi.faith; } expect(hard).toBeLessThan(easy);
  });
  it('every event can appear and no month runs dry', () => { const seen = new Set<string>(); for (let seed = 1; seed <= 30; seed++) { const s = mk(seed); for (let m = 0; m < 120; m++) { s.pending.forEach((p) => seen.add(p.id)); bot(s, true); if (s.ended) break; P.advanceMonth(s); if (!s.ended) expect(s.pending.length).toBeGreaterThan(0); else break; } } const rnd = P.EVENTS.filter((e) => !e.chainOnly); expect(rnd.filter((e) => seen.has(e.id)).length).toBeGreaterThanOrEqual(rnd.length - 4); expect(P.EVENTS.filter((e) => e.chainOnly && seen.has(e.id)).length).toBeGreaterThanOrEqual(6); });
});


describe('Treasury Build 4: income streams, sliders and fundraising', () => {
  it('has five named income streams that add up to the monthly income', () => {
    const s = mk(); const inc = P.incomeStreams(s); expect(inc.parts.map((p) => p.id)).toEqual(['pence', 'museums', 'dioceses', 'investments', 'feasts']);
    for (const p of inc.parts) expect(p.value).toBeGreaterThan(0); expect(inc.total).toBeCloseTo(inc.parts.reduce((a, p) => a + p.value, 0), 0);
    expect(P.monthlyNet(s)).toBeCloseTo(inc.total - P.spending(s), 0);
  });
  it('each income slider raises its own stream', () => {
    const s = mk(); const val = (inc: Partial<Record<P.IncomeId, number>>, id: P.StreamId) => P.incomeStreams(s, { levers: s.levers, inc: { ...s.inc, ...inc } }).parts.find((p) => p.id === id)!.value;
    expect(val({ pence: 4 }, 'pence')).toBeGreaterThan(val({}, 'pence')); expect(val({ museums: 5 }, 'museums')).toBeGreaterThan(val({}, 'museums'));
    expect(val({ levy: 4 }, 'dioceses')).toBeGreaterThan(val({}, 'dioceses')); expect(val({ invest: 5 }, 'investments')).toBeGreaterThan(val({}, 'investments'));
  });
  it('streams scale with the measures they depend on', () => {
    const a = mk(), b = mk(); b.kpi.faith = 80; b.kpi.reach = 75; b.groups.clergy = 80; b.groups.bishops = 80;
    const v = (s: P.PapalState, id: P.StreamId) => P.incomeStreams(s).parts.find((p) => p.id === id)!.value;
    expect(v(b, 'pence')).toBeGreaterThan(v(a, 'pence')); expect(v(b, 'dioceses')).toBeGreaterThan(v(a, 'dioceses')); expect(v(b, 'museums')).toBeGreaterThan(v(a, 'museums'));
  });
  it('feast collections surge at Christmas, Easter and in Holy Years', () => {
    const s = mk(); s.turn = 6; const ord = P.feastIncome(s).value; s.turn = 11; expect(P.feastIncome(s).value).toBeGreaterThan(ord + 3); s.turn = 3; expect(P.feastIncome(s).reasons).toContain('Easter');
    s.turn = 4 * 12 + 6; expect(P.feastIncome(s).reasons.join()).toMatch(/Holy Year 2033/);
  });
  it('income sliders carry real trade-offs', () => {
    const base = mk(1); const hi = mk(1); hi.inc = { pence: 5, museums: 5, levy: 5, invest: 2 }; hi.pending = []; base.pending = [];
    for (let i = 0; i < 12; i++) { P.advanceMonth(base); P.advanceMonth(hi); base.pending = []; hi.pending = []; if (base.ended || hi.ended) break; }
    expect(hi.groups.laity).toBeLessThan(base.groups.laity); expect(hi.groups.bishops).toBeLessThan(base.groups.bishops); expect(hi.kpi.treasury).toBeGreaterThan(base.kpi.treasury);
    const p = mk(); p.inc.pence = 5; expect(P.influencePerMonth(p)).toBeLessThan(P.influencePerMonth(mk()));
    expect(P.dipChance(2)).toBe(0); expect(P.dipChance(5)).toBeGreaterThan(0);
  });
  it('moving any slider changes the live plan, projection and Council odds', () => {
    const s = mk(); const before = P.budgetOdds(s).odds; const net = P.monthlyNet(s, P.draftPlan(s)); s.incDraft.levy = 4;
    expect(P.budgetChange(s)).toBe(2); expect(P.monthlyNet(s, P.draftPlan(s))).toBeGreaterThan(net); expect(P.budgetOdds(s).factors.some((f) => /levy/.test(f.label))).toBe(true);
    expect(P.project(s, 12, P.draftPlan(s)).treasury[11]).toBeGreaterThan(P.project(s, 12).treasury[11]); expect(before).toBeGreaterThan(0);
    expect(P.submitBudget(s, 0.01).ok).toBe(true); expect(s.inc.levy).toBe(4);
  });
  it('a deficit plan is flagged and a balancing plan is rewarded', () => {
    const s = mk(); s.draft = { charity: 5, missions: 5, seminaries: 5, heritage: 2, media: 5, curia: 5 }; expect(P.monthlyNet(s, P.draftPlan(s))).toBeLessThan(-1); expect(P.budgetOdds(s).factors.some((f) => /Deficit/.test(f.label))).toBe(true);
    const d = mk(); d.levers.charity = 3; d.draft = { ...d.levers }; expect(P.monthlyNet(d)).toBeLessThan(1); d.incDraft.pence = 4; d.incDraft.museums = 4; expect(P.monthlyNet(d, P.draftPlan(d))).toBeGreaterThanOrEqual(1);
    expect(P.budgetOdds(d).factors.some((f) => /balances/.test(f.label))).toBe(true);
  });
  it('fundraisers raise money with cooldowns and trade-offs', () => {
    const s = mk(); s.influence = 40; for (const f of P.FUNDRAISERS) { const t0 = s.kpi.treasury; expect(P.doFundraiser(s, f.id)).toBeNull(); expect(s.kpi.treasury).toBeGreaterThan(t0); expect(P.fundStatus(s, f.id)).toMatch(/Available in|Repay/); }
    expect(s.fin.jubilee).toBe(6); expect(s.fin.savings).toBeCloseTo(0.4); expect(s.fin.bonds).toHaveLength(1);
    expect(P.spendingParts(s).find((d) => /Bond/.test(d.label))!.value).toBe(2.4); expect(P.feastIncome(s).reasons).toContain('Special Jubilee');
    const poor = mk(); poor.influence = 0; expect(P.fundStatus(poor, 'appeal')).toMatch(/Influence/);
  });
  it('the restoration bond is repaid over 12 months and then ends', () => {
    const s = mk(); s.influence = 10; P.doFundraiser(s, 'bond'); for (let i = 0; i < 12; i++) { s.pending = []; P.advanceMonth(s); } expect(s.fin.bonds).toHaveLength(0); expect(P.bondServicing(s)).toBe(0);
  });
  it('the Curia audit permanently trims running costs up to a limit', () => {
    const s = mk(); const c0 = P.spending(s); s.influence = 60; for (let i = 0; i < 4; i++) { s.cooldowns['f:audit'] = 0; P.doFundraiser(s, 'audit'); }
    expect(s.fin.savings).toBeCloseTo(P.MAX_SAVINGS); expect(P.spending(s)).toBeCloseTo(c0 - P.MAX_SAVINGS, 1); s.cooldowns['f:audit'] = 0; expect(P.fundStatus(s, 'audit')).toMatch(/No waste/);
  });
  it('old Build 3 saves gain the new finance fields', () => {
    const s = mk(); const o = JSON.parse(P.serialise(s)); delete o.inc; delete o.incDraft; delete o.fin; const back = P.deserialise(JSON.stringify(o))!;
    expect(back.inc).toEqual(P.INCOME_BASE); expect(back.fin.bonds).toEqual([]); expect(Number.isFinite(P.monthlyNet(back))).toBe(true);
  });
  it('ten-year balance: the Treasury is a real but fair challenge', () => {
    let inDebt = 0, rich = 0, used = 0; const nets: number[] = [];
    for (let seed = 1; seed <= 20; seed++) { const { s } = run(seed, 120, true); if (s.kpi.treasury < 0) inDebt++; if (s.kpi.treasury > 400) rich++; used += s.fin.dips + (s.cooldowns['f:appeal'] ? 1 : 0); nets.push(P.monthlyNet(s)); expect(Number.isFinite(s.kpi.treasury)).toBe(true); }
    expect(inDebt).toBeLessThanOrEqual(3); expect(rich).toBeLessThanOrEqual(2); expect(used).toBeGreaterThan(0);
  });
  it('a passive player drifts into a squeeze rather than piling up money', () => {
    for (let seed = 1; seed <= 10; seed++) { const { s } = run(seed, 120, false); expect(s.kpi.treasury).toBeLessThan(250); }
  });
});
