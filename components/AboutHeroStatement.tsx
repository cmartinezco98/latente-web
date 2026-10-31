'use client';

import { useEffect, useRef } from 'react';
import type { Lang } from '@/lib/types';
import { COPY } from '@/lib/data';
import { useMediaQuery } from '@/hooks/useMediaQuery';

interface AboutHeroStatementProps {
  lang: Lang;
}

// Each line reaches full opacity over its own slice of the pinned scroll.
const LINE_RANGES = [
  [0.05, 0.45],
  [0.4, 0.8],
] as const;

// The lavender block beside the video grows in first, before the text.
const BLOCK_RANGE = [0, 0.25] as const;

// The video frame scales up across almost the whole pinned scroll, like moving closer.
const VIDEO_RANGE = [0.05, 0.9] as const;

const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1);

export default function AboutHeroStatement({ lang }: AboutHeroStatementProps) {
  const t = COPY[lang].about;
  const statementRef = useRef<HTMLParagraphElement>(null);
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  // Drives the reveal from scroll progress, so the text fades in as the hero pins.
  useEffect(() => {
    const el = statementRef.current;
    if (!el || reduceMotion) return;

    const section = el.closest('.about-hero') as HTMLElement | null;
    if (!section) return;

    let frame = 0;

    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const range = rect.height - window.innerHeight;
      const progress = range > 0 ? clamp01(-rect.top / range) : 1;

      // Vars live on the section so both the statement and the photo block inherit them.
      section.style.setProperty('--pbg', String(clamp01((progress - BLOCK_RANGE[0]) / (BLOCK_RANGE[1] - BLOCK_RANGE[0]))));
      section.style.setProperty('--pvid', String(clamp01((progress - VIDEO_RANGE[0]) / (VIDEO_RANGE[1] - VIDEO_RANGE[0]))));
      LINE_RANGES.forEach(([start, end], i) => {
        section.style.setProperty(`--p${i + 1}`, String(clamp01((progress - start) / (end - start))));
      });
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reduceMotion]);

  return (
    <p ref={statementRef} className="about-hero__statement">
      {t.photoCaption.split('\n').map((line, i) => (
        <span key={i} className={i > 0 ? 'about-hero__statement-big' : undefined}>{line}</span>
      ))}
    </p>
  );
}
