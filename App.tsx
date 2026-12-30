import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, SafeAreaView, View, Text, Pressable, ScrollView, Linking, Share, TextInput, Platform, useWindowDimensions } from 'react-native';
const money = (v: number, sign = true) => (v < 0 ? '−' : sign ? '+' : '') + '€' + Math.abs(Math.round(v * 10) / 10) + 'm';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import Svg, { Path, Circle } from 'react-native-svg';
import * as P from './src/papal/engine';
import { AIM_SHORT, AIM_SECTIONS, AIM_PATHS } from './src/papal/aim';
import type { PapalState, KpiId, RegionId, DecreeCat, ActionKind, Difficulty, TabId } from './src/papal/engine';
import { themeFor } from './src/ui/theme';
import { ThemeCtx, Card, Kicker, H, Body, Btn, Chip, FxChips, Tag, Bar, Row, Seg, Sheet, Spark, StepSlider, fmtKpi, useT } from './src/ui/kit';
import { Icon, type IconName } from './src/ui/icons';
import { WORLD_LAND_PATH } from './src/ui/worldmap';
import { authenticateGameCenterExplicit, authenticateGameCenterForAchievement, configureGameCenterStore, evaluateGameCenterAchievements, openGameCenterDashboard, reportPendingGameCenter, setGameCenterAccessPoint, syncGameCenter } from './src/ui/gameCenter';
import * as EU from './modules/email-updates/emailUpdates';
import { EmailUpdatesCard, EmailUpdatesSettings, type EmailPalette } from './modules/email-updates/EmailUpdatesUI';
import { FREE_ENTITLEMENTS, ownsPack, unlimitedPlay, type Entitlements } from './src/engine/entitlements';
import { PACKS, packDef, PACK_FALLBACK_PRICE, type PackId } from './src/papal/packs';
import * as DY from './src/papal/daily';
import { nudgeAfterMonth, markNudge, NUDGE_START, NUDGE_COPY, FULL_GAME_FEATURES, type NudgeState, type NudgeId } from './src/papal/upsell';
import { loadEntitlements, purchaseFullUnlock, restorePurchases, fetchProduct, fetchPackProducts, purchasePack, fetchArchivePrice, purchaseAudienceArchive } from './src/ui/iap';
import { DailyAudienceScreen, ConclavePartyScreen } from './src/ui/AudienceParty';
import * as AUD from './src/papal/audience';
import * as END from './src/papal/endings';
import { syncEndingAchievements } from './src/ui/gameCenter';
import { EndingsGalleryScreen } from './src/ui/EndingsGallery';
import { ReligiousOrderCard } from './src/ui/ReligiousOrder';
import * as ORD from './src/papal/orders';
import { CollegeCard, CausesCard, ConclaveResult } from './src/ui/CollegeCauses';
import { ClassroomScreen } from './src/ui/Classroom';
import * as COL from './src/papal/college';
import { submitAudienceScore, flushAudienceScore } from './src/ui/gameCenter';
import { advice, pressHeadlines, newAchievements, ACHIEVEMENTS } from './src/papal/hook';
import * as GR from './src/ui/growth';
import { askNotificationPermission, cancelReminders, growthStore, listenForReminderTaps, notificationPermission, openCrossLinkApp, openInAppBrowser, openSystemSettings, openWebLink, requestNativeReview, scheduleWeeklyReminder, scheduleDailyReminder, cancelDailyReminder } from './src/ui/growthNative';

const REMINDER_TITLE = 'Pontifex';
const REMINDER_BODY = 'The Curia awaits. Return to your Papal Desk and guide the Church through another month.';
/** Keeps the existing App Store link in shared text, swapping in the matching Custom Product Page link once one is approved. */
const withShareLink = (text: string, placement: 'pontificate' | 'headline' | 'settings') => { const link = GR.storeLink(GR.SHARE_CPP[placement] ?? null); return text.includes('https://apps.apple.com/app/id' + GR.APP_STORE_ID) ? text.replace('https://apps.apple.com/app/id' + GR.APP_STORE_ID, link) : text + '\n' + link; };

const DAY_KEY = 'pontifex.daily.v1'; const DAILY_REMINDER_KEY = 'pontifex.dailyReminder.v1'; const PACKS_PLAYED_KEY = 'pontifex.packsPlayed.v1';
const DAILY_TITLE = 'Pontifex'; const DAILY_BODY = 'Your daily goal awaits on the Papal Desk. A few minutes can guide the Church through another month.';
const SAVE_KEY = 'pontifex.desk.v1'; const SETTINGS_KEY = 'pontifex.settings.v2';
interface Settings { dark: boolean; haptics: boolean; motion: boolean; seenQuickStart: boolean; nudge: NudgeState; advisers: boolean; ach: string[] }
const DEFAULT_SETTINGS: Settings = { dark: false, haptics: true, motion: true, seenQuickStart: false, nudge: NUDGE_START, advisers: true, ach: [] };
const TABS: [TabId, IconName, string][] = [['desk', 'home', 'Papal Desk'], ['treasury', 'coins', 'Treasury'], ['decrees', 'scroll', 'Decrees'], ['faithful', 'people', 'Faithful'], ['world', 'globe', 'World']];
const QUICK = [
  { k: 'Your aim', t: 'Earn a historic triumph', b: AIM_SHORT },
  { k: 'Welcome, Holy Father', t: 'Each turn is one month', b: 'Answer the matters on your Papal Desk, then tap Advance Month. That is the whole loop.' },
  { k: 'Six measures', t: 'Tap any box at the top', b: 'Faith, Treasury, Unity, Reach, Stability and Authority. Tap a box to see its trend, where it is heading and what moves it.' },
  { k: 'Spend Influence wisely', t: 'Every choice shows its effect', b: 'Green arrows rise, red arrows fall. An adviser suggests an answer on each matter, and the morning papers react every month. Use Influence for decrees, journeys and missions.' },
];

