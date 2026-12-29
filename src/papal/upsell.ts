// Full Game value prompts, modelled on Catholic Prayer Life: shown only at natural high points, strictly capped, never once unlocked.
import { FREE_MONTHS, DECREES, ACTIONS, WORLD_ACTIONS, TRIUMPHS, type PapalState } from './engine';

export type NudgeId = 'year1' | 'milestone' | 'final6' | 'final1';
export interface NudgeState { shown: NudgeId[]; lastTurn: number }
export const NUDGE_START: NudgeState = { shown: [], lastTurn: -99 };
/** At most one prompt every six months and never more than three in the free edition (the free-limit sheet itself is separate). */
export const NUDGE_GAP = 6; export const NUDGE_MAX = 3;
export const NUDGE_COPY: Record<NudgeId, { title: string; body: string }> = {
  year1: { title: 'Your first year is complete', body: 'Well done, Holy Father. The Full Game lets this pontificate run for as long as you live, then lets the cardinals elect your successor.' },
  milestone: { title: 'A landmark for your pontificate', body: 'Decrees and budgets like this shape the Church for decades. With the Full Game you will see them through, and on into a papal dynasty.' },
  final6: { title: 'Six free months remain', body: 'The free edition covers your first ' + FREE_MONTHS + ' months. Unlock the Full Game to carry on without limit, play Hardcore and elect successors.' },
  final1: { title: 'Your last free month', body: 'Next month the free edition ends. Unlock the Full Game once and keep every decision you have made.' },
};

/** Decides whether a value prompt should appear after a month is played. Pure: the caller records the result with markNudge. */
export function nudgeAfterMonth(s: PapalState, full: boolean, n: NudgeState, ctx: { milestone: boolean }): NudgeId | null {
  if (full || s.ended) return null; if (n.shown.length >= NUDGE_MAX) return null; if (s.turn - n.lastTurn < NUDGE_GAP && n.lastTurn >= 0) return null;
  const left = FREE_MONTHS - s.turn; const can = (id: NudgeId) => !n.shown.includes(id);
  if (left === 1 && can('final1')) return 'final1';
  if (left <= 6 && left > 1 && can('final6')) return 'final6';
  if (s.turn === 12 && can('year1')) return 'year1';
  if (ctx.milestone && s.turn >= 6 && s.turn < 22 && can('milestone')) return 'milestone';
  return null;
}
export function markNudge(n: NudgeState, id: NudgeId, turn: number): NudgeState { return { shown: [...n.shown, id], lastTurn: turn }; }
/** The value list on the Full Game screen. */
export const FULL_GAME_FEATURES: { title: string; body: string }[] = [
  { title: 'Unlimited pontificate', body: 'Play beyond the first ' + FREE_MONTHS + ' months, for as long as your Pope lives.' },
  { title: 'Found a religious order', body: 'Choose its charism, name and patron. Your order grows through the papacy and shapes events and outcomes.' },
  { title: 'Conclave and papal dynasty', body: 'Elect a successor from three cardinals and build a line of popes.' },
  { title: 'Hardcore mode', body: 'A genuine strategic test: harsher crises, less Influence and a tougher Council.' },
  { title: 'More strategy, more choices', body: DECREES.filter((d) => d.full).length + ' more decrees, ' + ACTIONS.filter((a) => a.full).length + ' more papal actions and ' + WORLD_ACTIONS.filter((w) => w.full).length + ' more world missions, each with its own trade-offs.' },
  { title: TRIUMPHS.length + ' paths to triumph', body: 'Win by holding a path for a full year. Most reigns need far longer than the free months to get there.' },
  { title: 'Every future era and challenge', body: 'All future decrees, events and world missions as they arrive.' },
];
