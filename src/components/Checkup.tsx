// "Set up Deadline", after Uber's account checkup card: how many of the five things that make the app work for
// you are done, as a ring, and the next one to do. Tapping opens a sheet listing all five (ticks on the done ones);
// each opens its screen. Once all five are done it says "All set" for that visit, then stops showing.
import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { BellIcon, BookIcon, CalendarIcon, ChevronIcon, CloudIcon, PeopleIcon } from './icons';
import { Sheet, SheetOption } from './Sheet';
import { Txt, haptic } from './ui';
import { F, R, S, T, statusColor, usePalette } from '../theme';
import { useStore } from '../lib/store';

export type CheckItem = { key: string; label: string; next: string; done: boolean; icon: (c: string) => ReactNode; open: () => void };

/** The five checks, from state the app already has. */
export function useCheckItems({ notifications, onNotifications, backup, partner }: {
  notifications: boolean; onNotifications: () => void; backup: boolean; partner: boolean;
}): CheckItem[] {
  const { state } = useStore();
  return [
    { key: 'notif', label: 'Allow notifications', next: 'allow notifications', done: notifications, icon: c => <BellIcon color={c} />, open: onNotifications },
    { key: 'backup', label: 'Turn on backup', next: 'turn on backup', done: backup, icon: c => <CloudIcon color={c} />, open: () => router.push('/backup') },
    { key: 'partner', label: 'Add an accountability partner', next: 'add a partner', done: partner, icon: c => <PeopleIcon color={c} />, open: () => router.push('/partner') },
    { key: 'career', label: 'Set up Wisdom for your work', next: 'set up Wisdom for your work', done: !!state.career, icon: c => <BookIcon color={c} />, open: () => router.push('/career') },
    { key: 'dates', label: 'Add an important date', next: 'add an important date', done: (state.events ?? []).length > 0, icon: c => <CalendarIcon color={c} />, open: () => router.push('/events') },
  ];
}

export function Ring({ done, total, size = 56 }: { done: number; total: number; size?: number }) {
  const p = usePalette();
  const w = 5, r = (size - w) / 2, c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={p.ahead} strokeWidth={w} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={statusColor(p, 'green')} strokeWidth={w} fill="none" strokeLinecap="round"
          strokeDasharray={`${c} ${c}`} strokeDashoffset={c * (1 - done / total)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </Svg>
      <Txt style={{ fontFamily: F.uiBold, fontSize: T.sm, lineHeight: 18, fontVariant: ['tabular-nums'] }}>{done}/{total}</Txt>
    </View>
  );
}

export function Checkup({ items }: { items: CheckItem[] }) {
  const { state, update } = useStore();
  const p = usePalette();
  const [open, setOpen] = useState(false);
  const done = items.filter(i => i.done).length, all = done === items.length;
  // All done: show "All set" for this visit, then hide the card from the next visit on.
  useEffect(() => { if (all && !state.checkupDone) return () => update(s => ({ ...s, checkupDone: true })); }, [all]); // eslint-disable-line react-hooks/exhaustive-deps
  if (state.checkupDone) return null;
  const next = items.find(i => !i.done);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`Set up Deadline. ${done} of ${items.length} done.${next ? ` Next: ${next.next}.` : ''}`}
        onPress={() => { haptic.tick(); setOpen(true); }}
        style={({ pressed }) => ({ marginTop: S.s4, flexDirection: 'row', alignItems: 'center', gap: S.s4, padding: S.s4, borderRadius: R.md, borderCurve: 'continuous',
          backgroundColor: pressed ? p.line : p.raise2 })}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt style={{ fontFamily: F.uiBold, fontSize: T.lg, lineHeight: 24 }}>{all ? 'All set' : 'Set up Deadline'}</Txt>
          <Txt variant="small" dim>{all ? 'Everything that makes Deadline work for you is on.' : `${done} of ${items.length} done · Next: ${next!.next}`}</Txt>
        </View>
        <Ring done={done} total={items.length} />
      </Pressable>
      <Sheet open={open} title="Set up Deadline" action="Close" onClose={() => setOpen(false)}>
        <View>
          {items.map((it, i) => (
            <SheetOption key={it.key} icon={it.icon(p.ink)} label={it.label} sub={it.done ? 'Done' : undefined} on={it.done} last={i === items.length - 1}
              right={it.done ? undefined : <ChevronIcon size={18} color={p.dim} />}
              onPress={() => { setOpen(false); it.open(); }} />
          ))}
        </View>
      </Sheet>
    </>
  );
}
