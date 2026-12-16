'use client';

import { lazy, Suspense, useEffect, useState } from 'react';
import type { Lang, Route } from '@/lib/types';
import { PROJECTS } from '@/lib/data';
import Header from '@/components/Header';
import Loader from '@/components/Loader';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';

// Views are code-split: each one ships as its own chunk and is fetched only
// when its route is rendered.
const HomePage = lazy(() => import('@/components/views/HomePage'));
const PortfolioPage = lazy(() => import('@/components/views/PortfolioPage'));
const ProjectDetailPage = lazy(() => import('@/components/views/ProjectDetailPage'));
const ServicesPage = lazy(() => import('@/components/views/ServicesPage'));
const AboutPage = lazy(() => import('@/components/views/AboutPage'));
const ContactPage = lazy(() => import('@/components/views/ContactPage'));

function ViewFallback({ lang }: { lang: Lang }) {
  return (
    <div className="view-loading" role="status" aria-live="polite">
      <span className="view-loading__label">{lang === 'es' ? 'Cargando' : 'Loading'}</span>
    </div>
  );
}

function parseHash(): { route: Route; projectId: string | null } {
  if (typeof window === 'undefined') return { route: 'home', projectId: null };
  const raw = window.location.hash.replace('#', '');
  const [routePart, projectPart] = raw.split('/');
  const valid: Route[] = ['home', 'work', 'services', 'about', 'contact'];
  const route = valid.includes(routePart as Route) ? (routePart as Route) : 'home';
  const projectId = route === 'work' && projectPart ? projectPart : null;
  return { route, projectId };
}

export default function SPA() {
  const [route, setRouteState] = useState<Route>('home');
  const [projectId, setProjectId] = useState<string | null>(null);
  const [lang, setLangState] = useState<Lang>('es');

  // Initialise from hash + localStorage on mount
  useEffect(() => {
    // always open at the top (the browser would otherwise restore an old scroll position,
    // landing in the middle of a page)
    try { history.scrollRestoration = 'manual'; } catch {}
    window.scrollTo(0, 0);
    const parsed = parseHash();
    setRouteState(parsed.route);
    setProjectId(parsed.projectId);
    const stored = localStorage.getItem('lat-lang');
    if (stored === 'en' || stored === 'es') setLangState(stored);
  }, []);

  // Sync hash → route on back/forward
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHash();
      setRouteState(parsed.route);
      setProjectId(parsed.projectId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const setRoute = (r: Route) => {
    setRouteState(r);
    setProjectId(null);
    window.location.hash = r === 'home' ? '' : r;
  };

  const openProject = (id: string) => {
    setRouteState('work');
    setProjectId(id);
    window.location.hash = `work/${id}`;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const closeProject = () => {
    setProjectId(null);
    window.location.hash = 'work';
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const activeProject = projectId ? PROJECTS.find((p) => p.id === projectId) ?? null : null;

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem('lat-lang', l);
    document.documentElement.lang = l;
  };

  return (
    <>
      <Loader />
      <Header route={route} setRoute={setRoute} lang={lang} setLang={setLang} dark={route === 'work' && !!activeProject} />
      <main key={`${route}-${projectId ?? ''}`}>
        <Suspense fallback={<ViewFallback lang={lang} />}>
          {route === 'home'     && <HomePage    lang={lang} setRoute={setRoute} projects={PROJECTS} onOpenProject={openProject} />}
          {route === 'work' && activeProject   && <ProjectDetailPage lang={lang} project={activeProject} onBack={closeProject} />}
          {route === 'work' && !activeProject  && <PortfolioPage lang={lang} projects={PROJECTS} onOpenProject={openProject} />}
          {route === 'services' && <ServicesPage  lang={lang} setRoute={setRoute} onOpenProject={openProject} />}
          {route === 'about'    && <AboutPage    lang={lang} setRoute={setRoute} />}
          {route === 'contact'  && <ContactPage  lang={lang} />}
        </Suspense>
      </main>
      <Footer setRoute={setRoute} lang={lang} />
      <WhatsAppButton />
    </>
  );
}
