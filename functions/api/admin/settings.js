// Site-wide texts and links (hours, home page hero, direct line, social links...).

import { bumpContentVersion, fail, json, logActivity, nowIso, readJson } from '../../_lib/http.js';
import { SETTINGS, cleanValue } from '../../_lib/schema.js';

async function readSettings(db) {
  const { results } = await db.prepare('SELECT key, value FROM settings').all();
  const values = {};
  for (const row of results ?? []) if (row.key in SETTINGS) values[row.key] = row.value;
  return values;
}

export async function onRequestGet({ env }) {
  return json({ values: await readSettings(env.DB) });
}

export async function onRequestPut({ request, env, data }) {
  const db = env.DB;
  const input = (await readJson(request)) || {};
  const errors = {};
  const clean = {};
  for (const [key, raw] of Object.entries(input)) {
    if (!(key in SETTINGS)) continue;
    const { value, error } = cleanValue(SETTINGS[key], raw);
    if (error) errors[key] = error;
    else clean[key] = value ?? '';
  }
  if (Object.keys(errors).length) return fail('Vérifiez les champs en rouge.', 400, { fields: errors });
  if (!Object.keys(clean).length) return json({ values: await readSettings(db) });

  const now = nowIso();
  await db.batch(
    Object.entries(clean).map(([key, value]) =>
      db
        .prepare('INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at')
        .bind(key, value, now)
    )
  );
  await bumpContentVersion(db);
  await logActivity(db, data.user, 'update', 'settings', null, Object.keys(clean).join(', '));
  return json({ values: await readSettings(db) });
}
