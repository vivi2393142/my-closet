import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAuth } from '../_lib/auth.js';
import { recommendOutfits, type CompactGarment } from './_provider.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const session = await requireAuth(req, res);
  if (!session) return;

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const weatherSummary = String(body?.weatherSummary || 'Taipei 22°C 多雲');
  const commuteMode = body?.commuteMode === 'scooter' ? 'scooter' : 'transit';
  const occasion = String(body?.occasion || '日常');
  const lockedGarmentId =
    typeof body?.lockedGarmentId === 'string' ? body.lockedGarmentId : undefined;
  const compactCloset = Array.isArray(body?.compactCloset)
    ? (body.compactCloset as CompactGarment[])
    : [];
  const recentGarmentIds = Array.isArray(body?.recentGarmentIds)
    ? (body.recentGarmentIds as string[])
    : [];

  if (compactCloset.length < 2) {
    return res.status(400).json({ error: '衣櫃至少需要 2 件單品才能推薦穿搭' });
  }

  try {
    const outfits = await recommendOutfits({
      weatherSummary,
      commuteMode,
      occasion,
      lockedGarmentId,
      compactCloset,
      recentGarmentIds,
    });
    return res.status(200).json({ outfits });
  } catch (err) {
    console.error('[recommend-outfits]', err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Outfit recommendation failed',
    });
  }
}
