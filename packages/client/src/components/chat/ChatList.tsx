import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit, MessageSquare } from 'lucide-react';
import { Header, HeaderButton } from '@/components/layout/Header';
import { SearchBar } from '@/components/common/SearchBar';
import { Avatar } from '@/components/common/Avatar';
import { Spinner } from '@/components/common/Spinner';
import { ContactPicker } from './ContactPicker';
import { useChatStore } from '@/stores/chatStore';
import { getConversations } from '@/utils/api';
import { useAuthStore } from '@/stores/authStore';
import { formatTime } from '@/utils/time';

export function ChatList() {
  const [search, setSearch] = useState('');
  const [showPicker, setShowPicker] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const conversations = useChatStore((s) => s.conversations);
  const setConversations = useChatStore((s) => s.setConversations);
  const userId = useAuthStore((s) => s.user?.id);
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    setError(null);
    getConversations()
      .then(setConversations)
      .catch(() => setError('Failed to load conversations'))
      .finally(() => setLoading(false));
  }, [setConversations]);

  const filtered = conversations.filter((conv) => {
    if (!search) return true;
    const other = conv.participants.find((p) => p.id !== userId);
    return other?.name.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="flex flex-col h-full animate-fadeIn" style={{ background: 'var(--bg)' }}>
      <Header
        title="Messages"
        right={
          <HeaderButton onClick={() => setShowPicker(true)}>
            <Edit className="w-5 h-5" />
          </HeaderButton>
        }
      />

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Search conversations..."
      />

      <div className="flex-1 overflow-auto">
        {loading ? (
          <Spinner />
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-20 gap-2">
            <p className="text-sm" style={{ color: 'var(--red)' }}>{error}</p>
            <button
              onClick={() => {
                setLoading(true);
                setError(null);
                getConversations()
                  .then(setConversations)
                  .catch(() => setError('Failed to load conversations'))
                  .finally(() => setLoading(false));
              }}
              className="text-sm font-semibold border-none bg-transparent cursor-pointer"
              style={{ color: 'var(--blue)' }}
            >
              Retry
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: 'var(--bg3)' }}
            >
              <MessageSquare className="w-7 h-7" style={{ color: 'var(--tx3)' }} />
            </div>
            <div className="text-center">
              <p className="font-semibold text-[15px]" style={{ color: 'var(--tx)' }}>
                Start a conversation
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--tx3)' }}>
                Tap the compose button to begin
              </p>
            </div>
          </div>
        ) : (
          filtered.map((conv) => {
            const other = conv.participants.find((p) => p.id !== userId);
            if (!other) return null;
            const preview = conv.lastMessage?.translatedText || conv.lastMessage?.text || '';
            return (
              <button
                key={conv.id}
                onClick={() => navigate(`/chat/${conv.id}`)}
                className="flex items-center gap-3.5 w-full border-none bg-transparent cursor-pointer text-left font-sans transition-all duration-150 pressable"
                style={{ padding: '14px 20px', color: 'var(--tx)' }}
              >
                <Avatar
                  name={other.name}
                  avatarUrl={other.avatarUrl}
                  size="md"
                  online={other.online}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[15px] truncate">
                      {other.name}
                    </span>
                    <span
                      className="text-[11px] font-medium flex-shrink-0"
                      style={{ color: 'var(--tx3)' }}
                    >
                      {conv.lastMessage ? formatTime(conv.lastMessage.createdAt) : ''}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span
                      className="text-[13px] truncate"
                      style={{ color: 'var(--tx2)' }}
                    >
                      {preview}
                    </span>
                    {conv.unreadCount > 0 && (
                      <span
                        className="flex-shrink-0 min-w-[20px] h-5 rounded-full flex items-center justify-center text-[11px] font-bold text-white px-1.5"
                        style={{ background: 'var(--blue)' }}
                      >
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      {showPicker && <ContactPicker onClose={() => setShowPicker(false)} />}
    </div>
  );
}
