import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

type Store = { load: () => Promise<void>; empty: () => Promise<void> };

const stores: Store[] = [];

/** Reads every saved value. Runs once, before the first screen */
export const loadPersisted = () => Promise.all(stores.map((store) => store.load()));

/** Puts every saved value back to its start */
export const emptyPersisted = () => Promise.all(stores.map((store) => store.empty()));

/** A value that stays on this phone or browser, and redraws the screens that use it */
export function persisted<T>(key: string, initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  let writing = Promise.resolve();

  const store = {
    load: async () => {
      try {
        const saved = await AsyncStorage.getItem(key);
        if (saved !== null) value = JSON.parse(saved) as T;
      } catch {
        // Unreadable, so start from the initial value
      }
    },
    empty: () => store.set(() => initial),
    get: () => value,
    /** Shows the change at once. Wait for the promise only if it must survive a crash */
    set: (change: (current: T) => T): Promise<void> => {
      value = change(value);
      listeners.forEach((listener) => listener());
      // If it cannot be saved, it still holds until the app closes
      const text = JSON.stringify(value);
      writing = writing.then(() => AsyncStorage.setItem(key, text)).catch(() => {});
      return writing;
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  stores.push(store);
  return store;
}

export function usePersisted<T>(store: {
  get: () => T;
  subscribe: (listener: () => void) => () => void;
}): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
