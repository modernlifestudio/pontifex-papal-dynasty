import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SafeAreaView, View, Text, Pressable, ScrollView, Linking, Share, TextInput, Platform } from 'react-native';
const money = (v: number, sign = true) => (v < 0 ? '−' : sign ? '+' : '') + '€' + Math.abs(Math.round(v * 10) / 10) + 'm';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import Svg, { Path, Circle } from 'react-native-svg';
import * as P from './src/papal/engine';
import type { PapalState, KpiId, RegionId, DecreeCat, ActionKind, Difficulty, TabId } from './src/papal/engine';
import { themeFor } from './src/ui/theme';
import { ThemeCtx, Card, Kicker, H, Body, Btn, Chip, FxChips, Tag, Bar, Row, Seg, Sheet, Spark, fmtKpi, useT } from './src/ui/kit';
import { Icon, type IconName } from './src/ui/icons';
import { WORLD_LAND_PATH } from './src/ui/worldmap';
import { FREE_ENTITLEMENTS, type Entitlements } from './src/engine/entitlements';
import { loadEntitlements, purchaseFullUnlock, restorePurchases, fetchProduct } from './src/ui/iap';

const SAVE_KEY = 'pontifex.desk.v1'; const SETTINGS_KEY = 'pontifex.settings.v2';
interface Settings { dark: boolean; haptics: boolean; motion: boolean; seenQuickStart: boolean }
const DEFAULT_SETTINGS: Settings = { dark: false, haptics: true, motion: true, seenQuickStart: false };
const TABS: [TabId, IconName, string][] = [['desk', 'home', 'Papal Desk'], ['treasury', 'coins', 'Treasury'], ['decrees', 'scroll', 'Decrees'], ['faithful', 'people', 'Faithful'], ['world', 'globe', 'World']];
const QUICK = [
  { k: 'Welcome, Holy Father', t: 'Each turn is one month', b: 'Answer the matters on your Papal Desk, then tap Advance Month. That is the whole loop.' },
  { k: 'Six measures', t: 'Tap any box at the top', b: 'Faith, Treasury, Unity, Reach, Stability and Authority. Tap a box to see its trend, where it is heading and what moves it.' },
  { k: 'Spend Influence wisely', t: 'Every choice shows its effect', b: 'Green arrows rise, red arrows fall. Use Influence for decrees, journeys and missions. You earn more every month.' },
];

