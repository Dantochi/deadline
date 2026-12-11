// Labs: UI experiments built into the real screens, each behind its own switch in Settings → Labs, so they can be
// tried in context and kept or dropped. With a switch off, the screen behaves exactly as before.
import { useStore } from './store';

export type LabArea = 'Input & selection' | 'Navigation' | 'Feedback' | 'Containers';
export type LabKey = 'search' | 'sort' | 'slider' | 'floatingTabs' | 'pager' | 'snackbar' | 'confirm' | 'skeletons' | 'progressCells' | 'contextMenu' | 'taskCards';

export const LABS: { key: LabKey; area: LabArea; title: string; sub: string }[] = [
  { key: 'search', area: 'Input & selection', title: 'Search and filter tasks', sub: 'A search field and filter chips on today’s list' },
  { key: 'sort', area: 'Input & selection', title: 'Sort menu', sub: 'Sort today’s list by deadline, urgency, name or newest' },
  { key: 'slider', area: 'Input & selection', title: 'Session length slider', sub: 'Drag to set how long a session lasts' },
  { key: 'floatingTabs', area: 'Navigation', title: 'Floating tab bar', sub: 'An inset bar with the active tab filled' },
  { key: 'pager', area: 'Navigation', title: 'Quote position cells', sub: 'Small cells under Wisdom quotes show where you are' },
  { key: 'snackbar', area: 'Feedback', title: 'New toast', sub: 'Dark, at the top, with a timer line for Undo' },
  { key: 'confirm', area: 'Feedback', title: 'Confirm before deleting', sub: 'A sheet asks first, instead of “Tap again”' },
  { key: 'skeletons', area: 'Feedback', title: 'Loading placeholders', sub: 'Grey shapes of what’s coming, instead of spinners' },
  { key: 'progressCells', area: 'Feedback', title: 'Progress in cells', sub: 'How much of the time to each deadline has passed' },
  { key: 'contextMenu', area: 'Containers', title: 'Long-press menu on tasks', sub: 'Done, Edit, Pause, Timeline and Delete in one place' },
  { key: 'taskCards', area: 'Containers', title: 'Tasks as cards', sub: 'Each task in a card with its due date and next session' },
];

/** True when the experiment is switched on (Settings → Labs). */
export function useLab(key: LabKey) {
  const { state } = useStore();
  return !!state.labs?.[key];
}
