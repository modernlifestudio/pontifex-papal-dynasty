// Pontifex 1.3.0 endings gallery. Locked endings reveal neither their title nor their artwork.
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView, Linking, BackHandler, useWindowDimensions } from 'react-native';
import Svg, { Path, Circle, Rect, Ellipse } from 'react-native-svg';
import { Card, Kicker, H, Body, Btn, Bar, useT } from './kit';
import { ENDINGS, ENDING_SOURCES, collectedCount, type EndingDef, type EndingId, type EndingsCollection } from '../papal/endings';

function Portrait({ e, unlocked, width }: { e: EndingDef; unlocked: boolean; width: number }) {
  const t = useT();
  const shade = t.dark ? '#596474' : '#9F9686';
  const robe = unlocked ? e.colour : shade;
  const skin = unlocked ? '#E8C9A8' : shade;
  const vestment = unlocked ? '#FBF7EE' : shade;
  const gold = unlocked ? '#C9A64D' : shade;
  return <Svg width={width} height={width * 0.94} viewBox="0 0 160 150" accessible={false}>
    <Path d="M12 150 V73 A68 68 0 0 1 148 73 V150 Z" fill={unlocked ? (t.dark ? '#292D35' : '#F6EEDD') : t.pill} />
    {unlocked ? <Circle cx="80" cy="68" r="49" fill="none" stroke={t.gold} strokeWidth="1.5" /> : null}
    <Path d="M35 150 C36 116 52 105 66 101 H94 C108 105 124 116 125 150 Z" fill={robe} />
    <Path d="M69 98 H91 V111 Q80 120 69 111 Z" fill={skin} />
    <Ellipse cx="80" cy="80" rx="21" ry="27" fill={skin} />
    <Path d="M58 57 Q61 33 80 17 Q99 33 102 57 Z" fill={vestment} stroke={unlocked ? '#A9873D' : 'none'} strokeWidth="1.5" strokeLinejoin="round" />
    <Rect x="57" y="55" width="46" height="8" rx="2" fill={gold} />
    <Path d="M62 105 Q80 119 98 105 L104 150 H56 Z" fill={vestment} />
    <Path d="M66 106 L72 150 H62 L59 109 Z M94 106 L88 150 H98 L101 109 Z" fill={gold} />
    {unlocked ? <>
      <Path d="M80 29 V49 M73 36 H87" stroke={e.colour} strokeWidth="3.5" strokeLinecap="round" />
      <Path d="M62 76 Q65 62 80 62 Q95 62 98 76 Q91 69 80 69 Q69 69 62 76" fill="#D8D2C7" />
      <Circle cx="73" cy="81" r="1.6" fill="#3D332B" /><Circle cx="87" cy="81" r="1.6" fill="#3D332B" />
      <Path d="M80 82 L78 89 H82 M74 96 Q80 99 86 96" fill="none" stroke="#98785F" strokeWidth="1.4" strokeLinecap="round" />
      <Path d="M70 116 Q80 137 90 116" fill="none" stroke={t.gold} strokeWidth="1.6" />
      <Path d="M80 130 V145 M75 135 H85" stroke={e.colour} strokeWidth="3" strokeLinecap="round" />
    </> : null}
  </Svg>;
}

export function EndingsGalleryScreen(p: {
  collection: EndingsCollection;
  initial?: EndingId | null;
  onClose: () => void;
  onShare: (e: EndingDef) => void;
  onGameCenter: () => void;
}) {
  const t = useT();
  const { width } = useWindowDimensions();
  const [selected, setSelected] = useState<EndingId | null>(p.initial ?? null);
  const content = Math.min(width, 720) - 32;
  const columns = content >= 600 ? 4 : 2;
  const gap = 12;
  const tile = Math.floor((content - gap * (columns - 1)) / columns);
  const count = collectedCount(p.collection);
  const chosen = selected && p.collection.collected[selected] ? ENDINGS.find((e) => e.id === selected) : undefined;
  const record = chosen ? p.collection.collected[chosen.id] : undefined;
  const close = p.onClose;
  const scroll = useRef<ScrollView>(null);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; });
    return () => sub.remove();
  }, [close]);

  return <ScrollView ref={scroll} testID="endings-gallery" contentContainerStyle={{ padding: 16, paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
    <Pressable testID="endings-back" accessibilityRole="button" accessibilityLabel="Back" onPress={close} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}>
      <Text style={{ color: t.accent, fontSize: 16, fontWeight: '700' }}>‹ Back</Text>
    </Pressable>
    <H size={28}>Endings gallery</H>
    <Body sub>{count} of {ENDINGS.length} collected</Body>
    <View style={{ marginBottom: 18 }}><Bar value={count} max={ENDINGS.length} /></View>

    {chosen && record ? <Card testID="ending-detail" style={{ borderColor: t.gold }}>
      <Kicker>Collected ending</Kicker>
      <H>{chosen.title}</H>
      <Body>{chosen.description}</Body>
      {record.pope ? <Body sub style={{ marginTop: 8, fontSize: 13 }}>First collected with Pope {record.pope} · {record.months} month{record.months === 1 ? '' : 's'}</Body> : null}
      <Btn testID="ending-share" small kind="secondary" label="Share this ending" onPress={() => p.onShare(chosen)} />
    </Card> : null}

    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
      {ENDINGS.map((e) => {
        const unlocked = !!p.collection.collected[e.id];
        return <Pressable key={e.id} testID={'ending-' + e.id} accessibilityRole="button" accessibilityState={{ disabled: !unlocked, selected: selected === e.id && unlocked }}
          accessibilityLabel={unlocked ? e.title + ', collected' : 'Locked ending'} disabled={!unlocked} onPress={() => { setSelected(e.id); scroll.current?.scrollTo({ y: 0, animated: false }); }}
          style={{ width: tile, backgroundColor: t.card, borderRadius: 10, borderWidth: selected === e.id && unlocked ? 2 : 1, borderColor: selected === e.id && unlocked ? t.gold : t.border, padding: 8, alignItems: 'center', paddingBottom: 12 }}>
          <Portrait e={e} unlocked={unlocked} width={Math.min(tile - 20, 140)} />
          <Text maxFontSizeMultiplier={1.6} style={{ marginTop: 10, textAlign: 'center', fontFamily: 'Georgia', fontSize: 16, fontWeight: '700', color: unlocked ? t.text : t.sub }}>{unlocked ? e.title : 'Locked'}</Text>
        </Pressable>;
      })}
    </View>

    <Body sub style={{ marginTop: 18, fontSize: 13 }}>Endings you reach are kept on this device when you begin a new pontificate. These are fictional stories; death and renunciation mark the end of a papal office before a new conclave.</Body>
    <Btn testID="endings-game-center" kind="secondary" label="Game Center achievements" onPress={p.onGameCenter} />
    <View style={{ marginTop: 18 }}>
      <Kicker>Sources from the Holy See</Kicker>
      {ENDING_SOURCES.map((src) => <Pressable key={src.url} accessibilityRole="link" onPress={() => { Linking.openURL(src.url).catch(() => undefined); }} style={{ minHeight: 36, justifyContent: 'center' }}>
        <Text style={{ color: t.sub, fontSize: 13, textDecorationLine: 'underline' }}>{src.label}</Text>
      </Pressable>)}
    </View>
  </ScrollView>;
}
