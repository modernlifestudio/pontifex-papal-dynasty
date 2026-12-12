import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, TextInput, useWindowDimensions } from 'react-native';
import Svg, { Circle, Rect, Text as SvgText, G as SvgG, Path } from 'react-native-svg';
import type { ContentDB, GameState, MethodId, PolicyArea, DocumentType, FactionId, SpendCategory } from '../engine/types';
import * as E from '../engine';
import type { Theme } from './theme';

export interface ScreenProps { db: ContentDB; s: GameState; t: Theme; bump: () => void; toast: (m: string) => void; }
export const Btn = ({ t, label, onPress, small, disabled }: { t: Theme; label: string; onPress: () => void; small?: boolean; disabled?: boolean }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={({ pressed }) => [{ backgroundColor: disabled ? t.muted : t.accent, opacity: pressed ? 0.8 : 1, paddingVertical: small ? 8 : 12, paddingHorizontal: small ? 10 : 16, borderRadius: 10, marginVertical: 4, marginRight: 6, minHeight: 44, justifyContent: 'center', borderWidth: 1, borderColor: t.gilt }]}>
    <Text style={{ color: t.sci ? '#06101C' : '#FFF8EA', fontFamily: t.font, fontSize: small ? 14 : 16, fontWeight: '600' }}>{label}</Text></Pressable>);
export const H = ({ t, children }: { t: Theme; children: React.ReactNode }) => <Text accessibilityRole="header" style={{ fontFamily: t.font, color: t.accent, fontSize: 22, fontWeight: '700', marginVertical: 8 }}>{children}</Text>;
export const P = ({ t, children, muted }: { t: Theme; children: React.ReactNode; muted?: boolean }) => <Text style={{ fontFamily: t.font, color: muted ? t.muted : t.ink, fontSize: 16, lineHeight: 22 }}>{children}</Text>;
export const Card = ({ t, children }: { t: Theme; children: React.ReactNode }) => <View style={{ backgroundColor: t.panel, borderRadius: 14, padding: 14, marginVertical: 6, borderWidth: 1, borderColor: t.gilt }}>{children}</View>;
const Bar = ({ t, v, label }: { t: Theme; v: number; label: string }) => (<View style={{ marginVertical: 3 }} accessible accessibilityLabel={label + ' ' + Math.round(v)}><Text style={{ color: t.ink, fontFamily: t.font, fontSize: 14 }}>{label} · {Math.round(v)}</Text><View style={{ height: 8, backgroundColor: t.bg, borderRadius: 4 }}><View style={{ width: (Math.max(2, Math.min(100, v)) + '%') as `${number}%`, height: 8, backgroundColor: v < 25 ? t.crimson : t.gilt, borderRadius: 4 }} /></View></View>);
const FACTION_LABEL: Record<FactionId, string> = { cardinals: 'College of Cardinals', clergy: 'Clergy & Religious', faithful: 'The Faithful', powers: 'World Powers', mission: 'The Mission', public: 'Public Opinion' };

export function Dashboard({ db, s, t }: ScreenProps) {
  const era = E.eraDef(db, s.era); const last = s.reports.at(-1);
  return (<ScrollView contentContainerStyle={st.pad}>
    <H t={t}>{s.pope.regnalName}</H><P t={t} muted>{era.name} · AD {s.year} · age {s.pope.age} · health {Math.round(s.pope.health)} · {s.pope.traits.join(', ')}</P>
    <Card t={t}><P t={t}>Catholics {s.ind.catholicPopulation.toFixed(2)}M · Dioceses {s.ind.dioceses} · Treasury {Math.round(s.finance.treasury)} talents · Debt {Math.round(s.finance.debt)}</P></Card>
    <Card t={t}>{E.FACTIONS.map((f) => <Bar key={f} t={t} v={s.factions[f].satisfaction} label={FACTION_LABEL[f]} />)}</Card>
    <Card t={t}><Bar t={t} v={s.ind.unity} label="Church unity" /><Bar t={t} v={s.ind.publicTrust} label="Public trust" /><Bar t={t} v={s.ind.approval} label="Leadership approval" /></Card>
    {last && <Card t={t}><P t={t}>Last turn: income {last.income}, spending {last.expenditure}</P>{last.lines.slice(0, 8).map((l, i) => <P key={i} t={t} muted>• {l}</P>)}{last.headlines.slice(0, 3).map((h, i) => <P key={'h' + i} t={t} muted>📰 {h}</P>)}</Card>}
    {s.gameOver && <Card t={t}><P t={t}>The campaign has ended: {s.gameOver.reason}. See the Chronicle for your legacy.</P></Card>}
  </ScrollView>);
}

