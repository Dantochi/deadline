// Desktop build of widgets/sync.ts: after the app's state changes, send the Rust core what the tray menu and the
// macOS widgets show (weeks left and the most urgent deadlines). Android's home-screen widgets don't exist here.
import { call, type Snapshot } from '../desktop/bridge';
import { activeTasks, type State } from '../lib/store';
import { ageYears, info, leftShort, parseBirth, weekNow } from '../lib/time';

export function snapshot(state: State, now = Date.now()): Snapshot {
  const birth = parseBirth(state.birth);
  return {
    weeksLeft: state.life * 52 - weekNow(birth, state.life, now), life: state.life, birth: state.birth,
    age: ageYears(birth, new Date(now)), shapes: state.shapes !== false, appearance: state.appearance ?? 'system',
    tasks: activeTasks(state).slice(0, 5).map(t => {
      const i = info(t, now);
      return { id: t.id, title: t.title, st: i.left < 0 ? 'red' : i.st, left: leftShort(i.left), start: t.start, deadline: t.deadline };
    }),
  };
}

export async function refreshWidgets(state: State) {
  if (!state.onboarded) return;
  await call('set_snapshot', { snapshot: snapshot(state) });
}