export default function App() {
  const [s, setS] = useState<PapalState | null>(null); const [, setTick] = useState(0); const bump = useCallback(() => setTick((x) => x + 1), []);
  const [loaded, setLoaded] = useState(false); const [hasSave, setHasSave] = useState(false); const [screen, setScreen] = useState<'title' | 'setup' | 'game'>('title');
  const [tab, setTab] = useState<TabId>('desk'); const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS); const [ent, setEnt] = useState<Entitlements>(FREE_ENTITLEMENTS); const [price, setPrice] = useState<string | undefined>();
  const [inspect, setInspect] = useState<KpiId | null>(null); const [showSettings, setShowSettings] = useState(false); const [pay, setPay] = useState<string | null>(null); const [qs, setQs] = useState(-1); const [toastMsg, setToast] = useState('');
  const [report, setReport] = useState(false); const [showInf, setShowInf] = useState(false);
  const t = useMemo(() => themeFor(settings.dark), [settings.dark]);
  const toast = useCallback((m: string) => { setToast(m); setTimeout(() => setToast(''), 2600); }, []);
  const tap = useCallback(() => { if (settings.haptics && Platform.OS !== 'web') { Haptics.selectionAsync().catch(() => undefined); } }, [settings.haptics]);
  useEffect(() => { (async () => { try { const [g, st] = await Promise.all([AsyncStorage.getItem(SAVE_KEY), AsyncStorage.getItem(SETTINGS_KEY)]); const game = P.deserialise(g); if (game) { setS(game); setHasSave(true); } if (st) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(st) }); } catch { /* fresh start */ } setLoaded(true);
    setEnt(await loadEntitlements()); fetchProduct().then((p) => setPrice(p?.price)).catch(() => undefined); })(); }, []);
  const save = useCallback((g: PapalState | null) => { if (g) AsyncStorage.setItem(SAVE_KEY, P.serialise(g)).catch(() => undefined); }, []);
  const updSettings = (p: Partial<Settings>) => { const n = { ...settings, ...p }; setSettings(n); AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(n)).catch(() => undefined); };
  const act = (fn: (g: PapalState) => string | null | void, ok?: string) => { if (!s) return; const err = fn(s); if (err) { toast(err); return; } tap(); if (ok) toast(ok); save(s); bump(); };
  const advance = () => { if (!s) return; const c = P.canAdvance(s, ent.fullUnlock); if (!c.ok) { if (c.reason === 'free') setPay(c.text ?? ''); else toast(c.text ?? ''); return; }
    P.advanceMonth(s); if (settings.haptics && Platform.OS !== 'web') { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined); } save(s); bump(); setReport(true); };
  const startGame = (g: PapalState) => { setS(g); save(g); setScreen('game'); setTab('desk'); if (!settings.seenQuickStart) setQs(0); };
  const doShare = async () => { if (!s) return; const c = P.shareCard(s); try { await Share.share({ title: c.title, message: c.text }); } catch { toast('Sharing is not available here.'); } };
  const rate = () => Linking.openURL('https://apps.apple.com/gb/search?term=Pontifex%20The%20Papal%20Dynasty').catch(() => toast('Please rate us on the App Store.'));
  const buy = async () => { const r = await purchaseFullUnlock(); setEnt(r.entitlements); toast(r.message); if (r.ok) setPay(null); };
  const restore = async () => { const r = await restorePurchases(); setEnt(r.entitlements); toast(r.message); if (r.ok) setPay(null); };
  if (!loaded) return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  return <ThemeCtx.Provider value={t}><SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}><StatusBar style={t.dark ? 'light' : 'dark'} />
    {screen === 'title' ? <TitleScreen hasSave={hasSave && !!s} onContinue={() => setScreen('game')} onNew={() => setScreen('setup')} />
      : screen === 'setup' ? <Setup full={ent.fullUnlock} onPay={(m) => setPay(m)} onBack={() => setScreen('title')} onStart={startGame} />
      : s ? <View style={{ flex: 1 }}>
        <Header s={s} onInspect={(k) => { tap(); setInspect(k); }} onSettings={() => setShowSettings(true)} onInfluence={() => setShowInf(true)} />
        <ScrollView key={tab} testID="main-scroll" contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          {tab === 'desk' ? <Desk s={s} act={act} advance={advance} full={ent.fullUnlock} onSuccessor={() => { if (!ent.fullUnlock) { setPay('Unlock the Full Game to elect a successor and continue your papal dynasty.'); return false; } return true; }} onBump={() => { save(s); bump(); }} goTab={setTab} />
            : tab === 'treasury' ? <Treasury s={s} act={act} bump={bump} />
            : tab === 'decrees' ? <Decrees s={s} act={act} />
            : tab === 'faithful' ? <Faithful s={s} act={act} onInfluence={() => setShowInf(true)} />
            : <World s={s} act={act} />}
        </ScrollView>
        <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: t.border, backgroundColor: t.head, paddingBottom: 4 }}>
          {TABS.map(([id, icon, label]) => <Pressable key={id} testID={'tab-' + id} accessibilityRole="tab" accessibilityState={{ selected: tab === id }} onPress={() => { tap(); setTab(id); }} style={{ flex: 1, alignItems: 'center', paddingVertical: 8, minHeight: 56 }}>
            <Icon name={icon} size={22} color={tab === id ? t.accent : t.sub} /><Text style={{ fontSize: 11, marginTop: 3, fontWeight: tab === id ? '800' : '600', color: tab === id ? t.accent : t.sub }}>{label}</Text>
            {id === 'desk' && s.pending.length ? <View style={{ position: 'absolute', top: 4, right: 18, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{s.pending.length}</Text></View> : null}
          </Pressable>)}
        </View>
        <Inspector s={s} k={inspect} onClose={() => setInspect(null)} goTab={(tb) => { setInspect(null); setTab(tb); }} />
        <ReportSheet s={s} visible={report} onClose={() => setReport(false)} />
        <InfluenceSheet s={s} visible={showInf} onClose={() => setShowInf(false)} />
      </View> : null}
    <SettingsSheet visible={showSettings} onClose={() => setShowSettings(false)} settings={settings} upd={updSettings} full={ent.fullUnlock} onUnlock={() => { setShowSettings(false); setPay('Unlock everything Pontifex has to offer.'); }} onRestore={restore} onShare={doShare} onRate={rate} onQuick={() => { setShowSettings(false); setQs(0); }}
      onNew={() => { setShowSettings(false); setScreen('setup'); }} onRenounce={() => { if (s) { P.renounce(s); save(s); bump(); setShowSettings(false); setTab('desk'); } }} inGame={screen === 'game' && !!s} />
    <Sheet visible={pay !== null} onClose={() => setPay(null)} title="Pontifex Full Game" kicker="One payment · no subscription">
      <Body>{pay}</Body>
      {['Unlimited months in every pontificate', 'Elect successors and build a papal dynasty', 'Hardcore difficulty and every successor trait', 'All future decrees, events and world missions', 'One payment. No ads. No subscriptions.'].map((f) => <Row key={f} style={{ marginTop: 10 }}><Icon name="check" size={18} color={t.good} /><Body style={{ marginLeft: 8, flex: 1 }}>{f}</Body></Row>)}
      <Btn testID="buy" label={'Unlock Full Game' + (price ? ' · ' + price : '')} onPress={buy} />
      <Btn label="Restore Purchases" kind="secondary" onPress={restore} />
      <Row style={{ justifyContent: 'center', marginTop: 12 }}><Text onPress={() => Linking.openURL(P.SUPPORT.privacyUrl)} style={{ color: t.sub, textDecorationLine: 'underline', marginRight: 16 }}>Privacy Policy</Text><Text onPress={() => Linking.openURL(P.SUPPORT.termsUrl)} style={{ color: t.sub, textDecorationLine: 'underline' }}>Terms of Use</Text></Row>
    </Sheet>
    <Sheet visible={qs >= 0} onClose={() => { setQs(-1); updSettings({ seenQuickStart: true }); }} title={QUICK[Math.max(0, qs)].t} kicker={'Quick start ' + (Math.max(0, qs) + 1) + ' of 3 · ' + QUICK[Math.max(0, qs)].k}>
      <Body>{QUICK[Math.max(0, qs)].b}</Body>
      <Row style={{ marginTop: 12 }}>{QUICK.map((_, i) => <View key={i} style={{ width: 28, height: 6, borderRadius: 3, marginRight: 6, backgroundColor: i === qs ? t.accent : t.border }} />)}</Row>
      <Btn testID="qs-next" label={qs >= 2 ? 'Begin my pontificate' : 'Next'} onPress={() => { if (qs >= 2) { setQs(-1); updSettings({ seenQuickStart: true }); } else setQs(qs + 1); }} />
      {qs < 2 ? <Btn testID="qs-skip" label="Skip" kind="ghost" onPress={() => { setQs(-1); updSettings({ seenQuickStart: true }); }} /> : null}
    </Sheet>
    {toastMsg ? <View pointerEvents="none" style={{ position: 'absolute', bottom: 90, left: 20, right: 20, backgroundColor: t.text, borderRadius: 10, padding: 14 }}><Text style={{ color: t.bg, fontWeight: '700', textAlign: 'center' }}>{toastMsg}</Text></View> : null}
  </SafeAreaView></ThemeCtx.Provider>;
}

function TitleScreen({ hasSave, onContinue, onNew }: { hasSave: boolean; onContinue: () => void; onNew: () => void }) {
  const t = useT();
  return <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1, justifyContent: 'center' }}>
    <View style={{ alignItems: 'center', marginBottom: 28 }}><Icon name="crest" size={64} color={t.gold} />
      <Text style={{ fontFamily: 'Georgia', fontSize: 40, fontWeight: '700', color: t.text, marginTop: 12 }}>Pontifex</Text>
      <Text style={{ fontSize: 13, letterSpacing: 2, color: t.gold, fontWeight: '700', marginTop: 4 }}>THE PAPAL DYNASTY</Text>
      <Body sub style={{ textAlign: 'center', marginTop: 16 }}>Lead the Catholic Church one month at a time. Guide the faith, steady the Curia and carry the Gospel to the whole world.</Body></View>
    {hasSave ? <Btn testID="continue" label="Continue pontificate" onPress={onContinue} /> : null}
    <Btn testID="new-game" label="Begin a new pontificate" kind={hasSave ? 'secondary' : 'primary'} onPress={onNew} />
  </ScrollView>;
}

