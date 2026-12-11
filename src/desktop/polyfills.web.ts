// Gaps between React Native and react-native-web that the shared screens rely on. Loaded first, from index.js.
import { Appearance, type ColorSchemeName } from 'react-native';

// Appearance.setColorScheme: Settings → Appearance overrides the system's light or dark mode. react-native-web only
// follows the system, so keep the override here and tell every useColorScheme() listener when it changes.
type Listener = (p: { colorScheme: ColorSchemeName | null }) => void;
const A = Appearance as typeof Appearance & { setColorScheme?: (s: ColorSchemeName | 'unspecified') => void };
if (!A.setColorScheme) {
  let override: 'light' | 'dark' | null = null;
  const listeners = new Set<Listener>();
  const system = A.getColorScheme.bind(A);
  const add = A.addChangeListener.bind(A);
  A.getColorScheme = () => override ?? system();
  A.addChangeListener = (l: Listener) => {
    listeners.add(l);
    const sub = add(() => l({ colorScheme: A.getColorScheme() }));
    return { remove: () => { listeners.delete(l); sub.remove(); } } as ReturnType<typeof add>;
  };
  A.setColorScheme = s => {
    override = s === 'light' || s === 'dark' ? s : null;
    const colorScheme = A.getColorScheme();
    document.documentElement.style.colorScheme = colorScheme ?? 'normal';
    listeners.forEach(l => l({ colorScheme }));
  };
}
