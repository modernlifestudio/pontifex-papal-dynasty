// Pontifex 1.2.0 Daily Audience: one shared dilemma each UTC day, scoring, streaks and the archive.
import { AUDIENCE_DILEMMAS, type AudienceDilemma } from './audienceDilemmas';

export const AUDIENCE_STORE_LINK = 'https://apps.apple.com/app/id6846537971';
export const AUDIENCE_ARCHIVE_PRODUCT_ID = 'com.modernlife.pontifex.audience.archive';
export const AUDIENCE_ARCHIVE_FALLBACK_PRICE = '£0.99';
export const AUDIENCE_LEADERBOARD_ID = 'pontifex_daily_audience';
/** First day of Daily Audience. Earlier dates are not part of the archive. */
export const AUDIENCE_EPOCH = '2026-12-01';
export const AUDIENCE_KEY = 'pontifex.audience.v1';

export type AudienceLocale = 'en-GB' | 'en-US';

export const utcDay = (d: Date = new Date()) => d.toISOString().slice(0, 10);
export const dayNumber = (day: string) => Math.floor(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) / 86400000);
export const addDays = (day: string, n: number) => new Date((dayNumber(day) + n) * 86400000).toISOString().slice(0, 10);
export const isDay = (day: unknown): day is string => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(dayNumber(day));

