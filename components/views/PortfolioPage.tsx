'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import type { Lang, Project } from '@/lib/types';
import { COPY } from '@/lib/data';
import WorkTornado from '@/components/WorkTornado';

interface PortfolioPageProps {
  lang: Lang;
  projects: Project[];
  onOpenProject: (id: string) => void;
}

const FILTER_KEYS = [
  'all', 'photo', 'branding', 'naming', 'product', 'web', 'social', 'content', 'experience', 'editorial', 'illustration', 'video',
] as const;

const FILTER_COLORS: Record<(typeof FILTER_KEYS)[number], string> = {
  all: 'var(--lavender)',
  photo: 'var(--terra)',
  branding: 'var(--lavender)',
  naming: 'var(--terra)',
  product: 'var(--lavender-soft)',
  web: 'var(--lime)',
  social: 'var(--lavender-soft)',
  content: 'var(--lime)',
  experience: 'var(--terra)',
  editorial: 'var(--lavender)',
  illustration: 'var(--lime)',
  video: 'var(--lavender-soft)',
};

const ROW_TEMPLATES: readonly (readonly string[])[] = [
  ['size-wide', 'size-tall'],
  ['size-sq', 'size-sq', 'size-sq'],
  ['size-half', 'size-half'],
];

function computeAutoSizes(count: number): string[] {
  const sizes: string[] = [];
  let remaining = count;
  let templateIdx = 0;
  while (remaining > 0) {
    const template = ROW_TEMPLATES[templateIdx % ROW_TEMPLATES.length];
    if (template.length <= remaining) {
      sizes.push(...template);
      remaining -= template.length;
      templateIdx++;
    } else if (remaining === 1) {
      sizes.push('size-full');
      remaining = 0;
    } else if (remaining === 2) {
      sizes.push('size-half', 'size-half');
      remaining = 0;
    } else {
      sizes.push('size-sq', 'size-sq', 'size-sq');
      remaining = 0;
    }
  }
  return sizes;
}

function resolveGridSize(item: Project, filterKey: string): string | undefined {
  const g = item.gridSize;
  if (!g) return undefined;
  return typeof g === 'string' ? g : g[filterKey];
}

// Pinned projects (via `gridSize`) keep their forced size for the given filter;
// everything else auto-fills complete rows around them so no card is ever left
// orphaned. A pin only tied to one filter key falls back to auto-sizing in
// every other view, since its intended partner may not be there.
function computeSizes(items: Project[], filterKey: string): string[] {
  const sizes: string[] = new Array(items.length);
  let runStart = 0;
  const flushRun = (start: number, end: number) => {
    const runSizes = computeAutoSizes(end - start);
    runSizes.forEach((size, i) => { sizes[start + i] = size; });
  };
  items.forEach((item, i) => {
    const pinned = resolveGridSize(item, filterKey);
    if (pinned) {
      flushRun(runStart, i);
      sizes[i] = pinned;
      runStart = i + 1;
    }
  });
  flushRun(runStart, items.length);
  return sizes;
}

