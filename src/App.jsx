import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { LanguageProvider } from './i18n/LanguageContext';
import { SiteDataProvider } from './lib/siteData';

import Accueil from './pages/Accueil/Accueil';
import Clinique from './pages/APropos/Clinique/Clinique';
import Equipe from './pages/APropos/Equipe/Equipe';
import ServicesOverview from './pages/Services/Overview/Overview';
import Pathologies from './pages/Services/Pathologies/Pathologies';
import Prevention from './pages/Services/Prevention/Prevention';
import Blog from './pages/Ressources/Blog/Blog';
import FAQ from './pages/Ressources/FAQ/FAQ';
import Temoignages from './pages/Temoignages/Temoignages';
import Galerie from './pages/Galerie/Galerie';
import RendezVous from './pages/Contact/RendezVous/RendezVous';
import Coordonnees from './pages/Contact/Coordonnees/Coordonnees';
import SeoManager from './components/Seo/SeoManager';

// The admin is loaded only when someone opens /admin, so visitors never download it.
const AdminApp = lazy(() => import('./admin/AdminApp'));

export default function App() {
  return (
    <LanguageProvider>
      <SiteDataProvider>
        <BrowserRouter>
          <SeoManager />
          <Routes>
            <Route path="/" element={<Accueil />} />
            <Route
              path="/admin/*"
              element={(
                <Suspense fallback={<div style={{ padding: 40, textAlign: 'center' }}>Chargement…</div>}>
                  <AdminApp />
                </Suspense>
              )}
            />

            <Route path="/a-propos/clinique" element={<Clinique />} />
            <Route path="/a-propos/equipe" element={<Equipe />} />

            <Route path="/services" element={<ServicesOverview />} />
            <Route path="/services/pathologies" element={<Pathologies />} />
            <Route path="/services/prevention" element={<Prevention />} />

            <Route path="/ressources/blog" element={<Blog />} />
            <Route path="/ressources/faq" element={<FAQ />} />

            <Route path="/temoignages" element={<Temoignages />} />
            <Route path="/galerie" element={<Galerie />} />

            <Route path="/contact/rendez-vous" element={<RendezVous />} />
            <Route path="/contact/coordonnees" element={<Coordonnees />} />
          </Routes>
        </BrowserRouter>
      </SiteDataProvider>
    </LanguageProvider>
  );
}
