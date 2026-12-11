// Important dates: the days shown on the life grid. Opened from Settings, from a tapped week on the Life screen
// (?week=N fills in that week's date) or a day page (?date=YYYY-MM-DD).
//
// Built from Mobbin references and the seven principles:
// - Hierarchy and scale: the view switch is the title itself, "Next / Past" at 34 pt (Canopi). The soonest date gets
//   a countdown tile with the number in the dot face (Snapchat, Joi), because how far away it is is what people
//   come to check.
// - Alignment: every other date sits in one list grouped by month (Next) or year (Past), as in Meetup and Oura. Each
//   row has a fixed date column, the day in dot digits over the month, so dates scan down one line.
// - Colour and contrast: the date's own colour fills the tile and a bar beside each row. Distances within 30 days
//   are ink and semibold; the rest are grey.
// - White space and typography: nothing above the content but the title and a + button. Bold sentence-case section
//   headings, no uppercase labels.
// - Editing is its own view, not a card pushed into the list (Google Calendar): a large name field, icon rows, and
//   one main action in a bar at the bottom.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type TextStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CalendarIcon, CheckIcon, CloseIcon, EyeIcon, HourglassIcon, PlusIcon, RepeatIcon, TrashIcon } from '../components/icons';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { Intro } from '../components/Intro';
import { useLab } from '../lib/labs';
import { ListRow } from '../components/ListRow';
import { Tap } from '../components/Motion';
import { DateTimeField } from '../components/pickers';
import { Btn, Toggle, Txt, haptic, useToast } from '../components/ui';
import { EVENT_COLORS, eventCount, eventDistance, eventOccurrence, type LifeEvent } from '../lib/events';
import { uid, useStore } from '../lib/store';
import { addYears, ageYears, fdate, parseBirth, weekStart, ymd } from '../lib/time';
import { F, R, S, T, onColor, usePalette } from '../theme';

