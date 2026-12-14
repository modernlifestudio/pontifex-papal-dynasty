import { describe, it, expect } from 'vitest';
import * as P from '../src/papal/engine';
import { DECREES_2, ACTIONS_2, WORLD_ACTIONS_2, STRATEGY_EVENTS } from '../src/papal/content-strategy';
import { winSummary, simulate } from '../src/papal/autoplay';
import { FULL_GAME_FEATURES } from '../src/papal/upsell';

const fresh = (seed = 9, difficulty: P.Difficulty = 'normal') => { const s = P.newGame({ name: 'Leo', origin: 'europe', trait: 'pastor', difficulty, seed }); s.pending = []; return s; };
const sum = (fx: P.Fx) => [...Object.values(fx.k ?? {}), ...Object.values(fx.g ?? {}), ...Object.values(fx.region ?? {})] as number[];

describe('Build 9 content expansion', () => {
  it('roughly doubles the strategic choices', () => {
    expect(P.DECREES.length).toBe(131); expect(P.ACTIONS.length).toBe(60); expect(P.WORLD_ACTIONS.length).toBe(30); expect(P.EVENTS.length).toBe(260);
    expect(DECREES_2.length).toBe(45); expect(ACTIONS_2.length).toBe(12); expect(WORLD_ACTIONS_2.length).toBe(12); expect(STRATEGY_EVENTS.length).toBe(36);
  });
  it('has unique ids and titles everywhere', () => {
    for (const list of [P.DECREES, P.ACTIONS, P.WORLD_ACTIONS, P.EVENTS] as { id: string; title: string }[][]) { expect(new Set(list.map((x) => x.id)).size).toBe(list.length); expect(new Set(list.map((x) => x.title)).size).toBe(list.length); }
  });
  it('every new decree, action and mission has a real trade-off: a gain and a cost', () => {
    for (const d of DECREES_2) { const v = sum(d.fx); const cost = d.cost > 0 || v.some((x) => x < 0) || (d.ongoing && sum(d.ongoing.fx).some((x) => x < 0)); expect(v.some((x) => x > 0), d.id).toBe(true); expect(cost, d.id).toBe(true); }
    for (const a of ACTIONS_2) { expect(sum(a.fx).some((x) => x > 0), a.id).toBe(true); expect(a.cost > 0 || a.inf > 0 || sum(a.fx).some((x) => x < 0), a.id).toBe(true); }
    for (const w of WORLD_ACTIONS_2) { expect(sum(w.fx).some((x) => x > 0), w.id).toBe(true); expect(w.cost > 0 || w.inf > 0, w.id).toBe(true); }
    for (const e of STRATEGY_EVENTS) { expect(e.choices.length).toBeGreaterThanOrEqual(2); expect(e.choices.some((c) => sum(c.fx).some((x) => x < 0) || (c.fx.inf ?? 0) < 0), e.id).toBe(true); }
  });
  it('keeps a generous free edition and a real Full Game tease', () => {
    const lockedD = P.DECREES.filter((d) => d.full).length; expect(lockedD).toBe(42); expect(P.DECREES.length - lockedD).toBeGreaterThanOrEqual(85);
    expect(P.ACTIONS.filter((a) => a.full).length).toBe(18); expect(P.WORLD_ACTIONS.filter((w) => w.full).length).toBe(12);
    expect(FULL_GAME_FEATURES.map((f) => f.title + ' ' + f.body).join(' ')).toMatch(/42 more decrees.*triumph/is);
  });
});

