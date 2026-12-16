'use client';

import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';

/*
 * Services as a wheel of cards (like a fan / turning dial): the card in front is upright and
 * big, the ones beside it tilt and drop along an arc, and only about three are really in view.
 * It turns as you scroll the page, with the trackpad sideways, by dragging or by clicking a
 * side card. Hovering the front card turns it into a project of that service; clicking it
 * takes you to that service on the Servicios page.
 */

type Card = { id: string; service: { es: string; en: string }; project: string; title: string; img: string };

const CARDS: Card[] = [
  { id: 'branding', service: { es: 'Branding', en: 'Branding' },                  project: 'jolgorio',             title: 'Jolgorio',                 img: '/assets/portfolio/galeria/20-jolgorio.webp' },
  { id: 'editorial', service: { es: 'Diseño editorial', en: 'Editorial design' },  project: 'revista-indice',       title: 'Revista Índice',           img: '/assets/portfolio/galeria/04-revista-indice.webp' },
  { id: 'web', service: { es: 'Diseño web', en: 'Web design' },              project: 'entre-nubes',          title: 'Entre nubes y eucaliptos', img: '/assets/portfolio/entre-nubes/website-mockup.webp' },
  { id: 'photo', service: { es: 'Fotografía', en: 'Photography' },             project: 'tanto-y-mas',          title: 'Tanto y más',              img: '/assets/portfolio/galeria/02-tanto-y-mas.webp' },
  { id: 'social', service: { es: 'Contenido & Redes', en: 'Content & Social' }, project: 'mieliflora',           title: 'MieliFlora',               img: '/assets/portfolio/mieliflora/card-mockup.webp' },
  { id: 'experience', service: { es: 'Experiencia', en: 'Experience' },             project: 'merch-cultura-caribe', title: 'Merch cultura Caribe',     img: '/assets/portfolio/galeria/19-merch-cultura-caribe.webp' },
];
// one colour per card: morado, verde, lila and some naranja
const COLORS = [
  { bg: 'var(--lavender)', fg: '#FFFFFF' },
  { bg: 'var(--lime)', fg: 'var(--ink)' },
  { bg: 'var(--lavender-soft)', fg: 'var(--ink)' },
  { bg: 'var(--terra)', fg: '#FFFFFF' },
  { bg: 'var(--lime)', fg: 'var(--ink)' },
  { bg: 'var(--terra)', fg: '#FFFFFF' },
];

const N = CARDS.length;
const wrap = (d: number) => ((d % N) + N + N / 2) % N - N / 2;   // → [-N/2, N/2)

export default function ServicesWheel({ lang, onOpenService, items }: { lang: Lang; onOpenService?: (id: string) => void; items?: readonly string[] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(0);        // rendered position (float)
  const target = useRef(0);
  const cur = useRef(0);
  const idle = useRef<number | null>(null);
  const drag = useRef<{ x: number; t: number; moved: number } | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 720px)');
    const on = () => setIsMobile(mq.matches);
    on(); mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // smooth follow of the target, snapping to the nearest card when the hand lets go
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const d = target.current - cur.current;
      if (Math.abs(d) > 0.0005) { cur.current += d * 0.12; setPos(cur.current); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const settle = () => {
    if (idle.current) window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => { target.current = Math.round(target.current); }, 140);
  };

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;     // vertical scroll keeps scrolling the page
      e.preventDefault();
      target.current += e.deltaX / 320;
      settle();
    };
    // scrolling the page also turns the wheel while it is on screen
    let lastY = window.scrollY;
    const onScroll = () => {
      const dy = window.scrollY - lastY; lastY = window.scrollY;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      target.current += dy / 260;
      settle();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { el.removeEventListener('wheel', onWheel); window.removeEventListener('scroll', onScroll); };
  }, []);

  const step = isMobile ? 190 : 300;   // px of drag per card
  const onDown = (e: React.PointerEvent) => { drag.current = { x: e.clientX, t: target.current, moved: 0 }; };
  const onMove = (e: React.PointerEvent) => {
    const g = drag.current; if (!g) return;
    const dx = e.clientX - g.x; g.moved = Math.max(g.moved, Math.abs(dx));
    target.current = g.t - dx / step;
  };
  const onUp = () => { if (drag.current) { drag.current = null; target.current = Math.round(target.current); } };

  const R = isMobile ? 620 : 1000;        // radius of the arc
  const ANG = isMobile ? 19 : 16;          // degrees between cards

  return (
    <section className="wheel" aria-label={lang === 'es' ? 'Servicios' : 'Services'}>
      <div
        className="wheel__stage" ref={stageRef}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp}
      >
        {CARDS.map((c, i) => {
          const d = wrap(i - pos);
          const a = d * ANG * Math.PI / 180;
          const x = Math.sin(a) * R;
          const y = (1 - Math.cos(a)) * R;
          const ad = Math.abs(d);
          const scale = 1 - Math.min(ad, 3) * 0.1;
          const opacity = ad > 2.6 ? 0 : 1 - Math.max(0, ad - 1.3) * 0.65;
          const col = COLORS[i % COLORS.length];
          const isFront = ad < 0.5;
          return (
            <button
              key={c.project}
              className={`wheel__card${isFront ? ' is-front' : ''}`}
              style={{
                transform: `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${d * ANG}deg) scale(${scale})`,
                opacity, zIndex: 100 - Math.round(ad * 10),
                pointerEvents: opacity < 0.2 ? 'none' : 'auto',
                '--bg': col.bg, '--fg': col.fg,
              } as React.CSSProperties}
              tabIndex={ad < 1.5 ? 0 : -1}
              onClick={() => {
                if (drag.current && drag.current.moved > 6) return;
                if (isFront) onOpenService?.(c.id);
                else target.current = Math.round(target.current) + Math.round(d);
              }}
              aria-label={`${c.service[lang]} — ${c.title}`}
            >
              <span className="wheel__face wheel__face--label">
                <span className="wheel__num">{String(i + 1).padStart(2, '0')}</span>
                <span className="wheel__name">{c.service[lang]}</span>
              </span>
              <span className="wheel__face wheel__face--img">
                <img src={c.img} alt="" loading="lazy" draggable={false} />
                <span className="wheel__title">{c.title}</span>
              </span>
            </button>
          );
        })}
      </div>

      {items && <span className="sr-only">{items.join(', ')}</span>}
    </section>
  );
}
