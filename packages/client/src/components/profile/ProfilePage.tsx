import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Avatar } from '@/components/common/Avatar';
import { Spinner } from '@/components/common/Spinner';
import { SettingsCard } from './SettingsCard';
import { useAuthStore } from '@/stores/authStore';
import { updateMe } from '@/utils/api';
import { useToast } from '@/components/common/Toast';

const LANGUAGES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi',
  ta: 'Tamil',
  te: 'Telugu',
  kn: 'Kannada',
  mr: 'Marathi',
};

export function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const theme = useAuthStore((s) => s.theme);
  const setTheme = useAuthStore((s) => s.setTheme);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const { toast } = useToast();

  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(user?.name || '');

  const handleNameSave = async () => {
    if (!nameInput.trim() || nameInput.trim() === user?.name) {
      setEditingName(false);
      return;
    }
    try {
      const updated = await updateMe({ name: nameInput.trim() });
      setUser(updated);
      toast('Name updated', 'success');
    } catch {
      toast('Failed to update', 'error');
    }
    setEditingName(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  if (!user) return <Spinner />;

  return (
    <div className="flex flex-col h-full animate-fadeIn" style={{ background: 'var(--bg)' }}>
      <Header title="Profile" />

      <div className="flex-1 overflow-auto">
        {/* Profile header */}
        <div className="flex flex-col items-center py-6 gap-3">
          <Avatar name={user.name} avatarUrl={user.avatarUrl} size="lg" />
          <div className="text-center">
            <h2
              className="text-xl font-bold"
              style={{ color: 'var(--tx)', letterSpacing: '-0.02em' }}
            >
              {user.name}
            </h2>
            <p className="text-sm mt-0.5" style={{ color: 'var(--tx3)' }}>
              @{user.name.toLowerCase().replace(/\s+/g, '')}
            </p>
          </div>

          {/* Stats */}
          <div className="flex justify-center w-full px-4 mt-2">
            {[
              { label: 'Posts', value: '0' },
              { label: 'Followers', value: '0' },
              { label: 'Following', value: '0' },
            ].map((stat) => (
              <div key={stat.label} className="flex-1 text-center py-3">
                <strong
                  className="block text-lg font-extrabold"
                  style={{ color: 'var(--tx)', letterSpacing: '-0.02em' }}
                >
                  {stat.value}
                </strong>
                <span
                  className="block text-xs font-medium mt-0.5"
                  style={{ color: 'var(--tx3)' }}
                >
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Settings cards */}
        <div className="flex flex-col gap-4 pb-8">
          <SettingsCard
            items={[
              {
                label: 'Name',
                value: user.name,
                onClick: () => {
                  setNameInput(user.name);
                  setEditingName(true);
                },
              },
              {
                label: 'Language',
                value: LANGUAGES[user.language] || user.language,
                onClick: () => {
                  // Could navigate to language picker
                },
              },
              {
                label: 'Phone',
                value: user.phone,
              },
            ]}
          />

          <SettingsCard
            items={[
              {
                label: 'Dark Mode',
                toggle: true,
                toggled: theme === 'dark',
                onToggle: (val) => setTheme(val ? 'dark' : 'light'),
              },
            ]}
          />

          <SettingsCard
            items={[
              {
                label: 'Log Out',
                onClick: handleLogout,
                danger: true,
              },
            ]}
          />

          {/* Version footer */}
          <p
            className="text-center text-[11px] font-medium mt-2"
            style={{ color: 'var(--tx3)' }}
          >
            Weench v0.1.0
          </p>
        </div>
      </div>

      {/* Name edit modal */}
      {editingName && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,.4)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingName(false);
          }}
        >
          <div
            className="w-[calc(100%-48px)] max-w-sm animate-scaleIn"
            style={{
              background: 'var(--card)',
              borderRadius: '20px',
              padding: '24px',
              boxShadow: 'var(--shadow2)',
            }}
          >
            <h3
              className="font-bold mb-4"
              style={{ fontSize: '17px', color: 'var(--tx)' }}
            >
              Edit Name
            </h3>
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              autoFocus
              className="w-full font-sans outline-none transition-all duration-250 mb-4"
              style={{
                padding: '14px 18px',
                background: 'var(--bg)',
                border: '1.5px solid var(--sep)',
                borderRadius: '14px',
                fontSize: '15px',
                color: 'var(--tx)',
              }}
              onKeyDown={(e) => e.key === 'Enter' && handleNameSave()}
            />
            <div className="flex gap-3">
              <button
                onClick={() => setEditingName(false)}
                className="flex-1 py-3 rounded-xl border-none cursor-pointer font-sans font-semibold text-sm pressable"
                style={{
                  background: 'var(--bg3)',
                  color: 'var(--tx)',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleNameSave}
                className="flex-1 py-3 rounded-xl border-none cursor-pointer font-sans font-semibold text-sm pressable"
                style={{
                  background: 'var(--accent)',
                  color: '#fff',
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