export default function App() {
  const [s, setS] = useState<PapalState | null>(null); const [, setTick] = useState(0); const bump = useCallback(() => setTick((x) => x + 1), []);
  const [loaded, setLoaded] = useState(false); const [hasSave, setHasSave] = useState(false); const [screen, setScreen] = useState<'title' | 'setup' | 'game' | 'audience' | 'party' | 'endings' | 'classroom'>('title');
  const [tab, setTab] = useState<TabId>('desk'); const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS); const [ent, setEnt] = useState<Entitlements>(FREE_ENTITLEMENTS); const [price, setPrice] = useState<string | undefined>();
  const [inspect, setInspect] = useState<KpiId | null>(null); const [showSettings, setShowSettings] = useState(false); const [pay, setPay] = useState<string | null>(null); const [qs, setQs] = useState(-1); const [showAim, setShowAim] = useState(false); const [toastMsg, setToast] = useState('');
  const [report, setReport] = useState(false); const [showAch, setShowAch] = useState(false); const [nudge, setNudge] = useState<NudgeId | null>(null); const [showInf, setShowInf] = useState(false);
  const t = useMemo(() => themeFor(settings.dark), [settings.dark]);
  const [growth, setGrowth] = useState<GR.GrowthState | null>(null); const growthRef = useRef<GR.GrowthState | null>(null);
  const [growthReady, setGrowthReady] = useState(false); const [moreApps, setMoreApps] = useState(false); const [reminderNote, setReminderNote] = useState<string | null>(null);
  const [offerOpen, setOfferOpen] = useState(false); const [worldRegion, setWorldRegion] = useState<{ id: RegionId | null; n: number }>({ id: null, n: 0 });
  const [reportsClosed, setReportsClosed] = useState(0); const [conclaves, setConclaves] = useState(0);
  const [emailState, setEmailState] = useState<EU.EmailUpdatesState>(EU.defaultEmailUpdates()); const emailRef = useRef<EU.EmailUpdatesState>(EU.defaultEmailUpdates()); const [emailReady, setEmailReady] = useState(false);
  const [emailCardOpen, setEmailCardOpen] = useState(false);
  // ---- 1.1.0: scenario packs, daily goal, titles and the daily reminder.
  const [packsOpen, setPacksOpen] = useState(false); const [previewPack, setPreviewPack] = useState<PackId | null>(null);
  const [setupPack, setSetupPack] = useState<PackId | null>(null);
  const [packPrices, setPackPrices] = useState<Partial<Record<PackId, string>>>({});
  const [dayLog, setDayLog] = useState<DY.DayLog | null>(null); const [audience, setAudience] = useState<AUD.AudienceState>(AUD.emptyAudience()); const audienceRef = useRef<AUD.AudienceState>(AUD.emptyAudience()); const [archivePrice, setArchivePrice] = useState<string | null>(null); const dayRef = useRef<DY.DayLog | null>(null);
  const [daily, setDaily] = useState<DY.DailyReminderState>(DY.DAILY_REMINDER_START); const dailyRef = useRef<DY.DailyReminderState>(DY.DAILY_REMINDER_START);
  const [dailyOffer, setDailyOffer] = useState(false); const [goalJustMet, setGoalJustMet] = useState(false);
  const [packsPlayed, setPacksPlayed] = useState<string[]>([]);
  const [showTitles, setShowTitles] = useState(false);
  // ---- 1.3.0: endings collected across all dynasties.
  const [endings, setEndings] = useState<END.EndingsCollection>(END.emptyEndings);
  const endingStore = useRef<ReturnType<typeof END.createEndingsStore> | null>(null);
  if (!endingStore.current) endingStore.current = END.createEndingsStore(AsyncStorage, setEndings);
  const [endingReturn, setEndingReturn] = useState<'title' | 'setup' | 'game'>('title');
  const [initialEnding, setInitialEnding] = useState<END.EndingId | null>(null);
  const updateDaily = (p: Partial<DY.DailyReminderState>) => { const n = { ...dailyRef.current, ...p }; dailyRef.current = n; setDaily(n); AsyncStorage.setItem(DAILY_REMINDER_KEY, JSON.stringify(n)).catch(() => undefined); };
  const recordDay = (action: DY.DayAction) => {
    const r = DY.recordDayAction(dayRef.current, action, DY.dayKey());
    dayRef.current = r.log; setDayLog(r.log); AsyncStorage.setItem(DAY_KEY, JSON.stringify(r.log)).catch(() => undefined);
    if (r.newlyMet) { setGoalJustMet(true); toast('Daily goal complete' + (r.log.streak > 1 ? ' · ' + r.log.streak + '-day streak' : '')); }
  };
  const updateEmail = (fn: (x: EU.EmailUpdatesState) => EU.EmailUpdatesState) => { const n = fn(emailRef.current); if (n === emailRef.current) return; emailRef.current = n; setEmailState(n); EU.saveEmailUpdates(growthStore, n); };
  const pendingLink = useRef<string | null>(null); const linkArrived = useRef(false);
  const updateGrowth = (fn: (g: GR.GrowthState) => GR.GrowthState) => { const cur = growthRef.current; if (!cur) return; const n = fn(cur); if (n === cur) return; growthRef.current = n; setGrowth(n); GR.saveGrowth(growthStore, n); };
  const trackGrowth = (name: GR.AnalyticsEventName, props?: GR.AnalyticsProps) => updateGrowth((g) => GR.track(g, name, Date.now(), props));
  const toast = useCallback((m: string) => { setToast(m); setTimeout(() => setToast(''), 2600); }, []);
  const tap = useCallback(() => { if (settings.haptics && Platform.OS !== 'web') { Haptics.selectionAsync().catch(() => undefined); } }, [settings.haptics]);
  useEffect(() => { (async () => {
    // Load stored preferences only. Game Center sign-in is deferred: never at launch.
    const gcConfigured = configureGameCenterStore(growthStore);
    EU.loadEmailUpdates(growthStore).then((x) => {
      emailRef.current = x; setEmailState(x);
      void EU.startEmailSignups(growthStore, x.subscribed).then((o) => {
        if (o && (o.kind === 'pending' || o.kind === 'already_subscribed') && !emailRef.current.subscribed) {
          updateEmail((cur) => EU.recordEmailEvent(EU.markEmailSubscribed(cur, Date.now()), 'email_signup_succeeded', Date.now(), { result: o.kind }));
        }
      });
    }).catch(() => undefined).then(() => setEmailReady(true));
    try { const [g, st] = await Promise.all([AsyncStorage.getItem(SAVE_KEY), AsyncStorage.getItem(SETTINGS_KEY)]); const game = P.deserialise(g); if (game) { setS(game); setHasSave(true); }
      const savedEndings = await endingStore.current!.record(game);
      gcConfigured.then(() => syncEndingAchievements(END.endingAchievementIds(savedEndings.collection))).catch(() => undefined); if (st) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(st) });
      const gs = await GR.loadGrowth(growthStore); const parsed = JSON.parse(st ?? 'null') as Partial<Settings> | null;
      const existing = !!game || !!st;
      const g0 = GR.startSession(gs, Date.now(), existing, false); growthRef.current = g0;
      if (parsed?.seenQuickStart) { const g1 = GR.markOnboardingComplete(g0, Date.now()); growthRef.current = g1; }
      if (game && game.turn >= 1) growthRef.current = GR.markNotificationMilestone(growthRef.current);
      if (game && (game.turn >= 1 || (game.popes?.length ?? 0) > 0)) growthRef.current = GR.markReviewMilestone(growthRef.current);
      setGrowth(growthRef.current); GR.saveGrowth(growthStore, growthRef.current); setGrowthReady(true);
    } catch { /* fresh start */ if (!growthRef.current) { const g0 = GR.startSession(null, Date.now(), false); growthRef.current = g0; setGrowth(g0); setGrowthReady(true); } } setLoaded(true);
    try { const dl = DY.rollDay(DY.parseDayLog(await AsyncStorage.getItem(DAY_KEY)), DY.dayKey()); dayRef.current = dl; setDayLog(dl);
      const dr = JSON.parse((await AsyncStorage.getItem(DAILY_REMINDER_KEY)) ?? 'null'); if (dr) { dailyRef.current = { ...DY.DAILY_REMINDER_START, ...dr }; setDaily(dailyRef.current); }
      const pp = JSON.parse((await AsyncStorage.getItem(PACKS_PLAYED_KEY)) ?? '[]'); if (Array.isArray(pp)) setPacksPlayed(pp.filter((x) => typeof x === 'string')); } catch { /* fresh start */ }
    try { const au = AUD.parseAudience(await AsyncStorage.getItem(AUD.AUDIENCE_KEY)); audienceRef.current = au; setAudience(au); } catch { /* fresh start */ }
    fetchPackProducts().then((l) => setPackPrices(Object.fromEntries(l.map((x) => [x.pack, x.price])))).catch(() => undefined);
    fetchArchivePrice().then((x) => setArchivePrice(x)).catch(() => undefined);
    setEnt(await loadEntitlements()); fetchProduct().then((p) => setPrice(p?.price)).catch(() => undefined); await gcConfigured; })(); }, []);
  const gameCenterRef = useRef<{ s: PapalState | null; title: boolean }>({ s: null, title: true });
  gameCenterRef.current = { s, title: screen === 'title' && !showSettings && !showAch && !showAim && pay === null };
  useEffect(() => {
    if (!showAch) return;
    let cancelled = false;
    (async () => {
      const current = gameCenterRef.current.s;
      if (current) await syncGameCenter(current).catch(() => undefined);
      if (cancelled) return;
      const ok = await authenticateGameCenterExplicit();
      if (ok) setGameCenterAccessPoint(gameCenterRef.current.title);
    })().catch(() => undefined);
    return () => { cancelled = true; };
  }, [showAch]);
  useEffect(() => { setGameCenterAccessPoint(screen === 'title' && !showSettings && !showAch && !showAim && pay === null); }, [screen, showSettings, showAch, showAim, pay]);
  useEffect(() => { if (s) { s.free = !ent.fullUnlock; bump(); } }, [s, ent.fullUnlock, bump]);
  const save = useCallback((g: PapalState | null) => {
    if (!g) return;
    // Preserve the ending before replacing or advancing the game save.
    void endingStore.current!.record(g).then(({ collection }) => syncEndingAchievements(END.endingAchievementIds(collection))).catch(() => undefined);
    AsyncStorage.setItem(SAVE_KEY, P.serialise(g)).catch(() => undefined);
  }, []);
  const updSettings = (p: Partial<Settings>) => setSettings((prev) => { const n = { ...prev, ...p }; AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(n)).catch(() => undefined); return n; });
  const checkAch = (g: PapalState) => {
    const synced = syncGameCenter(g).catch(() => undefined);
    const have = settings.ach ?? []; const got = newAchievements(g, have);
    if (got.length > 0 || have.length > 0 || evaluateGameCenterAchievements(g).some((a) => a.percent >= 100)) {
      // Let the current action and any report finish appearing before presenting Game Center.
      synced.then(() => { setTimeout(() => { authenticateGameCenterForAchievement().then((ok) => { if (ok) setGameCenterAccessPoint(gameCenterRef.current.title); }).catch(() => undefined); }, 600); });
    }
    if (!got.length) return;
    updSettings({ ach: [...have, ...got.map((a) => a.id)] });
    setTimeout(() => toast('Achievement unlocked: ' + got[0].title + (got.length > 1 ? ' (+' + (got.length - 1) + ' more)' : '')), 400); if (settings.haptics && Platform.OS !== 'web') { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined); } };
  const act = (fn: (g: PapalState) => string | null | void, ok?: string) => { if (!s) return; const before = s.pending.length; const err = fn(s); if (err) { toast(err); return; } tap(); if (ok) toast(ok); if (s.pending.length < before) recordDay('matter'); save(s); checkAch(s); bump(); };
  const advance = () => { if (!s) return; const c = P.canAdvance(s, unlimitedPlay(ent, s.pack)); if (!c.ok) { if (c.reason === 'free') setPay(c.text ?? ''); else toast(c.text ?? ''); return; }
    const budgets = s.stats.budgets; P.advanceMonth(s); const milestone = (s.report?.lines ?? []).some((l) => l.startsWith('Promulgated')) || s.stats.budgets > budgets;
    const nid = nudgeAfterMonth(s, ent.fullUnlock, settings.nudge ?? NUDGE_START, { milestone }); if (nid) { updSettings({ nudge: markNudge(settings.nudge ?? NUDGE_START, nid, s.turn) }); setTimeout(() => setNudge(nid), 900); }
    if (settings.haptics && Platform.OS !== 'web') { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined); } recordDay('month'); save(s); checkAch(s); bump(); setReport(true); };
  const startGame = (g: PapalState) => { if (s) void endingStore.current!.record(s); setS(g); save(g); setHasSave(true); setScreen('game'); setTab('desk'); if (!settings.seenQuickStart) setQs(0);
    if (g.pack && !packsPlayed.includes(g.pack)) { const n = [...packsPlayed, g.pack]; setPacksPlayed(n); AsyncStorage.setItem(PACKS_PLAYED_KEY, JSON.stringify(n)).catch(() => undefined); } };
  const saveAudience = (next: AUD.AudienceState) => { audienceRef.current = next; setAudience(next); AsyncStorage.setItem(AUD.AUDIENCE_KEY, JSON.stringify(next)).catch(() => undefined); };
  const answerAudience = (day: string, choice: number) => {
    const today = AUD.utcDay();
    const r = AUD.answerAudience(audienceRef.current, day, choice, today, !!ent.audienceArchive);
    if (!r.recorded) return;
    saveAudience(r.state);
    if (day === today) submitAudienceScore(r.state.answers[day].score).catch(() => undefined);
  };
  const buyArchive = async () => { const r = await purchaseAudienceArchive(); if (r.ok && !ent.audienceArchive) trackGrowth('purchase', { product: 'audience_archive' }); setEnt(r.entitlements); toast(r.message); };
  const buyPack = async (id: PackId) => { const r = await purchasePack(id); if (r.ok) trackGrowth('purchase', { product: 'pack_' + id }); setEnt(r.entitlements); toast(r.message); };
  const startPack = (id: PackId) => { if (!ownsPack(ent, id)) return; setPacksOpen(false); setSetupPack(id); setScreen('setup'); };
  const doShare = async () => { if (!s) return; const c = P.shareCard(s); trackGrowth('share_tap', { placement: 'settings' }); try { await Share.share({ title: c.title, message: withShareLink(c.text, 'settings') }); } catch { toast('Sharing is not available here.'); } };
  const shareHeadline = async () => { if (!s) return; const h = pressHeadlines(s)[0]; const text = (h ? h.paper + ': ' + h.headline : P.popeTitle(s.pope) + ' · ' + P.dateLabel(s)) + '\nPontifex: The Papal Dynasty on the App Store: https://apps.apple.com/app/id6846537971'; trackGrowth('share_tap', { placement: 'headline' }); try { await Share.share({ message: withShareLink(text, 'headline') }); } catch { toast('Sharing is not available here.'); } };
  const rate = () => Linking.openURL('https://apps.apple.com/app/id6846537971?action=write-review').catch(() => toast('Please rate us on the App Store.'));
  const buy = async () => { const r = await purchaseFullUnlock(); if (r.ok && !ent.fullUnlock) trackGrowth('purchase', { product: 'full_unlock' }); setEnt(r.entitlements); toast(r.message); if (r.ok) setPay(null); };
  const restore = async () => { const r = await restorePurchases(); setEnt(r.entitlements); toast(r.message); if (r.ok) setPay(null); };
  // ---- Incoming links (cold start and warm), applied only after the saved pontificate has loaded.
  const applyLink = (url: string | null) => {
    const r = GR.parseDeepLink(url);
    updateGrowth((g) => GR.track(g, 'deep_link_open', Date.now(), { route: GR.routeName(r) }));
    const closeAll = () => { setShowSettings(false); setShowAch(false); setShowAim(false); setInspect(null); setShowInf(false); };
    const inGame = (tb: TabId) => { if (!s) { setScreen('setup'); return false; } closeAll(); setScreen('game'); setTab(tb); return true; };
    switch (r.route) {
      case 'play': closeAll(); setScreen(s ? 'game' : 'setup'); if (s) setTab('desk'); break;
      case 'setup': closeAll(); setScreen('setup'); break; // never starts or replaces a pontificate by itself
      case 'desk': case 'treasury': case 'decrees': case 'faithful': inGame(r.route); break;
      case 'world': if (inGame('world')) setWorldRegion((w) => ({ id: (r.region as RegionId | undefined) ?? null, n: w.n + 1 })); break;
      case 'achievements': if (s) { closeAll(); setScreen('game'); } setShowAch(true); break;
      case 'endings': closeAll(); setEndingReturn(s ? 'game' : 'title'); setInitialEnding(null); setScreen('endings'); break;
      case 'unlock': setPay((x) => x ?? ''); break; // shows the unlock screen; never purchases
      default: break; // unknown links keep the normal start screen
    }
  };
  const queueLink = (url: string | null) => { if (!url) return; linkArrived.current = true; pendingLink.current = url; };
  useEffect(() => {
    Linking.getInitialURL().then((u) => { if (u && !linkArrived.current) queueLink(u); }).catch(() => undefined);
    const sub = Linking.addEventListener('url', (e) => queueLink(e.url));
    const stopReminders = listenForReminderTaps((route) => queueLink(GR.DEEP_LINK_SCHEME + '://' + route));
    return () => { sub.remove(); stopReminders(); };
  }, []);
  useEffect(() => {
    if (!loaded || !growthReady || pendingLink.current === null || screen === 'classroom') return; // links wait while a class is using Classroom mode
    const u = pendingLink.current; pendingLink.current = null; applyLink(u);
  }, [loaded, growthReady, growth, screen]);
  useEffect(() => { const sub = AppState.addEventListener('change', (st) => { if (st === 'active') { updateGrowth((g) => GR.resumeSession(g, Date.now())); reportPendingGameCenter().catch(() => undefined); flushAudienceScore().catch(() => undefined); } else updateGrowth((g) => GR.touch(g, Date.now())); }); return () => sub.remove(); }, []);

  // ---- Milestones. Review: first pontificate month cycle completed (first monthly report closed) or a conclave. Reminders: after the first monthly report.
  useEffect(() => { if (reportsClosed > 0) updateGrowth((g) => GR.markNotificationMilestone(GR.markReviewMilestone(g))); }, [reportsClosed]);
  useEffect(() => { if (conclaves > 0) updateGrowth((g) => GR.markReviewMilestone(g)); }, [conclaves]);

  const paywallOpen = pay !== null || (nudge !== null && !ent.fullUnlock);
  const onboardingNow = screen !== 'game' || qs >= 0;
  const busyNow = screen === 'classroom' || packsOpen || showTitles || dailyOffer || showSettings || showAch || showAim || inspect !== null || showInf || report || moreApps || !!toastMsg || (!!s && !!s.ended);
  const notifDue = !!growth && GR.shouldOfferNotifications(growth, { now: Date.now(), onboarding: onboardingNow, busy: busyNow, purchasing: paywallOpen });

  // ---- Native review prompt (Apple decides whether it appears). Never in onboarding or before the 3rd session.
  useEffect(() => {
    if (!growthReady || !growth) return;
    const id = setTimeout(() => {
      const cur = growthRef.current; if (!cur) return;
      if (!GR.canRequestReview(cur, { now: Date.now(), onboarding: onboardingNow, purchasing: paywallOpen, busy: busyNow || emailCardVisibleRef.current, notificationOfferDue: notifDue })) return;
      updateGrowth((g) => GR.recordReviewRequest(g, Date.now()));
      requestNativeReview().catch(() => undefined);
    }, 2500);
    return () => clearTimeout(id);
  }, [growthReady, growth, onboardingNow, paywallOpen, busyNow, notifDue, screen]);

  useEffect(() => { if (notifDue && !offerOpen) { setOfferOpen(true); updateGrowth((g) => GR.recordNotificationOffer(g, Date.now())); } }, [notifDue, offerOpen]);
  useEffect(() => { if (offerOpen && (onboardingNow || paywallOpen)) setOfferOpen(false); }, [offerOpen, onboardingNow, paywallOpen]);
  const showOffer = offerOpen && !onboardingNow && !paywallOpen && !busyNow;
  const turnOnReminders = async () => {
    setOfferOpen(false);
    const ok = await askNotificationPermission();
    updateGrowth((g) => GR.recordNotificationPermission(g, ok, Date.now(), 'card'));
    if (ok) await scheduleWeeklyReminder(REMINDER_TITLE, REMINDER_BODY, 'play');
  };
  const notNowReminders = () => { setOfferOpen(false); updateGrowth((g) => GR.declineNotificationOffer(g, Date.now())); };
  const toggleReminders = async (on: boolean) => {
    setReminderNote(null);
    if (!on) { await cancelReminders(); updateGrowth((g) => GR.setRemindersEnabled(g, false)); return; }
    const perm = await notificationPermission();
    const action = GR.settingsEnableAction(perm);
    if (action === 'open_settings') { setReminderNote('Notifications are off for Pontifex in iPhone Settings.'); return; }
    const ok = action === 'schedule' ? true : await askNotificationPermission();
    updateGrowth((g) => GR.recordNotificationPermission(g, ok, Date.now(), 'settings'));
    if (ok) await scheduleWeeklyReminder(REMINDER_TITLE, REMINDER_BODY, 'play'); else setReminderNote('Notifications are off for Pontifex in iPhone Settings.');
  };
  // ---- Optional email updates: from the 3rd session, never once subscribed, 30 days after "Not now".
  const [emailConfirmation, setEmailConfirmation] = useState(false);
  const emailBusy = showSettings || showAch || showAim || inspect !== null || showInf || report || moreApps || showOffer || notifDue || (!!s && !!s.ended);
  const emailContext = { sessions: growth?.sessions ?? 0, now: Date.now(), onboarding: onboardingNow, busy: emailBusy, purchasing: paywallOpen };
  const emailEligible = loaded && growthReady && emailReady && EU.shouldShowEmailCard(emailState, emailContext);
  const otherPromptThisSession = !!growth && growth.sessionPrompt !== 'none';
  useEffect(() => {
    if (!emailEligible || otherPromptThisSession || emailCardOpen) return;
    const id = setTimeout(() => {
      setEmailCardOpen(true);
      updateEmail((x) => EU.recordEmailEvent(x, 'email_signup_shown', Date.now(), { placement: 'card' }));
    }, 1500);
    return () => clearTimeout(id);
  }, [emailEligible, otherPromptThisSession, emailCardOpen]);
  const showEmailCard = emailCardOpen && !onboardingNow && !paywallOpen && !emailBusy && (emailState.subscribed ? emailConfirmation : (emailConfirmation || emailState.dismissedUntil <= Date.now()));
  const emailCardVisibleRef = useRef(false);
  emailCardVisibleRef.current = showEmailCard || (emailEligible && !otherPromptThisSession);
  const emailPalette: EmailPalette = { card: t.card, text: t.text, sub: t.sub, border: t.border, accent: t.accent, accentText: '#FFFFFF', field: t.bg, error: t.bad, good: t.good };
  const emailOutcome = (outcome: EU.SubscribeOutcome) => {
    if (outcome.kind === 'pending' || outcome.kind === 'already_subscribed') {
      setEmailConfirmation(true);
      updateEmail((x) => EU.recordEmailEvent(EU.markEmailSubscribed(x, Date.now()), 'email_signup_succeeded', Date.now(), { result: outcome.kind }));
    } else if (outcome.kind === 'error' || outcome.kind === 'queued' || outcome.kind === 'rate_limited') {
      updateEmail((x) => EU.recordEmailEvent(x, 'email_signup_failed', Date.now(), { result: outcome.kind === 'error' ? outcome.reason : outcome.kind }));
    }
  };
  const settingsEmailOutcome = (outcome: EU.SubscribeOutcome) => {
    emailOutcome(outcome);
    if (outcome.kind === 'pending' || outcome.kind === 'already_subscribed') { setEmailCardOpen(false); setEmailConfirmation(false); }
  };
  const dismissEmail = () => {
    if (!emailRef.current.subscribed) updateEmail((x) => EU.dismissEmailCard(x, Date.now()));
    setEmailCardOpen(false); setEmailConfirmation(false);
  };

  const openCrossLink = (x: GR.CrossLink) => { trackGrowth('cross_link_tap', { placement: x.id }); setMoreApps(false); if (x.kind === 'app' && x.appId) openCrossLinkApp(x.appId, x.url); else openWebLink(x.url); };
  const closeReport = () => { setReport(false); setReportsClosed((n) => n + 1); if (goalJustMet) { setGoalJustMet(false); if (DY.shouldOfferDailyReminder(dailyRef.current, { justMetGoal: true, now: Date.now(), busy: false })) setDailyOffer(true); } };
  const turnOnDaily = async (hour: number) => {
    setDailyOffer(false);
    const perm = await notificationPermission();
    const ok = perm === 'granted' ? true : perm === 'denied' ? false : await askNotificationPermission();
    if (ok) { await scheduleDailyReminder(hour, DAILY_TITLE, DAILY_BODY, 'play'); updateDaily({ enabled: true, hour, offered: true }); toast('Daily reminder set for ' + hour + ':00.'); }
    else { updateDaily({ offered: true, declinedUntil: Date.now() + 14 * 86400000 }); toast('Notifications are off for Pontifex in iPhone Settings.'); }
  };
  const notNowDaily = () => { setDailyOffer(false); updateDaily({ offered: true, declinedUntil: Date.now() + 14 * 86400000 }); };
  const toggleDaily = async (on: boolean) => { if (!on) { await cancelDailyReminder(); updateDaily({ enabled: false }); return; } await turnOnDaily(dailyRef.current.hour); };
  useEffect(() => { if (pay !== null) trackGrowth('paywall_view', { placement: 'unlock' }); }, [pay !== null]);

  const openEndings = (initial: END.EndingId | null = null) => {
    setShowSettings(false); setShowAch(false);
    if (screen === 'title' || screen === 'setup' || screen === 'game') setEndingReturn(screen);
    setInitialEnding(initial);
    void endingStore.current!.record(s);
    setScreen('endings');
  };
  const closeEndings = () => setScreen(endingReturn === 'game' && !s ? 'title' : endingReturn);

  if (!loaded) return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  return <ThemeCtx.Provider value={t}><SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}><StatusBar style={t.dark ? 'light' : 'dark'} />
    {screen === 'endings' ? <EndingsGalleryScreen collection={endings} initial={initialEnding} onClose={closeEndings}
        onShare={async (e) => { trackGrowth('share_tap', { placement: 'pontificate' }); try { await Share.share({ message: withShareLink('In Pontifex, my pontificate reached the ending “' + e.title + '”. I’ve collected ' + END.collectedCount(endings) + ' of ' + END.ENDINGS.length + ' endings.' + String.fromCharCode(10) + 'Pontifex: The Papal Dynasty on the App Store: https://apps.apple.com/app/id6846537971', 'pontificate') }); } catch { toast('Sharing is not available here.'); } }}
        onGameCenter={async () => { const saved = await endingStore.current!.record(s); await syncEndingAchievements(END.endingAchievementIds(saved.collection)); const ok = await openGameCenterDashboard('achievements'); if (!ok) toast('Game Center is not available right now.'); }} />
      : screen === 'audience' ? <DailyAudienceScreen state={audience} archiveOwned={!!ent.audienceArchive} archivePrice={archivePrice} onAnswer={answerAudience} onBuyArchive={buyArchive} onRestore={restore} onClose={() => setScreen('title')} />
      : screen === 'party' ? <ConclavePartyScreen onClose={() => setScreen('title')} />
      : screen === 'classroom' ? <ClassroomScreen onClose={() => setScreen('title')} />
      : screen === 'title' ? <TitleScreen counts={P.discovery(hasSave ? s : null)} hasSave={hasSave && !!s} onContinue={() => { if (s?.pack && !ownsPack(ent, s.pack)) { setPacksOpen(true); setPreviewPack(s.pack as PackId); return; } setScreen('game'); }} onNew={() => { setSetupPack(null); setScreen('setup'); }} onPacks={() => setPacksOpen(true)} ownedPacks={(ent.packs ?? []).length} onAudience={() => setScreen('audience')} onParty={() => setScreen('party')} onClassroom={() => { setPay(null); setNudge(null); setPacksOpen(false); setMoreApps(false); setScreen('classroom'); }} onEndings={() => openEndings()} endingsCount={END.collectedCount(endings)} />
      : screen === 'setup' ? <Setup pack={setupPack} full={ent.fullUnlock} onPay={(m) => setPay(m)} onBack={() => setScreen('title')} onStart={startGame} />
      : s ? <View style={{ flex: 1 }}>
        <Header s={s} onInspect={(k) => { tap(); setInspect(k); }} onSettings={() => setShowSettings(true)} onAim={() => setShowAim(true)} onInfluence={() => setShowInf(true)} />
        <ScrollView key={tab} testID="main-scroll" contentContainerStyle={{ padding: 16, paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
          {tab === 'desk' ? <><DailyGoalCard log={dayLog} s={s} packsPlayed={packsPlayed} onTitles={() => setShowTitles(true)} /><Desk s={s} act={act} advance={advance} onEndings={() => openEndings(END.currentEnding(s))} onAim={() => setShowAim(true)} full={unlimitedPlay(ent, s.pack)} onSuccessor={() => { void endingStore.current!.record(s); if (!ent.fullUnlock) { setPay('Unlock the Full Game to elect a successor and continue your papal dynasty.'); return false; } return true; }} onBump={() => { save(s); checkAch(s); bump(); }} onConclave={() => setConclaves((n) => n + 1)} goTab={setTab} advisers={settings.advisers !== false} /></>
            : tab === 'treasury' ? <Treasury s={s} act={act} bump={bump} />
            : tab === 'decrees' ? <Decrees s={s} act={act} full={ent.fullUnlock} onPay={(m) => setPay(m)} />
            : tab === 'faithful' ? <Faithful s={s} act={act} full={ent.fullUnlock} onPay={(m) => setPay(m)} onInfluence={() => setShowInf(true)} />
            : <World s={s} act={act} full={ent.fullUnlock} onPay={(m) => setPay(m)} focus={worldRegion} />}
        </ScrollView>
        <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: t.border, backgroundColor: t.head, paddingBottom: 4 }}>
          {TABS.map(([id, icon, label]) => <Pressable key={id} testID={'tab-' + id} accessibilityRole="tab" accessibilityState={{ selected: tab === id }} onPress={() => { tap(); setTab(id); }} style={{ flex: 1, alignItems: 'center', paddingVertical: 8, minHeight: 56 }}>
            <Icon name={icon} size={22} color={tab === id ? t.accent : t.sub} /><Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11, marginTop: 3, textAlign: 'center', fontWeight: tab === id ? '800' : '600', color: tab === id ? t.accent : t.sub }}>{label}</Text>
            {id === 'desk' && s.pending.length ? <View style={{ position: 'absolute', top: 4, right: 18, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{s.pending.length}</Text></View> : null}
          </Pressable>)}
        </View>
        <Inspector s={s} k={inspect} onClose={() => setInspect(null)} goTab={(tb) => { setInspect(null); setTab(tb); }} />
        <ReportSheet s={s} visible={report} onClose={closeReport} onShare={shareHeadline} />
        <InfluenceSheet s={s} visible={showInf} onClose={() => setShowInf(false)} />
      </View> : null}
    <SettingsSheet visible={showSettings} onClose={() => setShowSettings(false)} settings={settings} upd={updSettings} full={ent.fullUnlock} onUnlock={() => { setShowSettings(false); setPay('Unlock everything Pontifex has to offer.'); }} onRestore={restore} onShare={doShare} onRate={rate} onQuick={() => { setShowSettings(false); setQs(0); }} onAim={() => { setShowSettings(false); setShowAim(true); }} counts={s ? P.discovery(s) : null} achCount={(settings.ach ?? []).length} onAch={() => { setShowSettings(false); setShowAch(true); }} onGameCenter={async () => { if (s) await syncGameCenter(s).catch(() => undefined); const ok = await openGameCenterDashboard('default'); if (!ok) toast('Sign in to Game Center in iOS Settings to view achievements and leaderboards.'); }}
      reminders={!!growth?.notif.enabled} onToggleReminders={toggleReminders} reminderNote={reminderNote} onMoreApps={() => { setShowSettings(false); setMoreApps(true); }}
      emailContent={emailReady ? (close: () => void) => <EmailUpdatesSettings palette={emailPalette} subscribed={emailState.subscribed} onOutcome={settingsEmailOutcome} onDismiss={close} /> : null}
      onEmailOpen={() => updateEmail((x) => EU.recordEmailEvent(x, 'email_signup_settings_opened', Date.now(), { placement: 'settings' }))}
      onEndings={() => openEndings()} onPacks={() => { setShowSettings(false); setPacksOpen(true); }} dailyOn={daily.enabled} onToggleDaily={toggleDaily} onNew={() => { setShowSettings(false); setSetupPack(null); setScreen('setup'); }} onRenounce={() => { if (s) { if (!s.ended) P.renounce(s); save(s); bump(); setShowSettings(false); setTab('desk'); checkAch(s); } }} inGame={screen === 'game' && !!s} />
    <Sheet visible={showAch} onClose={() => setShowAch(false)} title="Achievements" kicker={(settings.ach ?? []).length + ' of ' + ACHIEVEMENTS.length + ' earned · kept on this device'}>
      {ACHIEVEMENTS.map((a) => { const got = (settings.ach ?? []).includes(a.id); return <Row key={a.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.border, opacity: got ? 1 : 0.55 }}><Icon name="star" size={20} color={got ? t.gold : t.border} /><View style={{ marginLeft: 10, flex: 1 }}><Body style={{ fontWeight: '800' }}>{a.title}</Body><Body sub>{a.desc}</Body></View>{got ? <Tag label="Earned" color={t.good} /> : null}</Row>; })}
      <Btn label="Close" kind="secondary" onPress={() => setShowAch(false)} />
    </Sheet>
    <Sheet visible={pay !== null && screen !== 'classroom'} onClose={() => setPay(null)} title="Pontifex Full Game" kicker="One payment · no subscription · no ads">
      {pay ? <Body>{pay}</Body> : null}
      {s && !ent.fullUnlock ? <Body sub style={{ marginTop: 6 }}>{Math.max(0, P.FREE_MONTHS - s.turn) > 0 ? Math.max(0, P.FREE_MONTHS - s.turn) + ' of ' + P.FREE_MONTHS + ' free months left in this pontificate.' : 'You have played all ' + P.FREE_MONTHS + ' free months.'}</Body> : null}
      {FULL_GAME_FEATURES.map((f) => <Row key={f.title} style={{ marginTop: 12, alignItems: 'flex-start' }}><Icon name="check" size={18} color={t.good} /><View style={{ marginLeft: 8, flex: 1 }}><Body style={{ fontWeight: '800' }}>{f.title}</Body><Body sub>{f.body}</Body></View></Row>)}
      <Btn testID="buy" label={'Unlock Full Game' + (price ? ' · ' + price : '')} onPress={buy} />
      <Body sub style={{ textAlign: 'center', marginTop: 6 }}>{price ? 'One-off purchase of ' + price + '. Yours for good on this Apple ID.' : 'One-off purchase. The price is shown by the App Store.'}</Body>
      <Btn label="Restore Purchases" kind="secondary" onPress={restore} />
      <Btn label="Not now" kind="secondary" onPress={() => setPay(null)} />
      <Row style={{ justifyContent: 'center', marginTop: 12 }}><Text onPress={() => Linking.openURL(P.SUPPORT.privacyUrl)} style={{ color: t.sub, textDecorationLine: 'underline', marginRight: 16 }}>Privacy Policy</Text><Text onPress={() => Linking.openURL(P.SUPPORT.termsUrl)} style={{ color: t.sub, textDecorationLine: 'underline' }}>Terms of Use</Text></Row>
    </Sheet>
    <Sheet visible={nudge !== null && pay === null && !ent.fullUnlock && screen !== 'classroom'} onClose={() => setNudge(null)} title={nudge ? NUDGE_COPY[nudge].title : ''} kicker="Pontifex Full Game">
      <Body>{nudge ? NUDGE_COPY[nudge].body : ''}</Body>
      <Btn testID="nudge-see" label="See the Full Game" onPress={() => { setNudge(null); setPay(''); }} />
      <Btn testID="nudge-later" label="Not now" kind="secondary" onPress={() => setNudge(null)} />
    </Sheet>
    <Sheet visible={showAim} onClose={() => setShowAim(false)} title="The aim of the game" kicker="How to win">
      <View testID="aim-sheet">{AIM_SECTIONS.map((x) => <View key={x.head} style={{ marginBottom: 14 }}><Kicker>{x.head}</Kicker><Body>{x.body}</Body>{x.paths ? AIM_PATHS().map((p) => <View key={p.id} style={{ marginTop: 8 }}><Text maxFontSizeMultiplier={1.6} style={{ fontSize: 15, fontWeight: '700', color: t.text }}>{p.title}</Text><Body sub style={{ fontSize: 13 }}>{p.desc}</Body></View>) : null}</View>)}</View>
      <Btn testID="aim-close" label="Back to the game" onPress={() => setShowAim(false)} />
    </Sheet>
    <Sheet visible={qs >= 0} onClose={() => { setQs(-1); updSettings({ seenQuickStart: true }); updateGrowth((g) => GR.markOnboardingComplete(g, Date.now())); }} title={QUICK[Math.max(0, qs)].t} kicker={'Quick start ' + (Math.max(0, qs) + 1) + ' of ' + QUICK.length + ' · ' + QUICK[Math.max(0, qs)].k}>
      <Body>{QUICK[Math.max(0, qs)].b}</Body>
      <Row style={{ marginTop: 12 }}>{QUICK.map((_, i) => <View key={i} style={{ width: 28, height: 6, borderRadius: 3, marginRight: 6, backgroundColor: i === qs ? t.accent : t.border }} />)}</Row>
      <Btn testID="qs-next" label={qs >= QUICK.length - 1 ? 'Begin my pontificate' : 'Next'} onPress={() => { if (qs >= QUICK.length - 1) { setQs(-1); updSettings({ seenQuickStart: true }); updateGrowth((g) => GR.markOnboardingComplete(g, Date.now())); } else setQs(qs + 1); }} />
      {qs < QUICK.length - 1 ? <Btn testID="qs-skip" label="Skip" kind="ghost" onPress={() => { setQs(-1); updSettings({ seenQuickStart: true }); updateGrowth((g) => GR.markOnboardingComplete(g, Date.now())); }} /> : null}
    </Sheet>
    {showEmailCard ? <EmailUpdatesCard palette={emailPalette} subscribed={emailState.subscribed} onOutcome={emailOutcome} onDismiss={dismissEmail} /> : null}
    {showOffer ? <ReminderCard onTurnOn={turnOnReminders} onNotNow={notNowReminders} /> : null}
    {dailyOffer && !showOffer && screen === 'game' && !report ? <DailyReminderCard hour={daily.hour} onTurnOn={turnOnDaily} onNotNow={notNowDaily} /> : null}
    <PackStoreSheet visible={packsOpen && screen !== 'classroom'} ent={ent} prices={packPrices} preview={previewPack} onPreview={setPreviewPack} onBuy={buyPack} onStart={startPack} onRestore={restore} onClose={() => { setPacksOpen(false); setPreviewPack(null); }} />
    <TitlesSheet visible={showTitles} s={s} packsPlayed={packsPlayed} bestStreak={dayLog?.bestStreak ?? 0} onClose={() => setShowTitles(false)} />
    <MoreAppsSheet visible={moreApps && screen !== 'classroom'} onOpen={openCrossLink} onClose={() => setMoreApps(false)} />
    {toastMsg ? <View pointerEvents="none" style={{ position: 'absolute', bottom: 90, left: 20, right: 20, backgroundColor: t.text, borderRadius: 10, padding: 14 }}><Text style={{ color: t.bg, fontWeight: '700', textAlign: 'center' }}>{toastMsg}</Text></View> : null}
  </SafeAreaView></ThemeCtx.Provider>;
}

