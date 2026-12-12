import type { GameState } from './types';
import { SAVE_VERSION } from './core';
export interface StorageAdapter { getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<void>; removeItem(k: string): Promise<void>; }
export const SLOT_KEYS = ['slot-1', 'slot-2', 'slot-3', 'autosave'] as const;
export type SlotKey = (typeof SLOT_KEYS)[number];
const PREFIX = 'pontifex:'; 
export interface SlotMeta { slot: SlotKey; pope: string; year: number; turn: number; scenario: string; savedAt: string; }
export function serialize(s: GameState): string { return JSON.stringify({ format: 'pontifex-save', version: SAVE_VERSION, state: s }); }
export function deserialize(json: string): GameState {
  let o: any; try { o = JSON.parse(json); } catch { throw new Error('Save file is not valid JSON'); }
  if (!o || o.format !== 'pontifex-save' || typeof o.version !== 'number') throw new Error('Not a Pontifex save');
  if (o.version > SAVE_VERSION) throw new Error('Save was made by a newer version of the game');
  const s = o.state as GameState; const req = ['turn', 'year', 'era', 'pope', 'ind', 'factions', 'regions', 'policies', 'finance', 'chronicle'];
  for (const k of req) if ((s as any)?.[k] == null) throw new Error('Save is missing ' + k);
  // migrations (v1 baseline): fill fields added later with safe defaults
  s.failureWatch ??= {}; s.scheduledEvents ??= []; s.scheduledEffects ??= []; s.settings ??= { sound: true, haptics: true };
  return s;
}
/** Writes to a temp key first then the slot, so an interruption never corrupts the last good save. */
export async function saveGame(st: StorageAdapter, slot: SlotKey, s: GameState): Promise<void> {
  const data = serialize(s); await st.setItem(PREFIX + slot + ':tmp', data); await st.setItem(PREFIX + slot, data); await st.removeItem(PREFIX + slot + ':tmp');
  const meta: SlotMeta = { slot, pope: s.pope.regnalName, year: s.year, turn: s.turn, scenario: s.scenario, savedAt: new Date().toISOString() }; await st.setItem(PREFIX + slot + ':meta', JSON.stringify(meta));
}
export async function loadGame(st: StorageAdapter, slot: SlotKey): Promise<GameState | null> {
  const main = await st.getItem(PREFIX + slot); if (main) { try { return deserialize(main); } catch { /* fall through to temp copy */ } }
  const tmp = await st.getItem(PREFIX + slot + ':tmp'); return tmp ? deserialize(tmp) : null;
}
export async function listSlots(st: StorageAdapter): Promise<(SlotMeta | null)[]> { return Promise.all(SLOT_KEYS.map(async (k) => { const m = await st.getItem(PREFIX + k + ':meta'); return m ? (JSON.parse(m) as SlotMeta) : null; })); }
export async function deleteSlot(st: StorageAdapter, slot: SlotKey) { for (const suf of ['', ':tmp', ':meta']) await st.removeItem(PREFIX + slot + suf); }
export class MemoryStorage implements StorageAdapter { m = new Map<string, string>(); async getItem(k: string) { return this.m.get(k) ?? null; } async setItem(k: string, v: string) { this.m.set(k, v); } async removeItem(k: string) { this.m.delete(k); } }
