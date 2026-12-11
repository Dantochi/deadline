// Settings → Desktop, shown only in the desktop app: start with the computer, and keep running in the tray (or
// menu bar) when the window is closed, so reminders still arrive. Kept by the Rust core, not in the synced state:
// they belong to this computer.
import { useEffect, useState, type ReactNode } from 'react';
import { BellIcon, PhonesIcon } from '../components/icons';
import { ListRow } from '../components/ListRow';
import { Toggle } from '../components/ui';
import { call, desktopOS, isDesktop, type DesktopPrefs } from './bridge';

export function DesktopSettings({ group }: { group: (label: string, children: ReactNode) => ReactNode }) {
  const [prefs, setPrefs] = useState<DesktopPrefs | null>(null);
  useEffect(() => { call<DesktopPrefs>('get_prefs').then(p => setPrefs(p ?? null)).catch(() => {}); }, []);
  if (!isDesktop || !prefs) return null;
  const set = (next: Partial<DesktopPrefs>) => {
    const all = { ...prefs, ...next };
    setPrefs(all);
    call<DesktopPrefs>('set_prefs', { prefs: all }).then(p => p && setPrefs(p)).catch(() => {});
  };
  const mac = desktopOS === 'macos', system = mac ? 'your Mac' : 'Windows';
  return group('Desktop', <>
    <ListRow icon={c => <PhonesIcon color={c} />} title={`Open when ${system} starts`} sub="Deadline starts quietly in the background"
      right={<Toggle value={prefs.autostart} onValueChange={v => set({ autostart: v })} accessibilityLabel={`Open when ${system} starts`} />} />
    <ListRow icon={c => <BellIcon color={c} />} title={mac ? 'Keep running in the menu bar' : 'Keep running in the tray'} last
      sub="Reminders still arrive when the window is closed"
      right={<Toggle value={prefs.keepInTray} onValueChange={v => set({ keepInTray: v })} accessibilityLabel="Keep running when the window is closed" />} />
  </>);
}
