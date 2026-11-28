-- =====================================================================
-- 0008 — Admin v2
-- Run ONCE on the remote database, after a backup:
--   npx wrangler d1 execute clinique-content --remote --file=migrations/0008_admin_v2.sql
-- Do not run it twice: the ALTER TABLE lines will fail the second time.
-- The seed data below makes the database show exactly what visitors
-- see on the site today, plus fixes for broken image paths.
-- =====================================================================

-- ---------- New columns on existing tables ----------
ALTER TABLE events ADD COLUMN label_fr TEXT;
ALTER TABLE events ADD COLUMN label_en TEXT;
ALTER TABLE events ADD COLUMN link_url TEXT;

ALTER TABLE gallery ADD COLUMN description_fr TEXT;
ALTER TABLE gallery ADD COLUMN description_en TEXT;
ALTER TABLE gallery ADD COLUMN video_url TEXT;
ALTER TABLE gallery ADD COLUMN featured INTEGER NOT NULL DEFAULT 0;

-- ---------- Admin accounts and sessions (replaces Cloudflare Access) ----------
CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip TEXT NOT NULL,
  attempted_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON login_attempts (ip, attempted_at);

CREATE TABLE IF NOT EXISTS activity_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_email TEXT NOT NULL,
  action TEXT NOT NULL,
  resource TEXT NOT NULL,
  record_id TEXT,
  record_label TEXT,
  created_at TEXT NOT NULL
);

