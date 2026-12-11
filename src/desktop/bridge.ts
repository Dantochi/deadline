// The line between the shared React screens and the desktop app's Rust core (desktop/src-tauri). Only the
// desktop and web build imports this. In a plain browser there is no Rust core: `isDesktop` is false and every
// call resolves to `undefined`, so the shared code keeps working without the desktop features.
import type { InvokeArgs } from '@tauri-apps/api/core';

export const isDesktop = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/** 'windows' | 'macos' | 'linux' in the desktop app, null in a browser. */
export const desktopOS: 'windows' | 'macos' | 'linux' | null = !isDesktop ? null
  : /Mac/i.test(navigator.userAgent) ? 'macos' : /Windows/i.test(navigator.userAgent) ? 'windows' : 'linux';

export async function call<T = void>(cmd: string, args?: InvokeArgs): Promise<T | undefined> {
  if (!isDesktop) return undefined;
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<T>(cmd, args);
}

/** Listens for an event from the Rust core; returns a function that stops listening. */
export function on<T>(event: string, handler: (payload: T) => void): () => void {
  if (!isDesktop) return () => {};
  let stop: (() => void) | null = null, stopped = false;
  import('@tauri-apps/api/event').then(({ listen }) => listen<T>(event, e => handler(e.payload))).then(un => {
    if (stopped) un(); else stop = un;
  });
  return () => { stopped = true; stop?.(); };
}

// What the Rust core keeps (desktop/src-tauri/src): the planned reminders, the tray's and the macOS widgets' data,
// and the desktop-only settings.
export type Reminder = { at: number; title: string; body: string; url?: string };
export type SnapshotTask = { id: string; title: string; st: string; left: string; start: number; deadline: number };
export type Snapshot = {
  weeksLeft: number; life: number; birth: string; age: number; shapes: boolean; appearance: string;
  tasks: SnapshotTask[];
};
export type DesktopPrefs = { autostart: boolean; keepInTray: boolean };
