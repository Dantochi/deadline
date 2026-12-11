// Task building blocks shared by the date screens: the task row (tap to open, swipe to finish or delete), the
// delete-with-undo hook, and the weekly review and partner cards.
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, PanResponder, Pressable, View } from 'react-native';
import { Glass } from './Glass';
import { CheckIcon, ClockIcon, CloseIcon, EditIcon, PauseIcon, PlayIcon, RepeatIcon, TrashIcon, UndoIcon } from './icons';
import { Menu, type Anchor } from './Menu';
import { useLab } from '../lib/labs';
import { Btn, StatusDot, Txt, haptic, useToast } from './ui';
import { mondayOf, otherSide, usePartner } from '../lib/partner';
import { reviewDue, weekKey, weekReview } from '../lib/review';
import { useStore, type Task } from '../lib/store';
import { cellsUsed, fshort, info, leftShort, nextSlot, slotLabel, ymd } from '../lib/time';
import { F, R, S, statusColor, tint, usePalette } from '../theme';

// On Sunday and Monday, until opened or dismissed: a door into the weekly review.
export function ReviewCard() {
  const { state, update } = useStore();
  const p = usePalette();
  if (!reviewDue(state)) return null;
  const r = weekReview(state);
  return (
    <View style={{ marginTop: S.s5, flexDirection: 'row', alignItems: 'center', borderRadius: R.md, borderCurve: 'continuous', backgroundColor: p.raise }}>
      <Pressable accessibilityRole="button" onPress={() => { haptic.tick(); router.push('/review'); }} style={{ flex: 1, padding: S.s4, gap: 2 }}>
        <Txt style={{ fontFamily: F.uiSemi }}>Your week is ready</Txt>
        <Txt variant="meta" dim>{r.finished.length} finished · {r.needYou.length} {r.needYou.length === 1 ? 'needs' : 'need'} you · {r.sessions} sessions</Txt>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" onPress={() => update(s => ({ ...s, reviewSeen: weekKey() }))}
        style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: S.s1 }}>
        <CloseIcon color={p.dim} />
      </Pressable>
    </View>
  );
}

export function PartnerCard() {
  const P = usePartner();
  const p = usePalette();
  const pending = P.incoming[0];
  if (!P.active && !pending) return null;
  const o = P.active ? otherSide(P.active, P.user!.uid) : null, pr = P.progress;
  const line = pending ? `${pending.fromName || `@${pending.fromUsername}`} wants you as their accountability partner`
    : !pr || pr.week !== ymd(mondayOf()) ? 'No update this week yet'
      : `${pr.sessions} ${pr.sessions === 1 ? 'session' : 'sessions'} kept${pr.missed ? ` · ${pr.missed} missed` : ''}${pr.red + pr.over ? ` · ${pr.red + pr.over} need attention` : ''}`;
  return (
    <Pressable accessibilityRole="button" onPress={() => { haptic.tick(); router.push('/partner'); }}
      style={({ pressed }) => ({ marginTop: S.s5, padding: S.s4, borderRadius: R.md, borderCurve: 'continuous', backgroundColor: p.raise, gap: 2, transform: [{ scale: pressed ? 0.99 : 1 }] })}>
      <Txt variant="label" dim>{pending ? 'Partner request' : `${o!.name || `@${o!.username}`}'s week`}</Txt>
      <Txt variant="meta">{line}</Txt>
    </Pressable>
  );
}

/** Deletes a task with an Undo toast. Shared by the task screen and swipe-to-delete on rows. */
export function useDeleteTask() {
  const { update } = useStore();
  const toast = useToast();
  return (t: Task) => {
    update(s => ({ ...s, tasks: s.tasks.filter(x => x.id !== t.id) }));
    haptic.warn();
    toast(`Deleted “${t.title}”`, 6000, { label: 'Undo', onPress: () => update(s => ({ ...s, tasks: [...s.tasks, t] })) });
  };
}

/** A task in a list: tap to open its screen; swipe right to mark it done, left to delete (both with Undo);
 *  press and hold for a "View on timeline" button that opens the Day tab on `date` (default today). */