describe('Build 9 Full Game locks', () => {
  it('locks Full Game content only in the free edition', () => {
    const s = fresh(); s.influence = 60; s.kpi.treasury = 200; const d = P.DECREES.find((x) => x.full)!; const a = P.ACTIONS.find((x) => x.full)!; const w = P.WORLD_ACTIONS.find((x) => x.full && !x.needs)!;
    s.free = true; expect(P.canDraft(s, d.id)).toMatch(/Full Game/); expect(P.actionStatus(s, a)).toMatch(/Full Game/); expect(P.worldStatus(s, 'africa', w.id)).toMatch(/Full Game/);
    s.free = false; expect(P.canDraft(s, d.id) ?? '').not.toMatch(/Full Game/); expect(P.actionStatus(s, a) ?? '').not.toMatch(/Full Game/); expect(P.worldStatus(s, 'africa', w.id) ?? '').not.toMatch(/Full Game/);
  });
});

describe('Build 9 ways to lose: factions lock actions and push the Pope out', () => {
  it('a hostile Curia stalls decrees, synods and canonisations', () => {
    const s = fresh(); s.influence = 60; s.groups.clergy = 20; s.groups.bishops = 20; s.kpi.unity = 30;
    expect(P.blocs(s).curia).toBeLessThan(P.LOCK_LEVEL); expect(P.canDraft(s, 'light-of-faith')).toMatch(/Curia is stalling/);
    expect(P.actionStatus(s, P.ACTIONS.find((a) => a.kind === 'synod')!)).toMatch(/Curia stalling/);
  });
  it('low approval cancels journeys, audiences and events', () => {
    const s = fresh(); s.influence = 60; s.kpi.treasury = 200; for (const g of P.GROUP_IDS) s.groups[g] = 30;
    expect(P.approval(s)).toBeLessThan(P.APPROVAL_LOCK); expect(P.actionStatus(s, P.ACTIONS.find((a) => a.kind === 'journey')!)).toMatch(/approval under/);
  });
  it('governments refuse most missions where ties collapse, but diplomacy stays open', () => {
    const s = fresh(); s.influence = 60; s.kpi.treasury = 200; s.regions.asia.ties = 10;
    expect(P.worldStatus(s, 'asia', 'missionaries')).toMatch(/Envoys refused/); expect(P.worldStatus(s, 'asia', 'ties')).toBeNull();
  });
  it('months of low approval gently push the Pope out, with warnings first', () => {
    const s = fresh(); for (const g of P.GROUP_IDS) s.groups[g] = 22; s.groups.clergy = 40; s.groups.bishops = 40; s.kpi.unity = 70; let warned = false;
    for (let i = 0; i < 12 && !s.ended; i++) { s.pending = []; for (const g of P.GROUP_IDS) s.groups[g] = Math.min(s.groups[g], 25); const r = P.advanceMonth(s); if (r.lines.some((l) => /urging you to resign/.test(l))) warned = true; }
    expect(warned).toBe(true); expect(s.ended?.reason).toBe('pushed'); expect(s.turn).toBe(P.pushMonths(s));
  });
  it('Gentle gives longer to recover, Hardcore less', () => { expect(P.pushMonths(fresh(1, 'easy'))).toBeGreaterThan(P.pushMonths(fresh(1, 'normal'))); expect(P.pushMonths(fresh(1, 'hard'))).toBeLessThan(P.pushMonths(fresh(1, 'normal'))); });
  it('crushing the traditionalists while the Curia is divided causes a schism', () => {
    const s = fresh(); s.groups.trad = 5; s.kpi.unity = 20; P.advanceMonth(s); expect(s.ended?.reason).toBe('schism');
  });
});

