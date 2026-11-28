// Entry point of the admin panel (/admin/*): login screen, menu and pages.

import React, { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { api, setUnauthorizedHandler } from './adminApi';
import ResourcePage from './ResourcePage';
import ContactsPage from './ContactsPage';
import SettingsPage from './SettingsPage';
import { ActivityPage, UsersPage, describeActivity } from './AccountPages';
import { ConfirmProvider, Icon, Spinner, ToastProvider, timeAgo } from './ui';
import './admin.css';

const MENU = [
  { to: '/admin', label: 'Tableau de bord', icon: 'home', end: true },
  { to: '/admin/actualites', label: 'Actualités', icon: 'news' },
  { to: '/admin/equipe', label: 'Équipe', icon: 'team' },
  { to: '/admin/services', label: 'Services de l’équipe', icon: 'tag' },
  { to: '/admin/galerie', label: 'Galerie', icon: 'image' },
  { to: '/admin/contacts', label: 'Sites et téléphones', icon: 'phone' },
  { to: '/admin/assurances', label: 'Assurances', icon: 'shield' },
  { to: '/admin/parametres', label: 'Paramètres du site', icon: 'settings' },
  { to: '/admin/comptes', label: 'Comptes et sécurité', icon: 'users' },
  { to: '/admin/historique', label: 'Historique', icon: 'clock' },
];

function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { user } = await api.login(email, password);
      onLogin(user);
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="adm-login">
      <form className="adm-login-card" onSubmit={submit}>
        <img src="/logo.png" alt="Clinique La Bienveillance" />
        <h1>Administration du site</h1>
        <p>Connectez-vous pour modifier les informations du site.</p>
        <label className="adm-field">
          <span className="adm-label">E-mail</span>
          <input className="adm-input" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required autoFocus />
        </label>
        <label className="adm-field">
          <span className="adm-label">Mot de passe</span>
          <span className="adm-password">
            <input
              className="adm-input"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button type="button" className="adm-icon-btn" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Cacher le mot de passe' : 'Afficher le mot de passe'}>
              <Icon name={showPassword ? 'eyeOff' : 'eye'} />
            </button>
          </span>
        </label>
        {error && <div className="adm-alert is-error" role="alert">{error}</div>}
        <button type="submit" className="adm-btn is-primary is-wide" disabled={busy}>
          {busy ? 'Connexion…' : 'Se connecter'}
        </button>
        <a className="adm-back" href="/">← Retour au site</a>
      </form>
    </main>
  );
}

function Dashboard({ me }) {
  const [counts, setCounts] = useState(null);
  const [activity, setActivity] = useState(null);

  useEffect(() => {
    const names = ['events', 'team', 'gallery', 'insurances', 'sites'];
    Promise.all(names.map((name) => api.list(name).then((items) => [name, items])))
      .then((pairs) => setCounts(Object.fromEntries(pairs.map(([name, items]) => [name, { total: items.length, visible: items.filter((i) => Number(i.published)).length }]))))
      .catch(() => setCounts({}));
    api.activity().then((items) => setActivity(items.slice(0, 8))).catch(() => setActivity([]));
  }, []);

  const cards = [
    { key: 'events', title: 'Actualités', to: '/admin/actualites', icon: 'news', text: 'Les nouvelles du carrousel de l’accueil.' },
    { key: 'team', title: 'Équipe', to: '/admin/equipe', icon: 'team', text: 'Le personnel affiché sur « Notre équipe ».' },
    { key: 'gallery', title: 'Galerie', to: '/admin/galerie', icon: 'image', text: 'Photos et vidéos de la galerie.' },
    { key: 'sites', title: 'Sites et téléphones', to: '/admin/contacts', icon: 'phone', text: 'Adresses et numéros de téléphone.' },
    { key: 'insurances', title: 'Assurances', to: '/admin/assurances', icon: 'shield', text: 'Logos des assurances partenaires.' },
  ];

  return (
    <section className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Bonjour, {me.name}</h1>
          <p>Choisissez ce que vous voulez modifier. Chaque changement enregistré apparaît tout de suite sur le site.</p>
        </div>
        <a className="adm-btn" href="/" target="_blank" rel="noreferrer">
          <Icon name="external" />
          Voir le site
        </a>
      </header>

      <div className="adm-cards">
        {cards.map((card) => {
          const count = counts?.[card.key];
          return (
            <Link key={card.key} to={card.to} className="adm-stat">
              <span className="adm-stat-icon"><Icon name={card.icon} size={22} /></span>
              <strong>{card.title}</strong>
              <span className="adm-stat-count">{count ? `${count.visible} visible${count.visible > 1 ? 's' : ''} / ${count.total}` : '…'}</span>
              <small>{card.text}</small>
            </Link>
          );
        })}
        <Link to="/admin/parametres" className="adm-stat">
          <span className="adm-stat-icon"><Icon name="settings" size={22} /></span>
          <strong>Paramètres du site</strong>
          <span className="adm-stat-count">Textes, horaires, réseaux</span>
          <small>Titre de l’accueil, horaires, numéro des rendez-vous, Facebook…</small>
        </Link>
      </div>

      <div className="adm-card">
        <h2>Dernières modifications</h2>
        {!activity && <Spinner />}
        {activity && (
          <ul className="adm-activity">
            {activity.map((entry) => (
              <li key={entry.id}>
                <span className="adm-activity-who">{entry.user_email}</span> {describeActivity(entry)}
                <time>{timeAgo(entry.created_at)}</time>
              </li>
            ))}
            {!activity.length && <li>Aucune modification pour le moment.</li>}
          </ul>
        )}
        <Link className="adm-link-btn" to="/admin/historique">Voir tout l’historique</Link>
      </div>
    </section>
  );
}

