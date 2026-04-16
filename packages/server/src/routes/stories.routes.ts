import type { FastifyInstance } from 'fastify';
import { gt, eq, desc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/index.js';
import { stories, users } from '../db/schema.js';
import { sanitize } from '../services/sanitize.js';

export default async function storiesRoutes(fastify: FastifyInstance) {
  fastify.addHook('onRequest', fastify.authenticate);

  // ─── Get Active Stories (grouped by user) ────────────────────────
  fastify.get('/stories', async () => {
    const now = new Date();

    const activeStories = await db
      .select()
      .from(stories)
      .where(gt(stories.expiresAt, now))
      .orderBy(desc(stories.createdAt));

    // Group by user
    const grouped: Record<string, {
      user: { id: string; name: string; avatarUrl: string | null };
      items: typeof activeStories;
    }> = {};

    for (const story of activeStories) {
      if (!grouped[story.userId]) {
        const [user] = await db
          .select({ id: users.id, name: users.name, avatarUrl: users.avatarUrl })
          .from(users)
          .where(eq(users.id, story.userId))
          .limit(1);

        grouped[story.userId] = {
          user: user || { id: story.userId, name: 'Unknown', avatarUrl: null },
          items: [],
        };
      }
      grouped[story.userId].items.push(story);
    }

    return { success: true, data: Object.values(grouped) };
  });

  // ─── Create Story ────────────────────────────────────────────────
  fastify.post<{
    Body: { text?: string; imageUrl?: string; bgGradient?: string };
  }>('/stories', async (request, reply) => {
    const userId = request.user.sub;
    const { text, imageUrl, bgGradient } = request.body;

    if (!text && !imageUrl) {
      return reply.code(400).send({ success: false, error: 'Text or image is required' });
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours

    const [story] = await db
      .insert(stories)
      .values({
        id: uuidv4(),
        userId,
        text: text ? sanitize(text) : null,
        imageUrl: imageUrl || null,
        bgGradient: bgGradient || null,
        createdAt: now,
        expiresAt,
      })
      .returning();

    return { success: true, data: story };
  });
}
