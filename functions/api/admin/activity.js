import { json } from '../../_lib/http.js';

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT * FROM activity_log ORDER BY id DESC LIMIT 80').all();
  return json({ items: results ?? [] });
}
