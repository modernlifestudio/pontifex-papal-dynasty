import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, Modal, Linking } from 'react-native';
import * as E from '../engine';
import type { GameState } from '../engine/types';
import type { Theme } from './theme';
import { Icon } from './icons';
import { Btn, H, P, Card, Seg, type ScreenProps } from './screens';

const TIER_COLOUR: Record<E.AchTier, string> = { bronze: '#A0522D', silver: '#8A8F98', gold: '#C9A227', platinum: '#5FA8C8' };

export function Paywall({ t, visible, reason, price, busy, onBuy, onRestore, onClose }: { t: Theme; visible: boolean; reason?: string; price?: string; busy?: boolean; onBuy: () => void; onRestore: () => void; onClose: () => void }) {
  return (<Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
      <View style={{ backgroundColor: t.panel, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 34, borderTopWidth: 1, borderColor: t.gilt }}><View style={{ alignSelf: 'center', width: 56, height: 56, borderRadius: 28, backgroundColor: t.gilt, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}><Icon name="key" size={28} color="#FFF8EA" /></View>
        <Text accessibilityRole="header" style={{ fontFamily: t.font, fontSize: 26, fontWeight: '900', color: t.ink, textAlign: 'center', marginBottom: 8 }}>Unlock the Full Game</Text>
        {reason ? <P t={t} muted>{reason}</P> : null}
        {E.FULL_GAME_FEATURES.map((f) => <View key={f} style={{ flexDirection: 'row', alignItems: 'flex-start', marginVertical: 3 }}><View style={{ marginTop: 3, marginRight: 8 }}><Icon name="check" size={16} color="#1F6B3A" /></View><Text style={{ flex: 1, color: t.ink, fontSize: 15, lineHeight: 21 }}>{f}</Text></View>)}<View style={{ height: 10 }} />
        <Btn t={t} block disabled={busy} label={busy ? 'Contacting the App Store…' : 'Unlock Full Game' + (price ? ' · ' + price : '')} onPress={onBuy} />
        <Btn t={t} block small variant="secondary" label="Restore Purchases" onPress={onRestore} /><Btn t={t} block small variant="secondary" label="Not now" onPress={onClose} />
        <Text style={{ color: t.muted, fontSize: 13, lineHeight: 18, textAlign: 'center', marginTop: 6 }}>{'One-time purchase' + (price ? ' of ' + price : '') + ', charged to your Apple ID by the App Store. No ads, no subscriptions. Restores on every device signed in to your Apple ID.'}</Text><View style={{ flexDirection: 'row', justifyContent: 'center' }}><Text accessibilityRole="link" onPress={() => Linking.openURL('https://modernlife.studio/privacy-policy/')} style={{ color: t.accent, padding: 10, textDecorationLine: 'underline' }}>Privacy Policy</Text><Text accessibilityRole="link" onPress={() => Linking.openURL('https://www.apple.com/legal/internet-services/itunes/dev/stdeula/')} style={{ color: t.accent, padding: 10, textDecorationLine: 'underline' }}>Terms of Use</Text></View>
      </View></View></Modal>);
}

export function AchievementBanner({ t, names }: { t: Theme; names: string[] }) {
  if (!names.length) return null;
  return (<View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', bottom: 150, left: 16, right: 16, backgroundColor: '#15110E', borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, elevation: 8 }}>
    <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: t.gilt, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}><Icon name="trophy" size={22} color="#15110E" /></View><View style={{ flex: 1 }}><Text style={{ color: t.gilt, fontWeight: '800', fontSize: 12, letterSpacing: 1 }}>ACHIEVEMENT UNLOCKED</Text><Text style={{ color: '#FFF8EA', fontSize: 16, fontWeight: '700' }} numberOfLines={2}>{names.join(' · ')}</Text></View></View>);
}

