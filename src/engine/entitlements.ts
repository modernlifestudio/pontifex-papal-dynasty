import type { GameState, Difficulty } from './types';
/** One-time Full Game Unlock. The product id follows the app's bundle id (com.modernlife.pontifex). */
export const BUNDLE_ID = 'com.modernlife.pontifex';
export const FULL_UNLOCK_PRODUCT_ID = BUNDLE_ID + '.fullunlock';
/** 1.2.0 Audience Archive: a one-off non-consumable that unlocks past Daily Audiences. */
export const AUDIENCE_ARCHIVE_PRODUCT_ID = BUNDLE_ID + '.audience.archive';
export interface Entitlements { fullUnlock: boolean; source: 'none' | 'purchase' | 'restore' | 'dev'; updatedAt: number; transactionId?: string; /** 1.1.0 scenario packs owned (pack ids). Optional so older saved entitlements still load. */ packs?: string[]; /** 1.2.0 Audience Archive owned. */ audienceArchive?: boolean; }
export const FREE_ENTITLEMENTS: Entitlements = { fullUnlock: false, source: 'none', updatedAt: 0, packs: [], audienceArchive: false };
export const PACK_IDS_KNOWN = ['councils', 'saints', 'crisis'];
const cleanPacks = (v: unknown): string[] => Array.isArray(v) ? Array.from(new Set(v.filter((x): x is string => typeof x === 'string' && PACK_IDS_KNOWN.includes(x)))) : [];
/** A pack scenario can be started only when that pack has been bought (or restored). The Full Game does not include packs. */
export function ownsPack(ent: Entitlements, pack: string | undefined | null): boolean { return !!pack && (ent.packs ?? []).includes(pack); }
export function grantPacks(ent: Entitlements, packs: string[], now = Date.now()): Entitlements { return { ...ent, audienceArchive: ent.audienceArchive === true, packs: cleanPacks([...(ent.packs ?? []), ...packs]), updatedAt: packs.length ? now : ent.updatedAt }; }
/** Pack scenarios are paid content, so they are not cut off by the free-edition month limit. */
export function unlimitedPlay(ent: Entitlements, pack: string | undefined | null): boolean { return ent.fullUnlock || ownsPack(ent, pack); }
/** The free opening: two starter scenarios, Easy and Normal, and the first 30 turns of the opening pontificate. */
export const FREE_SCENARIOS = ['apostolic', 'medieval'];
export const FREE_DIFFICULTIES: Difficulty[] = ['easy', 'normal'];
export const FREE_TURN_LIMIT = 30;
export type GateReason = 'scenario' | 'difficulty' | 'turns' | 'dynasty';
export interface Gate { allowed: boolean; reason?: GateReason; message?: string; }
const OK: Gate = { allowed: true };
export function canStartScenario(ent: Entitlements, scenario: string, difficulty: Difficulty): Gate {
  if (ent.fullUnlock) return OK;
  if (!FREE_SCENARIOS.includes(scenario)) return { allowed: false, reason: 'scenario', message: 'This scenario is part of the Full Game. The free edition includes the Apostolic and Medieval openings.' };
  if (!FREE_DIFFICULTIES.includes(difficulty)) return { allowed: false, reason: 'difficulty', message: 'Hardcore difficulty is part of the Full Game.' };
  return OK;
}
/** Checked before each turn advance. Free play ends at turn 30 or when the opening pontificate ends, whichever comes first. */
export function canAdvanceTurn(ent: Entitlements, s: GameState): Gate {
  if (ent.fullUnlock) return OK;
  if (s.turn >= FREE_TURN_LIMIT) return { allowed: false, reason: 'turns', message: 'You have played the free opening of ' + FREE_TURN_LIMIT + ' turns. Unlock the Full Game to continue this dynasty.' };
  if (s.popes.length > 0 || s.conclave) return { allowed: false, reason: 'dynasty', message: 'Your first Pope has died. Unlock the Full Game for unlimited multi-pontificate dynasty play.' };
  return OK;
}
export function grantFullUnlock(source: Entitlements['source'], transactionId?: string, now = Date.now(), current?: Entitlements): Entitlements { return { fullUnlock: true, source, updatedAt: now, transactionId, packs: cleanPacks(current?.packs), audienceArchive: current?.audienceArchive === true }; }
export function grantAudienceArchive(current: Entitlements, source: Entitlements['source'] = 'purchase', now = Date.now()): Entitlements { return { ...current, audienceArchive: true, source: current.fullUnlock ? current.source : source, updatedAt: now }; }
export function parseEntitlements(json: string | null | undefined): Entitlements {
  if (!json) return { ...FREE_ENTITLEMENTS };
  try { const o = JSON.parse(json); return { packs: cleanPacks(o.packs), audienceArchive: o.audienceArchive === true, fullUnlock: o.fullUnlock === true, source: ['purchase', 'restore', 'dev'].includes(o.source) ? o.source : 'none', updatedAt: Number(o.updatedAt) || 0, transactionId: typeof o.transactionId === 'string' ? o.transactionId : undefined }; }
  catch { return { ...FREE_ENTITLEMENTS }; }
}
export const FULL_GAME_FEATURES = ['All 8 eras and all 8 scenarios, from the Apostles to the Galactic Church', 'Unlimited turns and multi-pontificate dynasties', 'Hardcore difficulty', 'Every conclave, council and branching story chain', 'One payment. No ads. No subscriptions.'];
