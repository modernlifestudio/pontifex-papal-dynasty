// Pontifex 1.2.0 screens for Daily Audience, the Audience Archive and Conclave party mode.
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView, Share } from 'react-native';
import { Card, Kicker, H, Body, Btn, Row, useT } from './kit';
import * as A from '../papal/audience';
import * as CP from '../papal/conclaveParty';

function deviceLocale(): A.AudienceLocale {
  try { return A.audienceLocale(Intl.DateTimeFormat().resolvedOptions().locale); } catch { return 'en-GB'; }
}

export function DailyAudienceScreen(p: {
  state: A.AudienceState;
  archiveOwned: boolean;
  archivePrice: string | null;
  onAnswer: (day: string, choice: number) => void;
  onBuyArchive: () => void;
  onRestore: () => void;
  onClose: () => void;
}) {
  const t = useT();
  const locale = deviceLocale();
  const s = A.audienceStrings(locale);
  const today = A.utcDay();
  const [day, setDay] = useState(today);
  const [showArchive, setShowArchive] = useState(false);
  const dilemma = A.dilemmaForDay(day);
  const answer = p.state.answers[day];
  const streak = A.currentStreak(p.state, today);
  const L = (x: string) => A.localiseText(x, locale);

  const share = async () => {
    if (!answer) return;
    try { await Share.share({ message: A.audienceShareText(day, answer.score, streak, locale) }); } catch { /* sharing unavailable */ }
  };

  if (showArchive) {
    const days = A.archiveDays(today);
    return <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Kicker>{s.archive}</Kicker>
      <H size={26}>{s.archive}</H>
      <Body sub>{s.archiveIntro}</Body>
      {!p.archiveOwned ? <>
        <Btn testID="buy-archive" label={s.unlockArchive + ' · ' + (p.archivePrice ?? A.AUDIENCE_ARCHIVE_FALLBACK_PRICE)} onPress={p.onBuyArchive} />
        <Btn testID="restore-archive" label={s.restore} kind="secondary" onPress={p.onRestore} />
      </> : null}
      {days.length === 0 ? <Body sub style={{ marginTop: 12 }}>Past audiences will appear here from tomorrow.</Body> : null}
      {days.map((d) => {
        const a = p.state.answers[d];
        const locked = !p.archiveOwned;
        return <Pressable key={d} testID={'archive-' + d} disabled={locked} onPress={() => { setDay(d); setShowArchive(false); }} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.border, opacity: locked ? 0.55 : 1 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Body style={{ fontWeight: '700' }}>{A.formatDay(d, locale)}</Body>
            <Body sub>{locked ? 'Locked' : a ? a.score + '/100' : 'Play'}</Body>
          </Row>
        </Pressable>;
      })}
      <Btn label={s.back} kind="secondary" onPress={() => setShowArchive(false)} />
    </ScrollView>;
  }

  return <ScrollView testID="daily-audience" contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
    <Kicker>{day === today ? s.dailyAudience : s.archive + ' · ' + A.formatDay(day, locale)}</Kicker>
    <H size={26}>{L(dilemma.title)}</H>
    <Body sub>{s.subtitle}</Body>
    <Row style={{ marginTop: 8, marginBottom: 8 }}>
      <Body style={{ fontWeight: '700', marginRight: 16 }}>{s.streak} {streak}</Body>
      <Body sub>{s.best} {p.state.bestStreak}</Body>
    </Row>
    <Card>
      <Kicker>{dilemma.era}</Kicker>
      <Body>{L(dilemma.text)}</Body>
    </Card>
    {dilemma.choices.map((c, i) => {
      const chosen = answer?.choice === i;
      return <Pressable key={c.label} testID={'audience-choice-' + i} disabled={!!answer} onPress={() => p.onAnswer(day, i)}
        style={{ marginTop: 10, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: chosen ? t.accent : t.border, backgroundColor: chosen ? t.pill : t.card }}>
        <Body style={{ fontWeight: '700' }}>{L(c.label)}</Body>
        {answer && chosen ? <Body sub style={{ marginTop: 6 }}>{L(c.outcome)}</Body> : null}
      </Pressable>;
    })}
    {answer ? <Card style={{ marginTop: 14 }}>
      <H size={20}>{s.score} {answer.score}/100</H>
      {day === today ? <Body sub>{s.todayDone} {s.comeBack}</Body> : null}
      <Btn testID="audience-share" label={s.share} onPress={share} />
    </Card> : null}
    <Btn testID="open-archive" label={s.archive} kind="secondary" onPress={() => setShowArchive(true)} />
    {day !== today ? <Btn label="Today’s audience" kind="secondary" onPress={() => setDay(today)} /> : null}
    <Btn testID="audience-close" label={s.close} kind="secondary" onPress={p.onClose} />
  </ScrollView>;
}

