/**
 * API URLs Configuration with Fallback Support
 * Production-grade solution for Android emulator connectivity issues
 */

import { Platform } from 'react-native';
import { getEnv, normalizeLocalhostUrl } from './env';

/**
 * Get all possible API base URLs for the current platform.
 * Returns URLs in order of preference (most likely to work first).
 *
 * The URL configured in EXPO_PUBLIC_API_BASE_URL_DEV ALWAYS takes priority, so
 * the deployment's configured host (e.g. your LAN IP for Expo Go on a real
 * device) is used first. Platform defaults are only appended as fallbacks.
 */
export function getApiBaseUrls(): string[] {
  const baseUrls: string[] = [];

  // 1. Highest priority: the explicitly configured dev URL from .env.
  const envUrl = getEnv('EXPO_PUBLIC_API_BASE_URL_DEV');
  if (envUrl && envUrl.trim() !== '') {
    baseUrls.push(normalizeLocalhostUrl(envUrl.trim(), envUrl.trim()));
  }

  // 2. Platform-specific fallbacks (only used if the configured URL fails).
  if (Platform.OS === 'android') {
    // Android emulator special host alias.
    baseUrls.push('http://10.0.2.2:4000/api/v1');
    // Localhost (works with adb reverse over USB).
    baseUrls.push('http://localhost:4000/api/v1');
  } else {
    // iOS simulator / web share the host network.
    baseUrls.push('http://localhost:4000/api/v1');
  }

  // De-duplicate while preserving order.
  return Array.from(new Set(baseUrls));
}

/**
 * Test if a URL is reachable
 */
export async function testApiUrl(baseUrl: string): Promise<boolean> {
  try {
    console.log(`[API URLs] Testing connectivity to: ${baseUrl}`);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 second timeout

    const response = await fetch(`${baseUrl}/auth/customer/send-otp`, {
      method: 'OPTIONS', // Use OPTIONS for quick connectivity test
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    // Even if we get 404 or 400, it means the server is reachable
    const isReachable = response.status < 500;
    console.log(`[API URLs] ${baseUrl} - ${isReachable ? 'REACHABLE' : 'UNREACHABLE'} (status: ${response.status})`);

    return isReachable;
  } catch (error: any) {
    console.log(`[API URLs] ${baseUrl} - FAILED (${error.message})`);
    return false;
  }
}

/**
 * Find the first working API URL from the list
 */
export async function findWorkingApiUrl(): Promise<string> {
  const urls = getApiBaseUrls();
  console.log(`[API URLs] Testing ${urls.length} possible URLs...`);

  for (const url of urls) {
    const isWorking = await testApiUrl(url);
    if (isWorking) {
      console.log(`[API URLs] ✓ Found working URL: ${url}`);
      return url;
    }
  }

  // If none work, return the first one anyway
  console.warn(`[API URLs] ⚠ No working URLs found, using default: ${urls[0]}`);
  return urls[0];
}

/**
 * Get default URL without testing (faster startup)
 */
export function getDefaultApiUrl(): string {
  return getApiBaseUrls()[0];
}