function Setup({ full, onPay, onBack, onStart }: { full: boolean; onPay: (m: string) => void; onBack: () => void; onStart: (s: PapalState) => void }) {
  const t = useT(); const [name, setName] = useState('Leo'); const [num, setNum] = useState('XV'); const [origin, setOrigin] = useState<RegionId>('europe'); const [trait, setTrait] = useState('pastor'); const [diff, setDiff] = useState<Difficulty>('normal');
  return <ScrollView contentContainerStyle={{ padding: 16 }}>
    <Kicker>The conclave has chosen you</Kicker><H size={26}>Choose your papal name</H>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>{P.PAPAL_NAMES.map((n) => <Pressable key={n} testID={'name-' + n} onPress={() => setName(n)} style={{ paddingHorizontal: 14, minHeight: 40, justifyContent: 'center', borderRadius: 20, marginRight: 8, marginBottom: 8, backgroundColor: name === n ? t.accent : t.card, borderWidth: 1, borderColor: name === n ? t.accent : t.border }}><Text style={{ color: name === n ? '#fff' : t.text, fontWeight: '700' }}>{n}</Text></Pressable>)}</View>
    <Row><Body sub>Regnal number </Body><TextInput testID="regnal" value={num} onChangeText={(v) => setNum(v.toUpperCase().replace(/[^IVXL]/g, '').slice(0, 5))} style={{ borderWidth: 1, borderColor: t.border, backgroundColor: t.card, color: t.text, borderRadius: 8, paddingHorizontal: 12, height: 44, minWidth: 80, fontSize: 16 }} /></Row>
    <Card style={{ marginTop: 16 }}><Kicker>Where are you from?</Kicker><View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{P.REGION_IDS.map((r) => <Pressable key={r} testID={'origin-' + r} onPress={() => setOrigin(r)} style={{ paddingHorizontal: 12, minHeight: 38, justifyContent: 'center', borderRadius: 19, marginRight: 8, marginBottom: 8, backgroundColor: origin === r ? t.text : t.pill }}><Text style={{ color: origin === r ? t.bg : t.text, fontWeight: '700' }}>{P.REGION_INFO[r].name}</Text></Pressable>)}</View></Card>
    <Card><Kicker>Your gift</Kicker>{Object.entries(P.TRAITS).map(([id, tr]) => <Pressable key={id} testID={'trait-' + id} onPress={() => setTrait(id)} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.border }}><Row><View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: t.accent, backgroundColor: trait === id ? t.accent : 'transparent', marginRight: 10 }} /><Text style={{ fontSize: 16, fontWeight: '700', color: t.text }}>{tr.label}</Text></Row><FxChips fx={tr.fx} /></Pressable>)}</Card>
    <Card><Kicker>Difficulty</Kicker><Seg prefix="diff-" items={[['easy', 'Gentle'], ['normal', 'Standard'], ['hard', 'Hardcore' + (full ? '' : ' 🔒')]]} value={diff} onChange={(d) => { if (d === 'hard' && !full) { onPay('Hardcore difficulty is part of the Full Game.'); return; } setDiff(d); }} />
      <Body sub>{diff === 'easy' ? 'Slower decline and easier budgets. Ideal for a first pontificate.' : diff === 'normal' ? 'The balanced experience.' : 'Faster secular drift and a tougher Curia.'}</Body></Card>
    <Btn testID="start" label={'Begin as Pope ' + name + ' ' + num} onPress={() => onStart(P.newGame({ name: name + ' ' + num, origin, trait, difficulty: diff }))} />
    <Btn label="Back" kind="ghost" onPress={onBack} />
  </ScrollView>;
}

function Header({ s, onInspect, onSettings, onInfluence }: { s: PapalState; onInspect: (k: KpiId) => void; onSettings: () => void; onInfluence: () => void }) {
  const t = useT(); const d = s.report?.deltas ?? {};
  return <View style={{ backgroundColor: t.head, borderBottomWidth: 1, borderBottomColor: t.border, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 10 }}>
    <Row><View style={{ flex: 1 }}><Text testID="date-label" style={{ fontSize: 17, fontWeight: '800', color: t.text }}>{P.dateLabel(s)}</Text><Text style={{ fontSize: 13, color: t.sub, fontFamily: 'Georgia' }}>{P.popeTitle(s.pope)} · age {s.pope.age}</Text></View>
      <Pressable testID="influence" onPress={onInfluence} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.pill, borderRadius: 18, paddingHorizontal: 12, height: 36, marginRight: 8 }}><Icon name="star" size={16} color={t.gold} /><Text style={{ marginLeft: 5, fontWeight: '800', color: t.text }}>{Math.floor(s.influence)}</Text><Text style={{ marginLeft: 4, fontSize: 12, color: t.good, fontWeight: '700' }}>+{P.influencePerMonth(s)}</Text></Pressable>
      <Pressable testID="settings" accessibilityLabel="Settings" onPress={onSettings} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="menu" size={24} color={t.text} /></Pressable></Row>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8, marginHorizontal: -3 }}>{P.KPI_IDS.map((k) => { const v = s.kpi[k]; const dv = d[k] ?? 0; const low = k === 'treasury' ? v < 20 : v < 35;
      return <Pressable key={k} testID={'top-' + k} accessibilityLabel={P.KPI_INFO[k].label + ' ' + fmtKpi(k, v)} onPress={() => onInspect(k)} style={({ pressed }) => ({ width: '33.333%', padding: 3, opacity: pressed ? 0.75 : 1 })}>
        <View style={{ backgroundColor: t.card, borderWidth: 1, borderColor: low ? t.bad : t.border, borderRadius: 8, paddingVertical: 7, paddingHorizontal: 9 }}>
          <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '700', letterSpacing: 0.6, color: t.sub, textTransform: 'uppercase' }}>{P.KPI_INFO[k].short}</Text>
          <Row><Text style={{ fontSize: 19, fontWeight: '800', color: low ? t.bad : t.text }}>{fmtKpi(k, v)}</Text>{dv ? <Text style={{ marginLeft: 6, fontSize: 12, fontWeight: '800', color: dv > 0 ? t.good : t.bad }}>{dv > 0 ? '▲' : '▼'}{Math.abs(dv) < 1 ? Math.abs(dv).toFixed(1) : Math.round(Math.abs(dv))}</Text> : null}</Row>
        </View></Pressable>; })}</View>
  </View>;
}

