import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/LanguageContext';
import { phoneParts, pick, setting, useSiteData } from '../../lib/siteData';
import './Footer.css';

const SOCIAL_ICONS = {
  facebook: <path d="M22 12a10 10 0 1 0-11.5 9.9v-7h-2v-2.9h2V9.7c0-2 1.2-3.1 3-3.1.9 0 1.8.2 1.8.2v2h-1c-1 0-1.3.6-1.3 1.2v1.4h2.2l-.4 2.9h-1.8v7A10 10 0 0 0 22 12Z" fill="currentColor" />,
  tiktok: <path d="M16.2 3.2h2.2c0 2.8 2.1 5.1 4.9 5.4v2.1a7 7 0 0 1-7.1-7.5Zm-5.7 1.1h2.4v10.4a4.8 4.8 0 1 1-2.4-4.1V4.3Zm-3 5.6a2.4 2.4 0 1 0 2.4 2.4 2.4 2.4 0 0 0-2.4-2.4Z" fill="currentColor" />,
  instagram: <path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.3-3.4a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2Z" fill="currentColor" />,
  youtube: <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8ZM10 15.1V8.9l5.2 3.1L10 15.1Z" fill="currentColor" />,
};

const SOCIAL_NAMES = { facebook: 'Facebook', tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube' };

export default function Footer() {
  const { t, lang } = useLanguage();
  const data = useSiteData();
  const year = new Date().getFullYear();

  const sites = data.sites || [];
  const footerPhones = sites.flatMap((site) => (site.phones || []).filter((phone) => Number(phone.in_footer) === 1));
  const socialLinks = Object.keys(SOCIAL_ICONS)
    .map((key) => ({ key, url: setting(data, `${key}_url`) }))
    .filter((item) => item.url);
  const insurances = data.insurances || [];

  return (
    <footer className="footer">
      <div className="footer-inner container">
        <div className="footer-col footer-brand">
          <img src="/logo.png" alt="Clinique La Bienveillance" />
          <p>{setting(data, 'tagline', lang) || t('footer.tagline')}</p>
        </div>

        <div className="footer-col">
          <h4>{t('footer.quicklinks')}</h4>
          <Link to="/">{t('nav.home')}</Link>
          <Link to="/a-propos/clinique">{t('nav.about.clinic')}</Link>
          <Link to="/services">{t('nav.services')}</Link>
          <Link to="/contact/rendez-vous">{t('nav.contact.booking')}</Link>
        </div>

        <div className="footer-col">
          <h4>{t('footer.contact')}</h4>
          {sites.map((site) => (
            <p key={site.id}>
              <strong>{pick(site, 'title', lang)}</strong>
              {pick(site, 'address', lang)}
            </p>
          ))}
          {footerPhones.map((phone) => {
            const parts = phoneParts(phone.number);
            const label = pick(phone, 'label', lang);
            return (
              <p key={phone.id}>
                {label && <strong>{label}</strong>}
                <a href={`tel:${parts.tel}`}>{parts.display}</a>
              </p>
            );
          })}
        </div>

        <div className="footer-col">
          <h4>{t('footer.hours')}</h4>
          <p>{setting(data, 'hours', lang) || t('footer.hours.value')}</p>
        </div>

        <div className="footer-col footer-insurances">
          {insurances.length > 0 && (
            <>
              <h4>{t('footer.insurances')}</h4>
              <div className="footer-insurance-logos">
                {insurances.map((item) =>
                  item.logo_url ? (
                    <img key={item.id} className="footer-insurance-logo" src={item.logo_url} alt={item.name} loading="lazy" />
                  ) : null
                )}
              </div>
            </>
          )}
          {socialLinks.length > 0 && (
            <>
              <h4>{t('footer.followUs')}</h4>
              <div className="footer-social">
                {socialLinks.map((item) => (
                  <a
                    key={item.key}
                    className="footer-social-link"
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={SOCIAL_NAMES[item.key]}
                  >
                    <svg viewBox="0 0 24 24" className="footer-social-icon" aria-hidden="true">{SOCIAL_ICONS[item.key]}</svg>
                  </a>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="footer-bottom container">
        <span>© {year} Clinique La Bienveillance. {t('footer.rights')}</span>
        <a
          className="footer-credit"
          href="https://nkforlan.tech"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t('footer.credit')}
        </a>
      </div>
    </footer>
  );
}
