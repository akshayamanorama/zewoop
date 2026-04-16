import { Redis } from 'ioredis';
import { config } from '../config.js';

const redis = new Redis(config.redisUrl, { lazyConnect: true, maxRetriesPerRequest: 3 });

const OTP_TTL_SECONDS = 300; // 5 minutes
const OTP_PREFIX = 'otp:';

export function generateOTP(): string {
  return String(1000 + Math.floor(Math.random() * 9000));
}

export async function sendOTP(phone: string, code: string): Promise<void> {
  // Store in Redis
  await redis.set(`${OTP_PREFIX}${phone}`, code, 'EX', OTP_TTL_SECONDS);

  if (config.otpProvider === 'demo') {
    console.log(`[OTP-DEMO] Code for ${phone}: ${code}`);
    return;
  }

  // Twilio SMS
  const url = `https://api.twilio.com/2010-04-01/Accounts/${config.twilioSid}/Messages.json`;
  const body = new URLSearchParams({
    To: phone,
    From: config.twilioPhone,
    Body: `Your Weench verification code is: ${code}`,
  });

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${config.twilioSid}:${config.twilioAuth}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Twilio error: ${err}`);
  }
}

export async function verifyOTP(phone: string, code: string): Promise<boolean> {
  const stored = await redis.get(`${OTP_PREFIX}${phone}`);
  if (!stored || stored !== code) {
    return false;
  }
  // Delete on successful verification
  await redis.del(`${OTP_PREFIX}${phone}`);
  return true;
}

// Token blacklist (for logout)
const BLACKLIST_PREFIX = 'bl:';
const BLACKLIST_TTL = 900; // 15 min (match JWT expiry)

export async function blacklistToken(token: string): Promise<void> {
  await redis.set(`${BLACKLIST_PREFIX}${token}`, '1', 'EX', BLACKLIST_TTL);
}

export async function isTokenBlacklisted(token: string): Promise<boolean> {
  const result = await redis.get(`${BLACKLIST_PREFIX}${token}`);
  return result !== null;
}

// Online presence
export async function setUserOnline(userId: string, socketId: string): Promise<void> {
  await redis.set(`online:${userId}`, socketId);
}

export async function setUserOffline(userId: string): Promise<void> {
  await redis.del(`online:${userId}`);
}

export async function getUserSocketId(userId: string): Promise<string | null> {
  return redis.get(`online:${userId}`);
}

export { redis };
