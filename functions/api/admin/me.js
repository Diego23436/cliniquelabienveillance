import { json } from '../../_lib/http.js';

export async function onRequestGet({ data, env }) {
  return json({
    user: { id: data.user.id, email: data.user.email, name: data.user.name },
    storage: { uploads: Boolean(env.BUCKET) },
  });
}
