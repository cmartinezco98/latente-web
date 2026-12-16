'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import SoundVideo from '@/components/SoundVideo';
import type { Lang, Project } from '@/lib/types';

interface ProjectDetailPageProps {
  lang: Lang;
  project: Project;
  onBack: () => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  branding: 'var(--lavender)',
  editorial: 'var(--lavender)',
  illustration: 'var(--lime)',
  content: 'var(--lime)',
  photo: 'var(--terra)',
  naming: 'var(--terra)',
  product: 'var(--lavender-soft)',
  social: 'var(--lavender-soft)',
  video: 'var(--lavender-soft)',
};

function ratioOf(a?: string) {
  if (!a) return 1;
  const [w, h] = a.split('/').map(Number);
  return w / h;
}

function MosaicBlock({ images, aspects }: { images: string[]; aspects?: string[] }) {
  const [tall, c2a, c2b, c3a, c3b] = images;
  const [aTall, aC2a, aC2b, aC3a, aC3b] = aspects ?? [];
  const rTall = ratioOf(aTall);
  const hpwC2 = 1 / ratioOf(aC2a) + 1 / ratioOf(aC2b);
  const hpwC3 = 1 / ratioOf(aC3a) + 1 / ratioOf(aC3b);
  const targetHpw = Math.max(hpwC2, hpwC3);
  const w3 = targetHpw / hpwC3;

  const col2Ref = useRef<HTMLDivElement>(null);
  const [w1, setW1] = useState(targetHpw * rTall);

  useLayoutEffect(() => {
    const el = col2Ref.current;
    if (!el) return;
    const update = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width && height) setW1((height / width) * rTall);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rTall]);

  return (
    <div className="proj__block-mosaic3" style={{ gridTemplateColumns: `${w1}fr 1fr ${w3}fr` }}>
      <div className="proj__mosaic-item" style={aTall ? { aspectRatio: aTall } : undefined}>
        <Image src={tall} alt="" fill sizes="(max-width: 820px) 100vw, 33vw" style={{ objectFit: 'cover' }} />
      </div>
      <div className="proj__mosaic-col" ref={col2Ref}>
        <div className="proj__mosaic-item" style={aC2a ? { aspectRatio: aC2a } : undefined}>
          <Image src={c2a} alt="" fill sizes="(max-width: 820px) 100vw, 33vw" style={{ objectFit: 'cover' }} />
        </div>
        <div className="proj__mosaic-item" style={aC2b ? { aspectRatio: aC2b } : undefined}>
          <Image src={c2b} alt="" fill sizes="(max-width: 820px) 100vw, 33vw" style={{ objectFit: 'cover' }} />
        </div>
      </div>
      <div className="proj__mosaic-col">
        <div className="proj__mosaic-item" style={aC3a ? { aspectRatio: aC3a } : undefined}>
          <Image src={c3a} alt="" fill sizes="(max-width: 820px) 100vw, 33vw" style={{ objectFit: 'cover' }} />
        </div>
        <div className="proj__mosaic-item" style={aC3b ? { aspectRatio: aC3b } : undefined}>
          <Image src={c3b} alt="" fill sizes="(max-width: 820px) 100vw, 33vw" style={{ objectFit: 'cover' }} />
        </div>
      </div>
    </div>
  );
}

function isVideo(src: string) {
  return src.toLowerCase().endsWith('.mp4');
}

// Column widths for multi-image blocks. Numbers are read as fr proportions,
// so the gap is discounted before splitting the space (percentages would
// overflow by the size of the gap).
function blockColumns(cols?: (number | string)[]): { gridTemplateColumns: string } | undefined {
  if (!cols?.length) return undefined;
  return {
    gridTemplateColumns: cols.map((c) => (typeof c === 'number' ? `${c}fr` : c)).join(' '),
  };
}

