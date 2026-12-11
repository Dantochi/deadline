// A bottom sheet after Uber's pattern: a centred bold title, the choices as rows (icon, label, a tick on the chosen
// one) and one full-width button that names the action ("Set deadline", not "Done"). A dimmed backdrop closes it.
import type { ReactNode } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckIcon } from './icons';
import { Tap } from './Motion';
import { Btn, Txt, haptic } from './ui';
import { F, R, S, T, usePalette } from '../theme';

export function Sheet({ open, title, onClose, children, action = 'Done', onAction, secondary, danger }: {
  open: boolean; title: string; onClose: () => void; children: ReactNode;
  /** The button's label: say what it does. */ action?: string; onAction?: () => void;
  /** A grey second button, e.g. Cancel or Not now. */ secondary?: { label: string; onPress: () => void };
  /** The action destroys something: the main button is red. */ danger?: boolean;
}) {
  const p = usePalette();
  const inset = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: p.scrim }} />
        {/* Outer radius 32 with 24 inside, so controls inside use small radii (8–12) or full pills; lifted by a
            soft wide shadow rather than an outline. */}
        <View accessibilityViewIsModal style={{ backgroundColor: p.raise, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, borderCurve: 'continuous', paddingHorizontal: S.page, paddingTop: S.s3, paddingBottom: S.s5 + inset.bottom, gap: S.s4,
          shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 32, shadowOffset: { width: 0, height: -8 }, elevation: 16 }}>
          <View style={{ alignSelf: 'center', width: 36, height: 5, borderRadius: 3, backgroundColor: p.hair }} />
          <Txt accessibilityRole="header" style={{ fontFamily: F.uiBold, fontSize: T.lg, lineHeight: 26, textAlign: 'center' }}>{title}</Txt>
          {children}
          <View style={{ gap: S.s2 }}>
            <Btn kind="primary" danger={danger} label={action} onPress={onAction ?? onClose} />
            {secondary ? <Btn label={secondary.label} onPress={secondary.onPress} /> : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** One choice in a sheet: an icon, a label with an optional line under it, and a tick when chosen. Rows are
 *  separated by hairlines, edge to edge of the text, as in Uber's option sheets. `right` replaces the tick. */
export function SheetOption({ icon, label, sub, on, onPress, right, last }: {
  icon?: ReactNode; label: string; sub?: string; on?: boolean; onPress: () => void; right?: ReactNode; last?: boolean;
}) {
  const p = usePalette();
  return (
    <Tap accessibilityRole="radio" accessibilityState={{ checked: !!on }} accessibilityLabel={sub ? `${label}, ${sub}` : label}
      onPress={() => { haptic.tick(); onPress(); }} scaleTo={0.99}
      style={({ pressed, focused }) => ({ flexDirection: 'row', alignItems: 'center', gap: S.s4, minHeight: 60, paddingHorizontal: S.s2, marginHorizontal: -S.s2,
        borderRadius: R.sm, backgroundColor: pressed ? p.raise2 : 'transparent', borderWidth: 2, borderColor: focused ? p.dim : 'transparent' })}>
      {icon ? <View style={{ width: 24, alignItems: 'center' }}>{icon}</View> : null}
      <View style={{ flex: 1, minWidth: 0, alignSelf: 'stretch', justifyContent: 'center', paddingVertical: S.s2, borderBottomWidth: last ? 0 : 1, borderBottomColor: p.line }}>
        <Txt style={{ fontFamily: on ? F.uiSemi : F.uiMedium }}>{label}</Txt>
        {sub ? <Txt variant="small" dim>{sub}</Txt> : null}
      </View>
      <View style={{ minWidth: 24, alignItems: 'flex-end' }}>{right ?? (on ? <CheckIcon size={20} color={p.ink} /> : null)}</View>
    </Tap>
  );
}
