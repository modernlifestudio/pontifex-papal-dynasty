import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, Modal, ScrollView, Platform, Pressable } from 'react-native';
import * as E from '../engine';
import type { ContentDB, GameState } from '../engine';
import type { Theme } from './theme';
import { Btn, H, P, Card } from './screens';
import { Icon, type IconName } from './icons';

/** Haptics that can never break web, tests or devices without a taptic engine. */
export async function haptic(kind: 'light' | 'success' | 'warning' = 'light', enabled = true): Promise<void> {
  if (!enabled || Platform.OS === 'web') return;
  try { const H = require('expo-haptics'); if (kind === 'light') await H.impactAsync(H.ImpactFeedbackStyle.Light); else await H.notificationAsync(kind === 'success' ? H.NotificationFeedbackType.Success : H.NotificationFeedbackType.Warning); } catch { /* optional */ }
}

export const KEY_STATS: [string, string][] = [['catholicPopulation', 'Faithful'], ['unity', 'Unity'], ['approval', 'Approval'], ['publicTrust', 'Trust'], ['influence', 'Influence'], ['devotionalLife', 'Devotion'], ['vocations', 'Vocations'], ['treasury', 'Treasury']];
export const snapshot = (s: GameState) => Object.fromEntries(KEY_STATS.map(([k]) => [k, k === 'treasury' ? s.finance.treasury : (s.ind[k] ?? 0)]));
export function deltas(before: Record<string, number>, s: GameState): { label: string; d: number }[] {
  const after = snapshot(s); return KEY_STATS.map(([k, label]) => { const raw = after[k] - before[k]; const d = k === 'catholicPopulation' ? Math.round((raw / Math.max(0.001, before[k])) * 1000) / 10 : Math.round(raw); return { label: k === 'catholicPopulation' ? label + ' %' : label, d }; }).filter((x) => x.d !== 0).slice(0, 6);
}

/** Animated +4 / −3 pills after each turn. */
export function DeltaPills({ t, items }: { t: Theme; items: { label: string; d: number }[] }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (!items.length) return; a.setValue(0); Animated.sequence([Animated.timing(a, { toValue: 1, duration: 260, useNativeDriver: true }), Animated.delay(2600), Animated.timing(a, { toValue: 0, duration: 400, useNativeDriver: true })]).start(); }, [items]);
  if (!items.length) return null;
  return (<Animated.View pointerEvents="none" style={{ position: 'absolute', top: 96, left: 0, right: 0, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) }] }}>
    {items.map((x) => <View key={x.label} accessibilityLabel={x.label + ' ' + (x.d > 0 ? 'up ' : 'down ') + Math.abs(x.d)} style={{ backgroundColor: x.d > 0 ? '#1F6B3A' : t.crimson, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4, margin: 3, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3 }}><Text style={{ color: '#FFF8E7', fontWeight: '700', fontSize: 13 }}>{x.label} {x.d > 0 ? '+' : '−'}{Math.abs(x.d)}</Text></View>)}
  </Animated.View>);
}

/** The Papal Gazette: a front-page breaking dispatch for major moments. */
export function GazetteBanner({ t, d, onClose }: { t: Theme; d: E.Dispatch | null; onClose: () => void }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (d) { a.setValue(0); Animated.spring(a, { toValue: 1, useNativeDriver: true, friction: 7 }).start(); } }, [d]);
  if (!d) return null;
  const bar = d.tone === 'crisis' ? t.crimson : d.tone === 'conclave' ? '#3B2A1A' : t.gilt;
  return (<Animated.View accessibilityRole="alert" style={{ marginHorizontal: 12, marginTop: 6, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: t.gilt, backgroundColor: t.panel, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }], opacity: a, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 }}>
    <View style={{ backgroundColor: bar, paddingHorizontal: 12, paddingVertical: 4, flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: '#FFF8E7', fontWeight: '800', letterSpacing: 1.2, fontSize: 11 }}>{d.kicker.toUpperCase()}</Text><Text onPress={onClose} accessibilityRole="button" accessibilityLabel="Dismiss dispatch" style={{ color: '#FFF8E7', fontWeight: '800', paddingHorizontal: 10 }}>Close</Text></View>
    <Text style={{ fontFamily: t.font, color: t.ink, fontSize: 17, fontWeight: '700', padding: 12, lineHeight: 22 }}>{d.headline}</Text>
  </Animated.View>);
}

