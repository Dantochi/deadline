// A day: opened by tapping a date on the Year screen (or from a reminder). Only tasks: today shows every task
// that needs handling (overdue, running, paused, done); other days list the tasks due or running then, due first.
// Press and hold a task for "View on timeline".
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronIcon, CloseIcon } from '../components/icons';
import { TaskFabs } from '../components/Fabs';
import { Enter } from '../components/Motion';
import { PartnerCard, ReviewCard, TaskRow } from '../components/TaskParts';
import { GlassSegment } from '../components/Glass';
import { DateTitle, Section, Txt, haptic } from '../components/ui';
import { dayDetail } from '../lib/calendar';
import { activeTasks, useStore, type Task } from '../lib/store';
import { DAY, addYears, info, parseBirth, ymd } from '../lib/time';
import { F, R, S, T, statusColor, usePalette, type Status } from '../theme';

const GROUP: Record<'red' | 'amber' | 'green', string> = { red: 'Act now', amber: 'Pay attention', green: 'On track' };
const at = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };

export default function Day() {
  const { state } = useStore();
  const p = usePalette();
  const params = useLocalSearchParams<{ date?: string; task?: string }>();
  const today = ymd(new Date());
  const [key, setKey] = useState(params.date ?? today);
  const [dir, setDir] = useState(0);
  const [view, setView] = useState<'Upcoming' | 'Past'>('Upcoming');
  const date = at(key), isToday = key === today, past = key < today;
  const birth = parseBirth(state.birth), first = ymd(birth), last = ymd(addYears(birth, state.life));

  const d = useMemo(() => dayDetail(state, +date), [state, key]); // eslint-disable-line react-hooks/exhaustive-deps
  const move = (n: number) => {
    const next = ymd(new Date(+date + n * DAY));
    if (next < first || next > last) return;
    haptic.tick(); setDir(n); setKey(next);
  };

  const row = (t: Task) => <TaskRow key={t.id} t={t} date={key} />;
  const group = (label: string | undefined, st: Status, list: Task[]) => (list.length ? <Section key={label ?? 'all'} label={label} st={st} count={list.length}>{list.map(row)}</Section> : null);

  // Today: everything that can be acted on. Other days: what that day holds.
  let body: React.ReactNode;
  if (isToday) {
    const act = activeTasks(state), over = act.filter(t => info(t).left < 0), live = act.filter(t => info(t).left >= 0);
    const paused = state.tasks.filter(t => t.pausedAt && !t.done);
    const done = state.tasks.filter(t => t.done).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0));
    // Upcoming and Past, after Uber's Activity: what is still running, then what is finished (newest first), each
    // past task with a one-tap "Do again".
    body = view === 'Upcoming' ? (
      over.length || live.length || paused.length ? <>
        {group('Past deadline', 'red', over)}
        {(['red', 'amber', 'green'] as const).map(st => group(GROUP[st], st, live.filter(t => info(t).st === st)))}
        {group('Paused', 'paused', paused)}
      </> : <NothingUpcoming />
    ) : done.length ? <View style={{ marginTop: S.s4 }}>{done.map(row)}</View>
      : <Txt dim style={{ marginTop: S.s6, textAlign: 'center' }}>Finished tasks show here, each with Do again.</Txt>;
  } else {
    // One plain list, due first (dayDetail already orders it that way).
    body = group(undefined, 'green', d.tasks.map(x => x.t));
  }
  const empty = !isToday && !d.tasks.length;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }}>
      {/* Fixed header: day and arrows to the days either side. */}
      <View style={{ height: 72, flexDirection: 'row', alignItems: 'center', paddingHorizontal: S.page }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous day" onPress={() => move(-1)} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginLeft: -12 }}>
          <ChevronIcon left color={p.ink} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Txt variant="label" dim>{isToday ? 'Today' : date.toLocaleDateString('en-GB', { weekday: 'long' })}</Txt>
          <DateTitle date={date} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Next day" onPress={() => move(1)} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
          <ChevronIcon color={p.ink} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -12 }}>
          <CloseIcon color={p.dim} />
        </Pressable>
      </View>

      {/* Fixed row: the same day as hours. */}
      <ScrollView contentContainerStyle={{ paddingHorizontal: S.page, paddingBottom: 140 }}>
        <Enter id={key} from={{ x: dir * 20 }} duration={200}>
        {/* The weekly review (Sunday and Monday) and the partner's week show here, on today. */}
        {isToday ? <><ReviewCard /><PartnerCard />
          <GlassSegment options={['Upcoming', 'Past'] as const} value={view} onChange={setView} style={{ width: 220, marginTop: S.s3 }} /></> : null}

        {body}

        {empty ? (
          <View style={{ height: 200, alignItems: 'center', justifyContent: 'center', gap: S.s2 }}>
            <Txt variant="h2">A clear day</Txt>
            <Txt dim style={{ textAlign: 'center' }}>{past ? 'Nothing was running on this day.' : 'Nothing is due or running yet.'}</Txt>
          </View>
        ) : null}

        </Enter>
      </ScrollView>

      <TaskFabs onDate={() => router.push({ pathname: '/events', params: { date: key } })}
        onTask={past ? undefined : () => router.push(isToday ? '/new-task' : { pathname: '/new-task', params: { deadline: key, on: key } })} />
    </SafeAreaView>
  );
}

/** Upcoming with nothing in it, after Uber's "You have no upcoming trips" card: a plain line, a link to start,
 *  and a small grid of cells (the app's own picture) instead of an empty page. */
function NothingUpcoming() {
  const p = usePalette();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="No deadlines running. Add a deadline" onPress={() => { haptic.tick(); router.push('/new-task'); }}
      style={({ pressed }) => ({ marginTop: S.s4, flexDirection: 'row', alignItems: 'center', gap: S.s4, padding: S.s4, borderRadius: R.md, borderCurve: 'continuous',
        backgroundColor: pressed ? p.line : p.raise2 })}>
      <View style={{ flex: 1, gap: S.s1 }}>
        <Txt style={{ fontFamily: F.uiBold, fontSize: T.lg, lineHeight: 24 }}>No deadlines running</Txt>
        <Txt variant="meta">Add a deadline →</Txt>
      </View>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: 52, flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {Array.from({ length: 9 }, (_, i) => <View key={i} style={{ width: 14, height: 14, borderRadius: 3, backgroundColor: i < 5 ? p.lived : i === 5 ? statusColor(p, 'green') : p.ahead }} />)}
      </View>
    </Pressable>
  );
}
