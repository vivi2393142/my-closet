import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  clearSessionCookie,
  getAuthConfig,
  verifySessionFromRequest,
} from '../_lib/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'DELETE') {
    clearSessionCookie(res);
    return res.status(200).json({ ok: true });
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authConfig = getAuthConfig();
  const session = await verifySessionFromRequest(req);

  return res.status(200).json({
    authenticated: Boolean(session),
    user: session,
    authConfig,
  });
}
