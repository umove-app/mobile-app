/**
 * Secure token storage.
 *
 * Access and refresh tokens are sensitive credentials and must NOT live in
 * AsyncStorage (unencrypted plaintext). They are stored in expo-secure-store,
 * which is backed by the Android Keystore and iOS Keychain (hardware-encrypted).
 *
 * Non-sensitive data (cached user profile, phone number, working API URL)
 * continues to use AsyncStorage elsewhere.
 *
 * A one-time migration moves any tokens previously written to AsyncStorage into
 * SecureStore, so users who are already logged in are not signed out by this
 * change.
 */

import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { STORAGE_KEYS } from '../config/api.config';

// SecureStore keys may only contain alphanumerics, ".", "-", and "_".
const SECURE_ACCESS_KEY = 'umove_access_token';
const SECURE_REFRESH_KEY = 'umove_refresh_token';
const MIGRATION_FLAG = 'umove_secure_token_migrated';

// SecureStore is not available on web; fall back to AsyncStorage there so the
// app still functions in a browser during development.
const isSecureAvailable = Platform.OS !== 'web';

const secureSet = async (key: string, value: string): Promise<void> => {
  if (isSecureAvailable) {
    await SecureStore.setItemAsync(key, value);
  } else {
    await AsyncStorage.setItem(key, value);
  }
};

const secureGet = async (key: string): Promise<string | null> => {
  if (isSecureAvailable) {
    return SecureStore.getItemAsync(key);
  }
  return AsyncStorage.getItem(key);
};

const secureDelete = async (key: string): Promise<void> => {
  if (isSecureAvailable) {
    await SecureStore.deleteItemAsync(key);
  } else {
    await AsyncStorage.removeItem(key);
  }
};

/**
 * Migrate tokens previously stored in AsyncStorage into SecureStore (runs once).
 * Safe to call on every launch; it no-ops after the first successful run.
 */
export const migrateTokensToSecureStore = async (): Promise<void> => {
  try {
    const migrated = await AsyncStorage.getItem(MIGRATION_FLAG);
    if (migrated === 'true') {
      return;
    }

    const legacyAccess = await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    const legacyRefresh = await AsyncStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);

    if (legacyAccess) {
      await secureSet(SECURE_ACCESS_KEY, legacyAccess);
      await AsyncStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    }
    if (legacyRefresh) {
      await secureSet(SECURE_REFRESH_KEY, legacyRefresh);
      await AsyncStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    }

    await AsyncStorage.setItem(MIGRATION_FLAG, 'true');
  } catch (error) {
    console.error('[tokenStorage] Migration error:', error);
  }
};

export const tokenStorage = {
  async getAccessToken(): Promise<string | null> {
    return secureGet(SECURE_ACCESS_KEY);
  },

  async getRefreshToken(): Promise<string | null> {
    return secureGet(SECURE_REFRESH_KEY);
  },

  async setAccessToken(token: string): Promise<void> {
    await secureSet(SECURE_ACCESS_KEY, token);
  },

  async setRefreshToken(token: string): Promise<void> {
    await secureSet(SECURE_REFRESH_KEY, token);
  },

  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([
      secureSet(SECURE_ACCESS_KEY, accessToken),
      secureSet(SECURE_REFRESH_KEY, refreshToken),
    ]);
  },

  async clearTokens(): Promise<void> {
    await Promise.all([
      secureDelete(SECURE_ACCESS_KEY),
      secureDelete(SECURE_REFRESH_KEY),
    ]);
  },
};

export default tokenStorage;
