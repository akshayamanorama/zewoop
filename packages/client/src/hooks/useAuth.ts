import { useCallback } from 'react';
import { useAuthStore } from '@/stores/authStore';
import type { User, AuthResponse } from '@/types';

export function useAuth() {
  const { user, token, setUser, setToken, setRefreshToken, logout: storeLogout, theme, setTheme } = useAuthStore();

  const login = useCallback(
    (data: AuthResponse) => {
      setToken(data.token);
      setRefreshToken(data.refreshToken);
      setUser(data.user);
    },
    [setToken, setRefreshToken, setUser]
  );

  const updateUser = useCallback(
    (updates: Partial<User>) => {
      if (user) {
        setUser({ ...user, ...updates });
      }
    },
    [user, setUser]
  );

  const logout = useCallback(() => {
    storeLogout();
  }, [storeLogout]);

  return {
    user,
    token,
    isAuthenticated: !!token,
    login,
    logout,
    updateUser,
    theme,
    setTheme,
  };
}
