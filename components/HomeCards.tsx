'use client';

import { useEffect, useRef, useState } from 'react';
import type { Lang, Project } from '@/lib/types';
import { useMediaQuery } from '@/hooks/useMediaQuery';

/*
 * Home "cards wall" — inspired by vivmgmt.com.
 * Big Latente logo sits behind staggered columns of 3:4 project cards.
 * While the section is pinned, scrolling slides the columns upward at
 * slightly different speeds; after that the page continues as normal.
 */

// Most eye-catching image per project, picked to fit a 3:4 card.
const CARD_IMAGES: Record<string, string> = {
  'entre-nubes': '/assets/portfolio/entre-nubes/door-hanger.webp',
  'tanto-y-mas': '/assets/portfolio/tanto-y-mas/6.webp',
  'la-enoteca-de-dani': '/assets/portfolio/enoteca-dani/11.webp',
  'revista-indice': '/assets/portfolio/revista-indice/1.webp',
  'guale': '/assets/portfolio/guale/2.webp',
  'alana': '/assets/portfolio/alana/4.webp',
  'guin-guino': '/assets/portfolio/guin-guino/3.webp',
  'nuggets-fries': '/assets/portfolio/nuggets-fries/8.webp',
  'moiras': '/assets/portfolio/moiras/2.webp',
  'revista-camino-a-china': '/assets/portfolio/revista-camino-a-china/1.webp',
  'lovely': '/assets/portfolio/lovely/11.webp',
  'indice': '/assets/portfolio/indice/7.webp',
  'mieliflora': '/assets/portfolio/mieliflora/card-mockup.webp',
  'artistas-y-pandemia': '/assets/portfolio/artistas-y-pandemia/7.webp',
  'cada-vez-mas-cerca-de-la-pension': '/assets/portfolio/cada-vez-mas-cerca-de-la-pension/12.webp',
  'claudia-sandoval': '/assets/portfolio/claudia-sandoval/4.webp',
  'conversaciones-en-la-mesa': '/assets/portfolio/conversaciones-en-la-mesa/5.webp',
  'educapaz': '/assets/portfolio/educapaz/9.webp',
  'merch-cultura-caribe': '/assets/portfolio/merch-cultura-caribe/7.webp',
  'jolgorio': '/assets/portfolio/jolgorio/8.webp',
  'procrastinador': '/assets/portfolio/procrastinador/5.webp',
};

// Where each column starts (fraction of viewport height).
const COL_START = [0.42, 0.71, 0.71, 0.86, 0.42];

/*
 * Layout per screen size. Both share the same idea: the big Latente logo sits in a
 * white box spanning columns 2–3, filler cards cover the space above it, and
 * "Aquello que cobra vida" fills its own box inside the grid.
 *  - desktop: 5 columns (the outer two cut by the screen edges); tagline in column 4,
 *    to the right of La Enoteca de Dani.
 *  - mobile: 4 columns (outer two cut); tagline in column 3, under the logo,
 *    above La Enoteca de Dani.
 */
type Limit = 'start' | 'logo' | 'tagline';
const LAYOUT = {
  desktop: {
    nCols: 5, cwDiv: 3.85, logoPad: 0.01, logoBottom: 0.69,
    starts: COL_START,
    topLimit: ['start', 'logo', 'logo', 'tagline', 'start'] as Limit[],
    tagline: { col: 3, top: 0.69, bottom: 0.86 },
    travel: [0.45, 0.7, 0.55, 0.75, 0.5],
  },
  mobile: {
    nCols: 4, cwDiv: 2.5, logoPad: 0.03, logoBottom: 0.5,
    starts: [0.4, 0.53, 0.615, 0.4],
    topLimit: ['start', 'logo', 'logo', 'start'] as Limit[],
    // tagline tucked right under the logo, the column's projects start just below it
    tagline: { col: 2, top: 0.485, bottom: 0.615 },
    travel: [0.5, 0.75, 0.6, 0.55],
  },
};

interface Props {
  lang: Lang;
  projects: Project[];
  onOpenProject: (id: string) => void;
  tagline: string;
}

// Desktop: where the top "filler" cards in each column must stop (so they never
// sit on the logo or the tagline). 'logo' = top of the Latente logo,
// 'tagline' = just above "Aquello que cobra vida", 'start' = right on top of the column.

type Card = { id: string; title: string; img: string; anim?: boolean };

// Latente "carita" / logo animations, scattered between the project cards.
const ANIMS: Card[] = [1, 2, 3, 4].map((n) => ({
  id: `carita-${n}`, title: 'Latente', img: `/assets/home/carita/carita-${n}.mp4`, anim: true,
}));
// Latente palette for the random "jump" flashes.
const JUMP_COLORS = ['#7972FA', '#DCD0FC', '#DE5738', '#EDFB8C', '#050504'];

