import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, TextInput, useWindowDimensions } from 'react-native';
import Svg, { Circle, Rect, Text as SvgText, G as SvgG, Path } from 'react-native-svg';
import type { ContentDB, GameState, MethodId, PolicyArea, DocumentType, FactionId, SpendCategory } from '../engine/types';
import * as E from '../engine';
import type { Theme } from './theme';
import { Icon, type IconName } from './icons';
const fmtM = (m: number) => (m >= 1000 ? (m / 1000).toFixed(2) + 'B' : m >= 1 ? m.toFixed(1) + 'M' : Math.round(m * 1000) + 'K');
const Kpi = ({ t, icon, label, value, sub, v, colour }: { t: Theme; icon: IconName; label: string; value: string; sub: string; v: number; colour: string }) => (<View accessible accessibilityLabel={label + ' ' + value + ', ' + sub} style={{ width: '48.5%', backgroundColor: t.panel, borderRadius: 16, padding: 14, marginBottom: 10, borderTopWidth: 4, borderTopColor: colour, shadowColor: '#1A0E08', shadowOpacity: 0.1, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}><View style={{ flexDirection: 'row', alignItems: 'center' }}><Icon name={icon} size={18} color={colour} /><Text style={{ marginLeft: 6, color: t.muted, fontSize: 13, fontWeight: '700' }}>{label}</Text></View><Text style={{ color: t.ink, fontSize: 28, fontWeight: '800', marginTop: 4 }}>{value}</Text><Text style={{ color: t.muted, fontSize: 12 }} numberOfLines={1}>{sub}</Text><View style={{ height: 5, backgroundColor: t.bg, borderRadius: 3, marginTop: 8 }}><View style={{ width: (Math.max(3, Math.min(100, v)) + '%') as `${number}%`, height: 5, borderRadius: 3, backgroundColor: colour }} /></View></View>);

export interface ScreenProps { db: ContentDB; s: GameState; t: Theme; bump: () => void; toast: (m: string) => void; }
export const Btn = ({ t, label, onPress, small, disabled, icon, block, variant = 'primary' }: { t: Theme; label: string; onPress: () => void; small?: boolean; disabled?: boolean; icon?: IconName; block?: boolean; variant?: 'primary' | 'secondary' }) => { const fg = variant === 'secondary' ? t.accent : t.sci ? '#06101C' : '#FFF8EA'; return (
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} hitSlop={4} style={({ pressed }) => [{ backgroundColor: variant === 'secondary' ? 'transparent' : disabled ? t.muted : t.accent, opacity: pressed ? 0.82 : 1, paddingVertical: small ? 9 : 14, paddingHorizontal: small ? 12 : 18, borderRadius: 12, marginVertical: 4, marginRight: block ? 0 : 6, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', alignSelf: block ? 'stretch' : 'flex-start', borderWidth: variant === 'secondary' ? 1.5 : 0, borderColor: t.accent }]}>
    {icon ? <View style={{ marginRight: 8 }}><Icon name={icon} size={small ? 16 : 20} color={fg} /></View> : null}<Text style={{ color: fg, fontFamily: t.font, fontSize: small ? 14 : 17, fontWeight: '700', letterSpacing: 0.2 }}>{label}</Text></Pressable>); };
export const H = ({ t, children }: { t: Theme; children: React.ReactNode }) => <Text accessibilityRole="header" style={{ fontFamily: t.font, color: t.ink, fontSize: 22, fontWeight: '800', marginVertical: 8, letterSpacing: -0.3 }}>{children}</Text>;
export const P = ({ t, children, muted }: { t: Theme; children: React.ReactNode; muted?: boolean }) => <Text style={{ fontFamily: t.font, color: muted ? t.muted : t.ink, fontSize: 16, lineHeight: 23 }}>{children}</Text>;
export const Card = ({ t, children }: { t: Theme; children: React.ReactNode }) => <View style={{ backgroundColor: t.panel, borderRadius: 14, padding: 16, marginVertical: 7, borderWidth: 1, borderColor: t.gilt + '88', shadowColor: '#1A0E08', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}>{children}</View>;
const Bar = ({ t, v, label }: { t: Theme; v: number; label: string }) => (<View style={{ marginVertical: 3 }} accessible accessibilityLabel={label + ' ' + Math.round(v)}><Text style={{ color: t.ink, fontFamily: t.font, fontSize: 14 }}>{label} · {Math.round(v)}</Text><View style={{ height: 8, backgroundColor: t.bg, borderRadius: 4 }}><View style={{ width: (Math.max(2, Math.min(100, v)) + '%') as `${number}%`, height: 8, backgroundColor: v < 25 ? t.crimson : t.gilt, borderRadius: 4 }} /></View></View>);
const FACTION_LABEL: Record<FactionId, string> = { cardinals: 'College of Cardinals', clergy: 'Clergy & Religious', faithful: 'The Faithful', powers: 'World Powers', mission: 'The Mission', public: 'Public Opinion' };

export function Dashboard({ db, s, t }: ScreenProps) {
  const era = E.eraDef(db, s.era); const last = s.reports.at(-1); const cd = E.countdowns(db, s)[0]; const crisis = s.pending.some((p) => db.events.find((e) => e.id === p.eventId)?.kind === 'crisis'); const standing = (s.ind.approval + s.ind.publicTrust + s.ind.influence) / 3;
  return (<ScrollView contentContainerStyle={st.pad}>
    <View style={{ backgroundColor: t.accent, borderRadius: 20, padding: 18, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 5 }}><View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: t.gilt, alignItems: 'center', justifyContent: 'center', marginRight: 14 }}><Icon name="crest" size={30} color="#FFF8EA" /></View><View style={{ flex: 1 }}><Text style={{ color: '#FFF8EA', fontSize: 24, fontWeight: '800' }} numberOfLines={1}>{s.pope.regnalName}</Text><Text style={{ color: '#F3DDB0', fontSize: 14, fontWeight: '600' }}>{era.name} · AD {s.year} · age {s.pope.age}</Text></View></View>
      <View style={{ marginTop: 14, backgroundColor: 'rgba(255,248,234,0.14)', borderRadius: 12, padding: 12 }}><Text style={{ color: '#FFF8EA', fontSize: 15, fontWeight: '700' }} numberOfLines={2}>{crisis ? 'A crisis demands your decision' : last?.headlines[0] ?? last?.lines[0] ?? era.summary}</Text>{cd && <Text style={{ color: '#F3DDB0', fontSize: 13, marginTop: 4 }}>Next: {cd.label} · {cd.turns === 1 ? 'next turn' : 'in ' + cd.turns + ' turns'}</Text>}</View></View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}><Kpi t={t} icon="people" label="Faithful" value={fmtM(s.ind.catholicPopulation)} sub={s.ind.dioceses + ' dioceses'} v={Math.min(100, s.ind.communityGrowth)} colour="#2F6B4F" /><Kpi t={t} icon="dove" label="Unity" value={String(Math.round(s.ind.unity))} sub="out of 100" v={s.ind.unity} colour="#2F5D8A" /><Kpi t={t} icon="coins" label="Treasury" value={String(Math.round(s.finance.treasury))} sub={s.finance.debt > 0 ? 'debt ' + Math.round(s.finance.debt) : 'no debt'} v={Math.min(100, 50 + (s.ind.income - s.ind.expenditure))} colour="#9A7428" /><Kpi t={t} icon="shield" label="Standing" value={String(Math.round(standing))} sub="approval · trust · influence" v={standing} colour="#8E1328" /></View>
    {last && last.lines.length > 0 && <Card t={t}><Text style={{ color: t.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1 }}>LAST TURN · AD {last.year}</Text>{last.lines.slice(0, 3).map((l, i) => <P key={i} t={t}>{l}</P>)}</Card>}
    <P t={t} muted>Factions, cardinals and detailed indicators live in the College and Reports tabs.</P>
    {s.gameOver && <Card t={t}><P t={t}>The campaign has ended: {s.gameOver.reason}. See the Chronicle for your legacy.</P></Card>}
  </ScrollView>);
}

export function WorldMap({ db, s, t, bump, toast }: ScreenProps) {
  const [layer, setLayer] = useState<'earth' | 'space'>(s.year >= 2100 ? 'space' : 'earth'); const [sel, setSel] = useState<string | null>(null);
  const [mode, setMode] = useState<E.MapMode>('faith'); const [level, setLevel] = useState(2); const [pers, setPers] = useState(3); const { width: winW } = useWindowDimensions(); const [boxW, setBoxW] = useState(0);
  const [zoom, setZoom] = useState<'world' | 'europe' | 'americas' | 'africa-asia'>('world');
  const VB = { world: [0, 0, 1000, 500], europe: [380, 40, 320, 160], americas: [40, 40, 420, 420], 'africa-asia': [420, 120, 560, 340] }[layer === 'space' ? 'world' : zoom];
  const w = Math.max(240, boxW || winW - 32); const h = w * (VB[3] / VB[2]); const k = VB[2] / 1000;
  const regs = db.regions.filter((r) => (layer === 'earth' ? r.kind === 'earth' : r.kind !== 'earth') && E.regionAvailable(db, r.id, s.year));
  const md = E.mapData(db, s, mode, (id) => E.regionAvailable(db, id, s.year), (id) => E.regionName(db, id, s.year)); const mdById = Object.fromEntries(md.map((m) => [m.id, m])); const r = sel ? s.regions[sel] : null; const def = sel ? db.regions.find((x) => x.id === sel)! : null;
  const list = [...regs].sort((x, y) => (mdById[y.id]?.alert === 'crisis' ? 1 : 0) - (mdById[x.id]?.alert === 'crisis' ? 1 : 0) || s.regions[y.id].catholics - s.regions[x.id].catholics);
  return (<ScrollView contentContainerStyle={st.pad}>
    <H t={t}>The Church in the World</H>
    <View style={st.row}><Btn t={t} small variant={layer === 'earth' ? 'primary' : 'secondary'} label="Earth" onPress={() => setLayer('earth')} />{s.year >= 2100 && <Btn t={t} small variant={layer === 'space' ? 'primary' : 'secondary'} label="Solar System & beyond" onPress={() => setLayer('space')} />}</View>
    <View style={st.row}>{([['faith', 'Faith'], ['diocesan', 'Dioceses'], ['alerts', 'Alerts']] as const).map(([m, l]) => <Btn key={m} t={t} small variant={mode === m ? 'primary' : 'secondary'} label={l} onPress={() => setMode(m)} />)}</View>
    {layer === 'earth' && <View style={st.row}>{([['world', 'World'], ['europe', 'Europe'], ['americas', 'Americas'], ['africa-asia', 'Africa & Asia']] as const).map(([z, l]) => <Btn key={z} t={t} small variant={zoom === z ? 'primary' : 'secondary'} label={l} onPress={() => setZoom(z)} />)}</View>}
    <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 6 }}>{(mode === 'alerts' ? [['#C0392B', 'Crisis'], ['#D4A017', 'Watch'], ['#2E8B57', 'Calm']] : [['#C0392B', 'Weak'], ['#D4A017', 'Growing'], ['#2E8B57', 'Strong']]).map(([c, l]) => <View key={l} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 14 }}><View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c, marginRight: 5 }} /><Text style={{ color: t.muted, fontSize: 13 }}>{l}</Text></View>)}</View>
    <View onLayout={(ev) => setBoxW(Math.round(ev.nativeEvent.layout.width))} style={{ width: '100%', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: t.gilt + '88' }}>
    <Svg width={w} height={h} viewBox={VB.join(' ')} preserveAspectRatio="xMidYMid meet" accessibilityLabel="Interactive map of the Church">
      <Rect x={0} y={0} width={1000} height={500} fill={t.sci ? '#07101C' : '#D9E6EC'} />
      {layer === 'earth' ? <Path d="M120 90 Q300 40 380 140 T330 330 Q250 420 300 470 M460 70 Q600 40 760 70 Q900 110 930 190 Q880 260 800 240 Q700 300 640 260 Q560 320 600 400 Q560 440 520 380 Q470 300 500 230 Q440 160 470 110 Z M820 280 Q900 290 930 350 Q880 380 830 340 Z" stroke="#9FB3A0" strokeWidth={2} fill={t.sci ? 'none' : '#E9DFC6'} /> : <Circle cx={60} cy={60} r={40} fill="#F5C542" />}
      {regs.map((rd) => { const rs = s.regions[rd.id]; const pct = rs.catholics / Math.max(0.001, rs.population); const rad = (10 + Math.min(18, pct * 30)) * Math.max(0.55, k); const on = () => setSel(rd.id);
        return (<SvgG key={rd.id}>
          <Circle cx={rd.x} cy={rd.y} r={Math.max(rad + 8, 22 * k)} fill="#000000" fillOpacity={0.001} onPress={on} />
          <Circle cx={rd.x} cy={rd.y} r={rad} fill={mdById[rd.id].colour} opacity={rs.stage === 'none' && mode !== 'alerts' ? 0.4 : 0.92} stroke={sel === rd.id ? t.accent : '#FFFFFF'} strokeWidth={(sel === rd.id ? 4 : 1.5) * k} onPress={on} />
          {mdById[rd.id].alert === 'crisis' && <SvgText x={rd.x} y={rd.y + 5 * k} fontSize={14 * k} fontWeight="bold" fill="#FFFFFF" textAnchor="middle" onPress={on}>!</SvgText>}
          {rs.strategy && <Circle cx={rd.x + rad} cy={rd.y - rad} r={6 * k} fill={t.gilt} />}
          {(zoom !== 'world' || layer === 'space') && <SvgText x={rd.x} y={rd.y + rad + 12 * k} fontSize={11 * k} fill={t.ink} textAnchor="middle">{E.regionName(db, rd.id, s.year).split(' ')[0]}</SvgText>}</SvgG>); })}
    </Svg></View>

    {r && def && (<Card t={t}>
      <H t={t}>{E.regionName(db, def.id, s.year)}</H><P t={t}>Faith strength {Math.round(mdById[def.id].faith)} · diocesan health {Math.round(mdById[def.id].diocesanHealth)} · alert {mdById[def.id].alert}</P>
      <P t={t}>Population {r.population.toFixed(2)}M · Catholics {r.catholics.toFixed(3)}M ({((r.catholics / Math.max(0.001, r.population)) * 100).toFixed(1)}%) · participation {Math.round(r.participation)}</P>
      <P t={t}>Stage: {r.stage} · dioceses {r.dioceses} · clergy (est.) {Math.round(r.clergy * 1000)} · missionary presence {Math.round(r.missionaryPresence)}</P>
      <P t={t}>Religious freedom {Math.round(r.religiousFreedom)} · government attitude {Math.round(r.govAttitude)} · public opinion {Math.round(r.publicOpinion)}</P>
      <P t={t} muted>{def.landscape}. Institutions: {r.institutions.join(', ') || 'none'}. {def.notes}</P>
      <P t={t} muted>Strategy: {r.strategy ? r.strategy.method + ' (level ' + r.strategy.level + ', ' + r.strategy.personnel + ' personnel)' : 'none'} · available personnel {E.availablePersonnel(s)}</P>
      <View style={st.row}><Btn t={t} small label={'Level ' + level} onPress={() => setLevel((level % 5) + 1)} /><Btn t={t} small label={'Personnel ' + pers} onPress={() => setPers((pers % 12) + 1)} /></View>
      <View style={st.wrap}>{db.methods.map((m) => <Btn key={m.id} t={t} small disabled={s.year < m.minYear} label={m.name + ' ×' + E.methodFit(s, def.id, m.id as MethodId).toFixed(1)} onPress={() => { const res = E.setStrategy(db, s, def.id, m.id as MethodId, level, pers); toast(res.ok ? 'Strategy set' : res.reason!); bump(); }} />)}</View>
      {r.strategy && <Btn t={t} small label="Withdraw strategy" onPress={() => { E.setStrategy(db, s, def.id, r.strategy!.method, 0, 0); bump(); }} />}
      <P t={t} muted>Recent: {r.history.slice(-4).join(' · ')}</P>
    </Card>)}
    <Text style={{ color: t.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1, marginTop: 14 }}>REGIONS ({list.length}) · TAP FOR DETAIL</Text>
    {list.map((rd) => { const m = mdById[rd.id]; return (<Pressable key={rd.id} accessibilityRole="button" accessibilityLabel={E.regionName(db, rd.id, s.year) + ', faith ' + Math.round(m.faith) + ', ' + m.alert} onPress={() => setSel(sel === rd.id ? null : rd.id)} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingVertical: 8, paddingHorizontal: 12, marginTop: 6, borderRadius: 12, backgroundColor: sel === rd.id ? t.gilt + '33' : t.panel, borderWidth: 1, borderColor: t.gilt + '55' }}>
      <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: m.colour, marginRight: 10 }} /><Text style={{ flex: 1, color: t.ink, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>{E.regionName(db, rd.id, s.year)}</Text>
      {m.alert === 'crisis' && <View style={{ marginRight: 8 }}><Icon name="alert" size={16} color={t.crimson} /></View>}<Text style={{ color: t.muted, fontSize: 13 }}>Faith {Math.round(m.faith)}</Text></Pressable>); })}
  </ScrollView>);
}

