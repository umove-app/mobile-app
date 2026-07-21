/**
 * UMove Mobile App - Home Tab
 * Displays customer or driver home screen based on mode
 *
 * Platform-specific behavior:
 * - Native (Android/iOS): Full driver interface with maps
 * - Web: Fallback message (DriverHomeScreen.web.tsx)
 */

import React from 'react';
import { useAppStore } from '../../src/store/app.store';
import CustomerHomeScreen from '../../src/screens/customer/CustomerHomeScreen';
import DriverHomeScreen from '../../src/screens/driver/DriverHomeScreen';

export default function HomeTab() {
  const { mode } = useAppStore();

  return mode === 'CUSTOMER' ? <CustomerHomeScreen /> : <DriverHomeScreen />;
}
