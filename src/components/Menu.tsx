// A menu that opens over the screen, anchored to what was pressed (Instagram / Craft / stoic. on Mobbin): icon and
// label rows, an optional divider, destructive items last in red. Tapping outside closes it.
import type { ReactNode } from 'react';
import { Modal, Pressable, View, useWindowDimensions } from 'react-native';
import { CheckIcon } from './icons';
import { Txt, haptic } from './ui';
import { F, R, S, usePalette } from '../theme';

export type MenuItem = { label: string; icon?: (color: string) => ReactNode; onPress: () => void; danger?: boolean; checked?: boolean; divider?: boolean };
export type Anchor = { x: number; y: number; w: number; h: number };

const W = 248, ROW = 48;

export function Menu({ open, anchor, items, onClose, title }: { open: boolean; anchor: Anchor | null; items: MenuItem[]; onClose: () => void; title?: string }) {
  const p = usePalette();
  const { width, height } = useWindowDimensions();
  if (!open || !anchor) return null;
  const h = items.length * ROW + (title ? 36 : 0) + S.s2;
  // Below the anchor if it fits, otherwise above it; right edges line up, kept on screen.
  const top = anchor.y + anchor.h + h + 16 < height ? anchor.y + anchor.h + 4 : Math.max(16, anchor.y - h - 4);
  const left = Math.min(width - W - 12, Math.max(12, anchor.x + anchor.w - W));
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.12)' }}>
        <View accessibilityViewIsModal accessibilityRole="menu" style={{ position: 'absolute', top, left, width: W, paddingVertical: S.s1, borderRadius: R.md, borderCurve: 'continuous',
          backgroundColor: p.raise, borderWidth: 1, borderColor: p.line, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 8 }, elevation: 12 }}>
          {title ? <Txt variant="small" dim style={{ paddingHorizontal: S.s4, height: 36, textAlignVertical: 'center', lineHeight: 36 }}>{title}</Txt> : null}
          {items.map(it => {
            const c = it.danger ? p.redInk : p.ink;
            return (
              <Pressable key={it.label} accessibilityRole="menuitem" accessibilityState={it.checked != null ? { checked: it.checked } : undefined}
                onPress={() => { haptic.tick(); onClose(); it.onPress(); }}
                style={({ pressed }) => ({ height: ROW, flexDirection: 'row', alignItems: 'center', gap: S.s3, paddingHorizontal: S.s4, backgroundColor: pressed ? p.raise2 : 'transparent',
                  borderTopWidth: it.divider ? 1 : 0, borderTopColor: p.line })}>
                <View style={{ width: 22, alignItems: 'center' }}>{it.icon ? it.icon(c) : null}</View>
                <Txt color={c} style={{ flex: 1, fontFamily: it.checked ? F.uiSemi : F.uiMedium }} numberOfLines={1}>{it.label}</Txt>
                {it.checked ? <CheckIcon size={18} color={p.ink} /> : null}
              </Pressable>
            );
          })}
        </View>
      </Pressable>
    </Modal>
  );
}
