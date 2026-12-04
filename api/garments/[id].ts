import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAuth } from '../_lib/auth.js';
import { getSupabaseAdmin } from '../_lib/supabase.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const session = await requireAuth(req, res);
  if (!session) return;

  const id = typeof req.query.id === 'string' ? req.query.id : '';
  if (!id) {
    return res.status(400).json({ error: 'Missing garment id' });
  }

  const supabase = getSupabaseAdmin();

  if (req.method === 'PATCH') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (typeof body?.name === 'string') updates.name = body.name;
    if (typeof body?.category === 'string') updates.category = body.category;
    if (body?.subCategory !== undefined) updates.sub_category = body.subCategory;
    if (Array.isArray(body?.colors)) updates.colors = body.colors;
    if (Array.isArray(body?.seasons)) updates.seasons = body.seasons;
    if (Array.isArray(body?.styles)) updates.styles = body.styles;
    if (Array.isArray(body?.occasions)) updates.occasions = body.occasions;
    if (body?.material !== undefined) updates.material = body.material;
    if (body?.brand !== undefined) updates.brand = body.brand;
    if (body?.notes !== undefined) updates.notes = body.notes;

    const { data, error } = await supabase
      .from('garments')
      .update(updates)
      .eq('id', id)
      .select(
        'id, name, category, sub_category, colors, seasons, styles, occasions, material, brand, notes, image_url, thumb_url, original_url, wear_count, last_worn_at, created_at, updated_at'
      )
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.status(200).json({ garment: data });
  }

  if (req.method === 'DELETE') {
    await supabase.storage.from('garments').remove([`${id}/main.webp`, `${id}/thumb.webp`]);
    const { error } = await supabase.from('garments').delete().eq('id', id);
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
