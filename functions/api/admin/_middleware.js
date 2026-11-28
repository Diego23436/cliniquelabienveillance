// Runs before every /api/admin/* request.
// 1. D1 must be bound.  2. Write requests must come from this site (CSRF check).
// 3. Everything except /api/admin/login needs a valid session.

import { fail } from '../../_lib/http.js';
import { getSessionUser } from '../../_lib/auth.js';

const PUBLIC_PATHS = new Set(['/api/admin/login']);

export async function onRequest(context) {
  const { request, env } = context;
  if (!env.DB) return fail('La base de données D1 n’est pas reliée à ce projet Pages (binding DB).', 503);

  const url = new URL(request.url);
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const origin = request.headers.get('Origin');
    if (origin && origin !== url.origin) return fail('Requête refusée (origine inconnue).', 403);
  }

  if (PUBLIC_PATHS.has(url.pathname)) return context.next();

  let user;
  try {
    user = await getSessionUser(request, env.DB);
  } catch (error) {
    console.error('Session check failed', error);
    return fail('La base de données n’est pas prête. Avez-vous appliqué la migration 0008 ?', 503);
  }
  if (!user) return fail('Session expirée. Reconnectez-vous.', 401);

  context.data.user = user;
  return context.next();
}
