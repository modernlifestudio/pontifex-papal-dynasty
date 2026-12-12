import React from 'react';
import Svg, { Path, Circle, Rect } from 'react-native-svg';

export type IconName = 'sound' | 'mute' | 'save' | 'letter' | 'arrow' | 'crest' | 'people' | 'dove' | 'coins' | 'shield' | 'lock' | 'trophy' | 'alert' | 'close' | 'church' | 'scroll' | 'hourglass' | 'hammer' | 'key' | 'cloud' | 'cross' | 'swords' | 'orbit' | 'star' | 'globe' | 'menu' | 'home' | 'check';
/** Clean vector icons (no emoji) drawn on a 24-unit grid. */
export function Icon({ name, size = 20, color = '#15110E' }: { name: IconName; size?: number; color?: string }) {
  const s = { stroke: color, strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const body = (() => { switch (name) {
    case 'sound': return <><Path d="M4 9h4l5-4v14l-5-4H4z" {...s} /><Path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" {...s} /></>;
    case 'mute': return <><Path d="M4 9h4l5-4v14l-5-4H4z" {...s} /><Path d="M17 9l5 6M22 9l-5 6" {...s} /></>;
    case 'save': return <><Path d="M5 3h11l3 3v15H5z" {...s} /><Rect x={8} y={3} width={7} height={5} {...s} /><Rect x={8} y={13} width={8} height={6} {...s} /></>;
    case 'letter': return <><Rect x={3} y={5} width={18} height={14} rx={2} {...s} /><Path d="M3 7l9 6 9-6" {...s} /></>;
    case 'arrow': return <Path d="M5 12h14M13 6l6 6-6 6" {...s} />;
    case 'crest': return <><Path d="M12 2l3 4h-6z" fill={color} /><Path d="M6 7h12l-1 6c0 4-5 7-5 9 0-2-5-5-5-9z" {...s} /><Path d="M12 9v8M9 12h6" {...s} /></>;
    case 'people': return <><Circle cx={9} cy={8} r={3} {...s} /><Path d="M3 20c0-4 3-6 6-6s6 2 6 6" {...s} /><Circle cx={17} cy={9} r={2.5} {...s} /><Path d="M16 14c3 0 5 2 5 5" {...s} /></>;
    case 'dove': return <Path d="M3 14c4 0 6-2 8-6 1 3 3 5 7 5l3-2-1 4c-2 3-6 5-11 4l-3 3v-4c-2-1-3-2-3-4z" {...s} />;
    case 'coins': return <><Circle cx={9} cy={9} r={5} {...s} /><Path d="M14 10.5a5 5 0 1 1-4.5 8" {...s} /></>;
    case 'shield': return <Path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z" {...s} />;
    case 'lock': return <><Rect x={5} y={11} width={14} height={10} rx={2} {...s} /><Path d="M8 11V8a4 4 0 0 1 8 0v3" {...s} /></>;
    case 'trophy': return <><Path d="M7 4h10v5a5 5 0 0 1-10 0z" {...s} /><Path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8" {...s} /></>;
    case 'alert': return <><Path d="M12 3l10 18H2z" {...s} /><Path d="M12 10v5M12 18v.5" {...s} /></>;
    case 'close': return <Path d="M6 6l12 12M18 6L6 18" {...s} />;
    case 'church': return <><Path d="M12 2v4M10 4h4M6 21V11l6-5 6 5v10z" {...s} /><Path d="M10 21v-5h4v5" {...s} /></>;
    case 'scroll': return <><Path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7" {...s} /><Path d="M6 4a2 2 0 0 0-2 2v2h4M7 20a2 2 0 0 1-2-2V8M10 9h6M10 13h6" {...s} /></>;
    case 'hourglass': return <Path d="M6 3h12M6 21h12M7 3c0 6 10 6 10 9s-10 3-10 9M17 3c0 6-10 6-10 9s10 3 10 9" {...s} />;
    case 'hammer': return <><Path d="M14 4l6 6-3 3-6-6z" {...s} /><Path d="M11 10l-7 7 3 3 7-7" {...s} /></>;
    case 'key': return <><Circle cx={8} cy={14} r={4} {...s} /><Path d="M11 11l9-9M17 5l3 3M15 7l2 2" {...s} /></>;
    case 'cloud': return <Path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 7 18z" {...s} />;
    case 'cross': return <Path d="M12 3v18M7 8h10" {...s} />;
    case 'swords': return <Path d="M4 4l10 10M14 14l2 4 2-2-4-2M20 4L10 14M10 14l-2 4-2-2 4-2" {...s} />;
    case 'orbit': return <><Circle cx={12} cy={12} r={3} {...s} /><Path d="M3 12c0-3 4-5 9-5s9 2 9 5-4 5-9 5-9-2-9-5z" {...s} /></>;
    case 'globe': return <><Circle cx={12} cy={12} r={9} {...s} /><Path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" {...s} /></>;
    case 'menu': return <Path d="M4 7h16M4 12h16M4 17h16" {...s} />;
    case 'home': return <Path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" {...s} />;
    case 'check': return <Path d="M4 12l5 5L20 6" {...s} />;
    case 'star': return <Path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" {...s} />;
  } })();
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no">{body}</Svg>;
}
