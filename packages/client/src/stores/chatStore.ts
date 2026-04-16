import { create } from 'zustand';
import type { Conversation, Message } from '@/types';

interface ChatState {
  conversations: Conversation[];
  messages: Map<string, Message[]>;
  typingUsers: Map<string, string[]>;

  setConversations: (conversations: Conversation[]) => void;
  updateConversation: (conversation: Conversation) => void;

  setMessages: (conversationId: string, messages: Message[]) => void;
  addMessage: (conversationId: string, message: Message) => void;
  removeMessage: (conversationId: string, messageId: string) => void;

  setTyping: (conversationId: string, userIds: string[]) => void;
  markRead: (conversationId: string) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  messages: new Map(),
  typingUsers: new Map(),

  setConversations: (conversations) => set({ conversations }),

  updateConversation: (conversation) =>
    set((state) => {
      const idx = state.conversations.findIndex((c) => c.id === conversation.id);
      const updated = [...state.conversations];
      if (idx >= 0) {
        updated[idx] = conversation;
      } else {
        updated.unshift(conversation);
      }
      return { conversations: updated };
    }),

  setMessages: (conversationId, messages) =>
    set((state) => {
      const map = new Map(state.messages);
      map.set(conversationId, messages);
      return { messages: map };
    }),

  addMessage: (conversationId, message) =>
    set((state) => {
      const map = new Map(state.messages);
      const existing = map.get(conversationId) || [];
      // Avoid duplicates
      if (existing.some((m) => m.id === message.id)) return state;
      map.set(conversationId, [...existing, message]);
      return { messages: map };
    }),

  removeMessage: (conversationId, messageId) =>
    set((state) => {
      const map = new Map(state.messages);
      const existing = map.get(conversationId) || [];
      map.set(
        conversationId,
        existing.filter((m) => m.id !== messageId)
      );
      return { messages: map };
    }),

  setTyping: (conversationId, userIds) =>
    set((state) => {
      const map = new Map(state.typingUsers);
      if (userIds.length === 0) {
        map.delete(conversationId);
      } else {
        map.set(conversationId, userIds);
      }
      return { typingUsers: map };
    }),

  markRead: (conversationId) =>
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === conversationId ? { ...c, unreadCount: 0 } : c
      ),
    })),
}));
