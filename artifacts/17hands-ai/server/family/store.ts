/** What the family recap API needs from storage. Supabase in production, memory in tests and keyless dev. */
import type { RecapContent } from "./content.js";

export interface NoteRow {
  id: string;
  year: number;
  name: string;
  message: string;
}

export interface FamilyStore {
  /** Count this request against `key` in the current window and return the new count. */
  hitRateLimit(key: string, windowSeconds: number): Promise<number>;
  /** The recap for `year`, or null when it has not been uploaded yet. */
  getContent(year: number): Promise<RecapContent | null>;
  /** Short-lived URLs for private media, keyed by path. Paths that could not be signed are left out. */
  signUrls(paths: string[], expiresInSeconds: number): Promise<Record<string, string>>;
  insertNote(row: NoteRow): Promise<void>;
}
