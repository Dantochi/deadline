// Design tokens carried over from the prototype. Status colours are fixed (never dynamic colour)
// so they stay distinct for red-green colour blindness.
import { useColorScheme } from 'react-native';

export type Status = 'green' | 'amber' | 'red' | 'paused' | 'done';

const dark = {
  bg: '#0B0C0E', raise: '#15171A', raise2: '#1F2226', line: '#2A2D32',
  ink: '#F1F1EC', dim: '#8C9097', lived: '#4B5058', ahead: '#1B1E22',
  red: '#FF6B3D', amber: '#FFCB47', green: '#3CCFB0',
  redInk: '#FF7A50', amberInk: '#FFCB47', greenInk: '#3CCFB0',
  scrim: 'rgba(0,0,0,0.62)',
  // Frosted glass, drawn without blur: a translucent fill, a hairline edge and a brighter top edge.
  glass: 'rgba(255,255,255,0.06)', glassEdge: 'rgba(255,255,255,0.12)', glassHi: 'rgba(255,255,255,0.22)', glassOn: 'rgba(255,255,255,0.16)',
  bar: '#121417',
  faint: '#5E636B', // past days: clearly grey, still 3.2:1 on the page
  hair: 'rgba(241,241,236,0.12)', // hairline edges and handles: ink at low alpha, so they sit on any surface
};
const light: typeof dark = {
  bg: '#F3F4F5', raise: '#FFFFFF', raise2: '#E8EAEC', line: '#DADDE1',
  ink: '#0F1113', dim: '#62676F', lived: '#A9AEB6', ahead: '#E2E4E7',
  red: '#9F1D12', amber: '#A97800', green: '#0E8A7A',
  redInk: '#9F1D12', amberInk: '#845600', greenInk: '#0A6E61',
  scrim: 'rgba(15,17,19,0.38)',
  glass: 'rgba(255,255,255,0.62)', glassEdge: 'rgba(15,17,19,0.08)', glassHi: 'rgba(255,255,255,0.95)', glassOn: 'rgba(15,17,19,0.08)',
  bar: '#F8F9FA',
  faint: '#868B92', // 3.1:1 on the page
  hair: 'rgba(15,17,19,0.10)',
};
export type Palette = typeof dark;
export const palettes = { dark, light };

export function usePalette(): Palette {
  return useColorScheme() === 'light' ? light : dark;
}

/** A colour as a soft wash: the hex colour at `alpha` (default 14%), for tinted fills behind ink text. */
export const tint = (hex: string, alpha = 0.14) => `${hex.slice(0, 7)}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`;

/** Ink or white, whichever has more contrast on a coloured fill (WCAG relative luminance). */
export function onColor(hex: string, ink = '#0F1113', white = '#FFFFFF') {
  const lum = (h: string) => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  return ratio(hex, ink) >= ratio(hex, white) ? ink : white;
}

export function statusColor(p: Palette, st: Status, ink = false) {
  if (st === 'paused' || st === 'done') return p.dim;
  return ink ? p[`${st}Ink`] : p[st];
}

// 8-point spacing, radius scale, button sizes (icon = label line height, 8px gap).
// Spacing: inside a group 8–12, between groups 48 (at least 3× the inside space), page gutter 24.
export const S = { s1: 4, s2: 8, s3: 12, s4: 16, s5: 24, s6: 32, s7: 48, s8: 64, page: 24 };
// Corner radii by role, measured from shipped iOS apps on Mobbin (Wise, Revolut, Airbnb, Linear, Todoist, Discord…):
// radius grows with the element. Inputs 10–16, cards 9–18, dialogs 16–33, bottom sheets 30–38 (median 32), and 11 of
// 16 primary buttons were capsules. Inside a rounded container, keep corners smaller than the container's.
//   xs   6  day cells, tags, swatches        md 16  cards, option rows, settings groups, toasts
//   sm  12  text inputs, date field, tiles    lg 24  centred dialogs
//   xl  32  bottom sheets
//   btn  8  every button and control, any size: Uber's rectangular look (an 8-pt corner, measured on Mobbin).
//           No pill shapes on anything tappable; `pill` is kept for non-interactive shapes only.
export const R = { xs: 6, sm: 12, md: 16, lg: 24, xl: 32, pill: 999, btn: 8 };
// Containers also set borderCurve: 'continuous' (iOS squircle corners, as system and Mobbin apps draw them;
// Android ignores it).
// Button heights, after Uber: full-size actions 56, small inline actions 36 (a capsule).
export const BTN = { s: 36, m: 56 };

// Wide windows (the desktop app): the sidebar, the reading column the tab screens sit in, centred dialogs for the
// screens that are modals on phones, and the side panel that holds a task or a day beside the list it came from.
// All on the 4-pt base. Phones never use them: useLayout() (lib/layout) is 'compact' there.
export const W = { side: 232, content: 880, dialog: 560, panel: 520 };
// Window widths where the layout changes (the Material window size classes): 'medium' from 600, 'expanded' from 1024.
export const BP = { medium: 600, expanded: 1024 };

// Type scale: one ratio (x1.125, a "major second") from the 17pt body size, so every size relates to every other.
// Line heights sit on the 4pt grid (13 uses 18 for readable small text). Ratio consistency, not any "magic" ratio,
// is what the evidence supports (Ozok & Salvendy 2000; Ngo et al. 2003); the golden ratio has weak support (Green 1995).
export const T = { xs: 12, sm: 13, md: 15, base: 17, lg: 19, xl: 21, x2: 24, x5: 34, x6: 43 };

export const F = {
  // Inter for all text; Doto only for numbers that stand alone (see Txt's `num` variant).
  ui: 'Inter_400Regular',
  uiMedium: 'Inter_500Medium',
  uiSemi: 'Inter_600SemiBold',
  uiBold: 'Inter_700Bold',
  uiHeavy: 'Inter_800ExtraBold',
  dot: 'Doto_800ExtraBold',
};