const AREAS: PolicyArea[] = ['theology', 'liturgy', 'clergy', 'governance', 'education', 'charity', 'evangelisation', 'diplomacy', 'integrity', 'future'];
const DOCS: DocumentType[] = ['encyclical', 'exhortation', 'constitution', 'motuProprio', 'declaration', 'pastoralLetter'];
export function Direction({ db, s, t, bump, toast }: ScreenProps) {
  const [area, setArea] = useState<PolicyArea>('theology'); const [title, setTitle] = useState(''); const [doc, setDoc] = useState<DocumentType>('pastoralLetter'); const [agenda, setAgenda] = useState<string[]>([]);
  const pols = db.policies.filter((p) => p.area === area);
  return (<ScrollView contentContainerStyle={st.pad}>
    <H t={t}>Church Direction</H>
    <ScrollView horizontal>{AREAS.map((a) => <Btn key={a} t={t} small label={a} onPress={() => setArea(a)} />)}</ScrollView>
    {pols.map((p) => { const ps = s.policies[p.id]; const avail = s.year >= p.minYear && (!p.maxYear || s.year <= p.maxYear);
      return (<Card t={t} key={p.id}><P t={t}>{p.name}{!avail ? ' (from ' + p.minYear + ')' : ''}</P><P t={t} muted>{p.desc} Cost {E.policyCost(s, p.cost)} · {p.turns} turns{p.doctrineNote ? ' · ' + p.doctrineNote : ''}</P>
        <P t={t} muted>Current: {p.options.find((o) => o.id === ps.position)?.label}{ps.pending ? ' → ' + p.options.find((o) => o.id === ps.pending)?.label + ' in ' + ps.turnsLeft : ''} (set by {ps.setByPope})</P>
        <View style={st.wrap}>{p.options.filter((o) => o.id !== ps.position).map((o) => <Btn key={o.id} t={t} small disabled={!avail} label={o.label + ' ' + Object.entries(o.fac).map(([f, v]) => f + (v! > 0 ? '+' : '') + v).join(' ')} onPress={() => { const r = E.changePolicy(db, s, p.id, o.id); toast(r.ok ? 'Initiated' : r.reason!); bump(); }} />)}
          <Btn t={t} small label={agenda.includes(p.id + ':' + p.options[1].id) ? 'On council agenda' : 'Add to council agenda'} onPress={() => setAgenda([...agenda.filter((a) => !a.startsWith(p.id)), p.id + ':' + p.options[p.options.length - 1].id].slice(-4))} /></View></Card>); })}
    <Card t={t}><H t={t}>Issue a document</H><View style={st.wrap}>{DOCS.map((d) => <Btn key={d} t={t} small label={(doc === d ? '● ' : '') + d} onPress={() => setDoc(d)} />)}</View>
      <TextInput accessibilityLabel="Document title" value={title} onChangeText={setTitle} placeholder="Title (e.g. On the Dignity of Labour)" placeholderTextColor={t.muted} style={{ borderWidth: 1, borderColor: t.gilt, color: t.ink, padding: 10, borderRadius: 8, fontSize: 16, marginVertical: 6 }} />
      <View style={st.row}>{[[-0.8, 'Restate tradition'], [0, 'Balanced'], [0.8, 'Renewal & engagement']].map(([v, l]) => <Btn key={String(v)} t={t} small label={String(l)} onPress={() => { const r = E.issueDocument(db, s, doc, area, title || 'On ' + area, v as number); toast(r.ok ? 'Published (impact ' + r.impact + ')' : r.reason!); bump(); }} />)}</View></Card>
    <Card t={t}><H t={t}>Councils & synods</H><P t={t} muted>Agenda: {agenda.join(', ') || 'empty'}</P>
      <View style={st.row}><Btn t={t} small label="Convoke synod (60)" onPress={() => { const r = E.convokeCouncil(db, s, 'synod', 'Synod of ' + s.year, agenda, E.livingElectors(s).slice(0, 10).map((c) => c.id), 60); toast(r.ok ? 'Synod convoked' : r.reason!); bump(); }} /><Btn t={t} small label="Convoke council (200)" onPress={() => { const r = E.convokeCouncil(db, s, 'council', 'Council of ' + s.year, agenda, E.livingElectors(s).map((c) => c.id), 200); toast(r.ok ? 'Council convoked' : r.reason!); bump(); }} /></View>
      {s.councils.slice(-3).map((c) => <P key={c.id} t={t} muted>{c.name}: {c.result ? c.result.accepted.length + ' adopted / ' + c.result.rejected.length + ' rejected' : 'in session (' + c.turnsLeft + ')'}</P>)}</Card>
  </ScrollView>);
}

