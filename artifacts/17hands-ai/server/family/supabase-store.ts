/**
 * Supabase Postgres and Storage, reached with the service key. That key bypasses row level
 * security, so it stays on the server; the notes table and the bucket allow nothing to anyone
 * else (see supabase/migrations).
 */
import { createClient } from "@supabase/supabase-js";
import type { RecapContent } from "./content.js";
import type { FamilyStore } from "./store.js";

export const NOTES_TABLE = "family_recap_notes";
export const FAMILY_BUCKET = "family-recap";

export function supabaseFamilyStore(options: { url: string; serviceKey: string; bucket?: string }): FamilyStore {
  const client = createClient(options.url, options.serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const bucket = () => client.storage.from(options.bucket ?? FAMILY_BUCKET);

  return {
    async hitRateLimit(key, windowSeconds) {
      // Shares the generic counter created by the bio-intake migration.
      const { data, error } = await client.rpc("bio_intake_rate_hit", { p_key: key, p_window_seconds: windowSeconds });
      if (error) throw new Error(`supabase rate limit: ${error.message}`);
      return Number(data);
    },
    async getContent(year) {
      const { data, error } = await bucket().download(`content/${year}.json`);
      if (error || !data) return null;
      return JSON.parse(await data.text()) as RecapContent;
    },
    async signUrls(paths, expiresInSeconds) {
      if (!paths.length) return {};
      const { data, error } = await bucket().createSignedUrls(paths, expiresInSeconds);
      if (error) throw new Error(`supabase signed urls: ${error.message}`);
      const urls: Record<string, string> = {};
      for (const item of data ?? []) if (item.path && item.signedUrl && !item.error) urls[item.path] = item.signedUrl;
      return urls;
    },
    async insertNote(row) {
      const { error } = await client.from(NOTES_TABLE).insert(row);
      if (error) throw new Error(`supabase insert note: ${error.message}`);
    },
  };
}
