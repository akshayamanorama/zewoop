import type { FastifyInstance } from 'fastify';
import type { Server as SocketIOServer, Socket } from 'socket.io';
import { eq, and, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/index.js';
import { users, messages, conversationMembers } from '../db/schema.js';
import { translate } from '../services/translation.service.js';
import {
  setUserOnline,
  setUserOffline,
} from '../services/otp.service.js';

// In-memory socket map: userId → Socket
const sockets = new Map<string, Socket>();

// Store the io instance for use in routes
let ioInstance: SocketIOServer | null = null;

// ─── Broadcast helpers ───────────────────────────────────────────────

function sendToUser(userId: string, event: string, data: unknown): void {
  const socket = sockets.get(userId);
  if (socket && socket.connected) {
    socket.emit(event, data);
  }
}

export function broadcastToConversation(
  conversationId: string,
  excludeUserId: string,
  event: string,
  data: unknown,
): void {
  // Look up members and send to each (except sender)
  db.select({ userId: conversationMembers.userId })
    .from(conversationMembers)
    .where(eq(conversationMembers.conversationId, conversationId))
    .then((members) => {
      for (const member of members) {
        if (member.userId !== excludeUserId) {
          sendToUser(member.userId, event, data);
        }
      }
    })
    .catch((err) => {
      console.error('broadcastToConversation error:', err);
    });
}

export function getIO(): SocketIOServer | null {
  return ioInstance;
}

// ─── Socket.IO registration ─────────────────────────────────────────

export function registerSocketIO(io: SocketIOServer, fastify: FastifyInstance): void {
  ioInstance = io;

  // Auth middleware: verify JWT from handshake
  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token as string | undefined;
    if (!token) {
      return next(new Error('Token required'));
    }

    try {
      const payload = fastify.jwt.verify<{ sub: string }>(token);
      (socket as Socket & { userId: string }).userId = payload.sub;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = (socket as Socket & { userId: string }).userId;

    // Register socket and join user's room
    sockets.set(userId, socket);
    socket.join(userId);
    await setUserOnline(userId, socket.id);

    // Set user online in DB
    await db
      .update(users)
      .set({ isOnline: true })
      .where(eq(users.id, userId));

    // Broadcast presence
    broadcastPresence(userId, true);

    console.log(`[WS] User ${userId} connected`);

    // ─── Event handlers ─────────────────────────────────────────
    socket.on('message:send', async (data: { conversationId: string; text: string; imageUrl?: string }) => {
      try {
        await handleMessageSend(userId, data);
      } catch (err) {
        console.error('[WS] message:send error:', err);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    socket.on('message:read', async (data: { conversationId: string; messageId: string }) => {
      try {
        await handleMessageRead(userId, data);
      } catch (err) {
        console.error('[WS] message:read error:', err);
      }
    });

    socket.on('typing:start', async (data: { conversationId: string }) => {
      await handleTyping(userId, 'typing:start', data);
    });

    socket.on('typing:stop', async (data: { conversationId: string }) => {
      await handleTyping(userId, 'typing:stop', data);
    });

    socket.on('presence:ping', async () => {
      await db
        .update(users)
        .set({ lastSeen: new Date() })
        .where(eq(users.id, userId));
    });

    // ─── Disconnect handler ──────────────────────────────────────
    socket.on('disconnect', async () => {
      sockets.delete(userId);
      await setUserOffline(userId);

      await db
        .update(users)
        .set({ isOnline: false, lastSeen: new Date() })
        .where(eq(users.id, userId));

      broadcastPresence(userId, false);
      console.log(`[WS] User ${userId} disconnected`);
    });
  });
}

// ─── Event handlers ─────────────────────────────────────────────────

async function handleMessageSend(
  userId: string,
  data: { conversationId: string; text: string; imageUrl?: string },
): Promise<void> {
  const { conversationId, text, imageUrl } = data;

  // Verify membership
  const [membership] = await db
    .select()
    .from(conversationMembers)
    .where(
      and(
        eq(conversationMembers.conversationId, conversationId),
        eq(conversationMembers.userId, userId),
      ),
    )
    .limit(1);

  if (!membership) {
    sendToUser(userId, 'error', { message: 'Not a member of this conversation' });
    return;
  }

  // Get sender info
  const [sender] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const sourceLang = sender?.language || 'en';

  // Get other member's language
  const [otherMember] = await db
    .select({ userId: conversationMembers.userId })
    .from(conversationMembers)
    .where(
      and(
        eq(conversationMembers.conversationId, conversationId),
        sql`${conversationMembers.userId} != ${userId}`,
      ),
    )
    .limit(1);

  let targetLang = 'en';
  if (otherMember) {
    const [otherUser] = await db
      .select({ language: users.language })
      .from(users)
      .where(eq(users.id, otherMember.userId))
      .limit(1);
    targetLang = otherUser?.language || 'en';
  }

  // Translate
  const translatedText = text ? await translate(text, sourceLang, targetLang) : null;

  // Store
  const msgId = uuidv4();
  const [message] = await db
    .insert(messages)
    .values({
      id: msgId,
      conversationId,
      senderId: userId,
      originalText: text || '',
      translatedText,
      sourceLang,
      targetLang,
      status: 'sent',
      imageUrl: imageUrl || null,
    })
    .returning();

  const messageData = { ...message, senderName: sender?.name || '' };

  // Send back to sender (confirmation)
  sendToUser(userId, 'message:new', messageData);

  // Broadcast to other members
  broadcastToConversation(conversationId, userId, 'message:new', messageData);
}

async function handleMessageRead(
  userId: string,
  data: { conversationId: string; messageId: string },
): Promise<void> {
  const { conversationId, messageId } = data;

  // Update message status
  await db
    .update(messages)
    .set({ status: 'read' })
    .where(eq(messages.id, messageId));

  // Notify sender
  broadcastToConversation(conversationId, userId, 'message:read', {
    conversationId,
    messageId,
    readBy: userId,
  });
}

async function handleTyping(
  userId: string,
  type: 'typing:start' | 'typing:stop',
  data: { conversationId: string },
): Promise<void> {
  const [user] = await db
    .select({ name: users.name })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  broadcastToConversation(data.conversationId, userId, type, {
    conversationId: data.conversationId,
    userId,
    userName: user?.name || '',
  });
}

function broadcastPresence(userId: string, isOnline: boolean): void {
  const data = {
    userId,
    isOnline,
    lastSeen: isOnline ? undefined : new Date(),
  };

  for (const [uid, socket] of sockets) {
    if (uid !== userId && socket.connected) {
      socket.emit('presence:update', data);
    }
  }
}