/** Pick filler cards (repeats allowed) so the same project never touches itself
 *  vertically or sits next to its twin in the neighbouring column. */
function buildFillers(cols: Card[][], counts: number[], pool: Card[]): Card[][] {
  const fill: Card[][] = cols.map(() => []);
  let cursor = 7;
  for (let k = 0; k < Math.max(0, ...counts); k++) {          // k = rows upward from the column start
    for (let c = 0; c < cols.length; c++) {
      if (k >= counts[c]) continue;
      const below = k === 0 ? cols[c][0]?.id : fill[c][k - 1].id;
      const near = new Set<string>([
        below,
        fill[c - 1]?.[k]?.id, fill[c - 1]?.[k - 1]?.id, fill[c - 1]?.[k + 1]?.id,
        fill[c + 1]?.[k]?.id, fill[c + 1]?.[k - 1]?.id,
        cols[c - 1]?.[0]?.id, cols[c + 1]?.[0]?.id,
        ...fill[c].map((x) => x.id),
      ].filter(Boolean) as string[]);
      let pick = pool[cursor % pool.length];
      for (let t = 0; t < pool.length && near.has(pick.id); t++) pick = pool[(cursor + t) % pool.length];
      cursor += 5;                                              // jump around the list so it feels mixed
      fill[c].push(pick);
    }
  }
  return fill;
}

