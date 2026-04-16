import { ArrowLeft } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { useFeedStore } from '@/stores/feedStore';
import { timeAgo } from '@/utils/time';
import { useEffect } from 'react';

interface NotificationsProps {
  onClose: () => void;
}

export function Notifications({ onClose }: NotificationsProps) {
  const notifications = useFeedStore((s) => s.notifications);
  const markNotificationsRead = useFeedStore((s) => s.markNotificationsRead);

  useEffect(() => {
    markNotificationsRead();
  }, [markNotificationsRead]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col animate-slideIn"
      style={{ background: 'var(--bg)' }}
    >
      {/* Header */}
      <header
        className="flex items-center gap-3 flex-shrink-0"
        style={{ padding: '0 20px', height: '52px' }}
      >
        <button
          onClick={onClose}
          className="p-2 flex border-none bg-transparent cursor-pointer rounded-xl pressable-sm"
          style={{ color: 'var(--tx2)' }}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1
          className="font-bold flex-1"
          style={{ fontSize: '18px', color: 'var(--tx)' }}
        >
          Notifications
        </h1>
      </header>

      {/* List */}
      <div className="flex-1 overflow-auto">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <p className="text-sm" style={{ color: 'var(--tx3)' }}>
              No notifications yet
            </p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className="flex items-center gap-3 animate-fadeIn"
              style={{
                padding: '14px 20px',
                background: n.read ? 'transparent' : 'rgba(0,122,255,.03)',
              }}
            >
              <Avatar
                name={n.user.name}
                avatarUrl={n.user.avatarUrl}
                size="sm"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm" style={{ color: 'var(--tx)' }}>
                  <span className="font-semibold">{n.user.name}</span>{' '}
                  {n.type === 'like'
                    ? 'liked your post'
                    : n.type === 'comment'
                      ? `commented: ${n.text}`
                      : 'started following you'}
                </p>
                <span className="text-[11px] font-medium" style={{ color: 'var(--tx3)' }}>
                  {timeAgo(n.createdAt)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
