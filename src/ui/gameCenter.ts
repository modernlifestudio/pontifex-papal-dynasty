import { Platform } from 'react-native';
import type { PapalState } from '../papal/types';
import { legacyScore, monthlyNet } from '../papal/engine';
import type { GameCenterDashboardState, GameCenterNative } from '../../modules/game-center';

export const GAME_CENTER_LEADERBOARD_ID = 'pontifex_campaign_score';
export const GAME_CENTER_CHALLENGE_ID = 'pontifex_historic_campaign_challenge';

export interface GameCenterAchievementDef {
  id: string;
  title: string;
  points: number;
  progress: (s: PapalState) => number;
}

/** Seven Game Center achievements mapped to real PapalState triggers (550 points total, max 100 each). */
export const GAME_CENTER_ACHIEVEMENTS: GameCenterAchievementDef[] = [
  {
    id: 'pontifex_first_conclave',
    title: 'First Conclave',
    points: 50,
    progress: (s) => (s.turn >= 1 ? 100 : 0),
  },
  {
    id: 'pontifex_shepherd_flock',
    title: 'Shepherd of the Flock',
    points: 75,
    progress: (s) => (s.completed >= 1 ? 100 : 0),
  },
  {
    id: 'pontifex_keeper_treasury',
    title: 'Keeper of the Treasury',
    points: 75,
    progress: (s) => (s.turn >= 12 && s.turn % 12 === 0 && s.kpi.treasury > 0 && monthlyNet(s) >= 0 ? 100 : 0),
  },
  {
    id: 'pontifex_builder_christendom',
    title: 'Builder of Christendom',
    points: 100,
    progress: (s) => Math.min(100, Math.round((s.stats.decrees / 10) * 100)),
  },
  {
    id: 'pontifex_council_called',
    title: 'Council Called',
    points: 75,
    progress: (s) => (s.stats.synods >= 1 ? 100 : 0),
  },
  {
    id: 'pontifex_global_mission',
    title: 'Global Shepherd',
    points: 75,
    progress: (s) => {
      const regions = Object.values(s.regions);
      if (!regions.length) return 0;
      const met = regions.filter((r) => r.ties >= 65).length;
      return Math.round((met / regions.length) * 100);
    },
  },
  {
    id: 'pontifex_long_pontificate',
    title: 'A Long Pontificate',
    points: 100,
    progress: (s) => {
      if (s.ended?.reason === 'triumph' || (s.triumphs?.length ?? 0) >= 1) return 100;
      return Math.min(100, Math.round(((s.turn - s.pope.startTurn) / 120) * 100));
    },
  },
];

let cachedNative: GameCenterNative | null | undefined;
function getNative(): GameCenterNative | null {
  if (Platform.OS !== 'ios') return null;
  if (cachedNative !== undefined) return cachedNative;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('../../modules/game-center') as { GameCenterNativeModule?: GameCenterNative | null };
    cachedNative = mod.GameCenterNativeModule ?? null;
  } catch {
    cachedNative = null;
  }
  return cachedNative;
}

const reportedProgress = new Map<string, number>();
let lastSubmittedScore = -1;

export function evaluateGameCenterAchievements(s: PapalState): { id: string; percent: number }[] {
  return GAME_CENTER_ACHIEVEMENTS
    .map((a) => ({ id: a.id, percent: Math.max(0, Math.min(100, a.progress(s))) }))
    .filter((x) => x.percent > 0);
}

export async function authenticateGameCenter(): Promise<boolean> {
  const n = getNative();
  if (!n) return false;
  try {
    return await n.authenticate();
  } catch {
    return false;
  }
}

export function setGameCenterAccessPoint(visible: boolean): void {
  const n = getNative();
  if (!n) return;
  try {
    n.setAccessPointVisible(visible);
  } catch {
    /* ignore */
  }
}

export async function openGameCenterDashboard(state: GameCenterDashboardState = 'default'): Promise<boolean> {
  const n = getNative();
  if (!n) return false;
  try {
    if (!n.isAuthenticated()) {
      const ok = await n.authenticate();
      if (!ok) return false;
    }
    return await n.showDashboard(state);
  } catch {
    return false;
  }
}

export async function syncGameCenter(s: PapalState): Promise<void> {
  const n = getNative();
  if (!n || !n.isAuthenticated()) return;
  const items = evaluateGameCenterAchievements(s);
  for (const item of items) {
    const prev = reportedProgress.get(item.id) ?? 0;
    if (item.percent > prev) {
      reportedProgress.set(item.id, item.percent);
      n.reportAchievement(item.id, item.percent).catch(() => undefined);
    }
  }
  const score = Math.max(0, Math.round(legacyScore(s)));
  if (score > 0 && (score > lastSubmittedScore || !!s.ended)) {
    lastSubmittedScore = Math.max(lastSubmittedScore, score);
    n.submitScore(GAME_CENTER_LEADERBOARD_ID, score).catch(() => undefined);
  }
}
