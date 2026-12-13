'use client';

import { useReveal } from '@/hooks/useReveal';
import type { Lang, Route } from '@/lib/types';
import { COPY } from '@/lib/data';
import Ticker from '@/components/Ticker';
import AboutReveal from '@/components/AboutReveal';

interface AboutPageProps {
  lang: Lang;
  setRoute?: (r: Route) => void;
}

// no widows: glue the last three words of a text with non-breaking spaces
const noWidow = (t: string) => t.replace(/\s+(\S+)\s+(\S+)\s*$/, '\u00A0$1\u00A0$2');


const QA_COLORS = [
  { bg: 'var(--lavender)',      fg: '#FFFFFF' },
  { bg: 'var(--lime)',          fg: 'var(--ink)' },
  { bg: 'var(--lavender-soft)', fg: 'var(--ink)' },
];

export default function AboutPage({ lang, setRoute }: AboutPageProps) {
  const t = COPY[lang].about;
  const revealRef = useReveal();

  return (
    <div className="route-enter" ref={revealRef}>
      {/* Opening: the phrase, then the intro video rises over it */}
      <AboutReveal lang={lang} />

      {/* Intro Q&A */}
      <div className="about-dark">
      <div data-reveal className="about-ticker"><Ticker items={COPY[lang].home.tickerItems} dark /></div>
      <section className="about-intro container">
        <div className="about-values__grid">
          {t.qa.map((item, i) => {
            const { bg, fg } = QA_COLORS[i % QA_COLORS.length];
            return (
              <article
                key={i}
                className="value"
                data-reveal
                style={{ background: bg, color: fg, borderColor: bg, '--d': `${i * 180}ms`, '--k': i } as React.CSSProperties}
              >
                <div className="value__num">
                  {String(i + 1).padStart(2, '0')} / {String(t.qa.length).padStart(2, '0')}
                </div>
                <h3 className="value__title">{item.q}</h3>
                <div className="value__body">
                  {item.a.map((p, pi) => <p key={pi}>{noWidow(p)}</p>)}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* closing call */}
      <section className="about-cta container" data-reveal>
        <p className="about-cta__line">
          {lang === 'es' ? '¿Tienes una idea?' : 'Got an idea?'}
          <span>{lang === 'es' ? <>Hagámosla <em>latente.</em></> : <>Let&apos;s make it <em>latent.</em></>}</span>
        </p>
        <button className="about-cta__btn" onClick={() => { setRoute?.('contact'); window.scrollTo({ top: 0 }); }}>
          {lang === 'es' ? 'Contáctanos' : 'Contact us'} <span aria-hidden="true">→</span>
        </button>
      </section>
      </div>
    </div>
  );
}
