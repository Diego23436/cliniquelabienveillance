// The content the site shows when /api/site cannot be reached
// (local "npm run dev" without Cloudflare, or a network error).
// Same shape as the API answer, built from the static content files.

import { directContact, mainSiteContact, secondSiteContact, clinicLocations } from './clinicContacts';
import { events } from '../components/Announcements/announcements.content';
import { mediaItems } from '../pages/Galerie/galerie.content';
import { content as teamContent, departments } from '../pages/APropos/Equipe/equipe.content';

const slug = (text) => String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function sitePhones(siteId, phones, labels) {
  return phones.map((phone, index) => ({
    id: `${siteId}-${index}`,
    site_id: siteId,
    number: phone.display,
    label_fr: labels?.[index]?.fr ?? 'Téléphone',
    label_en: labels?.[index]?.en ?? 'Phone',
    whatsapp: 0,
    in_footer: siteId === 'main-site' ? 1 : 0,
  }));
}

const sites = [
  {
    id: 'main-site',
    title_fr: mainSiteContact.title.fr,
    title_en: mainSiteContact.title.en,
    name_fr: clinicLocations.fr[0].name,
    name_en: clinicLocations.en[0].name,
    address_fr: clinicLocations.fr[0].address,
    address_en: clinicLocations.en[0].address,
    hours_fr: clinicLocations.fr[0].hours,
    hours_en: clinicLocations.en[0].hours,
    note_fr: 'Les contacts historiques du site principal, avec la ligne directe.',
    note_en: 'The main site’s historical contacts, plus the direct line.',
    map_query: 'Ancienne gare routière, Dakar, Douala',
    phones: sitePhones('main-site', mainSiteContact.phones, [{ fr: 'Urgences', en: 'Emergency' }, { fr: 'Téléphone', en: 'Phone' }]),
  },
  {
    id: 'second-site',
    title_fr: secondSiteContact.title.fr,
    title_en: secondSiteContact.title.en,
    name_fr: clinicLocations.fr[1].name,
    name_en: clinicLocations.en[1].name,
    address_fr: clinicLocations.fr[1].address,
    address_en: clinicLocations.en[1].address,
    hours_fr: clinicLocations.fr[1].hours,
    hours_en: clinicLocations.en[1].hours,
    note_fr: 'Les deux lignes du centre de santé de Yassa.',
    note_en: 'The two lines for the Yassa health center.',
    map_query: 'Yassa, centre de sante la bienveillance',
    phones: sitePhones('second-site', secondSiteContact.phones),
  },
];

export const FALLBACK_SITE = {
  configured: false,
  version: 'static',
  settings: {
    hero_eyebrow_fr: 'Centre de Santé Communautaire — Douala',
    hero_eyebrow_en: 'Community Health Center — Douala',
    hero_title_fr: 'Votre santé, notre bienveillance.',
    hero_title_en: 'Your health, our care.',
    hero_body_fr: 'La Clinique La Bienveillance accueille les patients 24h/24 et 7j/7, avec des soins attentifs, une équipe qualifiée et deux sites à Douala pour rester proche de vous.',
    hero_body_en: 'Clinique La Bienveillance welcomes patients 24/7, with attentive care, a qualified team, and two locations in Douala to stay close to you.',
    hours_fr: 'Ouvert 24h/24, 7j/7',
    hours_en: 'Open 24 hours, every day',
    tagline_fr: 'Votre santé, notre priorité — 24h/24.',
    tagline_en: 'Your health, our priority — 24/7.',
    direct_phone: directContact.display,
    direct_label_fr: directContact.label.fr,
    direct_label_en: directContact.label.en,
    direct_subtitle_fr: 'WhatsApp et appels rapides',
    direct_subtitle_en: 'WhatsApp and quick calls',
    direct_note_fr: 'Contact direct pour les demandes rapides.',
    direct_note_en: 'Direct contact for urgent requests.',
    facebook_url: 'https://www.facebook.com/profile.php?id=61557558487217&mibextid=wwXIfr',
    tiktok_url: 'https://www.tiktok.com/@clinique.bienveillance?_r=1&_t=ZS-98nQW4FMtpB',
    instagram_url: '',
    youtube_url: '',
  },
  sites,
  phones: sites.flatMap((site) => site.phones),
  events: events.map((event) => ({
    id: event.id,
    title_fr: event.fr.title,
    title_en: event.en.title,
    description_fr: event.fr.description,
    description_en: event.en.description,
    label_fr: event.label.fr,
    label_en: event.label.en,
    event_date: event.date || null,
    image_url: event.image,
    link_url: null,
  })),
  departments: departments.map((dept) => ({ id: dept.id, label_fr: dept.fr, label_en: dept.en })),
  team: teamContent.fr.members.map((member, index) => ({
    id: slug(member.name),
    name: member.name.trim(),
    role_fr: member.role,
    role_en: teamContent.en.members[index].role,
    bio_fr: member.bio,
    bio_en: teamContent.en.members[index].bio,
    department: member.dept,
    phone: member.whatsappLink ? `+${member.whatsappLink.replace(/\D/g, '')}` : '',
    photo_url: member.photo,
  })),
  gallery: mediaItems.map((item) => ({
    id: item.id,
    title_fr: item.fr.title,
    title_en: item.en.title,
    description_fr: item.fr.description,
    description_en: item.en.description,
    type: item.type === 'video' ? 'video' : 'image',
    category: item.category,
    image_url: item.type === 'video' ? null : item.src,
    video_url: item.type === 'video' ? item.src : null,
    video_id: null,
    poster_url: item.poster ?? null,
    featured: item.featured ? 1 : 0,
  })),
  insurances: [
    { id: 'royal-onyx', name: 'Royal Onyx Assurance', logo_url: '/insurances/royal-onyx.png' },
    { id: 'activa', name: 'Activa Assurance', logo_url: '/insurances/activa-assurance.png' },
    { id: 'saham-allianz', name: 'Saham/Allianz Assurance', logo_url: '/insurances/saham-allianz.png' },
    { id: 'generalia', name: 'Generalia Assurance', logo_url: '/insurances/generalia-assurance.png' },
  ],
};