function TitleScreen({ hasSave, onContinue, onNew, counts, onPacks, ownedPacks, onAudience, onParty, onClassroom, onEndings, endingsCount }: { onClassroom: () => void; onEndings: () => void; endingsCount: number; onAudience: () => void; onParty: () => void; onPacks: () => void; ownedPacks: number; hasSave: boolean; onContinue: () => void; onNew: () => void; counts: P.Discovery }) {
  const t = useT();
  return <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1, justifyContent: 'center' }}>
    <View style={{ alignItems: 'center', marginBottom: 28 }}><Icon name="crest" size={64} color={t.gold} />
      <Text style={{ fontFamily: 'Georgia', fontSize: 40, fontWeight: '700', color: t.text, marginTop: 12 }}>Pontifex</Text>
      <Text style={{ fontSize: 13, letterSpacing: 2, color: t.gold, fontWeight: '700', marginTop: 4 }}>THE PAPAL DYNASTY</Text>
      <Body sub style={{ textAlign: 'center', marginTop: 16 }}>Lead the Catholic Church one month at a time. Guide the faith, steady the Curia and carry the Gospel to the whole world.</Body>
      <Body style={{ textAlign: 'center', marginTop: 10, fontWeight: '700' }}>The aim: earn a historic triumph before the cardinals lose patience.</Body></View>
    <Counters counts={counts} showFound={hasSave} />
    {hasSave ? <Btn testID="continue" label="Continue pontificate" onPress={onContinue} /> : null}
    <Btn testID="new-game" label="Begin a new pontificate" kind={hasSave ? 'secondary' : 'primary'} onPress={onNew} />
    <Btn testID="scenario-packs" label={'Scenario packs' + (ownedPacks ? ' · ' + ownedPacks + ' owned' : '')} kind="secondary" onPress={onPacks} />
    <Btn testID="daily-audience" label="Daily Audience" kind="secondary" onPress={onAudience} />
    <Btn testID="conclave-party" label="Conclave party" kind="secondary" onPress={onParty} />
    <Btn testID="classroom-mode" label="Classroom mode" kind="secondary" onPress={onClassroom} />
    <Pressable testID="title-endings" accessibilityRole="button" onPress={onEndings} style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 8 }}>
      <Text maxFontSizeMultiplier={1.6} style={{ color: t.accent, fontSize: 15, fontWeight: '700', textAlign: 'center' }}>Endings gallery · {endingsCount} of {END.ENDINGS.length}</Text>
    </Pressable>
  </ScrollView>;
}

