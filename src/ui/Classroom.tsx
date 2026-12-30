// Pontifex 1.5.1 Classroom mode screen for teachers and catechists.
// While this screen is open the app shows no purchases, store sheets, cross-links or web links.
import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, Share, TextInput, BackHandler } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Card, Kicker, H, Body, Btn, Row, Tag, useT } from './kit';
import * as CL from '../papal/classroom';

type View_ = { name: 'home' } | { name: 'intro'; scenario: string } | { name: 'play'; scenario: string; index: number } | { name: 'summary' };

export function ClassroomScreen({ onClose }: { onClose: () => void }) {
  const t = useT();
  const [state, setState] = useState<CL.ClassroomState>(CL.emptyClassroom());
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View_>({ name: 'home' });
  const [confirmReset, setConfirmReset] = useState<string | null>(null);

  useEffect(() => { AsyncStorage.getItem(CL.CLASSROOM_KEY).then((raw) => setState(CL.deserialiseClassroom(raw))).catch(() => undefined).then(() => setReady(true)); }, []);
  const update = (next: CL.ClassroomState) => { setState(next); AsyncStorage.setItem(CL.CLASSROOM_KEY, JSON.stringify(next)).catch(() => undefined); };

  const back = () => {
    if (view.name === 'play') { const sc = CL.scenarioById(view.scenario)!; if (view.index > 0) setView({ name: 'play', scenario: view.scenario, index: view.index - 1 }); else setView({ name: 'intro', scenario: view.scenario }); }
    else if (view.name === 'intro' || view.name === 'summary') setView({ name: 'home' });
    else onClose();
  };
  useEffect(() => { const sub = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; }); return () => sub.remove(); });

  const share = async () => { try { await Share.share({ title: 'Pontifex Classroom summary', message: CL.summaryText(state, { links: true }) }); } catch { /* the teacher closed the share sheet */ } };

  if (!ready) return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  const answered = CL.totalAnswered(state);

  const header = (kicker: string, title: string) => <Row style={{ paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.border, backgroundColor: t.head }}>
    <Pressable testID="classroom-back" accessibilityRole="button" accessibilityLabel={view.name === 'home' ? 'Leave Classroom mode' : 'Back'} onPress={back} style={{ minWidth: 44, minHeight: 44, justifyContent: 'center' }}><Text style={{ color: t.accent, fontSize: 16, fontWeight: '700' }}>‹ Back</Text></Pressable>
    <View style={{ flex: 1, alignItems: 'center' }}><Text maxFontSizeMultiplier={1.3} style={{ fontSize: 11, letterSpacing: 1.3, fontWeight: '700', color: t.gold }}>CLASSROOM MODE</Text><Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={{ fontFamily: 'Georgia', fontSize: 17, fontWeight: '700', color: t.text }}>{title}</Text></View>
    <View style={{ minWidth: 44 }} />
  </Row>;

  let body: React.ReactNode = null; let title = 'For teachers and catechists';

  if (view.name === 'home') {
    body = <>
      <Card testID="classroom-intro"><Kicker>Classroom mode</Kicker><H>Church history and governance, as a class</H>
        <Body sub>Short scenarios for discussion. After each decision the class sees what followed, questions to talk about and a short note from Church teaching. No purchases or links are shown in Classroom mode.</Body></Card>
      <Card><Kicker>Class name (optional)</Kicker>
        <TextInput testID="classroom-class-name" value={state.className} onChangeText={(x) => update(CL.setClassName(state, x))} placeholder="For example, Year 8 St Mary\'s" placeholderTextColor={t.sub} maxLength={40}
          style={{ borderWidth: 1, borderColor: t.border, borderRadius: 10, paddingHorizontal: 12, minHeight: 46, fontSize: 15, color: t.text, backgroundColor: t.bg }} /></Card>
      {CL.SCENARIOS.map((sc, n) => { const p = CL.scenarioProgress(state, sc); return <Card key={sc.id} testID={'classroom-scenario-' + sc.id} onPress={() => setView({ name: 'intro', scenario: sc.id })}>
        <Row style={{ justifyContent: 'space-between' }}><Kicker>{'Scenario ' + (n + 1) + ' · ' + sc.topic}</Kicker>{p.complete ? <Tag label="Complete" color={t.good} /> : p.answered ? <Tag label={p.answered + ' of ' + p.total} color={t.gold} /> : null}</Row>
        <H size={19}>{sc.title}</H><Body sub>{sc.summary}</Body>
        <Body style={{ marginTop: 8, color: t.accent, fontWeight: '700' }}>{p.complete ? 'Review choices ›' : p.answered ? 'Continue ›' : 'Start ›'}</Body>
      </Card>; })}
      <Btn testID="classroom-summary" label={'Class summary' + (answered ? ' · ' + answered + ' of ' + CL.totalDecisions() : '')} kind="secondary" onPress={() => setView({ name: 'summary' })} />
      <Btn testID="classroom-leave" label="Leave Classroom mode" kind="ghost" onPress={onClose} />
    </>;
  } else if (view.name === 'intro') {
    const sc = CL.scenarioById(view.scenario)!; const p = CL.scenarioProgress(state, sc); title = sc.title;
    body = <>
      <Card><Kicker>{sc.topic + ' · ' + sc.era}</Kicker><H>{sc.title}</H><Body>{sc.summary}</Body>
        <Body sub style={{ marginTop: 8 }}>{sc.decisions.length + ' decisions. Read each situation aloud, let the class discuss and decide together, then reveal what followed.'}</Body></Card>
      {sc.decisions.map((d, i) => { const c = CL.chosenChoice(state, d); return <Card key={d.id} testID={'classroom-decision-' + d.id} onPress={() => setView({ name: 'play', scenario: sc.id, index: i })}>
        <Kicker>{'Decision ' + (i + 1)}</Kicker><Body style={{ fontWeight: '700' }}>{d.title}</Body>{c ? <Body sub style={{ marginTop: 4 }}>{'Class choice: ' + CL.choiceLetter(d, c.id) + '. ' + c.label}</Body> : null}</Card>; })}
      <Btn testID="classroom-begin" label={p.complete ? 'Review from the start' : p.answered ? 'Continue' : 'Begin scenario'} onPress={() => setView({ name: 'play', scenario: sc.id, index: p.complete ? 0 : CL.resumeIndex(state, sc) })} />
      {p.answered ? (confirmReset === sc.id ? <Card><Body>Clear this class\'s choices for this scenario?</Body><Btn testID="classroom-reset-yes" label="Yes, clear choices" onPress={() => { update(CL.resetScenario(state, sc.id)); setConfirmReset(null); }} /><Btn kind="ghost" label="Cancel" onPress={() => setConfirmReset(null)} /></Card>
        : <Btn testID="classroom-reset" label="Clear choices for this scenario" kind="ghost" onPress={() => setConfirmReset(sc.id)} />) : null}
    </>;
  } else if (view.name === 'play') {
    const sc = CL.scenarioById(view.scenario)!; const d = sc.decisions[view.index]; const chosen = CL.chosenChoice(state, d); title = sc.title;
    const last = view.index === sc.decisions.length - 1;
    body = <>
      <Kicker>{'Decision ' + (view.index + 1) + ' of ' + sc.decisions.length}</Kicker>
      <H>{d.title}</H>
      <Card testID="classroom-situation"><Body>{d.situation}</Body></Card>
      {d.choices.map((c, i) => { const picked = chosen?.id === c.id; return <Pressable key={c.id} testID={'classroom-choice-' + c.id} accessibilityRole="button" accessibilityState={{ selected: picked }} disabled={!!chosen}
        onPress={() => update(CL.choose(state, d.id, c.id))}
        style={({ pressed }) => ({ backgroundColor: picked ? t.pill : t.card, borderRadius: 10, borderWidth: picked ? 2 : 1, borderColor: picked ? t.accent : t.border, padding: 14, marginBottom: 10, minHeight: 50, opacity: pressed ? 0.85 : 1 })}>
        <Row style={{ alignItems: 'flex-start' }}><Text style={{ fontWeight: '800', color: t.gold, fontSize: 16, width: 24 }}>{'ABC'[i]}</Text><Body style={{ flex: 1 }}>{c.label}</Body></Row>
      </Pressable>; })}
      {chosen ? <View testID="classroom-after">
        <Card><Kicker>What followed</Kicker><Body>{chosen.outcome}</Body></Card>
        <Card testID="classroom-prompts"><Kicker>Discuss</Kicker>{d.prompts.map((q) => <Body key={q} style={{ marginBottom: 6 }}>{'• ' + q}</Body>)}</Card>
        <Card testID="classroom-teaching"><Kicker>From Church teaching</Kicker><Body>{d.teaching}</Body>
          <Body style={{ marginTop: 10, fontStyle: 'italic' }}>{'“' + d.quote + '”'}</Body>
          <Body sub style={{ marginTop: 4, fontSize: 13 }}>{'Source: ' + [d.source, ...(d.alsoSources ?? [])].map((id) => CL.SOURCES[id].label).join('; ')}</Body></Card>
        <Btn testID="classroom-change" label="Let the class choose again" kind="ghost" onPress={() => { const choices = { ...state.choices }; delete choices[d.id]; update({ ...state, choices }); }} />
        {last ? <Btn testID="classroom-finish" label="Finish scenario" onPress={() => setView({ name: 'intro', scenario: sc.id })} />
          : <Btn testID="classroom-next" label="Next decision" onPress={() => setView({ name: 'play', scenario: sc.id, index: view.index + 1 })} />}
        {last ? <Btn testID="classroom-to-summary" label="See class summary" kind="secondary" onPress={() => setView({ name: 'summary' })} /> : null}
      </View> : <Body sub style={{ textAlign: 'center', marginTop: 6 }}>Choose together as a class.</Body>}
    </>;
  } else {
    title = 'Class summary';
    const sources = CL.usedSources(state);
    body = <>
      <Card testID="classroom-summary-card"><Kicker>{state.className.trim() ? 'Class: ' + state.className.trim() : 'Our class'}</Kicker><H>Summary of our choices</H>
        <Body sub>{answered + ' of ' + CL.totalDecisions() + ' decisions made'}</Body></Card>
      {answered === 0 ? <Card><Body sub>No decisions yet. Start a scenario and the class\'s choices will appear here.</Body></Card> : null}
      {CL.SCENARIOS.map((sc) => { const p = CL.scenarioProgress(state, sc); if (!p.answered) return null; return <Card key={sc.id} testID={'classroom-summary-' + sc.id}>
        <Kicker>{sc.era}</Kicker><H size={18}>{sc.title}</H>
        {sc.decisions.map((d, i) => { const c = CL.chosenChoice(state, d); return <View key={d.id} style={{ marginTop: 8 }}><Body style={{ fontWeight: '700' }}>{(i + 1) + '. ' + d.title}</Body><Body sub>{c ? CL.choiceLetter(d, c.id) + '. ' + c.label : 'Not yet decided'}</Body></View>; })}
      </Card>; })}
      {sources.length ? <Card testID="classroom-sources"><Kicker>Sources</Kicker>{sources.map((s) => <Body sub key={s.label} style={{ marginBottom: 4 }}>{'• ' + s.label}</Body>)}
        <Body sub style={{ marginTop: 6, fontSize: 12 }}>Web addresses for these sources are included in the shared copy for the teacher.</Body></Card> : null}
      {answered ? <Btn testID="classroom-share" label="Share or print summary" onPress={share} /> : null}
      <Body sub style={{ fontSize: 12, textAlign: 'center', marginTop: 8 }}>On the share sheet, choose Print to print the summary.</Body>
      <Btn label="Back to scenarios" kind="secondary" onPress={() => setView({ name: 'home' })} />
    </>;
  }

  return <View style={{ flex: 1, backgroundColor: t.bg }} testID="classroom-screen">
    {header('Classroom mode', title)}
    <ScrollView key={view.name + ('scenario' in view ? view.scenario : '') + ('index' in view ? view.index : '')} contentContainerStyle={{ padding: 16, paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' }}>{body}</ScrollView>
  </View>;
}