export function Treasury({ db, s, t, bump, toast }: ScreenProps) {
  const avail = db.projects.filter((p) => s.year >= p.minYear && (!p.maxYear || s.year <= p.maxYear) && !s.projects.some((x) => x.defId === p.id && x.status !== 'cancelled'));
  return (<ScrollView contentContainerStyle={st.pad}>
    <H t={t}>Papal Treasury</H><BudgetChart s={s} t={t} />
    <Card t={t}><P t={t}>Treasury {Math.round(s.finance.treasury)} · Debt {Math.round(s.finance.debt)} @ {(s.finance.interestRate * 100).toFixed(1)}% · Investments {Math.round(s.finance.investments)} · Reserves {Math.round(s.finance.reserves)}</P>
      <P t={t} muted>Income: {Object.entries(s.finance.lastIncome).map(([k, v]) => k + ' ' + Math.round(v)).join(' · ')}</P><P t={t} muted>Spending: {Object.entries(s.finance.lastExpense).map(([k, v]) => k + ' ' + Math.round(v)).join(' · ')}</P></Card>
    <Card t={t}><P t={t}>Spending priorities (tap to cycle 0.5 → 1 → 1.5 → 2)</P><View style={st.wrap}>{E.SPEND.map((k) => <Btn key={k} t={t} small label={k + ' ×' + s.finance.priorities[k as SpendCategory]} onPress={() => { const v = s.finance.priorities[k as SpendCategory]; E.setPriority(s, k as SpendCategory, v >= 2 ? 0.5 : v + 0.5); bump(); }} />)}</View></Card>
    <Card t={t}><View style={st.wrap}><Btn t={t} small label="Borrow 100" onPress={() => { const r = E.borrow(s, 100); toast(r.ok ? 'Borrowed' : r.reason!); bump(); }} /><Btn t={t} small label="Repay 100" onPress={() => { E.repay(s, 100); bump(); }} /><Btn t={t} small label="Invest 100" onPress={() => { toast(E.invest(s, 100) ? 'Invested' : 'Insufficient funds'); bump(); }} /><Btn t={t} small label="Divest 100" onPress={() => { E.divest(s, 100); bump(); }} /><Btn t={t} small label="To reserve 100" onPress={() => { E.toReserve(s, 100); bump(); }} /><Btn t={t} small label="Emergency appeal" onPress={() => { toast('Raised ' + E.emergencyAppeal(s)); bump(); }} /></View></Card>
    <H t={t}>Projects</H>
    {s.projects.map((p, i) => { const d = db.projects.find((x) => x.id === p.defId)!; return <Card t={t} key={i}><P t={t}>{d.name} — {p.status} {Math.round(p.progress)}%{p.stalledTurns ? ' (stalled)' : ''}</P><P t={t} muted>Begun by {p.startedBy}{p.region ? ' in ' + E.regionName(db, p.region, s.year) : ''}</P>{p.status === 'active' && <Btn t={t} small label="Cancel" onPress={() => { E.cancelProject(db, s, i); bump(); }} />}</Card>; })}
    {avail.slice(0, 30).map((p) => <Card t={t} key={p.id}><P t={t}>{p.name}{p.historicity === 'fictional' ? ' (fictional)' : ''}</P><P t={t} muted>{p.desc} · {p.cost} talents over {p.turns} turns</P><Btn t={t} small label="Commission" onPress={() => { const target = p.region ?? Object.keys(s.regions).find((r) => s.regions[r].stage === 'diocese' || s.regions[r].stage === 'province'); const r = E.startProject(db, s, p.id, target); toast(r.ok ? 'Commissioned' : r.reason!); bump(); }} /></Card>)}
  </ScrollView>);
}

