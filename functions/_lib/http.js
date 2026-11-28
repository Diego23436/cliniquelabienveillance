// Small helpers shared by all Pages Functions.

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });
}

export function fail(message, status = 400, extra = {}) {
  return json({ error: message, ...extra }, status);
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function nowIso() {
  return new Date().toISOString();
}

export function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown';
}

// Bump the content version so browsers stop using their cached copy of /api/site.
export async function bumpContentVersion(db) {
  await db
    .prepare(
      "INSERT INTO settings (key, value, updated_at) VALUES ('content_version', '1', ?) " +
        "ON CONFLICT(key) DO UPDATE SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT), updated_at = excluded.updated_at"
    )
    .bind(nowIso())
    .run();
}

export async function logActivity(db, user, action, resource, recordId = null, recordLabel = null) {
  try {
    await db
      .prepare('INSERT INTO activity_log (user_email, action, resource, record_id, record_label, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(user?.email || 'system', action, resource, recordId, recordLabel ? String(recordLabel).slice(0, 160) : null, nowIso())
      .run();
  } catch (error) {
    console.error('Activity log failed', error);
  }
}
