import type { FastifyInstance } from 'fastify';
import type { WebSocket } from '@fastify/websocket';
import { eq, and, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/index.js';
import { users, messages, conversationMembers } from '../db/schema.js';
import { translate } from '../services/translation.service.js';
import {
  setUserOnline,
  setUserOffline,
} from '../services/otp.service.js';
import type { ClientEvent, ServerEvent } from './events.js';

// In-memory socket map: userId → WebSocket
const sockets = new Map<string, WebSocket>();

// ─── Broadcast helpers ───────────────────────────────────────────────

function sendToUser(userId: string, event: ServerEvent): void {
  const socket = sockets.get(userId);
  if (socket && socket.readyState === 1) {
    socket.send(JSON.stringify(event));
  }
}

export function broadcastToConversation(
  conversationId: string,
  excludeUserId: string,
  event: ServerEvent,
): void {
  // Look up members and send to each (except sender)
  db.select({ userId: conversationMembers.userId })
    .from(conversationMembers)
    .where(eq(conversationMembers.conversationId, conversationId))
    .then((members) => {
      for (const member of members) {
        if (member.userId !== excludeUserId) {
          sendToUser(member.userId, event);
        }
      }
    })
    .catch((err) => {
      console.error('broadcastToConversation error:', err);
    });
}

// ─── WebSocket registration ──────────────────────────────────────────

export async function registerWebSocket(fastify: FastifyInstance): Promise<void> {
  fastify.get('/ws', { websocket: true }, async (socket, request) => {
    // Extract token from query params
    const url = new URL(request.url, `http://${request.headers.host}`);
    const token = url.searchParams.get('token');

    if (!token) {
      socket.send(JSON.stringify({ type: 'error', data: { message: 'Token required' } }));
      socket.close(4001, 'Token required');
      return;
    }

    // Verify JWT
    let userId: string;
    try {
      const payload = fastify.jwt.verify<{ sub: string }>(token);
      userId = payload.sub;
    } catch {
      socket.send(JSON.stringify({ type: 'error', data: { message: 'Invalid token' } }));
      socket.close(4001, 'Invalid token');
      return;
    }

    // Register socket
    sockets.set(userId, socket);
    await setUserOnline(userId, `ws-${userId}`);

    // Set user online in DB
    await db
      .update(users)
      .set({ isOnline: true })
      .where(eq(users.id, userId));

    // Broadcast presence
    broadcastPresence(userId, true);

    console.log(`[WS] User ${userId} connected`);

    // ─── Message handler ─────────────────────────────────────────
    socket.on('message', async (rawData: Buffer | string) => {
      try {
        const event = JSON.parse(rawData.toString()) as ClientEvent;
        await handleEvent(fastify, userId, event);
      } catch (err) {
        console.error('[WS] Message parse error:', err);
        socket.send(
          JSON.stringify({ type: 'error', data: { message: 'Invalid message format' } }),
        );
      }
    });

    // ─── Disconnect handler ──────────────────────────────────────
    socket.on('close', async () => {
      sockets.delete(userId);
      await setUserOffline(userId);

      // Set offline + lastSeen
      await db
        .update(users)
        .set({ isOnline: false, lastSeen: new Date() })
        .where(eq(users.id, userId));

      broadcastPresence(userId, false);
      console.log(`[WS] User ${userId} disconnected`);
    });

    socket.on('error', (err: Error) => {
      console.error(`[WS] Socket error for ${userId}:`, err);
    });
  });
}

// ─── Event handler ───────────────────────────────────────────────────

async function handleEvent(
  fastify: FastifyInstance,
  userId: string,
  event: ClientEvent,
): Promise<void> {
  switch (event.type) {
    case 'message:send':
      await handleMessageSend(userId, event.data);
      break;
    case 'message:read':
      await handleMessageRead(userId, event.data);
      break;
    case 'typing:start':
    case 'typing:stop':
      await handleTyping(userId, event.type, event.data);
      break;
    case 'presence:ping':
      // Just keep connection alive, update lastSeen
      await db
        .update(users)
        .set({ lastSeen: new Date() })
        .where(eq(users.id, userId));
      break;
  }
}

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
    sendToUser(userId, { type: 'error', data: { message: 'Not a member of this conversation' } });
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

  // Send back to sender (confirmation)
  sendToUser(userId, {
    type: 'message:new',
    data: { ...message, senderName: sender?.name || '' },
  });

  // Broadcast to other members
  broadcastToConversation(conversationId, userId, {
    type: 'message:new',
    data: { ...message, senderName: sender?.name || '' },
  });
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
  broadcastToConversation(conversationId, userId, {
    type: 'message:read',
    data: { conversationId, messageId, readBy: userId },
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

  broadcastToConversation(data.conversationId, userId, {
    type,
    data: {
      conversationId: data.conversationId,
      userId,
      userName: user?.name || '',
    },
  });
}

function broadcastPresence(userId: string, isOnline: boolean): void {
  // Broadcast to all connected sockets
  const event: ServerEvent = {
    type: 'presence:update',
    data: {
      userId,
      isOnline,
      lastSeen: isOnline ? undefined : new Date(),
    },
  };

  for (const [uid, socket] of sockets) {
    if (uid !== userId && socket.readyState === 1) {
      socket.send(JSON.stringify(event));
    }
  }
}
