'use client';

import { useEffect, useRef } from 'react';
import type { Lang, Route, Project } from '@/lib/types';
import { COPY } from '@/lib/data';
import ServicesWheel from '@/components/ServicesWheel';
import HomeCards from '@/components/HomeCards';
import LetterReveal from '@/components/LetterReveal';

interface HomePageProps {
  lang: Lang;
  setRoute: (r: Route) => void;
  projects: Project[];
  onOpenProject: (id: string) => void;
}

export default function HomePage({ lang, setRoute, projects, onOpenProject }: HomePageProps) {
  const t = COPY[lang].home;
  // the services section rises over the green statement as a white sheet that widens
  const sheetRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = sheetRef.current; if (!el) return;
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight * 0.7)));
      el.style.setProperty('--sheet', (p * p * (3 - 2 * p)).toFixed(3));
    };
    const q = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', q, { passive: true });
    window.addEventListener('resize', q);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', q); window.removeEventListener('resize', q); };
  }, []);
  return (
    <div className="home route-enter">
      {/* CARDS WALL — big logo + project cards (inspired by vivmgmt.com) */}
      <HomeCards
        lang={lang}
        projects={projects}
        onOpenProject={onOpenProject}
        tagline={lang === 'es' ? 'Aquello que\ncobra vida' : 'That which\ncomes to life'}
      />

      {/* STATEMENT */}
      <section className="home-statement">
        <div className="home-statement__pin">
          <LetterReveal className="home-hero__statement" text={t.statement} pinIn=".home-statement" />
        </div>
      </section>

      {/* SERVICES WHEEL — the services as a turning wheel of cards (hover shows a project),
          followed by the call to the portfolio */}
      <div className="home-ribbon" ref={sheetRef}>
        <ServicesWheel
          lang={lang}
          onOpenService={(id) => {
            // the Servicios page scrolls to this service when it opens
            try { sessionStorage.setItem('latente-svc', id); } catch {}
            setRoute('services'); window.scrollTo({ top: 0 });
          }}
        />
        <div className="home-ribbon__cta-wrap">
          <button
            className="home-closing__cta"
            onClick={() => { setRoute('work'); window.scrollTo({ top: 0 }); }}
          >
            {t.workCta}
          </button>
        </div>
      </div>
    </div>
  );
}
