import * as SecureStore from 'expo-secure-store';

/** Sensitive values only (auth tokens). Everything else goes to SQLite. */
export const secureStorage = {
  get: (key: string) => SecureStore.getItemAsync(key),
  set: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  remove: (key: string) => SecureStore.deleteItemAsync(key),
};
