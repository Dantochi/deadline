import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DateTimeField } from '../components/pickers';
import { Btn, Chip, StatusDot, Toggle, Txt, useToast } from '../components/ui';
import { askPermission, digestContent, nextDigestAt, nextReminderLabel, permissionStatus } from '../lib/notifications';
import { aiAvailable } from '../lib/ai';
import { statusLine, useSync } from '../lib/cloud';
import { usePartner } from '../lib/partner';
import { BellIcon, BookIcon, CalendarIcon, ChevronIcon, ClockIcon, CloseIcon, CloudIcon, ContrastIcon, EyeIcon, GridIcon, HourglassIcon, ImageIcon, ListIcon, MicLineIcon, PeopleIcon, PersonIcon, PhonesIcon, ReviewIcon, ShapesIcon, SparkleIcon, TrashIcon, UndoIcon } from '../components/icons';
import { Checkup, useCheckItems } from '../components/Checkup';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { ListRow } from '../components/ListRow';
import { LABS } from '../lib/labs';
import { DEFAULT_STATE, TAB_TITLES, fixTabOrder, useStore } from '../lib/store';
import { addYears, pad, parseBirth, slotLabel, ymd } from '../lib/time';
import { F, R, S, T, usePalette } from '../theme';

// What the next digest notification will say: built by the same code that schedules it.
function DigestPreview() {
  const { state } = useStore();
  const p = usePalette();
  const at = nextDigestAt(state), c = digestContent(state, at), d = new Date(at);
  return (
    <View style={{ marginTop: S.s3, gap: S.s2 }}>
      <Txt variant="small" dim>Arrives {slotLabel(at)}. One notification, most urgent first.</Txt>
      <View style={{ padding: S.s4, borderRadius: R.md, borderCurve: 'continuous', backgroundColor: p.raise2, gap: S.s1 }}>
        <Txt variant="small" dim><Txt variant="small" style={{ fontFamily: F.uiSemi }}>Deadline</Txt> · {pad(d.getHours())}:{pad(d.getMinutes())}</Txt>
        <Txt style={{ fontFamily: F.uiSemi }}>{c.title}</Txt>
        {/* Fixed rows (two reserved times, four tasks) so the preview keeps one size whatever it holds. */}
        {[0, 1].map(i => <Txt key={`s${i}`} variant="meta" dim numberOfLines={1} style={{ height: 22 }}>{c.slots[i] ?? ''}</Txt>)}
        {[0, 1, 2, 3].map(i => {
          const t = c.tasks[i];
          return (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2, height: 28 }}>
              {t ? <><StatusDot st={t.st} shapes={state.shapes} size={8} /><Txt variant="meta" numberOfLines={1} style={{ flex: 1 }}>{t.title}</Txt><Txt variant="small" dim>{t.left}</Txt></>
                : i === 0 ? <Txt variant="meta" dim>Add a deadline to start a clock.</Txt> : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default function Settings() {
  const { state, update } = useStore();
  const toast = useToast();
  const p = usePalette();
  const [perm, setPerm] = useState<string>('…');
  const [armReset, setArmReset] = useState(false);
  const [askErase, setAskErase] = useState(false);
  const [showDigest, setShowDigest] = useState(false);
  const partner = usePartner();
  const sync = useSync();
  const partnerSub = partner.active ? `${state.partner}. Sunday check-ins are on.`
    : partner.incoming.length ? `${partner.incoming[0].fromName || `@${partner.incoming[0].fromUsername}`} asked to be your partner`
      : partner.outgoing ? `Waiting for @${partner.outgoing.toUsername}`
        : 'One person who sees your week every Sunday';
  useEffect(() => { permissionStatus().then(setPerm).catch(() => setPerm('unknown')); }, []);
  const allowNotifications = async () => {
    if (perm === 'denied') return Linking.openSettings();
    setPerm((await askPermission()) ? 'granted' : 'denied');
  };
  const checks = useCheckItems({ notifications: perm === 'granted', onNotifications: allowNotifications, backup: sync.on, partner: !!partner.active });

  const group = (label: string, children: ReactNode) => (
    // Bold sentence-case section headings (Uber), groups set apart by space; rows inside share hairlines.
    <View style={{ marginTop: S.s6 }}><Txt accessibilityRole="header" style={{ fontFamily: F.uiBold, fontSize: T.xl, lineHeight: 28, marginBottom: S.s1 }}>{label}</Txt>{children}</View>
  );
  const toDate = (hm: string) => { const [h, m] = hm.split(':').map(Number); const d = new Date(); d.setHours(h, m, 0, 0); return d; };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.raise }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: S.page, paddingTop: S.s3 }}>
        <Txt variant="h2" style={{ flex: 1 }}>Settings</Txt>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -12 }}>
          <CloseIcon color={p.dim} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: S.page, paddingBottom: S.s8 }}>
        <Checkup items={checks} />
        {group('You', <>
          <ListRow icon={c => <PersonIcon color={c} />} title="Date of birth"
            right={<View style={{ minWidth: 150 }}><DateTimeField label="Date of birth" mode="date" value={parseBirth(state.birth)} maximumDate={new Date()}
              onChange={d => { if (+addYears(d, state.life) <= Date.now()) return toast('Check the year of birth'); update(s => ({ ...s, birth: ymd(d) })); }} /></View>} />
          <ListRow icon={c => <HourglassIcon color={c} />} title="Reference age" sub="A point to count towards"
            right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s1 }}>
              <Btn size="s" label="−" accessibilityLabel="Younger" style={{ width: 44 }} onPress={() => update(s => (+addYears(parseBirth(s.birth), s.life - 1) <= Date.now() ? s : { ...s, life: Math.max(50, s.life - 1) }))} />
              <Txt style={{ fontFamily: F.uiBold, minWidth: 32, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{state.life}</Txt>
              <Btn size="s" label="+" accessibilityLabel="Older" style={{ width: 44 }} onPress={() => update(s => ({ ...s, life: Math.min(110, s.life + 1) }))} />
            </View>} />
          <ListRow icon={c => <CloudIcon color={c} />} title="Backup & sync" sub={statusLine(sync.status, sync.last, sync.error)} onPress={() => router.push('/backup')} />
          <ListRow icon={c => <PeopleIcon color={c} />} title="Accountability partner" sub={partnerSub} onPress={() => router.push('/partner')} last />
        </>)}

        {group('Display', <>
          <ListRow icon={c => <ContrastIcon color={c} />} title="Appearance" sub="Light for daytime, dark for night"
            below={<View style={{ flexDirection: 'row', gap: S.s1 }}>
              {(['system', 'light', 'dark'] as const).map(a => (
                <Chip key={a} label={a === 'system' ? 'Auto' : a[0].toUpperCase() + a.slice(1)} on={(state.appearance ?? 'system') === a}
                  onPress={() => update(s => ({ ...s, appearance: a }))} />
              ))}
            </View>} />
          <ListRow icon={c => <GridIcon color={c} />} title="Show life grid" sub="Off shows just the number"
            right={<Toggle value={state.showGrid} onValueChange={v => update(s => ({ ...s, showGrid: v }))} accessibilityLabel="Show life grid" />} />
          {state.showGrid ? <ListRow icon={c => <EyeIcon color={c} />} title="Show weeks already lived" sub="Every week since you were born"
            right={<Toggle value={!!state.showLived} onValueChange={v => update(s => ({ ...s, showLived: v }))} accessibilityLabel="Show weeks already lived" />} /> : null}
          <ListRow icon={c => <ShapesIcon color={c} />} title="Shapes on status colours" sub="● on track  ◆ pay attention  ▲ act now"
            right={<Toggle value={state.shapes} onValueChange={v => update(s => ({ ...s, shapes: v }))} accessibilityLabel="Shapes on status colours" />} />
          <ListRow icon={c => <CalendarIcon color={c} />} title="Important dates" sub={`${(state.events ?? []).length || 'No'} dates on your life grid`} onPress={() => router.push('/events')} />
          <ListRow icon={c => <PhonesIcon color={c} />} title="Widgets" sub="Your weeks on the home screen" onPress={() => router.push('/widgets')} />
          <ListRow icon={c => <ImageIcon color={c} />} title="Lock screen wallpaper" sub="Your weeks as an image" onPress={() => router.push('/wallpaper')} />
          {/* Tab order: move a tab up or down; the first one is where the app opens. */}
          <ListRow icon={c => <ListIcon color={c} />} title="Tab order" sub="The first tab is where the app opens" last
            below={<View>
              {fixTabOrder(state.tabOrder).map((name, i, all) => {
                const move = (d: number) => update(s => {
                  const o = fixTabOrder(s.tabOrder), j = i + d;
                  if (j < 0 || j >= o.length) return s;
                  [o[i], o[j]] = [o[j], o[i]];
                  return { ...s, tabOrder: o };
                });
                return (
                  <View key={name} style={{ flexDirection: 'row', alignItems: 'center', height: 48 }}>
                    <Txt variant="meta" dim style={{ width: 28 }}>{i + 1}</Txt>
                    <Txt style={{ flex: 1 }}>{TAB_TITLES[name]}</Txt>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Move ${TAB_TITLES[name]} up`} disabled={i === 0} onPress={() => move(-1)}
                      style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: i === 0 ? 0.25 : 1, transform: [{ rotate: '90deg' }] }}>
                      <ChevronIcon left color={p.ink} />
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Move ${TAB_TITLES[name]} down`} disabled={i === all.length - 1} onPress={() => move(1)}
                      style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -12, opacity: i === all.length - 1 ? 0.25 : 1, transform: [{ rotate: '90deg' }] }}>
                      <ChevronIcon color={p.ink} />
                    </Pressable>
                  </View>
                );
              })}
            </View>} />
        </>)}

        {/* Everything that sends something to an AI service, in one place, each saying where it goes. */}
        {group('AI features', <>
          <ListRow icon={c => <SparkleIcon color={c} />} title="Understand spoken tasks"
            sub={aiAvailable ? 'Google Gemini reads only the sentence you say or type' : 'Needs Firebase set up in this build'}
            right={<Toggle disabled={!aiAvailable} value={!!state.aiParse && aiAvailable} onValueChange={v => update(s => ({ ...s, aiParse: v }))} accessibilityLabel="Understand spoken tasks with Gemini" />} />
          <ListRow icon={c => <MicLineIcon color={c} />} title="Dictation in notes" sub="AssemblyAI turns the recording into text, only while the mic is on"
            right={<Toggle value={state.dictation === true} onValueChange={v => update(s => ({ ...s, dictation: v }))} accessibilityLabel="Dictation in notes" />} />
          <ListRow icon={c => <BookIcon color={c} />} title="Wisdom for your work" last onPress={() => router.push('/career')}
            sub={state.career ? `${state.career.title} · ${state.career.creators.length} ${state.career.creators.length === 1 ? 'creator' : 'creators'}` : 'Gemini suggests people in your field. Only your career is sent.'} />
        </>)}

        {/* Labs: new designs built into the real screens, each with its own switch; off means unchanged. */}
        {group('Labs', <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s3, marginBottom: S.s2 }}>
            <Txt variant="small" dim style={{ flex: 1 }}>Try new designs from other apps. Switch any off to go back.</Txt>
            <Btn size="s" label={LABS.every(l => state.labs?.[l.key]) ? 'Turn all off' : 'Turn all on'}
              onPress={() => update(s => { const on = !LABS.every(l => s.labs?.[l.key]); return { ...s, labs: Object.fromEntries(LABS.map(l => [l.key, on])) }; })} />
          </View>
          {(['Input & selection', 'Navigation', 'Feedback', 'Containers'] as const).map(area => (
            <View key={area} style={{ marginTop: S.s3 }}>
              <Txt variant="meta" style={{ fontFamily: F.uiSemi }}>{area}</Txt>
              {LABS.filter(l => l.area === area).map((l, i, all) => (
                <ListRow key={l.key} icon={c => <SparkleIcon color={c} />} title={l.title} sub={l.sub} last={i === all.length - 1}
                  right={<Toggle value={!!state.labs?.[l.key]} accessibilityLabel={l.title}
                    onValueChange={v => update(s => ({ ...s, labs: { ...s.labs, [l.key]: v } }))} />} />
              ))}
            </View>
          ))}
        </>)}

        {group('Reminders', <>
          <ListRow icon={c => <BellIcon color={c} />} title="Notifications"
            sub={perm === 'granted' ? (nextReminderLabel(state) ?? 'Allowed') : perm === 'denied' ? 'Turned off in phone settings' : 'Not allowed yet'}
            right={perm === 'granted' ? <Txt variant="meta" dim>On</Txt>
              : <Btn size="s" label={perm === 'denied' ? 'Open settings' : 'Allow'} onPress={allowNotifications} />} />
          <ListRow icon={c => <ClockIcon color={c} />} title="Digest times" sub="Everything arrives together, three times a day" last
            below={<>
              <View style={{ flexDirection: 'row', gap: S.s2 }}>
                {state.digest.map((hm, i) => (
                  <View key={i} style={{ flex: 1 }}>
                    <DateTimeField label={`Digest ${i + 1}`} mode="time" value={toDate(hm)}
                      onChange={d => update(s => ({ ...s, digest: s.digest.map((x, j) => (j === i ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : x)) }))} />
                  </View>
                ))}
              </View>
              <Btn size="s" style={{ alignSelf: 'flex-start' }} label={showDigest ? 'Hide preview' : 'Preview next digest'} onPress={() => setShowDigest(!showDigest)} />
              {showDigest ? <DigestPreview /> : null}
            </>} />
        </>)}

        {group('More', <>
          <ListRow icon={c => <ReviewIcon color={c} />} title="Weekly review" sub="Every Sunday at 18:00" onPress={() => router.push('/review')} />
          <ListRow icon={c => <UndoIcon color={c} />} title="Replay intro" onPress={() => { update(s => ({ ...s, onboarded: false })); router.replace('/onboarding'); }} />
          {/* Destructive, Uber-style: red, at the end, and it asks twice. */}
          <ListRow icon={c => <TrashIcon color={c} />} danger last title={armReset ? 'Tap again to erase everything' : 'Erase everything'}
            sub="Removes all tasks and settings on this phone" onPress={() => {
              if (state.labs?.confirm) return setAskErase(true);
              if (!armReset) return setArmReset(true);
              update(() => DEFAULT_STATE); router.replace('/onboarding');
            }} />
          <ConfirmSheet open={askErase} title="Erase everything?" message="All tasks, notes, dates and settings on this phone are removed. Your backup, if you have one, is kept."
            action="Erase everything" icon={c => <TrashIcon color={c} size={26} />} onClose={() => setAskErase(false)}
            onConfirm={() => { update(() => DEFAULT_STATE); router.replace('/onboarding'); }} />
          <Txt variant="small" dim style={{ marginTop: S.s4 }}>Deadline {Constants.expoConfig?.version ?? ''} · test build. {sync.on ? 'Your data is on this phone and in your encrypted backup.' : 'Your data stays on this phone.'}</Txt>
        </>)}
      </ScrollView>
    </SafeAreaView>
  );
}
