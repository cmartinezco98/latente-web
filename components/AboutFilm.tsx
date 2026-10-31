'use client';

import { useEffect, useRef } from 'react';
import type { Lang } from '@/lib/types';
import { COPY } from '@/lib/data';
import { useMediaQuery } from '@/hooks/useMediaQuery';

interface AboutFilmProps {
  lang: Lang;
}

const VIDEO_SRC = '/assets/nosotros/intro-latente-web-comprimido.mp4';

export default function AboutFilm({ lang }: AboutFilmProps) {
  const t = COPY[lang].about;
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  // null until mounted, so the video only mounts once the query is resolved.
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  // Play only while the section is on screen; pause off-screen to save CPU and data.
  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video || reduceMotion) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.25 }
    );
    io.observe(section);
    return () => io.disconnect();
  }, [reduceMotion]);

  return (
    <section ref={sectionRef} className="about-film">
      <div className="about-film__sticky">
        <div className="about-film__frame">
          {reduceMotion !== null && (
            <video
              ref={videoRef}
              className="about-film__video"
              autoPlay={!reduceMotion}
              controls={reduceMotion}
              muted
              loop
              playsInline
              preload="metadata"
              aria-hidden="true"
            >
              <source src={VIDEO_SRC} type="video/mp4" />
            </video>
          )}
        </div>
        <div className="about-film__copy">
          <span className="about-film__eyebrow">{t.filmEyebrow}</span>
          <p className="about-film__line">{t.filmLine}</p>
        </div>
      </div>
    </section>
  );
}
