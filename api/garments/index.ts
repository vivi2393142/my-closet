import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'node:crypto';
import { requireAuth } from '../_lib/auth.js';
import { getSupabaseAdmin } from '../_lib/supabase.js';

function decodeBase64Image(dataUrl: string): Buffer {
  const clean = dataUrl.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
  return Buffer.from(clean, 'base64');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const session = await requireAuth(req, res);
  if (!session) return;

  const supabase = getSupabaseAdmin();

  if (req.method === 'GET') {
    const since = typeof req.query.since === 'string' ? req.query.since : null;
    let query = supabase
      .from('garments')
      .select(
        'id, name, category, sub_category, colors, seasons, styles, occasions, material, brand, notes, image_url, thumb_url, original_url, wear_count, last_worn_at, created_at, updated_at'
      )
      .order('created_at', { ascending: false });

    if (since) {
      query = query.gt('updated_at', since);
    }

    const { data, error } = await query;
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.status(200).json({ garments: data || [] });
  }

  if (req.method === 'POST') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const {
      name,
      category,
      subCategory,
      colors,
      seasons,
      styles,
      occasions,
      material,
      brand,
      notes,
      imageBase64,
      thumbBase64,
      embedding,
    } = body || {};

    if (!name || !category || !imageBase64 || !thumbBase64) {
      return res.status(400).json({ error: 'Missing required garment fields' });
    }

    const id = crypto.randomUUID();
    const mainPath = `${id}/main.webp`;
    const thumbPath = `${id}/thumb.webp`;

    const mainBuf = decodeBase64Image(imageBase64);
    const thumbBuf = decodeBase64Image(thumbBase64);

    const [mainUpload, thumbUpload] = await Promise.all([
      supabase.storage.from('garments').upload(mainPath, mainBuf, {
        contentType: 'image/webp',
        upsert: true,
      }),
      supabase.storage.from('garments').upload(thumbPath, thumbBuf, {
        contentType: 'image/webp',
        upsert: true,
      }),
    ]);

    if (mainUpload.error) {
      return res.status(500).json({ error: `Main image upload failed: ${mainUpload.error.message}` });
    }
    if (thumbUpload.error) {
      return res.status(500).json({ error: `Thumb image upload failed: ${thumbUpload.error.message}` });
    }

    const imageUrl = supabase.storage.from('garments').getPublicUrl(mainPath).data.publicUrl;
    const thumbUrl = supabase.storage.from('garments').getPublicUrl(thumbPath).data.publicUrl;

    const { data, error } = await supabase
      .from('garments')
      .insert({
        id,
        name,
        category,
        sub_category: subCategory || null,
        colors: Array.isArray(colors) ? colors : [],
        seasons: Array.isArray(seasons) ? seasons : [],
        styles: Array.isArray(styles) ? styles : [],
        occasions: Array.isArray(occasions) ? occasions : [],
        material: material || null,
        brand: brand || null,
        notes: notes || null,
        image_url: imageUrl,
        thumb_url: thumbUrl,
        embedding: Array.isArray(embedding) && embedding.length === 512 ? embedding : null,
      })
      .select(
        'id, name, category, sub_category, colors, seasons, styles, occasions, material, brand, notes, image_url, thumb_url, original_url, wear_count, last_worn_at, created_at, updated_at'
      )
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.status(201).json({ garment: data });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
