'use client';

import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import { FACE_CIRCLES, FACE_PATHS, FACE_VIEWBOX } from '@/lib/face-paths';

/*
 * Opening of "Nosotros" (inspired by further.group): a pinned screen with one phrase,
 * "Creamos marcas latentes". As you scroll, the intro video rises from below, grows and
 * settles in the middle over the phrase, then the page carries on.
 */

const VIDEO = '/assets/nosotros/intro-latente.mp4?v=3';
const POSTER = '/assets/nosotros/intro-latente-poster.webp?v=3';

// a carita in a circle: pops in, floats, and only the eyes blink
function Carita({ side }: { side: 'l' | 'r' }) {
  return (
    <span className={`about-reveal__face about-reveal__face--${side}`} aria-hidden="true">
      <span className="about-reveal__face-bob">
        <svg viewBox={`0 0 ${FACE_VIEWBOX.w} ${FACE_VIEWBOX.h}`} fill="var(--ink)">
          <defs>
            {/* the brow shape holds both eyes (the two "ə"): split it in half, one per eye */}
            <clipPath id={`ar-eye-${side}-0`} clipPathUnits="userSpaceOnUse"><rect x="-10" y="-10" width="104.15" height="140" /></clipPath>
            <clipPath id={`ar-eye-${side}-1`} clipPathUnits="userSpaceOnUse"><rect x="94.15" y="-10" width="104.15" height="140" /></clipPath>
          </defs>
          <path d={FACE_PATHS[3]} />
          <path d={FACE_PATHS[4]} />
          {/* each whole eye — the reversed "e" and its pupil — blinks */}
          {FACE_CIRCLES.map(([cx, cy, r], i) => (
            <g key={i} className={`about-reveal__eye about-reveal__eye--${i}`}>
              <path d={FACE_PATHS[2]} clipPath={`url(#ar-eye-${side}-${i})`} />
              <circle cx={cx} cy={cy} r={r} />
              <path d={FACE_PATHS[i]} />
            </g>
          ))}
        </svg>
      </span>
    </span>
  );
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

export default function AboutReveal({ lang }: { lang: Lang }) {
  const secRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [p, setP] = useState(0);
  const [muted, setMuted] = useState(true);


  useEffect(() => {
    const onScroll = () => {
      const el = secRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      setP(clamp(-r.top / Math.max(1, total)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, []);

  // play while the video is on screen, pause otherwise
  const rise = ease(clamp((p - 0.08) / 0.5));       // 0 → 1: video comes up and grows
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (rise > 0.15) v.play().catch(() => {});
    else v.pause();
  }, [rise > 0.15]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleSound = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted) v.play().catch(() => {});
  };

  const phraseIn = ease(clamp(p / 0.08 + 0.6));      // already visible at the top, settles in
  return (
    <section className="about-reveal" ref={secRef} aria-label={lang === 'es' ? 'Creamos marcas latentes' : 'We create latent brands'}>
      <div className="about-reveal__pin">
        <div
          className="about-reveal__intro"
          style={{
            opacity: phraseIn * (1 - 0.75 * rise),
            transform: `translateY(${(1 - phraseIn) * 30}px) scale(${1 - 0.06 * rise})`,
            filter: `blur(${rise * 4}px)`,
          }}
        >
        <Carita side="l" />
        <h1
          className="about-reveal__phrase"
        >
          {/* each word rises out of a mask, one after another, when the page opens */}
          {(lang === 'es' ? ['Creamos', 'marcas', '*latentes'] : ['We', 'create', '*latent', 'brands']).map((w, k) => (
            <span key={k} className="ar-w" style={{ '--k': k } as React.CSSProperties}>
              <span>{w.startsWith('*') ? <em>{w.slice(1)}</em> : w}</span>
            </span>
          ))}
        </h1>
        <Carita side="r" />
        </div>

        {/* scroll hint */}
        <div className="about-reveal__hint" style={{ opacity: Math.max(0, 1 - rise * 3) }} aria-hidden="true">
          <span>{lang === 'es' ? 'Desliza para conocernos' : 'Scroll to meet us'}</span>
          <span className="about-reveal__hint-mouse"><i /></span>
        </div>

        <div
          className="about-reveal__media"
          style={{
            transform: `translate(-50%, calc(-50% + ${(1 - rise) * 78}vh)) scale(${0.55 + 0.45 * rise}) rotate(${(1 - rise) * 4}deg)`,
          }}
        >
          <video ref={videoRef} src={VIDEO} poster={POSTER} muted loop playsInline preload="metadata" />
          <button className="about-reveal__sound" onClick={toggleSound} aria-pressed={!muted}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11 5 6 9H3v6h3l5 4V5z" fill="currentColor" />
              {muted
                ? <><path d="m16 9 5 6" /><path d="m21 9-5 6" /></>
                : <><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" /></>}
            </svg>
            <span>{muted ? (lang === 'es' ? 'Activar sonido' : 'Sound on') : (lang === 'es' ? 'Silenciar' : 'Mute')}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
