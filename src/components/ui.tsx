import * as Haptics from 'expo-haptics';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Switch, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { BTN, F, R, S, T, statusColor, usePalette, type Status, onColor } from '../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckIcon, UndoIcon } from './icons';
import { useLab } from '../lib/labs';

export const haptic = {
  tick: () => Haptics.selectionAsync().catch(() => {}),
  ok: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  warn: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}),
};

type TxtProps = TextProps & { variant?: 'h1' | 'h2' | 'body' | 'label' | 'meta' | 'small' | 'num'; dim?: boolean; color?: string };
export function Txt({ variant = 'body', dim, color, style, ...rest }: TxtProps) {
  const p = usePalette();
  const v: Record<string, TextStyle> = {
    // Inter: tighter tracking on headings (as its own guidance suggests for display sizes), default on body text.
    h1: { fontFamily: F.uiBold, fontSize: T.x5, lineHeight: 40, letterSpacing: -0.8 },
    h2: { fontFamily: F.uiSemi, fontSize: T.xl, lineHeight: 28, letterSpacing: -0.3 },
    body: { fontFamily: F.ui, fontSize: T.base, lineHeight: 26 },
    label: { fontFamily: F.uiSemi, fontSize: T.xs, lineHeight: 16, letterSpacing: 1.2, textTransform: 'uppercase', fontVariant: ['tabular-nums'] },
    meta: { fontFamily: F.ui, fontSize: T.md, lineHeight: 20, fontVariant: ['tabular-nums'] },
    // Small text gets a touch of extra tracking, as optical sizing does for small sizes.
    small: { fontFamily: F.ui, fontSize: T.sm, lineHeight: 18, letterSpacing: 0.1, fontVariant: ['tabular-nums'] },
    // A small number standing on its own (a time, a count): Inter with even-width digits. The dot-matrix face is
    // kept for large numbers (20 pt and up: countdowns, the life number, codes), where it reads well; below that
    // its dots blur together.
    num: { fontFamily: F.uiSemi, fontSize: T.md, lineHeight: 20, fontVariant: ['tabular-nums'] },
  };
  return <Text maxFontSizeMultiplier={2} style={[v[variant], { color: color ?? (dim ? p.dim : p.ink) }, style]} {...rest} />;
}

/** A date as "9 November 2026", in the text font (numbers among words are not set in the dot digits). */
export function DateTitle({ date, size = T.xl, month = 'long', style, color }: { date: Date; size?: number; month?: 'long' | 'short'; style?: StyleProp<TextStyle>; color?: string }) {
  return (
    <Txt numberOfLines={1} color={color} style={[{ fontFamily: F.uiSemi, fontSize: size, lineHeight: size + 7, letterSpacing: size >= 20 ? -0.3 : 0, fontVariant: ['tabular-nums'] }, style]}>
      {date.toLocaleDateString('en-GB', { day: 'numeric', month, year: 'numeric' })}
    </Txt>
  );
}

type BtnProps = PressableProps & { label: string; icon?: ReactNode; kind?: 'primary' | 'pill' | 'ghost'; size?: 'm' | 's'; danger?: boolean; style?: StyleProp<ViewStyle> };
/** Buttons after Uber: full size is 56 tall with an 8-pt corner, black for the main action and grey-filled for the
 *  rest (never outlined); `size="s"` is 36 tall, the same 8-pt corner, for small inline actions (Edit, Open, Do again). */
export function Btn({ label, icon, kind = 'pill', size = 'm', danger, style, onPress, disabled, ...rest }: BtnProps) {
  const p = usePalette();
  const primary = kind === 'primary';
  // Disabled: a grey fill with grey text that still reads (4.7:1 light, 5:1 dark), not a faded button, because
  // disabled buttons here often say what's missing ("Name the task to start").
  const off = !!disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off }}
      disabled={off}
      onPress={e => { haptic.tick(); onPress?.(e); }}
      style={({ pressed }) => [
        styles.btn,
        { minHeight: size === 's' ? BTN.s : BTN.m, borderRadius: R.btn, paddingHorizontal: size === 's' ? 14 : 20,
          backgroundColor: off && kind !== 'ghost' ? p.raise2 : primary ? (danger ? p.redInk : p.ink) : kind === 'pill' ? (pressed ? p.line : p.raise2) : pressed ? p.raise2 : 'transparent',
          opacity: primary && pressed ? 0.86 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        style,
      ]}
      {...rest}
    >
      {icon}
      <Txt style={{ fontFamily: F.uiSemi, fontSize: size === 's' ? T.md : T.base, lineHeight: size === 's' ? 20 : 22 }} color={off ? p.dim : primary ? (danger ? onColor(p.redInk) : p.bg) : danger ? p.redInk : p.ink}>{label}</Txt>
    </Pressable>
  );
}