export function Achievements({ s, t, profile }: ScreenProps & { profile: string[] }) {
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all'); const [cat, setCat] = useState<string>('All');
  const got = new Set([...profile, ...s.achievements]); const cats = ['All', ...Array.from(new Set(E.ACHIEVEMENTS.map((a) => a.category)))];
  const list = E.ACHIEVEMENTS.filter((a) => (filter === 'all' || (filter === 'unlocked') === got.has(a.id)) && (cat === 'All' || a.category === cat));
  const pts = E.totalPoints(Array.from(got)); const max = E.totalPoints(E.ACHIEVEMENTS.map((a) => a.id));
  return (<ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
    <H t={t}>Achievements</H><Text style={{ color: t.ink, fontSize: 15, fontWeight: '600', marginBottom: 4 }}>{got.size} of {E.ACHIEVEMENTS.length} unlocked · {pts} / {max} points</Text>
    <Seg t={t} value={filter} onChange={setFilter} items={[['all', 'All'], ['unlocked', 'Unlocked'], ['locked', 'Locked']]} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginVertical: 4 }}>{cats.map((c) => <Btn key={c} t={t} small variant={cat === c ? 'primary' : 'secondary'} label={c === 'All' ? 'All categories' : c} onPress={() => setCat(c)} />)}</ScrollView>
    {list.map((a) => { const done = got.has(a.id); const pr = done ? 1 : E.achievementProgress(s, a);
      return (<Card t={t} key={a.id}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}><Icon name={done ? 'trophy' : 'lock'} size={16} color={done ? TIER_COLOUR[a.tier] : t.muted} /><Text style={{ marginLeft: 6, color: done ? t.ink : t.muted, fontSize: 16, fontWeight: '700', flexShrink: 1 }}>{a.name}</Text></View><Text style={{ color: TIER_COLOUR[a.tier], fontWeight: '700' }}>{a.tier.toUpperCase()} · {E.TIER_POINTS[a.tier]}</Text></View>
        <P t={t} muted>{a.desc} · {a.category}</P>
        <View accessible accessibilityLabel={'Progress ' + Math.round(pr * 100) + ' percent'} style={{ height: 8, backgroundColor: t.muted + '44', borderRadius: 4, marginTop: 4 }}><View style={{ width: (Math.round(pr * 100) + '%') as `${number}%`, height: 8, backgroundColor: done ? TIER_COLOUR[a.tier] : t.accent, borderRadius: 4 }} /></View></Card>); })}
  </ScrollView>);
}

export function Archive({ db, s, t }: ScreenProps) {
  const [tab, setTab] = useState<'popes' | 'documents' | 'councils' | 'chronicle'>('popes');
  return (<ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 140 }}><H t={t}>Papal Archive</H>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{(['popes', 'documents', 'councils', 'chronicle'] as const).map((x) => <Btn key={x} t={t} small label={(tab === x ? '● ' : '') + x} onPress={() => setTab(x)} />)}</View>
    {tab === 'popes' && <>{[{ name: s.pope.regnalName + ' (reigning)', from: s.pope.electedYear, to: s.year, traits: s.pope.traits, legacy: Math.round(s.pope.reputation) }, ...[...s.popes].reverse()].map((p, i) => <Card t={t} key={i}><P t={t}>{p.name}</P><P t={t} muted>{p.from}–{p.to} · {p.traits.join(', ') || 'no notable traits'} · legacy {p.legacy}</P></Card>)}</>}
    {tab === 'documents' && (s.documents.length ? [...s.documents].reverse().map((d) => <Card t={t} key={d.id}><P t={t}>{d.title}</P><P t={t} muted>{d.type} on {d.area} · {d.pope} · turn {d.turn} · {d.stance > 0.3 ? 'renewal' : d.stance < -0.3 ? 'tradition' : 'balanced'} · impact {Math.round(d.impact)}</P></Card>) : <P t={t} muted>No documents issued yet. Issue encyclicals from Church Direction.</P>)}
    {tab === 'councils' && (s.councils.length ? [...s.councils].reverse().map((c) => <Card t={t} key={c.id}><P t={t}>{c.name} ({c.kind})</P><P t={t} muted>Opened turn {c.opened} · {c.participants.length} participants · {c.result ? c.result.accepted.length + ' adopted, ' + c.result.rejected.length + ' rejected, support ' + Math.round(c.result.support) : 'in session, ' + c.turnsLeft + ' turns left'}</P></Card>) : <P t={t} muted>No councils yet.</P>)}
    {tab === 'chronicle' && [...s.chronicle].reverse().slice(0, 200).map((c, i) => <P key={i} t={t} muted>{c.year} · {c.pope}: {c.text}</P>)}
  </ScrollView>);
}

