const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function identityCookie(request, name) {
  const value = (request.headers.get('Cookie') || '').split(';').map(part => part.trim())
    .find(part => part.startsWith(`${name}=`))?.slice(name.length + 1);
  return value && uuid.test(value) ? value : null;
}

export function setIdentityCookie(headers, name, token) {
  headers.append('Set-Cookie', `${name}=${token || ''}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${token ? 31536000 : 0}`);
}

export async function readBody(request) {
  if (!request.body) throw new Error('Missing body');
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 2048) { await reader.cancel(); throw new Error('Body too large'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return JSON.parse(new TextDecoder().decode(bytes));
}

export async function handlePrivacy(request) {
  const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store', Vary: 'Cookie' });
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers });
  if (request.method !== 'PUT') return json({ error: 'Method not allowed' }, 405);
  if (request.headers.get('Origin') !== new URL(request.url).origin || request.headers.get('Sec-Fetch-Site') === 'cross-site') return json({ error: 'Forbidden' }, 403);
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return json({ error: 'Expected JSON' }, 415);
  let body;
  try { body = await readBody(request); } catch { return json({ error: 'Invalid body' }, 400); }
  if (typeof body?.analytics !== 'boolean') return json({ error: 'Expected analytics boolean' }, 400);

  // This endpoint alone creates the analytics Cookie. Delayed hit responses
  // can never recreate it after a withdrawal.
  if (body.analytics) {
    if (!identityCookie(request, 'daybook_analytics')) setIdentityCookie(headers, 'daybook_analytics', crypto.randomUUID());
  } else {
    setIdentityCookie(headers, 'daybook_analytics', null);
  }

  for (const name of ['daybook_visitor', 'daybook_engagement']) {
    if (identityCookie(request, name)) setIdentityCookie(headers, name, null);
  }
  return json({ version: 1, analytics: body.analytics });
}
