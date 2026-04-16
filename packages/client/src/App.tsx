import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import { ToastProvider } from './components/common/Toast';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { NotFound } from './components/common/NotFound';
import { SocketProvider } from './hooks/useSocket';
import { AppShell } from './components/layout/AppShell';
import { LoginPhone } from './components/auth/LoginPhone';
import { LoginOTP } from './components/auth/LoginOTP';
import { ForgotPassword } from './components/auth/ForgotPassword';
import { Onboarding } from './components/auth/Onboarding';
import { ChatList } from './components/chat/ChatList';
import { ChatView } from './components/chat/ChatView';
import { DiscoverFeed } from './components/feed/DiscoverFeed';
import { ProfilePage } from './components/profile/ProfilePage';
import { useEffect } from 'react';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function ThemeManager({ children }: { children: React.ReactNode }) {
  const theme = useAuthStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ThemeManager>
          <ToastProvider>
            <SocketProvider>
              <Routes>
                <Route path="/login" element={<LoginPhone />} />
                <Route path="/login/otp" element={<LoginOTP />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/onboarding" element={<Onboarding />} />
                <Route
                  path="/"
                  element={
                    <RequireAuth>
                      <AppShell />
                    </RequireAuth>
                  }
                >
                  <Route index element={<Navigate to="/messages" replace />} />
                  <Route path="messages" element={<ChatList />} />
                  <Route path="discover" element={<DiscoverFeed />} />
                  <Route path="profile" element={<ProfilePage />} />
                </Route>
                <Route
                  path="/chat/:conversationId"
                  element={
                    <RequireAuth>
                      <ChatView />
                    </RequireAuth>
                  }
                />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </SocketProvider>
          </ToastProvider>
        </ThemeManager>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