export function TaskRow({ t, date }: { t: Task; date?: string }) {
  const { state, updateTask } = useStore();
  const toast = useToast();
  const p = usePalette();
  const del = useDeleteTask();
  const cellsOn = useLab('progressCells'), menuOn = useLab('contextMenu'), cards = useLab('taskCards');
  const rowRef = useRef<ComponentRef<typeof View>>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const { left, st } = info(t);
  const paused = !!t.pausedAt && !t.done;
  const label = t.done ? (t.letGo ? 'Let go' : 'Done') : paused ? 'Paused' : leftShort(left);
  const pill = t.done || paused ? null : left < 0 ? 'red' : st === 'red' || st === 'amber' || st === 'green' ? st : null;
  const ring = paused ? p.dim : statusColor(p, left < 0 ? 'red' : st);
  const toggleDone = (cur: Task) => {
    if (cur.done) { updateTask(cur.id, y => ({ ...y, done: false, letGo: false, doneAt: undefined })); haptic.tick(); return; }
    updateTask(cur.id, y => ({ ...y, done: true, doneAt: Date.now() }));
    haptic.ok();
    toast(`Done: ${cur.title}`, 6000, { label: 'Undo', onPress: () => updateTask(cur.id, y => ({ ...y, done: false, doneAt: undefined })) });
  };
  const x = useRef(new Animated.Value(0)).current;
  const tRef = useRef(t);
  tRef.current = t;
  const swipe = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderMove: (_, g) => x.setValue(g.dx),
    onPanResponderRelease: (_, g) => {
      const cur = tRef.current;
      if (g.dx < -110) {
        Animated.timing(x, { toValue: -500, duration: 160, useNativeDriver: true }).start(() => { del(cur); x.setValue(0); });
      } else if (g.dx > 110 && !cur.done) {
        Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
        updateTask(cur.id, y => ({ ...y, done: true, doneAt: Date.now() }));
        haptic.ok();
        toast(`Done: ${cur.title}`, 6000, { label: 'Undo', onPress: () => updateTask(cur.id, y => ({ ...y, done: false, doneAt: undefined })) });
      } else {
        Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
      }
    },
    onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: true }).start(),
  })).current;
  const [menu, setMenu] = useState(false);
  useEffect(() => { if (!menu) return; const id = setTimeout(() => setMenu(false), 4000); return () => clearTimeout(id); }, [menu]);
  const showDone = x.interpolate({ inputRange: [0, 60], outputRange: [0, 1], extrapolate: 'clamp' });
  const showDel = x.interpolate({ inputRange: [-60, 0], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <View style={cards ? { marginTop: S.s2, borderRadius: R.md, borderCurve: 'continuous', borderWidth: 1, borderColor: p.line, overflow: 'hidden' } : { borderBottomWidth: 1, borderBottomColor: p.line, overflow: 'hidden' }}>
      {/* What a swipe will do, revealed underneath. */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.s4, backgroundColor: p.raise }}>
        <Animated.View style={{ opacity: showDone, flexDirection: 'row', alignItems: 'center', gap: S.s2 }}><CheckIcon color={statusColor(p, 'green', true)} /><Txt style={{ fontFamily: F.uiSemi }} color={statusColor(p, 'green', true)}>{t.done ? '' : 'Done'}</Txt></Animated.View>
        <Animated.View style={{ opacity: showDel }}><Txt style={{ fontFamily: F.uiSemi }} color={p.redInk}>Delete</Txt></Animated.View>
      </Animated.View>
      <Animated.View {...swipe.panHandlers} style={{ transform: [{ translateX: x }], backgroundColor: cards ? p.raise : p.bg }}>
        <Pressable ref={rowRef} accessibilityRole="button" accessibilityLabel={`${t.title}, ${label}`} accessibilityHint="Opens the task. Tap the circle, or swipe right, to mark it done; swipe left to delete."
          onPress={() => { if (menu) return setMenu(false); haptic.tick(); router.push({ pathname: '/task', params: { id: t.id } }); }}
          onLongPress={() => {
            haptic.ok();
            // Labs → Long-press menu: every action for the task, anchored to the row.
            if (menuOn) rowRef.current?.measureInWindow((ax, ay, aw, ah) => setAnchor({ x: ax, y: ay, w: aw, h: ah }));
            else setMenu(true);
          }} delayLongPress={380}
          style={({ pressed }) => (cards
            ? { minHeight: 60, padding: S.s4, flexDirection: 'row', alignItems: 'flex-start', gap: S.s3, opacity: pressed ? 0.7 : 1 }
            : { height: t.done ? 64 : 60, flexDirection: 'row', alignItems: 'center', gap: S.s3, opacity: pressed ? 0.7 : 1 })}>
          {/* A circle to finish the task in one tap (with Undo), in the status colour, keeping the shape cue inside. */}
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!t.done }} accessibilityLabel={t.done ? `Mark ${t.title} as not done` : `Mark ${t.title} as done`}
            hitSlop={10} onPress={() => toggleDone(t)}
            style={({ pressed }) => ({ width: 24, height: 24, borderRadius: 6, alignItems: 'center', justifyContent: 'center', borderWidth: 2,
              borderColor: t.done ? statusColor(p, 'green') : ring, backgroundColor: t.done ? statusColor(p, 'green') : 'transparent', transform: [{ scale: pressed ? 0.9 : 1 }] })}>
            {t.done ? <CheckIcon size={14} color={p.bg} /> : <StatusDot st={st} shapes={state.shapes} size={7} />}
          </Pressable>
          {t.done ? (
            // Past, after Uber's trips: when it ended, and a one-tap "Do again" that opens New task filled in from it.
            <>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt numberOfLines={1} style={{ color: p.dim, textDecorationLine: 'line-through' }}>{t.title}</Txt>
                <Txt variant="small" dim>{t.letGo ? 'Let go' : 'Finished'}{t.doneAt ? ` ${fshort(t.doneAt)}` : ''}</Txt>
              </View>
              <Btn size="s" label="Do again" accessibilityLabel={`Do ${t.title} again`} onPress={() => router.push({ pathname: '/new-task', params: { again: t.id } })} />
            </>
          ) : <>
            {cellsOn || cards ? (
              <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
                <Txt numberOfLines={cards ? 2 : 1} style={cards ? { fontFamily: F.uiSemi } : undefined}>{t.title}</Txt>
                {cellsOn ? <Cells t={t} /> : null}
                {/* Labs → Tasks as cards: the facts that matter as labelled fields (Slack "Assigned to you"). */}
                {cards ? (
                  <View style={{ flexDirection: 'row', gap: S.s5, marginTop: 2 }}>
                    <View><Txt variant="small" dim>Due</Txt><Txt variant="small" style={{ fontFamily: F.uiSemi }}>{fshort(t.deadline)}</Txt></View>
                    <View style={{ flex: 1, minWidth: 0 }}><Txt variant="small" dim>Next session</Txt>
                      <Txt variant="small" style={{ fontFamily: F.uiSemi }} numberOfLines={1}>{(() => { const n = nextSlot(t); return n ? slotLabel(n) : paused ? 'Paused' : 'None planned'; })()}</Txt></View>
                  </View>
                ) : null}
              </View>
            ) : <Txt numberOfLines={1} style={{ flex: 1 }}>{t.title}</Txt>}
            {/* Time left as a tinted pill, so urgency scans down the list. */}
            <View style={{ height: 26, paddingHorizontal: S.s2, borderRadius: 6, justifyContent: 'center', backgroundColor: pill ? tint(statusColor(p, pill)) : p.raise2 }}>
              <Txt variant="small" style={{ fontFamily: F.uiSemi, fontVariant: ['tabular-nums'] }} color={pill ? statusColor(p, pill, true) : p.dim}>{label}</Txt>
            </View>
          </>}
        </Pressable>
        <Menu open={!!anchor} anchor={anchor} title={t.title} onClose={() => setAnchor(null)} items={[
          t.done
            ? { label: 'Mark not done', icon: c => <UndoIcon color={c} />, onPress: () => toggleDone(t) }
            : { label: 'Done', icon: c => <CheckIcon color={c} />, onPress: () => toggleDone(t) },
          { label: 'Edit', icon: c => <EditIcon color={c} />, onPress: () => router.push({ pathname: '/new-task', params: { edit: t.id } }) },
          ...(t.done ? [{ label: 'Do again', icon: (c: string) => <RepeatIcon color={c} />, onPress: () => router.push({ pathname: '/new-task', params: { again: t.id } }) }]
            : paused ? [{ label: 'Resume', icon: (c: string) => <PlayIcon color={c} />, onPress: () => {
              const away = Date.now() - (t.pausedAt ?? Date.now());
              updateTask(t.id, y => ({ ...y, pausedAt: null, deadline: y.deadline + away, start: y.start + away }));
              toast(`Welcome back. Deadline moved to ${fshort(t.deadline + away)}.`);
            } }]
            : [{ label: 'Pause', icon: (c: string) => <PauseIcon color={c} />, onPress: () => { updateTask(t.id, y => ({ ...y, pausedAt: Date.now() })); toast('Paused. The clock is stopped.'); } }]),
          { label: 'View on timeline', icon: c => <ClockIcon color={c} />, onPress: () => router.push({ pathname: '/hours', params: { date: date ?? ymd(new Date()) } }) },
          { label: 'Delete', icon: c => <TrashIcon color={c} />, danger: true, divider: true, onPress: () => del(t) },
        ]} />
        {menu ? (
          <View style={{ paddingBottom: S.s3, paddingLeft: 12 + S.s4, flexDirection: 'row' }}>
            <Pressable accessibilityRole="button" onPress={() => { haptic.tick(); setMenu(false); router.push({ pathname: '/hours', params: { date: date ?? ymd(new Date()) } }); }}>
              <Glass radius={R.btn} style={{ height: 44, paddingHorizontal: S.s4, justifyContent: 'center' }}>
                <Txt style={{ fontFamily: F.uiSemi }}>View on timeline</Txt>
              </Glass>
            </Pressable>
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}

/** Labs → Progress in cells (Ladder on Mobbin): ten cells for the time to the deadline, filled as it is used, in the
 *  task's status colour. All filled and red once the deadline has passed. */
export function Cells({ t, n = 10 }: { t: Task; n?: number }) {
  const p = usePalette();
  const i = info(t), used = cellsUsed(t, n), c = statusColor(p, i.left < 0 ? 'red' : i.st);
  return (
    <View accessible accessibilityLabel={`${Math.round((used / n) * 100)}% of the time used`} style={{ flexDirection: 'row', gap: 2 }}>
      {Array.from({ length: n }, (_, k) => <View key={k} style={{ flex: 1, height: 4, borderRadius: 1, backgroundColor: k < used ? c : p.ahead }} />)}
    </View>
  );
}