const KIND_ICON: Record<E.Countdown['kind'], IconName> = { jubilee: 'dove', era: 'hourglass', council: 'church', project: 'hammer', policy: 'scroll', story: 'letter', danger: 'alert', conclave: 'key' };
/** Open loops, stakes and near-misses on the main HUD. */
export function RetentionHud({ db, s, t, profile }: { db: ContentDB; s: GameState; t: Theme; profile: string[] }) {
  const cds = E.countdowns(db, s); const gauges = E.dangerGauges(s); const near = E.nearMisses(s, profile);
  const hot = gauges.filter((g) => g.status !== 'safe');
  return (<View style={{ paddingHorizontal: 12, paddingTop: 4 }}>
    {cds.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4 }}>
      {cds.map((c) => <View key={c.id} accessible accessibilityLabel={c.label + ' in ' + c.turns + ' turns'} style={{ backgroundColor: c.kind === 'danger' ? t.crimson : t.panel, borderColor: t.gilt, borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, marginRight: 6, maxWidth: 220 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><Icon name={KIND_ICON[c.kind]} size={13} color={c.kind === 'danger' ? '#FFF8E7' : t.gilt} /><Text numberOfLines={1} style={{ marginLeft: 5, color: c.kind === 'danger' ? '#FFF8E7' : t.ink, fontSize: 12, fontWeight: '600', flexShrink: 1 }}>{c.label}</Text></View>
        <Text style={{ color: c.kind === 'danger' ? '#FFE9C2' : t.accent, fontSize: 15, fontWeight: '800' }}>{c.turns === 1 ? 'next turn' : 'in ' + c.turns + ' turns'}</Text></View>)}
    </ScrollView>}
    <View style={{ flexDirection: 'row', marginTop: 2 }}>{gauges.map((g) => <View key={g.key} style={{ flex: 1, marginRight: 4 }} accessible accessibilityLabel={g.label + ' risk ' + Math.round(g.level * 100) + ' percent. ' + g.detail}>
      <Text style={{ fontSize: 10, color: g.status === 'safe' ? t.muted : t.crimson, fontWeight: '700' }} numberOfLines={1}>{g.label}</Text>
      <View style={{ height: 6, backgroundColor: t.bg, borderRadius: 3, borderWidth: 1, borderColor: t.gilt + '55' }}><View style={{ width: (Math.max(4, g.level * 100) + '%') as `${number}%`, height: 4, borderRadius: 3, backgroundColor: g.status === 'danger' ? t.crimson : g.status === 'warning' ? '#C77C1E' : '#3E7D4F' }} /></View></View>)}</View>
    {hot.length > 0 && <Text style={{ color: t.crimson, fontSize: 12, marginTop: 3 }}>{hot.map((g) => g.detail + (g.turnsLeft ? ' · collapse in ' + g.turnsLeft + ' turns' : '')).join('  ·  ')}</Text>}
    {near[0] && <Text style={{ color: t.accent, fontSize: 12, marginTop: 3, fontWeight: '600' }} accessibilityRole="text">Almost unlocked: {near[0].a.name} ({Math.round(near[0].progress * 100)}%) · {near[0].a.desc}</Text>}
  </View>);
}

