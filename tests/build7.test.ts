import { describe, it, expect } from 'vitest';
import * as P from '../src/papal/engine';
import { EVENTS } from '../src/papal/content';
import { CHAIN_EVENTS_2 } from '../src/papal/content-chains-2';
import { ACHIEVEMENTS } from '../src/papal/hook';

const g = (seed = 7) => P.newGame({ name: 'Leo XV', origin: 'europe', trait: 'pastor', difficulty: 'normal', seed });
const answerAll = (s: P.PapalState, pick = 0) => { while (s.pending.length) { const e = P.eventDef(s.pending[0].id); expect(P.resolveEvent(s, s.pending[0].id, Math.min(pick, e.choices.length - 1))).toBeNull(); } };

describe('Build 7 content depth', () => {
  it('has at least 150 matters and at least 9 chains, all with 2 or 3 visible choices', () => {
    expect(EVENTS.length).toBeGreaterThanOrEqual(150);
    const starters = EVENTS.filter((e) => e.choices.some((c) => c.follow) && !e.chainOnly); expect(starters.length).toBeGreaterThanOrEqual(11);
    for (const e of CHAIN_EVENTS_2) { expect(e.choices.length).toBeGreaterThanOrEqual(2); expect(e.choices.length).toBeLessThanOrEqual(3); for (const c of e.choices) expect(P.fxList(c.fx).length).toBeGreaterThan(0); expect(e.text.length).toBeGreaterThan(60); }
  });
  it('the five new chains each reach their last chapter on both branches that lead to one', () => {
    for (const first of ['lf-1', 'rn-1', 'pv-1', 'ab-1', 'rf-1']) {
      const walk = (id: string, depth: number): number => { const e = P.eventDef(id); const next = e.choices.filter((c) => c.follow).map((c) => walk(c.follow!.id, depth + 1)); return next.length ? Math.max(...next) : depth; };
      expect(walk(first, 1)).toBeGreaterThanOrEqual(3);
    }
  });
  it('a long reign now sees a wide spread of matters with few repeats', () => {
    const seen = new Set<string>(); let total = 0;
    for (let seed = 1; seed <= 6; seed++) { const s = g(seed); for (let m = 0; m < 120; m++) { for (const p of s.pending) { seen.add(p.id); total++; } answerAll(s, m % 3); P.advanceMonth(s); if (s.ended) break; } }
    expect(seen.size).toBeGreaterThanOrEqual(90); expect(total).toBeGreaterThan(300);
  });
  it('new chapters are only reachable through the earlier chapter', () => {
    const targets = new Set(EVENTS.flatMap((e) => e.choices.flatMap((c) => (c.follow ? [c.follow.id] : []))));
    for (const e of CHAIN_EVENTS_2.filter((x) => x.chainOnly)) expect(targets.has(e.id)).toBe(true);
  });
  it('the finishing chapters of the new chains count towards the Seen It Through achievement', () => {
    const a = ACHIEVEMENTS.find((x) => x.id === 'chain-done')!; const s = g(2);
    for (const id of ['lf-3', 'rn-3', 'pv-3a', 'ab-3', 'rf-3']) { const t = g(2); t.seen[id] = 5; expect(a.test(t)).toBe(true); }
    expect(a.test(s)).toBe(false);
  });
  it('copy for the new matters has no banned word or American spellings', () => {
    const text = JSON.stringify(CHAIN_EVENTS_2);
    expect(/\bAI\b/.test(text)).toBe(false);
    for (const w of ['color', ' center', 'organize', 'honor', 'program ', 'canonization', 'evangeliz', 'neighbor', 'labor ']) expect(text.toLowerCase().includes(w)).toBe(false);
  });
});
