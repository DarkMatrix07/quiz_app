import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { id, download } = req.query;

  try {
    // If specific ID requested, return that single response as a downloadable file
    if (id) {
      const { data, error } = await supabase
        .from('responses')
        .select('*')
        .eq('id', id)
        .single();

      if (error || !data) {
        return res.status(404).json({ error: 'Response not found' });
      }

      if (download === 'true') {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="${data.file_name}"`);
        return res.status(200).send(data.response_data);
      }

      return res.status(200).json(data);
    }

    // Otherwise return all responses (summary only, no full response_data)
    const { data, error } = await supabase
      .from('responses')
      .select('id, file_name, reg_number, quiz_name, submitted_at, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ error: 'Failed to fetch responses' });
    }

    return res.status(200).json(data);

  } catch (err) {
    console.error('Server error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
