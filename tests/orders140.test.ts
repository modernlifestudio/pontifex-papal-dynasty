import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'fs';
import * as P from '../src/papal/engine';
import * as O from '../src/papal/orders';
import { FULL_GAME_FEATURES } from '../src/papal/upsell';
import { evaluateGameCenterAchievements, GAME_CENTER_ACHIEVEMENTS } from '../src/ui/gameCenter';
import * as E from '../src/papal/endings';
import { advice } from '../src/papal/hook';
import { FULL_UNLOCK_PRODUCT_ID } from '../src/engine/entitlements';

vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));

const input = { name: 'Servants of Mercy', charism: 'poor' as const, patron: 'mary' as const };
const fresh = () => { const s = P.newGame({ name: 'Leo', origin: 'europe', trait: 'pastor', difficulty: 'normal', seed: 9 }); s.free = false; s.pending = []; return s; };
const founded = (charism: P.CharismId = 'poor', patron: P.PatronId = 'mary') => {
  const s = fresh(); expect(O.foundOrder(s, { name: O.CHARISMS[charism].suggested, charism, patron }, true)).toBeNull(); return s;
};
const month = (s: P.PapalState) => { s.pending = []; return P.advanceMonth(s); };

describe('Pontifex 1.4.0 religious orders', () => {
  it('is version 1.4.0, build 18, and keeps the existing Full Game Unlock', () => {
    const app = JSON.parse(readFileSync('app.json', 'utf8')).expo;
    expect(app.version).toBe('1.4.0');
    expect(app.ios.buildNumber).toBe('18');
    expect(FULL_UNLOCK_PRODUCT_ID).toBe('com.modernlife.pontifex.fullunlock');
    expect(FULL_GAME_FEATURES.some((f) => f.title === 'Found a religious order')).toBe(true);
  });

  it('requires the Full Game Unlock and allows one order per dynasty', () => {
    const s = fresh(); s.free = true;
    const before = P.serialise(s);
    expect(O.foundOrder(s, input, false)).toContain('Full Game Unlock');
    expect(P.serialise(s)).toBe(before);
    s.free = false;
    expect(O.foundOrder(s, { ...input, name: '  Servants   of Mercy  ' }, true)).toBeNull();
    expect(s.order).toMatchObject({ ...input, founder: 'Leo', members: 12, houses: 1 });
    expect(O.foundOrder(s, input, true)).toContain('already founded');
  });

  it('rejects invalid names, charisms and patrons, and founding after an ending', () => {
    const s = fresh();
    expect(O.foundOrder(s, { ...input, name: '  ' }, true)).not.toBeNull();
    expect(O.foundOrder(s, { ...input, name: 'a'.repeat(41) }, true)).not.toBeNull();
    expect(O.foundOrder(s, { ...input, charism: 'unknown' as P.CharismId }, true)).not.toBeNull();
    expect(O.foundOrder(s, { ...input, patron: 'unknown' as P.PatronId }, true)).not.toBeNull();
    P.renounce(s);
    expect(O.foundOrder(s, input, true)).not.toBeNull();
    expect(s.order).toBeUndefined();
  });

  it('loads older saves without adding an order', () => {
    const s = fresh();
    const loaded = P.deserialise(P.serialise(s))!;
    expect(loaded.order).toBeUndefined();
    month(loaded);
    expect(loaded.pending.some((p) => p.id.startsWith('order-'))).toBe(false);
    expect(O.foundOrder(loaded, input, true)).toBeNull();
  });

  it.each(O.CHARISM_IDS)('grows and affects the Church through the %s charism', (charism) => {
    const s = founded(charism, 'benedict'), base = fresh();
    for (let i = 0; i < 3; i++) { month(s); month(base); }
    expect(s.order!.members).toBeGreaterThan(12);
    expect(s.kpi[O.CHARISMS[charism].kpi]).toBeGreaterThan(base.kpi[O.CHARISMS[charism].kpi]);
    expect(s.kpi.treasury).toBeLessThan(base.kpi.treasury);
  });

  it('gives each patron a distinct benefit and each support level different growth', () => {
    expect(new Set(O.PATRON_IDS.map((p) => JSON.stringify(O.orderMonthlyFx(founded('teaching', p))))).size).toBe(O.PATRON_IDS.length);
    const counts = (['modest', 'regular', 'generous'] as const).map((level) => {
      const s = founded('missions', 'francis');
      expect(O.setOrderSupport(s, level, false)).not.toBeNull();
      expect(O.setOrderSupport(s, level, true)).toBeNull();
      month(s); return s.order!.members;
    });
    expect(counts[0]).toBeLessThan(counts[1]);
    expect(counts[1]).toBeLessThan(counts[2]);
    const a = founded('poor', 'joseph'), b = founded('poor', 'mary');
    expect(Math.abs(O.orderMonthlyFx(a).k!.treasury!)).toBeLessThan(Math.abs(O.orderMonthlyFx(b).k!.treasury!));
  });

  it('invites vocations with Influence and a waiting period', () => {
    const s = founded(); s.influence = 20;
    expect(O.inviteVocations(s, false)).not.toBeNull();
    expect(s.influence).toBe(20);
    expect(O.inviteVocations(s, true)).toBeNull();
    expect(s.order!.members).toBe(22);
    expect(s.influence).toBe(20 - O.VOCATION_INFLUENCE);
    expect(O.inviteVocations(s, true)).toContain('again');
    s.turn += O.VOCATION_COOLDOWN; s.influence = 0;
    expect(O.inviteVocations(s, true)).toContain('Influence');
    s.influence = 20; s.order!.members = O.ORDER_MAX_MEMBERS - 2;
    expect(O.inviteVocations(s, true)).toBeNull();
    expect(s.order!.members).toBe(O.ORDER_MAX_MEMBERS);
  });

  it('includes the order in the monthly budget and projections without charging twice', () => {
    const s = founded('poor', 'francis'), base = fresh();
    const cost = -(O.orderMonthlyFx(s).k!.treasury!);
    expect(P.monthlyNet(base) - P.monthlyNet(s)).toBeCloseTo(cost, 1);
    expect(P.spending(s)).toBe(P.spending(base));
    const projected = P.project(s, 3);
    const snapshot = P.serialise(s);
    P.project(s, 3);
    expect(P.serialise(s)).toBe(snapshot);
    expect(projected.treasury[2]).toBeLessThan(P.project(base, 3).treasury[2]);
    expect(projected.authority[2]).toBeGreaterThan(P.project(base, 3).authority[2]);
  });

  it('falls back to modest support when the Treasury is short', () => {
    const s = founded('poor', 'francis');
    s.kpi.treasury = 0;
    const effects: P.Fx[] = [];
    const lines: string[] = [];
    O.tickOrder(s, (fx) => effects.push(fx), lines);
    expect(effects[0].k!.treasury).toBe(0);
    expect(s.order!.members).toBe(13);
    expect(lines[0]).toContain('modest support');
  });

  it('pauses the order if the Full Game Unlock is unavailable', () => {
    const s = founded(); s.free = true;
    for (let i = 0; i < 6; i++) month(s);
    expect(s.order!.members).toBe(12);
    expect(s.pending.some((p) => p.id.startsWith('order-'))).toBe(false);
    expect(O.setOrderSupport(s, 'generous', false)).not.toBeNull();
  });

  it.each(O.CHARISM_IDS)('brings %s events to the Papal Desk and resolves every choice', (charism) => {
    const s = founded(charism);
    s.order!.name = 'Brothers of $& Light';
    const seen = new Set<string>();
    for (let i = 0; i < 24; i++) {
      month(s);
      expect(s.ended).toBeUndefined();
      for (const p of s.pending) if (p.id.startsWith('order-')) {
        seen.add(p.id);
        expect(p.id.startsWith('order-' + charism + '-') || p.id.startsWith('order-any-')).toBe(true);
      }
    }
    expect(seen.size).toBe(6);
    expect(s.order!.members).toBeGreaterThanOrEqual(40);
    expect(s.order!.houses).toBeGreaterThan(1);
    for (const id of seen) for (let choice = 0; choice < 3; choice++) {
      const g = P.deserialise(P.serialise(s))!;
      g.pending = [{ id }];
      const e = P.eventDef(id);
      const shown = O.displayOrderEvent(g, e);
      expect(shown.text).toContain(g.order!.name);
      expect(shown.text).not.toContain('{');
      expect(advice(g, id)).not.toBeNull();
      const members = g.order!.members;
      expect(P.resolveEvent(g, id, choice)).toBeNull();
      expect(g.pending).toEqual([]);
      expect(g.order!.members).toBe(members + (e.choices[choice].members ?? 0));
    }
  });

  it('reduces relevant losses in ordinary matters without changing the original event', () => {
    const s = founded('contemplation');
    const e: P.EventDef = { id: 'test', title: 'Test', text: 'Test', choices: [{ label: 'Respond', fx: { k: { faith: -5, reach: -5 } } }] };
    expect(O.orderHelpsEvent(e, s)).toBe(true);
    const fx = O.orderEventFx(s, e, 0);
    expect(fx.k!.faith).toBe(-4);
    expect(fx.k!.reach).toBe(-5);
    expect(e.choices[0].fx.k!.faith).toBe(-5);
    s.pending = [{ id: e.id }];
    const ordinary = P.EVENTS.find((x) => x.choices.some((c) => (c.fx.k?.faith ?? 0) < 0 && !c.follow))!;
    const i = ordinary.choices.findIndex((c) => (c.fx.k?.faith ?? 0) < 0 && !c.follow);
    s.pending = [{ id: ordinary.id }];
    const expected = P.deserialise(P.serialise(s))!;
    P.applyFx(expected, O.orderEventFx(expected, ordinary, i));
    expect(P.resolveEvent(s, ordinary.id, i)).toBeNull();
    expect(s.kpi).toEqual(expected.kpi);
    s.free = true;
    expect(O.orderEventFx(s, e, 0)).toBe(e.choices[0].fx);
  });

  it('helps a growing order through one crisis per pontificate', () => {
    const s = founded(); s.order!.members = 60; s.kpi.faith = 0;
    month(s);
    expect(s.ended).toBeUndefined();
    expect(s.report!.lines.some((l) => l.includes('helping the Church through a grave crisis'))).toBe(true);
    s.kpi.faith = 0; month(s);
    expect(s.ended?.reason).toBe('crisis');
    expect(s.ended!.text).toContain(s.order!.name);
    const c = P.candidates(s)[0]; P.successor(s, c, 'Benedict I');
    s.kpi.faith = 0; month(s);
    expect(s.ended).toBeUndefined();

    const young = founded(); young.kpi.faith = 0; month(young);
    expect(young.ended?.reason).toBe('crisis');
  });

  it('adds to legacy and endings, and survives saving and succession', () => {
    const s = founded('teaching', 'therese');
    const base = fresh();
    expect(P.legacyScore(s)).toBe(P.legacyScore(base) + 2);
    s.order!.members = 200;
    expect(P.legacyScore(s)).toBe(P.legacyScore(base) + 15);
    P.renounce(s);
    expect(s.ended!.text).toContain('St Thérèse of Lisieux');
    const loaded = P.deserialise(P.serialise(s))!;
    expect(loaded.order).toEqual(s.order);
    P.successor(loaded, P.candidates(loaded)[0], 'Benedict I');
    expect(loaded.order!.founder).toBe('Leo');
    const before = loaded.order!.members;
    month(loaded);
    expect(loaded.order!.members).toBeGreaterThan(before);
  });
  it('awards order achievements within the Game Center points limit', () => {
    const s = fresh();
    const progress = () => Object.fromEntries(evaluateGameCenterAchievements(s).filter((a) => a.id.startsWith('pontifex_order_')).map((a) => [a.id, a.percent]));
    expect(progress()).toEqual({});
    O.foundOrder(s, input, true);
    expect(progress().pontifex_order_founded).toBe(100);
    s.order!.members = 100;
    expect(progress().pontifex_order_established).toBe(100);
    expect(progress().pontifex_order_flourishing).toBe(50);
    s.order!.members = 200;
    expect(progress().pontifex_order_flourishing).toBe(100);
    const all = [...GAME_CENTER_ACHIEVEMENTS, ...E.ENDINGS.map((e) => ({ id: e.achievement, points: e.points })), E.ALL_ENDINGS_ACHIEVEMENT, ...O.ORDER_ACHIEVEMENTS];
    expect(new Set(all.map((a) => a.id)).size).toBe(all.length);
    expect(all.reduce((n, a) => n + a.points, 0)).toBeLessThanOrEqual(1000);
  });
});
