// Change the password of the logged-in admin. Other sessions of this user are closed.

import { fail, json, logActivity, nowIso, readJson } from '../../_lib/http.js';
import { hashPassword, passwordProblem, verifyPassword } from '../../_lib/auth.js';

export async function onRequestPost({ request, env, data }) {
  const db = env.DB;
  const input = await readJson(request);
  const current = String(input?.current_password || '');
  const next = String(input?.new_password || '');

  const row = await db.prepare('SELECT password_hash FROM admin_users WHERE id = ?').bind(data.user.id).first();
  if (!row || !(await verifyPassword(current, row.password_hash))) return fail('Le mot de passe actuel est incorrect.', 400, { fields: { current_password: 'Incorrect.' } });
  const problem = passwordProblem(next);
  if (problem) return fail(problem, 400, { fields: { new_password: problem } });

  await db.prepare('UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ?').bind(await hashPassword(next), nowIso(), data.user.id).run();
  await db.prepare('DELETE FROM admin_sessions WHERE user_id = ? AND token_hash != ?').bind(data.user.id, data.user.token_hash).run();
  await logActivity(db, data.user, 'password', 'account');
  return json({ ok: true });
}