function QuadStackBlock({ images, aspects, lang }: { images: string[]; aspects?: string[]; lang: Lang }) {
  const [tall, a, b, c, d] = images;
  const [aTall, aA, aB, aC, aD] = aspects ?? [];
  const rTall = ratioOf(aTall);
  const hpwRow = Math.max(1 / ratioOf(aA), 1 / ratioOf(aB)) + Math.max(1 / ratioOf(aC), 1 / ratioOf(aD));

  const quadRef = useRef<HTMLDivElement>(null);
  const [w1, setW1] = useState(hpwRow * rTall);

  useLayoutEffect(() => {
    const el = quadRef.current;
    if (!el) return;
    const update = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width && height) setW1((height / width) * rTall);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rTall]);

  return (
    <div className="proj__block-mosaic3" style={{ gridTemplateColumns: `${w1}fr 1fr` }}>
      <div className="proj__mosaic-item" style={aTall ? { aspectRatio: aTall } : undefined}>
        {isVideo(tall) ? (
          <SoundVideo className="proj__mosaic-video" src={tall} lang={lang} />
        ) : (
          <Image src={tall} alt="" fill sizes="(max-width: 820px) 100vw, 50vw" style={{ objectFit: 'cover' }} />
        )}
      </div>
      <div className="proj__mosaic-quad" ref={quadRef}>
        {[a, b, c, d].map((img, gi) => (
          <div key={gi} className="proj__mosaic-item" style={aspects?.[gi + 1] ? { aspectRatio: aspects[gi + 1] } : undefined}>
            <Image src={img} alt="" fill sizes="(max-width: 820px) 50vw, 25vw" style={{ objectFit: 'cover' }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function DuoStackBlock({ images, aspects, reverse }: { images: string[]; aspects?: string[]; reverse?: boolean }) {
  const [tall, sa, sb] = images;
  const [aTall, aSa, aSb] = aspects ?? [];
  const rTall = ratioOf(aTall);
  const hpwStack = 1 / ratioOf(aSa) + 1 / ratioOf(aSb);

  const stackRef = useRef<HTMLDivElement>(null);
  const [w1, setW1] = useState(hpwStack * rTall);

  useLayoutEffect(() => {
    const el = stackRef.current;
    if (!el) return;
    const update = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width && height) setW1((height / width) * rTall);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rTall]);

  const tallItem = (
    <div className="proj__mosaic-item" style={aTall ? { aspectRatio: aTall } : undefined}>
      <Image src={tall} alt="" fill sizes="(max-width: 820px) 100vw, 50vw" style={{ objectFit: 'cover' }} />
    </div>
  );

  return (
    <div className="proj__block-mosaic3" style={{ gridTemplateColumns: reverse ? `1fr ${w1}fr` : `${w1}fr 1fr` }}>
      {!reverse && tallItem}
      <div className="proj__mosaic-col" ref={stackRef}>
        <div className="proj__mosaic-item" style={aSa ? { aspectRatio: aSa } : undefined}>
          <Image src={sa} alt="" fill sizes="(max-width: 820px) 100vw, 50vw" style={{ objectFit: 'cover' }} />
        </div>
        <div className="proj__mosaic-item" style={aSb ? { aspectRatio: aSb } : undefined}>
          <Image src={sb} alt="" fill sizes="(max-width: 820px) 100vw, 50vw" style={{ objectFit: 'cover' }} />
        </div>
      </div>
      {reverse && tallItem}
    </div>
  );
}

export default function ProjectDetailPage({ lang, project, onBack }: ProjectDetailPageProps) {
  const detail = project.detail;
  const rootRef = useRef<HTMLDivElement>(null);

  // images and texts of the project appear as they scroll into view (staggered per row)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const sel = '.proj__paragraphs p, .proj__block-full, .proj__block-item, .proj__mosaic-item, .proj__carousel, .proj__mosaic-video';
    const els = Array.from(root.querySelectorAll<HTMLElement>(sel)).filter((el) => !el.closest('.proj__block-full video') );
    els.forEach((el) => {
      el.classList.add('pr');
      const sibs = el.parentElement ? Array.from(el.parentElement.children).filter((c) => c.classList.contains('pr') || c.matches(sel)) : [];
      el.style.setProperty('--d', `${Math.max(0, sibs.indexOf(el)) * 120}ms`);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [project.id]);

  if (!detail) return null;

  return (
    <div className="route-enter proj" ref={rootRef} key={project.id}>
      {!project.hideHero && (
        <div className="proj__hero">
          <Image
            src={project.heroImage ?? project.cover}
            alt={project.title[lang]}
            fill
            priority
            sizes="100vw"
            style={{ objectFit: 'cover' }}
          />
        </div>
      )}

      <section className="proj__intro container">
        <div className="proj__intro-head">
          <button className="proj__back" onClick={onBack}>← {lang === 'es' ? 'Portafolio' : 'Portfolio'}</button>
          <h1 className="proj__title">
            {/* the name rises word by word out of a mask */}
            {project.title[lang].split(' ').map((w, k) => (
              <span key={k} className="pt-w" style={{ '--k': k } as React.CSSProperties}><span>{w}</span></span>
            ))}
          </h1>
          <div className="proj__tags">
            {project.catsLabel[lang].split(' · ').map((label, i) => {
              const color = CATEGORY_COLORS[project.cats[i]];
              return (
                <span
                  key={label}
                  className="proj__tag"
                  style={{ ...(color ? { '--tag-color': color } : {}), '--k': i } as React.CSSProperties}
                >
                  {label}
                </span>
              );
            })}
          </div>
        </div>
        <div className="proj__paragraphs">
          {detail.paragraphs[lang].map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </section>

      <div className="proj__blocks container">
        {detail.blocks.map((block, i) => {
          if (block.type === 'full') {
            return (
              <div key={i} className="proj__block-full" style={block.aspect ? { aspectRatio: block.aspect } : undefined}>
                {isVideo(block.images[0]) ? (
                  <SoundVideo className="proj__mosaic-video" src={block.images[0]} lang={lang} />
                ) : (
                  <Image src={block.images[0]} alt="" fill sizes="(max-width: 820px) 100vw, 1200px" style={{ objectFit: 'cover' }} />
                )}
              </div>
            );
          }
          if (block.type === 'carousel') {
            const loop = [...block.images, ...block.images];
            return (
              <div key={i} className="proj__carousel" style={block.bg ? { backgroundImage: `url(${block.bg})` } : undefined}>
                <div className="proj__carousel-track">
                  {loop.map((img, gi) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={gi} className="proj__carousel-logo" src={img} alt="" />
                  ))}
                </div>
              </div>
            );
          }
          if (block.type === 'mosaic3') {
            return <MosaicBlock key={i} images={block.images} aspects={block.aspects} />;
          }
          if (block.type === 'duoStack') {
            return <DuoStackBlock key={i} images={block.images} aspects={block.aspects} reverse={block.reverse} />;
          }
          if (block.type === 'quadStack') {
            return <QuadStackBlock key={i} images={block.images} aspects={block.aspects} lang={lang} />;
          }
          if (block.type === 'strip') {
            return (
              <div key={i} className="proj__block-strip" style={blockColumns(block.cols) ?? { gridTemplateColumns: `repeat(${block.images.length}, 1fr)` }}>
                {block.images.map((img, gi) => (
                  <div key={gi} className="proj__block-item proj__strip-item" style={block.aspects?.[gi] ? { aspectRatio: block.aspects[gi] } : undefined}>
                    <Image src={img} alt="" fill sizes="(max-width: 820px) 33vw, 16vw" style={{ objectFit: 'cover' }} />
                  </div>
                ))}
              </div>
            );
          }
          return (
            <div key={i} className={`${block.type === 'triple' ? 'proj__block-triple' : 'proj__block-pair'}${block.keepHeight ? ' proj__block--keep-height' : ''}`} style={blockColumns(block.cols)}>
              {block.images.map((img, gi) => (
                <div key={gi} className="proj__block-item" style={block.aspects?.[gi] ? { aspectRatio: block.aspects[gi] } : undefined}>
                  <Image src={img} alt="" fill sizes="(max-width: 820px) 100vw, 33vw" style={{ objectFit: 'cover' }} />
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
