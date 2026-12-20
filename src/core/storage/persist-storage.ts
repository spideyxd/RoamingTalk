import Storage from 'expo-sqlite/kv-store';
import { createJSONStorage } from 'zustand/middleware';

/** Zustand persistence backed by expo-sqlite's key-value store (non-sensitive data only). */
export const persistStorage = createJSONStorage(() => Storage);