function Inspector({ s, k, onClose, goTab }: { s: PapalState; k: KpiId | null; onClose: () => void; goTab: (t: TabId) => void }) {
  const t = useT(); if (!k) return null; const info = P.KPI_INFO[k]; const proj = P.project(s, 6)[k]; const v = s.kpi[k]; const end = proj[proj.length - 1]; const drivers = s.report?.drivers[k] ?? [];
  const status = k === 'treasury' ? (v > 100 ? 'Healthy' : v > 40 ? 'Steady' : v > 0 ? 'Tight' : 'In debt') : v >= 70 ? 'Strong' : v >= 50 ? 'Steady' : v >= 35 ? 'Weak' : 'In danger';
  const trend = end - v;
  return <Sheet visible onClose={onClose} title={info.label} kicker="Metric inspector">
    <Row><Text testID="inspector-value" style={{ fontSize: 40, fontWeight: '800', color: t.text }}>{fmtKpi(k, v)}</Text><View style={{ marginLeft: 12 }}><Tag label={status} color={status === 'Strong' || status === 'Healthy' ? t.good : status === 'Steady' ? t.gold : t.bad} /><Text style={{ color: trend >= 0 ? t.good : t.bad, fontWeight: '700' }}>{trend >= 0 ? 'Rising' : 'Falling'} to {fmtKpi(k, end)} in 6 months</Text></View></Row>
    <Body sub style={{ marginTop: 8 }}>{info.desc}</Body>
    <Card style={{ marginTop: 12 }}><Kicker>Trend and 6-month trajectory</Kicker><Spark history={s.history[k].slice(-24)} projection={proj} width={300} /><Row style={{ marginTop: 6 }}><View style={{ width: 16, height: 3, backgroundColor: t.accent, marginRight: 6 }} /><Text style={{ color: t.sub, fontSize: 12, marginRight: 14 }}>Past months</Text><View style={{ width: 16, height: 3, backgroundColor: t.gold, marginRight: 6 }} /><Text style={{ color: t.sub, fontSize: 12 }}>If nothing changes</Text></Row></Card>
    <Card><Kicker>Top drivers last month</Kicker>{drivers.length ? drivers.map((d) => <Row key={d.label} style={{ justifyContent: 'space-between', paddingVertical: 6 }}><Body>{d.label}</Body><Text style={{ fontWeight: '800', color: d.value >= 0 ? t.good : t.bad }}>{d.value > 0 ? '+' : ''}{d.value}</Text></Row>) : <Body sub>Advance a month to see what moved this measure.</Body>}</Card>
    <Card><Kicker>What moves it</Kicker>{info.movedBy.map((m) => <Pressable key={m.how} testID={'goto-' + m.tab} onPress={() => goTab(m.tab)} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.border }}><Row style={{ justifyContent: 'space-between' }}><Body style={{ flex: 1 }}>{m.how}</Body><Text style={{ color: t.accent, fontWeight: '700' }}>{TABS.find((x) => x[0] === m.tab)![2]} ›</Text></Row></Pressable>)}</Card>
  </Sheet>;
}

function ReportSheet({ s, visible, onClose }: { s: PapalState; visible: boolean; onClose: () => void }) {
  const t = useT(); const r = s.report; if (!visible || !r) return null;
  return <Sheet visible onClose={onClose} title={'Report for ' + P.dateLabel(s).split(' · ')[0]} kicker="Monthly report">
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{P.KPI_IDS.map((k) => r.deltas[k] ? <Chip key={k} label={P.KPI_INFO[k].short} v={r.deltas[k]!} unit={k === 'treasury' ? '€' : undefined} /> : null)}</View>
    {r.lines.map((l) => <Card key={l} style={{ marginTop: 8 }}><Body>{l}</Body></Card>)}
    <Body sub style={{ marginTop: 8 }}>{s.pending.length ? s.pending.length + ' new matter' + (s.pending.length > 1 ? 's await' : ' awaits') + ' your decision.' : 'Your desk is clear.'}</Body>
    <Btn testID="report-ok" label="To the Papal Desk" onPress={onClose} />
  </Sheet>;
}

function InfluenceSheet({ s, visible, onClose }: { s: PapalState; visible: boolean; onClose: () => void }) {
  const t = useT(); if (!visible) return null; const inc = P.income(s);
  return <Sheet visible onClose={onClose} title="Influence and funds" kicker="How you earn">
    <Card><Kicker>Influence · +{P.influencePerMonth(s)} each month</Kicker><Body sub>Influence is your personal standing. You spend it on decrees, journeys, synods and missions.</Body>
      {P.influenceIncome(s).map((d) => <Row key={d.label} style={{ justifyContent: 'space-between', paddingVertical: 4 }}><Body>{d.label}</Body><Text style={{ fontWeight: '800', color: t.good }}>+{d.value}</Text></Row>)}
      <Body sub style={{ marginTop: 6 }}>Earn more: General Audience (+2), Christmas Midnight Mass and Easter Urbi et Orbi (+3), completing objectives (+3 to +6). Raise Authority and Unity to grow your monthly income.</Body></Card>
    <Card><Kicker>Funds · {money(P.monthlyNet(s))} each month</Kicker>
      {inc.parts.map((d) => <Row key={d.label} style={{ justifyContent: 'space-between', paddingVertical: 4 }}><Body>{d.label}</Body><Text style={{ fontWeight: '800', color: t.good }}>+€{d.value}m</Text></Row>)}
      <Row style={{ justifyContent: 'space-between', paddingVertical: 4 }}><Body>Budget and running costs</Body><Text style={{ fontWeight: '800', color: t.bad }}>−€{P.spending(s)}m</Text></Row>
      <Body sub style={{ marginTop: 6 }}>Raise funds: Audience with Benefactors (+€8m), Peter’s Pence Appeal (+€10m), Museums Late Opening (+€6m), Charity Concert (+€5m), and higher Heritage funding. Higher Faith, Authority and Reach grow donations.</Body></Card>
    <Btn label="Got it" onPress={onClose} />
  </Sheet>;
}

