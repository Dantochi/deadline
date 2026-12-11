// On wide windows (the desktop app), the screens that are full-screen modals on phones open as a centred dialog,
// and a task or a day opens as a panel on the right, beside the list it came from. The screen inside is unchanged:
// it keeps its own title and Close button. Clicking the dimmed backdrop closes it, as with the bottom Sheet.
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { ScreenWidth } from '../lib/layout';
import { R, W, usePalette } from '../theme';

export const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function DesktopFrame({ kind, children }: { kind: 'dialog' | 'panel'; children: ReactNode }) {
  const p = usePalette();
  const dialog = kind === 'dialog';
  const win = useWindowDimensions();
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: dialog ? 'center' : 'stretch', justifyContent: dialog ? 'center' : 'flex-end' }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: p.scrim, cursor: 'auto' } as never} />
      <View accessibilityViewIsModal aria-modal role="dialog"
        style={[{ overflow: 'hidden', backgroundColor: p.raise, borderCurve: 'continuous',
          shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 32, shadowOffset: { width: 0, height: 12 } },
        dialog ? { width: W.dialog, maxWidth: '92%', height: '88%', maxHeight: 860, borderRadius: R.lg }
          : { width: W.panel, maxWidth: '92%', borderTopLeftRadius: R.lg, borderBottomLeftRadius: R.lg }]}>
        <ScreenWidth value={Math.min(dialog ? W.dialog : W.panel, win.width * 0.92)}>{children}</ScreenWidth>
      </View>
    </View>
  );
}
