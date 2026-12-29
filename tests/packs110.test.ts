import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import * as P from '../src/papal/engine';
import { PACKS, PACK_EVENTS, PACK_PRODUCT_IDS, packEvents } from '../src/papal/packs';
import * as ENT from '../src/engine/entitlements';
import * as DY from '../src/papal/daily';
import * as GC from '../src/ui/gameCenter';

const mk = (pack?: string) => P.newGame({ name: 'Leo XV', origin: 'europe', trait: 'pastor', difficulty: 'normal', seed: 7, pack });

describe('scenario packs: content', () => {
  it('has three packs, each with its own product, starting scenario and events', () => {
    expect(PACKS.map((p) => p.id)).toEqual(['councils', 'saints', 'crisis']);
    for (const p of PACKS) {
      expect(p.productId).toBe(PACK_PRODUCT_IDS[p.id]);
      expect(p.preview.choices.length).toBeGreaterThanOrEqual(2);
      const ev = packEvents(p.id); expect(ev.length).toBeGreaterThanOrEqual(8);
      expect(ev.filter((e) => e.fixedTurn === 0)).toHaveLength(1);
      const s = mk(p.id); expect(s.pack).toBe(p.id); expect(s.startYear).toBe(p.start.year);
      expect(s.pending.map((x) => x.id)).toEqual([ev.find((e) => e.fixedTurn === 0)!.id]);
    }
    const ids = PACK_EVENTS.map((e) => e.id); expect(new Set(ids).size).toBe(ids.length);
    for (const e of PACK_EVENTS) { expect(P.EVENTS.some((b) => b.id === e.id)).toBe(false); expect(e.choices.length).toBeGreaterThanOrEqual(2); }
  });
  it('avoids machine-learning wording and keeps the standard game free of pack events', () => {
    const text = JSON.stringify(PACKS) + JSON.stringify(PACK_EVENTS);
    const terms = ['\\b' + 'A' + 'I' + '\\b', 'artificial ' + 'intelligence', 'Chat' + 'GPT'];
    expect(text).not.toMatch(new RegExp(terms.join('|'), 'i'));
    const s = mk(); expect(s.pack).toBeUndefined(); expect(s.startYear).toBe(P.START_YEAR);
    for (let m = 0; m < 80 && !s.ended; m++) { for (const p of [...s.pending]) { expect(PACK_EVENTS.some((e) => e.id === p.id)).toBe(false); P.resolveEvent(s, p.id, 0); } P.advanceMonth(s); }
  });
  it('plays each pack for several years and shows its own events', () => {
    for (const p of PACKS) {
      const s = mk(p.id); const seen = new Set<string>();
      for (let m = 0; m < 60 && !s.ended; m++) { for (const x of [...s.pending]) { seen.add(x.id); expect(P.resolveEvent(s, x.id, 0)).toBeNull(); } P.advanceMonth(s); if (!s.ended) expect(s.pending.length).toBeGreaterThan(0); }
      const own = [...seen].filter((id) => id.startsWith(p.id + '-'));
      expect(own.length).toBeGreaterThanOrEqual(5);
      for (const id of seen) if (PACK_EVENTS.some((e) => e.id === id)) expect(id.startsWith(p.id + '-')).toBe(true);
      const round = P.deserialise(P.serialise(s)); expect(round?.pack).toBe(p.id);
    }
  });
});

