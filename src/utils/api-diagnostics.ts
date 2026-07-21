/**
 * API Diagnostics Utility
 * Helps diagnose connection issues between frontend and backend
 */

import { Platform } from 'react-native';
import { API_BASE_URL } from '../config/api.config';

export interface DiagnosticResult {
  success: boolean;
  message: string;
  details?: any;
}

/**
 * Test basic connectivity to the backend server
 */
export async function testBackendConnection(): Promise<DiagnosticResult> {
  try {
    console.log('[Diagnostics] Testing connection to:', API_BASE_URL);
    console.log('[Diagnostics] Platform:', Platform.OS);
    console.log('[Diagnostics] Environment:', __DEV__ ? 'development' : 'production');

    // Try a simple fetch with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(`${API_BASE_URL}/auth/customer/send-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ phone: '+2348139167698' }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const data = await response.json();

    console.log('[Diagnostics] Response status:', response.status);
    console.log('[Diagnostics] Response data:', data);

    if (response.ok) {
      return {
        success: true,
        message: 'Successfully connected to backend',
        details: { status: response.status, data },
      };
    } else {
      return {
        success: false,
        message: `Backend responded with error: ${response.status}`,
        details: { status: response.status, data },
      };
    }
  } catch (error: any) {
    console.error('[Diagnostics] Connection test failed:', error);

    let message = 'Unknown error';
    if (error.name === 'AbortError') {
      message = 'Request timed out after 5 seconds';
    } else if (error.message) {
      message = error.message;
    }

    return {
      success: false,
      message: `Connection failed: ${message}`,
      details: {
        name: error.name,
        message: error.message,
        url: API_BASE_URL,
        platform: Platform.OS,
      },
    };
  }
}

/**
 * Get diagnostic information about the API configuration
 */
export function getApiDiagnosticInfo() {
  return {
    baseUrl: API_BASE_URL,
    platform: Platform.OS,
    isDevelopment: __DEV__,
    expectedUrl: Platform.OS === 'android'
      ? 'https://umove-api.onrender.com/api/v1'
      : 'https://umove-api.onrender.com/api/v1',
  };
}

/**
 * Run full diagnostic suite
 */
export async function runFullDiagnostics(): Promise<DiagnosticResult[]> {
  const results: DiagnosticResult[] = [];

  // Test 1: API Configuration
  const config = getApiDiagnosticInfo();
  console.log('[Diagnostics] API Configuration:', config);
  results.push({
    success: true,
    message: 'API Configuration loaded',
    details: config,
  });

  // Test 2: Backend Connection
  const connectionTest = await testBackendConnection();
  results.push(connectionTest);

  return results;
}
