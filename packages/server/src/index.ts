import Fastify from 'fastify';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import websocket from '@fastify/websocket';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { config } from './config.js';
import authPlugin from './plugins/auth.js';
import { closeDb } from './db/index.js';
import { redis } from './services/otp.service.js';
import { registerWebSocket } from './ws/handler.js';

// Route imports
import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';
import chatsRoutes from './routes/chats.routes.js';
import postsRoutes from './routes/posts.routes.js';
import storiesRoutes from './routes/stories.routes.js';
import uploadsRoutes from './routes/uploads.routes.js';

async function main() {
  const fastify = Fastify({
    logger: {
      level: config.isDev ? 'info' : 'warn',
      transport: config.isDev
        ? { target: 'pino-pretty', options: { translateTime: 'HH:MM:ss', ignore: 'pid,hostname' } }
        : undefined,
    },
  });

  // ─── Plugins ─────────────────────────────────────────────────────
  await fastify.register(cors, {
    origin: config.isDev ? true : config.clientUrl,
    credentials: true,
  });

  await fastify.register(authPlugin);

  await fastify.register(multipart, {
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB
    },
  });

  // Ensure upload dir exists
  if (!existsSync(config.uploadDir)) {
    mkdirSync(config.uploadDir, { recursive: true });
  }

  await fastify.register(fastifyStatic, {
    root: config.uploadDir,
    prefix: '/uploads/',
    decorateReply: false,
  });

  await fastify.register(websocket);

  // ─── Routes ──────────────────────────────────────────────────────
  await fastify.register(authRoutes, { prefix: '/api' });
  await fastify.register(usersRoutes, { prefix: '/api' });
  await fastify.register(chatsRoutes, { prefix: '/api' });
  await fastify.register(postsRoutes, { prefix: '/api' });
  await fastify.register(storiesRoutes, { prefix: '/api' });
  await fastify.register(uploadsRoutes, { prefix: '/api' });

  // ─── WebSocket ───────────────────────────────────────────────────
  await registerWebSocket(fastify);

  // ─── Serve client in production ──────────────────────────────────
  if (config.isProd && existsSync(config.clientDistDir)) {
    await fastify.register(fastifyStatic, {
      root: config.clientDistDir,
      prefix: '/',
      decorateReply: false,
    });

    // SPA fallback: serve index.html for non-API routes
    fastify.setNotFoundHandler(async (request, reply) => {
      if (request.url.startsWith('/api/') || request.url.startsWith('/ws') || request.url.startsWith('/uploads/')) {
        return reply.code(404).send({ success: false, error: 'Not found' });
      }
      return reply.sendFile('index.html', config.clientDistDir);
    });
  } else {
    fastify.setNotFoundHandler(async (_request, reply) => {
      return reply.code(404).send({ success: false, error: 'Not found' });
    });
  }

  // ─── Health check ────────────────────────────────────────────────
  fastify.get('/api/health', async () => {
    return { success: true, data: { status: 'ok', timestamp: new Date().toISOString() } };
  });

  // ─── Global error handler ────────────────────────────────────────
  fastify.setErrorHandler(async (error: Error & { statusCode?: number }, _request, reply) => {
    const statusCode = error.statusCode || 500;
    fastify.log.error(error);

    return reply.code(statusCode).send({
      success: false,
      error: statusCode >= 500 ? 'Internal server error' : error.message,
    });
  });

  // ─── Start ───────────────────────────────────────────────────────
  try {
    await fastify.listen({ port: config.port, host: config.host });
    console.log(`\n  Weench server running on http://localhost:${config.port}`);
    console.log(`  Environment: ${config.nodeEnv}`);
    console.log(`  OTP provider: ${config.otpProvider}\n`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }

  // ─── Graceful shutdown ───────────────────────────────────────────
  const shutdown = async (signal: string) => {
    console.log(`\n  Received ${signal}, shutting down...`);
    await fastify.close();
    await closeDb();
    redis.disconnect();
    console.log('  Server stopped.\n');
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main();