const at = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const SOON = 30; // days: closer than this reads in ink
// The browser's focus outline on the name field (web builds only; React Native's types don't list 'none').
const WEB_NO_OUTLINE = (Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as TextStyle;

/** What a date is, in a few words: "Every year · since 1965", "1 Dec 2019 – 5 Jun 2023", "age 22". */
function describe(e: LifeEvent, birth: Date) {
  if (e.yearly) return `Every year · since ${at(e.date).getFullYear()}`;
  if (e.end) return `${fdate(+at(e.date))} – ${fdate(+at(e.end))}`;
  return `age ${ageYears(birth, at(e.date))}`;
}

// ———————————————————————————————————————————— Editor ————————————————————————————————————————————

function Editor({ initial, onDone }: { initial: LifeEvent; onDone: () => void }) {
  const { state, update } = useStore();
  const toast = useToast();
  const p = usePalette();
  const [ev, setEv] = useState(initial);
  const [armDelete, setArmDelete] = useState(false);
  const confirmOn = useLab('confirm');
  const [ask, setAsk] = useState(false);
  const birth = parseBirth(state.birth), last = addYears(birth, state.life);
  const exists = (state.events ?? []).some(e => e.id === ev.id);

  const save = () => {
    if (!ev.title.trim()) return toast('Give it a name');
    if (ev.end && ev.end < ev.date) return toast('The end is before the start');
    const clean = { ...ev, title: ev.title.trim().slice(0, 60) };
    update(s => ({ ...s, events: exists ? (s.events ?? []).map(e => (e.id === ev.id ? clean : e)) : [...(s.events ?? []), clean] }));
    haptic.ok();
    toast(at(ev.date) < new Date() && !state.showLived && !ev.yearly
      ? 'Saved. Turn on Show weeks already lived to see past dates.' : 'Saved to your life grid');
    onDone();
  };
  const dateField = (label: string, value: Date, onChange: (d: Date) => void, min?: Date) => (
    <View style={{ width: 160 }}><DateTimeField label={label} mode="date" value={value} minimumDate={min} maximumDate={last} onChange={onChange} /></View>
  );
  // What saving will do, in one line, so the result is clear before the button.
  const preview = `${ev.yearly ? 'Every year on your grid' : `On your grid at age ${ageYears(birth, at(ev.date))}`} · ${eventDistance(ev).label.toLowerCase()}`;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s1, paddingHorizontal: S.page, paddingTop: S.s2 }}>
        <Tap accessibilityRole="button" accessibilityLabel="Back to important dates" onPress={onDone} hitSlop={6}
          style={({ pressed }) => ({ width: 44, height: 44, marginLeft: -12, borderRadius: R.btn, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? p.raise2 : 'transparent' })}>
          <CloseIcon color={p.dim} />
        </Tap>
        <Txt variant="meta" dim style={{ flex: 1 }}>{exists ? 'Edit date' : 'New date'}</Txt>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: S.page, paddingTop: S.s3, paddingBottom: S.s7, gap: S.s6 }} keyboardShouldPersistTaps="handled">
        {/* The name is the largest thing on the screen, in open space. */}
        <TextInput value={ev.title} onChangeText={title => setEv({ ...ev, title })} placeholder="e.g. Mum’s birthday"
          placeholderTextColor={p.dim} maxLength={60} maxFontSizeMultiplier={1.6} autoFocus={!exists} accessibilityLabel="Name"
          style={[{ fontFamily: F.uiBold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5, color: p.ink, paddingVertical: S.s1 }, WEB_NO_OUTLINE]} />

        <View>
          <ListRow icon={c => <CalendarIcon color={c} />} title={ev.end ? 'From' : 'Date'}
            right={dateField('Date', at(ev.date), d => setEv({ ...ev, date: ymd(d), end: ev.end && ev.end < ymd(d) ? ymd(d) : ev.end }), ev.yearly ? undefined : birth)} />
          <ListRow icon={c => <RepeatIcon color={c} />} title="Every year" sub="Birthdays and anniversaries"
            right={<Toggle value={!!ev.yearly} onValueChange={yearly => setEv({ ...ev, yearly })} accessibilityLabel="Every year" />} />
          <ListRow icon={c => <HourglassIcon color={c} />} title="Lasts longer than a day" sub={ev.end ? undefined : 'University, a trip, a job'} last
            right={<Toggle value={!!ev.end} onValueChange={v => setEv({ ...ev, end: v ? ymd(new Date(+at(ev.date) + 30 * 864e5)) : null })} accessibilityLabel="Lasts longer than a day" />}
            below={ev.end ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s3 }}>
              <Txt style={{ flex: 1 }}>Until</Txt>{dateField('End date', at(ev.end), d => setEv({ ...ev, end: ymd(d) }), at(ev.date))}
            </View> : undefined} />
        </View>

        <View style={{ gap: S.s3 }}>
          <Txt style={{ fontFamily: F.uiBold, fontSize: T.lg, lineHeight: 24 }}>Colour</Txt>
          {/* Rounded squares, like the weeks they colour on the grid. */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.s2 }}>
            {EVENT_COLORS.map(c => {
              const on = ev.color === c.hex;
              return (
                <Pressable key={c.hex} accessibilityRole="radio" accessibilityLabel={c.name} accessibilityState={{ selected: on }}
                  onPress={() => { haptic.tick(); setEv({ ...ev, color: c.hex }); }}
                  style={{ width: 44, height: 44, borderRadius: R.btn, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: on ? p.ink : 'transparent' }}>
                  <View style={{ width: 32, height: 32, borderRadius: R.xs, backgroundColor: c.hex, alignItems: 'center', justifyContent: 'center' }}>
                    {on ? <CheckIcon size={16} color={onColor(c.hex)} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Txt variant="meta" dim>{preview}</Txt>
      </ScrollView>

      {/* One main action in a bar that stays above the keyboard; the way out (or delete, in red) under it. */}
      <View style={{ gap: S.s2, paddingHorizontal: S.page, paddingTop: S.s3, paddingBottom: S.s3, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: p.line, backgroundColor: p.bg }}>
        <Btn kind="primary" label={exists ? 'Save changes' : 'Add to my life grid'} onPress={save} />
        {exists ? (
          <Btn danger label={armDelete ? 'Tap again to delete' : 'Delete this date'} onPress={() => {
            if (confirmOn) { haptic.warn(); setAsk(true); return; }
            if (!armDelete) { setArmDelete(true); haptic.warn(); return; }
            update(s => ({ ...s, events: (s.events ?? []).filter(e => e.id !== ev.id) }));
            onDone();
          }} />
        ) : <Btn label="Cancel" onPress={onDone} />}
      </View>
      <ConfirmSheet open={ask} title="Delete this date?" message={`${ev.title.trim() || 'This date'} comes off your life grid. This can’t be undone.`}
        action="Delete date" icon={c => <TrashIcon color={c} size={26} />} onClose={() => setAsk(false)}
        onConfirm={() => { update(s => ({ ...s, events: (s.events ?? []).filter(e => e.id !== ev.id) })); onDone(); }} />
    </KeyboardAvoidingView>
  );
}

// ———————————————————————————————————————————— List ————————————————————————————————————————————

/** The countdown tile for the soonest (or latest) date: its colour, the number in dot digits, the unit. */
function Hero({ e, birth, onPress }: { e: LifeEvent; birth: Date; onPress: () => void }) {
  const p = usePalette();
  const c = eventCount(e), ink = onColor(e.color), when = eventOccurrence(e);
  return (
    <Tap accessibilityRole="button" accessibilityLabel={`${e.title}, ${eventDistance(e).label}, ${fdate(+when)}. Edit`} onPress={() => { haptic.tick(); onPress(); }} scaleTo={0.98}>
      {({ pressed }) => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s4, padding: S.s3, marginHorizontal: -S.s3, borderRadius: R.md, borderCurve: 'continuous', backgroundColor: pressed ? p.raise2 : 'transparent' }}>
          <View style={{ width: 104, height: 104, borderRadius: R.md, borderCurve: 'continuous', backgroundColor: e.color, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
            {c.value ? <Txt color={ink} allowFontScaling={false} style={{ fontFamily: F.dot, fontSize: c.value.length > 2 ? 34 : 44, lineHeight: 50 }}>{c.value}</Txt> : null}
            <Txt color={ink} allowFontScaling={false} style={{ fontFamily: F.uiBold, fontSize: c.value ? T.xs : T.lg, letterSpacing: c.value ? 1 : 0, textTransform: c.value ? 'uppercase' : 'none' }}>{c.unit}</Txt>
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Txt style={{ fontFamily: F.uiBold, fontSize: T.xl, lineHeight: 26 }} numberOfLines={2}>{e.title}</Txt>
            <Txt variant="meta">{when.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}</Txt>
            <Txt variant="small" dim>{describe(e, birth)}</Txt>
          </View>
        </View>
      )}
    </Tap>
  );
}

function Row({ e, birth, date, onPress, last }: { e: LifeEvent; birth: Date; date: Date; onPress: () => void; last?: boolean }) {
  const p = usePalette();
  const d = eventDistance(e), soon = Math.abs(d.days) <= SOON;
  return (
    <Tap accessibilityRole="button" accessibilityLabel={`${e.title}, ${fdate(+date)}, ${d.label}. Edit`} onPress={() => { haptic.tick(); onPress(); }} scaleTo={0.99}>
      {({ pressed }) => (
        <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: S.s3, backgroundColor: pressed ? p.raise2 : 'transparent', marginHorizontal: -S.s2, paddingHorizontal: S.s2, borderRadius: R.sm }}>
          {/* Date column: one fixed width, so every date lines up down the page. */}
          <View style={{ width: 44, alignItems: 'center', justifyContent: 'center', paddingVertical: S.s3 }}>
            <Txt allowFontScaling={false} style={{ fontFamily: F.dot, fontSize: 22, lineHeight: 26 }}>{String(date.getDate()).padStart(2, '0')}</Txt>
            <Txt variant="small" dim allowFontScaling={false}>{date.toLocaleDateString('en-GB', { month: 'short' })}</Txt>
          </View>
          <View style={{ width: 4, marginVertical: S.s3, borderRadius: 2, backgroundColor: e.color }} />
          <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: S.s3, paddingVertical: S.s3, borderBottomWidth: last ? 0 : 1, borderBottomColor: p.line }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt style={{ fontFamily: F.uiSemi }} numberOfLines={1}>{e.title}</Txt>
              <Txt variant="small" dim numberOfLines={1}>{describe(e, birth)}</Txt>
            </View>
            <Txt variant="meta" color={soon ? p.ink : p.dim} style={{ fontFamily: soon ? F.uiSemi : F.ui, fontVariant: ['tabular-nums'] }}>{d.label}</Txt>
          </View>
        </View>
      )}
    </Tap>
  );
}

