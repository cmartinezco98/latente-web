'use client';

import { useEffect, useRef, useState } from 'react';
import type { Lang, ServiceItem } from '@/lib/types';
import { PROJECTS } from '@/lib/data';
import GlossaryTerm from '@/components/GlossaryTerm';

/*
 * Services as a stack of big cards (inspired by expandmarketing.io/#services):
 * each card sticks near the top while the next one slides over it, like a deck.
 * Clicking a card flips it: the back has the service description on the left and
 * a slideshow of portfolio pieces of that kind on the right.
 */

const COLORS = [
  { bg: 'var(--lavender)',      fg: '#FFFFFF',      glow: '#B9B4FF' },   // morado
  { bg: 'var(--lime)',          fg: 'var(--ink)',   glow: '#FFFFFF' },   // verde
  { bg: 'var(--lavender-soft)', fg: 'var(--ink)',   glow: '#FFFFFF' },   // lila
];

// which portfolio images show on the back of each service (each one links to its project)
type Media = { src: string; video?: boolean; project?: string };
const cover = (id: string) => PROJECTS.find((p) => p.id === id)?.cover ?? '';
// byCat('branding', '!alana') → every branding project except Alana, with its cover
const byCat = (...args: string[]) => {
  const cats = args.filter((a) => !a.startsWith('!'));
  const skip = args.filter((a) => a.startsWith('!')).map((a) => a.slice(1));
  return PROJECTS.filter((p) => !skip.includes(p.id) && p.cats.some((c) => cats.includes(c))).map((p) => ({ src: p.cover, project: p.id }));
};
const MEDIA: Record<string, Media[]> = {
  // (La Enoteca de Dani uses an inside photo: its cover's lettering gets cropped here)
  branding: byCat('branding', '!alana', '!guale').map((m) => (m.src.includes('03-la-enoteca-de-dani') ? { ...m, src: '/assets/portfolio/enoteca-dani/11.webp' } : m)),
  editorial: byCat('editorial', '!lovely'),
  web: [
    { src: '/assets/portfolio/entre-nubes/website-mockup.webp', project: 'entre-nubes' },
    { src: '/assets/portfolio/entre-nubes/logo-lockup.webp', project: 'entre-nubes' },
  ],
  // photography: real photographs only, none repeated from another service
  photo: [
    { src: cover('tanto-y-mas'), project: 'tanto-y-mas' },
    { src: '/assets/portfolio/alana/6.webp', project: 'alana' },
    { src: '/assets/portfolio/artistas-y-pandemia/5.webp', project: 'artistas-y-pandemia' },
    { src: '/assets/portfolio/mieliflora/card.webp', project: 'mieliflora' },
    { src: '/assets/portfolio/artistas-y-pandemia/7.webp', project: 'artistas-y-pandemia' },
  ].filter((m) => m.src),
  // content & social: centred compositions, so nothing important gets cropped in the card
  social: [
    { src: '/assets/portfolio/alana/3.webp', project: 'alana' },
    { src: '/assets/portfolio/indice/8.webp', project: 'indice' },
    { src: '/assets/portfolio/mieliflora/4.webp', project: 'mieliflora' },
    { src: '/assets/portfolio/cada-vez-mas-cerca-de-la-pension/6.webp', project: 'cada-vez-mas-cerca-de-la-pension' },
  ],
  experience: [1, 2, 3].map((n) => ({ src: `/assets/home/carita/carita-${n}.mp4`, video: true })),
};

// slideshow on the back of a card: plays on its own, subtle arrows to step through,
// and "Ver proyecto" on hover to open the piece that is showing
function Slideshow({ items, on, lang, onOpenProject }: { items: Media[]; on: boolean; lang: Lang; onOpenProject?: (id: string) => void }) {
  const [i, setI] = useState(0);
  const [tick, setTick] = useState(0);          // restarts the timer after a manual step
  useEffect(() => {
    if (!on || items.length < 2) return;
    const t = window.setInterval(() => setI((x) => (x + 1) % items.length), 3200);
    return () => window.clearInterval(t);
  }, [on, items.length, tick]);
  const step = (d: number) => { setI((x) => (x + d + items.length) % items.length); setTick((t) => t + 1); };
  const cur = items[i];
  return (
    <div className="svc-show">
      {items.map((m, k) => (
        m.video
          ? <video key={m.src + k} className={`svc-show__item${k === i ? ' is-on' : ''}`} src={m.src} autoPlay muted loop playsInline />
          : <img key={m.src + k} className={`svc-show__item${k === i ? ' is-on' : ''}`} src={m.src} alt="" loading="lazy" />
      ))}
      {items.length > 1 && (
        <>
          <button className="svc-show__arrow svc-show__arrow--l" onClick={() => step(-1)} aria-label={lang === 'es' ? 'Anterior' : 'Previous'}>‹</button>
          <button className="svc-show__arrow svc-show__arrow--r" onClick={() => step(1)} aria-label={lang === 'es' ? 'Siguiente' : 'Next'}>›</button>
        </>
      )}
      {cur?.project && onOpenProject && (
        <button className="svc-show__open" onClick={() => onOpenProject(cur.project!)}>
          {lang === 'es' ? 'Ver proyecto' : 'See project'} ↗
        </button>
      )}
    </div>
  );
}

