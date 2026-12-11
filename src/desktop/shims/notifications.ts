// expo-notifications for the desktop and web build (metro.config.js points the import here on web). It keeps the
// API lib/notifications.ts and the root layout use, and hands the planned reminders to the desktop app's Rust core,
// which keeps them on disk and shows them as Windows or macOS notifications, even while the window is closed.
import { call, isDesktop, on, type Reminder } from '../bridge';

export enum AndroidImportance { MIN = 1, LOW = 2, DEFAULT = 3, HIGH = 4, MAX = 5 }
export enum SchedulableTriggerInputTypes { DATE = 'date' }

type Content = { title?: string; body?: string; data?: { url?: string } };
type Request = { content: Content; trigger: { date: number | Date } };
export type NotificationResponse = { notification: { request: { content: { data?: { url?: unknown } } } } };
type Permissions = { granted: boolean; canAskAgain: boolean; status: string };

let pending: Reminder[] = [];
let flush: ReturnType<typeof setTimeout> | null = null;
// lib/notifications cancels everything and schedules the new plan one by one: send the whole plan once it is done.
const send = () => {
  if (flush) clearTimeout(flush);
  flush = setTimeout(() => { flush = null; call('set_reminders', { reminders: pending }).catch(() => {}); }, 50);
};

export function setNotificationHandler() {}
export async function setNotificationChannelAsync() { return null; }

export async function getPermissionsAsync(): Promise<Permissions> {
  const s = (await call<string>('notification_permission').catch(() => 'denied')) ?? 'denied';
  return { granted: s === 'granted', canAskAgain: s !== 'denied', status: s };
}
export async function requestPermissionsAsync(): Promise<Permissions> {
  if (!isDesktop) return getPermissionsAsync();
  await call<string>('request_notification_permission').catch(() => {});
  return getPermissionsAsync();
}

export async function cancelAllScheduledNotificationsAsync() { pending = []; send(); }
export async function scheduleNotificationAsync({ content, trigger }: Request) {
  const at = +trigger.date, url = typeof content.data?.url === 'string' ? content.data.url : undefined;
  pending.push({ at, title: content.title ?? '', body: content.body ?? '', url });
  send();
  return String(pending.length);
}

// The tray's "New task", a deep link (deadline://task?id=…) or a reminder clicked: the Rust core sends the route.
export async function getLastNotificationResponseAsync(): Promise<NotificationResponse | null> {
  const url = await call<string | null>('take_launch_route').catch(() => null);
  return url ? { notification: { request: { content: { data: { url } } } } } : null;
}
export function addNotificationResponseReceivedListener(listener: (r: NotificationResponse) => void) {
  const stop = on<string>('open-url', url => listener({ notification: { request: { content: { data: { url } } } } }));
  return { remove: stop };
}
export function addPushTokenListener() { return { remove() {} }; }
