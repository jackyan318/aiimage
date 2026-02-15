import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  nickname: string;
  avatarUrl?: string;
}

interface Quota {
  remaining: number;
  planType: string;
  expiresAt?: string;
}

interface UserState {
  user: User | null;
  token: string | null;
  quota: Quota | null;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  setQuota: (quota: Quota | null) => void;
  logout: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      quota: null,
      setUser: (user) => set({ user }),
      setToken: (token) => set({ token }),
      setQuota: (quota) => set({ quota }),
      logout: () => set({ user: null, token: null, quota: null }),
    }),
    {
      name: 'user-storage',
    }
  )
);
