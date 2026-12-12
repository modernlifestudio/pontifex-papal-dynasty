import { describe, it, expect } from 'vitest';
import { loadContent } from '../src/content/loader';
import * as G from '../src/engine';
import { autoCampaign } from '../src/engine/autoplay';
const db = loadContent();

describe('retention hooks', () => {
  it('countdowns are sorted, positive and bounded', () => {
    const s = G.newGame(db, 'medieval', 'normal', 5);
    for (let i = 0; i < 6; i++) G.advanceTurn(db, s);
    const c = G.countdowns(db, s);
    expect(c.length).toBeGreaterThan(0); expect(c.length).toBeLessThanOrEqual(6);
    for (const x of c) expect(x.turns).toBeGreaterThanOrEqual(1);
    for (let i = 1; i < c.length; i++) expect(c[i].turns).toBeGreaterThanOrEqual(c[i - 1].turns);
  });
  it('a jubilee countdown appears from the late medieval era', () => {
    const s = G.newGame(db, 'avignon', 'normal', 2);
    expect(G.countdowns(db, s).some((c) => c.kind === 'jubilee')).toBe(true);
  });
  it('danger gauges react near collapse thresholds', () => {
    const s = G.newGame(db, 'medieval', 'normal', 1);
    expect(G.dangerGauges(s).every((g) => g.level >= 0 && g.level <= 1)).toBe(true);
    s.ind.unity = 9; s.finance.debt = 1e6;
    const g = Object.fromEntries(G.dangerGauges(s).map((x) => [x.key, x]));
    expect(g.schism.status).toBe('danger'); expect(g.bankrupt.status).toBe('danger');
  });
  it('surprises are variable-ratio but deterministic per seed and turn', () => {
    const s = G.newGame(db, 'medieval', 'normal', 9); let n = 0; const kinds = new Set<string>();
    for (let t = 0; t < 400; t++) { const r = G.rollSurprise({ ...s, turn: t }); const r2 = G.rollSurprise({ ...s, turn: t }); expect(r).toEqual(r2); if (r) { n++; kinds.add(r.kind); } }
    expect(n).toBeGreaterThan(10); expect(n).toBeLessThan(80); expect(kinds.size).toBe(3);
  });
  it('near-miss nudges list only locked achievements in progress', () => {
    const s = autoCampaign(db, 'medieval', 'normal', 'missionary', 60, 4);
    for (const x of G.nearMisses(s)) { expect(s.achievements).not.toContain(x.a.id); expect(x.progress).toBeGreaterThanOrEqual(0.6); expect(x.progress).toBeLessThan(1); }
  });
  it('report card grades S to F with an epithet', () => {
    expect(['S', 'A', 'B', 'C', 'D', 'F'].map((_, i) => G.gradeFor(80 - i * 10))).toEqual(['S', 'A', 'B', 'C', 'D', 'F']);
    const s = autoCampaign(db, 'medieval', 'normal', 'reforming', 40, 3);
    const c = G.reportCard(db, s);
    expect(c.grade).toMatch(/^[SABCDF]$/); expect(c.epithet.startsWith('the ')).toBe(true); expect(c.composite).toBeGreaterThanOrEqual(0);
  });
  it('breaking dispatch fires during a conclave', () => {
    const s = G.newGame(db, 'medieval', 'normal', 1); G.popeDies(db, s);
    expect(G.breakingDispatch(db, s)?.tone).toBe('conclave');
  });
});
