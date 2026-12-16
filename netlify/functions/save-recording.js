exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers, body: JSON.stringify({ ok:false, error:'Method not allowed' }) };
  try {
    const body = JSON.parse(event.body || '{}');
    if (!body.audioBase64) return { statusCode: 400, headers, body: JSON.stringify({ ok:false, error:'audioBase64 required' }) };
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
    const url = process.env.SUPABASE_URL;
    if (!url || !key) {
      // No DB configured yet: accept request so client flow works; recording is still saved locally.
      return { statusCode: 200, headers, body: JSON.stringify({ ok:true, stored:'not_configured' }) };
    }
    const buf = Buffer.from(body.audioBase64, 'base64');
    const ext = (body.mimeType || '').includes('mp4') ? 'mp4' : (body.mimeType || '').includes('ogg') ? 'ogg' : 'webm';
    const name = `recording-${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`;
    // Upload to Supabase Storage bucket "recordings" (create it in Supabase; make public or adjust).
    const up = await fetch(`${url}/storage/v1/object/recordings/${encodeURIComponent(name)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': body.mimeType || 'audio/webm', 'x-upsert': 'true' },
      body: buf
    });
    if (!up.ok) {
      const t = await up.text();
      return { statusCode: 200, headers, body: JSON.stringify({ ok:false, stored:'upload_failed', detail:t.slice(0,300) }) };
    }
    // Optional: insert row into table "recordings" (id uuid default, name text, created_at timestamptz default now(), duration_ms int, mime text, size int)
    try {
      await fetch(`${url}/rest/v1/recordings`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, apikey: key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ name, mime: body.mimeType || 'audio/webm', size: body.size || buf.length, duration_ms: body.durationMs || 0, page: body.page || '' })
      });
    } catch (_) {}
    return { statusCode: 200, headers, body: JSON.stringify({ ok:true, stored:'supabase', name }) };
  } catch (e) {
    return { statusCode: 500, headers, body: JSON.stringify({ ok:false, error:String(e && e.message || e) }) };
  }
};