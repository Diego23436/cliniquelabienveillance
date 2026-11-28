// Sites and phone numbers, shown together: each site card lists its own numbers.

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './adminApi';
import { SECTIONS } from './schemas';
import { ItemForm, useResource } from './ResourcePage';
import { Icon, Spinner, Switch, useConfirm, useToast } from './ui';

export default function ContactsPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const sites = useResource('sites');
  const phones = useResource('phones');
  const [editing, setEditing] = useState(null); // { resource, item, presets }

  const siteOptions = (sites.items || []).map((site) => ({ value: site.id, label: site.title_fr }));
  const lookups = { sitesOptions: siteOptions, sites: Object.fromEntries(siteOptions.map((o) => [o.value, o.label])) };

  async function remove(resource, item) {
    const label = SECTIONS[resource].title(item);
    if (!(await confirm({ title: `Supprimer « ${label} » ?`, message: 'Cette action est définitive.', confirmLabel: 'Supprimer', danger: true }))) return;
    try {
      await api.remove(resource, item.id);
      (resource === 'sites' ? sites : phones).setItems((current) => current.filter((row) => row.id !== item.id));
      toast('Supprimé.');
    } catch (removeError) {
      toast(removeError.message, 'error');
    }
  }

  function onSaved(resource) {
    setEditing(null);
    (resource === 'sites' ? sites : phones).load();
  }

  const loading = !sites.items || !phones.items;

  return (
    <section className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Sites et téléphones</h1>
          <p>
            Adresses et numéros affichés dans le bandeau de l’accueil, le pied de page, « Notre clinique » et « Nos coordonnées ».
            Le numéro des rendez-vous WhatsApp se règle dans <Link to="/admin/parametres">Paramètres</Link>.
          </p>
        </div>
        <button type="button" className="adm-btn is-primary" onClick={() => setEditing({ resource: 'sites' })}>
          <Icon name="plus" />
          Ajouter un site
        </button>
      </header>

      {(sites.error || phones.error) && <div className="adm-alert is-error">{sites.error || phones.error}</div>}
      {loading && !sites.error && <Spinner />}

      {!loading && (
        <div className="adm-sites">
          {sites.items.map((site, siteIndex) => {
            const sitePhones = phones.items.filter((phone) => phone.site_id === site.id);
            const hidden = !Number(site.published);
            return (
              <article key={site.id} className={`adm-site ${hidden ? 'is-hidden' : ''}`}>
                <header className="adm-site-head">
                  <span className="adm-site-icon"><Icon name="pin" /></span>
                  <div className="adm-site-text">
                    <h2>{site.title_fr}</h2>
                    <p>{site.address_fr}</p>
                    {site.hours_fr && <small>{site.hours_fr}</small>}
                  </div>
                  <div className="adm-row-actions">
                    <button type="button" className="adm-icon-btn" disabled={siteIndex === 0} onClick={() => sites.move(site, -1)} aria-label="Monter"><Icon name="up" /></button>
                    <button type="button" className="adm-icon-btn" disabled={siteIndex === sites.items.length - 1} onClick={() => sites.move(site, 1)} aria-label="Descendre"><Icon name="down" /></button>
                    <label className="adm-visible">
                      <Switch checked={!hidden} onChange={() => sites.togglePublished(site)} label="Visible sur le site" />
                      <span>{hidden ? 'Caché' : 'Visible'}</span>
                    </label>
                    <button type="button" className="adm-btn" onClick={() => setEditing({ resource: 'sites', item: site })}><Icon name="edit" />Modifier</button>
                    <button type="button" className="adm-icon-btn is-danger" onClick={() => remove('sites', site)} aria-label="Supprimer le site"><Icon name="trash" /></button>
                  </div>
                </header>

                <div className="adm-phones">
                  {sitePhones.map((phone, index) => {
                    const phoneHidden = !Number(phone.published);
                    return (
                      <div key={phone.id} className={`adm-phone ${phoneHidden ? 'is-hidden' : ''}`}>
                        <Icon name="phone" />
                        <button type="button" className="adm-row-text" onClick={() => setEditing({ resource: 'phones', item: phone })}>
                          <strong>{phone.number}</strong>
                          <small>
                            {[phone.label_fr, Number(phone.in_footer) ? 'Pied de page' : '', Number(phone.whatsapp) ? 'WhatsApp' : ''].filter(Boolean).join(' · ') || '—'}
                          </small>
                        </button>
                        <div className="adm-row-actions">
                          <button type="button" className="adm-icon-btn" disabled={index === 0} onClick={() => phones.move(phone, -1, (row) => row.site_id === site.id)} aria-label="Monter"><Icon name="up" /></button>
                          <button type="button" className="adm-icon-btn" disabled={index === sitePhones.length - 1} onClick={() => phones.move(phone, 1, (row) => row.site_id === site.id)} aria-label="Descendre"><Icon name="down" /></button>
                          <Switch checked={!phoneHidden} onChange={() => phones.togglePublished(phone)} label="Visible sur le site" />
                          <button type="button" className="adm-icon-btn" onClick={() => setEditing({ resource: 'phones', item: phone })} aria-label="Modifier"><Icon name="edit" /></button>
                          <button type="button" className="adm-icon-btn is-danger" onClick={() => remove('phones', phone)} aria-label="Supprimer"><Icon name="trash" /></button>
                        </div>
                      </div>
                    );
                  })}
                  {!sitePhones.length && <p className="adm-muted">Aucun numéro pour ce site.</p>}
                  <button type="button" className="adm-link-btn adm-add-phone" onClick={() => setEditing({ resource: 'phones', presets: { site_id: site.id } })}>
                    <Icon name="plus" size={16} />
                    Ajouter un numéro à ce site
                  </button>
                </div>
              </article>
            );
          })}
          {!sites.items.length && <div className="adm-empty"><p>Aucun site. Ajoutez-en un pour afficher une adresse.</p></div>}
        </div>
      )}

      {editing && (
        <ItemForm
          resource={editing.resource}
          item={editing.item || null}
          presets={editing.presets}
          lookups={lookups}
          onClose={() => setEditing(null)}
          onSaved={() => onSaved(editing.resource)}
        />
      )}
    </section>
  );
}
