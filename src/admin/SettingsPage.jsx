import React, { useEffect, useMemo, useState } from 'react';
import { api } from './adminApi';
import { SETTINGS_GROUPS } from './schemas';
import { Field } from './fields';
import { Spinner, useToast } from './ui';

export default function SettingsPage() {
  const toast = useToast();
  const [saved, setSaved] = useState(null);
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    api
      .settings()
      .then((data) => {
        setSaved(data);
        setValues(data);
      })
      .catch((error) => setLoadError(error.message));
  }, []);

  const changed = useMemo(() => {
    if (!saved) return {};
    return Object.fromEntries(Object.entries(values).filter(([key, value]) => (saved[key] ?? '') !== (value ?? '')));
  }, [saved, values]);
  const changedCount = Object.keys(changed).length;

  function setValue(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function save(event) {
    event.preventDefault();
    if (!changedCount) return;
    setSaving(true);
    try {
      const fresh = await api.saveSettings(changed);
      setSaved(fresh);
      setValues(fresh);
      toast('Paramètres enregistrés. Le site est à jour.');
    } catch (error) {
      setErrors(error.fields || {});
      toast(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Paramètres du site</h1>
          <p>Textes et liens communs à tout le site.</p>
        </div>
      </header>
      {loadError && <div className="adm-alert is-error">{loadError}</div>}
      {!saved && !loadError && <Spinner />}
      {saved && (
        <form className="adm-settings" onSubmit={save} noValidate>
          {SETTINGS_GROUPS.map((group) => (
            <fieldset key={group.title} className="adm-card">
              <legend>{group.title}</legend>
              {group.help && <p className="adm-card-help">{group.help}</p>}
              <div className="adm-form">
                {group.fields.map((field) => (
                  <Field key={field.name} field={field} values={values} setValue={setValue} errors={errors} />
                ))}
              </div>
            </fieldset>
          ))}
          <div className={`adm-savebar ${changedCount ? 'is-visible' : ''}`}>
            <span>{changedCount ? `${changedCount} modification${changedCount > 1 ? 's' : ''} non enregistrée${changedCount > 1 ? 's' : ''}` : 'Tout est enregistré'}</span>
            <button type="button" className="adm-btn" disabled={!changedCount || saving} onClick={() => { setValues(saved); setErrors({}); }}>
              Annuler
            </button>
            <button type="submit" className="adm-btn is-primary" disabled={!changedCount || saving}>
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
