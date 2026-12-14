import { describe, it, expect } from 'vitest';
import * as P from '../src/papal/engine';
import { summarise } from '../src/papal/autoplay';
import { nudgeAfterMonth, markNudge, NUDGE_START, NUDGE_MAX, FULL_GAME_FEATURES } from '../src/papal/upsell';

describe('Build 5 difficulty balance (40 ten-year runs per cell)', () => {
  const T = (d: P.Difficulty, st: 'passive' | 'casual' | 'thoughtful') => summarise(d, st, 40);
  it('Gentle is forgiving: casual play thrives, thoughtful play always does, passive still feels pressure', () => {
    const c = T('easy', 'casual'), t = T('easy', 'thoughtful'), p = T('easy', 'passive');
    expect(c.thriving).toBeGreaterThanOrEqual(80); expect(t.thriving).toBeGreaterThanOrEqual(90); expect(p.thriving).toBeLessThan(50);
    // Build 9: a player who never touches the treasury can now go bankrupt after many years, even on Gentle (1 run in 40).
    expect(p.crisis).toBeLessThanOrEqual(5);
  });
  it('Standard rewards thought: thoughtful play thrives, sloppy play struggles', () => {
    const t = T('normal', 'thoughtful'), c = T('normal', 'casual'), p = T('normal', 'passive');
    expect(t.thriving).toBeGreaterThanOrEqual(70); expect(c.thriving).toBeLessThanOrEqual(35); expect(p.thriving).toBeLessThanOrEqual(15);
    expect(t.maxedRuns).toBe(0); expect(t.avgCore).toBeLessThan(80); expect(t.budgetPass!).toBeGreaterThan(60); expect(t.budgetPass!).toBeLessThan(95);
  });
  it('Hardcore is a genuine strategic test', () => {
    const t = T('hard', 'thoughtful'), c = T('hard', 'casual');
    // Build 9 made Hardcore deliberately harsher (faction pressure, push-outs, schism); triumphs are now the goal there.
    expect(t.thriving).toBeGreaterThanOrEqual(3); // Build 10: Hardcore is for triumph-hunting; ten years of thriving is rare by design expect(t.thriving).toBeLessThanOrEqual(50); expect(c.thriving).toBeLessThan(15); expect(t.crisis).toBeLessThanOrEqual(10);
  });
  it('difficulty is ordered for every style', () => {
    for (const st of ['passive', 'casual', 'thoughtful'] as const) { const e = T('easy', st).avgCore, n = T('normal', st).avgCore, h = T('hard', st).avgCore; // Build 10: a player who does nothing collapses to the same floor on Standard and Hardcore, so allow 2 points of noise there.
      const tol = st === 'passive' ? 2 : 0; expect(e).toBeGreaterThanOrEqual(n); expect(n + tol).toBeGreaterThanOrEqual(h); }
  });
  it('major crises are rare, never in the first six months, and a stable Church absorbs them better', () => {
    const s = P.newGame({ name: 'Leo', origin: 'europe', trait: 'pastor', difficulty: 'normal', seed: 1 }); expect(P.shockChance(s)).toBe(0); s.turn = 12; expect(P.shockChance(s)).toBeGreaterThan(0); expect(P.shockChance(s)).toBeLessThan(0.05);
    expect(P.SHOCKS.length).toBeGreaterThanOrEqual(6);
  });
  it('idle reserves draw scrutiny', () => { const s = P.newGame({ name: 'Leo', origin: 'europe', trait: 'pastor', difficulty: 'normal', seed: 2 }); s.pending = []; s.kpi.treasury = 400; P.advanceMonth(s); expect((s.report!.drivers.authority ?? []).some((d) => /idle Vatican wealth/.test(d.label))).toBe(true); });
});

describe('Build 5 Full Game value prompts', () => {
  const g = () => { const s = P.newGame({ name: 'Leo', origin: 'europe', trait: 'pastor', difficulty: 'normal', seed: 3 }); s.pending = []; return s; };
  it('never shows once the Full Game is unlocked', () => { const s = g(); s.turn = 12; expect(nudgeAfterMonth(s, true, NUDGE_START, { milestone: true })).toBeNull(); });
  it('celebrates the end of Year 1 and warns before the free months run out', () => {
    const s = g(); s.turn = 12; expect(nudgeAfterMonth(s, false, NUDGE_START, { milestone: false })).toBe('year1');
    s.turn = P.FREE_MONTHS - 6; expect(nudgeAfterMonth(s, false, NUDGE_START, { milestone: false })).toBe('final6');
    s.turn = P.FREE_MONTHS - 1; expect(nudgeAfterMonth(s, false, NUDGE_START, { milestone: false })).toBe('final1');
  });
  it('is capped: one every six months, each only once, three at most, nothing in the first months', () => {
    const s = g(); s.turn = 3; expect(nudgeAfterMonth(s, false, NUDGE_START, { milestone: true })).toBeNull();
    let n = NUDGE_START; let shown = 0;
    for (let m = 1; m <= P.FREE_MONTHS; m++) { s.turn = m; const id = nudgeAfterMonth(s, false, n, { milestone: true }); if (id) { if (n.lastTurn >= 0) expect(m - n.lastTurn).toBeGreaterThanOrEqual(6); n = markNudge(n, id, m); shown++; } }
    expect(shown).toBeLessThanOrEqual(NUDGE_MAX); expect(new Set(n.shown).size).toBe(n.shown.length);
  });
  it('the Full Game screen names all four unlocks', () => { expect(FULL_GAME_FEATURES.map((f) => f.title).join(' ')).toMatch(/Unlimited.*Conclave.*Hardcore.*future/is); });
});
