// A list row after Uber's settings and account lists: a black icon, a bold title, one short grey line, and a
// chevron when the row opens something (the whole row is the button). Rows that hold a control (a switch, a
// stepper) put it on the right instead; `below` holds wider controls under the text. Hairlines run under the text.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { ChevronIcon } from './icons';
import { Tap } from './Motion';
import { Txt, haptic } from './ui';
import { F, R, S, usePalette } from '../theme';

export function ListRow({ icon, title, sub, onPress, right, below, danger, last }: {
  icon: (color: string) => ReactNode; title: string; sub?: string; onPress?: () => void; right?: ReactNode; below?: ReactNode;
  danger?: boolean; last?: boolean;
}) {
  const p = usePalette();
  const ink = danger ? p.redInk : p.ink;
  const body = (pressed = false, focused = false) => (
    <View style={{ flexDirection: 'row', gap: S.s4, paddingHorizontal: S.s2, marginHorizontal: -S.s2, borderRadius: R.sm,
      backgroundColor: pressed ? p.raise2 : 'transparent', borderWidth: 2, borderColor: focused ? p.dim : 'transparent' }}>
      <View style={{ width: 24, paddingTop: S.s4 + 1, alignItems: 'center' }}>{icon(ink)}</View>
      <View style={{ flex: 1, minWidth: 0, paddingVertical: S.s3, gap: S.s2, borderBottomWidth: last ? 0 : 1, borderBottomColor: p.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s3, minHeight: 40 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt color={ink} style={{ fontFamily: F.uiSemi }}>{title}</Txt>
            {sub ? <Txt variant="small" dim numberOfLines={2}>{sub}</Txt> : null}
          </View>
          {right ?? (onPress && !danger ? <ChevronIcon size={18} color={p.dim} /> : null)}
        </View>
        {below}
      </View>
    </View>
  );
  if (!onPress) return body();
  return (
    <Tap accessibilityRole="button" accessibilityLabel={sub ? `${title}, ${sub}` : title} scaleTo={0.99} onPress={() => { haptic.tick(); onPress(); }}>
      {({ pressed, hovered, focused }) => body(pressed || hovered, focused)}
    </Tap>
  );
}
