import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest';
import { createRequire } from 'module';
import { readFileSync } from 'fs';
import * as P from '../src/papal/engine';
import * as E from '../src/papal/endings';
import { GAME_CENTER_ACHIEVEMENTS } from '../src/ui/gameCenter';
import { parseDeepLink } from '../src/ui/growth';

const h = vi.hoisted(() => ({ auth: false, native: null as any }));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
const nodeModule = createRequire(import.meta.url)('module') as { _load: (request: string, ...args: unknown[]) => unknown };
const originalLoad = nodeModule._load;
nodeModule._load = function (request: string, ...args: unknown[]) {
  if (request === '../../modules/game-center') return { GameCenterNativeModule: h.native };
  return originalLoad.call(this, request, ...args);
};
afterAll(() => { nodeModule._load = originalLoad; });

beforeEach(() => {
  h.auth = false;
  h.native = {
    authenticate: vi.fn(async () => { h.auth = true; return true; }),
    isAuthenticated: vi.fn(() => h.auth),
    setAccessPointVisible: vi.fn(),
    reportAchievement: vi.fn(async () => true),
    submitScore: vi.fn(async () => true),
    showDashboard: vi.fn(async () => true),
  };
});

const fresh = (name = 'Leo') => { const s = P.newGame({ name, origin: 'europe', trait: 'pastor', difficulty: 'normal', seed: 9 }); s.pending = []; return s; };

function memory() {
  const data = new Map<string, string>();
  const f = { readFail: false, writeFail: false };
  return {
    data, f,
    getItem: async (k: string) => { if (f.readFail) throw new Error('read'); return data.get(k) ?? null; },
    setItem: async (k: string, v: string) => { if (f.writeFail) throw new Error('write'); data.set(k, v); },
  };
}

function win(id: string) {
  const s = fresh();
  s.turn = P.TRIUMPH_MIN_REIGN;
  s.pope.age = 67;
  for (const g of P.GROUP_IDS) s.groups[g] = 95;
  for (const k of P.KPI_IDS) s.kpi[k] = 95;
  for (const r of Object.values(s.regions)) { r.strength = 95; r.ties = 95; r.freedom = 95; }
  const cats: P.DecreeCat[] = ['doctrine', 'charity', 'missions', 'curia', 'peace'];
  for (const c of cats) s.promulgated.push(...P.DECREES.filter((d) => d.cat === c).slice(0, 10).map((d) => ({ id: d.id, turn: 1 })));
  s.triumph = { [id]: P.TRIUMPH_HOLD - 1 };
  for (const t of P.TRIUMPHS) if (t.id !== id) s.triumph[t.id] = -100;
  P.advanceMonth(s);
  return s;
}

function reach(id: E.EndingId): P.PapalState {
  if (P.TRIUMPHS.some((t) => t.id === id)) return win(id);
  const s = fresh();
  s.turn = 5;
  if (id === 'renounced') P.renounce(s);
  if (id === 'death') {
    s.pope.age = 2000;
    P.advanceMonth(s);
  }
  if (id === 'pushed') {
    for (const g of P.GROUP_IDS) s.groups[g] = 25;
    s.low = P.pushMonths(s) - 1;
    P.advanceMonth(s);
  }
  if (id === 'schism') { s.groups.trad = 5; s.kpi.unity = 20; P.advanceMonth(s); }
  if (id === 'crisis') { s.kpi.faith = 0; P.advanceMonth(s); }
  return s;
}

