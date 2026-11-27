import Storage from 'expo-sqlite/kv-store';

/** Small synchronous preferences (theme, the active session id), read before the first render. */
export const deviceStorage = {
  read<T>(key: string): T | null {
    try {
      const raw = Storage.getItemSync(key);
      return raw === null ? null : (JSON.parse(raw) as T);
    } catch {
      return null;
    }
  },
  write(key: string, value: unknown) {
    try {
      Storage.setItemSync(key, JSON.stringify(value));
    } catch {
      // Preferences are best effort.
    }
  },
  remove(key: string) {
    try {
      Storage.removeItemSync(key);
    } catch {
      // Ignore.
    }
  },
};