type Act = (fn: (g: PapalState) => string | null | void, ok?: string) => void;
function Desk({ s, act, advance, full, onSuccessor, onBump, goTab }: { s: PapalState; act: Act; advance: () => void; full: boolean; onSuccessor: () => boolean; onBump: () => void; goTab: (t: TabId) => void }) {
  const t = useT(); const c = P.canAdvance(s, full); const [pickName, setPickName] = useState<string>('Gregory'); const [cand, setCand] = useState(0);
  if (s.ended) { const cs = P.candidates(s); return <View>
    <Card><Kicker color={t.accent}>Sede vacante</Kicker><H>{s.ended.text}</H><Body sub>Legacy score {P.legacyScore(s)} · {s.turn - s.pope.startTurn} months · {s.completed} objectives · {s.stats.decrees} decrees</Body></Card>
    <Kicker>The conclave · choose the next Pope</Kicker>
    {cs.map((x, i) => <Card key={i} testID={'cand-' + i} onPress={() => setCand(i)} style={{ borderColor: cand === i ? t.accent : t.border, borderWidth: cand === i ? 2 : 1 }}><H size={17}>{x.name}</H><Body sub>{P.REGION_INFO[x.origin].name} · age {x.age} · {P.TRAITS[x.trait].label}</Body><FxChips fx={P.TRAITS[x.trait].fx} /></Card>)}
    <Seg prefix="succ-" items={P.PAPAL_NAMES.map((n) => [n, n] as [string, string])} value={pickName} onChange={setPickName} />
    <Btn testID="elect" label={'Elect as Pope ' + pickName + (full ? '' : ' 🔒')} onPress={() => { if (!onSuccessor()) return; P.successor(s, cs[cand], pickName + ' ' + ['I', 'II', 'III', 'IV', 'V', 'VI'][s.popes.length % 6]); onBump(); }} />
  </View>; }
  return <View>
    <Pressable testID="next-month" accessibilityRole="button" onPress={advance} style={({ pressed }) => ({ backgroundColor: c.ok ? t.accent : t.card, borderWidth: c.ok ? 0 : 1, borderColor: t.border, borderRadius: 12, padding: 16, marginBottom: 14, opacity: pressed ? 0.85 : 1 })}>
      <Row><Icon name={c.ok ? 'arrow' : 'alert'} size={22} color={c.ok ? '#fff' : t.warn} /><View style={{ marginLeft: 10, flex: 1 }}><Text style={{ fontSize: 18, fontWeight: '800', color: c.ok ? '#fff' : t.text }}>{c.ok ? 'Advance Month' : c.reason === 'free' ? 'Unlock to continue' : c.text}</Text>
        <Text style={{ color: c.ok ? '#FBEFEF' : t.sub, fontSize: 13 }}>{c.ok ? 'Treasury ' + money(P.monthlyNet(s)) + ' a month · Influence +' + P.influencePerMonth(s) + (full ? '' : ' · ' + Math.max(0, P.FREE_MONTHS - s.turn) + ' free months left') : c.reason === 'pending' ? 'Choose an option on each card below' : 'Free edition complete'}</Text></View></Row></Pressable>
    {s.pending.map((p) => { const e = P.eventDef(p.id); return <Card key={p.id} testID={'ev-' + p.id}>
      <Kicker color={t.accent}>{e.region ? P.REGION_INFO[e.region].name : 'Rome'} · Matter for decision</Kicker><H size={19}>{e.title}</H><Body>{e.text}</Body>
      {e.choices.map((ch, i) => <Pressable key={i} testID={'opt-' + i} onPress={() => act((g) => P.resolveEvent(g, p.id, i), 'Decision made: ' + ch.label)} style={({ pressed }) => ({ borderWidth: 1, borderColor: t.border, borderRadius: 10, padding: 12, marginTop: 10, backgroundColor: pressed ? t.pill : t.card })}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: t.text }}>{ch.label}</Text><FxChips fx={ch.fx} /></Pressable>)}
    </Card>; })}
    <Card testID="objectives"><Kicker>Objectives</Kicker>{s.objectives.map((o) => { const d = P.OBJECTIVES.find((x) => x.id === o.id)!; const pr = P.objectiveProgress(s, o); return <View key={o.id} style={{ paddingVertical: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}><Body style={{ flex: 1, fontWeight: '700' }}>{d.title}</Body><Text style={{ color: t.sub }}>{Math.round(pr.now)}/{pr.target}</Text></Row><Bar value={pr.now} max={pr.target} color={t.good} /><FxChips fx={d.reward} /></View>; })}</Card>
    <Card><Kicker>At a glance</Kicker>
      <Pressable onPress={() => goTab('faithful')}><Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}><Body>Approval of the faithful</Body><Text style={{ fontWeight: '800', color: t.text }}>{Math.round(P.approval(s))}%</Text></Row></Pressable>
      <Pressable onPress={() => goTab('decrees')}><Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}><Body>Decrees in drafting</Body><Text style={{ fontWeight: '800', color: t.text }}>{s.drafting.length}/{P.DECREE_CAP}</Text></Row></Pressable>
      <Pressable onPress={() => goTab('treasury')}><Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}><Body>Monthly budget</Body><Text style={{ fontWeight: '800', color: P.monthlyNet(s) >= 0 ? t.good : t.bad }}>{money(P.monthlyNet(s))}</Text></Row></Pressable>
      {s.log.slice(0, 3).map((l) => <Body key={l} sub style={{ fontSize: 13, marginTop: 4 }}>{l}</Body>)}</Card>
  </View>;
}

