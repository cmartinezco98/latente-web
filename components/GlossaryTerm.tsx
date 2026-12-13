'use client';

import { useRef } from 'react';

interface GlossaryTermProps {
  term: string;
  definition: string;
  tipBg?: string;
  tipFg?: string;
}

export default function GlossaryTerm({ term, definition, tipBg, tipFg }: GlossaryTermProps) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);

  const place = (e?: React.MouseEvent) => {
    const anchor = anchorRef.current;
    const tip = tipRef.current;
    if (!anchor || !tip) return;
    const r = anchor.getBoundingClientRect();
    const margin = 16;

    // follow the cursor when there is one; otherwise centre under the word (keyboard focus)
    const px = e ? e.clientX : r.left + r.width / 2;
    const halfWidth = tip.offsetWidth / 2;
    const centerX = Math.min(
      Math.max(px, halfWidth + margin),
      window.innerWidth - halfWidth - margin
    );

    const tipHeight = tip.offsetHeight;
    const yTop = e ? e.clientY - 14 : r.top;
    const yBottom = e ? e.clientY + 14 : r.bottom;
    const spaceBelow = window.innerHeight - yBottom;
    const placeAbove = spaceBelow < tipHeight + margin && yTop > tipHeight + margin;

    tip.style.left = `${centerX}px`;
    tip.style.top = placeAbove ? `${yTop - 10 - tipHeight}px` : `${yBottom + 10}px`;
    tip.classList.toggle('is-above', placeAbove);
  };

  return (
    <span
      ref={anchorRef}
      className="svc-term"
      tabIndex={0}
      onMouseEnter={place}
      onMouseMove={place}
      onFocus={() => place()}
    >
      {term}
      <span
        ref={tipRef}
        className="svc-term__tip"
        role="tooltip"
        style={{ '--tip-bg': tipBg, '--tip-fg': tipFg } as React.CSSProperties}
      >
        {definition}
      </span>
    </span>
  );
}
