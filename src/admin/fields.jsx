// Form fields used by every admin form.

import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { uploadFile } from './adminApi';
import { Icon, Switch, useToast } from './ui';

function youtubeId(url) {
  const match = String(url || '').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return match ? match[1] : null;
}

function Hint({ field, error }) {
  if (error) return <span className="adm-field-error">{error}</span>;
  if (field.help) return <span className="adm-field-help">{field.help}</span>;
  return null;
}

function MediaInput({ field, value, onChange, error, setBusy = () => {} }) {
  const toast = useToast();
  const input = useRef(null);
  const [progress, setProgress] = useState(null);
  const [showLink, setShowLink] = useState(false);
  const isVideo = field.type === 'video';
  const ytId = isVideo ? youtubeId(value) : null;

  async function onFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const limit = isVideo ? 50 : 25;
    if (file.size > limit * 1024 * 1024) {
      toast(isVideo ? 'Vidéo trop lourde (50 Mo maximum). Mettez-la sur YouTube et collez le lien.' : 'Photo trop lourde (25 Mo maximum).', 'error');
      return;
    }
    setProgress(0);
    setBusy(true);
    try {
      const url = await uploadFile(file, setProgress);
      onChange(url);
      toast(isVideo ? 'Vidéo envoyée. Pensez à enregistrer.' : 'Photo envoyée. Pensez à enregistrer.');
    } catch (uploadError) {
      toast(uploadError.message, 'error');
    } finally {
      setProgress(null);
      setBusy(false);
    }
  }

  let preview = null;
  if (value && ytId) preview = <img src={`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`} alt="" />;
  else if (value && isVideo) preview = <video src={value} muted playsInline preload="metadata" controls />;
  else if (value) preview = <img src={value} alt="" />;

  return (
    <div className={`adm-media ${error ? 'has-error' : ''}`}>
      <div className={`adm-media-preview ${value ? '' : 'is-empty'}`}>
        {preview || (
          <span>
            <Icon name={isVideo ? 'video' : 'image'} size={28} />
            {isVideo ? 'Aucune vidéo' : 'Aucune photo'}
          </span>
        )}
        {progress !== null && (
          <div className="adm-media-progress">
            <div style={{ width: `${progress}%` }} />
            <span>Envoi… {progress}%</span>
          </div>
        )}
      </div>
      <div className="adm-media-actions">
        <input
          ref={input}
          type="file"
          hidden
          accept={isVideo ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/webp'}
          onChange={onFile}
        />
        <button type="button" className="adm-btn is-primary" onClick={() => input.current?.click()} disabled={progress !== null}>
          <Icon name="upload" />
          {value ? 'Remplacer' : isVideo ? 'Envoyer une vidéo' : 'Choisir une photo'}
        </button>
        {value && (
          <button type="button" className="adm-btn" onClick={() => onChange('')} disabled={progress !== null}>
            Retirer
          </button>
        )}
        <button type="button" className="adm-link-btn" onClick={() => setShowLink((v) => !v)}>
          {isVideo ? 'ou coller un lien YouTube' : 'ou coller un lien'}
        </button>
      </div>
      {showLink && (
        <input
          className="adm-input"
          type="text"
          value={value || ''}
          onChange={(event) => onChange(event.target.value)}
          placeholder={isVideo ? 'https://www.youtube.com/watch?v=…' : '/photo.jpg ou https://…'}
        />
      )}
    </div>
  );
}

function SingleInput({ field, value, onChange, error, lang, options }) {
  const placeholder = typeof field.placeholder === 'object' ? field.placeholder?.[lang] : field.placeholder;
  const common = {
    className: `adm-input ${error ? 'has-error' : ''}`,
    value: value ?? '',
    placeholder: placeholder || '',
    onChange: (event) => onChange(event.target.value),
    'aria-invalid': Boolean(error),
  };
  switch (field.type) {
    case 'textarea':
      return <textarea {...common} rows={4} />;
    case 'date':
      return <input {...common} type="date" />;
    case 'phone':
      return <input {...common} type="tel" inputMode="tel" />;
    case 'link':
      return <input {...common} type="text" inputMode="url" />;
    case 'select':
      return (
        <select {...common}>
          <option value="">— Choisir —</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );
    default:
      return <input {...common} type="text" />;
  }
}

