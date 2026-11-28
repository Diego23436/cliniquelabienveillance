// Generic content API for the admin.
//   GET    /api/admin/content/:resource            list all rows (published or not)
//   POST   /api/admin/content/:resource            create
//   PUT    /api/admin/content/:resource/:id        update (only the fields sent)
//   DELETE /api/admin/content/:resource/:id        delete
//   POST   /api/admin/content/:resource/order      save a new order { ids: [...] }

import { bumpContentVersion, fail, json, logActivity, nowIso, readJson } from '../../../_lib/http.js';
import { RESOURCES, mediaFields, slugify, validateRecord } from '../../../_lib/schema.js';
import { deleteUnusedMedia } from '../../../_lib/media.js';

const NEW_FIRST = new Set(['events', 'gallery']);

function invalid(errors) {
  return fail('Vérifiez les champs en rouge.', 400, { fields: errors });
}

async function newId(db, resource, record) {
  if (resource.slugFrom) {
    const base = slugify(record[resource.slugFrom]) || 'element';
    let candidate = base;
    for (let i = 2; await db.prepare(`SELECT id FROM ${resource.table} WHERE id = ?`).bind(candidate).first(); i += 1) candidate = `${base}-${i}`;
    return candidate;
  }
  return crypto.randomUUID();
}

export async function onRequest({ request, env, params, data }) {
  const db = env.DB;
  const path = Array.isArray(params.path) ? params.path : [];
  const [resourceName, id] = path;
  const resource = RESOURCES[resourceName];
  if (!resource) return fail('Section inconnue.', 404);
  const { table } = resource;

  try {
    if (request.method === 'GET' && !id) {
      const { results } = await db.prepare(`SELECT * FROM ${table} ORDER BY sort_order ASC, created_at ASC`).all();
      return json({ items: results ?? [] });
    }

    if (request.method === 'POST' && id === 'order') {
      const input = await readJson(request);
      const ids = Array.isArray(input?.ids) ? input.ids.filter((value) => typeof value === 'string').slice(0, 500) : null;
      if (!ids?.length) return fail('Ordre invalide.', 400);
      const now = nowIso();
      await db.batch(ids.map((rowId, index) => db.prepare(`UPDATE ${table} SET sort_order = ?, updated_at = ? WHERE id = ?`).bind(index + 1, now, rowId)));
      await bumpContentVersion(db);
      await logActivity(db, data.user, 'reorder', resourceName);
      return json({ ok: true });
    }

    if (request.method === 'POST' && !id) {
      const input = (await readJson(request)) || {};
      const { record, errors } = await validateRecord(db, resource, input);
      if (Object.keys(errors).length) return invalid(errors);
      const problem = resource.check?.(record, {});
      if (problem) return fail(problem, 400);

      const recordId = await newId(db, resource, record);
      const edge = await db.prepare(`SELECT MIN(sort_order) AS lo, MAX(sort_order) AS hi FROM ${table}`).first();
      const sortOrder = NEW_FIRST.has(resourceName) ? (edge?.lo ?? 1) - 1 : (edge?.hi ?? 0) + 1;
      const now = nowIso();
      const names = ['id', ...Object.keys(record), 'sort_order', 'created_at', 'updated_at'];
      const values = [recordId, ...Object.values(record), sortOrder, now, now];

      if (record.featured === 1) await db.prepare(`UPDATE ${table} SET featured = 0`).run();
      await db.prepare(`INSERT INTO ${table} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`).bind(...values).run();
      await bumpContentVersion(db);
      await logActivity(db, data.user, 'create', resourceName, recordId, resource.title(record));
      const created = await db.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(recordId).first();
      return json({ item: created }, 201);
    }

    if (!id) return fail('Élément non précisé.', 400);
    const existing = await db.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(id).first();
    if (!existing) return fail('Élément introuvable. Il a peut-être été supprimé.', 404);

    if (request.method === 'PUT') {
      const input = (await readJson(request)) || {};
      const { record, errors } = await validateRecord(db, resource, input, { partial: true });
      if (Object.keys(errors).length) return invalid(errors);
      if (!Object.keys(record).length) return json({ item: existing });
      const problem = resource.check?.(record, existing);
      if (problem) return fail(problem, 400);

      if (record.featured === 1) await db.prepare(`UPDATE ${table} SET featured = 0 WHERE id != ?`).bind(id).run();
      const sets = Object.keys(record).map((name) => `${name} = ?`).join(', ');
      await db.prepare(`UPDATE ${table} SET ${sets}, updated_at = ? WHERE id = ?`).bind(...Object.values(record), nowIso(), id).run();

      const replaced = mediaFields(resource).filter((field) => field in record && existing[field] && existing[field] !== record[field]).map((field) => existing[field]);
      await deleteUnusedMedia(env, replaced);
      await bumpContentVersion(db);
      const action = Object.keys(record).length === 1 && 'published' in record ? (record.published ? 'publish' : 'unpublish') : 'update';
      await logActivity(db, data.user, action, resourceName, id, resource.title({ ...existing, ...record }));
      const updated = await db.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(id).first();
      return json({ item: updated });
    }

    if (request.method === 'DELETE') {
      if (resource.usedBy) {
        const used = await db.prepare(`SELECT 1 AS used FROM ${resource.usedBy.table} WHERE ${resource.usedBy.column} = ? LIMIT 1`).bind(id).first();
        if (used) return fail(resource.usedBy.message, 409);
      }
      await db.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run();
      await deleteUnusedMedia(env, mediaFields(resource).map((field) => existing[field]).filter(Boolean));
      await bumpContentVersion(db);
      await logActivity(db, data.user, 'delete', resourceName, id, resource.title(existing));
      return new Response(null, { status: 204 });
    }

    return fail('Méthode non autorisée.', 405);
  } catch (error) {
    console.error('Admin content request failed', resourceName, error);
    return fail('Erreur de la base de données. Réessayez. Si cela continue, vérifiez que la migration 0008 est appliquée.', 500);
  }
}
