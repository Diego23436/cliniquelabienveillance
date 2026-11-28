// What the admin is allowed to write, table by table.
// Every value that reaches D1 goes through validateRecord() first.

export const GALLERY_CATEGORIES = ['clinic', 'services', 'prevention', 'lab'];

export const RESOURCES = {
  events: {
    table: 'events',
    label: 'Actualités',
    fields: {
      title_fr: { type: 'text', required: true },
      title_en: { type: 'text', required: true },
      description_fr: { type: 'longtext', required: true },
      description_en: { type: 'longtext', required: true },
      label_fr: { type: 'text' },
      label_en: { type: 'text' },
      event_date: { type: 'date' },
      image_url: { type: 'media', required: true },
      link_url: { type: 'link' },
      published: { type: 'bool', default: 1 },
    },
    title: (row) => row.title_fr,
  },
  team: {
    table: 'team',
    label: 'Équipe',
    fields: {
      name: { type: 'text', required: true },
      role_fr: { type: 'text', required: true },
      role_en: { type: 'text', required: true },
      bio_fr: { type: 'longtext' },
      bio_en: { type: 'longtext' },
      department: { type: 'ref', resource: 'departments', required: true },
      phone: { type: 'phone' },
      photo_url: { type: 'media' },
      published: { type: 'bool', default: 1 },
    },
    title: (row) => row.name,
  },
  departments: {
    table: 'departments',
    label: 'Services de l’équipe',
    slugFrom: 'label_fr',
    fields: {
      label_fr: { type: 'text', required: true },
      label_en: { type: 'text', required: true },
      published: { type: 'bool', default: 1 },
    },
    usedBy: { table: 'team', column: 'department', message: 'Ce service contient encore des membres de l’équipe. Changez-les de service avant de le supprimer.' },
    title: (row) => row.label_fr,
  },
  gallery: {
    table: 'gallery',
    label: 'Galerie',
    fields: {
      title_fr: { type: 'text', required: true },
      title_en: { type: 'text', required: true },
      description_fr: { type: 'longtext' },
      description_en: { type: 'longtext' },
      type: { type: 'enum', values: ['image', 'video'], required: true, default: 'image' },
      category: { type: 'enum', values: GALLERY_CATEGORIES, required: true, default: 'clinic' },
      image_url: { type: 'media' },
      video_url: { type: 'media' },
      poster_url: { type: 'media' },
      featured: { type: 'bool', default: 0 },
      published: { type: 'bool', default: 1 },
    },
    check(record, existing) {
      const merged = { ...existing, ...record };
      if (merged.type === 'image' && !merged.image_url) return 'Ajoutez une photo.';
      if (merged.type === 'video' && !merged.video_url && !merged.video_id) return 'Ajoutez une vidéo (fichier ou lien YouTube).';
      return null;
    },
    title: (row) => row.title_fr,
  },
  sites: {
    table: 'sites',
    label: 'Sites',
    fields: {
      title_fr: { type: 'text', required: true },
      title_en: { type: 'text', required: true },
      name_fr: { type: 'text', required: true },
      name_en: { type: 'text', required: true },
      address_fr: { type: 'text', required: true },
      address_en: { type: 'text', required: true },
      hours_fr: { type: 'text' },
      hours_en: { type: 'text' },
      note_fr: { type: 'text' },
      note_en: { type: 'text' },
      map_query: { type: 'text' },
      published: { type: 'bool', default: 1 },
    },
    usedBy: { table: 'phones', column: 'site_id', message: 'Ce site a encore des numéros. Supprimez ou déplacez ses numéros avant de le supprimer.' },
    title: (row) => row.title_fr,
  },
  phones: {
    table: 'phones',
    label: 'Téléphones',
    fields: {
      site_id: { type: 'ref', resource: 'sites', required: true },
      number: { type: 'phone', required: true },
      label_fr: { type: 'text' },
      label_en: { type: 'text' },
      whatsapp: { type: 'bool', default: 0 },
      in_footer: { type: 'bool', default: 0 },
      published: { type: 'bool', default: 1 },
    },
    title: (row) => row.number,
  },
  insurances: {
    table: 'insurances',
    label: 'Assurances',
    fields: {
      name: { type: 'text', required: true },
      logo_url: { type: 'media' },
      published: { type: 'bool', default: 1 },
    },
    title: (row) => row.name,
  },
};

