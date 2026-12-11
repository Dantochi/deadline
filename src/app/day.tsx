// A day: opened by tapping a date on the Year screen (or from a reminder). Only tasks: today shows every task
// that needs handling (overdue, running, paused, done); other days list the tasks due or running then, due first.
// Press and hold a task for "View on timeline".
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, ScrollView, TextInput, View, type TextStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronIcon, CloseIcon, SearchIcon, SlidersIcon } from '../components/icons';
import { Menu, type Anchor } from '../components/Menu';
import { useLab } from '../lib/labs';
import { SORTS, countKinds, filterTasks, matches, sortTasks, type DayFilter, type DaySort } from '../lib/taskQuery';
import { TaskFabs } from '../components/Fabs';
import { Enter } from '../components/Motion';
import { PartnerCard, ReviewCard, TaskRow } from '../components/TaskParts';
import { GlassSegment } from '../components/Glass';
import { Btn, Chip, DateTitle, Section, Txt, haptic } from '../components/ui';
import { dayDetail } from '../lib/calendar';
import { activeTasks, useStore, type Task } from '../lib/store';
import { DAY, addYears, info, parseBirth, ymd } from '../lib/time';
import { F, R, S, T, statusColor, usePalette, type Status } from '../theme';

const GROUP: Record<'red' | 'amber' | 'green', string> = { red: 'Act now', amber: 'Pay attention', green: 'On track' };
// The browser's focus outline on the search field (web builds only; React Native's types don't list 'none').
const WEB_NO_OUTLINE = (Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as TextStyle;
const at = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };

export default function Day() {
  const { state, update } = useStore();
  const p = usePalette();
  const params = useLocalSearchParams<{ date?: string; task?: string }>();
  const today = ymd(new Date());
  const [key, setKey] = useState(params.date ?? today);
  const [dir, setDir] = useState(0);
  const [view, setView] = useState<'Upcoming' | 'Past'>('Upcoming');
  // Labs → Search and filter, Sort menu.
  const searchOn = useLab('search'), sortOn = useLab('sort');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DayFilter>('all');
  const [sortAt, setSortAt] = useState<Anchor | null>(null);
  const sortRef = useRef<ComponentRef<typeof View>>(null);
  const sort: DaySort = sortOn ? state.daySort ?? 'urgency' : 'urgency';
  const counts = countKinds([...activeTasks(state), ...state.tasks.filter(t => t.pausedAt && !t.done)]);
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
    const done = state.tasks.filter(t => t.done && (!searchOn || matches(t, query))).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0));
    // With a search, a filter or a sort other than "Most urgent", today's list is one flat list instead of groups.
    const upcoming = [...act, ...paused];
    const flat = (searchOn && (query.trim() !== '' || filter !== 'all')) || sort !== 'urgency';
    const shown = flat ? sortTasks(searchOn ? filterTasks(upcoming, query, filter) : upcoming, sort) : [];
    // Upcoming and Past, after Uber's Activity: what is still running, then what is finished (newest first), each
    // past task with a one-tap "Do again".
    body = view === 'Upcoming' && flat ? (
      shown.length ? <View style={{ marginTop: S.s4 }}>{shown.map(row)}</View>
        : <Txt dim style={{ marginTop: S.s6, textAlign: 'center' }}>{query.trim() ? `No tasks match “${query.trim()}”` : 'No tasks here'}</Txt>
    ) : view === 'Upcoming' ? (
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
          <GlassSegment options={['Upcoming', 'Past'] as const} value={view} onChange={setView} style={{ width: 220, marginTop: S.s3 }} />
          {searchOn || (sortOn && view === 'Upcoming') ? (
            <View style={{ flexDirection: 'row', gap: S.s2, marginTop: S.s3 }}>
              {searchOn ? (
                // A search field (Partiful / DICE): magnifier, the text, and a clear button once something is typed.
                <View style={{ flex: 1, height: 44, flexDirection: 'row', alignItems: 'center', gap: S.s2, paddingHorizontal: S.s3, borderRadius: R.btn, backgroundColor: p.raise2 }}>
                  <SearchIcon size={18} color={p.dim} />
                  <TextInput value={query} onChangeText={setQuery} placeholder={view === 'Past' ? 'Search finished tasks' : 'Search tasks'} placeholderTextColor={p.dim}
                    accessibilityLabel="Search tasks" returnKeyType="search" maxFontSizeMultiplier={1.6}
                    style={[{ flex: 1, minWidth: 0, color: p.ink, fontFamily: F.uiMedium, fontSize: T.base, paddingVertical: 0 }, WEB_NO_OUTLINE]} />
                  {query ? <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10} onPress={() => setQuery('')}><CloseIcon size={18} color={p.dim} /></Pressable> : null}
                </View>
              ) : <View style={{ flex: 1 }} />}
              {sortOn && view === 'Upcoming' ? (
                <View ref={sortRef} collapsable={false}>
                  <Btn size="s" label="Sort" accessibilityLabel={`Sort: ${SORTS.find(x => x.key === sort)!.label}`} icon={<SlidersIcon color={p.ink} size={16} />}
                    style={{ minHeight: 44 }} onPress={() => sortRef.current?.measureInWindow((x, y, w, h) => setSortAt({ x, y, w, h }))} />
                </View>
              ) : null}
            </View>
          ) : null}
          {searchOn && view === 'Upcoming' ? (
            // Filter chips with counts.
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.s2, marginTop: S.s2 }}>
              {([['all', 'All'], ['overdue', 'Overdue'], ['running', 'Running'], ['paused', 'Paused']] as const).map(([k, l]) => (
                <Chip key={k} label={`${l} ${counts[k]}`} on={filter === k} onPress={() => setFilter(k)} />
              ))}
            </ScrollView>
          ) : null}
          <Menu open={!!sortAt} anchor={sortAt} title="Sort by" onClose={() => setSortAt(null)}
            items={SORTS.map(o => ({ label: o.label, checked: sort === o.key, onPress: () => update(st => ({ ...st, daySort: o.key })) }))} />
        </> : null}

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
