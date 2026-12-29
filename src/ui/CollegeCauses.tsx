// Pontifex 1.5.0: College of Cardinals and causes of canonisation. Minimal cards that open a sheet.
import React, { useState } from 'react';
import { View, Text, Pressable, Linking } from 'react-native';
import { Card, Kicker, H, Body, Btn, Bar, Row, Sheet, Tag, useT } from './kit';
import type { PapalState } from '../papal/engine';
import * as COL from '../papal/college';
import * as CAU from '../papal/causes';

type Act = (fn: (g: PapalState) => string | null | void, ok?: string) => void;

export function CollegeCard({ s, act, full, onPay }: { s: PapalState; act: Act; full: boolean; onPay: (m: string) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [list, setList] = useState(false);
  const c = COL.ensureCollege(s);
  const counts = COL.leaningCounts(s);
  const lead = COL.leadingLeaning(s);
  const leaders = COL.LEANING_IDS.filter((l) => counts[l] === counts[lead] && counts[l] > 0);
  const voters = COL.electors(c).length;
  const wait = COL.consistoryWait(s);
  const begin = () => { if (!full) { onPay('The College of Cardinals is included in the Full Game Unlock.'); return; } setPick(null); setError(null); setOpen(true); };
  const status = COL.consistoryStatus(s, full);
  return <>
    <Card testID="college-card" onPress={begin}>
      <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
        <Kicker>College of Cardinals</Kicker>
        {!full ? <Tag label="Full Game" color={t.warn} /> : null}
      </Row>
      <Row>
        <View style={{ flex: 1 }}>
          <H size={18}>{leaders.length === 1 ? COL.LEANINGS[lead].label + 's lead the college' : leaders.length >= 4 || leaders.length === 0 ? 'The college has varied outlooks' : 'No single outlook leads the college'}</H>
          <Body sub style={{ fontSize: 14 }}>{voters} cardinal electors · {c.created} created by you. The cardinals you create shape the next conclave.</Body>
        </View>
        <Text style={{ color: t.accent, fontWeight: '800', marginLeft: 10 }}>›</Text>
      </Row>
    </Card>
    <Sheet visible={open && full} onClose={() => setOpen(false)} kicker="College of Cardinals" title="Who will choose the next Pope">
      <Body sub>Only cardinals under 80 vote in a conclave. Each tends to support a papabile of his own outlook, and loyal cardinals favour continuity with your pontificate.</Body>
      <View style={{ marginTop: 10 }}>
        {COL.LEANING_IDS.filter((l) => counts[l] > 0).map((l) => <View key={l} style={{ marginBottom: 6 }}>
          <Row style={{ justifyContent: 'space-between' }}><Body>{COL.LEANINGS[l].label}</Body><Text style={{ fontWeight: '800', color: t.text }}>{counts[l]}</Text></Row>
          <Bar value={voters ? (counts[l] / voters) * 100 : 0} />
        </View>)}
      </View>
      <Pressable testID="college-list-toggle" onPress={() => setList(!list)} style={{ minHeight: 44, justifyContent: 'center' }}><Body style={{ color: t.accent, fontWeight: '700' }}>{list ? 'Hide the cardinals' : 'See the cardinals'}</Body></Pressable>
      {list ? c.members.slice().sort((a, b) => a.age - b.age).map((m) => <Row key={m.id} style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
        <Body style={{ flex: 1, fontSize: 14 }}>{m.name} · {m.see}</Body>
        <Body sub style={{ fontSize: 13 }}>{COL.LEANINGS[m.leaning].label} · {m.age >= 80 ? 'over 80' : 'loyalty ' + Math.round(m.loyalty)}{m.by === s.popes.length ? ' · yours' : ''}</Body>
      </Row>) : null}
      <View style={{ height: 1, backgroundColor: t.border, marginVertical: 12 }} />
      <Kicker>Consistory</Kicker>
      {status && wait > 0 ? <Body sub>{status}</Body> : <Body sub>Create one cardinal from the bishops proposed. He will vote in future conclaves. Costs {COL.CONSISTORY_INFLUENCE} Influence, once a year.</Body>}
      {wait === 0 ? COL.consistoryCandidates(s).map((b) => <Pressable key={b.key} testID={'consistory-' + b.key} accessibilityRole="radio" accessibilityState={{ checked: pick === b.key }} onPress={() => { setPick(b.key); setError(null); }}
        style={{ borderWidth: pick === b.key ? 2 : 1, borderColor: pick === b.key ? t.accent : t.border, borderRadius: 10, padding: 12, marginTop: 8, minHeight: 48 }}>
        <Text style={{ color: t.text, fontWeight: '700', fontSize: 16 }}>{b.name}</Text>
        <Body sub style={{ fontSize: 13 }}>{b.see} · age {b.age} · {COL.LEANINGS[b.leaning].label}: {COL.LEANINGS[b.leaning].desc}</Body>
      </Pressable>) : null}
      {error ? <Body style={{ color: t.bad, marginTop: 8 }}>{error}</Body> : null}
      {wait === 0 ? <Btn testID="consistory-hold" label="Create this cardinal" disabled={pick === null || !!status} onPress={() => {
        if (pick === null) return;
        let err: string | null = null;
        act((g) => { err = COL.holdConsistory(g, pick, full); return err; }, 'A new cardinal has been created.');
        if (err) setError(err); else { setPick(null); }
      }} /> : null}
      {status && wait === 0 ? <Body sub style={{ marginTop: 6 }}>{status}</Body> : null}
    </Sheet>
  </>;
}

export function CausesCard({ s, act, full, onPay }: { s: PapalState; act: Act; full: boolean; onPay: (m: string) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const causes = s.causes ?? [];
  const active = CAU.openCauses(s).length;
  const saints = CAU.saintsFromCauses(s);
  const begin = () => { if (!full) { onPay('Causes of canonisation are included in the Full Game Unlock.'); return; } setError(null); setOpen(true); };
  const next = CAU.nextCandidate(s);
  const openStatus = CAU.openCauseStatus(s, full);
  const run = (fn: (g: PapalState) => string | null, ok: string) => { let err: string | null = null; act((g) => { err = fn(g); return err; }, ok); setError(err); };
  return <>
    <Card testID="causes-card" onPress={begin}>
      <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
        <Kicker>Causes of canonisation</Kicker>
        {!full ? <Tag label="Full Game" color={t.warn} /> : null}
      </Row>
      <Row>
        <View style={{ flex: 1 }}>
          <H size={18}>{causes.length ? active + ' under way · ' + saints + (saints === 1 ? ' saint' : ' saints') : 'Open a cause'}</H>
          <Body sub style={{ fontSize: 14 }}>{causes.length ? 'Servant of God, Venerable, Blessed, Saint: each cause takes years.' : 'Follow a holy life over the years, from Servant of God to sainthood.'}</Body>
        </View>
        <Text style={{ color: t.accent, fontWeight: '800', marginLeft: 10 }}>›</Text>
      </Row>
    </Card>
    <Sheet visible={open && full} onClose={() => setOpen(false)} kicker="Causes of canonisation" title="Servant of God to Saint">
      <Body sub>A cause begins in the diocese. If Rome recognises heroic virtue, or martyrdom, the person is declared Venerable. A miracle through their intercession is normally needed for beatification, though a martyr may be beatified without one. A further miracle after beatification is normally needed for canonisation.</Body>
      {causes.map((c) => {
        const idx = CAU.stageIndex(c);
        const finished = c.stage === 'saint' || c.stage === 'closed';
        const st = CAU.supportStatus(s, c, full);
        return <View key={c.id} testID={'cause-' + c.id} style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: t.border }}>
          <H size={17}>{c.name}</H>
          <Body sub style={{ fontSize: 13 }}>{c.place} · {c.kind === 'martyr' ? 'Martyr' : 'Confessor'} · {c.stage === 'closed' ? 'Closed' : CAU.stageTitle(c)}</Body>
          {c.stage !== 'closed' ? <View style={{ marginTop: 6 }}><Bar value={(idx / 4) * 100} /></View> : null}
          {c.stage === 'closed' ? <Body sub style={{ fontSize: 13 }}>{c.closedReason}</Body> : null}
          {!finished ? <Body sub style={{ fontSize: 13, marginTop: 4 }}>{c.asked ? 'A decision on this cause is waiting on your desk.' : c.pause ? 'Further study for about ' + c.pause + ' month' + (c.pause === 1 ? '' : 's') + '.' : 'Inquiry progress ' + Math.round(c.evidence) + '%.'}</Body> : null}
          {!finished ? <Btn testID={'cause-support-' + c.id} kind="secondary" label={'Help the inquiry · ' + CAU.SUPPORT_INFLUENCE + ' Influence'} disabled={!!st} onPress={() => run((g) => CAU.supportCause(g, c.id, full), 'The inquiry has been helped.')} /> : null}
          {!finished && st && !st.startsWith('Needs') ? <Body sub style={{ fontSize: 12 }}>{st}</Body> : null}
        </View>;
      })}
      {next ? <View style={{ marginTop: 14 }}>
        <Btn testID="cause-open" label={'Open the cause of ' + next.name + ' · ' + CAU.OPEN_INFLUENCE + ' Influence'} disabled={!!openStatus} onPress={() => run((g) => CAU.openCause(g, full), next.name + ' is now a Servant of God.')} />
        <Body sub style={{ fontSize: 13 }}>{next.place} · {next.life}.</Body>
        {openStatus && openStatus !== 'Needs ' + CAU.OPEN_INFLUENCE + ' Influence.' ? <Body sub style={{ fontSize: 12 }}>{openStatus}</Body> : null}
      </View> : null}
      {error ? <Body style={{ color: t.bad, marginTop: 8 }}>{error}</Body> : null}
      <View style={{ marginTop: 12 }}>{CAU.CAUSE_SOURCES.map((x) => <Pressable key={x.url} onPress={() => Linking.openURL(x.url)} style={{ minHeight: 40, justifyContent: 'center' }}><Body sub style={{ fontSize: 12, textDecorationLine: 'underline' }}>{x.title}</Body></Pressable>)}</View>
    </Sheet>
  </>;
}

