// What each admin section shows and edits.
// Field types: text, textarea, date, phone, link, select, radio, toggle, image, video.
// "pair: true" means one French field and one English field side by side (name_fr / name_en).

export const GALLERY_CATEGORIES = [
  { value: 'clinic', label: 'Clinique' },
  { value: 'services', label: 'Services' },
  { value: 'prevention', label: 'Prévention' },
  { value: 'lab', label: 'Laboratoire' },
];

export const SECTIONS = {
  events: {
    path: 'actualites',
    label: 'Actualités',
    singular: 'actualité',
    addLabel: 'Ajouter une actualité',
    addedMessage: 'Actualité ajoutée. Le site est à jour.',
    where: 'Page d’accueil — carrousel « Actualités de la clinique ». La première de la liste s’affiche en premier.',
    emptyHint: 'Aucune actualité : le carrousel est caché sur le site.',
    title: (row) => row.title_fr,
    subtitle: (row) => [row.label_fr, row.event_date].filter(Boolean).join(' · '),
    image: (row) => row.image_url,
    fields: [
      { name: 'image_url', type: 'image', label: 'Photo', required: true, help: 'Format paysage conseillé.' },
      { name: 'title', pair: true, label: 'Titre', required: true },
      { name: 'description', pair: true, type: 'textarea', label: 'Texte', required: true },
      { name: 'label', pair: true, label: 'Petit badge sur la photo', placeholder: { fr: 'Visite officielle', en: 'Official visit' } },
      { name: 'event_date', type: 'date', label: 'Date (facultatif)' },
      { name: 'link_url', type: 'link', label: 'Lien du bouton « En savoir plus » (facultatif)', help: 'Une page du site, par exemple /services, ou un lien https://… Laissez vide pour cacher le bouton.' },
      { name: 'published', type: 'toggle', label: 'Visible sur le site' },
    ],
  },
  team: {
    path: 'equipe',
    label: 'Équipe',
    singular: 'membre',
    addLabel: 'Ajouter un membre',
    addedMessage: 'Membre ajouté. Le site est à jour.',
    where: 'À propos › Notre équipe.',
    emptyHint: 'Aucun membre visible.',
    title: (row) => row.name,
    subtitle: (row, lookups) => [row.role_fr, lookups.departments?.[row.department]].filter(Boolean).join(' · '),
    image: (row) => row.photo_url,
    round: true,
    needs: ['departments'],
    fields: [
      { name: 'photo_url', type: 'image', label: 'Photo', help: 'Photo carrée ou portrait. Sans photo, le site affiche les initiales.' },
      { name: 'name', label: 'Nom complet', required: true },
      { name: 'role', pair: true, label: 'Fonction', required: true, placeholder: { fr: 'Médecin Généraliste', en: 'General Practitioner' } },
      { name: 'department', type: 'select', label: 'Service', required: true, options: 'departments', manageLink: { to: '/admin/services', label: 'Gérer la liste des services' } },
      { name: 'bio', pair: true, type: 'textarea', label: 'Courte présentation' },
      { name: 'phone', type: 'phone', label: 'Numéro WhatsApp (facultatif)', help: 'Affiche un bouton WhatsApp sur la fiche. Exemple : +237 677 60 90 56' },
      { name: 'published', type: 'toggle', label: 'Visible sur le site' },
    ],
  },
  departments: {
    path: 'services',
    label: 'Services de l’équipe',
    singular: 'service',
    addLabel: 'Ajouter un service',
    addedMessage: 'Service ajouté. Le site est à jour.',
    where: 'Filtres de la page « Notre équipe ». Chaque membre appartient à un service.',
    title: (row) => row.label_fr,
    subtitle: (row) => row.label_en,
    fields: [
      { name: 'label', pair: true, label: 'Nom du service', required: true },
      { name: 'published', type: 'toggle', label: 'Visible sur le site' },
    ],
  },
  gallery: {
    path: 'galerie',
    label: 'Galerie',
    singular: 'élément',
    addLabel: 'Ajouter une photo ou une vidéo',
    addedMessage: 'Ajouté à la galerie. Le site est à jour.',
    where: 'Témoignages & Galerie › Galerie photo / vidéo.',
    title: (row) => row.title_fr,
    subtitle: (row) => [row.type === 'video' ? 'Vidéo' : 'Photo', GALLERY_CATEGORIES.find((c) => c.value === row.category)?.label, Number(row.featured) ? 'Mis en avant' : ''].filter(Boolean).join(' · '),
    image: (row) => (row.type === 'video' ? row.poster_url : row.image_url),
    defaults: { type: 'image', category: 'clinic', featured: 0 },
    fields: [
      { name: 'type', type: 'radio', label: 'Type', required: true, options: [{ value: 'image', label: 'Photo' }, { value: 'video', label: 'Vidéo' }] },
      { name: 'image_url', type: 'image', label: 'Photo', when: (v) => v.type === 'image' },
      { name: 'video_url', type: 'video', label: 'Vidéo', when: (v) => v.type === 'video', help: 'Envoyez un fichier MP4 (50 Mo maximum) ou collez un lien YouTube. Pour une longue vidéo, YouTube est plus simple.' },
      { name: 'poster_url', type: 'image', label: 'Image d’aperçu de la vidéo', when: (v) => v.type === 'video', help: 'Facultatif pour YouTube (l’aperçu est pris automatiquement).' },
      { name: 'title', pair: true, label: 'Titre', required: true },
      { name: 'description', pair: true, type: 'textarea', label: 'Description' },
      { name: 'category', type: 'select', label: 'Catégorie (filtre de la galerie)', required: true, options: GALLERY_CATEGORIES },
      { name: 'featured', type: 'toggle', label: 'Mettre en avant (grand format en haut de la galerie)', help: 'Un seul élément peut être mis en avant.' },
      { name: 'published', type: 'toggle', label: 'Visible sur le site' },
    ],
  },
  insurances: {
    path: 'assurances',
    label: 'Assurances',
    singular: 'assurance',
    addLabel: 'Ajouter une assurance',
    addedMessage: 'Assurance ajoutée. Le site est à jour.',
    where: 'Pied de page et page « Notre clinique ».',
    title: (row) => row.name,
    image: (row) => row.logo_url,
    contain: true,
    fields: [
      { name: 'logo_url', type: 'image', label: 'Logo', help: 'PNG avec fond transparent de préférence.' },
      { name: 'name', label: 'Nom de l’assurance', required: true },
      { name: 'published', type: 'toggle', label: 'Visible sur le site' },
    ],
  },
  sites: {
    label: 'Sites',
    singular: 'site',
    addLabel: 'Ajouter un site',
    addedMessage: 'Site ajouté. Le site est à jour.',
    title: (row) => row.title_fr,
    fields: [
      { name: 'title', pair: true, label: 'Nom court (bandeau de l’accueil, pied de page)', required: true },
      { name: 'name', pair: true, label: 'Nom complet (cartes « Nos coordonnées »)', required: true },
      { name: 'address', pair: true, label: 'Adresse', required: true },
      { name: 'hours', pair: true, label: 'Horaires de ce site', placeholder: { fr: 'Ouvert 24h/24, 7j/7', en: 'Open 24 hours, every day' } },
      { name: 'note', pair: true, label: 'Petite note (bandeau de l’accueil)' },
      { name: 'map_query', label: 'Recherche Google Maps', help: 'Le texte tapé dans Google Maps pour trouver ce site. Vide = pas de carte.' },
      { name: 'published', type: 'toggle', label: 'Visible sur le site' },
    ],
  },
  phones: {
    label: 'Téléphones',
    singular: 'numéro',
    addLabel: 'Ajouter un numéro',
    addedMessage: 'Numéro ajouté. Le site est à jour.',
    title: (row) => row.number,
    needs: ['sites'],
    fields: [
      { name: 'number', type: 'phone', label: 'Numéro', required: true, placeholder: '+237 6XX XX XX XX' },
      { name: 'site_id', type: 'select', label: 'Site', required: true, options: 'sites' },
      { name: 'label', pair: true, label: 'Étiquette (pied de page)', placeholder: { fr: 'Urgences', en: 'Emergency' } },
      { name: 'in_footer', type: 'toggle', label: 'Afficher dans le pied de page' },
      { name: 'whatsapp', type: 'toggle', label: 'Ce numéro a WhatsApp' },
      { name: 'published', type: 'toggle', label: 'Visible sur le site' },
    ],
  },
};

