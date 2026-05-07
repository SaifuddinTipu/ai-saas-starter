'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  accessToken: string | null;
  user: { id: string; email: string; name: string } | null;
  organization: { id: string; name: string; slug: string; plan: string } | null;
  setAuth: (data: { accessToken: string; refreshToken: string; user: any; organization: any }) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      user: null,
      organization: null,
      setAuth: ({ accessToken, user, organization }) => set({ accessToken, user, organization }),
      clear: () => set({ accessToken: null, user: null, organization: null }),
    }),
    { name: 'ai-saas-auth' },
  ),
);