export function WorldMap({ db, s, t, bump, toast }: ScreenProps) {
  const [layer, setLayer] = useState<'earth' | 'space'>(s.year >= 2100 ? 'space' : 'earth'); const [sel, setSel] = useState<string | null>(null);
  const [level, setLevel] = useState(2); const [pers, setPers] = useState(3); const { width } = useWindowDimensions(); const w = Math.min(width - 24, 900); const h = w / 2;
  const regs = db.regions.filter((r) => (layer === 'earth' ? r.kind === 'earth' : r.kind !== 'earth') && E.regionAvailable(db, r.id, s.year));
  const r = sel ? s.regions[sel] : null; const def = sel ? db.regions.find((x) => x.id === sel)! : null;
  return (<ScrollView contentContainerStyle={st.pad}>
    <View style={{ flexDirection: 'row' }}><Btn t={t} small label="Earth" onPress={() => setLayer('earth')} />{s.year >= 2100 && <Btn t={t} small label="Solar System & beyond" onPress={() => setLayer('space')} />}</View>
    <Svg width={w} height={h} viewBox="0 0 1000 500" accessibilityLabel="Interactive map">
      <Rect x={0} y={0} width={1000} height={500} fill={t.sci ? '#07101C' : '#D8C79E'} rx={16} />
      {layer === 'earth' ? <Path d="M120 90 Q300 40 380 140 T330 330 Q250 420 300 470 M460 70 Q600 40 760 70 Q900 110 930 190 Q880 260 800 240 Q700 300 640 260 Q560 320 600 400 Q560 440 520 380 Q470 300 500 230 Q440 160 470 110 Z M820 280 Q900 290 930 350 Q880 380 830 340 Z" stroke={t.muted} strokeWidth={2} fill={t.sci ? 'none' : '#CBB582'} /> : <><Circle cx={60} cy={60} r={40} fill="#F5C542" /><Circle cx={500} cy={250} r={1} fill={t.muted} /></>}
      {regs.map((rd) => { const rs = s.regions[rd.id]; const pct = rs.catholics / Math.max(0.001, rs.population); const rad = 10 + Math.min(18, pct * 30);
        return (<SvgG key={rd.id} onPress={() => setSel(rd.id)}>
          <Circle cx={rd.x} cy={rd.y} r={rad + 6} fill="transparent" />
          <Circle cx={rd.x} cy={rd.y} r={rad} fill={rs.stage === 'none' ? t.muted : t.accent} opacity={0.35 + Math.min(0.6, pct)} stroke={sel === rd.id ? t.gilt : t.ink} strokeWidth={sel === rd.id ? 4 : 1} />
          {rs.strategy && <Circle cx={rd.x + rad} cy={rd.y - rad} r={6} fill={t.gilt} />}
          <SvgText x={rd.x} y={rd.y + rad + 14} fontSize={13} fill={t.ink} textAnchor="middle">{E.regionName(db, rd.id, s.year).split(' ')[0]}</SvgText></SvgG>); })}
    </Svg>
    {r && def && (<Card t={t}>
      <H t={t}>{E.regionName(db, def.id, s.year)}</H>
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
    <H t={t}>Papal Treasury</H>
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
  return (<ScrollView contentContainerStyle={st.pad}><H t={t}>College & Leadership</H><P t={t} muted>Electors: {E.livingElectors(s).length} · Mechanism: {E.electionMechanism(s.year)}</P>
    <View style={st.row}><Btn t={t} small label={s.delegate ? 'Delegation ON' : 'Delegate routine matters'} onPress={() => { s.delegate = !s.delegate; bump(); }} /></View>
    {living.slice(0, 60).map((c) => <Card t={t} key={c.id}><P t={t}>{c.name}{c.cardinal ? ' · Cardinal' : ''}{c.office ? ' · ' + c.office : ''}</P><P t={t} muted>{c.role} · {E.regionName(db, c.region, s.year)} · age {c.age} · {c.traits.join(', ')} · loyalty {Math.round(c.loyalty)} · ambition {Math.round(c.ambition)} · {c.historicity}{c.generated ? ' (generated)' : ''}</P>
      <View style={st.wrap}>{!c.cardinal && s.year >= 1059 && <Btn t={t} small label="Create cardinal" onPress={() => { E.appointCardinal(s, c.id); bump(); }} />}{['Secretary of State', 'Prefect of Doctrine', 'Prefect for Evangelisation', 'Prefect of the Economy'].map((o) => <Btn key={o} t={t} small label={o} onPress={() => { E.appointOffice(s, c.id, o); toast(c.name + ' appointed'); bump(); }} />)}<Btn t={t} small label="Delegate to" onPress={() => { s.delegateTo = c.id; s.delegate = true; bump(); }} /></View></Card>)}
  </ScrollView>);
}

export function Correspondence({ db, s, t, bump, toast, open }: ScreenProps & { open: (uid: string) => void }) {
  return (<ScrollView contentContainerStyle={st.pad}><H t={t}>Correspondence</H>{s.pending.length === 0 && <P t={t} muted>No letters await you. Advance time when ready.</P>}
    {s.pending.map((p) => { const e = db.events.find((x) => x.id === p.eventId)!; return <Card t={t} key={p.uid}><P t={t}>{e.kind === 'crisis' ? '⚠ ' : ''}{E.renderText(db, s, p, e.title)}</P><P t={t} muted>{E.renderText(db, s, p, e.text)}</P><Btn t={t} small label="Open" onPress={() => open(p.uid)} /></Card>; })}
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
      <Text style={{ fontSize: 40, textAlign: 'center' }}>{e.kind === 'crisis' ? '⚔️' : e.kind === 'diplomatic' ? '🕊️' : e.kind === 'chain' ? '📜' : t.sci ? '🛰️' : '✉️'}</Text>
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
const st = StyleSheet.create({ pad: { padding: 12, paddingBottom: 120 }, row: { flexDirection: 'row', flexWrap: 'wrap' }, wrap: { flexDirection: 'row', flexWrap: 'wrap' } });
