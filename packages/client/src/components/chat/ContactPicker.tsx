import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { SearchBar } from '@/components/common/SearchBar';
import { getUsers, createConversation } from '@/utils/api';
import { useToast } from '@/components/common/Toast';
import type { User } from '@/types';

interface ContactPickerProps {
  onClose: () => void;
}

export function ContactPicker({ onClose }: ContactPickerProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    getUsers(search || undefined)
      .then(setUsers)
      .catch(() => toast('Failed to load contacts', 'error'))
      .finally(() => setLoading(false));
  }, [search, toast]);

  const handleSelect = async (user: User) => {
    try {
      const conv = await createConversation(user.id);
      onClose();
      navigate(`/chat/${conv.id}`);
    } catch {
      toast('Failed to create chat', 'error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col"
      style={{ background: 'var(--bg)' }}
    >
      <div className="animate-slideIn flex flex-col h-full">
        {/* Header */}
        <header
          className="flex items-center gap-3 flex-shrink-0 z-10"
          style={{ padding: '0 20px', height: '52px' }}
        >
          <button
            onClick={onClose}
            className="p-2 flex border-none bg-transparent cursor-pointer rounded-xl pressable-sm"
            style={{ color: 'var(--tx2)' }}
          >
            <X className="w-5 h-5" />
          </button>
          <h1
            className="font-bold flex-1"
            style={{ fontSize: '18px', color: 'var(--tx)' }}
          >
            New Chat
          </h1>
        </header>

        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search people..."
        />

        {/* Users list */}
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <p className="text-sm" style={{ color: 'var(--tx3)' }}>
                Loading...
              </p>
            </div>
          ) : users.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <p className="text-sm" style={{ color: 'var(--tx3)' }}>
                No users found
              </p>
            </div>
          ) : (
            users.map((user) => (
              <button
                key={user.id}
                onClick={() => handleSelect(user)}
                className="flex items-center gap-3.5 w-full border-none bg-transparent cursor-pointer text-left font-sans transition-all duration-150 pressable"
                style={{
                  padding: '14px 20px',
                  color: 'var(--tx)',
                }}
              >
                <Avatar
                  name={user.name}
                  avatarUrl={user.avatarUrl}
                  size="md"
                  online={user.online}
                />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-[15px]">{user.name}</div>
                  <div className="text-xs" style={{ color: 'var(--tx3)' }}>
                    {user.language}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