export function College({ db, s, t, bump, toast }: ScreenProps) {
  const living = Object.values(s.characters).filter((c) => c.alive).sort((a, b) => Number(b.cardinal) - Number(a.cardinal));
  return (<ScrollView contentContainerStyle={st.pad}><H t={t}>College & Leadership</H><Card t={t}><Text style={{ color: t.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1 }}>FACTION SATISFACTION</Text>{E.FACTIONS.map((f) => <Bar key={f} t={t} v={s.factions[f].satisfaction} label={FACTION_LABEL[f]} />)}<Bar t={t} v={s.ind.publicTrust} label="Public trust" /><Bar t={t} v={s.ind.approval} label="Leadership approval" /></Card><P t={t} muted>Electors: {E.livingElectors(s).length} · Mechanism: {E.electionMechanism(s.year)}</P>
    <CollegePolitics db={db} s={s} t={t} bump={bump} toast={toast} /><View style={st.row}><Btn t={t} small label={s.delegate ? 'Delegation ON' : 'Delegate routine matters'} onPress={() => { s.delegate = !s.delegate; bump(); }} /></View>
    {living.slice(0, 60).map((c) => <Card t={t} key={c.id}><P t={t}>{c.name}{c.cardinal ? ' · Cardinal' : ''}{c.office ? ' · ' + c.office : ''}</P><P t={t} muted>{c.role} · {E.regionName(db, c.region, s.year)} · age {c.age} · {c.traits.join(', ')} · loyalty {Math.round(c.loyalty)} · ambition {Math.round(c.ambition)} · {c.historicity}{c.generated ? ' (generated)' : ''}</P>
      <View style={st.wrap}>{!c.cardinal && s.year >= 1059 && <Btn t={t} small label="Create cardinal" onPress={() => { E.appointCardinal(s, c.id); bump(); }} />}{['Secretary of State', 'Prefect of Doctrine', 'Prefect for Evangelisation', 'Prefect of the Economy'].map((o) => <Btn key={o} t={t} small label={o} onPress={() => { E.appointOffice(s, c.id, o); toast(c.name + ' appointed'); bump(); }} />)}<Btn t={t} small label="Delegate to" onPress={() => { s.delegateTo = c.id; s.delegate = true; bump(); }} /></View></Card>)}
  </ScrollView>);
}

