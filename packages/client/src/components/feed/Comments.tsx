import { useState, useEffect, useRef } from 'react';
import { X, Send } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { getComments, addComment } from '@/utils/api';
import { useFeedStore } from '@/stores/feedStore';
import { useToast } from '@/components/common/Toast';
import { timeAgo } from '@/utils/time';
import type { Comment } from '@/types';

interface CommentsProps {
  postId: string;
  onClose: () => void;
}

export function Comments({ postId, onClose }: CommentsProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const updatePostCommentCount = useFeedStore((s) => s.updatePostCommentCount);
  const { toast } = useToast();

  useEffect(() => {
    getComments(postId)
      .then((res) => setComments(res.comments))
      .catch(() => toast('Failed to load comments', 'error'))
      .finally(() => setLoading(false));
  }, [postId, toast]);

  const handleSend = async () => {
    if (!input.trim() || sending) return;
    const text = input.trim();
    setInput('');
    setSending(true);
    try {
      const comment = await addComment(postId, text);
      setComments((prev) => [...prev, comment]);
      updatePostCommentCount(postId, 1);
    } catch {
      toast('Failed to add comment', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end"
      style={{ background: 'rgba(0,0,0,.4)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="animate-modalUp flex flex-col"
        style={{
          background: 'var(--bg)',
          borderRadius: '20px 20px 0 0',
          maxHeight: '70vh',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between flex-shrink-0"
          style={{ padding: '16px 20px 12px' }}
        >
          <h2
            className="font-bold"
            style={{ fontSize: '17px', color: 'var(--tx)' }}
          >
            Comments ({comments.length})
          </h2>
          <button
            onClick={onClose}
            className="p-1 border-none bg-transparent cursor-pointer pressable-sm"
            style={{ color: 'var(--tx2)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Comment list */}
        <div className="flex-1 overflow-auto px-5 pb-4">
          {loading ? (
            <div className="py-8 text-center text-sm" style={{ color: 'var(--tx3)' }}>
              Loading...
            </div>
          ) : comments.length === 0 ? (
            <div className="py-8 text-center text-sm" style={{ color: 'var(--tx3)' }}>
              No comments yet
            </div>
          ) : (
            comments.map((c) => (
              <div key={c.id} className="flex gap-3 py-3 animate-fadeIn">
                <Avatar
                  name={c.user.name}
                  avatarUrl={c.user.avatarUrl}
                  size="xs"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="font-semibold text-[13px]" style={{ color: 'var(--tx)' }}>
                      {c.user.name}
                    </span>
                    <span className="text-[11px]" style={{ color: 'var(--tx3)' }}>
                      {timeAgo(c.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm mt-0.5" style={{ color: 'var(--tx)' }}>
                    {c.text}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Input */}
        <div
          className="flex gap-2.5 items-center flex-shrink-0"
          style={{
            padding: '8px 16px 12px',
            borderTop: '.5px solid var(--sep)',
          }}
        >
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Add a comment..."
            className="flex-1 font-sans outline-none"
            style={{
              padding: '10px 16px',
              background: 'var(--card)',
              border: '1.5px solid var(--sep)',
              borderRadius: '20px',
              fontSize: '14px',
              color: 'var(--tx)',
              boxShadow: 'var(--shadow)',
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || sending}
            className="w-9 h-9 rounded-full border-none cursor-pointer flex items-center justify-center transition-all duration-200 flex-shrink-0 pressable-sm"
            style={{
              background: input.trim() ? 'var(--accent)' : 'var(--bg3)',
              color: input.trim() ? '#fff' : 'var(--tx3)',
            }}
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
