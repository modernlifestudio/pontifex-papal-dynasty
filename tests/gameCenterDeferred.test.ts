import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest';
import { createRequire } from 'module';
import { readFileSync } from 'fs';
import * as P from '../src/papal/engine';

const h = vi.hoisted(() => ({
  auth: false,
  accept: true,
  native: null as any,
}));

vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));

// Supply the native bridge to the lazily required Game Center module.
const nodeModule = createRequire(import.meta.url)('module') as {
  _load: (request: string, ...args: unknown[]) => unknown;
};
const originalLoad = nodeModule._load;
nodeModule._load = function (request: string, ...args: unknown[]) {
  if (request === '../../modules/game-center') return { GameCenterNativeModule: h.native };
  return originalLoad.call(this, request, ...args);
};
afterAll(() => { nodeModule._load = originalLoad; });

const KEY = 'pontifex-gc-pending-progress-v1';
const data = new Map<string, string>();
let readGate: Promise<void> | null = null;
let storageFails = false;
const store = {
  getItem: async (k: string) => {
    if (storageFails) throw new Error('storage unavailable');
    if (k === KEY && readGate) await readGate;
    return data.get(k) ?? null;
  },
  setItem: async (k: string, v: string) => {
    if (storageFails) throw new Error('storage unavailable');
    data.set(k, v);
  },
};

function game(turn = 1) {
  const s = P.newGame({ name: 'Leo XIV', origin: 'europe', trait: 'Pastor', difficulty: 'normal', seed: 42 });
  s.turn = turn;
  s.completed = 0;
  s.stats.decrees = 0;
  s.stats.synods = 0;
  s.ended = undefined;
  s.triumphs = [];
  for (const r of Object.values(s.regions)) r.ties = 0;
  return s;
}

async function launch(configure = true) {
  vi.resetModules();
  const gc = await import('../src/ui/gameCenter');
  if (configure) await gc.configureGameCenterStore(store);
  return gc;
}

beforeEach(() => {
  data.clear();
  readGate = null;
  storageFails = false;
  h.auth = false;
  h.accept = true;
  h.native = {
    authenticate: vi.fn(async () => { h.auth = h.accept; return h.auth; }),
    isAuthenticated: vi.fn(() => h.auth),
    setAccessPointVisible: vi.fn(),
    reportAchievement: vi.fn(async () => true),
    submitScore: vi.fn(async () => true),
    showDashboard: vi.fn(async () => true),
  };
});