const GRADE_COLOUR: Record<E.Grade, string> = { S: '#B08D3C', A: '#3E7D4F', B: '#2F5D8A', C: '#6E5E4A', D: '#C77C1E', F: '#8E1328' };
/** End-of-pontificate legacy report card. */
export function ReportCardModal({ t, card, onContinue, onNewEra, locked }: { t: Theme; card: E.ReportCard | null; onContinue: () => void; onNewEra: () => void; locked: boolean }) {
  if (!card) return null;
  return (<Modal visible transparent animationType="fade" onRequestClose={onContinue}><View style={{ flex: 1, backgroundColor: 'rgba(10,6,4,0.6)', justifyContent: 'center', padding: 18 }}><ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}><Card t={t}>
    <Text style={{ color: t.muted, letterSpacing: 1.5, fontSize: 11, fontWeight: '800', textAlign: 'center' }}>LEGACY REPORT CARD</Text>
    <Text style={{ fontFamily: t.font, color: t.ink, fontSize: 24, fontWeight: '700', textAlign: 'center', marginTop: 4 }}>{card.pope} {card.epithet}</Text>
    <P t={t} muted>{card.years}</P>
    <View style={{ alignSelf: 'center', width: 84, height: 84, borderRadius: 42, borderWidth: 3, borderColor: t.gilt, backgroundColor: GRADE_COLOUR[card.grade], alignItems: 'center', justifyContent: 'center', marginVertical: 10 }} accessible accessibilityLabel={'Grade ' + card.grade}><Text style={{ color: '#FFF8E7', fontSize: 42, fontWeight: '900' }}>{card.grade}</Text></View>
    <P t={t}>Legacy index {card.composite}/100 · {card.documents} papal documents ({card.encyclicals} encyclicals) · {card.councils} councils</P>
    {card.achievements.length > 0 && <P t={t}>Achievements: {card.achievements.join(' · ')}</P>}
    {card.highlights.map((h, i) => <P key={i} t={t} muted>• {h}</P>)}
    <Btn t={t} icon={locked ? 'lock' : 'arrow'} block label={locked ? 'Continue Dynasty (Full Game)' : 'Continue Dynasty: to the Conclave'} onPress={onContinue} />
    <Btn t={t} block small variant="secondary" label="Begin a new era" onPress={onNewEra} />
  </Card></ScrollView></View></Modal>);
}

/** A celebratory card when the Grand Campaign crosses into a new age of the Church. */
export function EraTransition({ t, era, onClose }: { t: Theme; era: { name: string; summary: string; year: number } | null; onClose: () => void }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (era) { a.setValue(0); Animated.timing(a, { toValue: 1, duration: 600, useNativeDriver: true }).start(); haptic('success'); } }, [era]);
  if (!era) return null;
  return (<Modal visible transparent animationType="fade" onRequestClose={onClose}><View style={{ flex: 1, backgroundColor: 'rgba(10,6,4,0.72)', justifyContent: 'center', padding: 22 }}>
    <Animated.View style={{ opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }], backgroundColor: t.accent, borderRadius: 24, padding: 24, alignItems: 'center', borderWidth: 2, borderColor: t.gilt }}>
      <Icon name="hourglass" size={40} color={t.gilt} />
      <Text style={{ color: '#F3DDB0', fontSize: 12, fontWeight: '800', letterSpacing: 2, marginTop: 10 }}>A NEW AGE OF THE CHURCH · AD {era.year}</Text>
      <Text style={{ color: '#FFF8EA', fontSize: 28, fontWeight: '900', textAlign: 'center', marginTop: 8 }}>{era.name}</Text>
      <Text style={{ color: '#FFF8EA', fontSize: 16, lineHeight: 23, textAlign: 'center', marginTop: 10 }}>{era.summary}</Text>
      <View style={{ alignSelf: 'stretch', marginTop: 16 }}><Pressable accessibilityRole="button" onPress={onClose} style={{ backgroundColor: t.gilt, borderRadius: 12, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#15110E', fontSize: 17, fontWeight: '800' }}>Enter the new age</Text></Pressable></View>
    </Animated.View></View></Modal>);
}
