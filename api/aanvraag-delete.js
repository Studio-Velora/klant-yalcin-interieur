import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const sbUrl = process.env.SUPABASE_URL;
  const sbKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!sbUrl || !sbKey) return res.status(500).json({ error: 'Database not configured' });

  const supabase = createClient(sbUrl, sbKey);
  const { id, all } = req.body || {};

  if (all === true) {
    const { count } = await supabase.from('aanvragen').select('*', { count: 'exact', head: true });
    if (!count || count === 0) return res.status(200).json({ success: true, deleted: 0 });

    const { data, error } = await supabase.from('aanvragen').delete().neq('created_at', '1970-01-01T00:00:00Z').select('id');
    if (error) return res.status(500).json({ success: false, error: error.message });
    if (!data || data.length === 0) {
      return res.status(403).json({ success: false, error: 'Verwijderen geblokkeerd door database-beveiliging (RLS). Schakel RLS uit voor de aanvragen-tabel in Supabase of voeg een DELETE policy toe.' });
    }
    return res.status(200).json({ success: true, deleted: data.length });
  }

  if (!id) return res.status(400).json({ error: 'Missing id' });

  const { data, error } = await supabase.from('aanvragen').delete().eq('id', id).select('id');
  if (error) return res.status(500).json({ success: false, error: error.message });
  if (!data || data.length === 0) {
    return res.status(403).json({ success: false, error: 'Verwijderen geblokkeerd door database-beveiliging (RLS).' });
  }
  return res.status(200).json({ success: true, deleted: data.length });
}
