import { create } from 'zustand';
import type { User } from '@/types';

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  theme: 'light' | 'dark';
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  setRefreshToken: (refreshToken: string | null) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem('weench_token'),
  refreshToken: localStorage.getItem('weench_refresh'),
  theme: (localStorage.getItem('weench_theme') as 'light' | 'dark') || 'light',

  setUser: (user) => set({ user }),

  setToken: (token) => {
    if (token) {
      localStorage.setItem('weench_token', token);
    } else {
      localStorage.removeItem('weench_token');
    }
    set({ token });
  },

  setRefreshToken: (refreshToken) => {
    if (refreshToken) {
      localStorage.setItem('weench_refresh', refreshToken);
    } else {
      localStorage.removeItem('weench_refresh');
    }
    set({ refreshToken });
  },

  setTheme: (theme) => {
    localStorage.setItem('weench_theme', theme);
    set({ theme });
  },

  logout: () => {
    const token = localStorage.getItem('weench_token');
    localStorage.removeItem('weench_token');
    localStorage.removeItem('weench_refresh');
    localStorage.removeItem('weench_theme');
    set({ user: null, token: null, refreshToken: null });
    // Call API logout to blacklist the token
    if (token) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      }).catch(() => {});
    }
  },
}));
