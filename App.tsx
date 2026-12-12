import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SafeAreaView, View, Text, Pressable, ScrollView, AppState } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { loadContent } from './src/content/loader';
import * as E from './src/engine';
import type { GameState, Difficulty } from './src/engine';
import { themeFor } from './src/ui/theme';
import { asyncStorageAdapter } from './src/ui/storage';
import { Dashboard, WorldMap, Direction, Treasury, College, Correspondence, Chronicle, Reports, DecisionCard, ConclavePanel, Btn, H, P, Card } from './src/ui/screens';

const TABS = ['Papacy', 'Map', 'Direction', 'Treasury', 'College', 'Letters', 'Chronicle', 'Reports'] as const;
export default function App() {
  const db = useMemo(() => loadContent(), []); const [s, setS] = useState<GameState | null>(null); const [, setTick] = useState(0); const [tab, setTab] = useState<(typeof TABS)[number]>('Papacy');
  const [card, setCard] = useState<string | null>(null); const [msg, setMsg] = useState(''); const [slots, setSlots] = useState<(E.SlotMeta | null)[]>([]); const [diff, setDiff] = useState<Difficulty>('normal'); const [showSaves, setShowSaves] = useState(false);
  const sRef = useRef<GameState | null>(null); sRef.current = s;
  const bump = useCallback(() => setTick((x) => x + 1), []); const toast = useCallback((m: string) => { setMsg(m); setTimeout(() => setMsg(''), 2500); }, []);
  useEffect(() => { E.listSlots(asyncStorageAdapter).then(setSlots); }, [s, showSaves]);
  const exportSave = useCallback(async (g: GameState) => { try { const uri = (FileSystem.documentDirectory ?? '') + 'pontifex-save-AD' + g.year + '.json'; await FileSystem.writeAsStringAsync(uri, E.serialize(g)); if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Export Pontifex save' }); else toast('Saved to ' + uri); } catch (e: any) { toast('Export failed: ' + (e?.message ?? e)); } }, [toast]);
  const importSave = useCallback(async () => { try { const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true }); if (r.canceled || !r.assets?.length) return; const json = await FileSystem.readAsStringAsync(r.assets[0].uri); const g = E.deserialize(json); setS(g); setShowSaves(false); toast('Save imported: AD ' + g.year); } catch (e: any) { toast('Import failed: ' + (e?.message ?? 'invalid save file')); } }, [toast]);
  useEffect(() => { const sub = AppState.addEventListener('change', (st) => { if (st !== 'active' && sRef.current) E.saveGame(asyncStorageAdapter, 'autosave', sRef.current); }); return () => sub.remove(); }, []);
  if (!s) { const t = themeFor('apostolic');
    return (<SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}><ScrollView contentContainerStyle={{ padding: 16 }}><StatusBar style="dark" />
      <Text style={{ fontFamily: t.font, fontSize: 34, color: t.crimson, textAlign: 'center', marginTop: 20 }}>PONTIFEX</Text><Text style={{ fontFamily: t.font, fontSize: 18, color: t.gilt, textAlign: 'center' }}>The Papal Dynasty</Text>
      <Card t={t}><Btn t={t} label="Import save file" onPress={importSave} /></Card>{slots.some(Boolean) && <Card t={t}><H t={t}>Continue</H>{slots.map((m, i) => m && <Btn key={i} t={t} label={m.slot + ': ' + m.pope + ', AD ' + m.year} onPress={async () => { const g = await E.loadGame(asyncStorageAdapter, m.slot); if (g) setS(g); else toast('Save could not be read'); }} />)}</Card>}
      <Card t={t}><H t={t}>Difficulty</H><View style={{ flexDirection: 'row' }}>{(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => <Btn key={d} t={t} small label={(diff === d ? '● ' : '') + d} onPress={() => setDiff(d)} />)}</View></Card>
      <H t={t}>New campaign</H>{db.scenarios.map((sc) => <Card t={t} key={sc.id}><P t={t}>{sc.name}</P><P t={t} muted>{sc.desc}</P><Btn t={t} small label="Begin" onPress={() => setS(E.startCampaign(db, sc.id, diff, Math.floor(Math.random() * 1e9)))} /></Card>)}
      {msg ? <P t={t}>{msg}</P> : null}</ScrollView></SafeAreaView>); }
  const t = themeFor(s.era); const props = { db, s, t, bump, toast };
  const advance = async () => { const r = E.advanceTurn(db, s); if (!r.ok) toast(r.reason!); else { if (s.settings.haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); await E.saveGame(asyncStorageAdapter, 'autosave', s); const first = s.pending[0]; if (first) setCard(first.uid); } bump(); };
  return (<SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}><StatusBar style={t.sci ? 'light' : 'dark'} />
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 6 }}>
      <Text style={{ fontFamily: t.font, color: t.accent, fontSize: 18, fontWeight: '700' }}>AD {s.year} · {s.pope.regnalName}</Text>
      <View style={{ flexDirection: 'row' }}><Btn t={t} small label={s.settings.sound ? '🔊' : '🔇'} onPress={() => { s.settings.sound = !s.settings.sound; bump(); }} /><Btn t={t} small label="Saves" onPress={() => setShowSaves(!showSaves)} /></View></View>
    {showSaves && <Card t={t}>{(['slot-1', 'slot-2', 'slot-3'] as E.SlotKey[]).map((k, i) => <View key={k} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}><P t={t}>{k}: {slots[i] ? slots[i]!.pope + ' AD ' + slots[i]!.year : 'empty'}</P><Btn t={t} small label="Save" onPress={async () => { await E.saveGame(asyncStorageAdapter, k, s); toast('Saved'); setShowSaves(false); }} />{slots[i] && <Btn t={t} small label="Load" onPress={async () => { const g = await E.loadGame(asyncStorageAdapter, k); if (g) setS(g); setShowSaves(false); }} />}</View>)}<Btn t={t} small label="Export save" onPress={() => exportSave(s)} /><Btn t={t} small label="Import save" onPress={importSave} /><Btn t={t} small label="Main menu" onPress={() => { E.saveGame(asyncStorageAdapter, 'autosave', s); setS(null); }} /></Card>}
    <View style={{ flex: 1 }}>{s.conclave ? <ConclavePanel {...props} /> : tab === 'Papacy' ? <Dashboard {...props} /> : tab === 'Map' ? <WorldMap {...props} /> : tab === 'Direction' ? <Direction {...props} /> : tab === 'Treasury' ? <Treasury {...props} /> : tab === 'College' ? <College {...props} /> : tab === 'Letters' ? <Correspondence {...props} open={setCard} /> : tab === 'Chronicle' ? <Chronicle {...props} /> : <Reports {...props} />}</View>
    {!s.conclave && <View style={{ position: 'absolute', right: 16, bottom: 86 }}><Btn t={t} label={s.pending.length ? 'Letters (' + s.pending.length + ')' : 'Advance time ▸'} onPress={() => (s.pending.length ? setCard(s.pending[0].uid) : advance())} />{s.pending.length > 0 && <Btn t={t} small label="Advance anyway" onPress={advance} />}</View>}
    <ScrollView horizontal style={{ maxHeight: 64, borderTopWidth: 1, borderColor: t.gilt, backgroundColor: t.panel }} contentContainerStyle={{ alignItems: 'center', paddingHorizontal: 6 }}>
      {TABS.map((x) => <Pressable key={x} accessibilityRole="tab" accessibilityState={{ selected: tab === x }} onPress={() => setTab(x)} style={{ paddingHorizontal: 12, paddingVertical: 14, minHeight: 44 }}><Text style={{ fontFamily: t.font, color: tab === x ? t.accent : t.muted, fontSize: 15, fontWeight: tab === x ? '700' : '400' }}>{x}</Text></Pressable>)}</ScrollView>
    {card && <DecisionCard {...props} uid={card} close={() => setCard(s.pending.find((p) => p.uid !== card)?.uid ?? null)} />}
    {msg ? <View style={{ position: 'absolute', top: 60, alignSelf: 'center', backgroundColor: t.panel, padding: 10, borderRadius: 10, borderWidth: 1, borderColor: t.gilt }}><Text style={{ color: t.ink }}>{msg}</Text></View> : null}
  </SafeAreaView>);
}
