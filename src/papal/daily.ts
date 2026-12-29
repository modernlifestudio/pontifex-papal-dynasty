// Pontifex 1.1.0 retention: a daily goal, unlockable titles, and the daily reminder offer. Pure functions.
import type { PapalState } from './types';

// ---------------------------------------------------------------- daily goal
export interface DayLog {
  /** Local calendar day, YYYY-MM-DD. */
  day: string;
  months: number; matters: number; decrees: number;
  /** Consecutive days on which the daily goal was met. */
  streak: number;
  bestStreak: number;
  lastGoalDay: string | null;
  /** Days (YYYY-MM-DD) on which the goal was met, most recent last. */
  goalDays: string[];
}
export const dayKey = (d: Date = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const prevDay = (key: string) => { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(y, m - 1, d - 1)); };
export const emptyDay = (day: string): DayLog => ({ day, months: 0, matters: 0, decrees: 0, streak: 0, bestStreak: 0, lastGoalDay: null, goalDays: [] });

export function parseDayLog(json: string | null | undefined): DayLog | null {
  if (!json) return null;
  try { const o = JSON.parse(json); if (!o || typeof o.day !== 'string') return null; return { ...emptyDay(o.day), ...o, goalDays: Array.isArray(o.goalDays) ? o.goalDays : [] }; } catch { return null; }
}

/** Rolls the log over to a new day, keeping the streak only if yesterday's goal was met. */
export function rollDay(log: DayLog | null, today: string): DayLog {
  if (!log) return emptyDay(today);
  if (log.day === today) return log;
  const streakAlive = log.lastGoalDay === today || log.lastGoalDay === prevDay(today);
  return { ...log, day: today, months: 0, matters: 0, decrees: 0, streak: streakAlive ? log.streak : 0 };
}

export type DayAction = 'month' | 'matter' | 'decree';
export interface GoalDef { id: string; title: string; action: DayAction; target: number }
/** Three rotating goals, one per day, so each day asks for a little play without demanding a long session. */
export const GOALS: GoalDef[] = [
  { id: 'months', title: 'Guide the Church through 2 months', action: 'month', target: 2 },
  { id: 'matters', title: 'Answer 3 matters on your desk', action: 'matter', target: 3 },
  { id: 'decree', title: 'Promulgate a decree or advance 1 month', action: 'decree', target: 1 },
];
export function goalFor(day: string): GoalDef { const n = Math.floor(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) / 86400000); return GOALS[((n % GOALS.length) + GOALS.length) % GOALS.length]; }
export function goalProgress(log: DayLog, goal = goalFor(log.day)): number {
  if (goal.action === 'month') return Math.min(goal.target, log.months);
  if (goal.action === 'matter') return Math.min(goal.target, log.matters);
  return Math.min(goal.target, log.decrees + log.months);
}
export const goalMet = (log: DayLog) => log.goalDays.includes(log.day);

/** Records an action and returns the updated log plus whether the goal was newly met. */
export function recordDayAction(log: DayLog | null, action: DayAction, today: string): { log: DayLog; newlyMet: boolean } {
  const l = { ...rollDay(log, today) };
  if (action === 'month') l.months += 1; else if (action === 'matter') l.matters += 1; else l.decrees += 1;
  let newlyMet = false;
  if (!goalMet(l) && goalProgress(l) >= goalFor(today).target) {
    newlyMet = true;
    l.streak = l.lastGoalDay === prevDay(today) ? l.streak + 1 : 1;
    l.bestStreak = Math.max(l.bestStreak, l.streak);
    l.lastGoalDay = today; l.goalDays = [...l.goalDays, today].slice(-60);
  }
  return { log: l, newlyMet };
}

// ---------------------------------------------------------------- titles
export interface TitleDef { id: string; title: string; desc: string; earned: (s: PapalState, ctx: TitleContext) => boolean }
export interface TitleContext { packsPlayed?: string[]; bestStreak?: number }
const reign = (s: PapalState) => s.turn - s.pope.startTurn;
/** Unlockable titles, in ascending order. The highest earned title is shown beside the Pope's name. */
export const TITLES: TitleDef[] = [
  { id: 'newly-elected', title: 'Newly Elected', desc: 'Begin a pontificate.', earned: () => true },
  { id: 'pastor', title: 'Pastor of Souls', desc: 'Complete your first year.', earned: (s) => reign(s) >= 12 },
  { id: 'builder', title: 'Builder of the Church', desc: 'Promulgate five decrees.', earned: (s) => s.stats.decrees >= 5 },
  { id: 'pilgrim', title: 'Pilgrim Pope', desc: 'Make three apostolic journeys.', earned: (s) => s.stats.journeys >= 3 },
  { id: 'missionary', title: 'Missionary Pope', desc: 'Raise Global Reach to 65.', earned: (s) => s.kpi.reach >= 65 },
  { id: 'peacemaker', title: 'Peacemaker', desc: 'Raise Moral Authority to 75.', earned: (s) => s.kpi.authority >= 75 },
  { id: 'historian', title: 'Keeper of Church History', desc: 'Play a scenario pack.', earned: (_s, c) => (c.packsPlayed ?? []).length >= 1 },
  { id: 'council-father', title: 'Father of the Council', desc: 'Play all three scenario packs.', earned: (_s, c) => (c.packsPlayed ?? []).length >= 3 },
  { id: 'faithful-daily', title: 'Faithful Day by Day', desc: 'Meet the daily goal seven days in a row.', earned: (_s, c) => (c.bestStreak ?? 0) >= 7 },
  { id: 'servant', title: 'Servant of the Servants of God', desc: 'Reign for ten years or earn a triumph.', earned: (s) => reign(s) >= 120 || s.ended?.reason === 'triumph' || (s.triumphs?.length ?? 0) >= 1 },
];
export function earnedTitles(s: PapalState, ctx: TitleContext = {}): TitleDef[] { return TITLES.filter((t) => t.earned(s, ctx)); }
export function currentTitle(s: PapalState, ctx: TitleContext = {}): TitleDef { const e = earnedTitles(s, ctx); return e[e.length - 1] ?? TITLES[0]; }
export function nextTitle(s: PapalState, ctx: TitleContext = {}): TitleDef | null { return TITLES.find((t) => !t.earned(s, ctx)) ?? null; }

// ---------------------------------------------------------------- daily reminder offer
export interface DailyReminderState { enabled: boolean; hour: number; offered: boolean; declinedUntil: number }
export const DAILY_REMINDER_START: DailyReminderState = { enabled: false, hour: 19, offered: false, declinedUntil: 0 };
export const DAILY_REMINDER_HOURS = [8, 12, 18, 19, 21];
/** Ask in context: only right after the daily goal is met, at most once unless 14 days have passed since "Not now", never during onboarding or another prompt. */
export function shouldOfferDailyReminder(st: DailyReminderState, ctx: { justMetGoal: boolean; now: number; busy: boolean }): boolean {
  if (!ctx.justMetGoal || st.enabled || ctx.busy) return false;
  if (st.offered && ctx.now < st.declinedUntil) return false;
  return true;
}
