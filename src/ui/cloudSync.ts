import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as E from '../engine';
import { loadEntitlements, saveEntitlements, loadProfileAchievements, saveProfileAchievements } from './iap';

const CLOUD_KEY = 'pontifex.cloud.v1'; const SLOTS = ['autosave', 'slot-1', 'slot-2', 'slot-3'];
const P = (slot: string) => 'pontifex:' + slot;
export type SyncStatus = { state: 'synced' | 'offline' | 'unavailable' | 'error'; at?: number; message: string };

function native(): { getString(k: string): string | null; setString(k: string, v: string): boolean; isAvailable(): boolean } | null {
  if (Platform.OS !== 'ios') return null;
  try { const m = require('../../modules/icloud-kv').ICloudKV; return m ?? null; } catch { return null; }
}
export const cloudAvailable = () => { try { return !!native()?.isAvailable(); } catch { return false; } };

async function localBundle(): Promise<E.SyncBundle> {
  const b: E.SyncBundle = { ...E.EMPTY_BUNDLE, saves: {} };
  for (const slot of SLOTS) { const d = await AsyncStorage.getItem(P(slot)); const m = await AsyncStorage.getItem(P(slot) + ':meta'); if (d && m) { let at = 0; try { at = Date.parse(JSON.parse(m).savedAt) || 0; } catch { /* ignore */ } b.saves[slot] = { data: JSON.stringify({ d, m }), updatedAt: at }; } }
  b.achievements = await loadProfileAchievements(); const ent = await loadEntitlements(); b.fullUnlock = ent.fullUnlock; b.unlockAt = ent.fullUnlock ? ent.updatedAt : 0;
  return b;
}
/** Two-way sync: merge local + iCloud, write the result to both. Never throws. */
export async function syncNow(): Promise<SyncStatus> {
  const kv = native(); if (!kv) return { state: 'unavailable', message: 'iCloud sync is available on iPhone and iPad builds.' };
  try {
    if (!kv.isAvailable()) return { state: 'offline', message: 'Sign in to iCloud in Settings to sync across devices. Saves stay on this device.' };
    const local = await localBundle(); const remote = E.parseBundle(kv.getString(CLOUD_KEY));
    const merged = E.fitBundle(E.mergeBundles(local, remote));
    kv.setString(CLOUD_KEY, JSON.stringify(merged));
    for (const [slot, rec] of Object.entries(merged.saves)) if (!local.saves[slot] || rec.updatedAt > local.saves[slot].updatedAt) { try { const o = JSON.parse(rec.data); if (typeof o.d === 'string' && typeof o.m === 'string') { E.deserialize(o.d); await AsyncStorage.setItem(P(slot), o.d); await AsyncStorage.setItem(P(slot) + ':meta', o.m); } } catch { /* skip a damaged cloud copy */ } }
    await saveProfileAchievements(merged.achievements);
    if (merged.fullUnlock && !local.fullUnlock) await saveEntitlements({ fullUnlock: true, source: 'restore', updatedAt: merged.unlockAt || Date.now() });
    return { state: 'synced', at: Date.now(), message: 'Synced with iCloud' };
  } catch { return { state: 'error', message: 'iCloud is busy. Your saves are safe on this device; try again shortly.' }; }
}