-- ---------- Site-wide settings (key / value) ----------
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- ---------- Clinic sites and their phone numbers ----------
CREATE TABLE IF NOT EXISTS sites (
  id TEXT PRIMARY KEY,
  title_fr TEXT NOT NULL,
  title_en TEXT NOT NULL,
  name_fr TEXT NOT NULL,
  name_en TEXT NOT NULL,
  address_fr TEXT NOT NULL,
  address_en TEXT NOT NULL,
  hours_fr TEXT,
  hours_en TEXT,
  note_fr TEXT,
  note_en TEXT,
  map_query TEXT,
  published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS phones (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL,
  label_fr TEXT,
  label_en TEXT,
  number TEXT NOT NULL,
  whatsapp INTEGER NOT NULL DEFAULT 0,
  in_footer INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- ---------- Team departments (used by the team page filter) ----------
CREATE TABLE IF NOT EXISTS departments (
  id TEXT PRIMARY KEY,
  label_fr TEXT NOT NULL,
  label_en TEXT NOT NULL,
  published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- ---------- Insurance partners (footer + "Notre clinique") ----------
CREATE TABLE IF NOT EXISTS insurances (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  logo_url TEXT,
  published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- =====================================================================
-- Seed data
-- =====================================================================

INSERT OR IGNORE INTO departments (id, label_fr, label_en, published, sort_order, created_at, updated_at) VALUES
('medecine', 'Médecine Générale', 'General Medicine', 1, 1, datetime('now'), datetime('now')),
('soins', 'Soins Infirmiers', 'Nursing Care', 1, 2, datetime('now'), datetime('now')),
('pharmacie', 'Pharmacie', 'Pharmacy', 1, 3, datetime('now'), datetime('now')),
('labo', 'Laboratoire', 'Laboratory', 1, 4, datetime('now'), datetime('now')),
('accueil', 'Accueil & Orientation Familiale', 'Front Desk & Family Guidance', 1, 5, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO sites (id, title_fr, title_en, name_fr, name_en, address_fr, address_en, hours_fr, hours_en, note_fr, note_en, map_query, published, sort_order, created_at, updated_at) VALUES
('main-site', 'Site principal', 'Main site', 'Clinique La Bienveillance - Ancienne gare routière', 'Clinique La Bienveillance - Ancient bus station', 'Ancienne gare routière, Dakar, Douala', 'Ancient bus station, Dakar, Douala', 'Ouvert 24h/24, 7j/7', 'Open 24 hours, every day', 'Les contacts historiques du site principal, avec la ligne directe.', 'The main site’s historical contacts, plus the direct line.', 'Ancienne gare routière, Dakar, Douala', 1, 1, datetime('now'), datetime('now')),
('second-site', 'Centre de santé La Bienveillance', 'La Bienveillance Health Center', 'Centre de santé La Bienveillance - Yassa', 'La Bienveillance Health Center - Yassa', 'Yassa, lieu dit carrefour bonbon', 'Yassa, Carrefour Bonbon area', 'Ouvert 24h/24, 7j/7', 'Open 24 hours, every day', 'Les deux lignes du centre de santé de Yassa.', 'The two lines for the Yassa health center.', 'Yassa, centre de sante la bienveillance', 1, 2, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO phones (id, site_id, label_fr, label_en, number, whatsapp, in_footer, published, sort_order, created_at, updated_at) VALUES
('main-emergency', 'main-site', 'Urgences', 'Emergency', '+237 693 32 16 84', 0, 1, 1, 1, datetime('now'), datetime('now')),
('main-phone', 'main-site', 'Téléphone', 'Phone', '+237 670 10 34 04', 0, 1, 1, 2, datetime('now'), datetime('now')),
('yassa-phone-1', 'second-site', 'Téléphone', 'Phone', '+237 694 81 10 69', 0, 0, 1, 3, datetime('now'), datetime('now')),
('yassa-phone-2', 'second-site', 'Téléphone', 'Phone', '+237 674 38 21 71', 0, 0, 1, 4, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO insurances (id, name, logo_url, published, sort_order, created_at, updated_at) VALUES
('royal-onyx', 'Royal Onyx Assurance', '/insurances/royal-onyx.png', 1, 1, datetime('now'), datetime('now')),
('activa', 'Activa Assurance', '/insurances/activa-assurance.png', 1, 2, datetime('now'), datetime('now')),
('saham-allianz', 'Saham/Allianz Assurance', '/insurances/saham-allianz.png', 1, 3, datetime('now'), datetime('now')),
('generalia', 'Generalia Assurance', '/insurances/generalia-assurance.png', 1, 4, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES
('hero_eyebrow_fr', 'Centre de Santé Communautaire — Douala', datetime('now')),
('hero_eyebrow_en', 'Community Health Center — Douala', datetime('now')),
('hero_title_fr', 'Votre santé, notre bienveillance.', datetime('now')),
('hero_title_en', 'Your health, our care.', datetime('now')),
('hero_body_fr', 'La Clinique La Bienveillance accueille les patients 24h/24 et 7j/7, avec des soins attentifs, une équipe qualifiée et deux sites à Douala pour rester proche de vous.', datetime('now')),
('hero_body_en', 'Clinique La Bienveillance welcomes patients 24/7, with attentive care, a qualified team, and two locations in Douala to stay close to you.', datetime('now')),
('hours_fr', 'Ouvert 24h/24, 7j/7', datetime('now')),
('hours_en', 'Open 24 hours, every day', datetime('now')),
('tagline_fr', 'Votre santé, notre priorité — 24h/24.', datetime('now')),
('tagline_en', 'Your health, our priority — 24/7.', datetime('now')),
('direct_phone', '+237 677 60 90 56', datetime('now')),
('direct_label_fr', 'Contact direct', datetime('now')),
('direct_label_en', 'Direct contact', datetime('now')),
('direct_subtitle_fr', 'WhatsApp et appels rapides', datetime('now')),
('direct_subtitle_en', 'WhatsApp and quick calls', datetime('now')),
('direct_note_fr', 'Contact direct pour les demandes rapides.', datetime('now')),
('direct_note_en', 'Direct contact for urgent requests.', datetime('now')),
('facebook_url', 'https://www.facebook.com/profile.php?id=61557558487217&mibextid=wwXIfr', datetime('now')),
('tiktok_url', 'https://www.tiktok.com/@clinique.bienveillance?_r=1&_t=ZS-98nQW4FMtpB', datetime('now')),
('instagram_url', '', datetime('now')),
('youtube_url', '', datetime('now')),
('content_version', '1', datetime('now'));

-- Old "announcements" rows become events (one list in the admin).
INSERT OR IGNORE INTO events (id, title_fr, title_en, description_fr, description_en, image_url, video_id, published, sort_order, created_at, updated_at)
SELECT id, title_fr, title_en, description_fr, description_en, image_url, video_id, published, sort_order, created_at, updated_at FROM announcements;

-- Team photos that do not exist in public/ (imgteam4 to imgteam8): clear them
-- so the admin shows "no photo" and the owner can upload the real one.
UPDATE team SET photo_url = '' WHERE photo_url IN ('/pathologies/imgteam4.png', '/pathologies/imgteam5.png', '/pathologies/imgteam6.png', '/pathologies/imgteam7.png', '/pathologies/imgteam8.png');

-- Department values typed by hand: keep only known ids.
UPDATE team SET department = 'medecine' WHERE department IS NULL OR department NOT IN ('medecine', 'soins', 'pharmacie', 'labo', 'accueil');

-- Empty event dates must be NULL, or sorting breaks.
UPDATE events SET event_date = NULL WHERE event_date = '';

-- Gallery: descriptions, featured item and the 4 Cloudinary videos the live site lost.
UPDATE gallery SET title_fr = 'Accueil de la Clinique La Bienveillance', title_en = 'Clinique La Bienveillance reception', description_fr = 'Un premier aperçu de l’espace d’accueil, pensé pour orienter les patients dès leur arrivée.', description_en = 'A first look at the reception area, designed to guide patients as soon as they arrive.', featured = 1, sort_order = 1 WHERE id = 'clinic-reception';
INSERT OR IGNORE INTO gallery (id, title_fr, title_en, description_fr, description_en, type, category, image_url, video_url, poster_url, featured, published, sort_order, created_at, updated_at) VALUES ('care-pathway-video', 'Presentation de la clinique', 'Clinic presentation', 'Un premier extrait video pour presenter les espaces et l ambiance generale de la clinique.', 'A first video excerpt showcasing the spaces and overall atmosphere of the clinic.', 'video', 'clinic', NULL, 'https://res.cloudinary.com/t6wd9qum/video/upload/v1784211096/Clinique_la_Bienveillance_Final-1_epgkjv.mov', '/team-hero.png', 0, 1, 2, datetime('now'), datetime('now'));
UPDATE gallery SET title_fr = 'Services coordonnés', title_en = 'Coordinated services', description_fr = 'Consultation, pharmacie, laboratoire et orientation familiale réunis dans un parcours simple.', description_en = 'Consultation, pharmacy, laboratory, and family guidance gathered into a simple pathway.', featured = 0, sort_order = 3 WHERE id = 'services-overview';
UPDATE gallery SET title_fr = 'Entrée de la clinique', title_en = 'Clinic entrance', description_fr = 'Un espace clair et accueillant pour situer le point d arrivée des patients.', description_en = 'A clear, welcoming view that marks the patient arrival point.', featured = 0, sort_order = 4 WHERE id = 'clinic-entry-photo';
UPDATE gallery SET title_fr = 'Espace de soins', title_en = 'Care area', description_fr = 'Une image complémentaire pour montrer un environnement de soins organisé.', description_en = 'An additional image showing an organized care environment.', featured = 0, sort_order = 5 WHERE id = 'clinic-care-photo';
UPDATE gallery SET title_fr = 'Détail du site', title_en = 'Site detail', description_fr = 'Une troisième image à placer dans la galerie pour compléter la visite visuelle.', description_en = 'A third image slot added to complete the visual tour.', featured = 0, sort_order = 6 WHERE id = 'clinic-detail-photo';
UPDATE gallery SET title_fr = 'Prévention & dépistage', title_en = 'Prevention & screening', description_fr = 'Un visuel dédié aux bilans de santé, au dépistage précoce et au suivi préventif.', description_en = 'A visual dedicated to checkups, early screening, and preventive follow-up.', featured = 0, sort_order = 7 WHERE id = 'prevention-program';
UPDATE gallery SET title_fr = 'Pathologies prises en charge', title_en = 'Conditions treated', description_fr = 'Une vue d’ensemble des soins proposés pour les symptômes courants et maladies fréquentes.', description_en = 'An overview of care offered for common symptoms and frequent conditions.', featured = 0, sort_order = 8 WHERE id = 'pathology-care';
INSERT OR IGNORE INTO gallery (id, title_fr, title_en, description_fr, description_en, type, category, image_url, video_url, poster_url, featured, published, sort_order, created_at, updated_at) VALUES ('lab-video', 'Le laboratoire en image', 'Laboratory in focus', 'Un extrait video pour illustrer le travail de laboratoire et le parcours des analyses.', 'A video excerpt showing the laboratory workflow and how analyses are handled.', 'video', 'lab', NULL, 'https://res.cloudinary.com/t6wd9qum/video/upload/v1784220588/Clinique_la_Bienveillance_Final-2_l8iuj2.mov', '/service-banner.png', 0, 1, 9, datetime('now'), datetime('now'));
UPDATE gallery SET title_fr = 'Santé respiratoire', title_en = 'Respiratory health', description_fr = 'Repères visuels pour les consultations liées à la toux, l’essoufflement et les infections respiratoires.', description_en = 'Visual reference for consultations related to cough, breathlessness, and respiratory infections.', featured = 0, sort_order = 10 WHERE id = 'respiratory-care';
UPDATE gallery SET title_fr = 'Suivi cardiovasculaire', title_en = 'Cardiovascular follow-up', description_fr = 'Support visuel pour les bilans de tension, cholestérol et prévention cardiovasculaire.', description_en = 'Visual support for blood pressure, cholesterol, and cardiovascular prevention checkups.', featured = 0, sort_order = 11 WHERE id = 'cardio-screening';
UPDATE gallery SET title_fr = 'Infections courantes', title_en = 'Common infections', description_fr = 'Un visuel pour les informations de prévention, consultation et suivi des infections fréquentes.', description_en = 'A visual for prevention, consultation, and follow-up information around frequent infections.', featured = 0, sort_order = 12 WHERE id = 'infection-care';
INSERT OR IGNORE INTO gallery (id, title_fr, title_en, description_fr, description_en, type, category, image_url, video_url, poster_url, featured, published, sort_order, created_at, updated_at) VALUES ('neurology-care-video', 'Parcours de soins et suivi', 'Care pathway and follow-up', 'Un extrait video pour mettre en valeur le suivi medical et l accompagnement des patients.', 'A video excerpt that highlights medical follow-up and patient support.', 'video', 'services', NULL, 'https://res.cloudinary.com/t6wd9qum/video/upload/v1784221292/Clinique_la_Bienveillance_Final-3_m6k4il.mov', '/pathology-banner.png', 0, 1, 13, datetime('now'), datetime('now'));
INSERT OR IGNORE INTO gallery (id, title_fr, title_en, description_fr, description_en, type, category, image_url, video_url, poster_url, featured, published, sort_order, created_at, updated_at) VALUES ('facility-tour-video', 'Visite visuelle du site', 'Visual tour of the site', 'Un quatrieme extrait video pour montrer le site, les reperes visuels et l accueil.', 'A fourth video excerpt to show the site, visual landmarks, and the welcome area.', 'video', 'clinic', NULL, 'https://res.cloudinary.com/t6wd9qum/video/upload/v1784259978/Clinique_la_Bienveillance_Final-4_qakbgk.mov', '/img3.png', 0, 1, 14, datetime('now'), datetime('now'));

-- Events: the 4 events visitors see today (the events table is empty in production).
INSERT OR IGNORE INTO events (id, title_fr, title_en, description_fr, description_en, label_fr, label_en, event_date, image_url, link_url, published, sort_order, created_at, updated_at) VALUES ('minister-representative-visit', 'La clinique reçoit la représentante du Ministre de la Santé', 'Our clinic welcomes the Minister of Health representative', 'Une visite placée sous le signe de l’écoute, de la proximité et du renforcement des soins de santé pour notre communauté.', 'A visit centered on listening, proximity, and stronger healthcare support for our community.', 'Visite officielle', 'Official visit', NULL, '/event1.jpg', NULL, 1, 1, datetime('now'), datetime('now'));
UPDATE events SET title_fr = 'La clinique reçoit la représentante du Ministre de la Santé', title_en = 'Our clinic welcomes the Minister of Health representative', description_fr = 'Une visite placée sous le signe de l’écoute, de la proximité et du renforcement des soins de santé pour notre communauté.', description_en = 'A visit centered on listening, proximity, and stronger healthcare support for our community.', label_fr = 'Visite officielle', label_en = 'Official visit' WHERE id = 'minister-representative-visit';
INSERT OR IGNORE INTO events (id, title_fr, title_en, description_fr, description_en, label_fr, label_en, event_date, image_url, link_url, published, sort_order, created_at, updated_at) VALUES ('minister-representative-team', 'Un échange avec nos équipes de terrain', 'A conversation with our care teams', 'Cette rencontre a permis de partager le travail quotidien de nos équipes et les besoins concrets de nos patients.', 'The meeting highlighted our teams’ daily work and the practical needs of the patients we serve.', 'Vie de la clinique', 'Clinic life', NULL, '/event2.jpg', NULL, 1, 2, datetime('now'), datetime('now'));
UPDATE events SET title_fr = 'Un échange avec nos équipes de terrain', title_en = 'A conversation with our care teams', description_fr = 'Cette rencontre a permis de partager le travail quotidien de nos équipes et les besoins concrets de nos patients.', description_en = 'The meeting highlighted our teams’ daily work and the practical needs of the patients we serve.', label_fr = 'Vie de la clinique', label_en = 'Clinic life' WHERE id = 'minister-representative-team';
INSERT OR IGNORE INTO events (id, title_fr, title_en, description_fr, description_en, label_fr, label_en, event_date, image_url, link_url, published, sort_order, created_at, updated_at) VALUES ('minister-representative-community', 'Construire ensemble une santé plus accessible', 'Building more accessible healthcare together', 'La Clinique La Bienveillance poursuit son engagement pour des soins humains, accessibles et disponibles à Douala.', 'Clinique La Bienveillance continues its commitment to human, accessible care in Douala.', 'Communauté', 'Community', NULL, '/event3.jpg', NULL, 1, 3, datetime('now'), datetime('now'));
UPDATE events SET title_fr = 'Construire ensemble une santé plus accessible', title_en = 'Building more accessible healthcare together', description_fr = 'La Clinique La Bienveillance poursuit son engagement pour des soins humains, accessibles et disponibles à Douala.', description_en = 'Clinique La Bienveillance continues its commitment to human, accessible care in Douala.', label_fr = 'Communauté', label_en = 'Community' WHERE id = 'minister-representative-community';
INSERT OR IGNORE INTO events (id, title_fr, title_en, description_fr, description_en, label_fr, label_en, event_date, image_url, link_url, published, sort_order, created_at, updated_at) VALUES ('minister-representative-commitment', 'Une visite qui encourage notre engagement', 'A visit that strengthens our commitment', 'Nous remercions nos invités et partenaires pour ce temps de dialogue autour de l’avenir de notre centre de santé.', 'We thank our guests and partners for this dialogue about the future of our health center.', 'Notre engagement', 'Our commitment', NULL, '/event4.jpg', NULL, 1, 4, datetime('now'), datetime('now'));
UPDATE events SET title_fr = 'Une visite qui encourage notre engagement', title_en = 'A visit that strengthens our commitment', description_fr = 'Nous remercions nos invités et partenaires pour ce temps de dialogue autour de l’avenir de notre centre de santé.', description_en = 'We thank our guests and partners for this dialogue about the future of our health center.', label_fr = 'Notre engagement', label_en = 'Our commitment' WHERE id = 'minister-representative-commitment';

-- Gallery image paths: the files are .jpg, not .png.
UPDATE gallery SET image_url = '/img2.jpg' WHERE image_url = '/img2.png';
UPDATE gallery SET image_url = '/img3.jpg' WHERE image_url = '/img3.png';
UPDATE gallery SET poster_url = '/img3.jpg' WHERE poster_url = '/img3.png';
UPDATE gallery SET type = 'image' WHERE type NOT IN ('image', 'video');