export default function HomeCards({ lang, projects, onOpenProject, tagline }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  const colRefs = useRef<(HTMLDivElement | null)[]>([]);
  const taglineRef = useRef<HTMLParagraphElement>(null);
  const [progress, setProgress] = useState(0);
  const [m, setM] = useState({ vh: 900, vw: 1440, cardH: 0, gap: 10, colH: [] as number[] });
  const isMobile = useMediaQuery('(max-width: 720px)');
  const L = isMobile ? LAYOUT.mobile : LAYOUT.desktop;
  const nCols = L.nCols;
  const starts = L.starts;
  const { vh, vw, cardH, gap } = m;

  const cards: Card[] = projects
    .filter((p) => CARD_IMAGES[p.id])
    .map((p) => ({ id: p.id, title: p.title[lang], img: CARD_IMAGES[p.id] }));

  // Main cards: every project exactly once.
  const cols: Card[][] = Array.from({ length: nCols }, () => []);
  cards.forEach((c, i) => cols[i % nCols].push(c));
  // Sprinkle a few animations into the main columns.
  const at = (c: number, afterId: string, a: Card) => {
    const i = cols[c].findIndex((x) => x.id === afterId);
    if (i >= 0) cols[c].splice(i + 1, 0, a);
  };
  if (isMobile) {
    cols[0].splice(1, 0, ANIMS[1]);
    cols[3].splice(2, 0, ANIMS[2]);
  } else {
    at(0, 'entre-nubes', ANIMS[1]);                    // between Entre nubes and Alana
    at(3, 'revista-indice', ANIMS[0]);                 // right of Nuggets & Fries
    at(3, 'artistas-y-pandemia', ANIMS[2]);            // under Artistas y pandemia
    // Extra project (repeat) under Tanto y más, left of Nuggets & Fries
    const jol = cards.find((x) => x.id === 'jolgorio');
    if (jol) at(1, 'tanto-y-mas', jol);
  }

  // Geometry (must match --cw in globals.css).
  const cw = (vw - 3 * gap) / L.cwDiv;
  const logoW = 2 * cw + gap - 2 * L.logoPad * vw;
  const logoH = logoW / 3.83;
  const headerH = isMobile ? 64 : 72;
  const logoTop = Math.max(headerH + 0.015 * vh, L.logoBottom * vh - logoH);
  const logoLeft = cw + gap + L.logoPad * vw;
  const tg = L.tagline;
  const tagPad = isMobile ? 6 : 0.006 * vw;
  const tagStyle = {
    left: tg.col * (cw + gap) + tagPad, width: cw - 2 * tagPad,
    top: tg.top * vh + gap + tagPad, height: (tg.bottom - tg.top) * vh - 2 * gap - 2 * tagPad,
  };

  // Filler cards above the main ones to cover the white space.
  const limitPx = (c: number) =>
    L.topLimit[c] === 'logo' ? logoTop - gap * 2
    : L.topLimit[c] === 'tagline' ? tg.top * vh
    : starts[c] * vh - gap;
  const counts = cols.map((_, c) => (!cardH ? 0 : Math.ceil(Math.max(limitPx(c), 0) / (cardH + gap))));
  const fillers = buildFillers(cols, counts, cards);
  // …and one animation among the filler cards on top, so the first screen feels alive.
  const putAnim = (c: number, k: number, a: Card) => { const f = fillers[c]; if (f?.length) f[Math.min(k, f.length - 1)] = a; };
  if (isMobile) putAnim(2, 0, ANIMS[0]); else putAnim(3, 1, ANIMS[0]);
  // Space between the fillers and the first main card (where logo / tagline live).
  const spacer = cols.map((_, c) => (counts[c] ? Math.max(starts[c] * vh - limitPx(c) - gap, 0) : 0));
  const topBlock = cols.map((_, c) => counts[c] * (cardH + gap) + spacer[c]);

  useEffect(() => {
    const measure = () => {
      const card = wallRef.current?.querySelector<HTMLElement>('.home-card');
      setM({
        vh: window.innerHeight,
        vw: window.innerWidth,
        cardH: card?.offsetHeight ?? 0,
        gap: 10,
        colH: colRefs.current.slice(0, nCols).map((c) => c?.offsetHeight ?? 0),
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    colRefs.current.forEach((c) => c && ro.observe(c));
    window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
  }, [nCols]);

  // Column c starts at y0 (its first main card at starts[c]) and travels up
  // until its last card reaches the bottom of the screen.
  const y0 = cols.map((_, c) => starts[c] * vh - topBlock[c]);
  // Short pinned scroll: one swipe moves the columns a bit (each at its own speed),
  // the next swipe already reaches the statement below.
  const TRAVEL_VH = L.travel;
  const travel = m.colH.map((h, c) => Math.min(Math.max(y0[c] + h - vh, 0), TRAVEL_VH[c] * vh));
  const sectionHeight = vh * 1.8;
  // Columns move during the first ~70% of the pinned scroll; in the last part the
  // lime background of the statement fades in behind the cards while they dissolve,
  // so no card is ever seen cut off when the section ends.
  const smooth = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
  const moveP = smooth(0, 0.5, progress);
  // First bit of scroll: logo + tagline fade out and the cards above them slide down
  // to meet the ones below, closing the white box.
  const closeP = smooth(0, 0.22, progress);
  const limeP = smooth(0.4, 0.7, progress);
  const fadeP = smooth(0.4, 0.75, progress);

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      setProgress(Math.min(Math.max(-r.top / Math.max(total, 1), 0), 1));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [sectionHeight]);

  // Horizontal pan: the wall follows the mouse so edge cards come fully into view.
  useEffect(() => {
    let target = 0.5, current = 0.5, raf = 0;
    const onMove = (e: PointerEvent) => { if (e.pointerType !== 'touch') target = e.clientX / window.innerWidth; };
    const tick = () => {
      current += (target - current) * 0.07;
      const wall = wallRef.current;
      if (wall) {
        const overflow = Math.max(wall.scrollWidth - window.innerWidth, 0);
        wall.style.transform = `translate3d(${-current * overflow}px, 0, 0)`;
      }
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener('pointermove', onMove);
    raf = requestAnimationFrame(tick);
    return () => { window.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf); };
  }, [isMobile]);

  // Make "Aquello que cobra vida" fill its box (between Tanto y más and Revista Índice).
  useEffect(() => {
    const box = taglineRef.current;
    const txt = box?.querySelector('span');
    if (!box || !txt) return;
    const fit = () => {
      txt.style.fontSize = '100px';
      const k = Math.min(box.clientWidth / txt.scrollWidth, box.clientHeight / txt.offsetHeight);
      txt.style.fontSize = `${Math.floor(100 * k * 0.98)}px`;
    };
    fit();
    document.fonts?.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [tagline, isMobile]);

  // Random "jumps": now and then a card on screen hops and flashes a solid Latente colour.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0;
    const jump = () => {
      const wall = wallRef.current;
      if (wall) {
        const visible = [...wall.querySelectorAll<HTMLElement>('.home-card')].filter((el) => {
          const r = el.getBoundingClientRect();
          return !el.dataset.jumping && r.bottom > 60 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
        });
        const el = visible[Math.floor(Math.random() * visible.length)];
        const flash = el?.querySelector<HTMLElement>('.home-card__flash');
        if (el && flash) {
          // Web Animations (not CSS classes) so React re-renders never cut them short.
          el.dataset.jumping = '1';
          const color = JUMP_COLORS[Math.floor(Math.random() * JUMP_COLORS.length)];
          el.animate(
            [{ transform: 'translateY(0)' }, { transform: 'translateY(-22px)', offset: 0.25 },
             { transform: 'translateY(4px)', offset: 0.55 }, { transform: 'translateY(0)' }],
            { duration: 1100, easing: 'cubic-bezier(.3,.7,.2,1)' });
          flash.animate(
            [{ opacity: 0, backgroundColor: color }, { opacity: 1, backgroundColor: color, offset: 0.18 },
             { opacity: 1, backgroundColor: color, offset: 0.7 }, { opacity: 0, backgroundColor: color }],
            { duration: 1100, easing: 'ease-in-out' }).onfinish = () => { delete el.dataset.jumping; };
        }
      }
      timer = window.setTimeout(jump, 1800 + Math.random() * 1800);
    };
    // "Hola" wave: the cards on screen hop one after another, left to right,
    // each flashing a Latente colour — subtle, like a greeting.
    let waveTimer = 0;
    const wave = () => {
      const wall = wallRef.current;
      if (wall) {
        const visible = [...wall.querySelectorAll<HTMLElement>('.home-card')]
          .map((el) => ({ el, r: el.getBoundingClientRect() }))
          .filter(({ el, r }) => !el.dataset.jumping && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth)
          .sort((a, b) => a.r.left - b.r.left || a.r.top - b.r.top);
        visible.forEach(({ el, r }) => {
          const flash = el.querySelector<HTMLElement>('.home-card__flash');
          if (!flash) return;
          const delay = (r.left / window.innerWidth) * 700 + (r.top / window.innerHeight) * 120;
          const color = JUMP_COLORS[Math.floor(Math.random() * JUMP_COLORS.length)];
          el.dataset.jumping = '1';
          el.animate(
            [{ transform: 'translateY(0)' }, { transform: 'translateY(-10px)', offset: 0.35 }, { transform: 'translateY(0)' }],
            { duration: 650, delay, easing: 'cubic-bezier(.3,.7,.2,1)' });
          flash.animate(
            [{ opacity: 0, backgroundColor: color }, { opacity: 0.9, backgroundColor: color, offset: 0.3 },
             { opacity: 0.9, backgroundColor: color, offset: 0.55 }, { opacity: 0, backgroundColor: color }],
            { duration: 650, delay, easing: 'ease-in-out' }).onfinish = () => { delete el.dataset.jumping; };
        });
      }
      waveTimer = window.setTimeout(wave, 9000);
    };
    waveTimer = window.setTimeout(wave, 900);
    timer = window.setTimeout(jump, 3500);
    return () => { window.clearTimeout(timer); window.clearTimeout(waveTimer); };
  }, []);

  const renderCard = (c: Card, key: string, eager: boolean) => c.anim ? (
    <div key={key} className="home-card home-card--anim" aria-hidden="true">
      <video className="home-card__img" src={c.img} autoPlay muted loop playsInline preload="auto" />
      <span className="home-card__flash" />
    </div>
  ) : (
    <button key={key} className="home-card" onClick={() => onOpenProject(c.id)} aria-label={c.title}>
      <img src={c.img} alt="" loading={eager ? 'eager' : 'lazy'} className="home-card__img" />
      <span className="home-card__flash" />
      <span className="home-card__label">{c.title}</span>
    </button>
  );

  return (
    <section
      ref={sectionRef}
      className="home-cards"
      aria-label="Latente — proyectos"
    >
      <div className="home-cards__sticky">
        <div className="home-cards__lime" style={{ opacity: limeP }} aria-hidden="true" />
        <div className="home-cards__fade" style={{ opacity: 1 - fadeP, filter: fadeP > 0.01 ? `blur(${fadeP * 6}px)` : undefined }}>
        <div ref={wallRef} className="home-cards__cols" style={{ '--cols': nCols } as React.CSSProperties}>
          {/* Logo + tagline live inside the wall so they pan sideways with the cards,
              but stay put vertically while the cards scroll over them. */}
          <img src="/assets/logo-latente-negro.svg" alt="Latente" className="home-cards__logo"
            style={{ left: logoLeft, top: logoTop, width: logoW, opacity: 1 - closeP, transform: `scale(${1 - 0.08 * closeP})` }} />
          <p ref={taglineRef} className="home-cards__tagline" style={{ ...tagStyle, opacity: 1 - closeP }}><span>{tagline}</span></p>
          {cols.map((col, ci) => (
            <div
              key={ci}
              ref={(el) => { colRefs.current[ci] = el; }}
              className="home-cards__col"
              style={{ transform: `translateY(${y0[ci] - moveP * (travel[ci] ?? 0) - fadeP * 0.12 * vh}px)` }}
            >
              <div className="home-cards__fillers" style={{ transform: `translateY(${closeP * Math.max(spacer[ci] - gap, 0)}px)` }}>
                {[...fillers[ci]].reverse().map((c, i) => renderCard(c, `top-${i}-${c.id}`, true))}
              </div>
              {spacer[ci] > 0 && <div className="home-cards__spacer" style={{ height: spacer[ci] - gap }} aria-hidden="true" />}
              {col.map((c, i) => renderCard(c, c.id, i < 2))}
            </div>
          ))}
        </div>
        </div>
      </div>
    </section>
  );
}