function ServiceCard({ s, idx, lang, covered, onGo, onOpenProject }: { s: ServiceItem; idx: number; lang: Lang; covered: boolean; onGo: () => void; onOpenProject?: (id: string) => void }) {
  const c = COLORS[idx % COLORS.length];
  const [flipped, setFlipped] = useState(false);
  const [settled, setSettled] = useState(false); // after the flip, drop the 3D transform (keeps tooltips working)

  const flip = () => {
    setSettled(false);
    requestAnimationFrame(() => setFlipped((f) => !f));
  };
  useEffect(() => {
    if (!flipped) { setSettled(false); return; }
    const t = window.setTimeout(() => setSettled(true), 750);
    return () => window.clearTimeout(t);
  }, [flipped]);

  return (
    <article
      className={`svc-flip${flipped ? ' is-flipped' : ''}${settled ? ' is-settled' : ''}${covered ? ' is-covered' : ''}`}
      style={{ '--i': idx, '--svc-bg': c.bg, '--svc-fg': c.fg, '--svc-glow': c.glow } as React.CSSProperties}
    >
      {/* tab: once the next card slides over this one, its name shows in the strip left
          visible at the top — click it to scroll back to this service */}
      <button className="svc-tab" onClick={onGo} tabIndex={covered ? 0 : -1} aria-hidden={!covered}>
        <span className="svc-tab__num">{s.n}</span>
        <span className="svc-tab__name">{s.t}</span>
        <span className="svc-tab__go" aria-hidden="true">↑</span>
      </button>
      <div className="svc-flip__inner">
        {/* front */}
        <button className="svc-face svc-face--front" onClick={flip} aria-expanded={flipped} aria-label={s.t}>
          <span className="svc-face__num">{s.n}</span>
          <h3 className="svc-face__title">{s.t}</h3>
          <span className="svc-face__hint">{lang === 'es' ? 'Toca para ver más' : 'Tap to see more'} ↻</span>
        </button>

        {/* back */}
        <div className="svc-face svc-face--back" aria-hidden={!flipped}>
          <div className="svc-back__text">
            <span className="svc-face__num">{s.n}</span>
            <h3 className="svc-back__title">{s.t}</h3>
            <p className="svc-back__desc">
              {s.intro
                ? s.intro.map((seg, gi) =>
                    typeof seg === 'string'
                      ? <span key={gi}>{seg}</span>
                      : <GlossaryTerm key={gi} term={seg.term} definition={s.glossary?.[seg.term] ?? ''} tipBg={c.bg} tipFg={c.fg} />)
                : s.d}
            </p>
          </div>
          <Slideshow items={MEDIA[s.id] ?? []} on={flipped} lang={lang} onOpenProject={onOpenProject} />
          <button className="svc-back__close" onClick={flip} aria-label={lang === 'es' ? 'Volver' : 'Back'}>×</button>
        </div>
      </div>
    </article>
  );
}

export default function ServiceStack({ items, lang, endCard, onOpenProject }: { items: ServiceItem[]; lang: Lang; endCard?: React.ReactNode; onOpenProject?: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [covered, setCovered] = useState<boolean[]>(() => items.map(() => false));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => {
      const cards = Array.from(el.querySelectorAll(':scope > .svc-flip')) as HTMLElement[];
      const next = cards.map((card, i) => {
        const nx = cards[i + 1];
        if (!nx) return false;
        // covered once the next card has slid up into its own sticky spot over this one
        return nx.getBoundingClientRect().top < card.getBoundingClientRect().top + card.offsetHeight * 0.5;
      });
      setCovered((prev) => (prev.length === next.length && prev.every((v, i) => v === next[i]) ? prev : next));
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => { window.removeEventListener('scroll', check); window.removeEventListener('resize', check); };
  }, [items.length]);

  // arriving from the home wheel: jump to the service that was clicked
  useEffect(() => {
    let id: string | null = null;
    try { id = sessionStorage.getItem('latente-svc'); sessionStorage.removeItem('latente-svc'); } catch {}
    if (!id) return;
    const i = items.findIndex((s) => s.id === id);
    if (i < 0) return;
    const t = window.setTimeout(() => go(i, 'auto'), 120);
    return () => window.clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // scroll back to where card i sits on its own, before the next one covers it
  const go = (i: number, behavior: ScrollBehavior = 'smooth') => {
    const el = ref.current;
    if (!el) return;
    const cards = Array.from(el.querySelectorAll(':scope > .svc-flip')) as HTMLElement[];
    const gap = parseFloat(getComputedStyle(el).rowGap) || 0;
    let y = el.getBoundingClientRect().top + window.scrollY;
    for (let k = 0; k < i; k++) y += cards[k].offsetHeight + gap;   // card margins cancel out (see CSS)
    const stickyTop = parseFloat(getComputedStyle(cards[i]).top) || 0;
    window.scrollTo({ top: y - stickyTop, behavior });
  };

  return (
    <div className="svc-stack" ref={ref} style={{ '--n': items.length + (endCard ? 1 : 0) } as React.CSSProperties}>
      {items.map((s, i) => <ServiceCard key={s.id} s={s} idx={i} lang={lang} covered={covered[i]} onGo={() => go(i)} onOpenProject={onOpenProject} />)}
      {/* the closing call is the last card of the deck */}
      {endCard && (
        <article className="svc-flip svc-flip--end" style={{ '--i': items.length } as React.CSSProperties}>
          {endCard}
        </article>
      )}
      {/* room after the last card: the staircase of tabs stays pinned a while */}
      <div className="svc-stack__hold" aria-hidden="true" />
    </div>
  );
}
