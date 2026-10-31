export type Lang = 'es' | 'en';

export type Route = 'home' | 'work' | 'services' | 'about' | 'contact';

export interface ProjectDetailBlock {
  type: 'full' | 'pair' | 'triple' | 'mosaic3' | 'duoStack' | 'quadStack' | 'strip' | 'carousel';
  images: string[];
  aspect?: string;
  aspects?: string[];
  // Optional column proportions for pair/triple/strip blocks, one value per
  // column (e.g. [30, 70]). Numbers are read as fr proportions; strings are
  // used verbatim. Omitted means equal columns. On mobile the block collapses
  // to a single column regardless of this value.
  cols?: (number | string)[];
  // pair only: force the row to keep the height it had with equal square
  // columns, so changing `cols` only redistributes width.
  keepHeight?: boolean;
  // duoStack only: mirror the block so the stacked pair sits on the left and
  // the tall image on the right.
  reverse?: boolean;
  bg?: string;
}

export interface ProjectDetail {
  paragraphs: { es: string[]; en: string[] };
  blocks: ProjectDetailBlock[];
}

export type GridSize = 'size-wide' | 'size-tall' | 'size-sq' | 'size-half' | 'size-full';

export interface Project {
  id: string;
  title: { es: string; en: string };
  client: { es: string; en: string };
  year: string;
  cats: string[];
  catsLabel: { es: string; en: string };
  summary: { es: string; en: string };
  cover: string;
  coverFit?: 'contain';
  aspect: string;
  accent: string;
  hideHero?: boolean;
  heroImage?: string;
  // Fixed grid span for the portfolio card. A plain value applies in every
  // filter view; a map lets the pin only kick in for specific filter keys
  // (e.g. a "size-half" pairing that only makes sense within one category),
  // so the project falls back to auto-sizing everywhere else and never
  // ends up orphaned in a view where its intended partner isn't present.
  gridSize?: GridSize | Partial<Record<string, GridSize>>;
  detail?: ProjectDetail;
}

export type ServiceIntroSegment = string | { term: string };

export interface ServiceItem {
  id: string;
  n: string;
  t: string;
  d: string;
  intro?: ServiceIntroSegment[];
  glossary?: Record<string, string>;
}

export interface QAItem {
  q: string;
  a: string[];
}
