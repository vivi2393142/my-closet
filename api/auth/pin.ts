import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'node:crypto';
import { createSessionToken, setSessionCookie } from '../_lib/auth.js';

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const expectedKey = process.env.APP_ACCESS_KEY;
  if (!expectedKey) {
    return res.status(400).json({ error: 'PIN / Access Key login is not configured.' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const key = typeof body?.key === 'string' ? body.key.trim() : '';

  if (!key || !safeEqual(key, expectedKey)) {
    return res.status(401).json({ error: '存取密碼不正確' });
  }

  const token = await createSessionToken({ sub: 'owner', mode: 'pin' });
  setSessionCookie(res, token);

  return res.status(200).json({ ok: true, mode: 'pin' });
}
