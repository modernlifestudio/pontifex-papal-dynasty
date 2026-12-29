// Pontifex 1.4.0: founding and guiding a religious order.
import React, { useState } from 'react';
import { View, Text, Pressable, TextInput, Linking, Keyboard } from 'react-native';
import { Card, Kicker, H, Body, Btn, Bar, Row, Seg, Sheet, Tag, useT } from './kit';
import { KPI_INFO, GROUP_INFO, type PapalState, type CharismId, type PatronId, type OrderSupport } from '../papal/engine';
import * as O from '../papal/orders';

type Act = (fn: (g: PapalState) => string | null | void, ok?: string) => void;

export function ReligiousOrderCard({ s, act, full, onPay }: { s: PapalState; act: Act; full: boolean; onPay: (m: string) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [charism, setCharism] = useState<CharismId | null>(null);
  const [name, setName] = useState('');
  const [patron, setPatron] = useState<PatronId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState(false);
  const o = s.order;
  const close = () => { Keyboard.dismiss(); setOpen(false); setError(null); setDetails(false); };
  const begin = () => {
    if (!full) { onPay('Founding a religious order is included in the Full Game Unlock.'); return; }
    setError(null);
    if (!o) { setStep(0); setCharism(null); setName(''); setPatron(null); }
    setOpen(true);
  };

  const stage = O.orderStage(s);
  const next = O.ORDER_STAGES[stage + 1];
  const fx = O.orderMonthlyFx(s);
  const cost = Math.abs(fx.k?.treasury ?? 0);
  const wait = o?.lastErrand !== undefined ? Math.max(0, O.VOCATION_COOLDOWN - (s.turn - o.lastErrand)) : 0;
  const run = (fn: (g: PapalState) => string | null, ok?: string) => {
    setError(null);
    act((g) => { const err = fn(g); if (err) setError(err); return err; }, ok);
  };
  const choice = (id: string, selected: boolean, title: string, body: string, onPress: () => void) =>
    <Pressable key={id} testID={'order-' + id} accessibilityRole="radio" accessibilityState={{ checked: selected }} accessibilityLabel={title}
      onPress={() => { setError(null); onPress(); }}
      style={{ borderWidth: selected ? 2 : 1, borderColor: selected ? t.accent : t.border, backgroundColor: t.card, borderRadius: 10, padding: selected ? 11 : 12, marginBottom: 8, minHeight: 48 }}>
      <Text style={{ color: t.text, fontWeight: '700', fontSize: 16 }}>{title}</Text>
      <Body sub style={{ fontSize: 13, lineHeight: 18 }}>{body}</Body>
    </Pressable>;

  const forward = () => {
    setError(null);
    if (step === 0) {
      if (!charism) { setError('Choose a charism.'); return; }
      if (!name) setName(O.CHARISMS[charism].suggested);
      setStep(1);
    } else {
      const n = O.cleanOrderName(name);
      if (n.length < 3) { setError('Give the order a name of at least 3 characters.'); return; }
      if (Array.from(n).length > O.ORDER_NAME_MAX) { setError('Keep the order’s name to ' + O.ORDER_NAME_MAX + ' characters.'); return; }
      setName(n); Keyboard.dismiss(); setStep(2);
    }
  };

  return <>
    <Card testID="religious-order" onPress={begin}>
      <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
        <Kicker>{o ? O.ORDER_STAGES[stage].title : 'Religious order'}</Kicker>
        {!full ? <Tag label="Full Game" color={t.warn} /> : null}
      </Row>
      <Row>
        <View style={{ flex: 1 }}>
          <H size={18}>{o ? o.name : 'Found a religious order'}</H>
          <Body sub style={{ fontSize: 14 }}>
            {o ? O.CHARISMS[o.charism].title + ' · ' + o.members + ' members · ' + o.houses + (o.houses === 1 ? ' house' : ' houses')
              : 'Choose a charism, a name and a patron for a community that will grow and serve the Church.'}
          </Body>
        </View>
        <Text style={{ color: t.accent, fontWeight: '800', marginLeft: 10 }}>›</Text>
      </Row>
    </Card>

    <Sheet visible={open && full} onClose={close} kicker="Religious order"
      title={o ? o.name : ['1 of 3 · Choose a charism', '2 of 3 · Name your order', '3 of 3 · Choose a patron'][step]}>
      {!o ? <View testID="order-founding">
        {step === 0 ? <>
          <Body sub style={{ marginBottom: 14 }}>A religious order lives by the Gospel through prayer, common life and the vows of chastity, poverty and obedience. Its charism is the particular gift it brings to the Church.</Body>
          {O.CHARISM_IDS.map((id) => {
            const c = O.CHARISMS[id];
            return choice('charism-' + id, charism === id, c.title,
              c.description + ' Strengthens ' + KPI_INFO[c.kpi].label + ' and ' + KPI_INFO[c.extra].label + '.',
              () => setCharism(id));
          })}
        </> : null}
        {step === 1 ? <>
          <Body sub style={{ marginBottom: 10 }}>Use the suggested name or give the order a name of your own. The name cannot be changed after founding.</Body>
          <TextInput testID="order-name" accessibilityLabel="Name of the religious order" value={name}
            onChangeText={(v) => { setName(v); setError(null); }} maxLength={O.ORDER_NAME_MAX}
            autoCapitalize="words" autoCorrect={false} returnKeyType="next" onSubmitEditing={forward}
            placeholder="Name of the order" placeholderTextColor={t.sub}
            style={{ borderWidth: 1, borderColor: t.border, backgroundColor: t.card, color: t.text, borderRadius: 10, paddingHorizontal: 12, minHeight: 48, fontSize: 17, marginBottom: 12 }} />
        </> : null}
        {step === 2 && charism ? <>
          <Body sub style={{ marginBottom: 12 }}>{name} · {O.CHARISMS[charism].title}. The community will seek the prayers and follow the example of its patron.</Body>
          {O.PATRON_IDS.map((id) => choice('patron-' + id, patron === id, O.PATRONS[id].name, O.PATRONS[id].bonus + '.', () => setPatron(id)))}
          <Body sub style={{ fontSize: 13, marginTop: 6 }}>The order begins with 12 members in one house and continues under your successors.</Body>
        </> : null}
        {error ? <Text testID="order-error" accessibilityRole="alert" style={{ color: t.bad, marginTop: 8 }}>{error}</Text> : null}
        <View style={{ marginTop: 8 }}>
          {step < 2 ? <Btn testID="order-next" label="Continue" disabled={step === 0 && !charism} onPress={forward} />
            : <Btn testID="order-found" label="Found the order" disabled={!charism || !patron} onPress={() => {
              if (!charism || !patron) return;
              act((g) => { g.free = !full; const err = O.foundOrder(g, { name, charism, patron }, full); if (err) setError(err); return err; }, 'Religious order founded');
            }} />}
          {step > 0 ? <Btn testID="order-back" kind="ghost" label="Back" onPress={() => {
            if (step === 1 && charism && name === O.CHARISMS[charism].suggested) setName('');
            setError(null); setStep(step - 1);
          }} /> : null}
        </View>
      </View> : <View testID="order-detail">
        <Kicker>{O.ORDER_STAGES[stage].title} · {O.CHARISMS[o.charism].title}</Kicker>
        <Body>Founded by Pope {o.founder} in {o.foundedYear} under the patronage of {O.PATRONS[o.patron].name}.</Body>
        <View style={{ marginTop: 14, marginBottom: 18 }}>
          <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
            <Body style={{ fontWeight: '700' }}>{o.members} members</Body>
            <Body sub>{o.houses} {o.houses === 1 ? 'house' : 'houses'}</Body>
          </Row>
          <Bar value={o.members} max={next ? next.members : O.ORDER_MAX_MEMBERS} color={t.gold} />
          <Body sub style={{ fontSize: 13, marginTop: 6 }}>{next ? next.title + ' at ' + next.members + ' members.' : 'The order has reached its largest size in this game.'}</Body>
        </View>

        <Kicker>Monthly support</Kicker>
        <Seg<OrderSupport> prefix="order-support-" value={o.support}
          items={(Object.keys(O.ORDER_SUPPORT) as OrderSupport[]).map((id) => [id, O.ORDER_SUPPORT[id].title] as [OrderSupport, string])}
          onChange={(v) => run((g) => O.setOrderSupport(g, v, full))} />
        <Body sub style={{ fontSize: 13 }}>€{cost.toFixed(2)}m a month · {O.ORDER_SUPPORT[o.support].growth + O.PATRONS[o.patron].growth} new members a month, with one more when Faith is 65 or above.</Body>
        <View style={{ height: 8 }} />
        <Body>Each month: {Object.entries(fx.k ?? {}).filter(([k]) => k !== 'treasury').map(([k, v]) => KPI_INFO[k as keyof typeof KPI_INFO].short + ' +' + Number(v).toFixed(2)).join(' · ')}.</Body>

        <Btn testID="order-invite" label={wait ? 'Invite vocations in ' + wait + ' month' + (wait === 1 ? '' : 's') : 'Invite vocations · ' + O.VOCATION_INFLUENCE + ' Influence'}
          disabled={!!s.ended || wait > 0 || s.influence < O.VOCATION_INFLUENCE || o.members >= O.ORDER_MAX_MEMBERS}
          onPress={() => run((g) => O.inviteVocations(g, full), 'Ten new members joined ' + o.name)} />
        <Body sub style={{ fontSize: 13, marginTop: 6 }}>Invite the faithful to pray and discern a vocation. Brings 10 new members.</Body>
        {error ? <Text testID="order-error" accessibilityRole="alert" style={{ color: t.bad, marginTop: 8 }}>{error}</Text> : null}

        <Btn testID="order-about" kind="ghost" label={details ? 'Hide details' : 'How the order serves the Church'} onPress={() => setDetails(!details)} />
        {details ? <View style={{ marginTop: 10 }}>
          <Body sub>The order is devoted to {O.CHARISMS[o.charism].work}. It also increases {GROUP_INFO[O.CHARISMS[o.charism].group].label} approval each month.{o.charism === 'missions' ? ' It strengthens the Church in the region where it is weakest.' : ''}</Body>
          <Body sub style={{ marginTop: 8 }}>Its members reduce losses to {KPI_INFO[O.CHARISMS[o.charism].kpi].label} and {KPI_INFO[O.CHARISMS[o.charism].extra].label} in other matters. The order brings its own decisions to the Papal Desk.</Body>
          <Body sub style={{ marginTop: 8 }}>From 40 members, the order can help the Church once in each pontificate if Faith or Unity falls to 8 or below. It adds {O.orderLegacy(s)} to your legacy score now, rising to 15 as it flourishes, and is remembered when your pontificate ends.</Body>
        </View> : null}
      </View>}
      <View style={{ marginTop: 18 }}>
        {O.ORDER_SOURCES.map((src) => <Pressable key={src.url} accessibilityRole="link" onPress={() => { Linking.openURL(src.url).catch(() => undefined); }} style={{ minHeight: 36, justifyContent: 'center' }}>
          <Text style={{ color: t.sub, fontSize: 13, textDecorationLine: 'underline' }}>{src.label}</Text>
        </Pressable>)}
      </View>
      {o ? <Btn testID="order-done" kind="secondary" label="Done" onPress={close} /> : null}
    </Sheet>
  </>;
}
