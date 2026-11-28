// Upload one file to R2. Returns { url } to put in a record.
// Images: JPG, PNG, WebP up to 10 MB. Videos: MP4, WebM up to 50 MB
// (a Worker has 128 MB of memory; bigger videos go on YouTube).
// SVG is refused on purpose: it can carry scripts.

import { fail, json, logActivity } from '../../_lib/http.js';

const TYPES = {
  'image/jpeg': { ext: 'jpg', max: 10 },
  'image/png': { ext: 'png', max: 10 },
  'image/webp': { ext: 'webp', max: 10 },
  'video/mp4': { ext: 'mp4', max: 50 },
  'video/webm': { ext: 'webm', max: 50 },
};

export async function onRequestPost({ request, env, data }) {
  if (!env.BUCKET) return fail('Le stockage des fichiers (R2, binding BUCKET) n’est pas relié au projet Pages.', 503);

  let form;
  try {
    form = await request.formData();
  } catch {
    return fail('Fichier non reçu. Réessayez.', 400);
  }
  const file = form.get('file');
  if (!file || typeof file === 'string') return fail('Aucun fichier reçu.', 400);

  const rule = TYPES[file.type];
  if (!rule) return fail('Format non accepté. Utilisez JPG, PNG ou WebP pour les photos, MP4 ou WebM pour les vidéos.', 415);
  if (file.size > rule.max * 1024 * 1024) return fail(`Fichier trop lourd (maximum ${rule.max} Mo).`, 413);

  const key = `uploads/${crypto.randomUUID()}.${rule.ext}`;
  await env.BUCKET.put(key, file.stream(), {
    httpMetadata: { contentType: file.type, cacheControl: 'public, max-age=31536000, immutable' },
  });
  await logActivity(env.DB, data.user, 'upload', 'media', key, file.name);
  return json({ url: `/media/${key}`, type: file.type, size: file.size }, 201);
}
