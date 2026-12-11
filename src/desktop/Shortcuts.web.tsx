// Keyboard shortcuts for the desktop app (wide windows):
//   Ctrl/⌘ + N   new task          Ctrl/⌘ + 1…5  the tabs, in your order
//   Ctrl/⌘ + ,   Settings          Esc           close a dialog or side panel
import { router, usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';
import { close } from '../components/DesktopFrame';
import { fixTabOrder, useStore } from '../lib/store';

const TAB_PATHS = ['/', '/year', '/hours', '/timer', '/wisdom'];

export function Shortcuts() {
  const { state } = useStore();
  const pathname = usePathname();
  const live = useRef({ state, pathname });
  useEffect(() => { live.current = { state, pathname }; });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { state: s, pathname: path } = live.current;
      if (!s.onboarded || path.startsWith('/onboarding')) return;
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === 'Escape' && !TAB_PATHS.includes(path)) { e.preventDefault(); close(); return; }
      if (!mod || e.altKey || e.shiftKey) return;
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); if (path !== '/new-task') router.push('/new-task'); }
      else if (e.key === ',') { e.preventDefault(); if (path !== '/settings') router.push('/settings'); }
      else if (/^[1-5]$/.test(e.key)) {
        const name = fixTabOrder(s.tabOrder)[Number(e.key) - 1];
        if (!name) return;
        e.preventDefault();
        router.navigate((name === 'index' ? '/' : `/${name}`) as never);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return null;
}
