// Uploaded files live in R2 under uploads/ and are served by /media/*.
// When a record no longer uses a file, and no other record does, the file is deleted.

import { RESOURCES, mediaFields } from './schema.js';

const PREFIX = '/media/';

export function keyFromUrl(url) {
  if (typeof url !== 'string' || !url.startsWith(`${PREFIX}uploads/`)) return null;
  const key = url.slice(PREFIX.length);
  return /^uploads\/[a-z0-9-]+\.[a-z0-9]+$/.test(key) ? key : null;
}

async function isStillUsed(db, url) {
  for (const resource of Object.values(RESOURCES)) {
    const fields = mediaFields(resource);
    if (!fields.length) continue;
    const where = fields.map((field) => `${field} = ?`).join(' OR ');
    const row = await db.prepare(`SELECT 1 AS used FROM ${resource.table} WHERE ${where} LIMIT 1`).bind(...fields.map(() => url)).first();
    if (row) return true;
  }
  return false;
}

export async function deleteUnusedMedia(env, urls) {
  if (!env.BUCKET) return;
  for (const url of new Set(urls)) {
    const key = keyFromUrl(url);
    if (!key) continue;
    try {
      if (!(await isStillUsed(env.DB, url))) await env.BUCKET.delete(key);
    } catch (error) {
      console.error('Media cleanup failed', key, error);
    }
  }
}
