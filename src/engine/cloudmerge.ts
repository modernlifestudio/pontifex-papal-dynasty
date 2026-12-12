/** iCloud / cross-device merge logic (pure). Only user-generated data is synced: saves, achievements, unlock state, preferences. */
export interface SyncRecord { updatedAt: number; data: string; }
export interface SyncBundle { v: 1; saves: Record<string, SyncRecord>; achievements: string[]; fullUnlock: boolean; unlockAt: number; prefs?: SyncRecord; }
export const EMPTY_BUNDLE: SyncBundle = { v: 1, saves: {}, achievements: [], fullUnlock: false, unlockAt: 0 };
/** iCloud key-value storage allows 1 MB total and 1 MB per key; we keep a safety margin. */
export const KV_LIMIT_BYTES = 1_000_000; export const KV_SAFE_BYTES = 900_000;
const newer = (a?: SyncRecord, b?: SyncRecord) => (!a ? b : !b ? a : b.updatedAt > a.updatedAt ? b : a);
/** Timestamped last-write-wins per save slot; achievements are unioned; a purchase once made is never lost. */
export function mergeBundles(a: SyncBundle, b: SyncBundle): SyncBundle {
  const saves: Record<string, SyncRecord> = {};
  for (const k of new Set([...Object.keys(a.saves), ...Object.keys(b.saves)])) saves[k] = newer(a.saves[k], b.saves[k])!;
  return { v: 1, saves, achievements: [...new Set([...a.achievements, ...b.achievements])].sort(), fullUnlock: a.fullUnlock || b.fullUnlock, unlockAt: Math.max(a.unlockAt, b.unlockAt), prefs: newer(a.prefs, b.prefs) };
}
export const bundleBytes = (b: SyncBundle) => new TextEncoder().encode(JSON.stringify(b)).length;
/** Trim the oldest saves (never achievements or unlock) until the bundle fits iCloud limits. */
export function fitBundle(b: SyncBundle, limit = KV_SAFE_BYTES): SyncBundle {
  const out: SyncBundle = { ...b, saves: { ...b.saves } };
  const order = Object.entries(out.saves).sort((x, y) => x[1].updatedAt - y[1].updatedAt).map(([k]) => k);
  while (bundleBytes(out) > limit && order.length) delete out.saves[order.shift()!];
  return out;
}
export function parseBundle(raw: string | null | undefined): SyncBundle {
  try { const j = JSON.parse(raw ?? ''); if (!j || j.v !== 1) return { ...EMPTY_BUNDLE, saves: {} };
    return { v: 1, saves: typeof j.saves === 'object' && j.saves ? j.saves : {}, achievements: Array.isArray(j.achievements) ? j.achievements.filter((x: unknown) => typeof x === 'string') : [], fullUnlock: j.fullUnlock === true, unlockAt: Number(j.unlockAt) || 0, prefs: j.prefs };
  } catch { return { ...EMPTY_BUNDLE, saves: {} }; }
}
