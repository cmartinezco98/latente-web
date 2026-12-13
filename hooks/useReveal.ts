'use client';

import { useEffect, useRef } from 'react';

// adds .is-in to every [data-reveal] inside the returned ref once it scrolls into view
export function useReveal<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    // wait for the loading screen to lift, so the entrance isn't played behind it
    let tries = 0;
    const start = () => {
      if (document.querySelector('.loader:not(.is-leaving)') && tries++ < 40) { t = window.setTimeout(start, 200); return; }
      els.forEach((el) => io.observe(el));
    };
    let t = window.setTimeout(start, 0);
    return () => { window.clearTimeout(t); io.disconnect(); };
  }, []);
  return ref;
}
