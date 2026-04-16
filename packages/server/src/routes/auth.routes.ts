import type { FastifyInstance } from 'fastify';
import { eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import { config } from '../config.js';
import {
  generateOTP,
  sendOTP,
  verifyOTP,
  blacklistToken,
  isTokenBlacklisted,
} from '../services/otp.service.js';
import { sanitize } from '../services/sanitize.js';

const PHONE_REGEX = /^\+?\d{10,15}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function authRoutes(fastify: FastifyInstance) {
  // ─── Send OTP ────────────────────────────────────────────────────
  fastify.post<{ Body: { phone: string } }>('/auth/send-otp', {
    config: {
      rateLimit: {
        max: 5,
        timeWindow: '1 minute',
      },
    },
  }, async (request, reply) => {
    const { phone } = request.body;

    if (!phone || !PHONE_REGEX.test(phone)) {
      return reply.code(400).send({ success: false, error: 'Valid phone number is required (10-15 digits, optional + prefix)' });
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
  fastify.post<{ Body: { phone: string; code: string } }>('/auth/verify-otp', {
    config: {
      rateLimit: {
        max: 10,
        timeWindow: '1 minute',
      },
    },
  }, async (request, reply) => {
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

    // Generate access token with main secret
    const token = fastify.jwt.sign(
      { sub: user.id, phone: user.phone },
      { expiresIn: config.jwtExpiresIn },
    );

    // Generate refresh token with separate refresh secret
    const refreshToken = jwt.sign(
      { sub: user.id, phone: user.phone, type: 'refresh' },
      config.jwtRefreshSecret,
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
      // Verify refresh token with the dedicated refresh secret
      const payload = jwt.verify(refreshToken, config.jwtRefreshSecret) as {
        sub: string;
        phone: string;
        type?: string;
      };

      if (payload.type !== 'refresh') {
        return reply.code(401).send({ success: false, error: 'Invalid token type' });
      }

      // Blacklist the consumed refresh token (rotation)
      await blacklistToken(refreshToken);

      // Issue new access token
      const token = fastify.jwt.sign(
        { sub: payload.sub, phone: payload.phone },
        { expiresIn: config.jwtExpiresIn },
      );

      // Issue new refresh token
      const newRefreshToken = jwt.sign(
        { sub: payload.sub, phone: payload.phone, type: 'refresh' },
        config.jwtRefreshSecret,
        { expiresIn: config.jwtRefreshExpiresIn },
      );

      return { success: true, data: { token, refreshToken: newRefreshToken } };
    } catch {
      return reply.code(401).send({ success: false, error: 'Invalid or expired refresh token' });
    }
  });

  // ─── Register (Email + Password) ─────────────────────────────────
  fastify.post<{
    Body: { email: string; password: string; name: string; language?: string };
  }>('/auth/register', async (request, reply) => {
    const { email, password, name, language } = request.body;

    if (!email || !EMAIL_REGEX.test(email)) {
      return reply.code(400).send({ success: false, error: 'Valid email is required' });
    }
    if (!password || password.length < 8) {
      return reply.code(400).send({ success: false, error: 'Password must be at least 8 characters' });
    }
    if (!name) {
      return reply.code(400).send({ success: false, error: 'Name is required' });
    }

    // Check if email already exists
    const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing) {
      return reply.code(409).send({ success: false, error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const sanitizedName = sanitize(name);

    const [user] = await db
      .insert(users)
      .values({
        id: uuidv4(),
        phone: '', // Email-based users may not have a phone
        email,
        passwordHash,
        name: sanitizedName,
        language: language || 'en',
      })
      .returning();

    const token = fastify.jwt.sign(
      { sub: user.id, phone: user.phone },
      { expiresIn: config.jwtExpiresIn },
    );

    const refreshToken = jwt.sign(
      { sub: user.id, phone: user.phone, type: 'refresh' },
      config.jwtRefreshSecret,
      { expiresIn: config.jwtRefreshExpiresIn },
    );

    return {
      success: true,
      data: {
        token,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          language: user.language,
          avatarUrl: user.avatarUrl,
          bio: user.bio,
        },
        isNew: true,
      },
    };
  });

  // ─── Login (Email + Password) ────────────────────────────────────
  fastify.post<{
    Body: { email: string; password: string };
  }>('/auth/login', async (request, reply) => {
    const { email, password } = request.body;

    if (!email || !EMAIL_REGEX.test(email)) {
      return reply.code(400).send({ success: false, error: 'Valid email is required' });
    }
    if (!password) {
      return reply.code(400).send({ success: false, error: 'Password is required' });
    }

    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user || !user.passwordHash) {
      return reply.code(401).send({ success: false, error: 'Invalid email or password' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return reply.code(401).send({ success: false, error: 'Invalid email or password' });
    }

    const token = fastify.jwt.sign(
      { sub: user.id, phone: user.phone },
      { expiresIn: config.jwtExpiresIn },
    );

    const refreshToken = jwt.sign(
      { sub: user.id, phone: user.phone, type: 'refresh' },
      config.jwtRefreshSecret,
      { expiresIn: config.jwtRefreshExpiresIn },
    );

    return {
      success: true,
      data: {
        token,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          phone: user.phone,
          name: user.name,
          language: user.language,
          avatarUrl: user.avatarUrl,
          bio: user.bio,
        },
      },
    };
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
