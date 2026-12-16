'use client';

import { useRef, useState } from 'react';
import type { Lang } from '@/lib/types';

/** Autoplaying, looping project video with a "sound on / mute" pill in the bottom-right corner. */
export default function SoundVideo({ src, lang, className }: { src: string; lang: Lang; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted) v.play().catch(() => {});
  };

  return (
    <>
      <video ref={ref} className={className} src={src} autoPlay muted loop playsInline preload="metadata" />
      <button className="sound-pill" onClick={toggle} aria-pressed={!muted}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M11 5 6 9H3v6h3l5 4V5z" fill="currentColor" />
          {muted
            ? <><path d="m16 9 5 6" /><path d="m21 9-5 6" /></>
            : <><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" /></>}
        </svg>
        <span>{muted ? (lang === 'es' ? 'Activar sonido' : 'Sound on') : (lang === 'es' ? 'Silenciar' : 'Mute')}</span>
      </button>
    </>
  );
}
