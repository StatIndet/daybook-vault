import assert from 'node:assert/strict';
import { test } from 'node:test';
import { serveCommentCounts } from './comment-count.js';

test('published comment paths share cached counts and tolerate partial upstream failures', async t => {
  const origin = 'https://example.org';
  const paths = ['/', '/about/', '/memos/随记/'];
  const env = { ASSETS: { fetch(url) {
    assert.equal(url.pathname, '/comment-routes.json');
    return Response.json({ repo: 'owner/blog', category: 'Blog', paths });
  } } };
  const stored = new Map();
  t.after(() => delete globalThis.caches);
  globalThis.caches = { default: {
    match: key => stored.get(key.url)?.clone(),
    put: (key, response) => stored.set(key.url, response),
  } };
  const requests = [];
  t.mock.method(globalThis, 'fetch', async input => {
    const q = new URL(input).searchParams;
    assert.equal(q.get('repo'), 'owner/blog');
    assert.equal(q.get('strict'), 'true');
    const term = q.get('term');
    requests.push(term);
    if (term === '/') return Response.json({ discussion: { totalCommentCount: 2, totalReplyCount: 1 } });
    if (term === '/about/') return Response.json({ error: 'Discussion not found' }, { status: 404 });
    return new Response('Unavailable', { status: 503 });
  });
  const read = paths => {
    const url = new URL('/api/comment-count', origin);
    for (const path of paths) url.searchParams.append('path', path);
    return serveCommentCounts(new Request(url), env, { waitUntil() {} });
  };
  assert.equal((await read(['/unknown/'])).status, 404);
  assert.equal((await read([])).status, 400);
  const result = await read(paths);
  assert.deepEqual((await result.json()).counts, { '/': 3, '/about/': 0, '/memos/随记/': null });
  assert.equal(result.headers.get('Cache-Control'), 'no-store');
  await read(paths);
  assert.deepEqual(requests, [...paths, '/memos/随记/']);
});
