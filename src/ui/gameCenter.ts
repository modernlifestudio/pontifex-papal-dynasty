import { Platform } from 'react-native';
import type { PapalState } from '../papal/types';
import { ORDER_ACHIEVEMENTS as ORDERS } from '../papal/orders';
import { COLLEGE_ACHIEVEMENTS as COLLEGE } from '../papal/college';
import { CAUSE_ACHIEVEMENTS as CAUSES } from '../papal/causes';
import { legacyScore, monthlyNet } from '../papal/engine';
import type { GameCenterDashboardState, GameCenterNative } from '../../modules/game-center';

export const GAME_CENTER_LEADERBOARD_ID = 'pontifex_campaign_score';
export const GAME_CENTER_CHALLENGE_ID = 'pontifex_historic_campaign_challenge';
/** 1.1.0 leaderboards. */
export const GAME_CENTER_LONGEST_PAPACY_ID = 'pontifex_longest_papacy';
export const GAME_CENTER_FAITHFUL_REACHED_ID = 'pontifex_faithful_reached';
/** 1.2.0 Daily Audience leaderboard. */
export const GAME_CENTER_DAILY_AUDIENCE_ID = 'pontifex_daily_audience';

/** Longest single pontificate so far, in months (including past popes of this dynasty). */
export function longestPapacyMonths(s: PapalState): number {
  const past = (s.popes ?? []).map((p) => p.months ?? 0);
  return Math.max(0, s.turn - s.pope.startTurn, ...past);
}
/** Faithful reached: Global Reach (0-100) plus the average strength of the regional Churches, scaled to 0-1000. */
export function faithfulReachedScore(s: PapalState): number {
  const rs = Object.values(s.regions ?? {}); const avg = rs.length ? rs.reduce((a, r) => a + r.strength, 0) / rs.length : 0;
  return Math.max(0, Math.round((s.kpi.reach + avg) * 5));
}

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
const lastExtraScores = new Map<string, number>();
const pendingExtraScores = new Map<string, number>();