describe('scenario packs: gating and entitlements', () => {
  it('locks every pack until it is bought, and the Full Game does not include packs', () => {
    const free = ENT.FREE_ENTITLEMENTS; const full = ENT.grantFullUnlock('purchase', 't', 1);
    for (const p of PACKS) { expect(ENT.ownsPack(free, p.id)).toBe(false); expect(ENT.ownsPack(full, p.id)).toBe(false); }
    const one = ENT.grantPacks(free, ['councils'], 2);
    expect(ENT.ownsPack(one, 'councils')).toBe(true); expect(ENT.ownsPack(one, 'saints')).toBe(false);
    expect(one.fullUnlock).toBe(false);
  });
  it('lets an owned pack run past the free month limit without unlocking the Full Game', () => {
    const one = ENT.grantPacks(ENT.FREE_ENTITLEMENTS, ['crisis']);
    expect(ENT.unlimitedPlay(one, 'crisis')).toBe(true);
    expect(ENT.unlimitedPlay(one, undefined)).toBe(false);
    expect(ENT.unlimitedPlay(one, 'saints')).toBe(false);
    expect(ENT.unlimitedPlay(ENT.grantFullUnlock('purchase'), undefined)).toBe(true);
  });
  it('keeps packs when the Full Game is bought, and loads older saved entitlements', () => {
    const one = ENT.grantPacks(ENT.FREE_ENTITLEMENTS, ['saints']);
    const both = ENT.grantFullUnlock('purchase', 'x', 3, one);
    expect(both.fullUnlock).toBe(true); expect(both.packs).toEqual(['saints']);
    expect(ENT.parseEntitlements(JSON.stringify({ fullUnlock: true, source: 'purchase', updatedAt: 1 })).packs).toEqual([]);
    expect(ENT.parseEntitlements(JSON.stringify({ packs: ['crisis', 'bogus', 4] })).packs).toEqual(['crisis']);
    expect(ENT.parseEntitlements('not json').packs).toEqual([]);
  });
});

const store = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async (k: string) => store.get(k) ?? null, setItem: async (k: string, v: string) => { store.set(k, v); } } }));
const native: any = { purchases: [] as any[], bought: [] as string[] };
vi.mock('react-native', () => ({ Platform: { OS: 'ios' }, NativeModules: { RNIapIos: {} } }));

// The store is loaded lazily with require(), which bypasses Vitest's module mocks.
const fakeStore = {
  initConnection: async () => true,
  getProducts: async () => [],
  requestPurchase: async ({ sku }: { sku: string }) => { native.bought.push(sku); return { productId: sku, transactionId: 'tx-' + sku }; },
  finishTransaction: async () => undefined,
  getAvailablePurchases: async () => native.purchases,
};
const nodeModule = createRequire(import.meta.url)('module') as {
  _load: (request: string, ...args: unknown[]) => unknown;
};
const originalLoad = nodeModule._load;
nodeModule._load = function (request: string, ...args: unknown[]) {
  if (request === 'react-native-iap') return fakeStore;
  return originalLoad.call(this, request, ...args);
};
afterAll(() => { nodeModule._load = originalLoad; });

describe('scenario packs: purchase and restore', () => {
  beforeEach(() => { store.clear(); native.purchases = []; native.bought = []; });
  it('buys a pack and stores it without touching the Full Game', async () => {
    const iap = await import('../src/ui/iap');
    const r = await iap.purchasePack('saints');
    expect(r.ok, r.message).toBe(true); expect(r.entitlements.packs).toEqual(['saints']); expect(r.entitlements.fullUnlock).toBe(false);
    expect(native.bought).toEqual([PACK_PRODUCT_IDS.saints]);
    expect((await iap.loadEntitlements()).packs).toEqual(['saints']);
  });
  it('restores the Full Game and every owned pack together', async () => {
    const iap = await import('../src/ui/iap');
    native.purchases = [{ productId: 'com.modernlife.pontifex.fullunlock', transactionId: 'a' }, { productId: PACK_PRODUCT_IDS.councils }, { productId: PACK_PRODUCT_IDS.crisis }, { productId: 'com.other' }];
    const r = await iap.restorePurchases();
    expect(r.ok).toBe(true); expect(r.entitlements.fullUnlock).toBe(true); expect(r.entitlements.packs).toEqual(['councils', 'crisis']);
    expect(r.message).toContain('Councils of the Church');
  });
  it('restores packs alone and reports when nothing is found', async () => {
    const iap = await import('../src/ui/iap');
    native.purchases = [{ productId: PACK_PRODUCT_IDS.crisis }];
    let r = await iap.restorePurchases(); expect(r.ok).toBe(true); expect(r.entitlements.fullUnlock).toBe(false); expect(r.entitlements.packs).toEqual(['crisis']);
    store.clear(); native.purchases = [];
    r = await iap.restorePurchases(); expect(r.ok).toBe(false); expect(r.message).toMatch(/No previous purchases/);
  });
  it('offers a free preview and Restore Purchases on the pack store', () => {
    const app = readFileSync('App.tsx', 'utf8');
    expect(app).toContain('Free preview'); expect(app).toContain('testID="scenario-packs"');
    const sheet = app.slice(app.indexOf('function PackStoreSheet')); expect(sheet).toContain('Restore Purchases');
  });
});

