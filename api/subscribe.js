export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email, first_name, referred_by } = req.body || {};
  if (!email) {
    return res.status(400).json({ error: 'Email required' });
  }

  const apiKey = process.env.FLODESK_API_KEY;
  const segmentId = process.env.FLODESK_SEGMENT_ID;
  if (!apiKey) {
    console.error('FLODESK_API_KEY not set');
    return res.status(500).json({ error: 'Subscribe unavailable' });
  }

  const optinIp = (req.headers['x-forwarded-for'] || '').split(',')[0].trim();

  const payload = {
    email,
    double_optin: false,
    optin_timestamp: new Date().toISOString()
  };
  if (first_name) payload.first_name = first_name;
  if (optinIp) payload.optin_ip = optinIp;
  if (segmentId) payload.segment_ids = [segmentId];

  const headers = {
    Authorization: 'Basic ' + Buffer.from(apiKey + ':').toString('base64'),
    'Content-Type': 'application/json',
    'User-Agent': 'Somare (www.somare.app)'
  };

  // "Referred by" goes into the Flodesk custom field labeled "Referred by".
  // If anything goes wrong here, the signup still goes through without it.
  const referredBy = typeof referred_by === 'string' ? referred_by.trim().slice(0, 100) : '';
  if (referredBy) {
    try {
      const key = await referredByKey(headers);
      if (key) payload.custom_fields = { [key]: referredBy };
    } catch (err) {
      console.error('Referred by field lookup failed', err);
    }
  }

  try {
    const response = await fetch('https://api.flodesk.com/v1/subscribers', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error('Flodesk error', response.status, data);
      return res.status(response.status).json({ error: 'Subscribe failed' });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Flodesk request failed', err);
    return res.status(502).json({ error: 'Subscribe failed' });
  }
}

// Finds the key of the Flodesk custom field labeled "Referred by",
// creating that field if it doesn't exist yet.
async function referredByKey(headers) {
  const list = await fetch('https://api.flodesk.com/v1/custom-fields/all', { headers });
  if (list.ok) {
    const body = await list.json().catch(() => null);
    const fields = Array.isArray(body) ? body : (body && body.data) || [];
    const match = fields.find(f => (f.label || '').trim().toLowerCase() === 'referred by');
    if (match && match.key) return match.key;
  }
  const created = await fetch('https://api.flodesk.com/v1/custom-fields', {
    method: 'POST',
    headers,
    body: JSON.stringify({ label: 'Referred by' })
  });
  if (!created.ok) return null;
  const field = await created.json().catch(() => null);
  return field && field.key ? field.key : null;
}
