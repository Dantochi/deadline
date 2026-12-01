// Introducing a feature, after Uber's "Reserve" screen: an illustration, a large bold title, three short benefits
// (icon + one sentence, hairlines between) and one button. The illustrations are drawn in Deadline's own language:
// grid cells like the life grid, ink and the status colours, no stock art.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { Btn, Txt } from './ui';
import { F, R, S, T, statusColor, usePalette } from '../theme';

export type Benefit = { icon: (color: string) => ReactNode; text: string };

export function Benefits({ items }: { items: Benefit[] }) {
  const p = usePalette();
  return (
    <View>
      {items.map((b, i) => (
        <View key={b.text} style={{ flexDirection: 'row', gap: S.s4, alignItems: 'center' }}>
          <View style={{ width: 24, alignItems: 'center' }}>{b.icon(p.ink)}</View>
          <Txt style={{ flex: 1, paddingVertical: S.s3, borderBottomWidth: i === items.length - 1 ? 0 : 1, borderBottomColor: p.line }}>{b.text}</Txt>
        </View>
      ))}
    </View>
  );
}

export function Intro({ art, title, benefits, action, onAction, footer }: {
  art: ArtKind; title: string; benefits: Benefit[]; action: string; onAction: () => void; footer?: ReactNode;
}) {
  return (
    <View style={{ gap: S.s5 }}>
      <Art kind={art} />
      <Txt accessibilityRole="header" style={{ fontFamily: F.uiBold, fontSize: T.x5, lineHeight: 40, letterSpacing: -0.8 }}>{title}</Txt>
      <Benefits items={benefits} />
      <View style={{ gap: S.s2 }}>
        <Btn kind="primary" label={action} onPress={onAction} />
        {footer}
      </View>
    </View>
  );
}

export type ArtKind = 'backup' | 'partner' | 'dictation' | 'dates';

/** A small illustration for a feature, on a soft panel. Decorative: hidden from screen readers. */
export function Art({ kind, height = 168 }: { kind: ArtKind; height?: number }) {
  const p = usePalette();
  const green = statusColor(p, 'green');
  const cells = (x: number, y: number, cols: number, rows: number, size: number, fill: (i: number) => string) => (
    <G>{Array.from({ length: cols * rows }, (_, i) => (
      <Rect key={i} x={x + (i % cols) * (size + 3)} y={y + Math.floor(i / cols) * (size + 3)} width={size} height={size} rx={2} fill={fill(i)} />
    ))}</G>
  );
  let body: ReactNode;
  if (kind === 'backup') {
    const phone = (x: number, lit: number) => (
      <G>
        <Rect x={x} y={22} width={78} height={124} rx={14} fill={p.raise} stroke={p.ink} strokeWidth={2} />
        {cells(x + 12, 40, 5, 7, 9, i => (i < lit ? p.lived : i === lit ? green : p.ahead))}
      </G>
    );
    body = (
      <G>
        {phone(58, 21)}{phone(184, 21)}
        <Path d="M142 66c8-12 26-12 36 0" stroke={p.ink} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        <Path d="M172 58l6 8-9 2" stroke={p.ink} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M178 102c-8 12-26 12-36 0" stroke={p.ink} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        <Path d="M148 110l-6-8 9-2" stroke={p.ink} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx={160} cy={84} r={15} fill={p.ink} />
        <Rect x={153} y={83} width={14} height={10} rx={2} fill={p.bg} />
        <Path d="M156 83v-3a4 4 0 018 0v3" stroke={p.bg} strokeWidth={2} fill="none" />
      </G>
    );
  } else if (kind === 'partner') {
    const week = (x: number, y: number, face: string, done: number) => (
      <G>
        <Rect x={x} y={y} width={176} height={58} rx={14} fill={p.raise} stroke={p.line} strokeWidth={1.5} />
        <Circle cx={x + 28} cy={y + 29} r={14} fill={face} />
        {cells(x + 52, y + 22, 7, 1, 14, i => (i < done ? green : p.ahead))}
      </G>
    );
    body = <G>{week(28, 26, p.lived, 5)}{week(116, 86, p.ink, 3)}</G>;
  } else if (kind === 'dates') {
    // A stretch of the life grid with a few weeks marked in event colours.
    const marks: Record<number, string> = { 9: '#4C8DFF', 23: '#FF5FA2', 24: '#FF5FA2', 25: '#FF5FA2', 41: '#D9B48F', 58: '#7B6CFF', 63: '#3FC5F0', 87: '#3FC5F0', 104: '#B26BFF' };
    body = cells(13, 39, 20, 6, 12, i => marks[i] ?? (i < 54 ? p.lived : p.raise));
  } else {
    const bars = [10, 18, 28, 16, 34, 22, 12, 26, 8];
    body = (
      <G>
        {bars.map((h, i) => <Rect key={`l${i}`} x={36 + i * 11} y={84 - h} width={7} height={h * 2} rx={3} fill={i === 4 ? green : p.lived} />)}
        {bars.slice().reverse().map((h, i) => <Rect key={`r${i}`} x={186 + i * 11} y={84 - h} width={7} height={h * 2} rx={3} fill={i === 4 ? green : p.lived} />)}
        <Rect x={142} y={30} width={36} height={66} rx={18} fill={p.ink} />
        <Path d="M128 80a32 32 0 0064 0M160 112v24M146 136h28" stroke={p.ink} strokeWidth={3} fill="none" strokeLinecap="round" />
      </G>
    );
  }
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ height, borderRadius: R.md, borderCurve: 'continuous', backgroundColor: p.raise2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      <Svg width="100%" height="100%" viewBox="0 0 320 168" preserveAspectRatio="xMidYMid meet">{body}</Svg>
    </View>
  );
}
