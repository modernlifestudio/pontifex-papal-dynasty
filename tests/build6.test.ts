import { describe, it, expect } from 'vitest';
import * as P from '../src/papal/engine';
import { EVENTS } from '../src/papal/content';
import { CHAIN_EVENTS } from '../src/papal/content-chains';
import { advice, pressHeadlines, newAchievements, ACHIEVEMENTS, weakest } from '../src/papal/hook';

const g = (seed = 7) => P.newGame({ name: 'Leo XV', origin: 'europe', trait: 'pastor', difficulty: 'normal', seed });
const answerAll = (s: P.PapalState, pick = 0) => { while (s.pending.length) { const e = P.eventDef(s.pending[0].id); expect(P.resolveEvent(s, s.pending[0].id, Math.min(pick, e.choices.length - 1))).toBeNull(); } };

describe('Build 6 content: story chains', () => {
  it('every follow-up points at a real chain-only event and every chain-only event is reachable', () => {
    const ids = new Set(EVENTS.map((e) => e.id)); const targets = new Set<string>();
    for (const e of EVENTS) for (const c of e.choices) if (c.follow) { expect(ids.has(c.follow.id)).toBe(true); expect(c.follow.months).toBeGreaterThan(0); targets.add(c.follow.id); }
    for (const e of EVENTS.filter((x) => x.chainOnly)) expect(targets.has(e.id)).toBe(true);
    expect(targets.size).toBeGreaterThanOrEqual(12);
  });
  it('the event pool has grown and ids and titles are unique', () => {
    expect(EVENTS.length).toBeGreaterThanOrEqual(150); expect(CHAIN_EVENTS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length); expect(new Set(EVENTS.map((e) => e.title)).size).toBe(EVENTS.length);
  });
  it('copy never uses the banned word or American spellings', () => {
    const text = JSON.stringify(CHAIN_EVENTS) + JSON.stringify(ACHIEVEMENTS.map((a) => [a.title, a.desc]));
    expect(/\bAI\b/.test(text)).toBe(false);
    for (const w of ['color', 'center', 'organize', 'honor', 'favor', 'program ', 'canonization', 'evangeliz']) expect(text.toLowerCase().includes(w)).toBe(false);
  });
  it('chain-only stages never appear at random', () => {
    const s = g(11); for (let m = 0; m < 60; m++) { for (const p of s.pending) { const e = P.eventDef(p.id); if (e.chainOnly) expect(s.seen[e.id]).toBeDefined(); } answerAll(s, 2); P.advanceMonth(s); if (s.ended) break; }
  });
  it('a follow-up answer brings the next chapter back on schedule', () => {
    const s = g(3); answerAll(s); s.pending = [{ id: 'wb-1' }]; P.resolveEvent(s, 'wb-1', 0);
    expect(s.queued).toEqual([{ id: 'wb-2a', at: s.turn + 3 }]);
    for (let i = 0; i < 3; i++) { answerAll(s); P.advanceMonth(s); }
    expect(s.pending.map((p) => p.id)).toContain('wb-2a'); expect(s.queued).toEqual([]);
  });
  it('old saves without a queue load and play on', () => {
    const s = g(5); const o = JSON.parse(P.serialise(s)); delete o.queued; const back = P.deserialise(JSON.stringify(o))!;
    expect(back.queued).toEqual([]); answerAll(back); P.advanceMonth(back); expect(back.turn).toBe(1);
  });
  it('a two-year run sees fewer repeats than before', () => {
    const s = g(21); const shown: string[] = []; for (let m = 0; m < 30; m++) { shown.push(...s.pending.map((p) => p.id)); answerAll(s, m % 3); P.advanceMonth(s); if (s.ended) break; }
    expect(new Set(shown).size / shown.length).toBeGreaterThan(0.9);
  });
});

describe('Build 6 turn hook', () => {
  it('advice names a real choice and an adviser for every matter', () => {
    const s = g(9); for (const e of EVENTS) { const a = advice(s, e.id)!; expect(a.choice).toBeGreaterThanOrEqual(0); expect(a.choice).toBeLessThan(e.choices.length); expect(a.who.length).toBeGreaterThan(5); expect(a.text).toContain(e.choices[a.choice].label.replace(/\.$/, '')); }
  });
  it('advice protects the weakest measure', () => {
    const s = g(9); s.kpi.unity = 20; expect(weakest(s)).toBe('unity');
    const a = advice(s, 'curia-leak')!; expect(P.eventDef('curia-leak').choices[a.choice].label).toBe('Invite the critics to dinner');
    s.kpi.treasury = 10; expect(weakest(s)).toBe('treasury');
  });
  it('the morning papers give two headlines every month and react to decrees and debt', () => {
    const s = g(4); for (let m = 0; m < 12; m++) { answerAll(s); P.advanceMonth(s); const h = pressHeadlines(s); expect(h.length).toBe(2); for (const x of h) { expect(x.headline.length).toBeGreaterThan(8); expect(x.headline.length).toBeLessThan(90); } }
    s.report!.lines = ['Promulgated: Year of Mercy']; expect(pressHeadlines(s)[0].headline).toContain('Year of Mercy');
    s.kpi.treasury = -5; expect(pressHeadlines(s)[0].headline).toBe('Vatican in the red, accounts show');
  });
});

describe('Build 6 achievements', () => {
  it('ids are unique and a fresh game has earned none', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length); expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(20);
    expect(newAchievements(g(), [])).toEqual([]);
  });
  it('playing earns achievements once and never twice', () => {
    const s = g(8); const have: string[] = [];
    for (let m = 0; m < 14; m++) { answerAll(s); P.advanceMonth(s); for (const a of newAchievements(s, have)) have.push(a.id); }
    expect(have).toContain('first-month'); expect(have).toContain('first-year'); expect(newAchievements(s, have)).toEqual([]);
  });
});
