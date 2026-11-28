import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/LanguageContext';
import { formatDate, pick, useSiteData } from '../../lib/siteData';
import './Announcements.css';

function localizeEvent(event, lang) {
  return {
    id: event.id,
    image: event.image_url,
    title: pick(event, 'title', lang),
    description: pick(event, 'description', lang),
    label: pick(event, 'label', lang) || (lang === 'fr' ? 'Actualité' : 'News'),
    date: formatDate(event.event_date, lang),
    link: event.link_url || '',
  };
}

function EventLink({ href, lang }) {
  if (!href) return null;
  const text = lang === 'fr' ? 'En savoir plus' : 'Learn more';
  const inner = (
    <>
      {text}
      <span aria-hidden="true">→</span>
    </>
  );
  if (href.startsWith('/')) return <Link to={href} className="announcement-link">{inner}</Link>;
  return <a href={href} className="announcement-link" target="_blank" rel="noreferrer">{inner}</a>;
}

export default function Announcements() {
  const { lang } = useLanguage();
  const data = useSiteData();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touchStart, setTouchStart] = useState(null);

  // An empty list means the clinic has no news to show: the section is hidden.
  const items = useMemo(() => (data.events || []).map((event) => localizeEvent(event, lang)), [data.events, lang]);

  useEffect(() => {
    if (paused || items.length < 2) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % items.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [items.length, paused]);

  useEffect(() => {
    if (activeIndex >= items.length) setActiveIndex(0);
  }, [activeIndex, items.length]);

  function move(direction) {
    setActiveIndex((current) => (current + direction + items.length) % items.length);
  }

  function handleTouchStart(event) {
    setTouchStart(event.touches[0].clientX);
  }

  function handleTouchEnd(event) {
    if (touchStart === null) return;
    const distance = event.changedTouches[0].clientX - touchStart;
    if (Math.abs(distance) > 45) move(distance < 0 ? 1 : -1);
    setTouchStart(null);
  }

  if (!items.length) return null;
  const active = items[activeIndex] ?? items[0];

  return (
    <section
      className="announcement-section"
      aria-labelledby="announcement-title"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="container">
        <div className="announcement-heading">
          <span className="eyebrow">{lang === 'fr' ? 'Actualités de la clinique' : 'Clinic updates'}</span>
          <h2 id="announcement-title">{lang === 'fr' ? 'Un moment important pour notre communauté' : 'An important moment for our community'}</h2>
          <p>{lang === 'fr' ? 'Suivez les visites, campagnes et événements qui font vivre la Clinique La Bienveillance.' : 'Follow the visits, campaigns, and events shaping Clinique La Bienveillance.'}</p>
        </div>

        <article className="announcement-card" key={active.id}>
          <div className="announcement-media">
            {active.image ? <img src={active.image} alt={active.title} /> : null}
            <span className="announcement-badge">{active.label}</span>
          </div>
          <div className="announcement-content">
            {active.date ? <span className="announcement-kicker">{active.date}</span> : null}
            <h3>{active.title}</h3>
            <p>{active.description}</p>
            <EventLink href={active.link} lang={lang} />
          </div>
        </article>

        {items.length > 1 && (
          <div className="announcement-controls" aria-label={lang === 'fr' ? 'Navigation des actualités' : 'Updates navigation'}>
            <button type="button" onClick={() => move(-1)} aria-label={lang === 'fr' ? 'Actualité précédente' : 'Previous update'}>←</button>
            <div className="announcement-dots">
              {items.map((item, index) => (
                <button
                  type="button"
                  key={item.id}
                  className={index === activeIndex ? 'is-active' : ''}
                  onClick={() => setActiveIndex(index)}
                  aria-label={`${lang === 'fr' ? 'Afficher' : 'Show'} ${index + 1}`}
                  aria-current={index === activeIndex ? 'true' : undefined}
                />
              ))}
            </div>
            <button type="button" onClick={() => move(1)} aria-label={lang === 'fr' ? 'Actualité suivante' : 'Next update'}>→</button>
          </div>
        )}
      </div>
    </section>
  );
}
