import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import fp from 'fastify-plugin';
import fjwt from '@fastify/jwt';
import { config } from '../config.js';
import { isTokenBlacklisted } from '../services/otp.service.js';

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { sub: string; phone: string; type?: string };
    user: { sub: string; phone: string; type?: string };
  }
}

async function authPlugin(fastify: FastifyInstance) {
  await fastify.register(fjwt, {
    secret: config.jwtSecret,
    sign: { expiresIn: config.jwtExpiresIn },
  });

  fastify.decorate('authenticate', async function (request: FastifyRequest, reply: FastifyReply) {
    try {
      await request.jwtVerify();

      // Check if token is blacklisted (logged out)
      const authHeader = request.headers.authorization;
      if (authHeader) {
        const token = authHeader.replace('Bearer ', '');
        if (await isTokenBlacklisted(token)) {
          return reply.code(401).send({ success: false, error: 'Token has been revoked' });
        }
      }
    } catch (err) {
      reply.code(401).send({ success: false, error: 'Unauthorized' });
    }
  });
}

export default fp(authPlugin, { name: 'auth' });
