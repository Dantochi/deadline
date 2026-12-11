// Labs → Search and filter / Sort menu: which of today's tasks to show, and in what order. Pure, so it can be tested.
import type { Task } from './store';
import { info } from './time';

export type DayFilter = 'all' | 'overdue' | 'running' | 'paused';
export type DaySort = 'urgency' | 'deadline' | 'name' | 'newest';

export const SORTS: { key: DaySort; label: string }[] = [
  { key: 'urgency', label: 'Most urgent' }, { key: 'deadline', label: 'Soonest deadline' },
  { key: 'name', label: 'Name' }, { key: 'newest', label: 'Recently added' },
];

/** Overdue, running or paused (finished tasks aren't in today's Upcoming list). */
export function kindOf(t: Task, now = Date.now()): Exclude<DayFilter, 'all'> {
  if (t.pausedAt) return 'paused';
  return info(t, now).left < 0 ? 'overdue' : 'running';
}

export const matches = (t: Task, query: string) => {
  const q = query.trim().toLowerCase();
  return !q || t.title.toLowerCase().includes(q);
};

export function filterTasks(tasks: Task[], query: string, filter: DayFilter, now = Date.now()) {
  return tasks.filter(t => matches(t, query) && (filter === 'all' || kindOf(t, now) === filter));
}

export function countKinds(tasks: Task[], now = Date.now()) {
  const c = { all: tasks.length, overdue: 0, running: 0, paused: 0 };
  for (const t of tasks) c[kindOf(t, now)]++;
  return c;
}

/** Most urgent: overdue first (longest over first), then the smallest share of time left; paused last. */
export function sortTasks(tasks: Task[], sort: DaySort, now = Date.now()) {
  const list = [...tasks];
  if (sort === 'deadline') return list.sort((a, b) => a.deadline - b.deadline);
  if (sort === 'name') return list.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
  if (sort === 'newest') return list.sort((a, b) => b.start - a.start);
  const rank = (t: Task) => { const i = info(t, now); return t.pausedAt ? 1000 + i.pct : i.left < 0 ? -1 + i.left / 1e12 : i.pct; };
  return list.sort((a, b) => rank(a) - rank(b));
}