function Setup({ full, onPay, onBack, onStart, pack }: { full: boolean; onPay: (m: string) => void; onBack: () => void; onStart: (s: PapalState) => void; pack?: PackId | null }) {
  const t = useT(); const pk = packDef(pack); const [name, setName] = useState('Leo'); const [num, setNum] = useState('XV'); const [origin, setOrigin] = useState<RegionId>('europe'); const [trait, setTrait] = useState('pastor'); const [diff, setDiff] = useState<Difficulty>('normal');
  return <ScrollView contentContainerStyle={{ padding: 16 }}>
    {pk ? <Card testID="setup-pack"><Kicker>{'Scenario pack · ' + pk.era}</Kicker><H size={20}>{pk.title}</H><Body sub>{pk.summary}</Body></Card> : null}<Kicker>The conclave has chosen you</Kicker><H size={26}>Choose your papal name</H>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>{P.PAPAL_NAMES.map((n) => <Pressable key={n} testID={'name-' + n} onPress={() => setName(n)} style={{ paddingHorizontal: 14, minHeight: 40, justifyContent: 'center', borderRadius: 20, marginRight: 8, marginBottom: 8, backgroundColor: name === n ? t.accent : t.card, borderWidth: 1, borderColor: name === n ? t.accent : t.border }}><Text style={{ color: name === n ? '#fff' : t.text, fontWeight: '700' }}>{n}</Text></Pressable>)}</View>
    <Row><Body sub>Regnal number </Body><TextInput testID="regnal" value={num} onChangeText={(v) => setNum(v.toUpperCase().replace(/[^IVXL]/g, '').slice(0, 5))} style={{ borderWidth: 1, borderColor: t.border, backgroundColor: t.card, color: t.text, borderRadius: 8, paddingHorizontal: 12, height: 44, minWidth: 80, fontSize: 16 }} /></Row>
    <Card style={{ marginTop: 16 }}><Kicker>Where are you from?</Kicker><View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{P.REGION_IDS.map((r) => <Pressable key={r} testID={'origin-' + r} onPress={() => setOrigin(r)} style={{ paddingHorizontal: 12, minHeight: 38, justifyContent: 'center', borderRadius: 19, marginRight: 8, marginBottom: 8, backgroundColor: origin === r ? t.text : t.pill }}><Text style={{ color: origin === r ? t.bg : t.text, fontWeight: '700' }}>{P.REGION_INFO[r].name}</Text></Pressable>)}</View></Card>
    <Card><Kicker>Your gift</Kicker>{Object.entries(P.TRAITS).map(([id, tr]) => <Pressable key={id} testID={'trait-' + id} onPress={() => setTrait(id)} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.border }}><Row><View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: t.accent, backgroundColor: trait === id ? t.accent : 'transparent', marginRight: 10 }} /><Text style={{ fontSize: 16, fontWeight: '700', color: t.text }}>{tr.label}</Text></Row><FxChips fx={tr.fx} /></Pressable>)}</Card>
    <Card><Kicker>Difficulty</Kicker><Seg prefix="diff-" items={[['easy', 'Gentle'], ['normal', 'Standard'], ['hard', 'Hardcore' + (full ? '' : ' 🔒')]]} value={diff} onChange={(d) => { if (d === 'hard' && !full) { onPay('Hardcore difficulty is part of the Full Game.'); return; } setDiff(d); }} />
      <Body sub>{diff === 'easy' ? 'Slower decline and easier budgets. Ideal for a first pontificate.' : diff === 'normal' ? 'The balanced experience.' : 'Faster secular drift and a tougher Curia.'}</Body></Card>
    <Btn testID="start" label={'Begin as Pope ' + name + ' ' + num} onPress={() => onStart(P.newGame({ name: name + ' ' + num, origin, trait, difficulty: diff, pack: pk?.id }))} />
    <Btn label="Back" kind="ghost" onPress={onBack} />
  </ScrollView>;
}

function Header({ s, onInspect, onSettings, onAim, onInfluence }: { s: PapalState; onInspect: (k: KpiId) => void; onSettings: () => void; onAim: () => void; onInfluence: () => void }) {
  const t = useT(); const d = s.report?.deltas ?? {};
  return <View style={{ backgroundColor: t.head, borderBottomWidth: 1, borderBottomColor: t.border, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 10 }}>
    <Row><View style={{ flex: 1 }}><Text testID="date-label" maxFontSizeMultiplier={1.3} style={{ fontSize: 17, fontWeight: '800', color: t.text }}>{P.dateLabel(s)}</Text><Text maxFontSizeMultiplier={1.3} style={{ fontSize: 13, color: t.sub, fontFamily: 'Georgia' }}>{P.popeTitle(s.pope)} · age {s.pope.age}</Text></View>
      <Pressable testID="influence" onPress={onInfluence} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.pill, borderRadius: 18, paddingHorizontal: 12, minHeight: 36, marginRight: 4 }}><Icon name="star" size={16} color={t.gold} /><Text style={{ marginLeft: 5, fontWeight: '800', color: t.text }}>{Math.floor(s.influence)}</Text><Text style={{ marginLeft: 4, fontSize: 12, color: t.good, fontWeight: '700' }}>+{P.influencePerMonth(s)}</Text></Pressable>
      <Pressable testID="aim-open" accessibilityRole="button" accessibilityLabel="How to win: the aim of the game" onPress={onAim} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: t.pill, alignItems: 'center', justifyContent: 'center', marginRight: 2 }}><Text maxFontSizeMultiplier={1.2} style={{ fontSize: 17, fontWeight: '800', color: t.text }}>?</Text></Pressable>
      <Pressable testID="settings" accessibilityLabel="Settings" onPress={onSettings} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="menu" size={24} color={t.text} /></Pressable></Row>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8, marginHorizontal: -3 }}>{P.KPI_IDS.map((k) => { const v = s.kpi[k]; const dv = d[k] ?? 0; const low = k === 'treasury' ? v < 20 : v < 35;
      return <Pressable key={k} testID={'top-' + k} accessibilityLabel={P.KPI_INFO[k].label + ' ' + fmtKpi(k, v)} onPress={() => onInspect(k)} style={({ pressed }) => ({ width: '33.333%', padding: 3, opacity: pressed ? 0.75 : 1 })}>
        <View style={{ backgroundColor: t.card, borderWidth: 1, borderColor: low ? t.bad : t.border, borderRadius: 8, paddingVertical: 7, paddingHorizontal: 7 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3} style={{ fontSize: 11, fontWeight: '700', letterSpacing: 0, color: t.sub }}>{P.KPI_INFO[k].short}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline' }}><Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3} style={{ fontSize: 19, fontWeight: '800', color: low ? t.bad : t.text, marginRight: 4 }}>{fmtKpi(k, v)}</Text>{dv ? <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 11, fontWeight: '800', color: dv > 0 ? t.good : t.bad }}>{dv > 0 ? '▲' : '▼'}{Math.abs(dv) < 1 ? Math.abs(dv).toFixed(1) : Math.round(Math.abs(dv))}</Text> : null}</View>
        </View></Pressable>; })}</View>
  </View>;
}

function Inspector({ s, k, onClose, goTab }: { s: PapalState; k: KpiId | null; onClose: () => void; goTab: (t: TabId) => void }) {
  const t = useT(); if (!k) return null; const info = P.KPI_INFO[k]; const proj = P.project(s, 6)[k]; const v = s.kpi[k]; const end = proj[proj.length - 1]; const drivers = s.report?.drivers[k] ?? [];
  const status = k === 'treasury' ? (v > 100 ? 'Healthy' : v > 40 ? 'Steady' : v > 0 ? 'Tight' : 'In debt') : v >= 70 ? 'Strong' : v >= 50 ? 'Steady' : v >= 35 ? 'Weak' : 'In danger';
  const trend = end - v;
  return <Sheet visible onClose={onClose} title={info.label} kicker="Metric inspector">
    <Row><Text testID="inspector-value" style={{ fontSize: 40, fontWeight: '800', color: t.text }}>{fmtKpi(k, v)}</Text><View style={{ marginLeft: 12, flex: 1 }}><Tag label={status} color={status === 'Strong' || status === 'Healthy' ? t.good : status === 'Steady' ? t.gold : t.bad} /><Text style={{ color: trend >= 0 ? t.good : t.bad, fontWeight: '700' }}>{trend >= 0 ? 'Rising' : 'Falling'} to {fmtKpi(k, end)} in 6 months</Text></View></Row>
    <Body sub style={{ marginTop: 8 }}>{info.desc}</Body>
    <Card style={{ marginTop: 12 }}><Kicker>Trend and 6-month trajectory</Kicker><Spark history={s.history[k].slice(-24)} projection={proj} width={300} /><Row style={{ marginTop: 6 }}><View style={{ width: 16, height: 3, backgroundColor: t.accent, marginRight: 6 }} /><Text style={{ color: t.sub, fontSize: 12, marginRight: 14 }}>Past months</Text><View style={{ width: 16, height: 3, backgroundColor: t.gold, marginRight: 6 }} /><Text style={{ color: t.sub, fontSize: 12 }}>If nothing changes</Text></Row></Card>
    {k === 'treasury' ? <><BalanceSheet s={s} compact /><Card testID="income-drivers"><Kicker>Top income drivers</Kicker>{[...P.incomeStreams(s).parts].sort((a, b) => b.value - a.value).slice(0, 3).map((p) => <Row key={p.id} style={{ justifyContent: 'space-between', paddingVertical: 5 }}><View style={{ flex: 1, paddingRight: 8 }}><Body>{p.label}</Body><Text style={{ fontSize: 12, color: t.sub }}>{p.driver}</Text></View><Text style={{ fontWeight: '800', color: t.good }}>+€{p.value}m</Text></Row>)}
      <Btn testID="inspector-open-treasury" small kind="secondary" label="Balance the budget in Treasury ›" onPress={() => goTab('treasury')} /></Card></> : null}
    <Card><Kicker>Top drivers last month</Kicker>{drivers.length ? drivers.map((d) => <Row key={d.label} style={{ justifyContent: 'space-between', paddingVertical: 6 }}><Body>{d.label}</Body><Text style={{ fontWeight: '800', color: d.value >= 0 ? t.good : t.bad }}>{d.value > 0 ? '+' : ''}{d.value}</Text></Row>) : <Body sub>Advance a month to see what moved this measure.</Body>}</Card>
    <Card><Kicker>What moves it</Kicker>{info.movedBy.map((m) => <Pressable key={m.how} testID={'goto-' + m.tab} onPress={() => goTab(m.tab)} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.border }}><Row style={{ justifyContent: 'space-between' }}><Body style={{ flex: 1 }}>{m.how}</Body><Text style={{ color: t.accent, fontWeight: '700' }}>{TABS.find((x) => x[0] === m.tab)![2]} ›</Text></Row></Pressable>)}</Card>
  </Sheet>;
}

function ReportSheet({ s, visible, onClose, onShare }: { s: PapalState; visible: boolean; onClose: () => void; onShare: () => void }) {
  const t = useT(); const r = s.report; if (!visible || !r) return null;
  return <Sheet visible onClose={onClose} title={'Report for ' + P.dateLabel(s).split(' · ')[0]} kicker="Monthly report">
    <Card testID="morning-papers" style={{ marginBottom: 8 }}><Kicker>The morning papers</Kicker>{pressHeadlines(s).map((h) => <View key={h.headline} style={{ paddingVertical: 6 }}><Text style={{ fontSize: 11, fontWeight: '800', color: t.sub, letterSpacing: 0.6 }}>{h.paper.toUpperCase()}</Text><Text style={{ fontFamily: 'Georgia', fontSize: 17, fontWeight: '700', color: t.text }}>{h.headline}</Text></View>)}</Card>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{P.KPI_IDS.map((k) => r.deltas[k] ? <Chip key={k} label={P.KPI_INFO[k].short} v={r.deltas[k]!} unit={k === 'treasury' ? '€' : undefined} /> : null)}</View>
    {r.lines.map((l) => <Card key={l} style={{ marginTop: 8 }}><Body>{l}</Body></Card>)}
    <Body sub style={{ marginTop: 8 }}>{s.pending.length ? s.pending.length + ' new matter' + (s.pending.length > 1 ? 's await' : ' awaits') + ' your decision.' : 'Your desk is clear.'}</Body>
    <Btn testID="report-ok" label="To the Papal Desk" onPress={onClose} />
    <Btn testID="report-share" kind="secondary" small label="Share this headline" onPress={onShare} />
  </Sheet>;
}