export function Correspondence({ db, s, t, bump, toast, open }: ScreenProps & { open: (uid: string) => void }) {
  return (<ScrollView contentContainerStyle={st.pad}><H t={t}>Correspondence</H>{s.pending.length === 0 && <P t={t} muted>No letters await you. Advance time when ready.</P>}
    {s.pending.map((p) => { const e = db.events.find((x) => x.id === p.eventId)!; return <Card t={t} key={p.uid}><P t={t}>{E.renderText(db, s, p, e.title)}</P><P t={t} muted>{E.renderText(db, s, p, e.text)}</P><Btn t={t} small label="Open" onPress={() => open(p.uid)} /></Card>; })}
    <H t={t}>Diplomacy</H>{Object.values(s.powers).map((p) => { const d = db.powers.find((x) => x.id === p.id)!; return <Card t={t} key={p.id}><P t={t}>{d.name} ({d.leaderTitle}) — relation {Math.round(p.relation)}, attitude {Math.round(p.attitude)}, freedom {Math.round(p.freedom)}</P>
      <View style={st.wrap}>{(['envoy', 'negotiate', 'mediate', 'requestFreedom', 'agreement', 'condemn', 'neutral', 'humanitarian'] as E.DiploAction[]).map((a) => <Btn key={a} t={t} small label={a} onPress={() => { toast(E.diplomacyAction(db, s, p.id, a).result); bump(); }} />)}</View></Card>; })}
    <Card t={t}><P t={t}>Public statement</P><View style={st.row}>{(['conciliatory', 'firm', 'pastoral'] as const).map((x) => <Btn key={x} t={t} small label={x} onPress={() => { toast(E.issueStatement(s, x)); bump(); }} />)}</View></Card>
  </ScrollView>);
}

