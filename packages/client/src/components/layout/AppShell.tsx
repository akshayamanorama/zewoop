import { Outlet } from 'react-router-dom';
import { TabBar } from './TabBar';
import { useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { getMe } from '@/utils/api';

export function AppShell() {
  const setUser = useAuthStore((s) => s.setUser);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (!user) {
      getMe()
        .then(setUser)
        .catch(() => {
          // Will be handled by 401 interceptor
        });
    }
  }, [user, setUser]);

  return (
    <div
      className="w-full flex flex-col"
      style={{
        minHeight: '100dvh',
        background: 'var(--bg)',
      }}
    >
      <div className="flex-1 overflow-hidden relative">
        <Outlet />
      </div>
      <TabBar />
    </div>
  );
}
