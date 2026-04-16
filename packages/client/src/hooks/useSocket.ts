import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import { io, type Socket } from 'socket.io-client';
import { useAuthStore } from '@/stores/authStore';
import { useChatStore } from '@/stores/chatStore';
import { useFeedStore } from '@/stores/feedStore';
import React from 'react';

interface SocketContextValue {
  socket: Socket | null;
  isConnected: boolean;
  sendMessage: (conversationId: string, text: string) => void;
  markRead: (conversationId: string) => void;
  startTyping: (conversationId: string) => void;
  stopTyping: (conversationId: string) => void;
}

const SocketContext = createContext<SocketContextValue>({
  socket: null,
  isConnected: false,
  sendMessage: () => {},
  markRead: () => {},
  startTyping: () => {},
  stopTyping: () => {},
});

export function SocketProvider({ children }: { children: ReactNode }) {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const token = useAuthStore((s) => s.token);
  const addMessage = useChatStore((s) => s.addMessage);
  const setTyping = useChatStore((s) => s.setTyping);
  const addNotification = useFeedStore((s) => s.addNotification);

  useEffect(() => {
    if (!token) return;

    const socket = io(window.location.origin, {
      path: '/ws',
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.error('[Socket] Connection error:', err.message);
      setIsConnected(false);
    });

    socket.on('message:new', (data) => {
      addMessage(data.conversationId, data.message);
    });

    socket.on('typing:update', (data) => {
      setTyping(data.conversationId, data.userIds || []);
    });

    socket.on('presence:update', (_data) => {
      // Could update user online status in a users store
    });

    socket.on('notification:new', (data) => {
      addNotification(data);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [token, addMessage, setTyping, addNotification]);

  const sendMessage = useCallback((conversationId: string, text: string) => {
    socketRef.current?.emit('message:send', { conversationId, text });
  }, []);

  const markRead = useCallback((conversationId: string) => {
    socketRef.current?.emit('message:read', { conversationId });
  }, []);

  const startTyping = useCallback((conversationId: string) => {
    socketRef.current?.emit('typing:start', { conversationId });
  }, []);

  const stopTyping = useCallback((conversationId: string) => {
    socketRef.current?.emit('typing:stop', { conversationId });
  }, []);

  return React.createElement(
    SocketContext.Provider,
    {
      value: {
        socket: socketRef.current,
        isConnected,
        sendMessage,
        markRead,
        startTyping,
        stopTyping,
      },
    },
    children
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
