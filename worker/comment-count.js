// Use the build's exact Giscus terms, including canonical paths shared by UI translations.
const freshFor = 5 * 60 * 1000;
const validCount = value => Number.isSafeInteger(value) && value >= 0;

async function readCount(path, manifest, origin, ctx) {
  const query = new URLSearchParams({
    repo: manifest.repo, category: manifest.category, term: path, strict: 'true', number: '0', first: '1',
  });
  const cacheKey = new Request(new URL('/api/comment-count?' + query, origin));
  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  const previous = cached && await cached.json();
  if (previous && Date.now() - previous.time < freshFor) return previous.count;

  try {
    const response = await fetch('https://giscus.app/api/discussions?' + query, {
      signal: AbortSignal.timeout(5000),
    });
    const data = await response.json();
    let count;
    if (response.status === 404 && data.error === 'Discussion not found') {
      count = 0;
    } else if (response.ok && validCount(data.discussion?.totalCommentCount) && validCount(data.discussion?.totalReplyCount)) {
      count = data.discussion.totalCommentCount + data.discussion.totalReplyCount;
    }
    if (validCount(count)) {
      ctx.waitUntil(cache.put(cacheKey, Response.json({ count, time: Date.now() }, {
        headers: { 'Cache-Control': 'public, max-age=86400' },
      })));
      return count;
    }
  } catch {
    // Timeouts and invalid upstream responses may use the last successful count.
  }
  return previous?.count ?? null;
}

export async function serveCommentCounts(request, env, ctx) {
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
  const url = new URL(request.url);
  const paths = [...new Set(url.searchParams.getAll('path'))];
  if (!paths.length || paths.length > 8) return new Response('Expected 1 to 8 paths', { status: 400 });
  const asset = await env.ASSETS.fetch(new URL('/comment-routes.json', url.origin));
  if (!asset.ok) return new Response('Comment routes unavailable', { status: 503 });
  const manifest = await asset.json();
  const allowed = new Set(manifest.paths);
  if (paths.some(path => !allowed.has(path))) return new Response('Unknown comment path', { status: 404 });

  const entries = await Promise.all(paths.map(async path => [path, await readCount(path, manifest, url.origin, ctx)]));
  return Response.json({ counts: Object.fromEntries(entries) }, {
    headers: { 'Cache-Control': entries.every(([, count]) => count !== null) ? 'public, max-age=60' : 'no-store' },
  });
}