// Settings the admin can change, with their type.
export const SETTINGS = {
  hero_eyebrow_fr: 'text', hero_eyebrow_en: 'text',
  hero_title_fr: 'text', hero_title_en: 'text',
  hero_body_fr: 'longtext', hero_body_en: 'longtext',
  hours_fr: 'text', hours_en: 'text',
  tagline_fr: 'text', tagline_en: 'text',
  direct_phone: 'phone',
  direct_label_fr: 'text', direct_label_en: 'text',
  direct_subtitle_fr: 'text', direct_subtitle_en: 'text',
  direct_note_fr: 'text', direct_note_en: 'text',
  facebook_url: 'url', tiktok_url: 'url', instagram_url: 'url', youtube_url: 'url',
};

const MAX = { text: 200, longtext: 4000, media: 600, link: 600, url: 600, phone: 40 };

// Returns { value } or { error }.
export function cleanValue(type, raw, def = {}) {
  if (type === 'bool') return { value: raw === true || raw === 1 || raw === '1' || raw === 'true' ? 1 : 0 };
  let value = raw === null || raw === undefined ? '' : String(raw).trim();
  if (MAX[type] && value.length > MAX[type]) return { error: `Texte trop long (maximum ${MAX[type]} caractères).` };
  if (value === '') return { value: type === 'date' ? null : '' };
  switch (type) {
    case 'date':
      return /^\d{4}-\d{2}-\d{2}$/.test(value) ? { value } : { error: 'Date invalide.' };
    case 'media':
      // Files from the site (/...), uploads (/media/...) or https links (Cloudinary, YouTube...).
      return value.startsWith('/') || /^https:\/\/[^\s]+$/i.test(value) ? { value } : { error: 'Le lien doit commencer par / ou https://' };
    case 'link':
      return value.startsWith('/') || /^https:\/\/[^\s]+$/i.test(value) ? { value } : { error: 'Le lien doit commencer par / (page du site) ou https://' };
    case 'url':
      return /^https:\/\/[^\s]+$/i.test(value) ? { value } : { error: 'Le lien doit commencer par https://' };
    case 'phone': {
      const digits = value.replace(/[^\d]/g, '');
      if (digits.length < 8 || digits.length > 15) return { error: 'Numéro de téléphone invalide.' };
      return { value };
    }
    case 'enum':
      return def.values.includes(value) ? { value } : { error: 'Valeur non autorisée.' };
    default:
      return { value };
  }
}

// partial = true for updates: only the fields sent are checked and written.
export async function validateRecord(db, resource, input, { partial = false } = {}) {
  const errors = {};
  const record = {};
  for (const [name, def] of Object.entries(resource.fields)) {
    const present = Object.prototype.hasOwnProperty.call(input, name);
    if (!present) {
      if (partial) continue;
      if (def.default !== undefined) { record[name] = def.default; continue; }
    }
    const { value, error } = cleanValue(def.type, input[name], def);
    if (error) { errors[name] = error; continue; }
    if (def.required && (value === '' || value === null)) { errors[name] = 'Ce champ est obligatoire.'; continue; }
    if (def.type === 'ref' && value) {
      const target = RESOURCES[def.resource];
      const found = await db.prepare(`SELECT id FROM ${target.table} WHERE id = ?`).bind(value).first();
      if (!found) { errors[name] = 'Élément introuvable.'; continue; }
    }
    record[name] = value;
  }
  return { record, errors };
}

export function slugify(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export function mediaFields(resource) {
  return Object.entries(resource.fields).filter(([, def]) => def.type === 'media').map(([name]) => name);
}
