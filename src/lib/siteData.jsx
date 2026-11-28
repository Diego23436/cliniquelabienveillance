// One place for all the content that the admin can change.
// The provider loads /api/site once per visit. While it loads, the site shows the
// last copy saved in this browser (or the built-in fallback on a first visit),
// so the page never flashes empty. An empty list from the API stays empty.

import React, { createContext, useContext, useEffect, useState } from 'react';
import { FALLBACK_SITE } from '../content/siteFallback';

const CACHE_KEY = 'clb-site-cache-v2';
const SiteDataContext = createContext(FALLBACK_SITE);

function readCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    return cached?.configured ? cached : null;
  } catch {
    return null;
  }
}

export function SiteDataProvider({ children }) {
  const [data, setData] = useState(() => readCache() ?? FALLBACK_SITE);

  useEffect(() => {
    let active = true;
    fetch('/api/site', { cache: 'no-cache', credentials: 'omit' })
      .then((response) => (response.ok ? response.json() : null))
      .then((fresh) => {
        if (!active || !fresh?.configured) return;
        setData(fresh);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(fresh));
        } catch {
          // Storage full or blocked: the site still works without the cache.
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return <SiteDataContext.Provider value={data}>{children}</SiteDataContext.Provider>;
}

export function useSiteData() {
  return useContext(SiteDataContext);
}

// ---------- Small helpers used by the pages ----------

export function pick(row, field, lang) {
  if (!row) return '';
  return row[`${field}_${lang}`] || row[`${field}_fr`] || '';
}

export function setting(data, key, lang) {
  const settings = data?.settings || {};
  return lang ? settings[`${key}_${lang}`] || settings[`${key}_fr`] || '' : settings[key] || '';
}

// "+237 670 10 34 04" -> { display, tel: "+237670103404", wa: "237670103404" }
export function phoneParts(number) {
  const display = String(number || '').trim();
  let digits = display.replace(/\D/g, '');
  if (digits.length === 9 && digits.startsWith('6')) digits = `237${digits}`; // local Cameroon mobile
  return { display, tel: `+${digits}`, wa: digits };
}

export function getDirectContact(data, lang) {
  const number = setting(data, 'direct_phone');
  if (!number) return null;
  return { ...phoneParts(number), label: setting(data, 'direct_label', lang) };
}

// Blocks used by the home page strip and the appointment page.
export function getContactGroups(data, lang) {
  const groups = (data?.sites || []).map((site) => {
    const phones = (site.phones || []).map((phone) => phoneParts(phone.number));
    return {
      id: site.id,
      title: pick(site, 'title', lang),
      subtitle: pick(site, 'address', lang),
      note: pick(site, 'note', lang),
      phones,
      href: phones[0] ? `tel:${phones[0].tel}` : null,
    };
  });
  const direct = getDirectContact(data, lang);
  if (direct) {
    groups.push({
      id: 'direct-contact',
      title: direct.label,
      subtitle: setting(data, 'direct_subtitle', lang),
      note: setting(data, 'direct_note', lang),
      phones: [direct],
      href: `tel:${direct.tel}`,
      isDirect: true,
    });
  }
  return groups;
}

export function mapLinks(query) {
  if (!query) return { mapEmbedUrl: null, mapUrl: null };
  const encoded = encodeURIComponent(query);
  return {
    mapEmbedUrl: `https://www.google.com/maps?q=${encoded}&output=embed`,
    mapUrl: `https://www.google.com/maps/search/?api=1&query=${encoded}`,
  };
}

export function getLocations(data, lang) {
  return (data?.sites || []).map((site, index) => ({
    id: site.id,
    kicker: index === 0 ? (lang === 'fr' ? 'Site principal' : 'Main site') : lang === 'fr' ? `Site ${index + 1}` : `Location ${index + 1}`,
    name: pick(site, 'name', lang),
    address: pick(site, 'address', lang),
    hours: pick(site, 'hours', lang) || setting(data, 'hours', lang),
    phones: (site.phones || []).map((phone) => phoneParts(phone.number)),
    mapTitle: lang === 'fr' ? `Carte Google Maps : ${pick(site, 'name', lang)}` : `Google Maps: ${pick(site, 'name', lang)}`,
    mapPendingTitle: lang === 'fr' ? 'Carte bientôt disponible' : 'Map coming soon',
    mapPendingBody: lang === 'fr' ? 'Appelez-nous pour être guidé jusqu’au site.' : 'Call us and we will guide you to the site.',
    ...mapLinks(site.map_query),
  }));
}

export function formatDate(value, lang) {
  if (!value) return '';
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

// Turns a YouTube link into its embed address, or returns null.
export function youtubeEmbed(url) {
  const match = String(url || '').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return match ? `https://www.youtube-nocookie.com/embed/${match[1]}` : null;
}