function Shell({ me, onLogout, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className={`adm-shell ${menuOpen ? 'menu-open' : ''}`}>
      <aside className="adm-sidebar">
        <div className="adm-brand">
          <img src="/logo.png" alt="" />
          <div>
            <strong>La Bienveillance</strong>
            <small>Administration</small>
          </div>
          <button type="button" className="adm-icon-btn adm-menu-close" onClick={() => setMenuOpen(false)} aria-label="Fermer le menu">
            <Icon name="close" />
          </button>
        </div>
        <nav className="adm-nav" onClick={() => setMenuOpen(false)}>
          {MENU.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => (isActive ? 'is-active' : '')}>
              <Icon name={item.icon} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="adm-sidebar-foot">
          <a href="/" target="_blank" rel="noreferrer"><Icon name="external" />Voir le site</a>
          <button type="button" onClick={onLogout}><Icon name="logout" />Se déconnecter</button>
          <small>{me.email}</small>
        </div>
      </aside>
      <div className="adm-main">
        <header className="adm-topbar">
          <button type="button" className="adm-icon-btn" onClick={() => setMenuOpen((v) => !v)} aria-label="Menu">
            <Icon name={menuOpen ? 'close' : 'menu'} />
          </button>
          <strong>Administration</strong>
          <a className="adm-icon-btn" href="/" target="_blank" rel="noreferrer" aria-label="Voir le site"><Icon name="external" /></a>
        </header>
        <div className="adm-scrim" onClick={() => setMenuOpen(false)} />
        {children}
      </div>
    </div>
  );
}

export default function AdminApp() {
  const [me, setMe] = useState(undefined); // undefined = checking, null = logged out
  const [bootError, setBootError] = useState('');

  const check = useCallback(() => {
    setBootError('');
    api
      .me()
      .then((data) => setMe(data.user))
      .catch((error) => {
        if (error.status === 401) setMe(null);
        else {
          setBootError(error.message);
          setMe(null);
        }
      });
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => setMe(null));
    check();
  }, [check]);

  async function logout() {
    try {
      await api.logout();
    } finally {
      setMe(null);
    }
  }

  let content;
  if (me === undefined) content = <div className="adm-boot"><Spinner label="Vérification de la connexion…" /></div>;
  else if (!me)
    content = (
      <>
        {bootError && <div className="adm-alert is-error adm-boot-error">{bootError}</div>}
        <Login onLogin={setMe} />
      </>
    );
  else
    content = (
      <Shell me={me} onLogout={logout}>
        <Routes>
          <Route index element={<Dashboard me={me} />} />
          <Route path="actualites" element={<ResourcePage key="events" resource="events" />} />
          <Route path="equipe" element={<ResourcePage key="team" resource="team" />} />
          <Route path="services" element={<ResourcePage key="departments" resource="departments" />} />
          <Route path="galerie" element={<ResourcePage key="gallery" resource="gallery" />} />
          <Route path="assurances" element={<ResourcePage key="insurances" resource="insurances" />} />
          <Route path="contacts" element={<ContactsPage />} />
          <Route path="parametres" element={<SettingsPage />} />
          <Route path="comptes" element={<UsersPage me={me} />} />
          <Route path="historique" element={<ActivityPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </Shell>
    );

  return (
    <div className="adm-root">
      <ToastProvider>
        <ConfirmProvider>{content}</ConfirmProvider>
      </ToastProvider>
    </div>
  );
}
