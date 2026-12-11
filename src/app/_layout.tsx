import { Doto_800ExtraBold } from '@expo-google-fonts/doto/800ExtraBold';
import { useFonts } from '@expo-google-fonts/inter/useFonts';
// Each weight by its own path, so only these five Inter files are bundled (the package index pulls in all 18).
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import * as Notifications from 'expo-notifications';
import { Stack, router, useNavigationContainerRef } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, type ReactElement } from 'react';
import { AppState, Appearance, BackHandler, Platform, View, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DailyBrief } from '../components/DailyBrief';
import { DesktopFrame } from '../components/DesktopFrame';
import { Shortcuts } from '../desktop/Shortcuts';
import { useWide } from '../lib/layout';
import { PairPrompt } from '../components/PairPrompt';
import { SyncProvider } from '../lib/cloud';
import { ToastProvider, useToast } from '../components/ui';
import { reschedule } from '../lib/notifications';
import { PartnerProvider } from '../lib/partner';
import { refreshWidgets } from '../widgets/sync';
import { StoreProvider, useStore } from '../lib/store';
import { usePalette } from '../theme';

function ReminderSync() {
  const { state, ready } = useStore();
  const latest = useRef(state);
  latest.current = state;
  // Reschedule reminders and redraw widgets only when something they show changes (not on scrolling, opening the
  // review, etc.), debounced, and whenever the app comes back.
  const notifKey = JSON.stringify([state.onboarded, state.tasks, state.digest, state.partner, state.shapes]);
  const widgetKey = JSON.stringify([state.tasks, state.events, state.birth, state.life, state.shapes, state.appearance]);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => { reschedule(latest.current).catch(() => {}); }, 800);
    return () => clearTimeout(t);
  }, [notifKey, ready]);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => { refreshWidgets(latest.current).catch(() => {}); }, 1200);
    return () => clearTimeout(t);
  }, [widgetKey, ready]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => { if (s === 'active') { reschedule(latest.current).catch(() => {}); refreshWidgets(latest.current).catch(() => {}); } });
    return () => sub.remove();
  }, []);
  return null;
}

// Tapping a notification opens the screen it is about (tasks for reminders and digests, the weekly review on Sunday).
function NotificationLinks() {
  useEffect(() => {
    const open = (r: Notifications.NotificationResponse | null) => {
      const url = r?.notification.request.content.data?.url;
      if (typeof url === 'string') router.push(url as never);
    };
    // On a cold start, wait a moment so the navigator is mounted before pushing.
    Notifications.getLastNotificationResponseAsync().then(r => setTimeout(() => open(r), 400)).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, []);
  return null;
}

// Android back button: while there is somewhere to go back to, the navigator handles it (one screen or tab at a
// time). At the start, the first press only shows a hint; a second press within 2 s closes the app.
function BackToExit() {
  const nav = useNavigationContainerRef();
  const toast = useToast();
  const armed = useRef(0);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (nav.isReady() && nav.canGoBack()) return false;
      if (Date.now() - armed.current < 2000) { BackHandler.exitApp(); return true; }
      armed.current = Date.now();
      toast('Press back again to exit', 2000);
      return true;
    });
    return () => sub.remove();
  }, [nav, toast]);
  return null;
}

// Modals on phones; on wide windows (the desktop app) they open as centred dialogs, and a task or a day as a side
// panel, over the screen they came from (DesktopFrame).
const DIALOGS = ['new-task', 'settings', 'wallpaper', 'partner', 'events', 'widgets', 'review', 'career', 'backup'] as const;
const PANELS: readonly string[] = ['day', 'task'];
const overlay = { presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } } as const;
const framed = ({ route, children }: { route: { name: string }; children: ReactElement }) =>
  (DIALOGS as readonly string[]).includes(route.name) ? <DesktopFrame kind="dialog">{children}</DesktopFrame>
    : PANELS.includes(route.name) ? <DesktopFrame kind="panel">{children}</DesktopFrame> : children;

function Shell() {
  const { ready, state } = useStore();
  const wide = useWide();
  // Light text on dark costs legibility in bright light, especially for older eyes, while dark helps at night,
  // so the default follows the phone (which can switch at sunset) and people can override it.
  useEffect(() => {
    Appearance.setColorScheme(state.appearance === 'light' || state.appearance === 'dark' ? state.appearance : 'unspecified');
  }, [state.appearance]);
  const p = usePalette();
  const scheme = useColorScheme();
  if (!ready) return <View style={{ flex: 1, backgroundColor: p.bg }} />;
  return (
    <>
      <StatusBar style={scheme === 'light' ? 'dark' : 'light'} />
      <ReminderSync />
      <NotificationLinks />
      <BackToExit />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: p.bg } }} screenLayout={wide ? framed : undefined}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        {DIALOGS.map(name => <Stack.Screen key={name} name={name} options={wide ? overlay : { presentation: 'modal' }} />)}
        <Stack.Screen name="day" options={wide ? overlay : undefined} />
        <Stack.Screen name="task" options={wide ? overlay : undefined} />
      </Stack>
      {wide ? <Shortcuts /> : null}
      <DailyBrief />
      <PairPrompt />
    </>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold, Doto_800ExtraBold,
  });
  const p = usePalette();
  if (!loaded) return <View style={{ flex: 1, backgroundColor: p.bg }} />;
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <ToastProvider>
          <PartnerProvider>
            <SyncProvider>
              <Shell />
            </SyncProvider>
          </PartnerProvider>
        </ToastProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