export function Chronicle({ db, s, t }: ScreenProps) {
  const L = E.legacyReport(db, s);
  return (<ScrollView contentContainerStyle={st.pad}><H t={t}>Chronicle</H><Card t={t}><P t={t}>Legacy score {L.score} · reigns {L.reigns} · milestones {L.milestones} · institutions {L.institutions} · established Churches {L.establishedChurches} · achievements {L.achievements.length}</P></Card>
    {s.popes.slice(-10).map((p, i) => <P key={i} t={t} muted>{p.name}: {p.from}–{p.to} ({p.traits.join(', ')})</P>)}
    {[...s.chronicle].reverse().slice(0, 150).map((c, i) => <P key={i} t={t}>{c.year}: {c.text} <Text style={{ color: t.muted }}>[{c.historicity}]</Text></P>)}</ScrollView>);
}

export function Reports({ s, t }: ScreenProps) {
  const cats = Array.from(new Set(E.INDICATORS.map((d) => d.cat)));
  return (<ScrollView contentContainerStyle={st.pad}><H t={t}>Reports & Intelligence</H>{cats.map((c) => <Card t={t} key={c}><P t={t}>{c}</P>{E.INDICATORS.filter((d) => d.cat === c).map((d) => d.kind === 'stock' ? <Bar key={d.key} t={t} v={s.ind[d.key]} label={d.label} /> : <P key={d.key} t={t} muted>{d.label}: {Math.round(s.ind[d.key] * 100) / 100} {d.unit}</P>)}</Card>)}
    <Card t={t}><P t={t}>Faction memory</P>{E.FACTIONS.map((f) => <P key={f} t={t} muted>{f}: {s.factions[f].memory.slice(-3).map((m) => m.note + ' (' + Math.round(m.delta) + ')').join('; ') || '—'}</P>)}</Card></ScrollView>);
}