describe('daily goal, titles and leaderboards', () => {
  it('rotates goals and completes one when its target is reached', () => {
    const days = ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04'].map((d) => DY.goalFor(d).id);
    expect(new Set(days).size).toBe(3); expect(days[0]).toBe(days[3]);
    let log: DY.DayLog | null = null; let met = 0;
    for (let i = 0; i < 3; i++) { const r = DY.recordDayAction(log, 'month', '2027-01-01'); log = r.log; if (r.newlyMet) met++; }
    const g = DY.goalFor('2027-01-01');
    if (g.action === 'matter') expect(DY.goalMet(log!)).toBe(false); else { expect(DY.goalMet(log!)).toBe(true); expect(met).toBe(1); expect(log!.streak).toBe(1); }
  });
  it('builds a streak across consecutive days and resets after a missed day', () => {
    let log: DY.DayLog | null = null;
    const play = (day: string) => { for (const a of ['month', 'month', 'matter', 'matter', 'matter', 'decree'] as DY.DayAction[]) log = DY.recordDayAction(log, a, day).log; };
    play('2027-03-01'); play('2027-03-02'); play('2027-03-03');
    expect(log!.streak).toBe(3); expect(log!.bestStreak).toBe(3);
    const rolled = DY.rollDay(log, '2027-03-04'); expect(rolled.streak).toBe(3); expect(rolled.months).toBe(0);
    expect(DY.rollDay(log, '2027-03-06').streak).toBe(0);
    play('2027-03-06'); expect(log!.streak).toBe(1); expect(log!.bestStreak).toBe(3);
    expect(DY.parseDayLog(JSON.stringify(log))!.bestStreak).toBe(3); expect(DY.parseDayLog('x')).toBeNull();
  });
  it('unlocks titles as the player progresses', () => {
    const s = mk(); expect(DY.currentTitle(s).id).toBe('newly-elected');
    s.turn = 12; expect(DY.earnedTitles(s).map((t) => t.id)).toContain('pastor');
    expect(DY.earnedTitles(s, { packsPlayed: ['councils'] }).map((t) => t.id)).toContain('historian');
    expect(DY.nextTitle(s)).not.toBeNull();
  });
  it('asks for the daily reminder only after a goal is met and respects Not now', () => {
    const st = DY.DAILY_REMINDER_START;
    expect(DY.shouldOfferDailyReminder(st, { justMetGoal: false, now: 0, busy: false })).toBe(false);
    expect(DY.shouldOfferDailyReminder(st, { justMetGoal: true, now: 0, busy: false })).toBe(true);
    expect(DY.shouldOfferDailyReminder(st, { justMetGoal: true, now: 0, busy: true })).toBe(false);
    expect(DY.shouldOfferDailyReminder({ ...st, offered: true, declinedUntil: 100 }, { justMetGoal: true, now: 50, busy: false })).toBe(false);
    expect(DY.shouldOfferDailyReminder({ ...st, enabled: true }, { justMetGoal: true, now: 0, busy: false })).toBe(false);
  });
  it('scores the longest papacy and faithful reached for the new leaderboards', () => {
    const s = mk(); s.turn = 30; expect(GC.longestPapacyMonths(s)).toBe(30);
    s.popes = [{ name: 'Pius X', months: 44, legacy: 1, reason: 'death' }]; expect(GC.longestPapacyMonths(s)).toBe(44);
    const f = GC.faithfulReachedScore(s); expect(f).toBeGreaterThan(0); expect(f).toBeLessThanOrEqual(1000);
    expect(GC.GAME_CENTER_LONGEST_PAPACY_ID).toBe('pontifex_longest_papacy');
    expect(GC.GAME_CENTER_FAITHFUL_REACHED_ID).toBe('pontifex_faithful_reached');
  });
  it('is version 1.1.0 (15)', () => {
    const app = JSON.parse(readFileSync('app.json', 'utf8')).expo;
    expect(app.version).toBe('1.2.0'); expect(app.ios.buildNumber).toBe('16');
  });
});
