import type { FastifyInstance } from 'fastify';
import { eq, ilike, ne, or, and } from 'drizzle-orm';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import { sanitize, escapeIlike } from '../services/sanitize.js';

export default async function usersRoutes(fastify: FastifyInstance) {
  // All routes require authentication
  fastify.addHook('onRequest', fastify.authenticate);

  // ─── Get Current User ────────────────────────────────────────────
  fastify.get('/users/me', async (request) => {
    const [user] = await db
      .select({
        id: users.id,
        phone: users.phone,
        email: users.email,
        name: users.name,
        avatarUrl: users.avatarUrl,
        language: users.language,
        bio: users.bio,
        isOnline: users.isOnline,
        lastSeen: users.lastSeen,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, request.user.sub))
      .limit(1);

    if (!user) {
      return { success: false, error: 'User not found' };
    }

    return { success: true, data: user };
  });

  // ─── Update Current User ─────────────────────────────────────────
  fastify.patch<{
    Body: { name?: string; language?: string; bio?: string; avatarUrl?: string };
  }>('/users/me', async (request, reply) => {
    const { name, language, bio, avatarUrl } = request.body;

    const updates: Record<string, unknown> = {};
    if (name !== undefined) {
      const sanitizedName = sanitize(name);
      if (sanitizedName.length > 50) {
        return reply.code(400).send({ success: false, error: 'Name must be 50 characters or less' });
      }
      updates.name = sanitizedName;
    }
    if (language !== undefined) updates.language = language;
    if (bio !== undefined) updates.bio = sanitize(bio);
    if (avatarUrl !== undefined) updates.avatarUrl = avatarUrl;

    if (Object.keys(updates).length === 0) {
      return reply.code(400).send({ success: false, error: 'No fields to update' });
    }

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, request.user.sub))
      .returning({
        id: users.id,
        phone: users.phone,
        name: users.name,
        avatarUrl: users.avatarUrl,
        language: users.language,
        bio: users.bio,
      });

    return { success: true, data: updated };
  });

  // ─── List Users ──────────────────────────────────────────────────
  fastify.get<{
    Querystring: { search?: string };
  }>('/users', async (request) => {
    const { search } = request.query;

    const conditions = [ne(users.id, request.user.sub)];

    if (search) {
      const escaped = escapeIlike(search);
      conditions.push(
        or(
          ilike(users.name, `%${escaped}%`),
          ilike(users.phone, `%${escaped}%`),
        )!,
      );
    }

    const query = db
      .select({
        id: users.id,
        phone: users.phone,
        name: users.name,
        avatarUrl: users.avatarUrl,
        language: users.language,
        bio: users.bio,
        isOnline: users.isOnline,
        lastSeen: users.lastSeen,
      })
      .from(users)
      .where(and(...conditions));

    const result = await query.limit(50);
    return { success: true, data: result };
  });

  // ─── Get Single User ─────────────────────────────────────────────
  fastify.get<{ Params: { id: string } }>('/users/:id', async (request, reply) => {
    const [user] = await db
      .select({
        id: users.id,
        phone: users.phone,
        name: users.name,
        avatarUrl: users.avatarUrl,
        language: users.language,
        bio: users.bio,
        isOnline: users.isOnline,
        lastSeen: users.lastSeen,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, request.params.id))
      .limit(1);

    if (!user) {
      return reply.code(404).send({ success: false, error: 'User not found' });
    }

    return { success: true, data: user };
  });
}
