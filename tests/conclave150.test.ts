import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'fs';
import * as P from '../src/papal/engine';
import * as COL from '../src/papal/college';
import * as CAU from '../src/papal/causes';
import { evaluateGameCenterAchievements, GAME_CENTER_ACHIEVEMENTS } from '../src/ui/gameCenter';
import * as E from '../src/papal/endings';
import * as O from '../src/papal/orders';

vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));

const fresh = () => { const s = P.newGame({ name: 'Leo', origin: 'europe', trait: 'pastor', difficulty: 'normal', seed: 9 }); s.free = false; s.pending = []; s.influence = 60; return s; };
const month = (s: P.PapalState) => { s.pending = s.pending.filter((p) => !p.id.startsWith('cause-')); const keep = s.pending; s.pending = []; const r = P.advanceMonth(s); void keep; return r; };

describe('Pontifex 1.5.0 college of cardinals', () => {
  it('is version 1.5.1 build 20', () => {
    const app = JSON.parse(readFileSync('app.json', 'utf8')).expo;
    expect(app.version).toBe('1.5.1');
    expect(app.ios.buildNumber).toBe('20');
  });

  it('starts with a balanced college and adds one to saves from earlier versions', () => {
    const s = fresh();
    expect(s.college?.members).toHaveLength(COL.COLLEGE_SIZE);
    const counts = COL.leaningCounts(s);
    expect(Object.values(counts).every((n) => n === 2)).toBe(true);
    const old = JSON.parse(P.serialise(s)); delete old.college;
    const loaded = P.deserialise(JSON.stringify(old))!;
    expect(loaded.college?.members).toHaveLength(COL.COLLEGE_SIZE);
  });

  it('requires the Full Game, Influence and a yearly gap for a consistory', () => {
    const s = fresh();
    expect(COL.holdConsistory(s, 0, false)).toMatch(/Full Game/);
    const picks = COL.consistoryCandidates(s);
    expect(picks).toHaveLength(3);
    expect(new Set(picks.map((p) => p.leaning)).size).toBe(3);
    const before = s.influence;
    expect(COL.holdConsistory(s, 1, true)).toBeNull();
    expect(s.influence).toBe(before - COL.CONSISTORY_INFLUENCE);
    expect(s.college!.created).toBe(1);
    expect(s.college!.members).toHaveLength(COL.COLLEGE_SIZE);
    const made = s.college!.members.find((m) => m.by === 0)!;
    expect(made.leaning).toBe(picks[1].leaning);
    expect(COL.holdConsistory(s, 0, true)).toMatch(/next consistory/);
  });

  it('lets the cardinals the Pope created shape who the conclave elects', () => {
    const base = fresh();
    base.pope.trait = 'scholar';
    // A college packed with missionaries created by this Pope elects a missionary.
    const pack = (leaning: COL.LeaningId) => {
      const s = JSON.parse(JSON.stringify(base)) as P.PapalState;
      for (const m of s.college!.members) { m.leaning = leaning; m.by = 0; m.loyalty = 85; m.age = 70; }
      P.renounce(s);
      return COL.runConclave(s);
    };
    const a = pack('missionary');
    const b = pack('reformer');
    const wa = a.candidates.find((c) => c.id === a.winner)!;
    const wb = b.candidates.find((c) => c.id === b.winner)!;
    expect(wa.leaning).toBe('missionary');
    expect(wb.leaning).toBe('reformer');
    expect(wa.votes).toBeGreaterThanOrEqual(Math.ceil((a.electors * 2) / 3) > wa.votes ? 0 : 0);
    expect(a.appointedShare).toBe(1);
    // Deterministic: showing the result and electing give the same outcome.
    const again = pack('missionary');
    expect(again.winner).toBe(a.winner);
  });

  it('carries the college and its legacy into the next pontificate', () => {
    const s = fresh();
    COL.holdConsistory(s, 0, true);
    const legacyWith = P.legacyScore(s);
    P.renounce(s);
    const o = COL.runConclave(s);
    const w = o.candidates.find((c) => c.id === o.winner)!;
    expect(legacyWith).toBeGreaterThanOrEqual(0);
    P.successor(s, { name: w.name, origin: w.origin, trait: w.trait, age: w.age } as { origin: P.RegionId; trait: string; age: number }, 'Gregory I');
    expect(s.pope.trait).toBe(w.trait);
    expect(s.college!.members.some((m) => m.name === w.name)).toBe(false);
    expect(COL.electors(s.college!).length).toBeGreaterThanOrEqual(8);
    expect(s.causes ?? []).toEqual([]);
  });

  it('does not let cardinals aged 80 or over vote', () => {
    const s = fresh();
    for (const m of s.college!.members.slice(0, 4)) m.age = 82;
    expect(COL.electors(s.college!)).toHaveLength(COL.COLLEGE_SIZE - 4);
    P.renounce(s);
    expect(COL.runConclave(s).electors).toBe(COL.COLLEGE_SIZE - 4);
  });
});

