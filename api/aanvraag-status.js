import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'PATCH') return res.status(405).json({ error: 'Method not allowed' });

  const sbUrl = process.env.SUPABASE_URL;
  const sbKey = process.env.SUPABASE_ANON_KEY;
  if (!sbUrl || !sbKey) return res.status(500).json({ error: 'Database not configured' });

  const { id, status } = req.body;
  if (!id || !status) return res.status(400).json({ error: 'Missing id or status' });

  const allowed = ['nieuw', 'in_behandeling', 'afgehandeld'];
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });

  const supabase = createClient(sbUrl, sbKey);
  const { error } = await supabase
    .from('aanvragen')
    .update({ status })
    .eq('id', id);

  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json({ success: true });
}