export default function Events() {
  const { state, update } = useStore();
  const p = usePalette();
  const params = useLocalSearchParams<{ week?: string; date?: string }>();
  const birth = parseBirth(state.birth);
  const fresh = (date: string): LifeEvent => ({ id: uid(), title: '', date, color: EVENT_COLORS[0].hex });
  const [editing, setEditing] = useState<LifeEvent | null>(() =>
    params.date ? fresh(params.date) : params.week != null ? fresh(ymd(new Date(weekStart(birth, Number(params.week))))) : null);
  const [view, setView] = useState<'Next' | 'Past'>('Next');

  const events = state.events ?? [];
  const dist = new Map(events.map(e => [e.id, eventDistance(e)]));
  // Next: soonest first, grouped by the month of the next occurrence. Past: most recent first, grouped by year.
  const ahead = events.filter(e => !dist.get(e.id)!.past).sort((a, b) => dist.get(a.id)!.days - dist.get(b.id)!.days);
  const past = events.filter(e => dist.get(e.id)!.past).sort((a, b) => dist.get(b.id)!.days - dist.get(a.id)!.days);
  const shown = view === 'Next' ? ahead : past;
  const thisYear = new Date().getFullYear();
  const groups: { label: string; items: { e: LifeEvent; date: Date }[] }[] = [];
  for (const e of shown.slice(1)) {
    const date = view === 'Next' ? eventOccurrence(e) : at(e.end ?? e.date);
    const label = view === 'Next'
      ? date.toLocaleDateString('en-GB', date.getFullYear() === thisYear ? { month: 'long' } : { month: 'long', year: 'numeric' })
      : String(date.getFullYear());
    const g = groups[groups.length - 1];
    if (g && g.label === label) g.items.push({ e, date }); else groups.push({ label, items: [{ e, date }] });
  }

  if (editing) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }}>
        <Editor key={editing.id} initial={editing} onDone={() => setEditing(null)} />
      </SafeAreaView>
    );
  }

  const tab = (v: 'Next' | 'Past', n: number) => (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: view === v }} accessibilityLabel={`${v}, ${n} ${n === 1 ? 'date' : 'dates'}`}
      onPress={() => { if (view !== v) { haptic.tick(); setView(v); } }} hitSlop={6}>
      <Txt style={{ fontFamily: F.uiBold, fontSize: T.x5, lineHeight: 40, letterSpacing: -0.8 }} color={view === v ? p.ink : p.faint}>{v}</Txt>
    </Pressable>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.page, paddingTop: S.s2 }}>
        <Tap accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} hitSlop={6}
          style={({ pressed }) => ({ width: 44, height: 44, marginLeft: -12, borderRadius: R.btn, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? p.raise2 : 'transparent' })}>
          <CloseIcon color={p.dim} />
        </Tap>
        {events.length ? (
          <Tap accessibilityRole="button" accessibilityLabel="Add a date" onPress={() => { haptic.tick(); setEditing(fresh(ymd(new Date()))); }}
            style={({ pressed }) => ({ width: 40, height: 40, borderRadius: R.btn, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? p.line : p.raise2 })}>
            <PlusIcon color={p.ink} size={20} />
          </Tap>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: S.page, paddingTop: S.s3, paddingBottom: S.s8 }}>
        {!events.length ? (
          <Intro art="dates" title="Mark the days that matter" action="Add a date" onAction={() => setEditing(fresh(ymd(new Date())))}
            benefits={[
              { icon: c => <RepeatIcon color={c} />, text: 'Birthdays and anniversaries, every year.' },
              { icon: c => <CalendarIcon color={c} />, text: 'The day you graduated, moved or started a job.' },
              { icon: c => <HourglassIcon color={c} />, text: 'Spans like university or a trip, coloured across their weeks.' },
            ]} />
        ) : <>
          {/* The view switch is the title: two words, the chosen one in ink. */}
          <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: S.s4, marginBottom: S.s5 }}>
            {tab('Next', ahead.length)}{tab('Past', past.length)}
          </View>

          {shown.length ? <Hero e={shown[0]} birth={birth} onPress={() => setEditing(shown[0])} /> : (
            <Txt dim style={{ marginTop: S.s2 }}>{view === 'Next' ? 'Nothing coming up. Dates set to every year always show here.' : 'No past dates yet.'}</Txt>
          )}

          {groups.map(g => (
            <View key={g.label} style={{ marginTop: S.s6 }}>
              <Txt accessibilityRole="header" style={{ fontFamily: F.uiBold, fontSize: T.xl, lineHeight: 28, marginBottom: S.s1 }}>{g.label}</Txt>
              {g.items.map((it, i) => <Row key={it.e.id} e={it.e} birth={birth} date={it.date} onPress={() => setEditing(it.e)} last={i === g.items.length - 1} />)}
            </View>
          ))}

          {/* Only relevant to past dates: they are hidden on the grid until lived weeks are shown. */}
          {view === 'Past' && past.length && !state.showLived ? (
            <View style={{ marginTop: S.s6 }}>
              <ListRow icon={c => <EyeIcon color={c} />} title="Show past dates on your grid" sub="Turns on weeks already lived" last
                right={<Toggle value={false} onValueChange={v => update(s => ({ ...s, showLived: v }))} accessibilityLabel="Show weeks already lived" />} />
            </View>
          ) : null}
        </>}
      </ScrollView>
    </SafeAreaView>
  );
}
