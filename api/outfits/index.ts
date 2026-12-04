import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAuth } from '../_lib/auth.js';
import { getSupabaseAdmin } from '../_lib/supabase.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const session = await requireAuth(req, res);
  if (!session) return;

  const supabase = getSupabaseAdmin();

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('outfit_logs')
      .select('*')
      .order('worn_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(120);

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.status(200).json({ logs: data || [] });
  }

  if (req.method === 'POST') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const garmentIds: string[] = Array.isArray(body?.garmentIds) ? body.garmentIds : [];
    const wornDate =
      typeof body?.wornDate === 'string' && body.wornDate
        ? body.wornDate
        : new Date().toISOString().slice(0, 10);
    const occasion = typeof body?.occasion === 'string' ? body.occasion : null;
    const weatherSummary =
      typeof body?.weatherSummary === 'string' ? body.weatherSummary : null;
    const memo = typeof body?.memo === 'string' ? body.memo : null;

    if (garmentIds.length === 0) {
      return res.status(400).json({ error: '請至少選擇一件單品' });
    }

    const { data: log, error: logErr } = await supabase
      .from('outfit_logs')
      .insert({
        worn_date: wornDate,
        garment_ids: garmentIds,
        occasion,
        weather_summary: weatherSummary,
        memo,
      })
      .select('*')
      .single();

    if (logErr) {
      return res.status(500).json({ error: logErr.message });
    }

    // Increment wear_count and update last_worn_at for each garment
    const nowIso = new Date().toISOString();
    const { data: existingGarments } = await supabase
      .from('garments')
      .select('id, wear_count')
      .in('id', garmentIds);

    if (existingGarments) {
      await Promise.all(
        existingGarments.map((g) =>
          supabase
            .from('garments')
            .update({
              wear_count: (g.wear_count || 0) + 1,
              last_worn_at: nowIso,
              updated_at: nowIso,
            })
            .eq('id', g.id)
        )
      );
    }

    return res.status(201).json({ log });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
