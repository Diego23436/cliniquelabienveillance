// All calls from the admin panel to /api/admin/*.
// Errors are thrown as ApiError with .status and .fields (field-level messages).

export class ApiError extends Error {
  constructor(message, status, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

let onUnauthorized = () => {};
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

async function call(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`/api/admin${path}`, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Pas de connexion Internet. Vérifiez le réseau et réessayez.', 0);
  }
  if (response.status === 204) return null;
  let data = null;
  try {
    data = await response.json();
  } catch {
    // Cloudflare can answer with an HTML error page.
  }
  if (!response.ok) {
    if (response.status === 401 && path !== '/login') onUnauthorized();
    throw new ApiError(data?.error || `Erreur du serveur (${response.status}).`, response.status, data?.fields || {});
  }
  return data;
}

export const api = {
  me: () => call('/me'),
  login: (email, password) => call('/login', { method: 'POST', body: { email, password } }),
  logout: () => call('/logout', { method: 'POST', body: {} }),
  changePassword: (current_password, new_password) => call('/password', { method: 'POST', body: { current_password, new_password } }),

  list: (resource) => call(`/content/${resource}`).then((data) => data.items),
  create: (resource, values) => call(`/content/${resource}`, { method: 'POST', body: values }).then((data) => data.item),
  update: (resource, id, values) => call(`/content/${resource}/${encodeURIComponent(id)}`, { method: 'PUT', body: values }).then((data) => data.item),
  remove: (resource, id) => call(`/content/${resource}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  reorder: (resource, ids) => call(`/content/${resource}/order`, { method: 'POST', body: { ids } }),

  settings: () => call('/settings').then((data) => data.values),
  saveSettings: (values) => call('/settings', { method: 'PUT', body: values }).then((data) => data.values),

  users: () => call('/users').then((data) => data.items),
  createUser: (values) => call('/users', { method: 'POST', body: values }),
  removeUser: (id) => call(`/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  activity: () => call('/activity').then((data) => data.items),
};

// ---------- File upload with progress ----------

const IMAGE_MAX_SIDE = 2000;

// Big phone photos are resized in the browser before upload (faster on mobile data).
// PNG files (logos with transparency) are sent as they are.
async function shrinkImage(file) {
  if (!['image/jpeg', 'image/webp'].includes(file.type) || file.size < 900 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, IMAGE_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

export async function uploadFile(file, onProgress = () => {}) {
  const ready = file.type.startsWith('image/') ? await shrinkImage(file) : file;
  const form = new FormData();
  form.append('file', ready);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/upload');
    xhr.withCredentials = true;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        // ignore
      }
      if (xhr.status >= 200 && xhr.status < 300 && data?.url) resolve(data.url);
      else {
        if (xhr.status === 401) onUnauthorized();
        reject(new ApiError(data?.error || `Échec de l’envoi (${xhr.status}).`, xhr.status));
      }
    };
    xhr.onerror = () => reject(new ApiError('Envoi interrompu. Vérifiez la connexion et réessayez.', 0));
    xhr.send(form);
  });
}