function InfluenceSheet({ s, visible, onClose }: { s: PapalState; visible: boolean; onClose: () => void }) {
  const t = useT(); if (!visible) return null; const inc = P.income(s);
  return <Sheet visible onClose={onClose} title="Influence and funds" kicker="How you earn">
    <Card><Kicker>Influence · +{P.influencePerMonth(s)} each month</Kicker><Body sub>Influence is your personal standing. You spend it on decrees, journeys, synods and missions.</Body>
      {P.influenceIncome(s).map((d) => <Row key={d.label} style={{ justifyContent: 'space-between', paddingVertical: 4 }}><Body>{d.label}</Body><Text style={{ fontWeight: '800', color: t.good }}>+{d.value}</Text></Row>)}
      <Body sub style={{ marginTop: 6 }}>Earn more: General Audience (+2), Christmas Midnight Mass and Easter Urbi et Orbi (+3), completing objectives (+3 to +6). Raise Authority and Unity to grow your monthly income.</Body></Card>
    <Card><Kicker>Funds · {money(P.monthlyNet(s))} each month</Kicker>
      {inc.parts.map((d) => <Row key={d.id} style={{ justifyContent: 'space-between', paddingVertical: 4 }}><Body style={{ flex: 1 }}>{d.label}</Body><Text style={{ fontWeight: '800', color: t.good }}>+€{d.value}m</Text></Row>)}
      <Row style={{ justifyContent: 'space-between', paddingVertical: 4 }}><Body>Spending and running costs</Body><Text style={{ fontWeight: '800', color: t.bad }}>−€{P.spending(s)}m</Text></Row>
      <Body sub style={{ marginTop: 6 }}>Raise funds in Treasury: four income sliders (Peter’s Pence, Museums, Diocesan Levy, Investments) and five fundraisers (Appeal, Gala, Jubilee, Curia Audit, Restoration Bond). Higher Faith, Reach and Clergy approval grow donations. Benefactors, Museums Late Opening and concerts in Faithful also earn funds.</Body></Card>
    <Btn label="Got it" onPress={onClose} />
  </Sheet>;
}

type Act = (fn: (g: PapalState) => string | null | void, ok?: string) => void;
const COUNTER_LABELS: [keyof P.Discovery, string][] = [['decrees', 'Decrees'], ['matters', 'Matters'], ['missions', 'Missions'], ['actions', 'Actions'], ['triumphs', 'Triumphs']];
function Counters({ counts, showFound }: { counts: P.Discovery; showFound: boolean }) {
  const t = useT();
  return <View testID="counters" style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginBottom: 18 }}>
    {COUNTER_LABELS.map(([k, label]) => <View key={k} testID={'count-' + k} style={{ alignItems: 'center', minWidth: 64, paddingHorizontal: 6, paddingVertical: 6, margin: 3, borderRadius: 10, borderWidth: 1, borderColor: t.border, backgroundColor: t.card }}>
      <Text style={{ fontSize: 16, fontWeight: '800', color: t.text }}>{showFound ? counts[k].n + '/' + counts[k].total : counts[k].total}</Text>
      <Text style={{ fontSize: 11, fontWeight: '700', color: t.sub }}>{label}</Text></View>)}
  </View>;
}
function StrategyCards({ s, full, goTab, onAim }: { s: PapalState; full: boolean; goTab: (t: TabId) => void; onAim: () => void }) {
  const t = useT(); const [open, setOpen] = useState<string | null>(null); const b = P.blocs(s); const pm = P.pushMonths(s);
  const lockAt: Record<P.BlocId, number> = { curia: P.LOCK_LEVEL, faithful: P.APPROVAL_LOCK, powers: 30 };
  return <View>
    {(s.low ?? 0) >= 2 || (s.curiaLow ?? 0) >= 2 ? <Card testID="pushout-warning" style={{ borderColor: t.bad, borderWidth: 2 }}><Kicker color={t.bad}>Your papacy is in danger</Kicker>
      <Body>{(s.low ?? 0) >= 2 ? 'Approval has been under ' + P.PUSH_LEVEL + '% for ' + s.low + ' months. After ' + pm + ', the cardinals will ask you to step aside.' : 'The Curia has been close to revolt for ' + s.curiaLow + ' months. After ' + pm + ', you will be persuaded to resign.'}</Body></Card> : null}
    <Card testID="blocs"><Kicker>Powers pulling at the papacy</Kicker>
      {(['curia', 'faithful', 'powers'] as P.BlocId[]).map((k) => <Pressable key={k} onPress={() => goTab(k === 'powers' ? 'world' : 'faithful')} style={{ marginTop: 8 }}>
        <Row style={{ justifyContent: 'space-between' }}><Body style={{ fontWeight: '700' }}>{P.BLOC_INFO[k].label}</Body><Text style={{ fontWeight: '800', color: b[k] < lockAt[k] ? t.bad : b[k] < lockAt[k] + 8 ? t.warn : t.text }}>{Math.round(b[k])}{b[k] < lockAt[k] ? ' · locking actions' : ''}</Text></Row>
        <Bar value={b[k]} color={b[k] < lockAt[k] ? t.bad : b[k] < lockAt[k] + 8 ? t.gold : t.good} height={6} />
        <Text style={{ fontSize: 12, color: t.sub, marginTop: 2 }}>{P.BLOC_INFO[k].desc}</Text></Pressable>)}</Card>
    <Card testID="triumphs"><Kicker>Your aim · paths to triumph</Kicker>
      <Body sub style={{ fontSize: 13 }}>Meet all four goals of one path and hold them for {P.TRIUMPH_HOLD} months in a row. No path can be held in your first {P.TRIUMPH_MIN_REIGN} months.{full ? '' : ' Most reigns need well beyond the free months to get there.'}</Body>
      <Pressable testID="aim-link" accessibilityRole="button" onPress={onAim} style={{ minHeight: 40, justifyContent: 'center' }}><Text maxFontSizeMultiplier={1.6} style={{ color: t.accent, fontWeight: '700' }}>The full aim of the game ›</Text></Pressable>
      {P.TRIUMPHS.map((tr) => { const pr = P.triumphProgress(s, tr); return <Pressable key={tr.id} testID={'triumph-' + tr.id} onPress={() => setOpen(open === tr.id ? null : tr.id)} style={{ marginTop: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}><Body style={{ fontWeight: '700', flex: 1 }}>{(s.triumphs ?? []).includes(tr.id) ? '★ ' : ''}{tr.title}</Body><Text style={{ fontWeight: '800', color: pr.met === pr.of ? t.good : t.sub }}>{pr.met}/{pr.of} goals{pr.held ? ' · ' + pr.held + '/' + P.TRIUMPH_HOLD + ' months' : ''}</Text></Row>
        <Bar value={pr.met === pr.of ? pr.held : pr.met} max={pr.met === pr.of ? P.TRIUMPH_HOLD : pr.of} height={6} color={pr.met === pr.of ? t.good : t.gold} />
        {open === tr.id ? <View style={{ marginTop: 4 }}><Body sub style={{ fontSize: 13 }}>{tr.desc}</Body>{tr.conds.map((c) => { const target = P.triumphTarget(s, c.target); const now = c.now(s); return <Row key={c.label} style={{ justifyContent: 'space-between' }}><Text style={{ fontSize: 13, color: t.text }}>{now >= target ? '✓ ' : '○ '}{c.label}</Text><Text style={{ fontSize: 13, fontWeight: '700', color: now >= target ? t.good : t.sub }}>{Math.round(now)} / {target}</Text></Row>; })}</View> : null}
      </Pressable>; })}</Card>
  </View>;
}

function Desk({ s, act, advance, full, onSuccessor, onBump, onConclave, goTab, advisers, onAim, onEndings }: { onEndings: () => void; onConclave: () => void; onAim: () => void; s: PapalState; act: Act; advance: () => void; full: boolean; onSuccessor: () => boolean; onBump: () => void; goTab: (t: TabId) => void; advisers: boolean }) {
  const t = useT(); const c = P.canAdvance(s, full); const [pickName, setPickName] = useState<string>('Gregory'); const [cand, setCand] = useState(0);
  if (s.ended) { const cs = P.candidates(s); return <View>
    <Card testID="ended" style={s.ended.reason === 'triumph' ? { borderColor: t.gold, borderWidth: 2 } : undefined}><Kicker color={s.ended.reason === 'triumph' ? t.gold : t.accent}>{s.ended.reason === 'triumph' ? 'Triumph · Sede vacante' : 'Sede vacante'}</Kicker><H>{s.ended.text}</H><Body sub>Legacy score {P.legacyScore(s)} · {s.turn - s.pope.startTurn} month{s.turn - s.pope.startTurn === 1 ? '' : 's'} · {s.completed} objective{s.completed === 1 ? '' : 's'} · {s.stats.decrees} decrees</Body><Btn testID="ending-gallery" kind="secondary" label="View endings gallery" onPress={onEndings} /></Card>
    {full ? <ConclaveResult s={s} /> : <><Kicker>The conclave · choose the next Pope</Kicker>
    {cs.map((x, i) => <Card key={i} testID={'cand-' + i} onPress={() => setCand(i)} style={{ borderColor: cand === i ? t.accent : t.border, borderWidth: cand === i ? 2 : 1 }}><H size={17}>{x.name}</H><Body sub>{P.REGION_INFO[x.origin].name} · age {x.age} · {P.TRAITS[x.trait].label}</Body><FxChips fx={P.TRAITS[x.trait].fx} /></Card>)}</>}
    <Kicker>Choose the papal name</Kicker>
    <Seg prefix="succ-" items={P.PAPAL_NAMES.map((n) => [n, n] as [string, string])} value={pickName} onChange={setPickName} />
    <Btn testID="elect" label={'Elect as Pope ' + pickName + (full ? '' : ' 🔒')} onPress={() => { if (!onSuccessor()) return; { const o = full ? COL.runConclave(s) : null; const w = o ? o.candidates.find((x) => x.id === o.winner)! : null; P.successor(s, w ? { name: w.name, origin: w.origin, trait: w.trait, age: w.age } : cs[cand], pickName + ' ' + ['I', 'II', 'III', 'IV', 'V', 'VI'][s.popes.length % 6]); } onConclave(); onBump(); }} />
  </View>; }
  return <View>
    <Pressable testID="next-month" accessibilityRole="button" onPress={advance} style={({ pressed }) => ({ backgroundColor: c.ok ? t.accent : t.card, borderWidth: c.ok ? 0 : 1, borderColor: t.border, borderRadius: 12, padding: 16, marginBottom: 14, opacity: pressed ? 0.85 : 1 })}>
      <Row><Icon name={c.ok ? 'arrow' : 'alert'} size={22} color={c.ok ? '#fff' : t.warn} /><View style={{ marginLeft: 10, flex: 1 }}><Text style={{ fontSize: 18, fontWeight: '800', color: c.ok ? '#fff' : t.text }}>{c.ok ? 'Advance Month' : c.reason === 'free' ? 'Unlock to continue' : c.text}</Text>
        <Text style={{ color: c.ok ? '#FBEFEF' : t.sub, fontSize: 13 }}>{c.ok ? 'Treasury ' + money(P.monthlyNet(s)) + ' a month · Influence +' + P.influencePerMonth(s) + (full ? '' : ' · ' + Math.max(0, P.FREE_MONTHS - s.turn) + ' free months left') : c.reason === 'pending' ? 'Choose an option on each card below' : 'Free edition complete'}</Text></View></Row></Pressable>
    {s.pending.map((p) => { const e = ORD.displayOrderEvent(s, P.eventDef(p.id, s)); const adv = advisers ? advice(s, p.id) : null; return <Card key={p.id} testID={'ev-' + p.id}>
      <Kicker color={t.accent}>{e.id.startsWith('cause-') ? 'Cause of canonisation' : e.id.startsWith('order-') && s.order ? 'Religious order' : e.region ? P.REGION_INFO[e.region].name : 'Rome'} · Matter for decision</Kicker><H size={19}>{e.title}</H><Body>{e.text}</Body>
      {ORD.orderHelpsEvent(e, s) ? <Body sub style={{ fontSize: 13, marginTop: 6 }}>{s.order!.name} reduces some losses in this matter.</Body> : null}
      {adv ? <View testID={'advice-' + p.id} style={{ marginTop: 10, borderLeftWidth: 3, borderLeftColor: t.gold, paddingLeft: 10 }}><Text style={{ fontSize: 12, fontWeight: '800', color: t.gold, letterSpacing: 0.5 }}>{adv.who.toUpperCase()} ADVISES</Text><Body sub>{adv.text}</Body></View> : null}
      {e.choices.map((ch, i) => <Pressable key={i} testID={'opt-' + i} onPress={() => act((g) => P.resolveEvent(g, p.id, i), 'Decision made: ' + ch.label)} style={({ pressed }) => ({ borderWidth: 1, borderColor: t.border, borderRadius: 10, padding: 12, marginTop: 10, backgroundColor: pressed ? t.pill : t.card })}>
        <Row style={{ justifyContent: 'space-between' }}><Text style={{ fontSize: 16, fontWeight: '700', color: t.text, flex: 1 }}>{ch.label}</Text>{adv && adv.choice === i ? <Tag label="Advised" color={t.gold} /> : null}</Row><FxChips fx={ORD.orderEventFx(s, e, i)} />{ch.members ? <Text style={{ fontSize: 12, color: t.good, marginTop: 4 }}>+{ch.members} members for {s.order?.name}</Text> : null}{ch.follow ? <Text style={{ fontSize: 12, color: t.sub, marginTop: 4 }}>This story will return in a later month.</Text> : null}</Pressable>)}
    </Card>; })}
    {P.monthlyNet(s) < 0 && s.kpi.treasury < 40 ? <Card testID="deficit-warning" onPress={() => goTab('treasury')} style={{ borderColor: t.bad, borderWidth: 2 }}><Kicker color={t.bad}>Treasury warning</Kicker><Body>Spending exceeds income by €{Math.abs(P.monthlyNet(s))}m a month. Raise an income slider, trim spending or run a fundraiser in Treasury.</Body></Card> : null}
    {s.turn - s.pope.startTurn < 3 ? <Card testID="aim-card" onPress={onAim} style={{ borderColor: t.gold, borderWidth: 2 }}><Kicker>Your aim</Kicker><Body>{AIM_SHORT}</Body><Text maxFontSizeMultiplier={1.6} style={{ color: t.accent, fontWeight: '700', marginTop: 6 }}>How to win ›</Text></Card> : null}
    <StrategyCards s={s} full={full} goTab={goTab} onAim={onAim} />
    <Card testID="objectives"><Kicker>Objectives</Kicker>{s.objectives.map((o) => { const d = P.OBJECTIVES.find((x) => x.id === o.id)!; const pr = P.objectiveProgress(s, o); return <View key={o.id} style={{ paddingVertical: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}><Body style={{ flex: 1, fontWeight: '700' }}>{d.title}</Body><Text style={{ color: t.sub }}>{Math.round(pr.now)}/{pr.target}</Text></Row><Bar value={pr.now} max={pr.target} color={t.good} /><FxChips fx={d.reward} /></View>; })}</Card>
    <Card><Kicker>At a glance</Kicker>
      <Pressable onPress={() => goTab('faithful')}><Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}><Body>Approval of the faithful</Body><Text style={{ fontWeight: '800', color: t.text }}>{Math.round(P.approval(s))}%</Text></Row></Pressable>
      <Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}><Body>Matters seen</Body><Text style={{ fontWeight: '800', color: t.text }}>{P.discovery(s).matters.n}/{P.EVENTS.length}</Text></Row>
      <Pressable onPress={() => goTab('decrees')}><Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}><Body>Decrees in drafting</Body><Text style={{ fontWeight: '800', color: t.text }}>{s.drafting.length}/{P.DECREE_CAP}</Text></Row></Pressable>
      <Pressable testID="desk-finances" onPress={() => goTab('treasury')}><Row style={{ justifyContent: 'space-between', paddingTop: 6 }}><Body>Monthly budget</Body><Text style={{ fontWeight: '800', color: P.monthlyNet(s) >= 0 ? t.good : t.bad }}>{money(P.monthlyNet(s))} {P.monthlyNet(s) >= 0 ? 'surplus' : 'deficit'}</Text></Row>
        <Text style={{ fontSize: 13, color: t.sub, paddingBottom: 6 }}>Income <Text style={{ color: t.good, fontWeight: '700' }}>+€{P.incomeStreams(s).total}m</Text> · Spending <Text style={{ color: t.bad, fontWeight: '700' }}>−€{P.spending(s)}m</Text> · <Text style={{ color: t.accent, fontWeight: '700' }}>Balance it ›</Text></Text></Pressable>
      {s.log.slice(0, 3).map((l) => <Body key={l} sub style={{ fontSize: 13, marginTop: 4 }}>{l}</Body>)}</Card>
  </View>;
}

