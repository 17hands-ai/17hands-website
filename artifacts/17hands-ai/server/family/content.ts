/**
 * Shape of the family recap, stored in the FAMILY_CONTENT_JSON environment variable or as
 * content/<year>.json in the private bucket (never in this repository, which is public). Media fields hold bucket paths; the content endpoint swaps them
 * for short-lived signed URLs before anything reaches the browser.
 */

export interface RecapPhoto {
  /**
   * Bucket path, e.g. "2026/photos/beach.jpg", signed per request. Or a public site path under
   * PUBLIC_ASSET_PREFIX (e.g. "/blodgetts2026/assets/ornaments/photos/ornament-1.webp"), served as is.
   */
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

/** One part of a longer story: a heading, its text, and the photos that go with it. */
export interface RecapChapter {
  /** A date or time label, e.g. "May 2026"; shown above the title in a timeline. */
  when?: string;
  title?: string;
  /** "quiet" for a gentle entry (e.g. remembering someone); "highlight" for the best moment of the year. */
  tone?: "quiet" | "highlight";
  text: string;
  photos?: (RecapPhoto & { caption?: string })[];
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
  /** A longer story told in parts, each with its own photos; shown after `text`. */
  chapters?: RecapChapter[];
  /** "timeline" shows the chapters as dated steps on a vertical line. */
  layout?: "timeline";
}

/** The family story: an intro, optional timeline chapters and a signature line. */
export interface RecapTogether {
  title?: string;
  text?: string;
  chapters?: RecapChapter[];
  /** e.g. "— Kanoa", shown at the end. */
  signature?: string;
}

export interface RecapContent {
  year: number;
  title: string;
  intro: string;
  /** The family group photo, shown in the large ornament on the tree. */
  cover?: RecapPhoto;
  /** What the large family ornament opens: the year as a family. */
  together?: RecapTogether;
  highlights: RecapHighlight[];
  people: RecapPerson[];
  closing?: string;
  signoff?: string;
  music?: { path: string; title: string; credit?: string };
  /** Optional Russian text. People and highlights are matched by position; gaps fall back to English. */
  ru?: RecapTranslation;
}

export interface RecapTranslation {
  title?: string;
  intro?: string;
  together?: {
    title?: string;
    text?: string;
    signature?: string;
    chapters?: { when?: string; title?: string; text?: string; captions?: string[] }[];
  };
  people?: {
    name?: string;
    tagline?: string;
    text?: string;
    favorites?: string[];
    /** Matched to the person's chapters by position; captions to photos by position. */
    chapters?: { when?: string; title?: string; text?: string; captions?: string[] }[];
  }[];
  highlights?: { when?: string; title?: string; text?: string }[];
  closing?: string;
  signoff?: string;
}

/** What the browser receives: the same content with every `path` replaced by a signed `src`. */
export type Signed<T> = T extends RecapPhoto
  ? { src: string; alt: string; caption?: string }
  : T extends { path: string; title: string }
    ? Omit<T, "path"> & { src: string }
    : T extends (infer U)[]
      ? Signed<U>[]
      : T extends object
        ? { [K in keyof T]: Signed<T[K]> }
        : T;

/** Photos committed to the site (public, neutrally named) are used as they are, not signed. */
export const PUBLIC_ASSET_PREFIX = "/blodgetts2026/assets/";
const isPublicAsset = (path: string) => path.startsWith(PUBLIC_ASSET_PREFIX) && !path.includes("..");

/** Every bucket path the content refers to (public site paths need no signing). */
export function mediaPaths(content: RecapContent): string[] {
  const paths = [
    content.cover?.path,
    ...(content.together?.chapters || []).flatMap((c) => (c.photos || []).map((ph) => ph.path)),
    ...content.highlights.map((h) => h.photo?.path),
    ...content.people.flatMap((p) => [p.photo?.path, ...(p.chapters || []).flatMap((c) => (c.photos || []).map((ph) => ph.path))]),
    content.music?.path,
  ];
  return [...new Set(paths.filter((p): p is string => Boolean(p) && !isPublicAsset(p!)))];
}

/** Swap bucket paths for signed URLs. Media whose URL could not be signed is dropped, not shown broken. */
export function signContent(content: RecapContent, urls: Record<string, string>): Signed<RecapContent> {
  const src = (path: string) => (isPublicAsset(path) ? path : urls[path]);
  const photo = (p?: RecapPhoto) => (p && src(p.path) ? { src: src(p.path), alt: p.alt } : undefined);
  const chapters = (list?: RecapChapter[]) =>
    list?.map((c) => ({
      when: c.when,
      tone: c.tone,
      title: c.title,
      text: c.text,
      // Keep every slot, so Russian captions (matched by position) stay on the right photo.
      // A photo that could not be signed keeps no src, and the page leaves it out.
      photos: (c.photos || []).map((ph) => {
        const signed = photo(ph);
        return signed ? { ...signed, caption: ph.caption } : { alt: ph.alt, caption: ph.caption };
      }),
    }));
  return {
    year: content.year,
    title: content.title,
    intro: content.intro,
    cover: photo(content.cover),
    together: content.together && { ...content.together, chapters: chapters(content.together.chapters) },
    highlights: content.highlights.map((h) => ({ ...h, photo: photo(h.photo) })),
    people: content.people.map((p) => ({
      ...p,
      photo: photo(p.photo),
      chapters: chapters(p.chapters),
    })),
    closing: content.closing,
    signoff: content.signoff,
    ru: content.ru,
    music:
      content.music && src(content.music.path)
        ? { title: content.music.title, credit: content.music.credit, src: src(content.music.path) }
        : undefined,
  } as Signed<RecapContent>;
}
