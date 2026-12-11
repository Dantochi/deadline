// Date and time fields for the desktop and web build: the same field as on Android (pickers.tsx), opening the
// system's own date or time picker. A native <input> lies invisibly over the field, so a click, the keyboard and
// screen readers all reach the real control.
import { createElement, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { fdate, pad, ymd } from '../lib/time';
import { F, R, palettes, usePalette } from '../theme';
import { DateTitle, Txt } from './ui';

type Props = { value: Date; onChange: (d: Date) => void; mode: 'date' | 'time'; minimumDate?: Date; maximumDate?: Date; label: string };

const hm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export function DateTimeField({ value, onChange, mode, minimumDate, maximumDate, label }: Props) {
  const p = usePalette();
  const input = useRef<HTMLInputElement | null>(null);
  const text = mode === 'date' ? fdate(+value) : hm(value);
  const change = (v: string) => {
    if (!v) return;
    const d = new Date(value);
    if (mode === 'date') {
      const [y, m, day] = v.split('-').map(Number);
      d.setFullYear(y, m - 1, day);
      if ((minimumDate && d < minimumDate) || (maximumDate && d > maximumDate)) return;
    } else {
      const [h, min] = v.split(':').map(Number);
      d.setHours(h, min, 0, 0);
    }
    onChange(d);
  };
  return (
    <View style={[styles.field, { borderColor: p.glassEdge, borderTopColor: p.glassHi, backgroundColor: p.glass }]}>
      {mode === 'date'
        ? <DateTitle date={value} month="short" size={17} style={{ fontFamily: F.uiMedium }} />
        : <Txt style={{ fontFamily: F.dot, fontSize: 20, lineHeight: 24 }}>{text}</Txt>}
      {createElement('input', {
        ref: input, type: mode, 'aria-label': `${label}: ${text}`,
        value: mode === 'date' ? ymd(value) : hm(value),
        min: mode === 'date' && minimumDate ? ymd(minimumDate) : undefined,
        max: mode === 'date' && maximumDate ? ymd(maximumDate) : undefined,
        onChange: (e: { target: HTMLInputElement }) => change(e.target.value),
        onClick: () => { try { input.current?.showPicker?.(); } catch { /* not allowed here: the field still edits */ } },
        style: { position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer', border: 0, padding: 0, margin: 0, colorScheme: p === palettes.dark ? 'dark' : 'light' },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { minHeight: 56, borderRadius: R.sm, borderCurve: 'continuous', borderWidth: 1, paddingHorizontal: 16, justifyContent: 'center' },
});
