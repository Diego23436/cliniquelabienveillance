// Admin accounts: list, add, remove.

import { fail, json, logActivity, nowIso, readJson } from '../../../_lib/http.js';
import { hashPassword, passwordProblem } from '../../../_lib/auth.js';

export async function onRequest({ request, env, params, data }) {
  const db = env.DB;
  const path = Array.isArray(params.path) ? params.path : [];
  const id = path[0];

  if (request.method === 'GET' && !id) {
    const { results } = await db.prepare('SELECT id, email, name, created_at, last_login_at FROM admin_users ORDER BY created_at ASC').all();
    return json({ items: results ?? [] });
  }

  if (request.method === 'POST' && !id) {
    const input = (await readJson(request)) || {};
    const email = String(input.email || '').trim().toLowerCase();
    const name = String(input.name || '').trim().slice(0, 120);
    const fields = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fields.email = 'Adresse e-mail invalide.';
    if (!name) fields.name = 'Ce champ est obligatoire.';
    const problem = passwordProblem(input.password);
    if (problem) fields.password = problem;
    if (Object.keys(fields).length) return fail('Vérifiez les champs en rouge.', 400, { fields });

    const exists = await db.prepare('SELECT id FROM admin_users WHERE email = ?').bind(email).first();
    if (exists) return fail('Cet e-mail a déjà un compte.', 409, { fields: { email: 'Déjà utilisé.' } });

    const newId = crypto.randomUUID();
    const now = nowIso();
    await db
      .prepare('INSERT INTO admin_users (id, email, name, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(newId, email, name, await hashPassword(input.password), now, now)
      .run();
    await logActivity(db, data.user, 'create', 'users', newId, email);
    return json({ id: newId }, 201);
  }

  if (request.method === 'DELETE' && id) {
    if (id === data.user.id) return fail('Vous ne pouvez pas supprimer votre propre compte.', 400);
    const { count } = await db.prepare('SELECT COUNT(*) AS count FROM admin_users').first();
    if (count <= 1) return fail('Il doit rester au moins un administrateur.', 400);
    const target = await db.prepare('SELECT email FROM admin_users WHERE id = ?').bind(id).first();
    if (!target) return fail('Compte introuvable.', 404);
    await db.prepare('DELETE FROM admin_sessions WHERE user_id = ?').bind(id).run();
    await db.prepare('DELETE FROM admin_users WHERE id = ?').bind(id).run();
    await logActivity(db, data.user, 'delete', 'users', id, target.email);
    return new Response(null, { status: 204 });
  }

  return fail('Méthode non autorisée.', 405);
}
