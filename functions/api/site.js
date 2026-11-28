// Public endpoint: everything the site needs, in one request.
// The browser revalidates on each visit (ETag = content version), so an admin
// change shows on the next page load, and unchanged content costs a tiny 304.

import { SETTINGS } from '../_lib/schema.js';

const PUBLIC_COLUMNS = {
  events: 'id, title_fr, title_en, description_fr, description_en, label_fr, label_en, event_date, image_url, link_url',
  team: 'id, name, role_fr, role_en, bio_fr, bio_en, department, phone, photo_url',
  departments: 'id, label_fr, label_en',
  gallery: 'id, title_fr, title_en, description_fr, description_en, type, category, image_url, video_url, video_id, poster_url, featured',
  sites: 'id, title_fr, title_en, name_fr, name_en, address_fr, address_en, hours_fr, hours_en, note_fr, note_en, map_query',
  phones: 'id, site_id, label_fr, label_en, number, whatsapp, in_footer',
  insurances: 'id, name, logo_url',
};

export async function onRequestGet({ request, env }) {
  if (!env.DB) return Response.json({ configured: false }, { headers: { 'Cache-Control': 'no-store' } });
  const db = env.DB;

  try {
    const versionRow = await db.prepare("SELECT value FROM settings WHERE key = 'content_version'").first();
    const etag = `"v${versionRow?.value ?? '0'}"`;
    const cacheHeaders = { ETag: etag, 'Cache-Control': 'public, max-age=0, must-revalidate' };
    if (request.headers.get('If-None-Match') === etag) return new Response(null, { status: 304, headers: cacheHeaders });

    const tables = Object.keys(PUBLIC_COLUMNS);
    const statements = tables.map((table) => db.prepare(`SELECT ${PUBLIC_COLUMNS[table]} FROM ${table} WHERE published = 1 ORDER BY sort_order ASC, created_at ASC`));
    statements.push(db.prepare('SELECT key, value FROM settings'));
    const results = await db.batch(statements);

    const body = { configured: true, version: versionRow?.value ?? '0' };
    tables.forEach((table, index) => { body[table] = results[index].results ?? []; });
    body.settings = {};
    for (const row of results[tables.length].results ?? []) if (row.key in SETTINGS) body.settings[row.key] = row.value;

    // Phones are shown inside their site. A phone of an unpublished site is hidden.
    body.sites = body.sites.map((site) => ({ ...site, phones: body.phones.filter((phone) => phone.site_id === site.id) }));
    const siteIds = new Set(body.sites.map((site) => site.id));
    body.phones = body.phones.filter((phone) => siteIds.has(phone.site_id));

    return Response.json(body, { headers: cacheHeaders });
  } catch (error) {
    console.error('Public site data failed', error);
    return Response.json({ configured: false, error: 'database' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
