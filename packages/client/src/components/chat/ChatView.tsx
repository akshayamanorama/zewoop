import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Phone, Video, Send } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { MessageBubble } from './MessageBubble';
import { useChatStore } from '@/stores/chatStore';
import { useAuthStore } from '@/stores/authStore';
import { useSocket } from '@/hooks/useSocket';
import {
  getMessages,
  sendMessage as sendMessageAPI,
  deleteMessage,
} from '@/utils/api';
import { useToast } from '@/components/common/Toast';
import type { User } from '@/types';

export function ChatView() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const userId = useAuthStore((s) => s.user?.id);
  const conversations = useChatStore((s) => s.conversations);
  const messages = useChatStore((s) => s.messages.get(conversationId || '') || []);
  const setMessages = useChatStore((s) => s.setMessages);
  const addMessage = useChatStore((s) => s.addMessage);
  const removeMessage = useChatStore((s) => s.removeMessage);
  const typingUsers = useChatStore((s) => s.typingUsers.get(conversationId || '') || []);
  const { markRead, startTyping, stopTyping } = useSocket();

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const conversation = conversations.find((c) => c.id === conversationId);
  const otherUser: User | undefined = conversation?.participants.find(
    (p) => p.id !== userId
  );

  // Load messages
  useEffect(() => {
    if (!conversationId) return;
    getMessages(conversationId)
      .then((res) => setMessages(conversationId, res.messages))
      .catch(() => {});
    markRead(conversationId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, setMessages]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || !conversationId || sending) return;
    const text = input.trim();
    setInput('');
    setSending(true);

    try {
      const msg = await sendMessageAPI(conversationId, text);
      addMessage(conversationId, msg);
    } catch {
      toast('Failed to send', 'error');
    } finally {
      setSending(false);
    }
  };

  const isTypingRef = useRef(false);

  const handleInputChange = (value: string) => {
    setInput(value);
    if (conversationId) {
      if (!isTypingRef.current) {
        isTypingRef.current = true;
        startTyping(conversationId);
      }
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        isTypingRef.current = false;
        stopTyping(conversationId);
      }, 2000);
    }
  };

  const handleDelete = async (messageId: string) => {
    if (!conversationId) return;
    try {
      await deleteMessage(messageId);
      removeMessage(conversationId, messageId);
    } catch {
      toast('Failed to delete', 'error');
    }
  };

  return (
    <div
      className="flex flex-col animate-slideIn"
      style={{
        minHeight: '100dvh',
        background: 'var(--bg)',
      }}
    >
      {/* Header */}
      <header
        className="flex items-center gap-3 flex-shrink-0 z-10"
        style={{ padding: '0 16px', height: '56px' }}
      >
        <button
          onClick={() => navigate(-1)}
          className="p-2 flex border-none bg-transparent cursor-pointer rounded-xl pressable-sm"
          style={{ color: 'var(--tx2)' }}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {otherUser && (
          <>
            <Avatar
              name={otherUser.name}
              avatarUrl={otherUser.avatarUrl}
              size="sm"
              online={otherUser.online}
            />
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-[15px]" style={{ color: 'var(--tx)' }}>
                {otherUser.name}
              </div>
              <div className="text-[11px] font-medium" style={{ color: 'var(--tx3)' }}>
                {otherUser.online ? 'Online' : 'Offline'}
              </div>
            </div>
          </>
        )}

        <div className="flex items-center gap-1">
          <button
            className="p-2 flex border-none bg-transparent cursor-pointer rounded-xl pressable-sm"
            style={{ color: 'var(--tx2)' }}
          >
            <Phone className="w-5 h-5" />
          </button>
          <button
            className="p-2 flex border-none bg-transparent cursor-pointer rounded-xl pressable-sm"
            style={{ color: 'var(--tx2)' }}
          >
            <Video className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Bridge bar */}
      {otherUser?.language && (
        <div
          className="flex-shrink-0 text-center text-xs font-semibold"
          style={{
            padding: '8px 16px',
            color: 'var(--blue)',
            background: 'rgba(0,122,255,.06)',
            letterSpacing: '0.01em',
          }}
        >
          Translating messages automatically
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-auto py-4">
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            isMine={msg.senderId === userId}
            onDelete={() => handleDelete(msg.id)}
          />
        ))}

        {/* Typing indicator */}
        {typingUsers.length > 0 && (
          <div className="flex mb-1 px-4">
            <div
              className="px-4 py-3 rounded-[20px_20px_20px_6px]"
              style={{
                background: 'var(--card)',
                boxShadow: 'var(--shadow)',
              }}
            >
              <div className="flex items-center gap-1">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="inline-block w-[7px] h-[7px] rounded-full"
                    style={{
                      background: 'var(--tx3)',
                      animation: `dotBounce .8s infinite ease-in-out ${i * 0.15}s`,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
      <div
        className="flex gap-2.5 items-center flex-shrink-0"
        style={{
          padding: '8px 16px',
          background: 'var(--bg)',
        }}
      >
        <input
          value={input}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 font-sans outline-none transition-all duration-250"
          style={{
            padding: '12px 18px',
            background: 'var(--card)',
            border: '1.5px solid var(--sep)',
            borderRadius: '24px',
            fontSize: '15px',
            color: 'var(--tx)',
            boxShadow: 'var(--shadow)',
          }}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
        />
        <button
          onClick={handleSend}
          disabled={!input.trim() || sending}
          className="w-10 h-10 rounded-[20px] border-none cursor-pointer flex items-center justify-center transition-all duration-200 flex-shrink-0 pressable-sm"
          style={{
            background: input.trim() ? 'var(--accent)' : 'var(--bg3)',
            color: input.trim() ? '#fff' : 'var(--tx3)',
            boxShadow: input.trim() ? '0 2px 8px rgba(0,0,0,.15)' : 'none',
          }}
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