function Treasury({ s, act, bump }: { s: PapalState; act: Act; bump: () => void }) {
  const t = useT(); const [neg, setNeg] = useState(false); const cur = P.project(s, 12); const nxt = P.project(s, 12, s.draft); const changed = P.budgetChange(s) > 0; const odds = P.budgetOdds(s);
  const netNow = P.monthlyNet(s), netDraft = P.monthlyNet(s, s.draft);
  return <View>
    <Card><Kicker>Vatican budget</Kicker><Row style={{ justifyContent: 'space-between' }}><View><Text style={{ fontSize: 28, fontWeight: '800', color: t.text }}>€{Math.round(s.kpi.treasury)}m</Text><Body sub>in the treasury</Body></View><View style={{ alignItems: 'flex-end' }}><Text style={{ fontSize: 20, fontWeight: '800', color: netNow >= 0 ? t.good : t.bad }}>{money(netNow)}</Text><Body sub>each month</Body></View></Row>
      <Body sub style={{ marginTop: 6 }}>Use − and + to plan. Changes need the Council for the Economy to approve them.</Body></Card>
    {P.LEVER_IDS.map((l) => { const info = P.LEVER_INFO[l]; const v = s.draft[l]; return <Card key={l} testID={'lever-' + l}>
      <Row><View style={{ flex: 1 }}><Text style={{ fontSize: 16, fontWeight: '700', color: t.text }}>{info.label}</Text><Body sub style={{ fontSize: 13 }}>{info.desc} €{info.cost}m per level.</Body></View>
        <Pressable testID={'lever-' + l + '-minus'} onPress={() => { if (v > 0) { s.draft[l] = v - 1; bump(); } }} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.pill, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 22, color: t.text }}>−</Text></Pressable>
        <Text style={{ width: 34, textAlign: 'center', fontSize: 20, fontWeight: '800', color: v !== s.levers[l] ? t.accent : t.text }}>{v}</Text>
        <Pressable testID={'lever-' + l + '-plus'} onPress={() => { if (v < P.LEVER_MAX) { s.draft[l] = v + 1; bump(); } }} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.pill, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 22, color: t.text }}>+</Text></Pressable></Row>
      <Row style={{ marginTop: 8 }}>{Array.from({ length: P.LEVER_MAX }).map((_, i) => <View key={i} style={{ flex: 1, height: 6, marginRight: 4, borderRadius: 3, backgroundColor: i < v ? t.gold : t.pill }} />)}</Row></Card>; })}
    <Card testID="budget-preview" style={{ borderColor: changed ? t.gold : t.border, borderWidth: changed ? 2 : 1 }}><Kicker>Live projection · next 12 months</Kicker>
      <Row style={{ justifyContent: 'space-between' }}><Body>Monthly balance</Body><Text style={{ fontWeight: '800', color: netDraft >= 0 ? t.good : t.bad }}>{money(netDraft)}{changed ? '  (now ' + money(netNow) + ')' : ''}</Text></Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>{P.KPI_IDS.map((k) => { const dv = Math.round((nxt[k][11] - (changed ? cur[k][11] : s.kpi[k])) * 10) / 10; return dv ? <Chip key={k} label={P.KPI_INFO[k].short + (changed ? ' vs now' : '')} v={dv} unit={k === 'treasury' ? '€' : undefined} /> : null; })}</View>
      {!changed ? <Body sub>Move a lever to preview its impact.</Body> : null}</Card>
    <Card testID="budget-odds"><Kicker>Council for the Economy</Kicker><Row style={{ justifyContent: 'space-between' }}><Body>Chance of approval</Body><Text style={{ fontSize: 22, fontWeight: '800', color: odds.odds >= 65 ? t.good : odds.odds >= 45 ? t.warn : t.bad }}>{odds.odds}%</Text></Row><Bar value={odds.odds} color={odds.odds >= 65 ? t.good : odds.odds >= 45 ? t.warn : t.bad} height={10} />
      {odds.factors.map((f) => <Row key={f.label} style={{ justifyContent: 'space-between', marginTop: 6 }}><Body sub style={{ fontSize: 13 }}>{f.label}</Body><Text style={{ fontSize: 13, fontWeight: '700', color: f.label === 'Starting goodwill' ? t.sub : f.value >= 0 ? t.good : t.bad }}>{f.label === 'Starting goodwill' ? f.value + '%' : (f.value > 0 ? '+' : '') + f.value}</Text></Row>)}
      <Btn testID="submit-budget" label={s.budgetTried === s.turn ? 'Council meets again next month' : 'Submit budget to the Council'} disabled={!changed || s.budgetTried === s.turn} onPress={() => act((g) => { const r = P.submitBudget(g); return r.ok ? null : r.text; }, 'Budget approved. New spending starts this month.')} />
      <Row><View style={{ flex: 1, marginRight: 6 }}><Btn testID="negotiate" small kind="secondary" label="Negotiate" disabled={!changed} onPress={() => setNeg(true)} /></View><View style={{ flex: 1, marginLeft: 6 }}><Btn small kind="ghost" label="Reset plan" disabled={!changed} onPress={() => { s.draft = { ...s.levers }; bump(); }} /></View></Row></Card>
    <Sheet visible={neg} onClose={() => setNeg(false)} title="Win the Council’s support" kicker={'Approval chance ' + odds.odds + '%'}>
      {P.NEGOTIATIONS.map((n) => { const used = s.negotiation.used.includes(n.id); return <Card key={n.id} testID={'neg-' + n.id}><H size={17}>{n.label}</H><Body sub>{n.desc}</Body><Row style={{ marginTop: 6, flexWrap: 'wrap' }}><Chip label="approval chance" v={n.bonus} />{n.inf ? <Chip label="Influence" v={-n.inf} /> : null}{n.cost ? <Chip label="Treasury" v={-n.cost} unit="€" /> : null}</Row>
        <Btn small label={used ? 'Done' : 'Do this'} disabled={used} onPress={() => act((g) => P.negotiate(g, n.id), '+' + n.bonus + '% approval chance')} /></Card>; })}
    </Sheet>
  </View>;
}

