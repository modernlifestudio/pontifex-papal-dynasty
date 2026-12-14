import { registerRootComponent } from 'expo';
import { Text, TextInput } from 'react-native';
import App from './App';

// Dynamic Type safety net: any text without its own limit stops growing at 1.6x, so no screen can be pushed off the edge.
for (const C of [Text, TextInput] as unknown as { defaultProps?: { maxFontSizeMultiplier?: number } }[]) { C.defaultProps = { ...(C.defaultProps ?? {}), maxFontSizeMultiplier: 1.6 }; }
registerRootComponent(App);