function hashDay(day: string): number {
  let h = 2166136261;
  const seed = 'pontifex-daily-audience-' + day;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Deterministic shuffle of dilemma indexes for one cycle through the whole set. */
function cycleOrder(cycle: number): number[] {
  const order = AUDIENCE_DILEMMAS.map((_, i) => i);
  let s = hashDay('cycle-' + cycle) || 1;
  for (let i = order.length - 1; i > 0; i--) {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    const j = s % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** The dilemma for a UTC day. The same for everyone, and no repeat within a full cycle of the set. */
export function dilemmaForDay(day: string): AudienceDilemma {
  const n = Math.max(0, dayNumber(day) - dayNumber(AUDIENCE_EPOCH));
  const len = AUDIENCE_DILEMMAS.length;
  return AUDIENCE_DILEMMAS[cycleOrder(Math.floor(n / len))[n % len]];
}

export interface AudienceAnswer { choice: number; score: number }
export interface AudienceState {
  answers: Record<string, AudienceAnswer>;
  streak: number;
  bestStreak: number;
  /** Last UTC day counted toward the streak (today's audience, not an archive day). */
  lastStreakDay: string | null;
}
export const emptyAudience = (): AudienceState => ({ answers: {}, streak: 0, bestStreak: 0, lastStreakDay: null });

export function parseAudience(json: string | null | undefined): AudienceState {
  if (!json) return emptyAudience();
  try {
    const o = JSON.parse(json);
    const answers: Record<string, AudienceAnswer> = {};
    for (const [day, a] of Object.entries(o?.answers ?? {})) {
      const x = a as AudienceAnswer;
      if (isDay(day) && x && Number.isInteger(x.choice) && x.choice >= 0 && x.choice <= 2 && typeof x.score === 'number') answers[day] = { choice: x.choice, score: Math.max(0, Math.min(100, Math.round(x.score))) };
    }
    return { answers, streak: Math.max(0, Math.floor(Number(o?.streak) || 0)), bestStreak: Math.max(0, Math.floor(Number(o?.bestStreak) || 0)), lastStreakDay: isDay(o?.lastStreakDay) ? o.lastStreakDay : null };
  } catch { return emptyAudience(); }
}

/** Streak still alive today: counted today or yesterday. */
export function currentStreak(st: AudienceState, today: string): number {
  if (!st.lastStreakDay) return 0;
  return st.lastStreakDay === today || st.lastStreakDay === addDays(today, -1) ? st.streak : 0;
}

export function canPlayDay(day: string, today: string, archiveOwned: boolean): boolean {
  if (!isDay(day) || day > today || day < AUDIENCE_EPOCH) return false;
  return day === today || archiveOwned;
}

/** Records an answer once per day. Only today's audience extends the streak; archive days do not. */
export function answerAudience(st: AudienceState, day: string, choice: number, today: string, archiveOwned: boolean): { state: AudienceState; recorded: boolean } {
  if (!canPlayDay(day, today, archiveOwned) || st.answers[day] || !Number.isInteger(choice) || choice < 0 || choice > 2) return { state: st, recorded: false };
  const score = dilemmaForDay(day).choices[choice].score;
  const next: AudienceState = { ...st, answers: { ...st.answers, [day]: { choice, score } } };
  if (day === today) {
    next.streak = st.lastStreakDay === addDays(today, -1) ? st.streak + 1 : 1;
    next.bestStreak = Math.max(st.bestStreak, next.streak);
    next.lastStreakDay = today;
  }
  return { state: next, recorded: true };
}

/** Past days, newest first, from yesterday back to the epoch (limited for display). */
export function archiveDays(today: string, limit = 60): string[] {
  const out: string[] = [];
  for (let d = addDays(today, -1); d >= AUDIENCE_EPOCH && out.length < limit; d = addDays(d, -1)) out.push(d);
  return out;
}

export function audienceShareText(day: string, score: number, streak: number, locale: AudienceLocale = 'en-GB'): string {
  const t = audienceStrings(locale);
  const streakText = streak > 0 ? ' · ' + t.streak + ' ' + streak : '';
  return t.shareTitle + ' · ' + formatDay(day, locale) + '\n' + t.score + ': ' + score + '/100' + streakText + '\n' + t.shareInvite + '\n' + AUDIENCE_STORE_LINK;
}

export function formatDay(day: string, locale: AudienceLocale = 'en-GB'): string {
  const months = locale === 'en-US'
    ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return Number(day.slice(8, 10)) + ' ' + months[Number(day.slice(5, 7)) - 1] + ' ' + day.slice(0, 4);
}

/** Existing store locales are en-GB and en-US. Anything else uses British English. */
export function audienceLocale(tag: string | undefined | null): AudienceLocale {
  return tag && /^en[-_]US\b/i.test(tag) ? 'en-US' : 'en-GB';
}

const EN_GB = {
  dailyAudience: 'Daily Audience',
  subtitle: 'One papal dilemma each day, the same for everyone',
  streak: 'Streak',
  best: 'Best',
  score: 'Score',
  archive: 'Audience Archive',
  archiveIntro: 'Play past Daily Audiences. A one-off purchase unlocks every past day.',
  unlockArchive: 'Unlock the Audience Archive',
  restore: 'Restore Purchases',
  share: 'Share your result',
  shareTitle: 'Pontifex Daily Audience',
  shareInvite: 'Can you guide the Church wisely? Play Pontifex on the App Store:',
  back: 'Back',
  close: 'Close',
  todayDone: 'You have answered today’s audience.',
  comeBack: 'A new audience opens at midnight UTC.',
  locked: 'Past days are part of the Audience Archive.',
  conclaveParty: 'Conclave party',
  partySubtitle: '3 to 8 players · pass one phone · free',
  honour: 'Your choice is remembered.',
};
const EN_US: typeof EN_GB = {
  ...EN_GB,
  honour: 'Your choice is remembered.',
  subtitle: 'One papal dilemma each day, the same for everyone',
};
export function audienceStrings(locale: AudienceLocale = 'en-GB') { return locale === 'en-US' ? EN_US : EN_GB; }

/** Localise dilemma text for en-US spelling. Source text is British English. */
const US_SPELLINGS: [RegExp, string][] = [
  [/\bhonour/g, 'honor'], [/\bHonour/g, 'Honor'], [/\bfavour/g, 'favor'], [/\bFavour/g, 'Favor'],
  [/\brecognised\b/g, 'recognized'], [/\brecognise\b/g, 'recognize'], [/\borganise/g, 'organize'],
  [/\bdefence\b/g, 'defense'], [/\bcentre\b/g, 'center'],
];
export function localiseText(text: string, locale: AudienceLocale): string {
  if (locale !== 'en-US') return text;
  return US_SPELLINGS.reduce((s, [re, to]) => s.replace(re, to), text);
}
