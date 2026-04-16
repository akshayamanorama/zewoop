import type { FastifyInstance } from 'fastify';
import { eq, and, desc, lt, sql, inArray } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/index.js';
import { sanitize } from '../services/sanitize.js';
import {
  conversations,
  conversationMembers,
  messages,
  users,
} from '../db/schema.js';
import { translate } from '../services/translation.service.js';
import { broadcastToConversation } from '../ws/handler.js';

export default async function chatsRoutes(fastify: FastifyInstance) {
  fastify.addHook('onRequest', fastify.authenticate);

  // ─── List Conversations ──────────────────────────────────────────
  fastify.get('/conversations', async (request) => {
    const userId = request.user.sub;

    // Get all conversation IDs for this user
    const memberships = await db
      .select({ conversationId: conversationMembers.conversationId })
      .from(conversationMembers)
      .where(eq(conversationMembers.userId, userId));

    if (memberships.length === 0) {
      return { success: true, data: [] };
    }

    const convIds = memberships.map((m) => m.conversationId);

    // For each conversation, get the last message and the other user
    const convos = [];
    for (const convId of convIds) {
      // Get other member
      const [otherMember] = await db
        .select({ userId: conversationMembers.userId })
        .from(conversationMembers)
        .where(
          and(
            eq(conversationMembers.conversationId, convId),
            sql`${conversationMembers.userId} != ${userId}`,
          ),
        )
        .limit(1);

      if (!otherMember) continue;

      // Get other user's info
      const [otherUser] = await db
        .select({
          id: users.id,
          name: users.name,
          avatarUrl: users.avatarUrl,
          language: users.language,
          isOnline: users.isOnline,
          lastSeen: users.lastSeen,
        })
        .from(users)
        .where(eq(users.id, otherMember.userId))
        .limit(1);

      if (!otherUser) continue;

      // Get last message
      const [lastMsg] = await db
        .select()
        .from(messages)
        .where(eq(messages.conversationId, convId))
        .orderBy(desc(messages.createdAt))
        .limit(1);

      // Count unread messages (messages from the other user that are 'sent' or 'delivered')
      const [unreadResult] = await db
        .select({ count: sql<number>`cast(count(*) as int)` })
        .from(messages)
        .where(
          and(
            eq(messages.conversationId, convId),
            eq(messages.senderId, otherMember.userId),
            sql`${messages.status} != 'read'`,
          ),
        );

      convos.push({
        id: convId,
        user: otherUser,
        lastMessage: lastMsg
          ? {
              text: lastMsg.senderId === userId ? lastMsg.originalText : (lastMsg.translatedText || lastMsg.originalText),
              senderId: lastMsg.senderId,
              createdAt: lastMsg.createdAt,
              status: lastMsg.status,
            }
          : null,
        unreadCount: unreadResult?.count ?? 0,
      });
    }

    // Sort by last message time (most recent first)
    convos.sort((a, b) => {
      const aTime = a.lastMessage?.createdAt?.getTime() ?? 0;
      const bTime = b.lastMessage?.createdAt?.getTime() ?? 0;
      return bTime - aTime;
    });

    return { success: true, data: convos };
  });

  // ─── Create / Find Conversation ──────────────────────────────────
  fastify.post<{ Body: { userId: string } }>('/conversations', async (request, reply) => {
    const currentUserId = request.user.sub;
    const { userId: otherUserId } = request.body;

    if (!otherUserId) {
      return reply.code(400).send({ success: false, error: 'userId is required' });
    }

    if (currentUserId === otherUserId) {
      return reply.code(400).send({ success: false, error: 'Cannot create conversation with yourself' });
    }

    // Check if other user exists
    const [otherUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, otherUserId))
      .limit(1);

    if (!otherUser) {
      return reply.code(404).send({ success: false, error: 'User not found' });
    }

    // Check for existing conversation between these two users
    const myConvs = await db
      .select({ conversationId: conversationMembers.conversationId })
      .from(conversationMembers)
      .where(eq(conversationMembers.userId, currentUserId));

    for (const mc of myConvs) {
      const [match] = await db
        .select()
        .from(conversationMembers)
        .where(
          and(
            eq(conversationMembers.conversationId, mc.conversationId),
            eq(conversationMembers.userId, otherUserId),
          ),
        )
        .limit(1);

      if (match) {
        return { success: true, data: { id: mc.conversationId, isNew: false } };
      }
    }

    // Create new conversation
    const convId = uuidv4();
    await db.insert(conversations).values({ id: convId });
    await db.insert(conversationMembers).values([
      { conversationId: convId, userId: currentUserId },
      { conversationId: convId, userId: otherUserId },
    ]);

    return { success: true, data: { id: convId, isNew: true } };
  });

  // ─── Get Messages ────────────────────────────────────────────────
  fastify.get<{
    Params: { id: string };
    Querystring: { cursor?: string; limit?: string };
  }>('/conversations/:id/messages', async (request, reply) => {
    const userId = request.user.sub;
    const convId = request.params.id;
    const limit = Math.min(parseInt(request.query.limit || '20', 10), 100);

    // Verify user is member
    const [membership] = await db
      .select()
      .from(conversationMembers)
      .where(
        and(
          eq(conversationMembers.conversationId, convId),
          eq(conversationMembers.userId, userId),
        ),
      )
      .limit(1);

    if (!membership) {
      return reply.code(403).send({ success: false, error: 'Not a member of this conversation' });
    }

    const messageConditions = [eq(messages.conversationId, convId)];

    if (request.query.cursor) {
      messageConditions.push(lt(messages.createdAt, new Date(request.query.cursor)));
    }

    const query = db
      .select()
      .from(messages)
      .where(and(...messageConditions))
      .orderBy(desc(messages.createdAt))
      .limit(limit + 1);

    const result = await query;
    const hasMore = result.length > limit;
    const data = result.slice(0, limit);
    const nextCursor = hasMore ? data[data.length - 1].createdAt.toISOString() : null;

    return {
      success: true,
      data: data.map((m) => ({
        ...m,
        isMine: m.senderId === userId,
      })),
      pagination: { hasMore, nextCursor },
    };
  });

  // ─── Send Message ────────────────────────────────────────────────
  fastify.post<{
    Params: { id: string };
    Body: { text: string; imageUrl?: string };
  }>('/conversations/:id/messages', async (request, reply) => {
    const userId = request.user.sub;
    const convId = request.params.id;
    const { text, imageUrl } = request.body;

    if (!text && !imageUrl) {
      return reply.code(400).send({ success: false, error: 'Text or image is required' });
    }

    // Verify membership
    const [membership] = await db
      .select()
      .from(conversationMembers)
      .where(
        and(
          eq(conversationMembers.conversationId, convId),
          eq(conversationMembers.userId, userId),
        ),
      )
      .limit(1);

    if (!membership) {
      return reply.code(403).send({ success: false, error: 'Not a member of this conversation' });
    }

    // Get sender's language
    const [sender] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    const sourceLang = sender?.language || 'en';

    // Get other member's language
    const [otherMember] = await db
      .select({ userId: conversationMembers.userId })
      .from(conversationMembers)
      .where(
        and(
          eq(conversationMembers.conversationId, convId),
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

    // Sanitize and translate
    const sanitizedText = text ? sanitize(text) : '';
    const translatedText = sanitizedText ? await translate(sanitizedText, sourceLang, targetLang) : null;

    // Store message
    const msgId = uuidv4();
    const [message] = await db
      .insert(messages)
      .values({
        id: msgId,
        conversationId: convId,
        senderId: userId,
        originalText: sanitizedText,
        translatedText,
        sourceLang,
        targetLang,
        status: 'sent',
        imageUrl: imageUrl || null,
      })
      .returning();

    // Broadcast via WebSocket (Socket.IO)
    broadcastToConversation(convId, userId, 'message:new', {
      ...message,
      senderName: sender?.name || '',
    });

    return { success: true, data: message };
  });

  // ─── Delete Message ──────────────────────────────────────────────
  fastify.delete<{ Params: { id: string } }>('/messages/:id', async (request, reply) => {
    const userId = request.user.sub;
    const msgId = request.params.id;

    const [msg] = await db
      .select()
      .from(messages)
      .where(eq(messages.id, msgId))
      .limit(1);

    if (!msg) {
      return reply.code(404).send({ success: false, error: 'Message not found' });
    }

    if (msg.senderId !== userId) {
      return reply.code(403).send({ success: false, error: 'Can only delete your own messages' });
    }

    await db.delete(messages).where(eq(messages.id, msgId));

    return { success: true, message: 'Message deleted' };
  });
}
