'use client';

import { useEffect, useState } from 'react';
import { WORDMARK_PATHS } from '@/lib/latente-wordmark';
import { FACE_CIRCLES, FACE_PATHS } from '@/lib/face-paths';

/*
 * Loading screen, on black — same idea as the intro video (home.mp4):
 * the purple carita drops in and blinks, its two eyes spin around and become the two
 * "e" of Latente, nose and smile fall away, and the rest of the word grows out of the
 * "ee" (n between them, then t, then t·a·L sliding in) until "Latente" is complete.
 * Pure SVG + CSS keyframes (see the .loader rules in globals.css).
 */

const MIN_MS = 4000;   // animation length — the loader never leaves before it ends
const PURPLE = '#7972FA';

// wordmark glyphs (viewBox 0 0 192.1 50.15): index into WORDMARK_PATHS per letter
const LETTERS: { key: string; i: number }[] = [
  { key: 'L', i: 0 }, { key: 'a', i: 6 }, { key: 't1', i: 1 }, { key: 'e1', i: 2 },
  { key: 'n', i: 3 }, { key: 't2', i: 4 }, { key: 'e2', i: 5 },
];

// carita placement: its eye-lobes land exactly where the "ee" start (x 80 / 112, y 32)
const FACE_S = 0.34;
const FACE_TX = 64;
const FACE_TY = 11.6;
const [BROW, NOSE, SMILE] = [FACE_PATHS[2], FACE_PATHS[3], FACE_PATHS[4]];

export default function Loader() {
  const [phase, setPhase] = useState<'on' | 'leaving' | 'gone'>('on');

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const minWait = new Promise((r) => setTimeout(r, reduce ? 600 : MIN_MS));
    const loaded = document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise((r) => window.addEventListener('load', r, { once: true }));
    const cap = new Promise((r) => setTimeout(r, 8000));    // never hold the site hostage
    let alive = true;
    document.documentElement.style.overflow = 'hidden';
    Promise.race([Promise.all([minWait, loaded]), cap]).then(() => {
      if (!alive) return;
      setPhase('leaving');
      document.documentElement.style.overflow = '';
      setTimeout(() => alive && setPhase('gone'), 800);
    });
    return () => { alive = false; document.documentElement.style.overflow = ''; };
  }, []);

  if (phase === 'gone') return null;

  return (
    <div className={`loader${phase === 'leaving' ? ' is-leaving' : ''}`} aria-hidden="true">
      <div className="loader__stage">
        <svg className="loader__svg" viewBox="0 0 192.1 50.15" role="img" aria-label="Latente">
          <defs>
            <clipPath id="ld-half-l" clipPathUnits="userSpaceOnUse"><rect x="-10" y="-10" width="104.15" height="140" /></clipPath>
            <clipPath id="ld-half-r" clipPathUnits="userSpaceOnUse"><rect x="94.15" y="-10" width="104.15" height="140" /></clipPath>
          </defs>

          <g className="ld-cam" fill={PURPLE}>
            {/* ——— the carita ——— */}
            <g transform={`translate(${FACE_TX} ${FACE_TY}) scale(${FACE_S})`}>
              <g className="ld-lobe ld-lobe--l" style={{ transformOrigin: '47.07px 60px' }}>
                <g clipPath="url(#ld-half-l)"><path d={BROW} /></g>
              </g>
              <g className="ld-lobe ld-lobe--r" style={{ transformOrigin: '141.22px 60px' }}>
                <g clipPath="url(#ld-half-r)"><path d={BROW} /></g>
              </g>
              {FACE_CIRCLES.map(([cx, cy, r], i) => (
                <g key={i} className={`ld-pupil ld-pupil--${i}`}>
                  <circle cx={cx} cy={cy} r={r} />
                  <path d={FACE_PATHS[i]} />
                </g>
              ))}
              <g className="ld-nose"><path d={NOSE} /></g>
              <g className="ld-smile"><path d={SMILE} /></g>
            </g>

            {/* ——— the word, growing out of the two eyes ——— */}
            <g className="ld-word">
              {LETTERS.map(({ key, i }) => (
                <g key={key} className={`ld-l ld-l--${key}`}><path d={WORDMARK_PATHS[i]} /></g>
              ))}
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