export function DecisionCard({ db, s, t, uid, close, bump, toast }: ScreenProps & { uid: string; close: () => void }) {
  const p = s.pending.find((x) => x.uid === uid); if (!p) return null; const e = db.events.find((x) => x.id === p.eventId)!;
  const sender = p.character ? s.characters[p.character] : undefined;
  return (<View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 16 }]}>
    <View accessibilityViewIsModal style={{ backgroundColor: t.bg, borderRadius: 18, padding: 18, borderWidth: 2, borderColor: t.gilt, maxWidth: 640, alignSelf: 'center', width: '100%' }}>
      <View style={{ alignItems: 'center', marginBottom: 4 }}><Icon name={e.kind === 'crisis' ? 'swords' : e.kind === 'diplomatic' ? 'dove' : e.kind === 'chain' ? 'scroll' : t.sci ? 'orbit' : 'letter'} size={40} color={e.kind === 'crisis' ? t.crimson : t.gilt} /></View>
      <H t={t}>{E.renderText(db, s, p, e.title)}</H>{sender && <P t={t} muted>From {sender.name}, {sender.role}</P>}<P t={t}>{E.renderText(db, s, p, e.text)}</P>
      <P t={t} muted>{e.historicity === 'fictional' ? 'Fictional future scenario' : e.historicity === 'historical' ? 'Historical context' : 'Alternate history'}</P>
      {e.choices.map((c) => <Btn key={c.id} t={t} label={c.label} onPress={() => { const r = E.resolveEvent(db, s, uid, c.id); if (!r.ok) toast(r.reason!); else close(); bump(); }} />)}
      {e.kind !== 'crisis' && <Btn t={t} small label="Postpone" onPress={close} />}
    </View></View>);
}

