/**
 * UMove Mobile App - Authentication Store
 * Zustand store for global auth state management
 */

import { create } from 'zustand';
import type { User } from '../types/api.types';
import { authService } from '../services/auth.service';
import { HTTP_STATUS } from '../config/api.config';
import { useAppStore } from './app.store';

interface AuthState {
  // State
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  phoneNumber: string | null;
  isPhoneVerified: boolean;

  // Actions
  setUser: (user: User | null) => void;
  setPhoneNumber: (phone: string) => void;
  setPhoneVerified: (verified: boolean) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  login: (user: User) => void;
  logout: () => Promise<void>;
  initializeAuth: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  // Initial State
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  phoneNumber: null,
  isPhoneVerified: false,

  // Actions
  setUser: (user) =>
    set({
      user,
      isAuthenticated: !!user,
    }),

  setPhoneNumber: (phone) =>
    set({
      phoneNumber: phone,
    }),

  setPhoneVerified: (verified) =>
    set({
      isPhoneVerified: verified,
    }),

  setLoading: (loading) =>
    set({
      isLoading: loading,
    }),

  setError: (error) =>
    set({
      error,
    }),

  login: (user) => {
    set({
      user,
      isAuthenticated: true,
      error: null,
    });
    if (user?.role) {
      // Keep mode in sync with the role the user authenticated as.
      void useAppStore.getState().syncModeWithRole(user.role);
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await authService.logout();
      set({
        user: null,
        isAuthenticated: false,
        phoneNumber: null,
        isPhoneVerified: false,
        error: null,
      });
    } catch (error: any) {
      console.error('Logout error:', error);
      // Clear state anyway
      set({
        user: null,
        isAuthenticated: false,
        phoneNumber: null,
        isPhoneVerified: false,
      });
    } finally {
      set({ isLoading: false });
    }
  },

  initializeAuth: async () => {
    set({ isLoading: true });
    try {
      const token = await authService.getAccessToken();
      if (!token) {
        set({
          user: null,
          isAuthenticated: false,
        });
        return;
      }

      const storedUser = await authService.getStoredUserData();
      if (storedUser) {
        set({
          user: storedUser,
          isAuthenticated: true,
        });
        if (storedUser.role) {
          await useAppStore.getState().syncModeWithRole(storedUser.role);
        }
      }

      try {
        const currentUser = await authService.getCurrentUser();
        set({
          user: currentUser,
          isAuthenticated: true,
        });
        if (currentUser.role) {
          await useAppStore.getState().syncModeWithRole(currentUser.role);
        }
      } catch (error: any) {
        const status = (error?.status ?? error?.response?.status) as number | undefined;
        if (status === HTTP_STATUS.UNAUTHORIZED || status === HTTP_STATUS.FORBIDDEN) {
          await authService.logout();
          set({
            user: null,
            isAuthenticated: false,
          });
        } else if (!storedUser) {
          set({
            user: null,
            isAuthenticated: false,
          });
        }
      }
    } catch (error: any) {
      console.error('Initialize auth error:', error);
      set({
        user: null,
        isAuthenticated: false,
      });
    } finally {
      set({ isLoading: false });
    }
  },

  clearError: () =>
    set({
      error: null,
    }),
}));

export default useAuthStore;
