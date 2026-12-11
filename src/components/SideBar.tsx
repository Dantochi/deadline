// The tab bar for wide windows (the desktop app): the same tabs, icons, titles and saved order as the bottom
// TabBar, standing down the left edge, with Settings at the foot. Tabs move with the screen reader's actions or
// Settings → Tab order (the press-and-hold drag of the bottom bar is a touch gesture, so it stays on phones).
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import type { ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';
import { SlidersIcon } from './icons';
import { Tap } from './Motion';
import { Txt, haptic } from './ui';
import { TAB_TITLES, fixTabOrder, useStore, type TabName } from '../lib/store';
import { F, R, S, W, usePalette } from '../theme';

type Props = BottomTabBarProps & { icons: Record<TabName, ComponentType<{ color: string }>> };

function Item({ label, on, icon, onPress, a11y }: {
  label: string; on: boolean; icon: (color: string) => React.ReactNode; onPress: () => void;
  a11y?: Partial<React.ComponentProps<typeof Tap>>;
}) {
  const p = usePalette();
  const color = on ? p.ink : p.dim;
  return (
    <Tap scaleTo={0.99} onPress={onPress} {...a11y}
      style={({ hovered, pressed, focused }) => ({
        flexDirection: 'row', alignItems: 'center', gap: S.s3, height: 48, paddingHorizontal: S.s3, borderRadius: R.md, borderCurve: 'continuous',
        backgroundColor: on ? p.glassOn : hovered || pressed ? p.raise2 : 'transparent', borderWidth: 2, borderColor: focused ? p.dim : 'transparent',
      })}>
      {icon(color)}
      <Txt style={{ fontFamily: F.uiSemi }} color={color}>{label}</Txt>
    </Tap>
  );
}

export function SideBar({ state, emitter, navigateToTab, icons }: Props) {
  const { state: s, update } = useStore();
  const p = usePalette();
  const order = fixTabOrder(s.tabOrder);
  const activeName = state.routes[state.index]?.name;
  const open = (name: TabName) => {
    const route = state.routes.find(r => r.name === name);
    if (!route) return;
    const focused = state.routes[state.index]?.key === route.key;
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (!focused && !event.defaultPrevented) navigateToTab(route.key);
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length) return;
    const o = [...order];
    [o[from], o[to]] = [o[to], o[from]];
    update(x => ({ ...x, tabOrder: o }));
  };

  return (
    <View accessibilityRole="tablist" aria-orientation="vertical"
      style={{ width: W.side, paddingHorizontal: S.s3, paddingTop: S.s6, paddingBottom: S.s4, gap: S.s1, backgroundColor: p.bar,
        borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: p.glassHi }}>
      <Txt style={{ fontFamily: F.uiHeavy, paddingHorizontal: S.s3, marginBottom: S.s5 }}>Deadline</Txt>
      {order.map((name, i) => {
        const Icon = icons[name];
        return (
          <Item key={name} label={TAB_TITLES[name]} on={name === activeName} icon={c => <Icon color={c} />}
            onPress={() => { haptic.tick(); open(name); }}
            a11y={{
              accessibilityRole: 'tab', accessibilityState: { selected: name === activeName },
              accessibilityLabel: `${TAB_TITLES[name]}, tab, ${i + 1} of ${order.length}`,
              accessibilityActions: [...(i > 0 ? [{ name: 'moveUp', label: 'Move up' }] : []), ...(i < order.length - 1 ? [{ name: 'moveDown', label: 'Move down' }] : [])],
              onAccessibilityAction: e => move(i, i + (e.nativeEvent.actionName === 'moveUp' ? -1 : 1)),
            }} />
        );
      })}
      <View style={{ flex: 1 }} />
      <Item label="Settings" on={false} icon={c => <SlidersIcon color={c} />} onPress={() => router.push('/settings')}
        a11y={{ accessibilityRole: 'button', accessibilityLabel: 'Settings' }} />
    </View>
  );
}
