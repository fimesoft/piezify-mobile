import Storage from 'expo-sqlite/kv-store';

/** Datos locales no sensibles (carritos, preferencias). */
export const localStorage = {
  getJson<T>(key: string, parse: (value: unknown) => T | null): T | null {
    const raw = Storage.getItemSync(key);
    if (!raw) return null;
    try {
      return parse(JSON.parse(raw));
    } catch {
      return null;
    }
  },
  setJson(key: string, value: unknown) {
    Storage.setItemSync(key, JSON.stringify(value));
  },
  remove(key: string) {
    Storage.removeItemSync(key);
  },
};