/** The platform switch in the app's colours: ink when on, a quiet grey track when off. */
export function Toggle({ value, onValueChange, disabled, accessibilityLabel }: { value: boolean; onValueChange: (v: boolean) => void; disabled?: boolean; accessibilityLabel?: string }) {
  const p = usePalette();
  return (
    <Switch value={value} disabled={disabled} accessibilityLabel={accessibilityLabel} onValueChange={v => { haptic.tick(); onValueChange(v); }}
      trackColor={{ false: p.raise2, true: p.ink }} thumbColor={value ? p.bg : p.dim} ios_backgroundColor={p.raise2} style={disabled ? { opacity: 0.4 } : undefined} />
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={() => { haptic.tick(); onPress(); }}
      // Picked: a light fill, an ink outline and a tick. A solid black chip was the heaviest mark on whole screens.
      style={[styles.chip, { flexDirection: 'row', gap: 6, borderColor: on ? p.ink : p.glassEdge, borderTopColor: on ? p.ink : p.glassHi, backgroundColor: on ? p.raise2 : p.glass }]}>
      {on ? <Txt style={{ fontFamily: F.uiBold, fontSize: T.sm, lineHeight: 20 }}>✓</Txt> : null}
      <Txt style={{ fontFamily: F.uiSemi, fontSize: T.md, lineHeight: 20 }}>{label}</Txt>
    </Pressable>
  );
}

/** Status dot with a shape cue (● ◆ ▲) so colour is never the only signal. Red pulses faster. */
export function StatusDot({ st, shapes = true, size = 10 }: { st: Status; shapes?: boolean; size?: number }) {
  const p = usePalette();
  const pulse = useRef(new Animated.Value(1)).current;
  const live = st === 'red' || st === 'amber' || st === 'green';
  useEffect(() => {
    if (!live) return;
    const ms = st === 'red' ? 700 : st === 'amber' ? 1100 : 1500;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 0.45, duration: ms, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: ms, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [st, live, pulse]);
  const c = statusColor(p, st);
  const shape: ViewStyle = !shapes || st === 'green' || !live ? { borderRadius: size / 2 }
    : st === 'amber' ? { borderRadius: 2, transform: [{ rotate: '45deg' }, { scale: 0.82 }] } : {};
  if (shapes && st === 'red') {
    return <Animated.View style={{ opacity: pulse, width: 0, height: 0, borderLeftWidth: size * 0.6, borderRightWidth: size * 0.6, borderBottomWidth: size * 1.05, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: c }} />;
  }
  return <Animated.View style={[{ width: size, height: size, backgroundColor: c, opacity: live ? pulse : 1 }, shape]} />;
}

/** The task's own boxes: weeks (or months for long tasks); spent ones are hollow. */
export function BoxStrip({ n, gone, st }: { n: number; gone: number; st: Status }) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: n }, (_, i) => (
        <View key={i} style={{ width: 12, height: 12, borderRadius: 2, backgroundColor: i < gone ? p.ahead : statusColor(p, st), borderWidth: i < gone ? StyleSheet.hairlineWidth : 0, borderColor: p.line }} />
      ))}
    </View>
  );
}