type PartyPhase = 'setup' | 'handoff' | 'vote' | 'reveal' | 'done';

export function ConclavePartyScreen({ onClose }: { onClose: () => void }) {
  const t = useT();
  const [players, setPlayers] = useState(4);
  const [phase, setPhase] = useState<PartyPhase>('setup');
  const [voter, setVoter] = useState(0);
  const [votes, setVotes] = useState<string[]>([]);
  const [round, setRound] = useState(1);
  const [result, setResult] = useState<CP.PartyResult | null>(null);

  const start = () => { setVotes([]); setVoter(0); setRound(1); setResult(null); setPhase('handoff'); };
  const cast = (cardinal: string) => {
    const next = [...votes, cardinal];
    setVotes(next);
    if (next.length >= players) {
      setResult(CP.tallyVotes(next, players));
      setPhase('reveal');
    } else {
      setVoter(next.length);
      setPhase('handoff');
    }
  };
  const nextRound = () => {
    if (result?.winner || round >= CP.PARTY_MAX_ROUNDS) { setPhase('done'); return; }
    setVotes([]); setVoter(0); setRound(round + 1); setResult(null); setPhase('handoff');
  };

  const smokeColour = result?.smoke === 'white' ? '#F4F1EA' : '#2B2B2B';

  return <ScrollView testID="conclave-party" contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
    <Kicker>Free · pass one phone</Kicker>
    <H size={26}>Conclave party</H>
    {phase === 'setup' ? <>
      <Body sub>Three to eight players. Each round, everyone secretly votes for a cardinal. A two-thirds majority elects the pope.</Body>
      <Row style={{ justifyContent: 'center', marginVertical: 16 }}>
        <Btn small kind="secondary" testID="party-minus" label="−" onPress={() => setPlayers(CP.clampPlayers(players - 1))} />
        <Text testID="party-count" style={{ fontSize: 28, fontWeight: '800', color: t.text, marginHorizontal: 22 }}>{players}</Text>
        <Btn small kind="secondary" testID="party-plus" label="+" onPress={() => setPlayers(CP.clampPlayers(players + 1))} />
      </Row>
      <Body sub style={{ textAlign: 'center' }}>{players} players · {CP.votesNeeded(players)} votes needed</Body>
      <Btn testID="party-start" label="Begin the conclave" onPress={start} />
    </> : null}
    {phase === 'handoff' ? <Card>
      <Kicker>{'Round ' + round}</Kicker>
      <H size={22}>{'Pass the phone to player ' + (voter + 1)}</H>
      <Body sub>Keep the screen hidden from the other players.</Body>
      <Btn testID="party-ready" label="I am ready to vote" onPress={() => setPhase('vote')} />
    </Card> : null}
    {phase === 'vote' ? <>
      <Kicker>{'Player ' + (voter + 1) + ' · secret vote'}</Kicker>
      <Body sub>Choose one cardinal.</Body>
      {CP.PARTY_CARDINALS.map((c) => <Pressable key={c.id} testID={'vote-' + c.id} onPress={() => cast(c.id)} style={{ marginTop: 10, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: t.border, backgroundColor: t.card }}>
        <Body style={{ fontWeight: '700' }}>{c.name}</Body>
        <Body sub>{c.see}</Body>
      </Pressable>)}
    </> : null}
    {phase === 'reveal' && result ? <Card>
      <View testID={'smoke-' + result.smoke} style={{ alignSelf: 'center', width: 88, height: 88, borderRadius: 44, backgroundColor: smokeColour, borderWidth: 1, borderColor: t.border, marginVertical: 8 }} />
      <H size={22}>{result.smoke === 'white' ? 'White smoke' : 'Black smoke'}</H>
      <Body>{result.winner ? CP.cardinalName(result.winner) + ' is elected pope.' : 'No cardinal has two thirds of the votes. The conclave continues.'}</Body>
      <Body sub style={{ marginTop: 6 }}>{CP.PARTY_CARDINALS.map((c) => c.name.replace('Cardinal ', '') + ' ' + result.counts[c.id]).join(' · ')}</Body>
      <Btn testID="party-next" label={result.winner || round >= CP.PARTY_MAX_ROUNDS ? 'See the result' : 'Next round'} onPress={nextRound} />
    </Card> : null}
    {phase === 'done' ? <Card>
      <H size={22}>{result?.winner ? 'Habemus Papam' : 'The conclave ends without a pope'}</H>
      <Body>{result?.winner ? CP.cardinalName(result.winner) + ' has been elected.' : 'No two-thirds majority was reached.'}</Body>
      <Btn testID="party-again" label="Play again" onPress={() => setPhase('setup')} />
    </Card> : null}
    <Btn testID="party-close" label="Close" kind="secondary" onPress={onClose} />
  </ScrollView>;
}
