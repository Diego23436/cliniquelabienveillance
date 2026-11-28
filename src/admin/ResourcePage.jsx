// A list of items (news, team, gallery...) with add / edit / delete / reorder / show-hide.

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './adminApi';
import { SECTIONS, columnsOf, emptyValues } from './schemas';
import { Field, checkRequired } from './fields';
import { Drawer, Icon, Spinner, Switch, useConfirm, useToast } from './ui';

// Lookups give select options and readable names (department id -> "Pharmacie").
export function useLookups(needs = []) {
  const [lookups, setLookups] = useState({});
  const key = needs.join(',');
  useEffect(() => {
    let active = true;
    Promise.all(needs.map((name) => api.list(name).then((items) => [name, items])))
      .then((pairs) => {
        if (!active) return;
        const next = {};
        for (const [name, items] of pairs) {
          next[`${name}Options`] = items.map((item) => ({ value: item.id, label: item.label_fr || item.title_fr || item.name || item.id }));
          next[name] = Object.fromEntries(next[`${name}Options`].map((option) => [option.value, option.label]));
        }
        setLookups(next);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return lookups;
}

export function useResource(resource) {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    return api.list(resource).then(setItems).catch((loadError) => setError(loadError.message));
  }, [resource]);

  useEffect(() => {
    setItems(null);
    load();
  }, [load]);

  async function togglePublished(item) {
    const next = Number(item.published) ? 0 : 1;
    setItems((current) => current.map((row) => (row.id === item.id ? { ...row, published: next } : row)));
    try {
      await api.update(resource, item.id, { published: next });
      toast(next ? 'Visible sur le site.' : 'Caché du site.');
    } catch (toggleError) {
      toast(toggleError.message, 'error');
      load();
    }
  }

  async function move(item, direction, scope = null) {
    const list = scope ? items.filter(scope) : items;
    const index = list.findIndex((row) => row.id === item.id);
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    const reordered = [...list];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    // Keep items outside the scope where they are, put the scoped ones in their new order.
    let cursor = 0;
    const full = scope ? items.map((row) => (scope(row) ? reordered[cursor++] : row)) : reordered;
    setItems(full);
    try {
      await api.reorder(resource, full.map((row) => row.id));
    } catch (moveError) {
      toast(moveError.message, 'error');
      load();
    }
  }

  return { items, setItems, error, load, togglePublished, move };
}

export function ItemForm({ resource, item, presets, onClose, onSaved, lookups }) {
  const section = SECTIONS[resource];
  const toast = useToast();
  const confirm = useConfirm();
  const initial = useMemo(() => {
    const base = { ...emptyValues(section), ...(presets || {}) };
    if (!item) return base;
    const values = { ...base };
    for (const column of columnsOf(section)) values[column] = item[column] ?? base[column];
    if (item.video_id) values.video_id = item.video_id;
    return values;
  }, [item, presets, section]);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);

  function setValue(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  const requestClose = useCallback(async () => {
    if (dirty && !(await confirm({ title: 'Quitter sans enregistrer ?', message: 'Vos changements seront perdus.', confirmLabel: 'Quitter', danger: true }))) return;
    onClose();
  }, [dirty, confirm, onClose]);

  async function save(event) {
    event?.preventDefault();
    if (uploading) return;
    const missing = checkRequired(section.fields, values);
    if (Object.keys(missing).length) {
      setErrors(missing);
      toast('Certains champs obligatoires sont vides.', 'error');
      return;
    }
    setSaving(true);
    const payload = {};
    for (const column of columnsOf(section)) payload[column] = values[column];
    try {
      const saved = item ? await api.update(resource, item.id, payload) : await api.create(resource, payload);
      toast(item ? 'Modifications enregistrées. Le site est à jour.' : section.addedMessage);
      onSaved(saved);
    } catch (saveError) {
      setErrors(saveError.fields || {});
      toast(saveError.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Drawer
      title={item ? `Modifier : ${section.title(item) || section.singular}` : section.addLabel}
      onClose={requestClose}
      footer={(
        <>
          <button type="button" className="adm-btn" onClick={requestClose}>Annuler</button>
          <button type="submit" form="adm-item-form" className="adm-btn is-primary" disabled={saving || uploading}>
            {uploading ? 'Envoi du fichier…' : saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </>
      )}
    >
      <form id="adm-item-form" className="adm-form" onSubmit={save} noValidate>
        {section.fields.map((field) => (
          <Field key={field.name} field={field} values={values} setValue={setValue} errors={errors} lookups={lookups} setBusy={setUploading} />
        ))}
      </form>
    </Drawer>
  );
}

export function ItemRow({ section, item, index, count, lookups, onEdit, onDelete, onToggle, onMove }) {
  const image = section.image?.(item);
  const hidden = !Number(item.published);
  return (
    <article className={`adm-row ${hidden ? 'is-hidden' : ''}`}>
      <div className="adm-row-order">
        <button type="button" className="adm-icon-btn" onClick={() => onMove(item, -1)} disabled={index === 0} aria-label="Monter">
          <Icon name="up" />
        </button>
        <button type="button" className="adm-icon-btn" onClick={() => onMove(item, 1)} disabled={index === count - 1} aria-label="Descendre">
          <Icon name="down" />
        </button>
      </div>
      {section.image && (
        <button type="button" className={`adm-thumb ${section.round ? 'is-round' : ''} ${section.contain ? 'is-contain' : ''}`} onClick={() => onEdit(item)} aria-label="Modifier">
          {image ? <img src={image} alt="" loading="lazy" /> : <Icon name={item.type === 'video' ? 'video' : 'image'} />}
        </button>
      )}
      <button type="button" className="adm-row-text" onClick={() => onEdit(item)}>
        <strong>
          {Number(item.featured) === 1 && <span className="adm-star"><Icon name="star" size={14} /></span>}
          {section.title(item) || 'Sans titre'}
        </strong>
        {section.subtitle && <small>{section.subtitle(item, lookups)}</small>}
      </button>
      <div className="adm-row-actions">
        <label className="adm-visible">
          <Switch checked={!hidden} onChange={() => onToggle(item)} label="Visible sur le site" />
          <span>{hidden ? 'Caché' : 'Visible'}</span>
        </label>
        <button type="button" className="adm-icon-btn" onClick={() => onEdit(item)} aria-label="Modifier">
          <Icon name="edit" />
        </button>
        <button type="button" className="adm-icon-btn is-danger" onClick={() => onDelete(item)} aria-label="Supprimer">
          <Icon name="trash" />
        </button>
      </div>
    </article>
  );
}

export default function ResourcePage({ resource }) {
  const section = SECTIONS[resource];
  const toast = useToast();
  const confirm = useConfirm();
  const lookups = useLookups(section.needs);
  const { items, setItems, error, load, togglePublished, move } = useResource(resource);
  const [editing, setEditing] = useState(null); // null | 'new' | item

  async function remove(item) {
    const ok = await confirm({
      title: `Supprimer « ${section.title(item) || section.singular} » ?`,
      message: 'Cette action est définitive. Pour le retirer du site sans le perdre, utilisez plutôt le bouton « Visible ».',
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.remove(resource, item.id);
      setItems((current) => current.filter((row) => row.id !== item.id));
      toast('Supprimé.');
    } catch (removeError) {
      toast(removeError.message, 'error');
    }
  }

  function onSaved(saved) {
    setEditing(null);
    if (saved?.featured === 1) load();
    else
      setItems((current) => {
        const exists = current.some((row) => row.id === saved.id);
        if (!exists) return resource === 'events' || resource === 'gallery' ? [saved, ...current] : [...current, saved];
        return current.map((row) => (row.id === saved.id ? saved : row));
      });
  }

  const visible = items?.filter((row) => Number(row.published)).length ?? 0;

  return (
    <section className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>{section.label}</h1>
          <p>{section.where}</p>
        </div>
        <button type="button" className="adm-btn is-primary" onClick={() => setEditing('new')}>
          <Icon name="plus" />
          {section.addLabel}
        </button>
      </header>

      {error && (
        <div className="adm-alert is-error">
          {error} <button type="button" className="adm-link-btn" onClick={load}>Réessayer</button>
        </div>
      )}
      {!items && !error && <Spinner />}
      {items && (
        <>
          <p className="adm-count">
            {items.length} au total · {visible} visible{visible > 1 ? 's' : ''} sur le site
            {items.length > 1 && ' · Utilisez les flèches pour changer l’ordre d’affichage.'}
          </p>
          {!items.length && (
            <div className="adm-empty">
              <p>{section.emptyHint || 'Rien pour le moment.'}</p>
              <button type="button" className="adm-btn is-primary" onClick={() => setEditing('new')}>
                <Icon name="plus" />
                {section.addLabel}
              </button>
            </div>
          )}
          <div className="adm-list">
            {items.map((item, index) => (
              <ItemRow
                key={item.id}
                section={section}
                item={item}
                index={index}
                count={items.length}
                lookups={lookups}
                onEdit={setEditing}
                onDelete={remove}
                onToggle={togglePublished}
                onMove={move}
              />
            ))}
          </div>
        </>
      )}

      {editing && (
        <ItemForm
          resource={resource}
          item={editing === 'new' ? null : editing}
          lookups={lookups}
          onClose={() => setEditing(null)}
          onSaved={onSaved}
        />
      )}
    </section>
  );
}