describe('Build 9 ways to win: five paths to triumph', () => {
  const strong = () => { const s = fresh(); for (const g of P.GROUP_IDS) s.groups[g] = 95; for (const k of ['faith', 'unity', 'reach', 'stability', 'authority'] as const) s.kpi[k] = 95; return s; };
  it('cannot be won in the first two years, whatever the numbers', () => {
    const s = strong(); for (let i = 0; i < P.TRIUMPH_MIN_REIGN - 1; i++) { s.pending = []; P.advanceMonth(s); } expect(s.ended).toBeUndefined(); expect(Object.values(s.triumph ?? {}).every((v) => v === 0)).toBe(true);
  });
  it('holding every goal of a path for a year ends the reign in triumph, worth a big legacy bonus', () => {
    const s = strong(); s.turn = P.TRIUMPH_MIN_REIGN; s.pope.startTurn = 0; let n = 0;
    while (!s.ended && n < 30) { s.pending = []; for (const g of P.GROUP_IDS) s.groups[g] = 95; for (const k of ['faith', 'unity', 'reach', 'stability', 'authority'] as const) s.kpi[k] = 95; P.advanceMonth(s); n++; }
    expect(s.ended?.reason).toBe('triumph'); expect(n).toBe(P.TRIUMPH_HOLD); expect(s.triumphs).toHaveLength(1); expect(s.ended?.text).toMatch(/historic triumph/);
    const before = P.legacyScore(s); const t = s.ended; s.ended = undefined; expect(before - P.legacyScore(s)).toBe(50); s.ended = t;
  });
  it('a broken streak slips back rather than resetting completely', () => {
    const s = strong(); s.turn = 40; s.triumph = { unity: 8 }; s.kpi.unity = 10; s.groups.trad = 50; s.pending = []; P.advanceMonth(s); expect(s.triumph!.unity).toBe(6);
  });
  it('no simulated player wins inside the free 30 months', () => {
    for (let seed = 1; seed <= 20; seed++) for (const st of ['thoughtful', 'strategic'] as const) { const o = simulate(seed, st, 'easy', P.FREE_MONTHS); expect(o.won).toBe(''); }
  });
  it('Standard is hard to win in one reign: focused play wins about half the time, careless play almost never', () => {
    const st = winSummary('normal', 'strategic', 40, 240), th = winSummary('normal', 'thoughtful', 40, 240), ca = winSummary('normal', 'casual', 40, 240);
    // Build 10: one reign is rarely enough unless you chase a path; see build10 for whole-dynasty playtime.
    expect(st.win).toBeGreaterThanOrEqual(35); expect(st.win).toBeLessThanOrEqual(80); expect(th.win).toBeLessThanOrEqual(50); expect(ca.win).toBeLessThanOrEqual(5);
    expect(st.fastestWin!).toBeGreaterThan(P.FREE_MONTHS); expect(st.medianWinMonth!).toBeGreaterThanOrEqual(60);
  });
  it('Hardcore triumphs are rare; Gentle ones are common for careful players', () => {
    expect(winSummary('hard', 'strategic', 40, 240).win).toBeLessThanOrEqual(30); expect(winSummary('easy', 'thoughtful', 40, 240).win).toBeGreaterThanOrEqual(70);
  });
});

describe('Build 9 menu counters', () => {
  it('counts what the dynasty has discovered against the totals', () => {
    const s = fresh(); s.influence = 60; s.kpi.treasury = 200; const c0 = P.discovery(s); expect(c0.decrees).toEqual({ n: 0, total: 131, locked: 42 }); expect(c0.triumphs.total).toBe(5);
    const a = P.ACTIONS.find((x) => !P.actionStatus(s, x))!; P.doAction(s, a.id); P.doWorld(s, 'africa', 'relief'); const c1 = P.discovery(s); expect(c1.actions.n).toBe(1); expect(c1.missions.n).toBe(1);
    expect(P.discovery(null).matters).toEqual({ n: 0, total: 260, locked: 0 });
  });
  it('old saves get counters rebuilt from their history', () => {
    const s = fresh(); s.influence = 60; s.kpi.treasury = 200; P.doWorld(s, 'africa', 'relief'); s.promulgated.push({ id: 'light-of-faith', turn: 0 }); delete s.codex;
    const m = P.deserialise(P.serialise(s))!; expect(m.codex!.d).toEqual(['light-of-faith']); expect(m.codex!.w).toEqual(['relief']);
  });
});