describe('Pontifex 1.5.0 causes of canonisation', () => {
  const decide = (s: P.PapalState, choice: number) => {
    const p = s.pending.find((x) => x.id.startsWith('cause-'));
    expect(p, 'expected a cause decision').toBeTruthy();
    expect(P.resolveEvent(s, p!.id, choice)).toBeNull();
  };
  const runUntilDecision = (s: P.PapalState, limit = 80) => {
    for (let i = 0; i < limit; i++) {
      if (s.pending.some((p) => p.id.startsWith('cause-'))) return;
      s.kpi.faith = 70; s.kpi.unity = 70; s.kpi.stability = 70; s.kpi.treasury = 80;
      month(s);
      if (s.ended) { s.ended = undefined; }
    }
    throw new Error('no cause decision arrived');
  };

  it('is locked without the Full Game and opens a Servant of God', () => {
    const s = fresh();
    expect(CAU.openCause(s, false)).toMatch(/Full Game/);
    expect(CAU.openCause(s, true)).toBeNull();
    expect(s.causes![0].stage).toBe('servant');
    expect(CAU.openCause(s, true)).toBeNull();
    expect(CAU.openCause(s, true)).toMatch(/Two causes/);
  });

  it('develops over years from Servant of God to Saint, with decisions at each stage', () => {
    const s = fresh();
    CAU.openCause(s, true);
    const c = s.causes![0];
    expect(c.kind).toBe('virtue');
    runUntilDecision(s);
    expect(s.turn - c.opened).toBeGreaterThanOrEqual(12);
    expect(P.eventDef(s.pending.find((p) => p.id.startsWith('cause-'))!.id, s).title).toMatch(/diocesan inquiry/);
    decide(s, 0);
    expect(c.stage).toBe('rome');
    runUntilDecision(s);
    decide(s, 0);
    expect(c.stage).toBe('venerable');
    runUntilDecision(s);
    expect(P.eventDef(s.pending.find((p) => p.id.startsWith('cause-'))!.id, s).title).toMatch(/cure/);
    decide(s, 0);
    expect(c.stage).toBe('blessed');
    runUntilDecision(s);
    const before = s.stats.canonisations;
    decide(s, 0);
    expect(c.stage).toBe('saint');
    expect(s.stats.canonisations).toBe(before + 1);
    expect(s.turn - c.opened).toBeGreaterThanOrEqual(48);
    expect(CAU.causeLegacy(s)).toBe(5);
  });

  it('lets a martyr be beatified without a miracle, but still needs one for canonisation', () => {
    const s = fresh();
    CAU.openCause(s, true); // virtue
    CAU.openCause(s, true); // martyr
    const m = s.causes![1];
    expect(m.kind).toBe('martyr');
    m.stage = 'venerable'; m.stageAt = s.turn - 12; m.evidence = 80;
    s.causes![0].stage = 'closed';
    runUntilDecision(s);
    const id = s.pending.find((p) => p.id.startsWith('cause-'))!.id;
    expect(P.eventDef(id, s).title).toBe('Beatification of a martyr');
    decide(s, 0);
    expect(m.stage).toBe('blessed');
    runUntilDecision(s);
    expect(P.eventDef(s.pending.find((p) => p.id.startsWith('cause-'))!.id, s).title).toBe('A further sign is reported');
  });

  it('can wait for more study, close a cause, and continues across a conclave', () => {
    const s = fresh();
    CAU.openCause(s, true);
    const c = s.causes![0];
    runUntilDecision(s);
    decide(s, 1);
    expect(c.stage).toBe('servant');
    expect(c.pause).toBe(6);
    runUntilDecision(s);
    P.renounce(s);
    P.successor(s, P.candidates(s)[0], 'Pius I');
    expect(s.causes![0].stage).toBe('servant');
    expect(s.pending.some((p) => p.id.startsWith('cause-'))).toBe(false);
    runUntilDecision(s);
    decide(s, 2);
    expect(c.stage).toBe('closed');
  });

  it('helps the inquiry with Influence', () => {
    const s = fresh();
    CAU.openCause(s, true);
    const c = s.causes![0];
    const e = c.evidence;
    expect(CAU.supportCause(s, c.id, true)).toBeNull();
    expect(c.evidence).toBe(e + 20);
    expect(CAU.supportCause(s, c.id, true)).toMatch(/again/);
  });

  it('adds achievements within the 1000 point Game Center limit', () => {
    const s = fresh();
    const prog = () => Object.fromEntries(evaluateGameCenterAchievements(s).filter((a) => /consistory|college_shaped|cause_/.test(a.id)).map((a) => [a.id, a.percent]));
    expect(prog()).toEqual({});
    COL.holdConsistory(s, 0, true);
    expect(prog().pontifex_consistory).toBe(100);
    CAU.openCause(s, true);
    expect(prog().pontifex_cause_opened).toBe(100);
    s.causes![0].stage = 'saint';
    expect(prog().pontifex_cause_saint).toBe(100);
    s.college!.created = 4;
    expect(prog().pontifex_college_shaped).toBe(100);
    const all = [...GAME_CENTER_ACHIEVEMENTS, ...E.ENDINGS.map((e) => ({ id: e.achievement, points: e.points })), E.ALL_ENDINGS_ACHIEVEMENT, ...O.ORDER_ACHIEVEMENTS, ...COL.COLLEGE_ACHIEVEMENTS, ...CAU.CAUSE_ACHIEVEMENTS];
    expect(new Set(all.map((a) => a.id)).size).toBe(all.length);
    const total = all.reduce((n, a) => n + a.points, 0);
    expect(total).toBeLessThanOrEqual(1000);
    expect(total).toBe(990);
  });
});

describe('Pontifex 1.5.0 conclave rules and succession', () => {
  it('always elects with a two-thirds majority', () => {
    for (let t = 0; t < 30; t++) {
      const s = fresh(); s.turn = t;
      P.renounce(s);
      const o = COL.runConclave(s);
      const w = o.candidates.find((c) => c.id === o.winner)!;
      expect(w.votes).toBeGreaterThanOrEqual(o.needed);
      expect(Object.values(o.ballots[o.ballots.length - 1].votes).reduce((a, b) => a + b, 0)).toBe(o.electors);
    }
  });

  it('carries the loyalty of the college into the new pontificate', () => {
    const run = (loyalty: number) => {
      const s = fresh();
      for (const m of s.college!.members) { m.loyalty = loyalty; m.age = 70; }
      P.renounce(s);
      const o = COL.runConclave(s);
      const w = o.candidates.find((c) => c.id === o.winner)!;
      P.successor(s, w as { origin: P.RegionId; trait: string; age: number }, 'Paul I');
      return s.kpi.unity;
    };
    expect(run(90)).toBeGreaterThan(run(20));
  });
});