export function evaluateGameCenterAchievements(s: PapalState): { id: string; percent: number }[] {
  const orderAchievements: GameCenterAchievementDef[] = ORDERS.map((a) => ({
    id: a.id, title: a.title, points: a.points,
    progress: (g) => g.order ? Math.min(100, Math.round((g.order.members / a.members) * 100)) : 0,
  }));
  const collegeAchievements: GameCenterAchievementDef[] = COLLEGE.map((a) => ({
    id: a.id, title: a.title, points: a.points,
    progress: (g) => (a.id === 'pontifex_consistory' ? ((g.college?.consistories ?? 0) >= 1 ? 100 : 0) : Math.min(100, Math.round(((g.college?.created ?? 0) / 4) * 100))),
  }));
  const causeAchievements: GameCenterAchievementDef[] = CAUSES.map((a) => ({
    id: a.id, title: a.title, points: a.points,
    progress: (g) => (a.id === 'pontifex_cause_opened' ? ((g.causes?.length ?? 0) >= 1 ? 100 : 0) : ((g.causes ?? []).some((c) => c.stage === 'saint') ? 100 : 0)),
  }));
  return [...GAME_CENTER_ACHIEVEMENTS, ...orderAchievements, ...collegeAchievements, ...causeAchievements]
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

// ---------------------------------------------------------------- deferred sign-in
// Game Center sign-in is no longer requested at launch. It is asked once, on the first achievement
// earned, or whenever the player opens Game Center (dashboard, achievements or leaderboards).

export type GameCenterTrigger = 'launch' | 'achievement' | 'dashboard';

export function shouldAuthenticateGameCenter(trigger: GameCenterTrigger, alreadyTriedForAchievement: boolean): boolean {
  if (trigger === 'launch') return false;
  if (trigger === 'achievement') return !alreadyTriedForAchievement;
  return true;
}

export const GAME_CENTER_TRIED_KEY = 'pontifex-gc-achievement-auth-tried-v1';
export const GAME_CENTER_PENDING_KEY = 'pontifex-gc-pending-progress-v1';
export const GAME_CENTER_CONNECTED_KEY = 'pontifex-gc-connected-v1';

interface GameCenterStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

let pendingStore: GameCenterStore | null = null;
const pendingProgress = new Map<string, number>();
let pendingLoading: Promise<void> | null = null;
let writes: Promise<void> = Promise.resolve();
let pendingScore = -1;
let pendingScoreEnded = false;
let authInFlight: Promise<boolean> | null = null;

/** Lets progress earned before sign-in survive an app restart. */
export function configureGameCenterStore(store: GameCenterStore): Promise<void> {
  pendingStore = store;
  if (pendingLoading) return pendingLoading;
  pendingLoading = (async () => {
    try {
      const raw = await store.getItem(GAME_CENTER_PENDING_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as { progress?: Record<string, number>; score?: number; ended?: boolean };
      for (const [id, v] of Object.entries(saved.progress ?? {})) {
        if (typeof v === 'number' && Number.isFinite(v) && v > (pendingProgress.get(id) ?? 0)) pendingProgress.set(id, Math.min(100, v));
      }
      if (typeof saved.score === 'number' && saved.score > pendingScore) pendingScore = saved.score;
      if (saved.ended) pendingScoreEnded = true;
    } catch { /* ignore */ }
  })();
  return pendingLoading;
}

function persistPending(): Promise<void> {
  writes = writes.then(async () => {
    if (!pendingStore) return;
    if (pendingLoading) await pendingLoading;
    try {
      await pendingStore.setItem(GAME_CENTER_PENDING_KEY, JSON.stringify({ progress: Object.fromEntries(pendingProgress), score: pendingScore, ended: pendingScoreEnded }));
    } catch { /* ignore */ }
  });
  return writes;
}

async function ready(): Promise<void> { if (pendingLoading) await pendingLoading; }

export function isGameCenterSignedIn(): boolean {
  const n = getNative();
  if (!n) return false;
  try {
    return n.isAuthenticated();
  } catch {
    return false;
  }
}

/** True once any Game Center achievement has reached 100%. */
export function hasEarnedGameCenterAchievement(): boolean {
  for (const v of pendingProgress.values()) if (v >= 100) return true;
  return false;
}

/** Shares one native sign-in request between simultaneous triggers. */
function signIn(n: GameCenterNative): Promise<boolean> {
  if (n.isAuthenticated()) return Promise.resolve(true);
  if (authInFlight) return authInFlight;
  authInFlight = (async () => {
    try {
      const ok = await n.authenticate();
      if (pendingStore) {
        await pendingStore.setItem(GAME_CENTER_TRIED_KEY, '1').catch(() => undefined);
        await pendingStore.setItem(GAME_CENTER_CONNECTED_KEY, ok ? '1' : '0').catch(() => undefined);
      }
      return ok;
    } catch {
      return false;
    } finally {
      authInFlight = null;
    }
  })();
  return authInFlight;
}

export async function openGameCenterDashboard(state: GameCenterDashboardState = 'default'): Promise<boolean> {
  const n = getNative();
  if (!n) return false;
  try {
    const ok = await signIn(n);
    if (!ok) return false;
    await reportPendingGameCenter();
    return await n.showDashboard(state);
  } catch {
    return false;
  }
}

let achievementAuthTried = false;

/**
 * Called when an achievement is earned. Asks at most once; a declined sign-in is not asked again
 * automatically. A player who previously signed in is reconnected once per run, during play.
 */
export async function authenticateGameCenterForAchievement(): Promise<boolean> {
  const n = getNative();
  if (!n) return false;
  try {
    await ready();
    if (n.isAuthenticated()) { await flushGameCenter(); return true; }
    if (authInFlight) { const ok = await authInFlight; if (ok) await flushGameCenter(); return ok; }
    if (achievementAuthTried) return false;
    achievementAuthTried = true;
    let tried = false;
    let connected = false;
    if (pendingStore) {
      try {
        tried = (await pendingStore.getItem(GAME_CENTER_TRIED_KEY)) === '1';
        connected = (await pendingStore.getItem(GAME_CENTER_CONNECTED_KEY)) === '1';
      } catch { /* treat as not tried */ }
      if (tried && !connected) return false;
      if (!shouldAuthenticateGameCenter('achievement', tried && !connected)) return false;
      await pendingStore.setItem(GAME_CENTER_TRIED_KEY, '1').catch(() => undefined);
    }
    const ok = await signIn(n);
    if (ok) await flushGameCenter();
    return ok;
  } catch {
    return false;
  }
}

/** The player opened Achievements or Game Center: sign in if needed (may show the Game Center sheet), then report. */
export async function authenticateGameCenterExplicit(): Promise<boolean> {
  const n = getNative();
  if (!n) return false;
  try {
    const ok = await signIn(n);
    if (ok) { await ready(); await flushGameCenter(); }
    return ok;
  } catch {
    return false;
  }
}

/** Reports everything earned so far, including progress made before sign-in. */
export async function reportPendingGameCenter(): Promise<void> {
  try { await ready(); await flushGameCenter(); await flushAudienceScore(); } catch { /* ignore */ }
}

export async function syncGameCenter(s: PapalState): Promise<void> {
  // Remember progress even before Game Center sign-in, so it can be reported once the player signs in.
  const items = evaluateGameCenterAchievements(s);
  for (const item of items) {
    if (item.percent > (pendingProgress.get(item.id) ?? 0)) pendingProgress.set(item.id, item.percent);
  }
  rememberScore(s);
  for (const [id, v] of [[GAME_CENTER_LONGEST_PAPACY_ID, longestPapacyMonths(s)], [GAME_CENTER_FAITHFUL_REACHED_ID, faithfulReachedScore(s)]] as [string, number][]) if (v > (pendingExtraScores.get(id) ?? 0)) pendingExtraScores.set(id, v);
  await ready();
  await persistPending();
  await flushGameCenter();
}

/** Queues collected ending achievements without asking the player to sign in. */
export async function syncEndingAchievements(ids: string[]): Promise<void> {
  await ready();
  let changed = false;
  for (const id of ids) {
    if ((pendingProgress.get(id) ?? 0) < 100) { pendingProgress.set(id, 100); changed = true; }
  }
  if (changed) await persistPending();
  await flushGameCenter();
}

async function flushGameCenter(): Promise<void> {
  const n = getNative();
  if (!n || !n.isAuthenticated()) return;
  const jobs: Promise<void>[] = [];
  for (const [id, percent] of pendingProgress) {
    const prev = reportedProgress.get(id) ?? 0;
    if (percent > prev) {
      reportedProgress.set(id, percent);
      const failed = () => { if (reportedProgress.get(id) === percent) reportedProgress.set(id, prev); };
      try {
        jobs.push(n.reportAchievement(id, percent).then((ok) => { if (ok === false) failed(); }, failed));
      } catch { failed(); }
    }
  }
  jobs.push(flushScore(n));
  for (const [id, score] of pendingExtraScores) {
    if (score <= (lastExtraScores.get(id) ?? 0)) continue;
    lastExtraScores.set(id, score);
    const failed = () => { if (lastExtraScores.get(id) === score) lastExtraScores.delete(id); };
    try { jobs.push(n.submitScore(id, score).then((ok) => { if (ok === false) failed(); }, failed)); } catch { failed(); }
  }
  await Promise.all(jobs);
}

function rememberScore(s: PapalState): void {
  const score = Math.max(0, Math.round(legacyScore(s)));
  if (score > pendingScore) pendingScore = score;
  if (s.ended) pendingScoreEnded = true;
}

async function flushScore(n: GameCenterNative): Promise<void> {
  if (pendingScore > 0 && (pendingScore > lastSubmittedScore || pendingScoreEnded)) {
    const score = pendingScore;
    const ended = pendingScoreEnded;
    lastSubmittedScore = Math.max(lastSubmittedScore, score);
    pendingScoreEnded = false;
    const failed = () => { if (lastSubmittedScore === score) lastSubmittedScore = -1; if (ended) pendingScoreEnded = true; };
    try {
      const ok = await n.submitScore(GAME_CENTER_LEADERBOARD_ID, score);
      if (ok === false) failed();
    } catch { failed(); }
  }
}

// ---------------------------------------------------------------- 1.2.0 Daily Audience leaderboard
const AUDIENCE_PENDING_KEY = 'pontifex-gc-audience-score-v1';
let pendingAudienceScore = -1;

/** Submits today's Daily Audience score. Kept until Game Center sign-in if the player is not signed in. */
export async function submitAudienceScore(score: number): Promise<void> {
  const v = Math.max(0, Math.min(100, Math.round(score)));
  if (v > pendingAudienceScore) pendingAudienceScore = v;
  if (pendingStore) await pendingStore.setItem(AUDIENCE_PENDING_KEY, String(pendingAudienceScore)).catch(() => undefined);
  const n = getNative();
  if (!n || !n.isAuthenticated()) return;
  try {
    const ok = await n.submitScore(GAME_CENTER_DAILY_AUDIENCE_ID, pendingAudienceScore);
    if (ok !== false) {
      pendingAudienceScore = -1;
      if (pendingStore) await pendingStore.setItem(AUDIENCE_PENDING_KEY, '-1').catch(() => undefined);
    }
  } catch { /* retried on the next report */ }
}

export async function loadPendingAudienceScore(): Promise<void> {
  if (!pendingStore || pendingAudienceScore >= 0) return;
  try { const raw = await pendingStore.getItem(AUDIENCE_PENDING_KEY); const v = Number(raw); if (raw !== null && Number.isFinite(v) && v >= 0) pendingAudienceScore = v; } catch { /* ignore */ }
}

export async function flushAudienceScore(): Promise<void> {
  await loadPendingAudienceScore();
  if (pendingAudienceScore >= 0) await submitAudienceScore(pendingAudienceScore);
}
