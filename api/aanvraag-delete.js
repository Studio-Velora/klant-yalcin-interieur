import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const sbUrl = process.env.SUPABASE_URL;
  const sbKey = process.env.SUPABASE_ANON_KEY;
  if (!sbUrl || !sbKey) return res.status(500).json({ error: 'Database not configured' });

  const supabase = createClient(sbUrl, sbKey);
  const { id, all } = req.body || {};

  if (all === true) {
    const { error } = await supabase.from('aanvragen').delete().not('id', 'is', null);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ success: true });
  }

  if (!id) return res.status(400).json({ error: 'Missing id' });

  const { error } = await supabase.from('aanvragen').delete().eq('id', id);
  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json({ success: true });
}
