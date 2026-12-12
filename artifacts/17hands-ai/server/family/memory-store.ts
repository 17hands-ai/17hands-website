/**
 * In-memory store for tests and for `pnpm dev` without Supabase keys. The sample content is
 * placeholder copy with drawn placeholder photos, so the layout can be reviewed with no family data.
 */
import type { RecapContent } from "./content.js";
import type { FamilyStore, NoteRow } from "./store.js";

const placeholder = (label: string, hue: number) =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 45% 32%)"/><stop offset="1" stop-color="hsl(${hue + 40} 50% 18%)"/></linearGradient></defs><rect width="1200" height="900" fill="url(#g)"/><text x="600" y="470" fill="rgba(255,255,255,.55)" font-family="Georgia,serif" font-size="54" text-anchor="middle">${label}</text></svg>`,
  );

export const SAMPLE_CONTENT: RecapContent = {
  year: 2026,
  title: "The Blodgetts' 2026",
  intro:
    "Sample text. This is where a warm opening paragraph goes: a line or two about the year as a whole, what it felt like, and a thank-you to everyone who was part of it.",
  cover: { path: "sample/cover", alt: "Placeholder for the family cover photo" },
  highlights: [
    { when: "Winter", title: "A highlight title", text: "Two or three sentences about a big moment.", photo: { path: "sample/h1", alt: "Placeholder photo" } },
    { when: "Spring", title: "Another highlight", text: "A trip, a milestone, a new pet, a first day of school.", photo: { path: "sample/h2", alt: "Placeholder photo" } },
    { when: "Summer", title: "The big trip", text: "Where you went and the one story everyone still tells.", photo: { path: "sample/h3", alt: "Placeholder photo" } },
    { when: "Fall", title: "A highlight without a photo", text: "Highlights work without a photo too." },
  ],
  together: {
    title: "Our year together",
    text: "Sample text. What 2026 was like for all of you as a family: the routines, the trips, the inside jokes.\n\nA second paragraph works too.",
  },
  people: [
    { name: "Person one", tagline: "Tagline", text: "A short paragraph on their year.", photo: { path: "sample/p1", alt: "Placeholder portrait" }, favorites: ["Favorite thing", "Another one"] },
    { name: "Person two", tagline: "Tagline", text: "A short paragraph on their year.", photo: { path: "sample/p2", alt: "Placeholder portrait" }, favorites: ["Favorite thing"] },
    { name: "Person three", tagline: "Tagline", text: "A short paragraph on their year.", photo: { path: "sample/p3", alt: "Placeholder portrait" } },
    { name: "Person four", tagline: "Tagline", text: "A short paragraph on their year.", photo: { path: "sample/p4", alt: "Placeholder portrait" } },
    { name: "Person five", tagline: "Tagline", text: "A short paragraph on their year. No photo yet, so the ornament shows initials." },
  ],
  closing: "Sample text. A closing wish for the new year.",
  signoff: "With love, the Blodgetts",
};

const SAMPLE_MEDIA: Record<string, string> = {
  "sample/cover": placeholder("Cover photo", 290),
  "sample/h1": placeholder("Winter", 220),
  "sample/h2": placeholder("Spring", 140),
  "sample/h3": placeholder("Summer", 30),
  "sample/p1": placeholder("Portrait", 300),
  "sample/p2": placeholder("Portrait", 330),
  "sample/p3": placeholder("Portrait", 260),
  "sample/p4": placeholder("Portrait", 200),
};

export class MemoryFamilyStore implements FamilyStore {
  notes: NoteRow[] = [];
  private hits = new Map<string, number>();

  constructor(
    public content: RecapContent | null = SAMPLE_CONTENT,
    private media: Record<string, string> = SAMPLE_MEDIA,
  ) {}

  async hitRateLimit(key: string) {
    const count = (this.hits.get(key) ?? 0) + 1;
    this.hits.set(key, count);
    return count;
  }

  async getContent() {
    return this.content;
  }

  async signUrls(paths: string[]) {
    return Object.fromEntries(paths.filter((p) => this.media[p]).map((p) => [p, this.media[p]]));
  }

  async insertNote(row: NoteRow) {
    this.notes.push(row);
  }
}
