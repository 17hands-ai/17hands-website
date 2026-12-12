/**
 * Shape of the family recap, stored as content/<year>.json in the private bucket (never in this
 * repository, which is public). Media fields hold bucket paths; the content endpoint swaps them
 * for short-lived signed URLs before anything reaches the browser.
 */

export interface RecapPhoto {
  /** Bucket path, e.g. "2026/photos/beach.jpg". */
  path: string;
  alt: string;
}

export interface RecapHighlight {
  /** Short label above the title, e.g. "June" or "Summer". */
  when?: string;
  title: string;
  text: string;
  photo?: RecapPhoto;
}

/** Each person hangs on the tree as an ornament with their face; tapping it opens their year. */
export interface RecapPerson {
  name: string;
  /** e.g. "Age 9" or "Mom". */
  tagline?: string;
  text: string;
  photo?: RecapPhoto;
  /** A few "favorite things" chips. */
  favorites?: string[];
}

export interface RecapContent {
  year: number;
  title: string;
  intro: string;
  /** The family group photo, shown in the large ornament on the tree. */
  cover?: RecapPhoto;
  /** What the large family ornament opens: the year as a family. */
  together?: { title?: string; text: string };
  highlights: RecapHighlight[];
  people: RecapPerson[];
  closing?: string;
  signoff?: string;
  music?: { path: string; title: string; credit?: string };
}

/** What the browser receives: the same content with every `path` replaced by a signed `src`. */
export type Signed<T> = T extends RecapPhoto
  ? { src: string; alt: string }
  : T extends { path: string; title: string }
    ? Omit<T, "path"> & { src: string }
    : T extends (infer U)[]
      ? Signed<U>[]
      : T extends object
        ? { [K in keyof T]: Signed<T[K]> }
        : T;

/** Every bucket path the content refers to. */
export function mediaPaths(content: RecapContent): string[] {
  const paths = [
    content.cover?.path,
    ...content.highlights.map((h) => h.photo?.path),
    ...content.people.map((p) => p.photo?.path),
    content.music?.path,
  ];
  return [...new Set(paths.filter((p): p is string => Boolean(p)))];
}

/** Swap bucket paths for signed URLs. Media whose URL could not be signed is dropped, not shown broken. */
export function signContent(content: RecapContent, urls: Record<string, string>): Signed<RecapContent> {
  const photo = (p?: RecapPhoto) => (p && urls[p.path] ? { src: urls[p.path], alt: p.alt } : undefined);
  return {
    year: content.year,
    title: content.title,
    intro: content.intro,
    cover: photo(content.cover),
    together: content.together,
    highlights: content.highlights.map((h) => ({ ...h, photo: photo(h.photo) })),
    people: content.people.map((p) => ({ ...p, photo: photo(p.photo) })),
    closing: content.closing,
    signoff: content.signoff,
    music:
      content.music && urls[content.music.path]
        ? { title: content.music.title, credit: content.music.credit, src: urls[content.music.path] }
        : undefined,
  } as Signed<RecapContent>;
}