function Money({ v, size = 15, bold = true }: { v: number; size?: number; bold?: boolean }) { const t = useT(); return <Text style={{ fontSize: size, fontWeight: bold ? '800' : '600', color: v >= 0 ? t.good : t.bad }}>{money(v)}</Text>; }
function LineItem({ label, sub, v, plan, testID }: { label: string; sub?: string; v: number; plan?: number; testID?: string }) {
  const t = useT(); const diff = plan !== undefined && Math.abs(plan - v) >= 0.05;
  return <Row style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: t.border, alignItems: 'flex-start' }}>
    <View testID={testID} style={{ flex: 1, paddingRight: 8 }}><Text style={{ fontSize: 14, fontWeight: '700', color: t.text }}>{label}</Text>{sub ? <Text style={{ fontSize: 12, color: t.sub, marginTop: 1 }}>{sub}</Text> : null}</View>
    <View style={{ alignItems: 'flex-end', minWidth: 72 }}><Money v={v} size={14} />{diff ? <Text style={{ fontSize: 12, fontWeight: '700', color: t.accent }}>plan {money(plan!)}</Text> : null}</View></Row>;
}
function BalanceSheet({ s, plan, changed, compact }: { s: PapalState; plan?: P.Plan; changed?: boolean; compact?: boolean }) {
  const t = useT(); const [open, setOpen] = useState(false); const inc = P.incomeStreams(s); const incP = plan ? P.incomeStreams(s, plan) : inc;
  const orderCost = -(ORD.orderMonthlyFx(s).k?.treasury ?? 0);
  const addCost = (v: number) => orderCost ? Math.round((v + orderCost) * 10) / 10 : v;
  const sp = addCost(P.spending(s)), spP = plan ? addCost(P.spending(s, plan)) : sp; const net = P.monthlyNet(s), netP = plan ? P.monthlyNet(s, plan) : net;
  const show = changed ? netP : net; const proj = P.project(s, 12, changed ? plan : undefined).treasury; const end = proj[11]; const feast = P.feastIncome(s);
  const addOrder = (list: P.Driver[]) => orderCost && s.order ? [...list, { label: 'Religious order', value: Math.round(orderCost * 100) / 100 }] : list;
  const parts = addOrder(P.spendingParts(s)), partsP = plan ? addOrder(P.spendingParts(s, plan)) : parts;
  return <Card testID="balance-sheet">
    <Kicker>Vatican balance sheet · this month</Kicker>
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
      <View><Text style={{ fontSize: 26, fontWeight: '800', color: s.kpi.treasury >= 0 ? t.text : t.bad }}>€{Math.round(s.kpi.treasury)}m</Text><Body sub style={{ fontSize: 13 }}>in reserves</Body></View>
      <View testID="net-balance" style={{ alignItems: 'flex-end', flexShrink: 1, marginLeft: 8, backgroundColor: show >= 0 ? t.good + '1A' : t.bad + '1A', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 }}>
        <Text style={{ fontSize: 20, fontWeight: '800', color: show >= 0 ? t.good : t.bad }}>{money(show)}</Text>
        <Text style={{ fontSize: 12, fontWeight: '800', color: show >= 0 ? t.good : t.bad }}>{show >= 0 ? 'SURPLUS' : 'DEFICIT'} A MONTH{changed ? ' · PLAN' : ''}</Text></View></Row>
    <Row style={{ justifyContent: 'space-between', marginTop: 14 }}><Text style={{ fontSize: 13, fontWeight: '800', letterSpacing: 0.8, color: t.good }}>MONTHLY INCOME</Text><Text style={{ fontSize: 16, fontWeight: '800', color: t.good }}>+€{(changed ? incP : inc).total}m</Text></Row>
    {inc.parts.map((p, i) => <LineItem key={p.id} testID={'stream-' + p.id} label={(i + 1) + '. ' + p.label} sub={compact ? undefined : p.id === 'feasts' && feast.reasons.length ? 'This month: ' + feast.reasons.join(', ') : p.id === 'feasts' ? P.nextFeast(s) : p.driver} v={p.value} plan={changed ? incP.parts[i].value : undefined} />)}
    <Pressable testID="spend-toggle" onPress={() => setOpen(!open)}><Row style={{ justifyContent: 'space-between', marginTop: 12 }}><Text style={{ fontSize: 13, fontWeight: '800', letterSpacing: 0.8, color: t.bad }}>MONTHLY SPENDING {open ? '▾' : '▸'}</Text><Text style={{ fontSize: 16, fontWeight: '800', color: t.bad }}>−€{changed ? spP : sp}m</Text></Row></Pressable>
    {open ? parts.map((d, i) => <LineItem key={d.label} label={d.label} v={-d.value} plan={changed && partsP[i] ? -partsP[i].value : undefined} />) : <Text style={{ fontSize: 12, color: t.sub, marginTop: 2 }}>6 spending sliders + Curia running costs{P.bondServicing(s) ? ' + bond repayments' : ''}{orderCost ? ' + religious order' : ''} · tap to see each</Text>}
    <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 2, borderTopColor: t.text }}><Row style={{ justifyContent: 'space-between' }}><Text style={{ fontSize: 15, fontWeight: '800', color: t.text }}>Net monthly balance</Text><Money v={show} size={17} /></Row></View>
    {compact ? null : <View testID="treasury-projection" style={{ marginTop: 10 }}><Row style={{ justifyContent: 'space-between' }}><Text style={{ fontSize: 13, fontWeight: '800', letterSpacing: 0.8, color: t.sub }}>12-MONTH PROJECTION</Text><Text style={{ fontWeight: '800', color: end >= s.kpi.treasury ? t.good : t.bad }}>€{Math.round(s.kpi.treasury)}m → €{Math.round(end)}m</Text></Row>
      <Spark history={s.history.treasury.slice(-12)} projection={proj} width={300} height={90} />
      <Body sub style={{ fontSize: 12 }}>{end < 0 ? 'Heading into debt within a year. Raise an income slider, trim spending or run a fundraiser.' : end < s.kpi.treasury ? 'Reserves are draining. Balance the budget with the sliders below.' : 'Reserves are growing. You can afford to spend more on your priorities.'}</Body></View>}
  </Card>;
}
function SliderRow({ id, label, value, now, max, stepLabel, perMonth, perMonthNow, desc, onChange, color, cost }: { id: string; label: string; value: number; now: number; max: number; stepLabel: string; perMonth: number; perMonthNow: number; desc: string; onChange: (v: number) => void; color: string; cost?: boolean }) {
  const t = useT(); const moved = value !== now; const d = Math.round((perMonth - perMonthNow) * 10) / 10;
  return <View testID={id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.border }}>
    <Row style={{ alignItems: 'flex-start' }}><Text style={{ flex: 1, fontSize: 15, fontWeight: '700', color: t.text, paddingRight: 6 }}>{label}</Text>
      <View style={{ alignItems: 'flex-end' }}><Text style={{ fontSize: 13, fontWeight: '800', color: moved ? t.accent : t.text }}>{stepLabel}</Text><Text style={{ fontSize: 12, fontWeight: '700', color: cost ? t.bad : t.good }}>{cost ? '−' : '+'}€{Math.abs(perMonth)}m/mo</Text></View></Row>
    <StepSlider testID={id} label={label} value={value} max={max} onChange={onChange} color={color} />
    <Text style={{ fontSize: 12, color: t.sub, lineHeight: 17 }}>{desc}</Text>
    {moved && d ? <Text style={{ fontSize: 12, fontWeight: '800', color: (cost ? -d : d) >= 0 ? t.good : t.bad, marginTop: 2 }}>Plan: {money(cost ? -d : d)} a month vs now</Text> : null}
  </View>;
}
function Treasury({ s, act, bump }: { s: PapalState; act: Act; bump: () => void }) {
  const t = useT(); const [neg, setNeg] = useState(false); const plan = P.draftPlan(s); const changed = P.budgetChange(s) > 0; const odds = P.budgetOdds(s);
  const cur = P.project(s, 12); const nxt = P.project(s, 12, plan); const netNow = P.monthlyNet(s), netDraft = P.monthlyNet(s, plan);
  const incNow = P.incomeStreams(s), incPlan = P.incomeStreams(s, plan); const STREAM_OF: Record<P.IncomeId, P.StreamId> = { pence: 'pence', museums: 'museums', levy: 'dioceses', invest: 'investments' };
  const val = (inc: ReturnType<typeof P.incomeStreams>, id: P.StreamId) => inc.parts.find((p) => p.id === id)!.value;
  const oddsColor = odds.odds >= 65 ? t.good : odds.odds >= 45 ? t.warn : t.bad;
  const PlanStrip = () => <Row style={{ justifyContent: 'space-between', backgroundColor: t.pill, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, marginBottom: 4 }}><Text style={{ fontSize: 13, color: t.text, fontWeight: '700' }}>{changed ? 'Your plan' : 'Current budget'}: <Text style={{ color: (changed ? netDraft : netNow) >= 0 ? t.good : t.bad }}>{money(changed ? netDraft : netNow)}/mo</Text></Text><Text style={{ fontSize: 13, fontWeight: '700', color: changed ? oddsColor : t.sub }}>{changed ? 'Council ' + odds.odds + '%' : 'Move a slider'}</Text></Row>;
  return <View>
    <BalanceSheet s={s} plan={plan} changed={changed} />
    <Card testID="income-levers"><Kicker color={t.good}>Income sliders · how money comes in</Kicker><PlanStrip />
      {P.INCOME_IDS.map((l) => { const info = P.INCOME_INFO[l]; const v = s.incDraft[l]; return <SliderRow key={l} id={'inc-' + l} label={info.label} value={v} now={s.inc[l]} max={P.LEVER_MAX} stepLabel={info.steps[v]} perMonth={val(incPlan, STREAM_OF[l])} perMonthNow={val(incNow, STREAM_OF[l])} desc={info.desc + (l === 'invest' && P.dipChance(v) ? ' Dip risk ' + Math.round(P.dipChance(v) * 100) + '% a month.' : '')} color={t.good} onChange={(n) => { s.incDraft[l] = n; bump(); }} />; })}</Card>
    <Card testID="spending-levers"><Kicker color={t.accent}>Spending sliders · where money goes</Kicker><PlanStrip />
      {P.LEVER_IDS.map((l) => { const info = P.LEVER_INFO[l]; const v = s.draft[l]; return <SliderRow key={l} id={'lever-' + l} label={info.label} value={v} now={s.levers[l]} max={P.LEVER_MAX} stepLabel={'Level ' + v + ' of ' + P.LEVER_MAX} perMonth={Math.round(v * info.cost * 10) / 10} perMonthNow={Math.round(s.levers[l] * info.cost * 10) / 10} desc={info.desc + ' €' + info.cost + 'm a month per level.'} color={t.gold} cost onChange={(n) => { s.draft[l] = n; bump(); }} />; })}</Card>
    <Card testID="budget-preview" style={{ borderColor: changed ? t.gold : t.border, borderWidth: changed ? 2 : 1 }}><Kicker>Live impact · next 12 months</Kicker>
      <Row style={{ justifyContent: 'space-between' }}><Body>Net monthly balance</Body><Text style={{ fontWeight: '800', color: netDraft >= 0 ? t.good : t.bad }}>{money(netDraft)}{changed ? '  (now ' + money(netNow) + ')' : ''}</Text></Row>
      <Row style={{ justifyContent: 'space-between' }}><Body>Treasury in 12 months</Body><Text style={{ fontWeight: '800', color: nxt.treasury[11] >= 0 ? t.text : t.bad }}>€{Math.round(nxt.treasury[11])}m{changed ? '  (now €' + Math.round(cur.treasury[11]) + 'm)' : ''}</Text></Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>{P.KPI_IDS.filter((k) => k !== 'treasury').map((k) => { const dv = Math.round((nxt[k][11] - (changed ? cur[k][11] : s.kpi[k])) * 10) / 10; return dv ? <Chip key={k} label={P.KPI_INFO[k].short + (changed ? ' vs now' : '')} v={dv} /> : null; })}</View>
      {!changed ? <Body sub>Move any income or spending slider to preview its impact.</Body> : null}</Card>
    <Card testID="budget-odds"><Kicker>Council for the Economy</Kicker><Row style={{ justifyContent: 'space-between' }}><Body>Chance of approval</Body><Text style={{ fontSize: 22, fontWeight: '800', color: oddsColor }}>{odds.odds}%</Text></Row><Bar value={odds.odds} color={oddsColor} height={10} />
      {odds.factors.map((f) => <Row key={f.label} style={{ justifyContent: 'space-between', marginTop: 6 }}><Body sub style={{ fontSize: 13, flex: 1 }}>{f.label}</Body><Text style={{ fontSize: 13, fontWeight: '700', color: f.label === 'Starting goodwill' ? t.sub : f.value >= 0 ? t.good : t.bad }}>{f.label === 'Starting goodwill' ? f.value + '%' : (f.value > 0 ? '+' : '') + f.value}</Text></Row>)}
      <Btn testID="submit-budget" label={s.budgetTried === s.turn ? 'Council meets again next month' : 'Submit budget to the Council'} disabled={!changed || s.budgetTried === s.turn} onPress={() => act((g) => { const r = P.submitBudget(g); return r.ok ? null : r.text; }, 'Budget approved. New budget starts this month.')} />
      <Row><View style={{ flex: 1, marginRight: 6 }}><Btn testID="negotiate" small kind="secondary" label="Negotiate" disabled={!changed} onPress={() => setNeg(true)} /></View><View style={{ flex: 1, marginLeft: 6 }}><Btn small kind="ghost" label="Reset plan" disabled={!changed} onPress={() => { s.draft = { ...s.levers }; s.incDraft = { ...s.inc }; bump(); }} /></View></Row></Card>
    <Card testID="fundraising"><Kicker color={t.good}>Raise funds now</Kicker><Body sub style={{ fontSize: 13 }}>One-off ways to top up the treasury when you need it. Each has a cooldown and a trade-off. No Council vote needed.</Body>
      {P.FUNDRAISERS.map((f) => { const st = P.fundStatus(s, f.id); const gain = P.fundGain(s, f.id); return <View key={f.id} testID={'fund-card-' + f.id} style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: t.border, marginTop: 8 }}>
        <Row style={{ alignItems: 'flex-start' }}><Text style={{ flex: 1, fontSize: 15, fontWeight: '700', color: t.text, paddingRight: 6 }}>{f.title}</Text><Text style={{ fontSize: 15, fontWeight: '800', color: t.good }}>+€{gain}m</Text></Row>
        <Text style={{ fontSize: 13, color: t.sub, marginTop: 2 }}>{f.desc} {f.note}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>{f.inf ? <Chip label="Influence" v={-f.inf} /> : null}{P.fxList(f.fx).map((x) => <Chip key={x.key} label={x.label} v={x.v} />)}<Tag label={'Cooldown ' + f.cd + ' months'} /></View>
        <Btn testID={'fund-' + f.id} small kind={st ? 'secondary' : 'gold'} label={st ?? 'Raise €' + gain + 'm'} disabled={!!st} onPress={() => act((g) => P.doFundraiser(g, f.id), '+€' + gain + 'm raised: ' + f.title)} /></View>; })}</Card>
    <Sheet visible={neg} onClose={() => setNeg(false)} title="Win the Council’s support" kicker={'Approval chance ' + odds.odds + '%'}>
      {P.NEGOTIATIONS.map((n) => { const used = s.negotiation.used.includes(n.id); return <Card key={n.id} testID={'neg-' + n.id}><H size={17}>{n.label}</H><Body sub>{n.desc}</Body><Row style={{ marginTop: 6, flexWrap: 'wrap' }}><Chip label="approval chance" v={n.bonus} />{n.inf ? <Chip label="Influence" v={-n.inf} /> : null}{n.cost ? <Chip label="Treasury" v={-n.cost} unit="€" /> : null}</Row>
        <Btn small label={used ? 'Done' : 'Do this'} disabled={used} onPress={() => act((g) => P.negotiate(g, n.id), '+' + n.bonus + '% approval chance')} /></Card>; })}
    </Sheet>
  </View>;
}

