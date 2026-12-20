import { describe, it, expect, vi } from 'vitest';
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
import * as P from '../src/papal/engine';
import {
  GAME_CENTER_ACHIEVEMENTS,
  GAME_CENTER_LEADERBOARD_ID,
  evaluateGameCenterAchievements,
  authenticateGameCenter,
  openGameCenterDashboard,
  syncGameCenter,
} from '../src/ui/gameCenter';

describe('Pontifex Game Center integration', () => {
  it('defines 7 achievements totaling <= 1000 points, each <= 100', () => {
    expect(GAME_CENTER_ACHIEVEMENTS.length).toBe(7);
    const total = GAME_CENTER_ACHIEVEMENTS.reduce((s, a) => s + a.points, 0);
    expect(total).toBe(550);
    expect(total).toBeLessThanOrEqual(1000);
    for (const a of GAME_CENTER_ACHIEVEMENTS) {
      expect(a.points).toBeGreaterThan(0);
      expect(a.points).toBeLessThanOrEqual(100);
    }
    expect(GAME_CENTER_LEADERBOARD_ID).toBe('pontifex_campaign_score');
  });

  it('triggers real gameplay achievements from PapalState', () => {
    const s = P.newGame({ name: 'Leo XIV', origin: 'europe', trait: 'Pastor', difficulty: 'normal', seed: 42 });
    expect(evaluateGameCenterAchievements(s).find((x) => x.id === 'pontifex_first_conclave')).toBeUndefined();
    s.pending = [];
    P.advanceMonth(s);
    expect(evaluateGameCenterAchievements(s).find((x) => x.id === 'pontifex_first_conclave')?.percent).toBe(100);

    s.completed = 1;
    s.stats.decrees = 10;
    s.stats.synods = 1;
    for (const r of Object.values(s.regions)) r.ties = 70;
    s.triumphs = ['renewal'];
    const evaluated = new Map(evaluateGameCenterAchievements(s).map((x) => [x.id, x.percent]));
    expect(evaluated.get('pontifex_shepherd_flock')).toBe(100);
    expect(evaluated.get('pontifex_builder_christendom')).toBe(100);
    expect(evaluated.get('pontifex_council_called')).toBe(100);
    expect(evaluated.get('pontifex_global_mission')).toBe(100);
    expect(evaluated.get('pontifex_long_pontificate')).toBe(100);
  });

  it('degrades to safe no-ops on non-iOS platforms', async () => {
    expect(await authenticateGameCenter()).toBe(false);
    expect(await openGameCenterDashboard('default')).toBe(false);
    const s = P.newGame({ name: 'Leo XIV', origin: 'europe', trait: 'Pastor', difficulty: 'normal', seed: 42 });
    await expect(syncGameCenter(s)).resolves.toBeUndefined();
  });
});
