import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createSessionToken, setSessionCookie } from '../_lib/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!code || !clientId || !clientSecret) {
    return res.redirect(302, '/?auth_error=missing_code');
  }

  const rawProto = req.headers['x-forwarded-proto'];
  const proto = (Array.isArray(rawProto) ? rawProto[0] : rawProto || 'https')
    .split(',')[0]
    .trim();
  const rawHost = req.headers['x-forwarded-host'] || req.headers.host;
  const host = (Array.isArray(rawHost) ? rawHost[0] : rawHost || '')
    .split(',')[0]
    .trim();
  const redirectUri = `${proto}://${host}/api/auth/google-callback`;

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return res.redirect(302, '/?auth_error=token_exchange_failed');
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return res.redirect(302, '/?auth_error=no_access_token');
    }

    const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const userInfo = (await userRes.json()) as { email?: string; verified_email?: boolean };
    const email = (userInfo.email || '').toLowerCase().trim();

    const allowedRaw = process.env.ALLOWED_EMAILS || '';
    const allowedList = allowedRaw
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);

    if (!email || !userInfo.verified_email || (allowedList.length > 0 && !allowedList.includes(email))) {
      return res.redirect(302, '/?auth_error=not_allowed');
    }

    const sessionToken = await createSessionToken({
      sub: email,
      mode: 'google',
      email,
    });
    setSessionCookie(res, sessionToken);
    return res.redirect(302, '/');
  } catch {
    return res.redirect(302, '/?auth_error=oauth_error');
  }
}
