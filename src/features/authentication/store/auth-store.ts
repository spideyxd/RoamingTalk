import { create } from 'zustand';

import { logger } from '@/core/logging/logger';
import type { SignInInput, SignUpInput, User } from '../schemas/auth';
import { authService } from '../services/auth-service';

type AuthStatus = 'restoring' | 'signedOut' | 'signedIn';

interface AuthState {
  status: AuthStatus;
  user: User | null;
  restore: () => Promise<void>;
  signIn: (input: SignInInput) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()((set) => ({
  status: 'restoring',
  user: null,
  restore: async () => {
    try {
      const user = await authService.restore();
      set({ user, status: user ? 'signedIn' : 'signedOut' });
    } catch (error) {
      logger.warn('Session restore failed', { error: String(error) });
      set({ user: null, status: 'signedOut' });
    }
  },
  signIn: async (input) => {
    const user = await authService.signIn(input);
    set({ user, status: 'signedIn' });
  },
  signUp: async (input) => {
    const user = await authService.signUp(input);
    set({ user, status: 'signedIn' });
  },
  signOut: async () => {
    await authService.signOut();
    set({ user: null, status: 'signedOut' });
  },
}));
