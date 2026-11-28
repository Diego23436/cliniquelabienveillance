import { json } from '../../_lib/http.js';
import { destroySession } from '../../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  const cookie = await destroySession(request, env.DB);
  return json({ ok: true }, 200, { 'Set-Cookie': cookie });
}
