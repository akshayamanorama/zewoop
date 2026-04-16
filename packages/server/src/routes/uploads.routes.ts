import type { FastifyInstance } from 'fastify';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import { saveUpload } from '../services/upload.service.js';

export default async function uploadsRoutes(fastify: FastifyInstance) {
  fastify.addHook('onRequest', fastify.authenticate);

  // ─── Upload Avatar ───────────────────────────────────────────────
  fastify.post('/uploads/avatar', async (request, reply) => {
    const file = await request.file();
    if (!file) {
      return reply.code(400).send({ success: false, error: 'No file uploaded' });
    }

    try {
      const url = await saveUpload(file);

      // Update user's avatar
      await db
        .update(users)
        .set({ avatarUrl: url })
        .where(eq(users.id, request.user.sub));

      return { success: true, data: { url } };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload failed';
      return reply.code(400).send({ success: false, error: message });
    }
  });

  // ─── Upload Image ────────────────────────────────────────────────
  fastify.post('/uploads/image', async (request, reply) => {
    const file = await request.file();
    if (!file) {
      return reply.code(400).send({ success: false, error: 'No file uploaded' });
    }

    try {
      const url = await saveUpload(file);
      return { success: true, data: { url } };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload failed';
      return reply.code(400).send({ success: false, error: message });
    }
  });
}
