import type { FastifyInstance } from 'fastify';
import { eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import { config } from '../config.js';
import {
  generateOTP,
  sendOTP,
  verifyOTP,
  blacklistToken,
} from '../services/otp.service.js';

export default async function authRoutes(fastify: FastifyInstance) {
  // ─── Send OTP ────────────────────────────────────────────────────
  fastify.post<{ Body: { phone: string } }>('/auth/send-otp', async (request, reply) => {
    const { phone } = request.body;

    if (!phone || phone.length < 10) {
      return reply.code(400).send({ success: false, error: 'Valid phone number is required' });
    }

    const code = generateOTP();
    await sendOTP(phone, code);

    const response: Record<string, unknown> = { success: true, message: 'OTP sent' };
    if (config.otpProvider === 'demo') {
      response.code = code; // Include code in demo mode for easy testing
    }

    return response;
  });

  // ─── Verify OTP ──────────────────────────────────────────────────
  fastify.post<{ Body: { phone: string; code: string } }>('/auth/verify-otp', async (request, reply) => {
    const { phone, code } = request.body;

    if (!phone || !code) {
      return reply.code(400).send({ success: false, error: 'Phone and code are required' });
    }

    const valid = await verifyOTP(phone, code);
    if (!valid) {
      return reply.code(401).send({ success: false, error: 'Invalid or expired OTP' });
    }

    // Find or create user
    let [user] = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
    let isNew = false;

    if (!user) {
      isNew = true;
      const [newUser] = await db
        .insert(users)
        .values({ id: uuidv4(), phone })
        .returning();
      user = newUser;
    }

    // Generate tokens
    const token = fastify.jwt.sign(
      { sub: user.id, phone: user.phone },
      { expiresIn: config.jwtExpiresIn },
    );
    const refreshPayload = { sub: user.id, phone: user.phone, type: 'refresh' as const };
    const refreshToken = fastify.jwt.sign(
      refreshPayload,
      { expiresIn: config.jwtRefreshExpiresIn },
    );

    return {
      success: true,
      data: {
        token,
        refreshToken,
        user: {
          id: user.id,
          phone: user.phone,
          name: user.name,
          language: user.language,
          avatarUrl: user.avatarUrl,
          bio: user.bio,
        },
        isNew,
      },
    };
  });

  // ─── Refresh Token ───────────────────────────────────────────────
  fastify.post<{ Body: { refreshToken: string } }>('/auth/refresh', async (request, reply) => {
    const { refreshToken } = request.body;

    if (!refreshToken) {
      return reply.code(400).send({ success: false, error: 'Refresh token is required' });
    }

    try {
      const payload = fastify.jwt.verify<{ sub: string; phone: string; type?: string }>(refreshToken);

      if (payload.type !== 'refresh') {
        return reply.code(401).send({ success: false, error: 'Invalid token type' });
      }

      // Issue new tokens
      const token = fastify.jwt.sign(
        { sub: payload.sub, phone: payload.phone },
        { expiresIn: config.jwtExpiresIn },
      );
      const newRefreshPayload = { sub: payload.sub, phone: payload.phone, type: 'refresh' as const };
      const newRefreshToken = fastify.jwt.sign(
        newRefreshPayload,
        { expiresIn: config.jwtRefreshExpiresIn },
      );

      return { success: true, data: { token, refreshToken: newRefreshToken } };
    } catch {
      return reply.code(401).send({ success: false, error: 'Invalid or expired refresh token' });
    }
  });

  // ─── Logout ──────────────────────────────────────────────────────
  fastify.post('/auth/logout', { onRequest: [fastify.authenticate] }, async (request) => {
    const authHeader = request.headers.authorization;
    if (authHeader) {
      const token = authHeader.replace('Bearer ', '');
      await blacklistToken(token);
    }
    return { success: true, message: 'Logged out' };
  });
}