export function ConclavePanel({ db, s, t, bump }: ScreenProps) {
  const cv = s.conclave!; const sc = db.conclaves.find((c) => c.id === cv.scenario);
  return (<ScrollView contentContainerStyle={st.pad}><H t={t}>Sede Vacante</H><P t={t}>{cv.mechanism}</P>{sc && <Card t={t}><P t={t}>{sc.title}</P><P t={t} muted>{sc.text}</P></Card>}
    <P t={t} muted>{cv.electors.length} electors. You may quietly encourage one candidate once; the outcome is not yours to dictate.</P>
    {cv.candidates.map((id) => { const c = s.characters[id]; return <Card t={t} key={id}><P t={t}>{c.name} · {c.traits.join(', ')} · age {c.age}</P><P t={t} muted>theology {c.theology.toFixed(1)} · politics {c.politics.toFixed(1)} · {c.historicity}</P>{!cv.lobbyUsed && <Btn t={t} small label="Encourage support" onPress={() => { E.lobbyConclave(s, id); bump(); }} />}</Card>; })}
    <Btn t={t} label="Begin the voting" onPress={() => { E.runConclave(db, s); bump(); }} /></ScrollView>);
}
const st = StyleSheet.create({ pad: { padding: 16, paddingBottom: 40 }, row: { flexDirection: 'row', flexWrap: 'wrap' }, wrap: { flexDirection: 'row', flexWrap: 'wrap' } });

function BudgetChart({ s, t }: { s: GameState; t: Theme }) {
  const inc = Object.entries(s.finance.lastIncome).filter(([, v]) => v > 0); const exp = Object.entries(s.finance.lastExpense).filter(([, v]) => v > 0);
  const max = Math.max(1, ...inc.map(([, v]) => v), ...exp.map(([, v]) => v)); const rows = [...inc.map(([k, v]) => ['+ ' + k, v, '#2E8B57'] as const), ...exp.map(([k, v]) => ['− ' + k, v, '#B22222'] as const)];
  const ti = inc.reduce((a, [, v]) => a + v, 0), te = exp.reduce((a, [, v]) => a + v, 0);
  return (<Card t={t}><H t={t}>Budget breakdown</H><P t={t}>Income {Math.round(ti)} · Spending {Math.round(te)} · Net {Math.round(ti - te) >= 0 ? '+' : ''}{Math.round(ti - te)} talents per turn</P>
    <Svg width="100%" height={Math.max(40, rows.length * 22)} viewBox={'0 0 360 ' + Math.max(40, rows.length * 22)} accessibilityLabel="Budget breakdown chart">
      {rows.map(([k, v, c], i) => <React.Fragment key={k}><SvgText x={0} y={i * 22 + 15} fontSize={11} fill={t.ink}>{k}</SvgText><Rect x={130} y={i * 22 + 4} width={Math.max(2, (v / max) * 180)} height={14} fill={c} rx={3} /><SvgText x={135 + (v / max) * 180} y={i * 22 + 15} fontSize={11} fill={t.ink}>{Math.round(v)}</SvgText></React.Fragment>)}
    </Svg>
    <P t={t} muted>Debt {Math.round(s.finance.debt)} at {(s.finance.interestRate * 100).toFixed(1)}% · Investments {Math.round(s.finance.investments)} · Reserves {Math.round(s.finance.reserves)}</P></Card>);
}


const FAC2: Record<FactionId, string> = { cardinals: 'Cardinals', clergy: 'Clergy', faithful: 'Faithful', powers: 'Powers', mission: 'Missions', public: 'Public' };
function CollegePolitics({ db, s, t }: ScreenProps) {
  const cards = Object.values(s.characters).filter((c) => c.alive && c.cardinal);
  const blocs = { progressive: cards.filter((c) => c.theology > 0.25).length, centrist: cards.filter((c) => Math.abs(c.theology) <= 0.25).length, conservative: cards.filter((c) => c.theology < -0.25).length };
  const papabili = [...cards].sort((a, b) => b.reputation + b.ambition - (a.reputation + a.ambition)).slice(0, 5);
  return (<Card t={t}><H t={t}>Conclave politics</H><P t={t}>{cards.length} living cardinals · progressive {blocs.progressive} · centrist {blocs.centrist} · conservative {blocs.conservative}</P>
    <P t={t} muted>Factions: {E.FACTIONS.map((f) => FAC2[f] + ' ' + Math.round(s.factions[f].satisfaction)).join(' · ')}</P>
    <P t={t}>Papabili</P>{papabili.map((c) => <P key={c.id} t={t} muted>• {c.name} — {c.traits.join(', ') || 'no traits'} · loyalty {Math.round(c.loyalty)} · reputation {Math.round(c.reputation)} · remembers {c.memory.length ? c.memory.slice(-2).map((m) => m.tag + (m.sentiment >= 0 ? ' (+)' : ' (−)')).join(', ') : 'nothing yet'} · allies {Object.entries(c.relationships).filter(([, v]) => v > 20).length}</P>)}
  </Card>);
}