function Decrees({ s, act }: { s: PapalState; act: Act }) {
  const t = useT(); const [cat, setCat] = useState<DecreeCat | 'all'>('all'); const [open, setOpen] = useState<string | null>(null);
  const list = P.DECREES.filter((d) => (cat === 'all' || d.cat === cat) && !s.promulgated.some((p) => p.id === d.id));
  const d = open ? P.decree(open) : null; const fat = P.decreesLast12(s) >= P.FATIGUE_LIMIT;
  return <View>
    <Card testID="decree-cap"><Kicker>Your desk</Kicker><Row style={{ justifyContent: 'space-between' }}><Body>In drafting</Body><Text style={{ fontSize: 20, fontWeight: '800', color: s.drafting.length >= P.DECREE_CAP ? t.bad : t.text }}>{s.drafting.length} / {P.DECREE_CAP}</Text></Row>
      <Body sub style={{ fontSize: 13 }}>You can draft up to {P.DECREE_CAP} decrees at once. More than {P.FATIGUE_LIMIT} in a year causes decree fatigue: +2 Influence each and −2 Unity.{fat ? ' Fatigue is active now.' : ''}</Body>
      {s.drafting.map((x) => { const dd = P.decree(x.id); return <View key={x.id} style={{ marginTop: 10 }}><Row style={{ justifyContent: 'space-between' }}><Body style={{ flex: 1, fontWeight: '700' }}>{dd.title}</Body><Text style={{ color: t.sub, fontSize: 13 }}>{x.left} month{x.left > 1 ? 's' : ''} left</Text></Row><Bar value={dd.months - x.left} max={dd.months} />
        <Row style={{ marginTop: 4 }}>{['Drafting', 'Consultation', 'Promulgation'].map((st, i) => <Text key={st} style={{ flex: 1, fontSize: 11, fontWeight: '700', color: (dd.months - x.left) / dd.months >= i / 3 ? t.gold : t.sub }}>{st}</Text>)}</Row></View>; })}</Card>
    <Seg<DecreeCat | 'all'> prefix="cat-" value={cat} onChange={setCat} items={[['all', 'All'], ...Object.entries(P.CATEGORY_INFO) as [DecreeCat, string][]]} />
    {list.map((x) => { const f = P.decreeForecast(x); const drafting = s.drafting.some((y) => y.id === x.id); return <Card key={x.id} testID={'dec-' + x.id} onPress={() => setOpen(x.id)}>
      <Row style={{ flexWrap: 'wrap' }}><Tag label={P.CATEGORY_INFO[x.cat]} color={t.gold} />{x.tags.map((tg) => <Tag key={tg} label={P.CATEGORY_INFO[tg]} />)}{drafting ? <Tag label="Drafting" color={t.accent} /> : null}</Row>
      <H size={17}>{x.title}</H><Body sub style={{ fontSize: 13 }}>{x.kind} · {x.months} month{x.months > 1 ? 's' : ''} · {P.decreeCost(s, x).inf} Influence{x.cost ? ' · €' + x.cost + 'm' : ''}</Body><FxChips fx={{ k: f.k }} /></Card>; })}
    {s.promulgated.length ? <Card><Kicker>Promulgated</Kicker>{s.promulgated.map((p) => <Body key={p.id} sub>✓ {P.decree(p.id).title}</Body>)}</Card> : null}
    {d ? <Sheet visible onClose={() => setOpen(null)} title={d.title} kicker={'Briefing sheet · ' + d.kind}>
      <Row style={{ flexWrap: 'wrap' }}><Tag label={'Main: ' + P.CATEGORY_INFO[d.cat]} color={t.gold} />{d.tags.map((tg) => <Tag key={tg} label={P.CATEGORY_INFO[tg]} />)}</Row>
      <Body>{d.summary}</Body>
      <Card style={{ marginTop: 12 }}><Kicker>What it will likely do</Kicker><FxChips fx={{ k: P.decreeForecast(d).k }} />{d.ongoing ? <Body sub style={{ fontSize: 13 }}>Includes a lasting effect over {d.ongoing.months} months after promulgation.</Body> : null}</Card>
      <Card><Kicker>How it will be received</Kicker>{Object.keys(P.decreeForecast(d).g ?? {}).length ? <FxChips fx={{ g: P.decreeForecast(d).g }} /> : <Body sub>Broadly welcomed by everyone.</Body>}
        {Object.values(d.fx.g ?? {}).some((v) => (v ?? 0) <= -3) ? <Body style={{ color: t.bad, marginTop: 6, fontWeight: '700' }}>Risk: some groups will object strongly.</Body> : null}{(d.fx.k?.unity ?? 0) < 0 ? <Body style={{ color: t.warn, marginTop: 4, fontWeight: '700' }}>Risk: divides the Curia at first.</Body> : null}</Card>
      <Card><Kicker>Cost and timing</Kicker><Body>{P.decreeCost(s, d).inf} Influence{d.cost ? ' and €' + d.cost + 'm' : ''} · {d.months} month{d.months > 1 ? 's' : ''} in drafting</Body><Body sub style={{ fontSize: 13 }}>Desk: {s.drafting.length} of {P.DECREE_CAP} drafting slots used.</Body></Card>
      <Btn testID="begin-draft" label={P.canDraft(s, d.id) ?? 'Begin drafting'} disabled={!!P.canDraft(s, d.id)} onPress={() => { act((g) => P.startDraft(g, d.id), 'Drafting begun'); setOpen(null); }} />
    </Sheet> : null}
  </View>;
}

function Faithful({ s, act, onInfluence }: { s: PapalState; act: Act; onInfluence: () => void }) {
  const t = useT(); const [kind, setKind] = useState<ActionKind>('journey'); const hist = s.history.approval; const prev = hist.length > 1 ? hist[hist.length - 2] : hist[0];
  return <View>
    <Card testID="approval"><Kicker>Approval of the faithful</Kicker><Row><Text style={{ fontSize: 36, fontWeight: '800', color: t.text }}>{Math.round(P.approval(s))}%</Text><Text style={{ marginLeft: 10, fontWeight: '800', color: P.approval(s) >= prev ? t.good : t.bad }}>{P.approval(s) >= prev ? '▲' : '▼'} {Math.abs(Math.round((P.approval(s) - prev) * 10) / 10)}</Text></Row>
      {P.GROUP_IDS.map((g) => <View key={g} style={{ marginTop: 10 }}><Row style={{ justifyContent: 'space-between' }}><Body>{P.GROUP_INFO[g].label}</Body><Text style={{ fontWeight: '800', color: s.groups[g] < 35 ? t.bad : t.text }}>{Math.round(s.groups[g])}</Text></Row><Bar value={s.groups[g]} color={s.groups[g] >= 60 ? t.good : s.groups[g] >= 40 ? t.gold : t.bad} /></View>)}
      <Body sub style={{ fontSize: 13, marginTop: 8 }}>Approval slowly pulls Moral Authority towards it. Clergy, Bishops and Traditionalists shape Curia Unity.</Body></Card>
    <Card onPress={onInfluence} testID="how-earn"><Row><Icon name="star" size={20} color={t.gold} /><View style={{ marginLeft: 10, flex: 1 }}><Text style={{ fontWeight: '800', color: t.text, fontSize: 15 }}>How to earn Influence and funds</Text><Body sub style={{ fontSize: 13 }}>Influence {Math.floor(s.influence)} (+{P.influencePerMonth(s)}/month) · actions marked “Earns” refill it</Body></View><Text style={{ color: t.accent, fontWeight: '800' }}>›</Text></Row></Card>
    <Seg<ActionKind> prefix="kind-" value={kind} onChange={setKind} items={Object.entries(P.ACTION_KINDS) as [ActionKind, string][]} />
    {P.ACTIONS.filter((a) => a.kind === kind).map((a) => { const st = P.actionStatus(s, a); return <Card key={a.id} testID={'act-card-' + a.id}>
      <H size={17}>{a.title}</H><Body sub style={{ fontSize: 14 }}>{a.desc}</Body>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>{a.inf ? <Chip label="Influence" v={-a.inf} /> : null}{a.cost ? <Chip label="Treasury" v={-a.cost} unit="€" /> : null}{P.fxList(a.fx).map((x) => <Chip key={x.key} label={x.label} v={x.v} unit={x.key === 'treasury' ? '€' : undefined} />)}</View>
      <Btn testID={'act-' + a.id} small label={st ?? 'Do it now'} disabled={!!st} onPress={() => act((g) => P.doAction(g, a.id), a.title)} /></Card>; })}
  </View>;
}