describe('Pontifex 1.3.0 endings gallery', () => {
  it('contains every triumph and every other way a pontificate ends', () => {
    expect(E.ENDINGS).toHaveLength(10);
    expect(new Set(E.ENDINGS.map((e) => e.id)).size).toBe(10);
    for (const t of P.TRIUMPHS) expect(E.ENDINGS.find((e) => e.id === t.id)?.title).toBe(t.title);
  });

  it('collects nothing while a pontificate is in progress', async () => {
    const m = memory(); const store = E.createEndingsStore(m);
    const r = await store.record(fresh());
    expect(r.added).toEqual([]); expect(E.collectedCount(r.collection)).toBe(0);
    expect(E.endingAchievementIds(r.collection)).toEqual([]);
  });

  it.each(E.ENDINGS.map((e) => e.id))('collects %s from the game engine', async (id) => {
    const s = reach(id);
    expect(E.currentEnding(s)).toBe(id);
    const m = memory(); const r = await E.createEndingsStore(m).record(s);
    expect(r.added).toEqual([id]);
    expect(r.collection.collected[id]?.pope).toBe('Leo');
  });

  it('keeps the first pope when an ending is repeated', async () => {
    const m = memory(); const store = E.createEndingsStore(m);
    const a = fresh('Leo I'); a.turn = 7; P.renounce(a);
    await store.record(a);
    const b = fresh('Gregory I'); b.turn = 12; P.renounce(b);
    const r = await store.record(b);
    expect(r.added).toEqual([]);
    expect(r.collection.collected.renounced).toEqual({ pope: 'Leo I', months: 7 });
  });

  it('persists across restarts and new dynasties', async () => {
    const m = memory();
    await E.createEndingsStore(m).record(win('unity'));
    const store = E.createEndingsStore(m);
    await store.record(fresh('Francis'));
    const s = fresh('Francis'); P.renounce(s);
    const { collection } = await store.record(s);
    expect(Object.keys(collection.collected).sort()).toEqual(['renounced', 'unity']);
    expect(E.parseEndings(m.data.get(E.ENDINGS_KEY)!)).toEqual(collection);
  });

  it('restores endings from a save made before the gallery existed', async () => {
    const s = win('peace');
    P.successor(s, P.candidates(s)[0], 'Paul I');
    s.ended = { reason: 'death', text: 'Pope Paul I has died peacefully.' };
    P.successor(s, P.candidates(s)[0], 'John I');
    P.renounce(s);
    const old = P.deserialise(P.serialise(s))!;
    const r = await E.createEndingsStore(memory()).record(old);
    expect(r.added).toEqual(['peace', 'death', 'renounced']);
    expect(r.collection.collected.peace?.pope).toBe('Leo');
    expect(r.collection.collected.death?.pope).toBe('Paul I');
    expect(r.collection.collected.renounced?.pope).toBe('John I');
  });

  it('captures an ending before the same game moves to a successor', async () => {
    const m = memory(); const store = E.createEndingsStore(m);
    const s = fresh(); s.ended = { reason: 'crisis', text: 'crisis' };
    const pending = store.record(s);
    P.successor(s, P.candidates(s)[0], 'Paul I');
    await Promise.all([pending, store.record(win('mission'))]);
    expect(Object.keys(E.parseEndings(m.data.get(E.ENDINGS_KEY)!).collected).sort()).toEqual(['crisis', 'mission']);
  });

  it('does not overwrite stored endings after a failed read, and retries failed writes', async () => {
    const m = memory();
    await E.createEndingsStore(m).record(win('unity'));
    m.f.readFail = true;
    const store = E.createEndingsStore(m);
    await store.record(win('poor'));
    expect(Object.keys(E.parseEndings(m.data.get(E.ENDINGS_KEY)!).collected)).toEqual(['unity']);
    m.f.readFail = false; m.f.writeFail = true;
    await store.load();
    expect(E.collectedCount(store.current())).toBe(2);
    m.f.writeFail = false;
    await store.load();
    expect(Object.keys(E.parseEndings(m.data.get(E.ENDINGS_KEY)!).collected).sort()).toEqual(['poor', 'unity']);
  });

  it('ignores damaged or unknown stored data', () => {
    expect(E.parseEndings(null)).toEqual(E.emptyEndings());
    expect(E.parseEndings('{bad')).toEqual(E.emptyEndings());
    expect(E.parseEndings('{"v":2,"collected":{}}')).toEqual(E.emptyEndings());
    expect(E.parseEndings('{"v":1,"collected":{"unknown":{"pope":"X"},"death":{"pope":"Leo","months":3}}}').collected)
      .toEqual({ death: { pope: 'Leo', months: 3 } });
  });

  it('awards one Game Center achievement per ending and another for the complete gallery', async () => {
    const m = memory(); const store = E.createEndingsStore(m);
    for (const e of E.ENDINGS) {
      await store.record(reach(e.id));
      const ids = E.endingAchievementIds(store.current());
      expect(ids).toContain(e.achievement);
      expect(ids.includes(E.ALL_ENDINGS_ACHIEVEMENT.id)).toBe(E.collectedCount(store.current()) === E.ENDINGS.length);
    }
    const all = [...GAME_CENTER_ACHIEVEMENTS.map((a) => a.id), ...E.endingAchievementIds(store.current())];
    expect(new Set(all).size).toBe(18);
    const points = [...GAME_CENTER_ACHIEVEMENTS, ...E.ENDINGS, E.ALL_ENDINGS_ACHIEVEMENT].reduce((n, a) => n + a.points, 0);
    expect(points).toBeLessThanOrEqual(1000);
  });

  it('queues achievements offline, keeps them after restart and reports them after sign-in', async () => {
    const m = memory();
    const ids = E.endingAchievementIds(E.collectEndings(E.emptyEndings(), reach('renounced')).collection);
    vi.resetModules();
    let gc = await import('../src/ui/gameCenter');
    await gc.configureGameCenterStore(m);
    await gc.syncEndingAchievements(ids);
    expect(h.native.authenticate).not.toHaveBeenCalled();
    expect(h.native.reportAchievement).not.toHaveBeenCalled();

    vi.resetModules();
    gc = await import('../src/ui/gameCenter');
    await gc.configureGameCenterStore(m);
    await gc.openGameCenterDashboard('achievements');
    expect(h.native.reportAchievement).toHaveBeenCalledWith('pontifex_ending_renounced', 100);
    expect(h.native.reportAchievement.mock.calls.filter((c: unknown[]) => c[0] === 'pontifex_ending_renounced')).toHaveLength(1);
  });

  it('opens the gallery from a deep link and keeps existing links working', () => {
    expect(parseDeepLink('com.modernlife.pontifex://endings')).toEqual({ route: 'endings' });
    expect(parseDeepLink('com.modernlife.pontifex://achievements')).toEqual({ route: 'achievements' });
    expect(parseDeepLink('com.modernlife.pontifex://endings/extra')).toEqual({ route: 'home' });
  });

  it('links the gallery from the title, settings and ending screens', () => {
    const app = readFileSync('App.tsx', 'utf8');
    for (const id of ['title-endings', 'settings-endings', 'ending-gallery']) expect(app).toContain(id);
    const config = JSON.parse(readFileSync('app.json', 'utf8')).expo;
    expect(config.version).toBe('1.5.0'); expect(config.ios.buildNumber).toBe('19');
  });
});
