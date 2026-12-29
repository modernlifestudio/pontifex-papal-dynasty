import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';
import { FULL_UNLOCK_PRODUCT_ID, AUDIENCE_ARCHIVE_PRODUCT_ID, type Entitlements, FREE_ENTITLEMENTS, grantFullUnlock, grantPacks, grantAudienceArchive, parseEntitlements } from '../engine/entitlements';
import { PACKS, PACK_PRODUCT_IDS, packForProduct, type PackId } from '../papal/packs';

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
    const e = grantFullUnlock('purchase', purchase.transactionId, Date.now(), current); await saveEntitlements(e);
    return { ok: true, entitlements: e, message: 'Thank you! The Full Game is unlocked.' };
  } catch (err: any) {
    const cancelled = err?.code === 'E_USER_CANCELLED';
    return { ok: false, entitlements: current, message: cancelled ? 'Purchase cancelled.' : 'Purchase failed: ' + (err?.message ?? 'unknown error') };
  }
}

export async function restorePurchases(): Promise<PurchaseResult> {
  const current = await loadEntitlements();
  const owned = () => current.fullUnlock || (current.packs ?? []).length > 0 || !!current.audienceArchive;
  const rn = storeKit(); if (!rn || !(await connect(rn))) return { ok: owned(), entitlements: current, message: owned() ? 'Your purchases are unlocked on this device.' : 'The App Store is not available right now. Please try again later.' };
  try {
    const list: any[] = (await rn.getAvailablePurchases()) ?? [];
    const found = list.find((p) => p.productId === FULL_UNLOCK_PRODUCT_ID);
    const packs = list.map((p) => packForProduct(p.productId)?.id).filter((x): x is PackId => !!x);
    const archive = list.some((p) => p.productId === AUDIENCE_ARCHIVE_PRODUCT_ID);
    if (!found && !packs.length && !archive) return { ok: owned() || !!current.audienceArchive, entitlements: current, message: 'No previous purchases were found for this Apple ID.' };
    let e = found ? grantFullUnlock('restore', found.transactionId, Date.now(), current) : { ...current };
    e = grantPacks(e, packs); if (archive) e = grantAudienceArchive(e, 'restore'); await saveEntitlements(e);
    const names = [found ? 'the Full Game' : null, ...packs.map((id) => PACKS.find((p) => p.id === id)!.title), archive ? 'the Audience Archive' : null].filter(Boolean);
    return { ok: true, entitlements: e, message: 'Purchases restored: ' + names.join(', ') + '.' };
  } catch (err: any) { return { ok: false, entitlements: current, message: 'Restore failed: ' + (err?.message ?? 'unknown error') }; }
}

export interface PackStoreProduct { pack: PackId; price: string }
/** Localised prices for the scenario packs, when the App Store is reachable. */
export async function fetchPackProducts(): Promise<PackStoreProduct[]> {
  const rn = storeKit(); if (!rn || !(await connect(rn))) return [];
  try { const list: any[] = (await rn.getProducts({ skus: PACKS.map((p) => p.productId) })) ?? []; return list.map((p) => { const d = packForProduct(p.productId); return d ? { pack: d.id, price: p.localizedPrice } : null; }).filter((x): x is PackStoreProduct => !!x); } catch { return []; }
}

export async function purchasePack(pack: PackId): Promise<PurchaseResult> {
  const current = await loadEntitlements(); const def = PACKS.find((p) => p.id === pack)!;
  if ((current.packs ?? []).includes(pack)) return { ok: true, entitlements: current, message: def.title + ' is already yours.' };
  const rn = storeKit(); if (!rn || !(await connect(rn))) return { ok: false, entitlements: current, message: 'The App Store is not available right now. Please try again later.' };
  try {
    await rn.getProducts({ skus: [def.productId] });
    const res = await rn.requestPurchase({ sku: def.productId, andDangerouslyFinishTransactionAutomaticallyIOS: false });
    const purchase = Array.isArray(res) ? res[0] : res;
    if (!purchase || purchase.productId !== def.productId) return { ok: false, entitlements: current, message: 'Purchase was not completed.' };
    try { await rn.finishTransaction({ purchase, isConsumable: false }); } catch { /* will be finished on next launch */ }
    const e = grantPacks(current, [pack]); await saveEntitlements(e);
    return { ok: true, entitlements: e, message: 'Thank you! ' + def.title + ' is unlocked.' };
  } catch (err: any) {
    const cancelled = err?.code === 'E_USER_CANCELLED';
    return { ok: false, entitlements: current, message: cancelled ? 'Purchase cancelled.' : 'Purchase failed: ' + (err?.message ?? 'unknown error') };
  }
}

const PROFILE = 'pontifex.profile.achievements.v1';
/** Achievements unlocked in any campaign are kept on the device profile. */
export async function loadProfileAchievements(): Promise<string[]> { try { const j = await AsyncStorage.getItem(PROFILE); const a = j ? JSON.parse(j) : []; return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []; } catch { return []; } }
export async function saveProfileAchievements(ids: string[]): Promise<void> { try { await AsyncStorage.setItem(PROFILE, JSON.stringify(Array.from(new Set(ids)))); } catch { /* ignore */ } }

/** Localised price of the Audience Archive, when the App Store is reachable. */
export async function fetchArchivePrice(): Promise<string | null> {
  const rn = storeKit(); if (!rn || !(await connect(rn))) return null;
  try { const list: any[] = (await rn.getProducts({ skus: [AUDIENCE_ARCHIVE_PRODUCT_ID] })) ?? []; return list.find((p) => p.productId === AUDIENCE_ARCHIVE_PRODUCT_ID)?.localizedPrice ?? null; } catch { return null; }
}

export async function purchaseAudienceArchive(): Promise<PurchaseResult> {
  const current = await loadEntitlements();
  if (current.audienceArchive) return { ok: true, entitlements: current, message: 'The Audience Archive is already yours.' };
  const rn = storeKit(); if (!rn || !(await connect(rn))) return { ok: false, entitlements: current, message: 'The App Store is not available right now. Please try again later.' };
  try {
    await rn.getProducts({ skus: [AUDIENCE_ARCHIVE_PRODUCT_ID] });
    const res = await rn.requestPurchase({ sku: AUDIENCE_ARCHIVE_PRODUCT_ID, andDangerouslyFinishTransactionAutomaticallyIOS: false });
    const purchase = Array.isArray(res) ? res[0] : res;
    if (!purchase || purchase.productId !== AUDIENCE_ARCHIVE_PRODUCT_ID) return { ok: false, entitlements: current, message: 'Purchase was not completed.' };
    try { await rn.finishTransaction({ purchase, isConsumable: false }); } catch { /* will be finished on next launch */ }
    const e = grantAudienceArchive(current, 'purchase'); await saveEntitlements(e);
    return { ok: true, entitlements: e, message: 'Thank you! The Audience Archive is unlocked.' };
  } catch (err: any) {
    const cancelled = err?.code === 'E_USER_CANCELLED';
    return { ok: false, entitlements: current, message: cancelled ? 'Purchase cancelled.' : 'Purchase failed: ' + (err?.message ?? 'unknown error') };
  }
}
