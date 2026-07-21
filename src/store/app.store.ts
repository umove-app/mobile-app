/**
 * UMove Mobile App - App Store
 * Zustand store for app-wide state (mode switching, etc.)
 *
 * IMPORTANT: "mode" is NOT a cosmetic UI flag. The backend enforces ONE role
 * per account (CUSTOMER or DRIVER). Switching mode therefore performs a real
 * server-side role change (PATCH /customer/profile) which re-issues auth
 * tokens, and the local mode is always kept in sync with the authenticated
 * user's role. The persisted mode is only a startup hint; the authenticated
 * role is the source of truth.
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService } from '../services/auth.service';
import { useAuthStore } from './auth.store';
import { UserRole } from '../types/api.types';

export type AppMode = 'CUSTOMER' | 'DRIVER';

interface AppState {
  // State
  mode: AppMode;
  isLoading: boolean;
  isSwitchingMode: boolean;
  error: string | null;

  // Actions
  /**
   * Switch the active role on the server and locally.
   * Performs PATCH /customer/profile { role }, stores the re-issued tokens,
   * refreshes the authenticated user, and updates local mode.
   * Returns true on success, false on failure (error is set on the store).
   */
  switchMode: (mode: AppMode) => Promise<boolean>;
  /** Toggle between CUSTOMER and DRIVER (server-backed, same as switchMode). */
  toggleMode: () => Promise<boolean>;
  /**
   * Set the local mode only, WITHOUT a server call.
   * Used pre-authentication (e.g. the login role selector) and to keep mode
   * in sync with the authenticated role after login/refresh.
   */
  setModeLocal: (mode: AppMode) => Promise<void>;
  /** Restore the persisted mode hint on app launch. */
  initializeMode: () => Promise<void>;
  /** Align local mode with a known user role (no server call). */
  syncModeWithRole: (role: UserRole) => Promise<void>;
  clearError: () => void;
}

const MODE_STORAGE_KEY = 'umove_app_mode';

const roleToMode = (role: UserRole): AppMode =>
  role === UserRole.DRIVER ? 'DRIVER' : 'CUSTOMER';

const modeToRole = (mode: AppMode): UserRole =>
  mode === 'DRIVER' ? UserRole.DRIVER : UserRole.CUSTOMER;

export const useAppStore = create<AppState>((set, get) => ({
  // Initial State
  mode: 'CUSTOMER',
  isLoading: false,
  isSwitchingMode: false,
  error: null,

  setModeLocal: async (mode) => {
    set({ mode });
    try {
      await AsyncStorage.setItem(MODE_STORAGE_KEY, mode);
    } catch (error) {
      console.error('[AppStore] Error saving mode:', error);
    }
  },

  syncModeWithRole: async (role) => {
    const nextMode = roleToMode(role);
    if (get().mode !== nextMode) {
      await get().setModeLocal(nextMode);
    } else {
      // Persist anyway so the startup hint matches the real role.
      try {
        await AsyncStorage.setItem(MODE_STORAGE_KEY, nextMode);
      } catch (error) {
        console.error('[AppStore] Error persisting synced mode:', error);
      }
    }
  },

  switchMode: async (mode) => {
    const authState = useAuthStore.getState();

    // Must be authenticated to switch roles on the server.
    if (!authState.isAuthenticated) {
      set({ error: 'You must be signed in to switch modes.' });
      return false;
    }

    // Already in the requested mode and it matches the authenticated role.
    if (get().mode === mode && authState.user?.role === modeToRole(mode)) {
      return true;
    }

    set({ isSwitchingMode: true, error: null });

    try {
      const updatedUser = await authService.updateProfile({
        role: modeToRole(mode),
      });

      // Keep the global auth user in sync with the new role + fresh data.
      useAuthStore.getState().setUser(updatedUser);

      await get().setModeLocal(mode);
      return true;
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to switch mode. Please try again.';
      set({ error: message });
      return false;
    } finally {
      set({ isSwitchingMode: false });
    }
  },

  toggleMode: async () => {
    const currentMode = get().mode;
    const newMode: AppMode = currentMode === 'CUSTOMER' ? 'DRIVER' : 'CUSTOMER';
    return get().switchMode(newMode);
  },

  initializeMode: async () => {
    set({ isLoading: true });
    try {
      const savedMode = await AsyncStorage.getItem(MODE_STORAGE_KEY);
      if (savedMode === 'CUSTOMER' || savedMode === 'DRIVER') {
        set({ mode: savedMode });
      }
    } catch (error) {
      console.error('[AppStore] Error loading mode:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  clearError: () => set({ error: null }),
}));

export default useAppStore;
