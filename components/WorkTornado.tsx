'use client';

import { useEffect, useRef } from 'react';
import type { Lang, Project } from '@/lib/types';

/*
 * Portfolio intro — a "tornado" of project covers (inspired by weflash.studio/projekte):
 * the covers sit on a 3D helix around the viewer and slowly screw upwards around a
 * big centred phrase. Scrolling speeds the spin up and dissolves it, then the
 * filters and the project grid appear below.
 */

const PER_TURN = 6.6;        // cards per full turn (not a whole number, so cards spiral instead of stacking in columns)
const LOOP = 3;              // the covers are repeated so the helix looks full

export default function WorkTornado({ lang, projects, onOpenProject }: {
  lang: Lang;
  projects: Project[];
  onOpenProject: (id: string) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLSpanElement>(null);

  // Covers, repeated, shuffled deterministically so neighbours differ.
  const items = Array.from({ length: LOOP }, (_, r) => projects.map((p, i) => ({ p, k: `${r}-${i}`, primary: r === 0 })))
    .flat();
  const N = items.length;

  useEffect(() => {
    const stage = stageRef.current;
    const section = sectionRef.current;
    const title = titleRef.current;
    if (!stage || !section || !title) return;
    const cards = [...stage.querySelectorAll<HTMLElement>('.tornado__card')];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let phase = 0;
    let last = performance.now();
    let lastScroll = window.scrollY;
    let boost = 0;
    let flyers: Map<string, number> | null = null;
    let raf = 0;

    const frame = (now: number) => {
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      const vw = window.innerWidth, vh = window.innerHeight;
      const mobile = vw <= 720;

      // Scroll progress through the pinned intro (0 → 1)
      const r = section.getBoundingClientRect();
      const p = Math.min(Math.max(-r.top / Math.max(section.offsetHeight - vh, 1), 0), 1);
      const sm = (a: number, b: number) => { const t = Math.min(Math.max((p - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
      const form = sm(0.3, 1);          // covers fly from the helix into the grid
      const extrasOut = sm(0.45, 0.85); // the repeated copies fade away

      // Spin: slow on its own, faster while you scroll (calms down while forming)
      const sy = window.scrollY;
      boost = boost * 0.9 + Math.abs(sy - lastScroll) * 0.004;
      lastScroll = sy;
      if (!reduce) phase += dt * (0.35 + boost) * (1 - form);

      const R = mobile ? vw * 0.62 : vw * 0.52;            // helix radius
      const dy = (mobile ? 0.05 : 0.05) * vh;                // vertical step between cards
      const span = N * dy;
      const baseW = mobile ? vw * 0.58 : Math.min(Math.max(vw * 0.22, 200), 360);
      const baseH = baseW / 1.6;
      const work = document.querySelector<HTMLElement>('.work');
      const done = form >= 0.999;
      // For each project, the copy closest to the middle of the screen is the one that
      // flies into the grid; the choice is frozen while the cards are forming.
      if (form <= 0) flyers = null;
      if (!flyers) {
        flyers = new Map();
        const best = new Map<string, number>();
        cards.forEach((el, i) => {
          let s = (i + phase) % N; if (s < 0) s += N;
          const d = Math.abs(span / 2 - s * dy);
          const id = el.dataset.proj!;
          if (!best.has(id) || d < best.get(id)!) { best.set(id, d); flyers!.set(id, i); }
        });
      }
      cards.forEach((el, i) => {
        // helix position, looping so cards re-enter from the bottom
        let s = (i + phase) % N;
        if (s < 0) s += N;
        const hy = span / 2 - s * dy;
        let a = (s / PER_TURN) * Math.PI * 2;
        a = Math.atan2(Math.sin(a), Math.cos(a));            // −π…π, so it unwinds the short way
        const hx = Math.sin(a) * R;
        const hz = -Math.cos(a) * R;
        const facing = Math.cos(a);
        const edge = Math.max(0, 1 - Math.max(0, Math.abs(hy) - vh * 0.45) / (vh * 0.25));
        const hop = Math.max(0, Math.min(1, (facing + 0.15) / 0.45)) * edge;

        const pid = flyers!.get(el.dataset.proj!) === i ? el.dataset.proj : undefined;
        const target = pid ? document.querySelector<HTMLElement>(`.work__grid [data-pid="${pid}"]`) : null;
        let x = hx, y = hy, z = hz, rot = -a, w = baseW, h = baseH, op = hop;
        if (target && form > 0) {
          // where this project's card sits in the grid right now (screen coords → stage coords)
          // aim for where the card WILL be when the intro ends (the grid is still rising)
          const t = target.getBoundingClientRect();
          const remaining = Math.max(0, section.offsetTop + section.offsetHeight - vh - window.scrollY);
          const tx = t.left + t.width / 2 - vw / 2, ty = t.top - remaining + t.height / 2 - vh / 2;
          // cards whose spot ends up below the screen just fade with the rest of the tornado
          const f = ty - t.height / 2 > vh / 2 ? 0 : form;
          x = hx + (tx - hx) * f; y = hy + (ty - hy) * f; z = Math.min(hz, 0) * (1 - f); rot = -a * (1 - f);
          w = baseW + (t.width - baseW) * f; h = baseH + (t.height - baseH) * f;
          op = f > 0 ? hop + (1 - hop) * Math.min(f * 2.5, 1) : hop * (1 - extrasOut);
        } else if (!target) {
          op = hop * (1 - extrasOut);
        }
        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
        el.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${z}px) rotateY(${rot}rad)`;
        el.style.opacity = op.toFixed(3);
        el.style.visibility = op < 0.02 || done ? 'hidden' : 'visible';
        el.style.pointerEvents = op > 0.6 && form < 0.05 ? 'auto' : 'none';
      });
      // hand-off: the real grid (and the category menu) show once the covers have landed
      if (work) {
        work.classList.toggle('is-forming', !done);
        const filters = work.querySelector<HTMLElement>('.work__filters');
        if (filters) { const fo = sm(0.6, 0.95); filters.style.opacity = String(fo); filters.style.transform = `translateY(${(1 - fo) * 20}px)`; }
      }
      title.style.opacity = String(1 - sm(0.2, 0.5));
      if (hintRef.current) hintRef.current.style.opacity = String(1 - Math.min(p / 0.15, 1));
      title.style.transform = `translate(-50%, -50%) scale(${1 + p * 0.15})`;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      const work = document.querySelector<HTMLElement>('.work');
      work?.classList.remove('is-forming');
    };
  }, [N]);

  return (
    <section ref={sectionRef} className="tornado" aria-label={lang === 'es' ? 'Proyectos' : 'Projects'}>
      <div className="tornado__sticky">
        <div ref={stageRef} className="tornado__stage">
          {items.map(({ p, k }) => (
            <button key={k} className="tornado__card" data-proj={p.id} onClick={() => onOpenProject(p.id)} aria-label={p.title[lang]} tabIndex={-1}>
              <img src={p.cover} alt="" loading="lazy" />
            </button>
          ))}
        </div>
        <div ref={titleRef} className="tornado__title">
          {lang === 'es'
            ? <h1>Proyectos<br /><em>Latentes</em></h1>
            : <h1>Latent<br /><em>Projects</em></h1>}
        </div>
        <span ref={hintRef} className="tornado__hint" aria-hidden="true">{lang === 'es' ? 'Desliza para ver todo' : 'Scroll to see all'} ↓</span>
      </div>
    </section>
  );
}
