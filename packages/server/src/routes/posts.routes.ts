import type { FastifyInstance } from 'fastify';
import { eq, and, desc, lt, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/index.js';
import { posts, likes, comments, users } from '../db/schema.js';
import { sanitize } from '../services/sanitize.js';

export default async function postsRoutes(fastify: FastifyInstance) {
  fastify.addHook('onRequest', fastify.authenticate);

  // ─── Get Feed ────────────────────────────────────────────────────
  fastify.get<{
    Querystring: { cursor?: string; limit?: string };
  }>('/posts', async (request) => {
    const userId = request.user.sub;
    const limit = Math.min(parseInt(request.query.limit || '20', 10), 100);

    let conditions = [];
    if (request.query.cursor) {
      conditions.push(lt(posts.createdAt, new Date(request.query.cursor)));
    }

    const query = conditions.length > 0
      ? db.select().from(posts).where(and(...conditions)).orderBy(desc(posts.createdAt)).limit(limit + 1)
      : db.select().from(posts).orderBy(desc(posts.createdAt)).limit(limit + 1);

    const result = await query;
    const hasMore = result.length > limit;
    const data = result.slice(0, limit);

    // Enrich with user info and like status
    const enriched = await Promise.all(
      data.map(async (post) => {
        const [user] = await db
          .select({
            id: users.id,
            name: users.name,
            avatarUrl: users.avatarUrl,
            language: users.language,
          })
          .from(users)
          .where(eq(users.id, post.userId))
          .limit(1);

        const [likeRecord] = await db
          .select()
          .from(likes)
          .where(and(eq(likes.userId, userId), eq(likes.postId, post.id)))
          .limit(1);

        return {
          ...post,
          user: user || null,
          isLiked: !!likeRecord,
        };
      }),
    );

    const nextCursor = hasMore ? data[data.length - 1].createdAt.toISOString() : null;

    return {
      success: true,
      data: enriched,
      pagination: { hasMore, nextCursor },
    };
  });

  // ─── Create Post ─────────────────────────────────────────────────
  fastify.post<{
    Body: { text?: string; type?: string; imageUrl?: string };
  }>('/posts', async (request, reply) => {
    const userId = request.user.sub;
    const { text, type = 'text', imageUrl } = request.body;

    if (!text && !imageUrl) {
      return reply.code(400).send({ success: false, error: 'Text or image is required' });
    }

    const sanitizedText = text ? sanitize(text) : null;

    const [post] = await db
      .insert(posts)
      .values({
        id: uuidv4(),
        userId,
        type,
        text: sanitizedText,
        imageUrl: imageUrl || null,
      })
      .returning();

    return { success: true, data: post };
  });

  // ─── Delete Post ─────────────────────────────────────────────────
  fastify.delete<{ Params: { id: string } }>('/posts/:id', async (request, reply) => {
    const userId = request.user.sub;

    const [post] = await db.select().from(posts).where(eq(posts.id, request.params.id)).limit(1);
    if (!post) {
      return reply.code(404).send({ success: false, error: 'Post not found' });
    }
    if (post.userId !== userId) {
      return reply.code(403).send({ success: false, error: 'Can only delete your own posts' });
    }

    await db.delete(posts).where(eq(posts.id, request.params.id));
    return { success: true, message: 'Post deleted' };
  });

  // ─── Like Post ───────────────────────────────────────────────────
  fastify.post<{ Params: { id: string } }>('/posts/:id/like', async (request, reply) => {
    const userId = request.user.sub;
    const postId = request.params.id;

    // Check post exists
    const [post] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    if (!post) {
      return reply.code(404).send({ success: false, error: 'Post not found' });
    }

    // Upsert like
    await db
      .insert(likes)
      .values({ userId, postId })
      .onConflictDoNothing();

    // Recount likes
    const [count] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(likes)
      .where(eq(likes.postId, postId));

    await db.update(posts).set({ likeCount: count.count }).where(eq(posts.id, postId));

    return { success: true, data: { likeCount: count.count } };
  });

  // ─── Unlike Post ─────────────────────────────────────────────────
  fastify.delete<{ Params: { id: string } }>('/posts/:id/like', async (request, reply) => {
    const userId = request.user.sub;
    const postId = request.params.id;

    await db
      .delete(likes)
      .where(and(eq(likes.userId, userId), eq(likes.postId, postId)));

    // Recount likes
    const [count] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(likes)
      .where(eq(likes.postId, postId));

    await db.update(posts).set({ likeCount: count.count }).where(eq(posts.id, postId));

    return { success: true, data: { likeCount: count.count } };
  });

  // ─── Get Comments ────────────────────────────────────────────────
  fastify.get<{
    Params: { id: string };
    Querystring: { cursor?: string; limit?: string };
  }>('/posts/:id/comments', async (request) => {
    const postId = request.params.id;
    const limit = Math.min(parseInt(request.query.limit || '20', 10), 100);

    let conditions = [eq(comments.postId, postId)];
    if (request.query.cursor) {
      conditions.push(lt(comments.createdAt, new Date(request.query.cursor)));
    }

    const result = await db
      .select()
      .from(comments)
      .where(and(...conditions))
      .orderBy(desc(comments.createdAt))
      .limit(limit + 1);

    const hasMore = result.length > limit;
    const data = result.slice(0, limit);

    // Enrich with user info
    const enriched = await Promise.all(
      data.map(async (comment) => {
        const [user] = await db
          .select({ id: users.id, name: users.name, avatarUrl: users.avatarUrl })
          .from(users)
          .where(eq(users.id, comment.userId))
          .limit(1);

        return { ...comment, user: user || null };
      }),
    );

    const nextCursor = hasMore ? data[data.length - 1].createdAt.toISOString() : null;

    return {
      success: true,
      data: enriched,
      pagination: { hasMore, nextCursor },
    };
  });

  // ─── Add Comment ─────────────────────────────────────────────────
  fastify.post<{
    Params: { id: string };
    Body: { text: string };
  }>('/posts/:id/comments', async (request, reply) => {
    const userId = request.user.sub;
    const postId = request.params.id;
    const { text } = request.body;

    if (!text) {
      return reply.code(400).send({ success: false, error: 'Text is required' });
    }

    // Check post exists
    const [post] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    if (!post) {
      return reply.code(404).send({ success: false, error: 'Post not found' });
    }

    const sanitizedText = sanitize(text);
    const [comment] = await db
      .insert(comments)
      .values({ id: uuidv4(), postId, userId, text: sanitizedText })
      .returning();

    // Increment comment count
    await db
      .update(posts)
      .set({ commentCount: sql`${posts.commentCount} + 1` })
      .where(eq(posts.id, postId));

    return { success: true, data: comment };
  });
}
