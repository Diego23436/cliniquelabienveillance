import { clientIp, fail, json, logActivity, nowIso, readJson } from '../../_lib/http.js';
import { createSession, verifyPassword } from '../../_lib/auth.js';

const MAX_ATTEMPTS = 8;
const WINDOW_MINUTES = 15;

export async function onRequestPost({ request, env }) {
  const db = env.DB;
  const ip = clientIp(request);
  const since = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000).toISOString();

  const { count } = await db.prepare('SELECT COUNT(*) AS count FROM login_attempts WHERE ip = ? AND attempted_at > ?').bind(ip, since).first();
  if (count >= MAX_ATTEMPTS) return fail(`Trop d’essais. Réessayez dans ${WINDOW_MINUTES} minutes.`, 429);

  const input = await readJson(request);
  const email = String(input?.email || '').trim().toLowerCase();
  const password = String(input?.password || '');
  if (!email || !password) return fail('Entrez votre e-mail et votre mot de passe.', 400);

  const user = await db.prepare('SELECT id, email, name, password_hash FROM admin_users WHERE email = ?').bind(email).first();
  const ok = user ? await verifyPassword(password, user.password_hash) : false;

  if (!ok) {
    await db.prepare('INSERT INTO login_attempts (ip, attempted_at) VALUES (?, ?)').bind(ip, nowIso()).run();
    await db.prepare('DELETE FROM login_attempts WHERE attempted_at < ?').bind(new Date(Date.now() - 24 * 3600 * 1000).toISOString()).run();
    return fail('E-mail ou mot de passe incorrect.', 401);
  }

  await db.prepare('DELETE FROM login_attempts WHERE ip = ?').bind(ip).run();
  await db.prepare('UPDATE admin_users SET last_login_at = ? WHERE id = ?').bind(nowIso(), user.id).run();
  const { cookie } = await createSession(db, user.id);
  await logActivity(db, user, 'login', 'session');
  return json({ user: { id: user.id, email: user.email, name: user.name } }, 200, { 'Set-Cookie': cookie });
}