// Flat list of database columns for a section (pairs become _fr and _en).
export function columnsOf(section) {
  return section.fields.flatMap((field) => (field.pair ? [`${field.name}_fr`, `${field.name}_en`] : [field.name]));
}

export function emptyValues(section) {
  const values = {};
  for (const field of section.fields) {
    if (field.pair) {
      values[`${field.name}_fr`] = '';
      values[`${field.name}_en`] = '';
    } else {
      values[field.name] = field.type === 'toggle' ? (field.name === 'published' ? 1 : 0) : '';
    }
  }
  return { ...values, ...(section.defaults || {}) };
}

export const SETTINGS_GROUPS = [
  {
    title: 'Page d’accueil',
    help: 'Le grand texte en haut de la page d’accueil.',
    fields: [
      { name: 'hero_eyebrow', pair: true, label: 'Petite ligne au-dessus du titre' },
      { name: 'hero_title', pair: true, label: 'Titre principal' },
      { name: 'hero_body', pair: true, type: 'textarea', label: 'Texte sous le titre' },
    ],
  },
  {
    title: 'Horaires et slogan',
    help: 'Affichés dans le pied de page de toutes les pages.',
    fields: [
      { name: 'hours', pair: true, label: 'Horaires' },
      { name: 'tagline', pair: true, label: 'Slogan sous le logo' },
    ],
  },
  {
    title: 'Ligne directe (rendez-vous)',
    help: 'Le formulaire « Prendre rendez-vous » envoie le message WhatsApp à ce numéro. Il est aussi affiché sur la FAQ et sur l’accueil.',
    fields: [
      { name: 'direct_phone', type: 'phone', label: 'Numéro WhatsApp des rendez-vous' },
      { name: 'direct_label', pair: true, label: 'Titre du bloc' },
      { name: 'direct_subtitle', pair: true, label: 'Sous-titre' },
      { name: 'direct_note', pair: true, label: 'Petite note' },
    ],
  },
  {
    title: 'Réseaux sociaux',
    help: 'Laissez vide pour cacher une icône.',
    fields: [
      { name: 'facebook_url', type: 'link', label: 'Facebook', placeholder: 'https://www.facebook.com/…' },
      { name: 'tiktok_url', type: 'link', label: 'TikTok', placeholder: 'https://www.tiktok.com/@…' },
      { name: 'instagram_url', type: 'link', label: 'Instagram', placeholder: 'https://www.instagram.com/…' },
      { name: 'youtube_url', type: 'link', label: 'YouTube', placeholder: 'https://www.youtube.com/@…' },
    ],
  },
];