/** The conclave at the end of a pontificate, decided by the college. */
export function ConclaveResult({ s }: { s: PapalState }) {
  const t = useT();
  const o = COL.runConclave(s);
  const w = o.candidates.find((x) => x.id === o.winner)!;
  return <Card testID="conclave-result">
    <Kicker>The conclave · {o.electors} cardinal electors</Kicker>
    <H size={20}>{w.name} is elected</H>
    <Body sub>{o.ballots.length} ballot{o.ballots.length === 1 ? '' : 's'} · {o.needed} votes needed for two thirds. White smoke rises from the Sistine Chapel.</Body>
    {o.candidates.slice().sort((a, b) => b.votes - a.votes).map((x) => <View key={x.id} testID={'papabile-' + x.id} style={{ marginTop: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}><Body style={{ flex: 1, fontWeight: x.id === w.id ? '800' : '500' }}>{x.name}{x.id === w.id ? ' · elected' : ''}</Body><Text style={{ fontWeight: '800', color: t.text }}>{x.votes}</Text></Row>
      <Body sub style={{ fontSize: 12 }}>{COL.LEANINGS[x.leaning].label} · loyalty {Math.round(x.loyalty)}{x.by === s.popes.length ? ' · created by you' : ''}</Body>
      <Bar value={o.electors ? (x.votes / o.electors) * 100 : 0} />
    </View>)}
  </Card>;
}
