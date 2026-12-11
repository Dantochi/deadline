// expo-secure-store for the desktop and web build (metro.config.js points the import here on web). In the desktop
// app the backup's data key goes to the system's own credential store: Windows Credential Manager or the macOS
// Keychain, through the Rust core. In a plain browser (development only) it falls back to localStorage.
import { call, isDesktop } from '../bridge';

export const WHEN_UNLOCKED_THIS_DEVICE_ONLY = 6;
export const WHEN_UNLOCKED = 5;
export const AFTER_FIRST_UNLOCK = 0;
export const AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY = 1;
export type SecureStoreOptions = { keychainAccessible?: number };

const local = (key: string) => `securestore.${key}`;

export async function getItemAsync(key: string, _o?: SecureStoreOptions): Promise<string | null> {
  if (!isDesktop) return localStorage.getItem(local(key));
  return (await call<string | null>('secure_get', { key })) ?? null;
}
export async function setItemAsync(key: string, value: string, _o?: SecureStoreOptions): Promise<void> {
  if (!isDesktop) { localStorage.setItem(local(key), value); return; }
  await call('secure_set', { key, value });
}
export async function deleteItemAsync(key: string, _o?: SecureStoreOptions): Promise<void> {
  if (!isDesktop) { localStorage.removeItem(local(key)); return; }
  await call('secure_delete', { key });
}
export async function isAvailableAsync() { return true; }