export default function PortfolioPage({ lang, projects, onOpenProject }: PortfolioPageProps) {
  const t = COPY[lang].portfolio;
  // several categories can be on at once; none on = everything ("Todos")
  const [sel, setSel] = useState<string[]>([]);
  const toggle = (key: string) => {
    if (key === 'all') { setSel([]); return; }
    setSel((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]));
  };
  const isOn = (key: string) => (key === 'all' ? sel.length === 0 : sel.includes(key));
  const filter = sel.length === 1 ? sel[0] : 'all';   // for the pinned grid sizes
  const [showTop, setShowTop] = useState(false);
  // phones: once the category row has scrolled away, a "Filtros" button (top right) opens them
  const [filtersAway, setFiltersAway] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const onScroll = () => {
      const row = document.querySelector('.work__filters');
      const grid = document.querySelector('.work__grid');
      if (!row || !grid) return;
      const away = row.getBoundingClientRect().bottom < 60 && grid.getBoundingClientRect().bottom > 120;
      // desktop: the category bar is pinned → its white band reaches up behind the menu too
      setStuck(row.getBoundingClientRect().top <= 77 && grid.getBoundingClientRect().bottom > 160);
      setFiltersAway(away);
      if (!away) setFiltersOpen(false);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const filtered = sel.length === 0 ? projects : projects.filter((p) => p.cats.some((c) => sel.includes(c)));
  const sizes = computeSizes(filtered, filter);

  return (
    <div className="route-enter">
      <WorkTornado lang={lang} projects={projects} onOpenProject={onOpenProject} />

      <section className="work container">
        <div className={`work__filters${stuck ? ' is-stuck' : ''}`}>
          <p className="work__filters-hint">
            {lang === 'es'
              ? 'Puedes elegir varias categorías a la vez. Para quitar una, vuelve a hacerle clic.'
              : 'You can pick several categories at once. To remove one, click it again.'}
          </p>
          {FILTER_KEYS.map((key) => (
            <button
              key={key}
              className={`chip${isOn(key) ? ' chip--active' : ''}`}
              style={{ '--chip-color': FILTER_COLORS[key] } as React.CSSProperties}
              onClick={() => toggle(key)}
              aria-pressed={isOn(key)}
            >
              {t.filters[key as keyof typeof t.filters]}
            </button>
          ))}
        </div>

        <div className="work__grid">
          {filtered.map((p, i) => (
            <article
              key={p.id}
              data-pid={p.id}
              className={`work-card ${sizes[i]}${p.detail ? ' has-detail' : ''}`}
              onClick={p.detail ? () => onOpenProject(p.id) : undefined}
              role={p.detail ? 'button' : undefined}
              tabIndex={p.detail ? 0 : undefined}
            >
              <div className={`work-card__media${p.coverFit === 'contain' ? ' work-card__media--contain' : ''}`}>
                <Image
                  src={p.cover}
                  alt={p.title[lang]}
                  fill
                  sizes="(max-width: 820px) 100vw, 80vw"
                  style={{ objectFit: p.coverFit ?? 'cover' }}
                />
                <div className="work-card__scrim" />
                <div className="work-card__tag">
                  <span className="work-card__tag-label">{p.title[lang]}</span>
                  <span className="work-card__tag-arrow" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M3.5 10.5l7-7M5 3.5h5.5V9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* phones: floating filter button + dropdown */}
      <div className={`work-ffab${filtersAway ? ' is-on' : ''}${filtersOpen ? ' is-open' : ''}`}>
        <button className="work-ffab__btn" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M4.5 8h7M7 12h2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          {sel.length === 0
            ? (lang === 'es' ? 'Filtros' : 'Filters')
            : sel.length === 1 ? t.filters[sel[0] as keyof typeof t.filters] : `${lang === 'es' ? 'Filtros' : 'Filters'} (${sel.length})`}
        </button>
        <div className="work-ffab__panel" aria-hidden={!filtersOpen}>
          {FILTER_KEYS.map((key) => (
            <button
              key={key}
              className={`chip${isOn(key) ? ' chip--active' : ''}`}
              style={{ '--chip-color': FILTER_COLORS[key] } as React.CSSProperties}
              tabIndex={filtersOpen ? 0 : -1}
              onClick={() => {
                toggle(key);
                const g = document.querySelector('.work__grid');
                if (g) window.scrollTo({ top: g.getBoundingClientRect().top + window.scrollY - 90, behavior: 'smooth' });
              }}
              aria-pressed={isOn(key)}
            >
              {t.filters[key as keyof typeof t.filters]}
            </button>
          ))}
        </div>
      </div>


      <button
        className={`back-to-top${showTop ? ' is-on' : ''}`}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-hidden={!showTop}
      >
        ↑ {t.backToTop}
      </button>
    </div>
  );
}
