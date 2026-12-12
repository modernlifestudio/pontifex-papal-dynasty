import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';
import { FULL_UNLOCK_PRODUCT_ID, type Entitlements, FREE_ENTITLEMENTS, grantFullUnlock, parseEntitlements } from '../engine/entitlements';

const KEY = 'pontifex.entitlements.v1';
export interface StoreProduct { id: string; title: string; price: string; }
export interface PurchaseResult { ok: boolean; entitlements: Entitlements; message: string; }

/** Loads StoreKit (via react-native-iap) only when its native module is present. In Expo Go, the simulator without StoreKit, web or tests, this returns null and the app keeps running. */
function storeKit(): any | null {
  try {
    if (Platform.OS !== 'ios') return null;
    if (!NativeModules.RNIapIos && !NativeModules.RNIapIosSk2) return null;
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require('react-native-iap');
  } catch { return null; }
}
export const storeAvailable = () => storeKit() !== null;

export async function loadEntitlements(): Promise<Entitlements> { try { return parseEntitlements(await AsyncStorage.getItem(KEY)); } catch { return { ...FREE_ENTITLEMENTS }; } }
export async function saveEntitlements(e: Entitlements): Promise<void> { try { await AsyncStorage.setItem(KEY, JSON.stringify(e)); } catch { /* storage unavailable: keep in memory */ } }

let connected = false;
async function connect(rn: any): Promise<boolean> { if (connected) return true; try { await rn.initConnection(); connected = true; return true; } catch { return false; } }

export async function fetchProduct(): Promise<StoreProduct | null> {
  const rn = storeKit(); if (!rn || !(await connect(rn))) return null;
  try { const list = await rn.getProducts({ skus: [FULL_UNLOCK_PRODUCT_ID] }); const p = list?.[0]; return p ? { id: p.productId, title: p.title, price: p.localizedPrice } : null; } catch { return null; }
}

export async function purchaseFullUnlock(): Promise<PurchaseResult> {
  const current = await loadEntitlements(); if (current.fullUnlock) return { ok: true, entitlements: current, message: 'Full Game already unlocked.' };
  const rn = storeKit(); if (!rn || !(await connect(rn))) return { ok: false, entitlements: current, message: 'The App Store is not available right now. Please try again later.' };
  try {
    await rn.getProducts({ skus: [FULL_UNLOCK_PRODUCT_ID] });
    const res = await rn.requestPurchase({ sku: FULL_UNLOCK_PRODUCT_ID, andDangerouslyFinishTransactionAutomaticallyIOS: false });
    const purchase = Array.isArray(res) ? res[0] : res;
    if (!purchase || purchase.productId !== FULL_UNLOCK_PRODUCT_ID) return { ok: false, entitlements: current, message: 'Purchase was not completed.' };
    try { await rn.finishTransaction({ purchase, isConsumable: false }); } catch { /* will be finished on next launch */ }
    const e = grantFullUnlock('purchase', purchase.transactionId); await saveEntitlements(e);
    return { ok: true, entitlements: e, message: 'Thank you! The Full Game is unlocked.' };
  } catch (err: any) {
    const cancelled = err?.code === 'E_USER_CANCELLED';
    return { ok: false, entitlements: current, message: cancelled ? 'Purchase cancelled.' : 'Purchase failed: ' + (err?.message ?? 'unknown error') };
  }
}

export async function restorePurchases(): Promise<PurchaseResult> {
  const current = await loadEntitlements();
  const rn = storeKit(); if (!rn || !(await connect(rn))) return { ok: current.fullUnlock, entitlements: current, message: current.fullUnlock ? 'Full Game unlocked on this device.' : 'The App Store is not available right now. Please try again later.' };
  try {
    const list: any[] = (await rn.getAvailablePurchases()) ?? [];
    const found = list.find((p) => p.productId === FULL_UNLOCK_PRODUCT_ID);
    if (!found) return { ok: current.fullUnlock, entitlements: current, message: 'No previous Full Game purchase was found for this Apple ID.' };
    const e = grantFullUnlock('restore', found.transactionId); await saveEntitlements(e);
    return { ok: true, entitlements: e, message: 'Purchase restored. The Full Game is unlocked.' };
  } catch (err: any) { return { ok: false, entitlements: current, message: 'Restore failed: ' + (err?.message ?? 'unknown error') }; }
}

const PROFILE = 'pontifex.profile.achievements.v1';
/** Achievements unlocked in any campaign are kept on the device profile. */
export async function loadProfileAchievements(): Promise<string[]> { try { const j = await AsyncStorage.getItem(PROFILE); const a = j ? JSON.parse(j) : []; return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []; } catch { return []; } }
export async function saveProfileAchievements(ids: string[]): Promise<void> { try { await AsyncStorage.setItem(PROFILE, JSON.stringify(Array.from(new Set(ids)))); } catch { /* ignore */ } }
