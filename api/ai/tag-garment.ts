import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAuth } from '../_lib/auth.js';
import { analyzeGarmentImage } from './_provider.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const session = await requireAuth(req, res);
  if (!session) return;

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const imageBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64 : '';
  const mimeType = typeof body?.mimeType === 'string' ? body.mimeType : 'image/webp';

  if (!imageBase64) {
    return res.status(400).json({ error: 'imageBase64 is required' });
  }

  try {
    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
    const tags = await analyzeGarmentImage(cleanBase64, mimeType);
    return res.status(200).json({ tags });
  } catch (err) {
    console.error('[tag-garment]', err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'AI tagging failed',
    });
  }
}
