// Serves files uploaded from the admin (stored in R2 under uploads/).
// Supports Range requests so videos can be played and skipped through.

export async function onRequestGet({ params, env, request }) {
  if (!env.BUCKET) return new Response('Media storage is not configured.', { status: 503 });
  const key = Array.isArray(params.path) ? params.path.join('/') : String(params.path || '');
  if (!/^uploads\/[a-z0-9-]+\.[a-z0-9]+$/.test(key)) return new Response('Not found', { status: 404 });

  const range = request.headers.get('Range');
  const object = await env.BUCKET.get(key, range ? { range: request.headers } : undefined);
  if (!object) return new Response('Not found', { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('ETag', object.httpEtag);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('X-Content-Type-Options', 'nosniff');

  if (range && object.range) {
    const r = object.range;
    const offset = 'suffix' in r ? object.size - r.suffix : r.offset ?? 0;
    const length = 'suffix' in r ? r.suffix : r.length ?? object.size - offset;
    headers.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${object.size}`);
    headers.set('Content-Length', String(length));
    return new Response(object.body, { status: 206, headers });
  }
  headers.set('Content-Length', String(object.size));
  return new Response(object.body, { headers });
}
