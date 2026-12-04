import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAuth } from '../_lib/auth.js';
import { conversationalSearch, type CompactGarment } from './_provider.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const session = await requireAuth(req, res);
  if (!session) return;

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const query = typeof body?.query === 'string' ? body.query.trim() : '';
  const compactCloset = Array.isArray(body?.compactCloset)
    ? (body.compactCloset as CompactGarment[])
    : [];

  if (!query) {
    return res.status(400).json({ error: 'query is required' });
  }

  try {
    const result = await conversationalSearch(query, compactCloset);
    return res.status(200).json(result);
  } catch (err) {
    console.error('[ai-search]', err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'AI search failed',
    });
  }
}