export function Field({ field, values, setValue, errors = {}, lookups = {}, setBusy }) {
  if (field.when && !field.when(values)) return null;

  if (field.pair) {
    const fr = `${field.name}_fr`;
    const en = `${field.name}_en`;
    return (
      <div className="adm-field">
        <span className="adm-label">
          {field.label}
          {field.required && <em> *</em>}
        </span>
        <div className="adm-pair">
          <label className="adm-pair-item">
            <span className="adm-lang">FR</span>
            <SingleInput field={field} lang="fr" value={values[fr]} onChange={(v) => setValue(fr, v)} error={errors[fr]} />
            {errors[fr] && <span className="adm-field-error">{errors[fr]}</span>}
          </label>
          <label className="adm-pair-item">
            <span className="adm-lang">EN</span>
            <SingleInput field={field} lang="en" value={values[en]} onChange={(v) => setValue(en, v)} error={errors[en]} />
            {errors[en] && <span className="adm-field-error">{errors[en]}</span>}
          </label>
        </div>
        {field.help && <span className="adm-field-help">{field.help}</span>}
      </div>
    );
  }

  const error = errors[field.name];
  const value = values[field.name];

  if (field.type === 'toggle') {
    return (
      <div className="adm-field adm-field-toggle">
        <Switch checked={Number(value) === 1} onChange={(on) => setValue(field.name, on ? 1 : 0)} label={field.label} />
        <div>
          <span className="adm-label">{field.label}</span>
          <Hint field={field} error={error} />
        </div>
      </div>
    );
  }

  if (field.type === 'radio') {
    return (
      <div className="adm-field">
        <span className="adm-label">{field.label}</span>
        <div className="adm-segmented" role="radiogroup">
          {field.options.map((option) => (
            <button
              type="button"
              role="radio"
              aria-checked={value === option.value}
              key={option.value}
              className={value === option.value ? 'is-active' : ''}
              onClick={() => setValue(field.name, option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <Hint field={field} error={error} />
      </div>
    );
  }

  if (field.type === 'image' || field.type === 'video') {
    return (
      <div className="adm-field">
        <span className="adm-label">
          {field.label}
          {field.required && <em> *</em>}
        </span>
        <MediaInput field={field} value={value} onChange={(v) => setValue(field.name, v)} error={error} setBusy={setBusy} />
        <Hint field={field} error={error} />
      </div>
    );
  }

  const options = typeof field.options === 'string' ? lookups[`${field.options}Options`] || [] : field.options || [];

  return (
    <label className="adm-field">
      <span className="adm-label">
        {field.label}
        {field.required && <em> *</em>}
      </span>
      <SingleInput field={field} value={value} onChange={(v) => setValue(field.name, v)} error={error} options={options} />
      <Hint field={field} error={error} />
      {field.manageLink && (
        <Link className="adm-field-link" to={field.manageLink.to}>
          {field.manageLink.label}
        </Link>
      )}
    </label>
  );
}

// Checks required fields before sending, so the owner sees mistakes at once.
export function checkRequired(fields, values) {
  const errors = {};
  for (const field of fields) {
    if (!field.required || (field.when && !field.when(values))) continue;
    const names = field.pair ? [`${field.name}_fr`, `${field.name}_en`] : [field.name];
    for (const name of names) {
      if (values[name] === undefined || values[name] === null || String(values[name]).trim() === '') errors[name] = 'Ce champ est obligatoire.';
    }
  }
  if (fields.some((f) => f.name === 'video_url') && values.type === 'video' && !values.video_url && !values.video_id) errors.video_url = 'Ajoutez une vidéo ou un lien YouTube.';
  if (fields.some((f) => f.name === 'image_url' && f.when) && values.type === 'image' && !values.image_url) errors.image_url = 'Ajoutez une photo.';
  return errors;
}
