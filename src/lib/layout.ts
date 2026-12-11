// Which layout a window gets, and how wide the area a screen is drawn in is. Phones (and the phone builds on
// tablets) always get 'compact' and the whole window, so nothing changes there; only the desktop and web build
// looks at the window width.
import { createContext, useContext } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import { BP } from '../theme';

export type Layout = 'compact' | 'medium' | 'expanded';

export const layoutFor = (width: number): Layout =>
  Platform.OS !== 'web' ? 'compact' : width >= BP.expanded ? 'expanded' : width >= BP.medium ? 'medium' : 'compact';

export function useLayout(): Layout {
  return layoutFor(useWindowDimensions().width);
}

/** True when the window is wide enough for the sidebar, dialogs and side panels. */
export const useWide = () => useLayout() === 'expanded';

// On wide windows a screen sits in a column, a dialog or a side panel narrower than the window. Those holders
// provide their width here, so screens that size things from the width (the hour strip, the year) fit inside.
const ScreenWidthCtx = createContext<number | null>(null);
export const ScreenWidth = ScreenWidthCtx.Provider;

/** The size a screen is drawn at: the window, or on wide windows the column, dialog or panel holding it. */
export function useScreenSize() {
  const win = useWindowDimensions();
  const width = useContext(ScreenWidthCtx);
  return { width: width ?? win.width, height: win.height };
}
