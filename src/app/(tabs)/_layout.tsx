import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import { CalendarIcon, ClockIcon, GridIcon, HourglassIcon, QuoteIcon } from '../../components/icons';
import { SideBar } from '../../components/SideBar';
import { TabBar } from '../../components/TabBar';
import { ScreenWidth, useWide } from '../../lib/layout';
import { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { TAB_TITLES, fixTabOrder, useStore } from '../../lib/store';
import { W, usePalette } from '../../theme';

const ICONS = { index: GridIcon, year: CalendarIcon, hours: ClockIcon, timer: HourglassIcon, wisdom: QuoteIcon };

export default function TabsLayout() {
  const { state } = useStore();
  const p = usePalette();
  const wide = useWide();
  const win = useWindowDimensions();
  // The screens keep the order they had at launch (so the app opens on the first tab); the bar follows changes live.
  const [order] = useState(() => fixTabOrder(state.tabOrder));
  if (!state.onboarded) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      // Screens are declared in the saved order, so the first one is where the app opens. The bar itself (TabBar)
      // follows the order live, so reordering never reloads the tabs or loses your place.
      // Back returns to the tab you were on before, step by step, not straight to the first tab.
      backBehavior="history"
      // Wide windows (the desktop app): the bar becomes a sidebar, and each tab sits in a centred reading column.
      tabBar={props => (wide ? <SideBar {...props} icons={ICONS} /> : <TabBar {...props} icons={ICONS} />)}
      screenLayout={wide ? ({ children }) => (
        <ScreenWidth value={Math.min(win.width - W.side, W.content)}>
          <View style={{ flex: 1, width: '100%', maxWidth: W.content, alignSelf: 'center' }}>{children}</View>
        </ScreenWidth>
      ) : undefined}
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        tabBarPosition: wide ? 'left' : 'bottom',
        sceneStyle: { backgroundColor: p.bg },
      }}
    >
      {order.map(name => {
        const Icon = ICONS[name];
        return <Tabs.Screen key={name} name={name} options={{ title: TAB_TITLES[name], tabBarIcon: ({ color }) => <Icon color={String(color ?? p.dim)} /> }} />;
      })}
    </Tabs>
  );
}
