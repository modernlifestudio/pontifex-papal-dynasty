import React from 'react';
import { View, Text, Pressable, Modal, ScrollView, type ViewStyle } from 'react-native';
import Svg, { Path, Line, Circle } from 'react-native-svg';
import type { Theme } from './theme';
import * as P from '../papal/engine';

export const ThemeCtx = React.createContext<Theme>(null as unknown as Theme);
export const useT = () => React.useContext(ThemeCtx);
export function Card({ children, style, testID, onPress }: { children: React.ReactNode; style?: ViewStyle; testID?: string; onPress?: () => void }) {
  const t = useT(); const st: ViewStyle = { backgroundColor: t.card, borderRadius: 10, borderWidth: 1, borderColor: t.border, padding: 16, marginBottom: 12, ...style };
  return onPress ? <Pressable testID={testID} onPress={onPress} style={({ pressed }) => [st, pressed && { opacity: 0.85 }]}>{children}</Pressable> : <View testID={testID} style={st}>{children}</View>;
}
export function Kicker({ children, color }: { children: React.ReactNode; color?: string }) { const t = useT(); return <Text maxFontSizeMultiplier={1.6} style={{ fontSize: 12, letterSpacing: 1.3, fontWeight: '700', color: color ?? t.gold, textTransform: 'uppercase', marginBottom: 6 }}>{children}</Text>; }
export function H({ children, size = 21 }: { children: React.ReactNode; size?: number }) { const t = useT(); return <Text maxFontSizeMultiplier={1.6} style={{ fontSize: size, fontFamily: 'Georgia', fontWeight: '700', color: t.text, marginBottom: 6 }}>{children}</Text>; }
export function Body({ children, sub, style }: { children: React.ReactNode; sub?: boolean; style?: object }) { const t = useT(); return <Text maxFontSizeMultiplier={1.6} style={[{ fontSize: 15, lineHeight: 22, color: sub ? t.sub : t.text }, style]}>{children}</Text>; }
export function Btn({ label, onPress, kind = 'primary', disabled, testID, small }: { label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'gold' | 'ghost'; disabled?: boolean; testID?: string; small?: boolean }) {
  const t = useT(); const bg = kind === 'primary' ? t.accent : kind === 'gold' ? t.gold : kind === 'secondary' ? t.pill : 'transparent'; const fg = kind === 'primary' || kind === 'gold' ? '#FFFFFF' : t.text;
  return <Pressable testID={testID} accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => ({ backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1, minHeight: small ? 40 : 50, borderRadius: 10, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', borderWidth: kind === 'ghost' ? 1 : 0, borderColor: t.border, marginTop: 8 })}>
    <Text style={{ color: fg, fontSize: small ? 14 : 16, fontWeight: '700', textAlign: 'center' }}>{label}</Text></Pressable>;
}
export function Chip({ label, v, unit }: { label: string; v: number; unit?: string }) {
  const t = useT(); const good = v > 0; const c = good ? t.good : t.bad; const num = Math.abs(v) < 1 && v !== 0 ? Math.abs(v).toFixed(1) : String(Math.round(Math.abs(v)));
  return <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 14, backgroundColor: t.pill, marginRight: 6, marginBottom: 6 }}><Text style={{ color: c, fontWeight: '800', fontSize: 13 }}>{good ? '▲ ' : '▼ '}{unit === '€' ? '€' + num + 'm' : num}</Text><Text style={{ color: t.text, fontSize: 13, marginLeft: 4 }}>{label}</Text></View>;
}
export function FxChips({ fx }: { fx: P.Fx }) { const list = P.fxList(fx); if (!list.length) return null; return <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>{list.map((x) => <Chip key={x.key} label={x.label} v={x.v} unit={x.key === 'treasury' ? '€' : undefined} />)}</View>; }
export function Tag({ label, color }: { label: string; color?: string }) { const t = useT(); return <View style={{ alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1, borderColor: color ?? t.border, marginRight: 6, marginBottom: 4 }}><Text style={{ fontSize: 12, fontWeight: '700', color: color ?? t.sub }}>{label}</Text></View>; }
export function Bar({ value, max = 100, color, height = 8 }: { value: number; max?: number; color?: string; height?: number }) { const t = useT(); return <View style={{ height, backgroundColor: t.pill, borderRadius: height, overflow: 'hidden', marginTop: 6 }}><View style={{ width: (Math.max(0, Math.min(100, (value / max) * 100)) + '%') as `${number}%`, height, backgroundColor: color ?? t.gold, borderRadius: height }} /></View>; }
export function Row({ children, style }: { children: React.ReactNode; style?: ViewStyle }) { return <View style={{ flexDirection: 'row', alignItems: 'center', ...style }}>{children}</View>; }
export function Seg<T extends string>({ items, value, onChange, prefix }: { items: [T, string][]; value: T; onChange: (v: T) => void; prefix: string }) {
  // Wraps onto extra lines instead of scrolling sideways, so no label is ever cut off at the screen edge.
  const t = useT(); return <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>{items.map(([id, label]) => <Pressable key={id} testID={prefix + id} accessibilityRole="button" accessibilityState={{ selected: value === id }} onPress={() => onChange(id)} style={{ paddingHorizontal: 12, minHeight: 36, justifyContent: 'center', borderRadius: 18, marginRight: 6, marginBottom: 6, maxWidth: '100%', backgroundColor: value === id ? t.text : t.card, borderWidth: 1, borderColor: value === id ? t.text : t.border }}><Text maxFontSizeMultiplier={1.5} style={{ color: value === id ? t.bg : t.text, fontWeight: '700', fontSize: 14 }}>{label}</Text></Pressable>)}</View>;
}
export function Sheet({ visible, onClose, title, kicker, children }: { visible: boolean; onClose: () => void; title: string; kicker?: string; children: React.ReactNode }) {
  const t = useT();
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={{ flex: 1, backgroundColor: 'rgba(15,20,28,0.45)', justifyContent: 'flex-end' }}>
      <View style={{ backgroundColor: t.bg, borderTopLeftRadius: 18, borderTopRightRadius: 18, maxHeight: '90%', paddingBottom: 24 }}>
        <Row style={{ padding: 16, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: t.border }}>
          <View style={{ flex: 1 }}>{kicker ? <Kicker>{kicker}</Kicker> : null}<Text style={{ fontFamily: 'Georgia', fontSize: 20, fontWeight: '700', color: t.text }}>{title}</Text></View>
          <Pressable testID="sheet-close" accessibilityLabel="Close" onPress={onClose} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 26, color: t.sub }}>×</Text></Pressable>
        </Row>
        <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ padding: 16 }}>{children}</ScrollView>
      </View></View></Modal>;
}
/** History line (solid) with a dashed six-month trajectory. */
export function Spark({ history, projection, width: maxW = 330, height = 120 }: { history: number[]; projection: number[]; width?: number; height?: number }) {
  // Fills the width of its card (up to maxW) so it can never run past the edge on a narrow phone.
  const t = useT(); const [mw, setMw] = React.useState(maxW); const width = Math.max(120, Math.min(maxW, mw)); const all = [...history, ...projection]; if (all.length < 2) return null;
  const min = Math.min(...all) - 2, max = Math.max(...all) + 2; const n = all.length; const x = (i: number) => (i / (n - 1)) * (width - 10) + 5; const y = (v: number) => height - 8 - ((v - min) / (max - min || 1)) * (height - 16);
  const path = (vals: number[], off: number) => vals.map((v, i) => (i ? 'L' : 'M') + x(i + off).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
  const last = history.length - 1;
  return <View onLayout={(e) => setMw(Math.floor(e.nativeEvent.layout.width))} style={{ alignSelf: 'stretch' }}><Svg width={width} height={height}><Line x1={0} x2={width} y1={height - 4} y2={height - 4} stroke={t.border} strokeWidth={1} />
    <Path d={path(history, 0)} stroke={t.accent} strokeWidth={2.5} fill="none" />
    <Path d={path([history[last], ...projection], last)} stroke={t.gold} strokeWidth={2.5} strokeDasharray="6 5" fill="none" />
    <Circle cx={x(last)} cy={y(history[last])} r={4} fill={t.accent} /></Svg></View>;
}
export const fmtKpi = (k: P.KpiId, v: number) => (k === 'treasury' ? '€' + Math.round(v) + 'm' : String(Math.round(v)));

/** Touch-friendly stepped slider: drag or tap the track, or use − and + for precision. */
export function StepSlider({ value, max, onChange, testID, color, label }: { value: number; max: number; onChange: (v: number) => void; testID: string; color?: string; label: string }) {
  const t = useT(); const w = React.useRef(1); const origin = React.useRef(0); const cur = React.useRef(value); cur.current = value; const PAD = 14;
  const setFrom = (x: number) => { const W = Math.max(1, w.current - PAD * 2); const v = Math.max(0, Math.min(max, Math.round(((x - PAD) / W) * max))); if (v !== cur.current) { cur.current = v; onChange(v); } };
  const pct = (value / max) * 100; const c = color ?? t.gold;
  const Step = ({ d, id }: { d: number; id: string }) => <Pressable testID={id} accessibilityLabel={(d < 0 ? 'Lower ' : 'Raise ') + label} hitSlop={4} onPress={() => { const v = value + d; if (v >= 0 && v <= max) onChange(v); }} style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, backgroundColor: t.pill, alignItems: 'center', justifyContent: 'center', opacity: (d < 0 ? value <= 0 : value >= max) ? 0.4 : pressed ? 0.7 : 1 })}><Text style={{ fontSize: 22, color: t.text, fontWeight: '700' }}>{d < 0 ? '−' : '+'}</Text></Pressable>;
  return <Row style={{ marginTop: 6 }}>
    <Step d={-1} id={testID + '-minus'} />
    <View testID={testID + '-track'} accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min: 0, max, now: value }}
      onLayout={(e) => { w.current = e.nativeEvent.layout.width; }} style={{ flex: 1, height: 44, justifyContent: 'center', paddingHorizontal: PAD, marginHorizontal: 4 }}
      onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => { origin.current = e.nativeEvent.pageX - e.nativeEvent.locationX; setFrom(e.nativeEvent.locationX); }}
      onResponderMove={(e) => setFrom(e.nativeEvent.pageX - origin.current)}>
      <View pointerEvents="none" style={{ height: 8, borderRadius: 4, backgroundColor: t.pill }}>
        <View style={{ width: (pct + '%') as `${number}%`, height: 8, borderRadius: 4, backgroundColor: c }} />
        {Array.from({ length: max + 1 }).map((_, i) => <View key={i} style={{ position: 'absolute', left: ((i / max) * 100 + '%') as `${number}%`, top: 2, width: 4, height: 4, marginLeft: -2, borderRadius: 2, backgroundColor: i <= value ? '#FFFFFF' : t.border }} />)}
        <View style={{ position: 'absolute', left: (pct + '%') as `${number}%`, top: -9, width: 26, height: 26, marginLeft: -13, borderRadius: 13, backgroundColor: t.card, borderWidth: 3, borderColor: c }} />
      </View>
    </View>
    <Step d={1} id={testID + '-plus'} />
  </Row>;
}
