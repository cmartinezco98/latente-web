'use client';

import { useState } from 'react';
import type { Lang, Route } from '@/lib/types';
import { COPY } from '@/lib/data';
import ServiceStack from '@/components/ServiceStack';

interface ServicesPageProps {
  lang: Lang;
  setRoute: (r: Route) => void;
  onOpenProject?: (id: string) => void;
}

const CARD_COLORS = [
  { bg: 'var(--lavender)',      fg: '#FFFFFF' },   // morado
  { bg: 'var(--lime)',          fg: 'var(--ink)' }, // verde
  { bg: 'var(--lavender-soft)', fg: 'var(--ink)' }, // lila
];

export default function ServicesPage({ lang, setRoute, onOpenProject }: ServicesPageProps) {
  const t = COPY[lang].services;
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  return (
    <div className="route-enter">
      <section className="services container">
        <div className="services__head">
          <h1 className="t-h1" style={{ fontSize: 'clamp(34px, 4vw, 60px)', fontWeight: 700 }}>{t.headLine}</h1>
        </div>

        <ServiceStack
          items={t.items}
          lang={lang}
          onOpenProject={onOpenProject}
          endCard={(
          <div className="svc-cta">
            <p className="svc-cta__line">
              <span className="svc-cta__small">{lang === 'es' ? 'Si tienes una idea,' : 'If you have an idea,'}</span>
              <span className="svc-cta__big">
                {lang === 'es' ? 'hagámosla' : "let's make it"}
                <em className="svc-cta__word">{lang === 'es' ? 'latente' : 'latent'}</em>
              </span>
            </p>
            <button
              className="svc-cta__sticker"
              onClick={() => { setRoute('contact'); window.scrollTo({ top: 0 }); }}
              aria-label={t.ctaButton}
            >
              <svg viewBox="0 0 200 200" aria-hidden="true">
                <defs><path id="svc-cta-ring" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" /></defs>
                <text><textPath href="#svc-cta-ring" startOffset="0" textLength="458" lengthAdjust="spacingAndGlyphs">
                  {`${t.ctaButton.toUpperCase()} · ${t.ctaButton.toUpperCase()} · `}
                </textPath></text>
              </svg>
              <span className="svc-cta__arrow" aria-hidden="true">↗</span>
            </button>
          </div>
          )}
        />
      </section>
    </div>
  );
}