// Tiny toast, one at a time.
type ToastAction = { label: string; onPress: () => void };
const ToastCtx = createContext<(msg: string, ms?: number, action?: ToastAction) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const p = usePalette();
  const [msg, setMsg] = useState<{ text: string; action?: ToastAction; ms: number; id: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const snackbar = useLab('snackbar');
  // An optional action (e.g. Undo after a delete) keeps the toast up longer and makes it tappable.
  const show = useCallback((m: string, ms = 2600, action?: ToastAction) => {
    const dur = action ? Math.max(ms, 6000) : ms;
    setMsg({ text: m, action, ms: dur, id: Date.now() });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), dur);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && snackbar ? <Snackbar key={msg.id} text={msg.text} action={msg.action} ms={msg.ms} onClose={() => setMsg(null)} /> : null}
      {msg && !snackbar ? (
        <View pointerEvents={msg.action ? 'box-none' : 'none'} style={[styles.toast, { backgroundColor: p.ink, flexDirection: 'row', alignItems: 'center', gap: S.s3 }]} accessibilityLiveRegion="polite">
          <Txt style={{ fontFamily: F.uiSemi, fontSize: T.md, lineHeight: 20, flex: msg.action ? 1 : undefined }} color={p.bg}>{msg.text}</Txt>
          {msg.action ? (
            <Pressable accessibilityRole="button" hitSlop={12} onPress={() => { haptic.tick(); msg.action!.onPress(); setMsg(null); }}>
              <Txt style={{ fontFamily: F.uiBold, fontSize: T.md, lineHeight: 20, textDecorationLine: 'underline' }} color={p.bg}>{msg.action.label}</Txt>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

/** Labs → New toast (Avec / Instagram on Mobbin): dark, at the top under the status bar, with an icon, an Undo
 *  button and a thin line that runs down for as long as Undo stays available. Swipe it up to dismiss. */
function Snackbar({ text, action, ms, onClose }: { text: string; action?: ToastAction; ms: number; onClose: () => void }) {
  const p = usePalette();
  const inset = useSafeAreaInsets();
  const [left] = useState(() => new Animated.Value(1));
  const [y] = useState(() => new Animated.Value(-80));
  useEffect(() => {
    Animated.spring(y, { toValue: 0, useNativeDriver: true, speed: 18, bounciness: 4 }).start();
    Animated.timing(left, { toValue: 0, duration: ms, useNativeDriver: true }).start();
  }, [left, y, ms]);
  const [pan] = useState(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy < -6,
    onPanResponderMove: (_, g) => y.setValue(Math.min(0, g.dy)),
    onPanResponderRelease: (_, g) => (g.dy < -24 ? Animated.timing(y, { toValue: -120, duration: 140, useNativeDriver: true }).start(onClose) : Animated.spring(y, { toValue: 0, useNativeDriver: true }).start()),
  }));
  return (
    <Animated.View {...pan.panHandlers} accessibilityLiveRegion="polite"
      style={{ position: 'absolute', left: 12, right: 12, top: inset.top + 8, transform: [{ translateY: y }], borderRadius: R.md, borderCurve: 'continuous', backgroundColor: p.ink, overflow: 'hidden',
        shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s3, minHeight: 52, paddingLeft: S.s4, paddingRight: action ? S.s2 : S.s4 }}>
        <CheckIcon size={18} color={p.bg} />
        <Txt style={{ flex: 1, fontFamily: F.uiSemi, fontSize: T.md, lineHeight: 20, paddingVertical: S.s3 }} color={p.bg}>{text}</Txt>
        {action ? (
          <Pressable accessibilityRole="button" accessibilityLabel={action.label} hitSlop={8} onPress={() => { haptic.tick(); action.onPress(); onClose(); }}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: S.s3, borderRadius: R.btn, backgroundColor: pressed ? 'rgba(127,127,127,0.35)' : 'rgba(127,127,127,0.2)' })}>
            <UndoIcon size={16} color={p.bg} />
            <Txt style={{ fontFamily: F.uiBold, fontSize: T.md, lineHeight: 20 }} color={p.bg}>{action.label}</Txt>
          </Pressable>
        ) : null}
      </View>
      {/* How long Undo (or the message) stays: a line that runs down. */}
      <Animated.View style={{ height: 3, backgroundColor: statusColor(p, 'green'), transform: [{ scaleX: left }], transformOrigin: 'left' }} />
    </Animated.View>
  );
}

export function Section({ label, st, count, children }: { label?: string; st?: Status; count?: number; children: ReactNode }) {
  const p = usePalette();
  return (
    <View style={{ marginTop: label ? S.s7 : S.s5 }}>
      {label ? <Txt variant="label" color={st ? statusColor(p, st, true) : p.dim} style={{ marginBottom: S.s3 }}>
        {label}{count != null ? <Txt variant="label" dim>{`  ${count}`}</Txt> : null}
      </Txt> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  btn: { borderCurve: 'continuous', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: R.btn, borderCurve: 'continuous', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  toast: { position: 'absolute', left: 20, right: 20, bottom: 110, borderRadius: R.md, borderCurve: 'continuous', paddingHorizontal: 18, paddingVertical: 14 },
});
