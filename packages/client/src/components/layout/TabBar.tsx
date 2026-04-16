import { useLocation, useNavigate } from 'react-router-dom';
import { MessageSquare, Compass, User } from 'lucide-react';

const tabs = [
  { path: '/messages', label: 'Messages', icon: MessageSquare },
  { path: '/discover', label: 'Discover', icon: Compass },
  { path: '/profile', label: 'Profile', icon: User },
] as const;

export function TabBar() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav
      className="flex flex-shrink-0 tab-bar-glass"
      style={{ boxShadow: '0 -1px 0 var(--sep)' }}
    >
      {tabs.map((tab) => {
        const active = location.pathname === tab.path;
        const Icon = tab.icon;
        return (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            className="flex-1 flex flex-col items-center justify-center gap-[3px] pt-2 pb-1 bg-transparent border-none cursor-pointer font-sans transition-all duration-200"
            style={{
              fontSize: '10px',
              fontWeight: active ? 600 : 500,
              color: active ? 'var(--tx)' : 'var(--tx3)',
            }}
          >
            <Icon
              className="w-6 h-6 transition-transform duration-200"
              style={{
                transform: active ? 'scale(1.08)' : 'scale(1)',
              }}
              fill={active ? 'currentColor' : 'none'}
              strokeWidth={1.6}
            />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
