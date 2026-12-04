import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabaseAdmin } from './_lib/supabase.js';

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const hasSupabase = Boolean(
    process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  if (!hasSupabase) {
    return res.status(200).json({
      ok: true,
      supabase: 'not_configured',
      timestamp: new Date().toISOString(),
    });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('garments').select('id').limit(1);
    return res.status(200).json({
      ok: !error,
      supabase: error ? 'error' : 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      supabase: 'error',
      message: err instanceof Error ? err.message : 'Unknown error',
    });
  }
}
