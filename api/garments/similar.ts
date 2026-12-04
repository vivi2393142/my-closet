import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAuth } from '../_lib/auth.js';
import { getSupabaseAdmin } from '../_lib/supabase.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const session = await requireAuth(req, res);
  if (!session) return;

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const supabase = getSupabaseAdmin();

  let queryEmbedding: number[] | null = Array.isArray(body?.embedding) ? body.embedding : null;
  const sourceGarmentId = typeof body?.garmentId === 'string' ? body.garmentId : null;
  const matchCount = typeof body?.limit === 'number' ? Math.min(body.limit, 10) : 5;

  if (!queryEmbedding && sourceGarmentId) {
    const { data: source, error: sourceErr } = await supabase
      .from('garments')
      .select('embedding')
      .eq('id', sourceGarmentId)
      .single();

    if (sourceErr || !source?.embedding) {
      return res.status(404).json({ error: '此單品尚未建立視覺特徵向量' });
    }
    queryEmbedding =
      typeof source.embedding === 'string'
        ? (JSON.parse(source.embedding) as number[])
        : (source.embedding as number[]);
  }

  if (!queryEmbedding || queryEmbedding.length !== 512) {
    return res.status(400).json({ error: 'Invalid 512-dim embedding vector' });
  }

  const { data, error } = await supabase.rpc('match_garments', {
    query_embedding: queryEmbedding,
    match_count: matchCount,
    exclude_id: sourceGarmentId,
  });

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  return res.status(200).json({ matches: data || [] });
}
