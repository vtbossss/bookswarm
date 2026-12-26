import * as SecureStore from 'expo-secure-store';

/** Small values kept on this phone, encrypted. On the web, see storage.web.ts */
export const storage = {
  get: (key: string): Promise<string | null> => SecureStore.getItemAsync(key),
  set: (key: string, value: string): Promise<void> =>
    SecureStore.setItemAsync(key, value),
  remove: (key: string): Promise<void> => SecureStore.deleteItemAsync(key),
};
