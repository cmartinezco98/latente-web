'use client';

import { useEffect, useState } from 'react';
import type { Lang, Route } from '@/lib/types';
import { COPY } from '@/lib/data';
import FaceMascot from './FaceMascot';
import LatenteLogo from './LatenteLogo';

/*
 * Floating pill menu bar (inspired by premotio.com): a translucent white pill that stays
 * at the top; carita + Latente on the left, the sections in the middle, ES/EN and a dark
 * "Contacto →" pill on the right. Scrolled (or on phones) the menu opens as a panel with
 * the sections in big type. Links "roll" (the word slides up and a copy comes in from below) on hover.
 */

interface HeaderProps {
  route: Route;
  setRoute: (r: Route) => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  dark?: boolean;   // over a dark page (project detail): light text
}

function Roll({ children }: { children: string }) {
  return (
    <span className="roll" data-text={children}>
      <span className="roll__in">{children}</span>
    </span>
  );
}

export default function Header({ route, setRoute, lang, setLang, dark }: HeaderProps) {
  const t = COPY[lang];
  const [open, setOpen] = useState(false);
  // 0 → 1 over the first 140px of scroll: the bar dissolves, "Latente" folds away and the
  // carita grows into the round bubble with the "Menú" tab next to it (the earlier menu).
  const [m, setM] = useState(0);
  useEffect(() => {
    const onScroll = () => setM(Math.min(Math.max(window.scrollY / 140, 0), 1));
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const scrolled = m >= 1;

  // light text whenever the page right under the bar is dark (black sections, dark pages)
  const [overDark, setOverDark] = useState(false);
  useEffect(() => {
    let raf = 0;
    const lum = (c: string) => {
      const v = c.match(/[\d.]+/g)?.map(Number) ?? [];
      if (v.length < 3 || (v.length > 3 && v[3] < 0.5)) return null;   // transparent: look further down
      return (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]) / 255;
    };
    const check = () => {
      raf = 0;
      const header = document.querySelector('.pill-nav');
      const y = 44;
      const xs = [window.innerWidth * 0.25, window.innerWidth * 0.5, window.innerWidth * 0.75];
      let dark = 0, seen = 0;
      xs.forEach((x) => {
        const els = document.elementsFromPoint(x, y).filter((el) => !header?.contains(el) && !el.closest('.pill-nav__scrim, .loader'));
        for (const el of els) {
          const l = lum(getComputedStyle(el).backgroundColor);
          if (l === null) continue;
          seen++; if (l < 0.35) dark++;
          break;
        }
      });
      setOverDark(seen > 0 && dark * 2 > seen);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(check); };
    queue();
    const t = window.setInterval(queue, 700);   // also catches the loader leaving, route changes, animations
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => { cancelAnimationFrame(raf); window.clearInterval(t); window.removeEventListener('scroll', queue); window.removeEventListener('resize', queue); };
  }, [route, dark]);
  const ease = m * m * (3 - 2 * m);

  useEffect(() => { setOpen(false); }, [route]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const navItems: { id: Route; label: string }[] = [
    { id: 'work',     label: t.nav.work },
    { id: 'services', label: t.nav.services },
    { id: 'about',    label: t.nav.about },
    { id: 'contact',  label: t.nav.contact },
  ];

  const navigate = (id: Route) => {
    setRoute(id);
    setOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  return (
    <>
      {/* no spacer: the glass bar floats over every page (pages leave room themselves) */}
      <div className={`pill-nav__scrim${open ? ' is-open' : ''}`} onClick={() => setOpen(false)} aria-hidden="true" />
      <header
        className={`pill-nav${open ? ' is-open' : ''}${scrolled ? ' is-scrolled' : ''}${dark || overDark ? ' is-dark' : ''}`}
        style={{ '--m': ease } as React.CSSProperties}
      >
        <div className="pill-nav__bar">
          <button
            className="pill-nav__logo"
            aria-label="Latente — inicio"
            onClick={() => {
              // the carita (and the wordmark) always take you back home; the "Menú" tab opens the menu
              const wasHome = route === 'home';
              setRoute('home'); setOpen(false);
              window.scrollTo({ top: 0, behavior: wasHome ? 'smooth' : 'instant' as ScrollBehavior });
            }}
          >
            <span className="pill-nav__face"><FaceMascot size={20} color="var(--ink)" /></span>
            <span className="pill-nav__word"><LatenteLogo height={22} sub={false} /></span>
          </button>
          <button className="pill-nav__tab" onClick={() => setOpen((o) => !o)} tabIndex={scrolled ? 0 : -1} aria-hidden={!scrolled}>
            {open ? (lang === 'es' ? 'Cerrar' : 'Close') : (lang === 'es' ? 'Menú' : 'Menu')}
          </button>

          {/* the sections, always visible in the bar (Contacto is the dark pill on the right) */}
          <nav className="pill-nav__tabs" aria-label="Navegación principal">
            {navItems.filter((it) => it.id !== 'contact').map((it) => (
              <button
                key={it.id}
                className={`pill-nav__tablink${route === it.id ? ' is-active' : ''}`}
                onClick={() => navigate(it.id)}
                tabIndex={scrolled ? -1 : 0}
              >
                <Roll>{it.label}</Roll>
              </button>
            ))}
          </nav>

          <div className="pill-nav__right">
            <span className="pill-nav__lang">
              <button className={lang === 'es' ? 'is-on' : ''} onClick={() => setLang('es')} aria-pressed={lang === 'es'}>ES</button>
              <span aria-hidden="true">/</span>
              <button className={lang === 'en' ? 'is-on' : ''} onClick={() => setLang('en')} aria-pressed={lang === 'en'}>EN</button>
            </span>
            <button className="pill-nav__cta" onClick={() => navigate('contact')}>
              <Roll>{t.nav.contact}</Roll>
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M1 7h11M7.5 2.5 12 7l-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <button className="pill-nav__mmenu" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
              {open ? (lang === 'es' ? 'Cerrar' : 'Close') : (lang === 'es' ? 'Menú' : 'Menu')}
            </button>
          </div>
        </div>

        <nav className="pill-nav__panel" aria-hidden={!open} aria-label="Menú">
          <div className="pill-nav__links">
            {navItems.map((it, i) => (
              <button
                key={it.id}
                className={`pill-nav__link${route === it.id ? ' is-active' : ''}`}
                style={{ transitionDelay: open ? `${80 + i * 50}ms` : '0ms' }}
                tabIndex={open ? 0 : -1}
                onClick={() => navigate(it.id)}
              >
                <Roll>{it.label}</Roll>
              </button>
            ))}
          </div>
          <span className="pill-nav__panel-lang">
            <button className={lang === 'es' ? 'is-on' : ''} onClick={() => setLang('es')} tabIndex={open ? 0 : -1}>ES</button>
            <span aria-hidden="true">/</span>
            <button className={lang === 'en' ? 'is-on' : ''} onClick={() => setLang('en')} tabIndex={open ? 0 : -1}>EN</button>
          </span>
        </nav>
      </header>
    </>
  );
}
