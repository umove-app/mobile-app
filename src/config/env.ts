import { Platform } from 'react-native';

let hasLogged = false;

type EnvKey =
  | 'EXPO_PUBLIC_API_BASE_URL_DEV'
  | 'EXPO_PUBLIC_API_BASE_URL_PROD'
  | 'EXPO_PUBLIC_GOOGLE_MAPS_API_KEY'
  | 'EXPO_PUBLIC_PAYSTACK_PUBLIC_KEY'
  | 'EXPO_PUBLIC_WEBSOCKET_URL_DEV'
  | 'EXPO_PUBLIC_WEBSOCKET_URL_PROD';

/**
 * Static map of environment values.
 *
 * IMPORTANT: Expo/Metro inlines `process.env.EXPO_PUBLIC_*` values at build time
 * ONLY when accessed via a literal, static member expression. Dynamic access
 * such as `process.env[key]` is NOT substituted and resolves to `undefined` in
 * production builds. Every supported key must therefore be referenced explicitly
 * here so the value is correctly inlined in release builds.
 */
const ENV: Record<EnvKey, string | undefined> = {
  EXPO_PUBLIC_API_BASE_URL_DEV: process.env.EXPO_PUBLIC_API_BASE_URL_DEV,
  EXPO_PUBLIC_API_BASE_URL_PROD: process.env.EXPO_PUBLIC_API_BASE_URL_PROD,
  EXPO_PUBLIC_GOOGLE_MAPS_API_KEY: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
  EXPO_PUBLIC_PAYSTACK_PUBLIC_KEY: process.env.EXPO_PUBLIC_PAYSTACK_PUBLIC_KEY,
  EXPO_PUBLIC_WEBSOCKET_URL_DEV: process.env.EXPO_PUBLIC_WEBSOCKET_URL_DEV,
  EXPO_PUBLIC_WEBSOCKET_URL_PROD: process.env.EXPO_PUBLIC_WEBSOCKET_URL_PROD,
};

const keys: EnvKey[] = [
  'EXPO_PUBLIC_API_BASE_URL_DEV',
  'EXPO_PUBLIC_API_BASE_URL_PROD',
  'EXPO_PUBLIC_GOOGLE_MAPS_API_KEY',
  'EXPO_PUBLIC_PAYSTACK_PUBLIC_KEY',
  'EXPO_PUBLIC_WEBSOCKET_URL_DEV',
  'EXPO_PUBLIC_WEBSOCKET_URL_PROD',
];

export const getEnv = (key: EnvKey): string => {
  const value = ENV[key];
  if (__DEV__ && (!value || value.trim().length === 0)) {
    console.warn(`[env] Missing ${key}`);
  }
  return value ?? '';
};

export const normalizeLocalhostUrl = (url: string, fallback: string): string => {
  if (!url) {
    return fallback;
  }

  if (Platform.OS !== 'android' && url.includes('10.0.2.2')) {
    return url.replace('10.0.2.2', 'localhost');
  }

  return url;
};

export const logEnvSummary = () => {
  if (!__DEV__ || hasLogged) {
    return;
  }
  hasLogged = true;
  const summary = keys.map((key) => ({
    key,
    present: Boolean(ENV[key]),
    length: ENV[key]?.length ?? 0,
  }));
  console.log('[env] Expo public env summary', summary);
};

logEnvSummary();