function World({ s, act }: { s: PapalState; act: Act }) {
  const t = useT(); const [open, setOpen] = useState<RegionId | null>(null); const W = 358, H2 = 179;
  return <View>
    <Card style={{ padding: 8 }}><Svg width={W} height={H2} viewBox="0 0 1000 500"><Path d={WORLD_LAND_PATH} fill={t.dark ? '#2A3442' : '#E7DFCC'} stroke={t.dark ? '#3A4656' : '#D3C7AE'} strokeWidth={1} />
      {P.REGION_IDS.map((r) => { const g = P.REGION_INFO[r]; const v = s.regions[r].strength; return <Circle key={r} cx={g.x} cy={g.y} r={14 + v / 4} fill={v >= 60 ? t.good : v >= 35 ? t.gold : t.accent} opacity={0.75} onPress={() => setOpen(r)} />; })}</Svg>
      <Body sub style={{ fontSize: 12, textAlign: 'center' }}>Circle size shows Church strength. Tap a region below to act.</Body></Card>
    {P.REGION_IDS.map((r) => { const g = s.regions[r]; return <Card key={r} testID={'region-' + r} onPress={() => setOpen(r)}>
      <Row style={{ justifyContent: 'space-between' }}><H size={17}>{P.REGION_INFO[r].name}</H>{g.pressure !== 'none' ? <Tag label={g.pressure === 'persecution' ? 'Persecution' : 'Secularism'} color={g.pressure === 'persecution' ? t.bad : t.warn} /> : <Tag label="Peaceful" color={t.good} />}</Row>
      {(['strength', 'ties', 'freedom'] as const).map((k) => <View key={k} style={{ marginTop: 6 }}><Row style={{ justifyContent: 'space-between' }}><Body sub style={{ fontSize: 13 }}>{k === 'strength' ? 'Church strength' : k === 'ties' ? 'Diplomatic ties' : 'Religious freedom'}</Body><Text style={{ fontWeight: '700', color: t.text }}>{Math.round(g[k])}</Text></Row><Bar value={g[k]} height={6} color={k === 'strength' ? t.gold : k === 'ties' ? t.good : t.accent} /></View>)}
    </Card>; })}
    {open ? <Sheet visible onClose={() => setOpen(null)} title={P.REGION_INFO[open].name} kicker="Missions and diplomacy">
      <Body sub>{s.regions[open].pressure === 'persecution' ? 'Christians here face persecution. Raise religious freedom to 70 to end it.' : s.regions[open].pressure === 'secularism' ? 'Secularism is rising here. Raise Church strength to 66 to turn the tide.' : 'The Church here is at peace. Keep building.'}</Body>
      {P.WORLD_ACTIONS.map((w) => { const st = P.worldStatus(s, open, w.id); return <Card key={w.id} style={{ marginTop: 10 }}><H size={16}>{w.title}</H><Body sub style={{ fontSize: 13 }}>{w.desc}</Body>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>{w.inf ? <Chip label="Influence" v={-w.inf} /> : null}{w.cost ? <Chip label="Treasury" v={-w.cost} unit="€" /> : null}{P.fxList(w.fx).map((x) => <Chip key={x.key} label={x.label} v={x.v} />)}</View>
        <Btn testID={'wact-' + w.id} small label={st ?? 'Send now'} disabled={!!st} onPress={() => act((g) => P.doWorld(g, open, w.id), w.title)} /></Card>; })}
    </Sheet> : null}
  </View>;
}

function SettingsSheet(p: { visible: boolean; onClose: () => void; settings: Settings; upd: (x: Partial<Settings>) => void; full: boolean; onUnlock: () => void; onRestore: () => void; onShare: () => void; onRate: () => void; onQuick: () => void; onNew: () => void; onRenounce: () => void; inGame: boolean }) {
  const t = useT(); const [confirm, setConfirm] = useState(false);
  const Toggle = ({ label, v, k, id }: { label: string; v: boolean; k: keyof Settings; id: string }) => <Pressable testID={id} onPress={() => p.upd({ [k]: !v } as Partial<Settings>)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}><Body>{label}</Body><View style={{ width: 50, height: 30, borderRadius: 15, backgroundColor: v ? t.good : t.border, padding: 3, alignItems: v ? 'flex-end' : 'flex-start' }}><View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff' }} /></View></Pressable>;
  const Link = ({ label, onPress, id }: { label: string; onPress: () => void; id?: string }) => <Pressable testID={id} onPress={onPress} style={{ minHeight: 48, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: t.border }}><Row style={{ justifyContent: 'space-between' }}><Body>{label}</Body><Text style={{ color: t.sub, fontSize: 18 }}>›</Text></Row></Pressable>;
  return <Sheet visible={p.visible} onClose={p.onClose} title="Settings" kicker="Pontifex">
    <Card><Kicker>Display</Kicker><Toggle id="toggle-dark" label="Vatican Night (dark mode)" v={p.settings.dark} k="dark" /><Toggle id="toggle-haptics" label="Haptics" v={p.settings.haptics} k="haptics" /><Toggle id="toggle-motion" label="Animations" v={p.settings.motion} k="motion" /></Card>
    <Card><Kicker>Full Game</Kicker><Body sub>{p.full ? 'Thank you. The Full Game is unlocked.' : 'Free edition: the first ' + P.FREE_MONTHS + ' months of your pontificate.'}</Body>{!p.full ? <Btn label="Unlock Full Game" onPress={p.onUnlock} /> : null}<Btn kind="secondary" label="Restore Purchases" onPress={p.onRestore} /></Card>
    <Card><Kicker>Play</Kicker><Link label="Replay quick start" onPress={p.onQuick} /><Link id="share" label="Share my pontificate" onPress={p.onShare} /><Link label="Rate Pontifex" onPress={p.onRate} />{p.inGame ? <Link label="Renounce the papacy (elect a successor)" onPress={() => setConfirm(true)} /> : null}<Link label="Begin a new pontificate" onPress={p.onNew} /></Card>
    {confirm ? <Card><Body>Renounce now? Your pontificate ends and the conclave meets.</Body><Btn label="Yes, renounce" onPress={() => { setConfirm(false); p.onRenounce(); }} /><Btn kind="ghost" label="Cancel" onPress={() => setConfirm(false)} /></Card> : null}
    <Card><Kicker>Help and legal</Kicker><Link label="Privacy Policy" onPress={() => Linking.openURL(P.SUPPORT.privacyUrl)} /><Link label="Terms of Use" onPress={() => Linking.openURL(P.SUPPORT.termsUrl)} /><Link label={'Contact us · ' + P.SUPPORT.email} onPress={() => Linking.openURL('mailto:' + P.SUPPORT.email + '?subject=Pontifex')} />
      <Body sub style={{ fontSize: 12, marginTop: 8 }}>Pontifex is a work of fiction. Popes, cardinals and events in the game are invented. No ads, no tracking, no account needed.</Body></Card>
  </Sheet>;
}