function Decrees({ s, act, full, onPay }: { s: PapalState; act: Act; full: boolean; onPay: (m: string) => void }) {
  const t = useT(); const [cat, setCat] = useState<DecreeCat | 'all'>('all'); const [open, setOpen] = useState<string | null>(null);
  const list = P.DECREES.filter((d) => (cat === 'all' || d.cat === cat) && !s.promulgated.some((p) => p.id === d.id));
  const d = open ? P.decree(open) : null; const fat = P.decreesLast12(s) >= P.FATIGUE_LIMIT;
  return <View>
    <Card testID="decree-cap"><Kicker>Your desk</Kicker><Row style={{ justifyContent: 'space-between' }}><Body>In drafting</Body><Text style={{ fontSize: 20, fontWeight: '800', color: s.drafting.length >= P.DECREE_CAP ? t.bad : t.text }}>{s.drafting.length} / {P.DECREE_CAP}</Text></Row>
      <Body sub style={{ fontSize: 13 }}>{P.discovery(s).decrees.n} of {P.DECREES.length} decrees promulgated across your dynasty. You can draft up to {P.DECREE_CAP} decrees at once. More than {P.FATIGUE_LIMIT} in a year causes decree fatigue: +2 Influence each and −2 Unity.{fat ? ' Fatigue is active now.' : ''}</Body>
      {s.drafting.map((x) => { const dd = P.decree(x.id); return <View key={x.id} style={{ marginTop: 10 }}><Row style={{ justifyContent: 'space-between' }}><Body style={{ flex: 1, fontWeight: '700' }}>{dd.title}</Body><Text style={{ color: t.sub, fontSize: 13 }}>{x.left} month{x.left > 1 ? 's' : ''} left</Text></Row><Bar value={dd.months - x.left} max={dd.months} />
        <Row style={{ marginTop: 4 }}>{['Drafting', 'Consultation', 'Promulgation'].map((st, i) => <Text key={st} style={{ flex: 1, fontSize: 11, fontWeight: '700', color: (dd.months - x.left) / dd.months >= i / 3 ? t.gold : t.sub }}>{st}</Text>)}</Row></View>; })}</Card>
    <Seg<DecreeCat | 'all'> prefix="cat-" value={cat} onChange={setCat} items={[['all', 'All ' + P.DECREES.length], ...(Object.entries(P.CATEGORY_INFO) as [DecreeCat, string][]).map(([c, l]) => [c, l + ' ' + P.DECREES.filter((x) => x.cat === c).length] as [DecreeCat, string])]} />
    {list.map((x) => { const f = P.decreeForecast(x); const drafting = s.drafting.some((y) => y.id === x.id); return <Card key={x.id} testID={'dec-' + x.id} onPress={() => setOpen(x.id)}>
      <Row style={{ flexWrap: 'wrap' }}><Tag label={P.CATEGORY_INFO[x.cat]} color={t.gold} />{x.tags.map((tg) => <Tag key={tg} label={P.CATEGORY_INFO[tg]} />)}{drafting ? <Tag label="Drafting" color={t.accent} /> : null}{x.full && !full ? <Tag label="🔒 Full Game" color={t.warn} /> : null}</Row>
      <H size={17}>{x.title}</H><Body sub style={{ fontSize: 13 }}>{x.kind} · {x.months} month{x.months > 1 ? 's' : ''} · {P.decreeCost(s, x).inf} Influence{x.cost ? ' · €' + x.cost + 'm' : ''}</Body><FxChips fx={{ k: f.k }} /></Card>; })}
    {s.promulgated.length ? <Card><Kicker>Promulgated</Kicker>{s.promulgated.map((p) => <Body key={p.id} sub>✓ {P.decree(p.id).title}</Body>)}</Card> : null}
    {d ? <Sheet visible onClose={() => setOpen(null)} title={d.title} kicker={'Briefing sheet · ' + d.kind}>
      <Row style={{ flexWrap: 'wrap' }}><Tag label={'Main: ' + P.CATEGORY_INFO[d.cat]} color={t.gold} />{d.tags.map((tg) => <Tag key={tg} label={P.CATEGORY_INFO[tg]} />)}</Row>
      <Body>{d.summary}</Body>
      <Card style={{ marginTop: 12 }}><Kicker>What it will likely do</Kicker><FxChips fx={{ k: P.decreeForecast(d).k }} />{d.ongoing ? <Body sub style={{ fontSize: 13 }}>Includes a lasting effect over {d.ongoing.months} months after promulgation.</Body> : null}</Card>
      <Card><Kicker>How it will be received</Kicker>{Object.keys(P.decreeForecast(d).g ?? {}).length ? <FxChips fx={{ g: P.decreeForecast(d).g }} /> : <Body sub>Broadly welcomed by everyone.</Body>}
        {Object.values(d.fx.g ?? {}).some((v) => (v ?? 0) <= -3) ? <Body style={{ color: t.bad, marginTop: 6, fontWeight: '700' }}>Risk: some groups will object strongly.</Body> : null}{(d.fx.k?.unity ?? 0) < 0 ? <Body style={{ color: t.warn, marginTop: 4, fontWeight: '700' }}>Risk: divides the Curia at first.</Body> : null}</Card>
      <Card><Kicker>Cost and timing</Kicker><Body>{P.decreeCost(s, d).inf} Influence{d.cost ? ' and €' + d.cost + 'm' : ''} · {d.months} month{d.months > 1 ? 's' : ''} in drafting</Body><Body sub style={{ fontSize: 13 }}>Desk: {s.drafting.length} of {P.DECREE_CAP} drafting slots used.</Body></Card>
      {d.full && !full ? <Btn testID="unlock-decree" label="🔒 Unlock the Full Game to draft this" onPress={() => { setOpen(null); onPay('This decree is part of the Full Game, with ' + P.DECREES.filter((x) => x.full).length + ' more decrees, ' + P.ACTIONS.filter((x) => x.full).length + ' more actions and ' + P.WORLD_ACTIONS.filter((x) => x.full).length + ' more missions.'); }} /> : null}
      {d.full && !full ? null : <Btn testID="begin-draft" label={P.canDraft(s, d.id) ?? 'Begin drafting'} disabled={!!P.canDraft(s, d.id)} onPress={() => { act((g) => P.startDraft(g, d.id), 'Drafting begun'); setOpen(null); }} />}
    </Sheet> : null}
  </View>;
}

function Faithful({ s, act, onInfluence, full, onPay }: { s: PapalState; act: Act; onInfluence: () => void; full: boolean; onPay: (m: string) => void }) {
  const t = useT(); const [kind, setKind] = useState<ActionKind>('journey'); const hist = s.history.approval; const prev = hist.length > 1 ? hist[hist.length - 2] : hist[0];
  return <View>
    <Card testID="approval"><Kicker>Approval of the faithful</Kicker><Row><Text style={{ fontSize: 36, fontWeight: '800', color: t.text }}>{Math.round(P.approval(s))}%</Text><Text style={{ marginLeft: 10, fontWeight: '800', color: P.approval(s) >= prev ? t.good : t.bad }}>{P.approval(s) >= prev ? '▲' : '▼'} {Math.abs(Math.round((P.approval(s) - prev) * 10) / 10)}</Text></Row>
      {P.GROUP_IDS.map((g) => <View key={g} style={{ marginTop: 10 }}><Row style={{ justifyContent: 'space-between' }}><Body>{P.GROUP_INFO[g].label}</Body><Text style={{ fontWeight: '800', color: s.groups[g] < 35 ? t.bad : t.text }}>{Math.round(s.groups[g])}</Text></Row><Bar value={s.groups[g]} color={s.groups[g] >= 60 ? t.good : s.groups[g] >= 40 ? t.gold : t.bad} /></View>)}
      <Body sub style={{ fontSize: 13, marginTop: 8 }}>Approval slowly pulls Moral Authority towards it. Clergy, Bishops and Traditionalists shape Curia Unity.</Body></Card>
    <ReligiousOrderCard s={s} act={act} full={full} onPay={onPay} />
    <CollegeCard s={s} act={act} full={full} onPay={onPay} />
    <CausesCard s={s} act={act} full={full} onPay={onPay} />
    <Card onPress={onInfluence} testID="how-earn"><Row><Icon name="star" size={20} color={t.gold} /><View style={{ marginLeft: 10, flex: 1 }}><Text style={{ fontWeight: '800', color: t.text, fontSize: 15 }}>How to earn Influence and funds</Text><Body sub style={{ fontSize: 13 }}>Influence {Math.floor(s.influence)} (+{P.influencePerMonth(s)}/month) · Funds {money(P.monthlyNet(s))}/month · see Treasury</Body></View><Text style={{ color: t.accent, fontWeight: '800' }}>›</Text></Row></Card>
    <Seg<ActionKind> prefix="kind-" value={kind} onChange={setKind} items={(Object.entries(P.ACTION_KINDS) as [ActionKind, string][]).map(([k, l]) => [k, l + ' ' + P.ACTIONS.filter((x) => x.kind === k).length] as [ActionKind, string])} />
    {P.ACTIONS.filter((a) => a.kind === kind).map((a) => { const st = P.actionStatus(s, a); return <Card key={a.id} testID={'act-card-' + a.id}>
      <Row style={{ justifyContent: 'space-between' }}><H size={17}>{a.title}</H>{a.full && !full ? <Tag label="🔒 Full Game" color={t.warn} /> : null}</Row><Body sub style={{ fontSize: 14 }}>{a.desc}</Body>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>{a.inf ? <Chip label="Influence" v={-a.inf} /> : null}{a.cost ? <Chip label="Treasury" v={-a.cost} unit="€" /> : null}{P.fxList(a.fx).map((x) => <Chip key={x.key} label={x.label} v={x.v} unit={x.key === 'treasury' ? '€' : undefined} />)}</View>
      {a.full && !full ? <Btn testID={'act-' + a.id} small label="🔒 Unlock the Full Game" onPress={() => onPay('This action is part of the Full Game.')} /> : <Btn testID={'act-' + a.id} small label={st ?? 'Do it now'} disabled={!!st} onPress={() => act((g) => P.doAction(g, a.id), a.title)} />}</Card>; })}
  </View>;
}

function World({ s, act, full, onPay, focus }: { s: PapalState; act: Act; full: boolean; onPay: (m: string) => void; focus?: { id: RegionId | null; n: number } }) {
  const t = useT(); const [open, setOpen] = useState<RegionId | null>(null);
  useEffect(() => { if (focus && focus.n > 0) setOpen(focus.id); }, [focus?.n]); const win = useWindowDimensions(); const W = Math.max(240, Math.min(win.width, 720) - 32 - 18), H2 = Math.round(W / 2);
  return <View>
    <Card style={{ padding: 8 }}><Svg width={W} height={H2} viewBox="0 0 1000 500"><Path d={WORLD_LAND_PATH} fill={t.dark ? '#2A3442' : '#E7DFCC'} stroke={t.dark ? '#3A4656' : '#D3C7AE'} strokeWidth={1} />
      {P.REGION_IDS.map((r) => { const g = P.REGION_INFO[r]; const v = s.regions[r].strength; return <Circle key={r} cx={g.x} cy={g.y} r={14 + v / 4} fill={v >= 60 ? t.good : v >= 35 ? t.gold : t.accent} opacity={0.75} onPress={() => setOpen(r)} />; })}</Svg>
      <Body sub style={{ fontSize: 12, textAlign: 'center' }}>Circle size shows Church strength. Tap a region to choose from {P.WORLD_ACTIONS.length} missions ({P.discovery(s).missions.n} tried so far).</Body></Card>
    {P.REGION_IDS.map((r) => { const g = s.regions[r]; return <Card key={r} testID={'region-' + r} onPress={() => setOpen(r)}>
      <Row style={{ justifyContent: 'space-between' }}><H size={17}>{P.REGION_INFO[r].name}</H>{g.pressure !== 'none' ? <Tag label={g.pressure === 'persecution' ? 'Persecution' : 'Secularism'} color={g.pressure === 'persecution' ? t.bad : t.warn} /> : <Tag label="Peaceful" color={t.good} />}</Row>
      {(['strength', 'ties', 'freedom'] as const).map((k) => <View key={k} style={{ marginTop: 6 }}><Row style={{ justifyContent: 'space-between' }}><Body sub style={{ fontSize: 13 }}>{k === 'strength' ? 'Church strength' : k === 'ties' ? 'Diplomatic ties' : 'Religious freedom'}</Body><Text style={{ fontWeight: '700', color: t.text }}>{Math.round(g[k])}</Text></Row><Bar value={g[k]} height={6} color={k === 'strength' ? t.gold : k === 'ties' ? t.good : t.accent} /></View>)}
    </Card>; })}
    {open ? <Sheet visible onClose={() => setOpen(null)} title={P.REGION_INFO[open].name} kicker={'Missions and diplomacy · ' + P.WORLD_ACTIONS.length + ' missions'}>
      <Body sub>{s.regions[open].pressure === 'persecution' ? 'Christians here face persecution. Raise religious freedom to 70 to end it.' : s.regions[open].pressure === 'secularism' ? 'Secularism is rising here. Raise Church strength to 66 to turn the tide.' : 'The Church here is at peace. Keep building.'}</Body>
      {P.WORLD_ACTIONS.map((w) => { const st = P.worldStatus(s, open, w.id); return <Card key={w.id} style={{ marginTop: 10 }}><Row style={{ justifyContent: 'space-between' }}><H size={16}>{w.title}</H>{w.full && !full ? <Tag label="🔒 Full Game" color={t.warn} /> : null}</Row><Body sub style={{ fontSize: 13 }}>{w.desc}</Body>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>{w.inf ? <Chip label="Influence" v={-w.inf} /> : null}{w.cost ? <Chip label="Treasury" v={-w.cost} unit="€" /> : null}{P.fxList(w.fx).map((x) => <Chip key={x.key} label={x.label} v={x.v} />)}</View>
        {w.full && !full ? <Btn testID={'wact-' + w.id} small label="🔒 Unlock the Full Game" onPress={() => { setOpen(null); onPay('This mission is part of the Full Game.'); }} /> : <Btn testID={'wact-' + w.id} small label={st ?? 'Send now'} disabled={!!st} onPress={() => act((g) => P.doWorld(g, open, w.id), w.title)} />}</Card>; })}
    </Sheet> : null}
  </View>;
}

