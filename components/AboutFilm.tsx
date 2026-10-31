'use client';

import { useEffect, useRef, useState } from 'react';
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
  const [soundOn, setSoundOn] = useState(false);
  // null until mounted, so the video only mounts once the query is resolved.
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  // Keep the DOM property in sync: the muted attribute alone does not always unmute.
  useEffect(() => {
    const video = videoRef.current;
    if (video) video.muted = !soundOn;
  }, [soundOn]);

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    if (soundOn) {
      video.muted = true;
      setSoundOn(false);
      return;
    }
    // Unmuting counts as a user gesture, so browsers allow playback with audio.
    video.muted = false;
    video.currentTime = 0;
    video.play().catch(() => {});
    setSoundOn(true);
  };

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
          {reduceMotion === false && (
            <button
              type="button"
              className="about-film__sound"
              onClick={toggleSound}
              aria-pressed={soundOn}
              aria-label={soundOn ? t.filmSoundOff : t.filmSoundOn}
            >
              <span aria-hidden="true" className="about-film__sound-icon">
                {soundOn ? '❙❙' : '▶'}
              </span>
              <span className="about-film__sound-label">
                {soundOn ? t.filmSoundOff : t.filmSoundOn}
              </span>
            </button>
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
