import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  host: process.env.HOST || '0.0.0.0',
  nodeEnv: process.env.NODE_ENV || 'development',

  // Database
  dbUrl: process.env.DATABASE_URL || 'postgresql://localhost:5432/weench',

  // Redis
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',

  // JWT
  jwtSecret: process.env.JWT_SECRET || 'weench-dev-jwt-secret-change-in-production',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'weench-dev-refresh-secret-change-in-production',
  jwtExpiresIn: '15m',
  jwtRefreshExpiresIn: '7d',

  // OTP
  otpProvider: process.env.OTP_PROVIDER || 'demo',
  twilioSid: process.env.TWILIO_SID || '',
  twilioAuth: process.env.TWILIO_AUTH || '',
  twilioPhone: process.env.TWILIO_PHONE || '',

  // Translation
  mymemoryEmail: process.env.MYMEMORY_EMAIL || '',

  // Uploads
  uploadDir: process.env.UPLOAD_DIR || join(__dirname, '..', 'uploads'),

  // Client
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  clientDistDir: join(__dirname, '..', '..', 'client', 'dist'),

  get isDev() {
    return this.nodeEnv === 'development';
  },
  get isProd() {
    return this.nodeEnv === 'production';
  },
} as const;
