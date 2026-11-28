// Admin accounts, password change and the history of changes.

import React, { useEffect, useState } from 'react';
import { api } from './adminApi';
import { Icon, Spinner, timeAgo, useConfirm, useToast } from './ui';

const RESOURCE_NAMES = {
  events: 'l’actualité',
  team: 'le membre',
  departments: 'le service',
  gallery: 'l’élément de galerie',
  sites: 'le site',
  phones: 'le numéro',
  insurances: 'l’assurance',
  settings: 'les paramètres',
  users: 'le compte',
  media: 'le fichier',
};

const LIST_NAMES = {
  events: 'des actualités', team: 'de l’équipe', departments: 'des services', gallery: 'de la galerie',
  sites: 'des sites', phones: 'des numéros', insurances: 'des assurances',
};

export function describeActivity(entry) {
  const what = RESOURCE_NAMES[entry.resource] || entry.resource;
  const label = entry.record_label ? ` « ${entry.record_label} »` : '';
  switch (entry.action) {
    case 'create': return `a ajouté ${what}${label}`;
    case 'update': return entry.resource === 'settings' ? 'a modifié les paramètres du site' : `a modifié ${what}${label}`;
    case 'delete': return `a supprimé ${what}${label}`;
    case 'publish': return `a rendu visible ${what}${label}`;
    case 'unpublish': return `a caché ${what}${label}`;
    case 'reorder': return `a changé l’ordre ${LIST_NAMES[entry.resource] || ''}`;
    case 'upload': return `a envoyé un fichier${label}`;
    case 'login': return 's’est connecté(e)';
    case 'password': return 'a changé son mot de passe';
    default: return `${entry.action} ${what}${label}`;
  }
}

export function ActivityPage() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api.activity().then(setItems).catch((loadError) => setError(loadError.message));
  }, []);
  return (
    <section className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Historique</h1>
          <p>Les 80 dernières actions faites dans l’administration.</p>
        </div>
      </header>
      {error && <div className="adm-alert is-error">{error}</div>}
      {!items && !error && <Spinner />}
      {items && (
        <ul className="adm-activity adm-card">
          {items.map((entry) => (
            <li key={entry.id}>
              <span className="adm-activity-who">{entry.user_email}</span> {describeActivity(entry)}
              <time>{timeAgo(entry.created_at)}</time>
            </li>
          ))}
          {!items.length && <li>Aucune action pour le moment.</li>}
        </ul>
      )}
    </section>
  );
}

function PasswordCard() {
  const toast = useToast();
  const [values, setValues] = useState({ current: '', next: '', repeat: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (values.next !== values.repeat) {
      setErrors({ repeat: 'Les deux mots de passe sont différents.' });
      return;
    }
    setSaving(true);
    try {
      await api.changePassword(values.current, values.next);
      setValues({ current: '', next: '', repeat: '' });
      setErrors({});
      toast('Mot de passe changé. Vos autres appareils sont déconnectés.');
    } catch (error) {
      setErrors({ current: error.fields?.current_password, next: error.fields?.new_password });
      toast(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  const input = (name, label, autoComplete) => (
    <label className="adm-field">
      <span className="adm-label">{label}</span>
      <input
        className={`adm-input ${errors[name] ? 'has-error' : ''}`}
        type="password"
        autoComplete={autoComplete}
        value={values[name]}
        onChange={(event) => setValues((current) => ({ ...current, [name]: event.target.value }))}
        required
      />
      {errors[name] && <span className="adm-field-error">{errors[name]}</span>}
    </label>
  );

  return (
    <form className="adm-card adm-form" onSubmit={submit}>
      <h2>Changer mon mot de passe</h2>
      {input('current', 'Mot de passe actuel', 'current-password')}
      {input('next', 'Nouveau mot de passe (10 caractères minimum, lettres et chiffres)', 'new-password')}
      {input('repeat', 'Répéter le nouveau mot de passe', 'new-password')}
      <div>
        <button type="submit" className="adm-btn is-primary" disabled={saving}>{saving ? 'Enregistrement…' : 'Changer le mot de passe'}</button>
      </div>
    </form>
  );
}

function NewUserCard({ onCreated }) {
  const toast = useToast();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await api.createUser(values);
      setValues({ name: '', email: '', password: '' });
      setErrors({});
      toast('Compte créé. Donnez le mot de passe à la personne en privé.');
      onCreated();
    } catch (error) {
      setErrors(error.fields || {});
      toast(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  const input = (name, label, type = 'text') => (
    <label className="adm-field">
      <span className="adm-label">{label}</span>
      <input
        className={`adm-input ${errors[name] ? 'has-error' : ''}`}
        type={type}
        autoComplete="off"
        value={values[name]}
        onChange={(event) => setValues((current) => ({ ...current, [name]: event.target.value }))}
        required
      />
      {errors[name] && <span className="adm-field-error">{errors[name]}</span>}
    </label>
  );

  return (
    <form className="adm-card adm-form" onSubmit={submit}>
      <h2>Ajouter un administrateur</h2>
      {input('name', 'Nom')}
      {input('email', 'E-mail', 'email')}
      {input('password', 'Mot de passe provisoire', 'text')}
      <div>
        <button type="submit" className="adm-btn is-primary" disabled={saving}>{saving ? 'Création…' : 'Créer le compte'}</button>
      </div>
    </form>
  );
}

export function UsersPage({ me }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [users, setUsers] = useState(null);
  const load = () => api.users().then(setUsers).catch((error) => toast(error.message, 'error'));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function remove(user) {
    if (!(await confirm({ title: `Supprimer le compte de ${user.name} ?`, message: 'Cette personne ne pourra plus se connecter.', confirmLabel: 'Supprimer', danger: true }))) return;
    try {
      await api.removeUser(user.id);
      toast('Compte supprimé.');
      load();
    } catch (error) {
      toast(error.message, 'error');
    }
  }

  return (
    <section className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Comptes et sécurité</h1>
          <p>Les personnes qui peuvent modifier le site.</p>
        </div>
      </header>
      <div className="adm-card">
        <h2>Administrateurs</h2>
        {!users && <Spinner />}
        {users && (
          <ul className="adm-users">
            {users.map((user) => (
              <li key={user.id}>
                <span className="adm-avatar">{user.name.slice(0, 1).toUpperCase()}</span>
                <div>
                  <strong>{user.name}{user.id === me.id ? ' (vous)' : ''}</strong>
                  <small>{user.email} · {user.last_login_at ? `dernière connexion ${timeAgo(user.last_login_at)}` : 'jamais connecté'}</small>
                </div>
                {user.id !== me.id && (
                  <button type="button" className="adm-icon-btn is-danger" onClick={() => remove(user)} aria-label="Supprimer ce compte">
                    <Icon name="trash" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="adm-two-cols">
        <PasswordCard />
        <NewUserCard onCreated={load} />
      </div>
    </section>
  );
}
