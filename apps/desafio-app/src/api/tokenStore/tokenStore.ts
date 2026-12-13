import * as SecureStore from 'expo-secure-store';

/** Where the participant token lives between launches (D-63: never in the APK, never in logs). */
export interface TokenStore {
  get(): Promise<string | null>;
  set(token: string): Promise<void>;
  clear(): Promise<void>;
}

const TOKEN_KEY = 'participant-token';

export function createSecureTokenStore(): TokenStore {
  return {
    get: () => SecureStore.getItemAsync(TOKEN_KEY),
    set: (token) => SecureStore.setItemAsync(TOKEN_KEY, token),
    clear: () => SecureStore.deleteItemAsync(TOKEN_KEY),
  };
}
