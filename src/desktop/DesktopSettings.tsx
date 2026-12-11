// Settings that exist only in the desktop app (DesktopSettings.web.tsx). Phones have none.
import type { ReactNode } from 'react';

export function DesktopSettings(_: { group: (label: string, children: ReactNode) => ReactNode }) {
  return null;
}