function SettingsSheet(p: { onEndings: () => void; counts: P.Discovery | null; visible: boolean; onClose: () => void; settings: Settings; upd: (x: Partial<Settings>) => void; full: boolean; onUnlock: () => void; onRestore: () => void; onShare: () => void; onRate: () => void; onQuick: () => void; onAim: () => void; onNew: () => void; onRenounce: () => void; inGame: boolean; achCount: number; onAch: () => void; onGameCenter: () => void; reminders: boolean; onToggleReminders: (on: boolean) => void; reminderNote: string | null; onMoreApps: () => void; onPacks: () => void; dailyOn: boolean; onToggleDaily: (on: boolean) => void; emailContent: ((close: () => void) => React.ReactNode) | null; onEmailOpen: () => void }) {
  const t = useT(); const [confirm, setConfirm] = useState(false);
  const Toggle = ({ label, v, k, id }: { label: string; v: boolean; k: keyof Settings; id: string }) => <Pressable testID={id} onPress={() => p.upd({ [k]: !v } as Partial<Settings>)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}><Body>{label}</Body><View style={{ width: 50, height: 30, borderRadius: 15, backgroundColor: v ? t.good : t.border, padding: 3, alignItems: v ? 'flex-end' : 'flex-start' }}><View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff' }} /></View></Pressable>;
  const Link = ({ label, onPress, id }: { label: string; onPress: () => void; id?: string }) => <Pressable testID={id} onPress={onPress} style={{ minHeight: 48, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: t.border }}><Row style={{ justifyContent: 'space-between' }}><Body style={{ flex: 1, paddingVertical: 6 }}>{label}</Body><Text style={{ color: t.sub, fontSize: 18, marginLeft: 8 }}>›</Text></Row></Pressable>;
  const [emailExpanded, setEmailExpanded] = useState(false);
  useEffect(() => { if (!p.visible) setEmailExpanded(false); }, [p.visible]);
  return <Sheet visible={p.visible} onClose={p.onClose} title="Settings" kicker="Pontifex">
    <Card><Kicker>Display</Kicker><Toggle id="toggle-dark" label="Vatican Night (dark mode)" v={p.settings.dark} k="dark" /><Toggle id="toggle-haptics" label="Haptics" v={p.settings.haptics} k="haptics" /><Toggle id="toggle-motion" label="Animations" v={p.settings.motion} k="motion" /><Toggle id="toggle-advisers" label="Adviser tips on each matter" v={p.settings.advisers !== false} k="advisers" />
      <Pressable testID="toggle-reminders" accessibilityRole="switch" accessibilityState={{ checked: p.reminders }} onPress={() => p.onToggleReminders(!p.reminders)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}><Body>Weekly reminder</Body><View style={{ width: 50, height: 30, borderRadius: 15, backgroundColor: p.reminders ? t.good : t.border, padding: 3, alignItems: p.reminders ? 'flex-end' : 'flex-start' }}><View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff' }} /></View></Pressable>
      <Pressable testID="toggle-daily" accessibilityRole="switch" accessibilityState={{ checked: p.dailyOn }} onPress={() => p.onToggleDaily(!p.dailyOn)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}><Body>Daily reminder</Body><View style={{ width: 50, height: 30, borderRadius: 15, backgroundColor: p.dailyOn ? t.good : t.border, padding: 3, alignItems: p.dailyOn ? 'flex-end' : 'flex-start' }}><View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff' }} /></View></Pressable>
      {p.reminderNote ? <><Body sub>{p.reminderNote}</Body><Btn small kind="secondary" label="Open iPhone Settings" onPress={() => { openSystemSettings(); }} /></> : null}</Card>
    <Card><Kicker>Full Game</Kicker><Body sub>{p.full ? 'Thank you. The Full Game is unlocked.' : 'Free edition: the first ' + P.FREE_MONTHS + ' months of your pontificate.'}</Body>{!p.full ? <Btn label="Unlock Full Game" onPress={p.onUnlock} /> : null}<Btn kind="secondary" label="Restore Purchases" onPress={p.onRestore} /></Card>
    {p.counts ? <Card testID="settings-counters"><Kicker>Your dynasty has discovered</Kicker><Counters counts={p.counts} showFound /></Card> : null}
    <Card><Kicker>Play</Kicker><Link id="achievements" label={'Achievements · ' + p.achCount + ' of ' + ACHIEVEMENTS.length} onPress={p.onAch} /><Link id="settings-endings" label="Endings gallery" onPress={p.onEndings} /><Link id="game-center" label="Game Center" onPress={p.onGameCenter} /><Link id="settings-aim" label="The aim of the game" onPress={p.onAim} /><Link label="Replay quick start" onPress={p.onQuick} /><Link id="share" label="Share my pontificate" onPress={p.onShare} /><Link id="settings-packs" label="Scenario packs" onPress={p.onPacks} /><Link id="more-apps" label="More from Modern Life Studio" onPress={p.onMoreApps} /><Link label="Rate Pontifex" onPress={p.onRate} /><Link id="settings-email-updates" label="Email updates" onPress={() => { if (!emailExpanded) p.onEmailOpen(); setEmailExpanded(!emailExpanded); }} />{emailExpanded && p.emailContent ? p.emailContent(() => setEmailExpanded(false)) : null}{p.inGame ? <Link label="Renounce the papacy (elect a successor)" onPress={() => setConfirm(true)} /> : null}<Link label="Begin a new pontificate" onPress={p.onNew} /></Card>
    {confirm ? <Card><Body>Renounce now? Your pontificate ends and the conclave meets.</Body><Btn label="Yes, renounce" onPress={() => { setConfirm(false); p.onRenounce(); }} /><Btn kind="ghost" label="Cancel" onPress={() => setConfirm(false)} /></Card> : null}
    <Card><Kicker>Help and legal</Kicker><Link label="Privacy Policy" onPress={() => Linking.openURL(P.SUPPORT.privacyUrl)} /><Link label="Terms of Use" onPress={() => Linking.openURL(P.SUPPORT.termsUrl)} /><Link label={'Contact us · ' + P.SUPPORT.email} onPress={() => Linking.openURL('mailto:' + P.SUPPORT.email + '?subject=Pontifex')} />
      <Body sub style={{ fontSize: 12, marginTop: 8 }}>Pontifex is a work of fiction. Popes, cardinals and events in the game are invented. No ads, no tracking, no account needed. Your saves and settings stay on this device. If you choose to sign up for email updates, your email address is sent to Modern Life's own website, modernlife.studio, and used to send you new prayers, games and updates. If the sign-up cannot be sent, the app saves your address on this device and tries once more the next time you open it. You can unsubscribe at any time using the link in any email.</Body></Card>
  </Sheet>;
}

function ReminderCard({ onTurnOn, onNotNow }: { onTurnOn: () => void; onNotNow: () => void }) {
  const t = useT();
  return <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: 80 }}><View testID="reminder-card" style={{ backgroundColor: t.card, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: t.border }}>
    <Body style={{ fontWeight: '800' }}>A weekly reminder?</Body>
    <Body sub style={{ marginTop: 4 }}>Get one gentle reminder a week to return to your Papal Desk. You can change this any time in Settings.</Body>
    <Row style={{ marginTop: 4 }}><View style={{ flex: 1, marginRight: 8 }}><Btn small testID="reminder-on" label="Turn on reminders" onPress={onTurnOn} /></View><View style={{ flex: 1 }}><Btn small kind="secondary" testID="reminder-not-now" label="Not now" onPress={onNotNow} /></View></Row>
  </View></View>;
}

function MoreAppsSheet({ visible, onOpen, onClose }: { visible: boolean; onOpen: (x: GR.CrossLink) => void; onClose: () => void }) {
  const t = useT();
  return <Sheet visible={visible} onClose={onClose} title="More from Modern Life Studio" kicker="Pontifex">
    {GR.crossLinks().map((x) => <Pressable key={x.id} testID={'cross-' + x.id} onPress={() => onOpen(x)} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.border }}><Body style={{ fontWeight: '800' }}>{x.title}</Body><Body sub>{x.subtitle}</Body></Pressable>)}
    <Btn label="Close" kind="secondary" onPress={onClose} />
  </Sheet>;
}

// ---------------------------------------------------------------- 1.1.0 components

function DailyGoalCard({ log, s, packsPlayed, onTitles }: { log: DY.DayLog | null; s: PapalState; packsPlayed: string[]; onTitles: () => void }) {
  const t = useT(); const l = DY.rollDay(log, DY.dayKey()); const goal = DY.goalFor(l.day); const done = DY.goalMet(l); const prog = DY.goalProgress(l, goal);
  const ctx = { packsPlayed, bestStreak: l.bestStreak }; const title = DY.currentTitle(s, ctx); const next = DY.nextTitle(s, ctx);
  return <Card testID="daily-goal">
    <Row style={{ justifyContent: 'space-between' }}><Kicker>Today’s goal</Kicker>{l.streak > 0 ? <Tag label={l.streak + '-day streak'} color={t.gold} /> : null}</Row>
    <Body style={{ fontWeight: '800', marginTop: 2 }}>{done ? '✓ ' : ''}{goal.title}</Body>
    <Bar value={done ? 100 : (prog / goal.target) * 100} color={done ? t.good : t.accent} />
    <Body sub style={{ fontSize: 13, marginTop: 4 }}>{done ? 'Goal complete for today. Come back tomorrow for a new one.' : prog + ' of ' + goal.target}</Body>
    <Pressable testID="titles" onPress={onTitles} style={{ marginTop: 8, minHeight: 36, justifyContent: 'center' }}><Body sub style={{ fontSize: 13 }}>Title: <Text style={{ fontWeight: '800', color: t.text }}>{title.title}</Text>{next ? ' · next: ' + next.title : ''} ›</Body></Pressable>
  </Card>;
}

function DailyReminderCard({ hour, onTurnOn, onNotNow }: { hour: number; onTurnOn: (h: number) => void; onNotNow: () => void }) {
  const t = useT(); const [h, setH] = useState(hour);
  return <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: 80 }}><View testID="daily-reminder-card" style={{ backgroundColor: t.card, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: t.border }}>
    <Body style={{ fontWeight: '800' }}>Daily goal complete. A daily reminder?</Body>
    <Body sub style={{ marginTop: 4 }}>One gentle reminder a day, at a time you choose, so you can keep your streak. Change it any time in Settings.</Body>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>{DY.DAILY_REMINDER_HOURS.map((x) => <Pressable key={x} testID={'daily-hour-' + x} onPress={() => setH(x)} style={{ paddingHorizontal: 12, minHeight: 36, justifyContent: 'center', borderRadius: 18, marginRight: 6, marginBottom: 6, backgroundColor: h === x ? t.accent : t.pill }}><Text style={{ color: h === x ? '#fff' : t.text, fontWeight: '700' }}>{x}:00</Text></Pressable>)}</View>
    <Row style={{ marginTop: 4 }}><View style={{ flex: 1, marginRight: 8 }}><Btn small testID="daily-on" label="Remind me daily" onPress={() => onTurnOn(h)} /></View><View style={{ flex: 1 }}><Btn small kind="secondary" testID="daily-not-now" label="Not now" onPress={onNotNow} /></View></Row>
  </View></View>;
}

function TitlesSheet({ visible, s, packsPlayed, bestStreak, onClose }: { visible: boolean; s: PapalState | null; packsPlayed: string[]; bestStreak: number; onClose: () => void }) {
  const t = useT(); const ctx = { packsPlayed, bestStreak };
  return <Sheet visible={visible} onClose={onClose} title="Titles" kicker="Unlock titles as your pontificate grows">
    {DY.TITLES.map((x) => { const got = !!s && x.earned(s, ctx); return <Row key={x.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.border, opacity: got ? 1 : 0.55 }}><Icon name="star" size={20} color={got ? t.gold : t.border} /><View style={{ marginLeft: 10, flex: 1 }}><Body style={{ fontWeight: '800' }}>{x.title}</Body><Body sub>{x.desc}</Body></View>{got ? <Tag label="Unlocked" color={t.good} /> : null}</Row>; })}
    <Btn label="Close" kind="secondary" onPress={onClose} />
  </Sheet>;
}

function PackStoreSheet(p: { visible: boolean; ent: Entitlements; prices: Partial<Record<PackId, string>>; preview: PackId | null; onPreview: (id: PackId | null) => void; onBuy: (id: PackId) => void; onStart: (id: PackId) => void; onRestore: () => void; onClose: () => void }) {
  const t = useT(); const pv = packDef(p.preview);
  if (pv) return <Sheet visible={p.visible} onClose={p.onClose} title={pv.title} kicker={'Free preview · ' + pv.era}>
    <View testID={'preview-' + pv.id}>
      <Body>{pv.summary}</Body>
      <Body sub style={{ marginTop: 8 }}>{pv.history}</Body>
      <Card style={{ marginTop: 12 }}><Kicker>First matter</Kicker><H size={18}>{pv.preview.title}</H><Body>{pv.preview.text}</Body>{pv.preview.choices.map((c) => <View key={c} style={{ marginTop: 6, padding: 10, borderRadius: 10, borderWidth: 1, borderColor: t.border }}><Body>{c}</Body></View>)}</Card>
      <Body sub style={{ marginTop: 8 }}>Your challenge: {pv.challenge}</Body>
      <Body sub style={{ marginTop: 4, fontSize: 12 }}>A historical setting. The Pope you lead is invented, as in the rest of Pontifex.</Body>
    </View>
    {ownsPack(p.ent, pv.id) ? <Btn testID={'start-pack-' + pv.id} label={'Begin ' + pv.title} onPress={() => p.onStart(pv.id)} /> : <Btn testID={'buy-pack-' + pv.id} label={'Buy pack · ' + (p.prices[pv.id] ?? PACK_FALLBACK_PRICE)} onPress={() => p.onBuy(pv.id)} />}
    <Btn label="Back to packs" kind="secondary" onPress={() => p.onPreview(null)} />
  </Sheet>;
  return <Sheet visible={p.visible} onClose={p.onClose} title="Scenario packs" kicker="Historical scenarios · one-off purchase each">
    {PACKS.map((x) => { const owned = ownsPack(p.ent, x.id); return <Card key={x.id} testID={'pack-' + x.id}>
      <Row style={{ justifyContent: 'space-between' }}><Kicker>{x.era}</Kicker>{owned ? <Tag label="Owned" color={t.good} /> : null}</Row>
      <H size={19}>{x.title}</H><Body sub>{x.tagline}</Body>
      <Row style={{ marginTop: 8 }}><View style={{ flex: 1, marginRight: 8 }}><Btn small kind="secondary" testID={'preview-btn-' + x.id} label="Free preview" onPress={() => p.onPreview(x.id)} /></View><View style={{ flex: 1 }}>{owned ? <Btn small testID={'start-pack-' + x.id} label="Begin" onPress={() => p.onStart(x.id)} /> : <Btn small testID={'buy-pack-' + x.id} label={'Buy · ' + (p.prices[x.id] ?? PACK_FALLBACK_PRICE)} onPress={() => p.onBuy(x.id)} />}</View></Row>
    </Card>; })}
    <Body sub style={{ fontSize: 12, textAlign: 'center' }}>Each pack is a separate one-off purchase. Packs are not included in the Full Game.</Body>
    <Btn label="Restore Purchases" kind="secondary" onPress={p.onRestore} />
    <Btn label="Close" kind="secondary" onPress={p.onClose} />
  </Sheet>;
}