describe('Deferred Game Center sign-in and progress queue', () => {
  it('queues and persists progress without signing in at launch', async () => {
    const gc = await launch();
    expect(gc.shouldAuthenticateGameCenter('launch', false)).toBe(false);
    expect(readFileSync('App.tsx', 'utf8')).not.toMatch(/\bauthenticateGameCenter\s*\(/);
    await gc.syncGameCenter(game());
    await gc.reportPendingGameCenter();
    expect(h.native.authenticate).not.toHaveBeenCalled();
    expect(h.native.reportAchievement).not.toHaveBeenCalled();
    expect(h.native.submitScore.mock.calls.filter((c: any[]) => c[0] === 'pontifex_campaign_score')).toHaveLength(0);
    const saved = JSON.parse(data.get(KEY)!);
    expect(saved.progress.pontifex_first_conclave).toBe(100);
    expect(saved.score).toBe(P.legacyScore(game()));
  });

  it('retains the highest progress when a new game starts', async () => {
    const gc = await launch();
    const s = game(10);
    s.stats.decrees = 6;
    s.completed = 3;
    await gc.syncGameCenter(s);
    await gc.syncGameCenter(game(0));
    const saved = JSON.parse(data.get(KEY)!);
    expect(saved.progress.pontifex_first_conclave).toBe(100);
    expect(saved.progress.pontifex_builder_christendom).toBe(60);
    expect(saved.progress.pontifex_shepherd_flock).toBe(100);
    expect(saved.score).toBe(P.legacyScore(s));
  });

  it('reports saved progress after a restart when the first achievement prompts sign-in', async () => {
    let gc = await launch();
    const s = game(4);
    s.stats.synods = 1;
    await gc.syncGameCenter(s);

    gc = await launch();
    expect(h.native.authenticate).not.toHaveBeenCalled();
    expect(gc.hasEarnedGameCenterAchievement()).toBe(true);
    expect(await gc.authenticateGameCenterForAchievement()).toBe(true);
    expect(h.native.authenticate).toHaveBeenCalledTimes(1);
    expect(h.native.reportAchievement).toHaveBeenCalledWith('pontifex_first_conclave', 100);
    expect(h.native.reportAchievement).toHaveBeenCalledWith('pontifex_council_called', 100);
    expect(h.native.submitScore).toHaveBeenCalledWith(gc.GAME_CENTER_LEADERBOARD_ID, P.legacyScore(s));

    const calls = h.native.reportAchievement.mock.calls.length;
    h.native.submitScore.mockClear();
    await gc.reportPendingGameCenter();
    await gc.syncGameCenter(s);
    expect(h.native.reportAchievement).toHaveBeenCalledTimes(calls);
    expect(h.native.submitScore.mock.calls.filter((c: any[]) => c[0] === 'pontifex_campaign_score')).toHaveLength(0);
  });

  it('keeps queued progress after declined sign-in and allows a later explicit sign-in', async () => {
    h.accept = false;
    let gc = await launch();
    await gc.syncGameCenter(game());
    expect(await gc.authenticateGameCenterForAchievement()).toBe(false);
    expect(await gc.authenticateGameCenterForAchievement()).toBe(false);
    expect(h.native.authenticate).toHaveBeenCalledTimes(1);
    expect(h.native.reportAchievement).not.toHaveBeenCalled();

    gc = await launch();
    expect(await gc.authenticateGameCenterForAchievement()).toBe(false);
    expect(h.native.authenticate).toHaveBeenCalledTimes(1);

    h.accept = true;
    expect(await gc.authenticateGameCenterExplicit()).toBe(true);
    expect(h.native.authenticate).toHaveBeenCalledTimes(2);
    expect(h.native.reportAchievement).toHaveBeenCalledWith('pontifex_first_conclave', 100);
  });

  it('reconnects a previously signed-in player during play', async () => {
    let gc = await launch();
    await gc.syncGameCenter(game());
    expect(await gc.authenticateGameCenterExplicit()).toBe(true);
    h.auth = false;
    h.native.authenticate.mockClear();
    h.native.reportAchievement.mockClear();

    gc = await launch();
    expect(h.native.authenticate).not.toHaveBeenCalled();
    expect(await gc.authenticateGameCenterForAchievement()).toBe(true);
    expect(h.native.reportAchievement).toHaveBeenCalledWith('pontifex_first_conclave', 100);
  });

  it('reports pending progress before opening the dashboard', async () => {
    const gc = await launch();
    await gc.syncGameCenter(game());
    let reportedBeforeOpen = false;
    h.native.showDashboard.mockImplementation(async () => {
      reportedBeforeOpen = h.native.reportAchievement.mock.calls.length > 0 && h.native.submitScore.mock.calls.length > 0;
      return true;
    });
    expect(await gc.openGameCenterDashboard('achievements')).toBe(true);
    expect(h.native.showDashboard).toHaveBeenCalledWith('achievements');
    expect(reportedBeforeOpen).toBe(true);
  });

  it('shares one sign-in request between simultaneous triggers', async () => {
    const gc = await launch();
    let resolve!: (v: boolean) => void;
    h.native.authenticate.mockImplementation(() => new Promise<boolean>((r) => { resolve = r; }));
    await gc.syncGameCenter(game());
    const a = gc.authenticateGameCenterExplicit();
    const b = gc.openGameCenterDashboard('leaderboards');
    const c = gc.authenticateGameCenterForAchievement();
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0));
    expect(h.native.authenticate).toHaveBeenCalledTimes(1);
    h.auth = true;
    resolve(true);
    expect(await Promise.all([a, b, c])).toEqual([true, true, true]);
    expect(h.native.authenticate).toHaveBeenCalledTimes(1);
  });

  it.each(['false', 'reject', 'throw'] as const)('retains failed reports for retry (%s)', async (mode) => {
    const gc = await launch();
    const s = game();
    await gc.syncGameCenter(s);
    h.auth = true;
    const fail = () => {
      if (mode === 'throw') throw new Error('native failure');
      if (mode === 'reject') return Promise.reject(new Error('offline'));
      return Promise.resolve(false);
    };
    h.native.reportAchievement.mockImplementation(fail);
    h.native.submitScore.mockImplementation(fail);
    await expect(gc.reportPendingGameCenter()).resolves.toBeUndefined();
    const attempts = h.native.reportAchievement.mock.calls.length;
    expect(attempts).toBeGreaterThan(0);

    h.native.reportAchievement.mockReset().mockResolvedValue(true);
    h.native.submitScore.mockReset().mockResolvedValue(true);
    await gc.reportPendingGameCenter();
    expect(h.native.reportAchievement).toHaveBeenCalledTimes(attempts);
    expect(h.native.reportAchievement).toHaveBeenCalledWith('pontifex_first_conclave', 100);
    expect(h.native.submitScore).toHaveBeenCalledWith(gc.GAME_CENTER_LEADERBOARD_ID, P.legacyScore(s));

    h.native.reportAchievement.mockClear();
    await gc.reportPendingGameCenter();
    expect(h.native.reportAchievement).not.toHaveBeenCalled();
  });

  it('reports a finished game once and retries a failed final score', async () => {
    const gc = await launch();
    const s = game(3);
    await gc.syncGameCenter(s);
    h.auth = true;
    await gc.reportPendingGameCenter();
    h.native.submitScore.mockClear();

    s.ended = { reason: 'renounced' } as typeof s.ended;
    await gc.syncGameCenter(s);
    expect(h.native.submitScore.mock.calls.filter((c: any[]) => c[0] === 'pontifex_campaign_score').length).toBe(1);
    await gc.reportPendingGameCenter();
    expect(h.native.submitScore.mock.calls.filter((c: any[]) => c[0] === 'pontifex_campaign_score').length).toBe(1);

    h.native.submitScore.mockClear().mockResolvedValueOnce(false);
    const later = game(20);
    later.ended = s.ended;
    await gc.syncGameCenter(later);
    expect(h.native.submitScore.mock.calls.filter((c: any[]) => c[0] === 'pontifex_campaign_score').length).toBe(1);
    await gc.reportPendingGameCenter();
    expect(h.native.submitScore.mock.calls.filter((c: any[]) => c[0] === 'pontifex_campaign_score').length).toBe(2);
  });

  it('merges progress earned while saved progress is still loading', async () => {
    data.set(KEY, JSON.stringify({ progress: { pontifex_council_called: 100, pontifex_builder_christendom: 80 }, score: 500, ended: false }));
    let release!: () => void;
    readGate = new Promise<void>((r) => { release = r; });
    const gc = await launch(false);
    const configured = gc.configureGameCenterStore(store);
    const s = game();
    s.stats.decrees = 2;
    const synced = gc.syncGameCenter(s);
    release();
    await Promise.all([configured, synced]);
    const saved = JSON.parse(data.get(KEY)!);
    expect(saved.progress).toMatchObject({
      pontifex_council_called: 100,
      pontifex_builder_christendom: 80,
      pontifex_first_conclave: 100,
    });
    expect(saved.score).toBe(500);
  });

  it('ignores invalid saved achievement values and caps progress at 100', async () => {
    data.set(KEY, JSON.stringify({ progress: {
      pontifex_council_called: 250,
      pontifex_first_conclave: '100',
      pontifex_shepherd_flock: -4,
      pontifex_builder_christendom: null,
    } }));
    const gc = await launch();
    h.auth = true;
    await gc.reportPendingGameCenter();
    expect(h.native.reportAchievement.mock.calls).toEqual([['pontifex_council_called', 100]]);
  });

  it.each(['corrupt', 'unavailable'] as const)('still reports progress when storage is %s', async (mode) => {
    if (mode === 'corrupt') data.set(KEY, '{broken');
    else storageFails = true;
    const gc = await launch();
    await expect(gc.syncGameCenter(game())).resolves.toBeUndefined();
    expect(await gc.openGameCenterDashboard()).toBe(true);
    expect(h.native.reportAchievement).toHaveBeenCalledWith('pontifex_first_conclave', 100);
  });
});
