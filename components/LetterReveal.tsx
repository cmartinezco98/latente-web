'use client';

import { useEffect, useMemo, useRef } from 'react';

/*
 * Letter-by-letter reveal — same recipe as the strapline on vivmgmt.com:
 *   each letter goes from { opacity 0, scale 0.6, rotate random(-20°, 20°) }
 *   to { opacity 1, scale 1, rotate 0 }, ease "power4.out", stagger 0.03,
 *   tied to the scroll (scrub): it starts when the text's top reaches the bottom
 *   of the screen and finishes when its bottom reaches 30% from the top.
 * `text` uses the site's markers: {{semibold}} and [[big italic]].
 */
const STAGGER = 0.03;
const DURATION = 0.5;

export default function LetterReveal({ text, className, start = 1, end = 0.3, pinIn }: {
  text: string; className?: string;
  /** reveal starts when the text's top reaches this fraction of the screen height (1 = bottom) */
  start?: number;
  /** …and finishes when the text's bottom reaches this fraction */
  end?: number;
  /** if set, the text is pinned inside this ancestor (CSS sticky) and the reveal
   *  follows the scroll through it instead of the text's own position */
  pinIn?: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);

  // Split into words (across styled segments, so punctuation stays glued to its word)
  // → letters, each letter keeping its style and a fixed random tilt.
  const { words, rots } = useMemo(() => {
    let n = 0;
    let seed = 7;
    const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    const rots: number[] = [];
    type L = { ch: string; i: number; kind: string };
    const words: (L[] | string)[] = [];
    let cur: L[] = [];
    text.split(/(\{\{.*?\}\}|\[\[.*?\]\])/).filter(Boolean).forEach((seg) => {
      const kind = seg.startsWith('{{') ? 'semi' : seg.startsWith('[[') ? 'big' : 'plain';
      const body = kind === 'plain' ? seg : seg.slice(2, -2);
      for (const ch of body) {
        if (/\s/.test(ch)) { if (cur.length) words.push(cur); cur = []; words.push(' '); }
        else { rots.push(-20 + rand() * 40); cur.push({ ch, i: n++, kind }); }
      }
    });
    if (cur.length) words.push(cur);
    return { words, rots };
  }, [text]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Line-by-line reveal: words are grouped into the lines the browser wrapped them into;
    // each line rises from below and fades in, one after another, following the scroll.
    const words = [...el.querySelectorAll<HTMLElement>('.lr-word')];
    el.querySelectorAll<HTMLElement>('.lr-letter').forEach((l) => { l.style.opacity = '1'; l.style.transform = 'none'; });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      words.forEach((w) => { w.style.opacity = '1'; w.style.transform = 'none'; });
      return;
    }
    let lineOf: number[] = [];
    let nLines = 1;
    const measureLines = () => {
      const tops: number[] = [];
      lineOf = words.map((w) => {
        const t = w.offsetTop;
        let k = tops.findIndex((x) => Math.abs(x - t) < 6);
        if (k < 0) { tops.push(t); k = tops.length - 1; }
        return k;
      });
      nLines = Math.max(tops.length, 1);
    };
    measureLines();
    const LSTAGGER = 0.22, LDUR = 0.5;
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      let p: number;
      const box = pinIn ? el.closest<HTMLElement>(pinIn) : null;
      if (box) {
        // 0 when the pin starts, 1 a little before it ends (so the full paragraph holds a moment)
        const b = box.getBoundingClientRect();
        p = Math.min(Math.max(-b.top / ((box.offsetHeight - vh) * 0.85), 0), 1);
      } else {
        const r = el.getBoundingClientRect();
        p = Math.min(Math.max((start * vh - r.top) / ((start - end) * vh + r.height), 0), 1);
      }
      const total = (nLines - 1) * LSTAGGER + LDUR;
      const t = p * total;
      words.forEach((w, i) => {
        const x = Math.min(Math.max((t - lineOf[i] * LSTAGGER) / LDUR, 0), 1);
        const e = 1 - Math.pow(1 - x, 3);
        w.style.opacity = String(e);
        w.style.transform = e >= 1 ? 'none' : `translateY(${(1 - e) * 0.9}em)`;
      });
    };
    const onResize = () => { measureLines(); if (!raf) raf = requestAnimationFrame(update); };
    document.fonts?.ready.then(onResize);
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [rots, start, end, pinIn]);

  const cls: Record<string, string> = { semi: ' home-hero__semi', big: ' home-hero__big', plain: '' };

  return (
    <p ref={ref} className={className} aria-label={text.replace(/\{\{|\}\}|\[\[|\]\]/g, '')}>
      <span aria-hidden="true">
        {words.map((w, wi) => typeof w === 'string' ? w : (
          <span key={wi} className="lr-word" style={{ opacity: 0 }}>
            {w.map((l) => (
              <span key={l.i} className={`lr-letter${cls[l.kind]}`}>{l.ch}</span>
            ))}
          </span>
        ))}
      </span>
    </p>
  );
}
