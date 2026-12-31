/**
 * Builds the family recap API's dependencies from environment variables. Secrets are read here
 * and nowhere else. In production a missing variable is an error; `pnpm dev` falls back to a
 * memory store with sample content and the passcode "dev".
 */
import { gunzipSync } from "node:zlib";
import type { RecapContent } from "./content.js";
import type { FamilyDeps } from "./handlers.js";
import { MemoryFamilyStore } from "./memory-store.js";
import type { FamilyStore } from "./store.js";
import { supabaseFamilyStore } from "./supabase-store.js";

type Env = Record<string, string | undefined>;

const list = (value: string | undefined) => (value ?? "").split(",").map((v) => v.trim()).filter(Boolean);

const resendNoteNotifier = (options: { apiKey: string; from: string; to: string }) => async (note: { name: string; message: string; request?: boolean }) => {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${options.apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: options.from,
      to: [options.to],
      subject: note.request
        ? `🎁 Interactive card request from ${note.name.slice(0, 40)}`
        : `A note on the 2026 family recap from ${note.name.slice(0, 40)}`,
      text: `${note.name} left a note on 17hands.ai/blodgetts2026:\n\n${note.message}\n`,
    }),
  });
  if (!response.ok) throw new Error(`resend responded ${response.status}`);
};

/** Prefix for a gzip-compressed, base64-encoded value, which keeps a long recap under Vercel's 64 KB variable limit. */
const GZIP_PREFIX = "gzip:";

/**
 * Recap text can live in the FAMILY_CONTENT_JSON environment variable instead of the bucket, so
 * names and stories stay out of this public repository without an upload step. It wins over the
 * bucket when set. The value is plain JSON, or "gzip:" followed by base64 of the gzipped JSON.
 * Invalid JSON is a configuration error, not an empty recap.
 */
export function withEnvContent(store: FamilyStore, json: string | undefined): FamilyStore {
  if (!json?.trim()) return store;
  let content: RecapContent;
  try {
    const value = json.trim();
    const text = value.startsWith(GZIP_PREFIX) ? gunzipSync(Buffer.from(value.slice(GZIP_PREFIX.length), "base64")).toString("utf8") : value;
    content = JSON.parse(text) as RecapContent;
  } catch {
    throw new Error("FAMILY_CONTENT_JSON is not valid JSON.");
  }
  if (typeof content?.year !== "number" || !Array.isArray(content.people) || !Array.isArray(content.highlights)) {
    throw new Error("FAMILY_CONTENT_JSON needs year, highlights and people.");
  }
  // Delegate explicitly: spreading a class instance (the memory store) would drop its methods.
  return {
    hitRateLimit: (key, windowSeconds) => store.hitRateLimit(key, windowSeconds),
    getContent: async (year) => (year === content.year ? content : store.getContent(year)),
    signUrls: (paths, expiresInSeconds) => store.signUrls(paths, expiresInSeconds),
    insertNote: (row) => store.insertNote(row),
  };
}

let cached: FamilyDeps | undefined;

export function familyDeps(env: Env = process.env): FamilyDeps {
  if (cached) return cached;
  // Its own Supabase project, never the bio-intake one, so family and client data stay apart.
  const missing = ["FAMILY_SUPABASE_URL", "FAMILY_SUPABASE_SERVICE_ROLE_KEY", "FAMILY_PASSCODE", "FAMILY_SIGNING_SECRET"].filter((name) => !env[name]);
  if (missing.length) throw new Error(`family recap is not configured. Missing: ${missing.join(", ")}`);
  if (env.FAMILY_SIGNING_SECRET!.length < 32) throw new Error("FAMILY_SIGNING_SECRET must be at least 32 characters.");
  const deploymentOrigins = [env.VERCEL_URL, env.VERCEL_BRANCH_URL].filter(Boolean).map((host) => `https://${host}`);
  // Note emails are optional: they reuse the site's Resend sender when FAMILY_NOTIFY_EMAIL is set.
  const canEmail = Boolean(env.RESEND_API_KEY && env.INTAKE_EMAIL_FROM && env.FAMILY_NOTIFY_EMAIL);
  cached = {
    store: withEnvContent(
      supabaseFamilyStore({ url: env.FAMILY_SUPABASE_URL!, serviceKey: env.FAMILY_SUPABASE_SERVICE_ROLE_KEY!, bucket: env.FAMILY_BUCKET || undefined }),
      env.FAMILY_CONTENT_JSON,
    ),
    passcode: env.FAMILY_PASSCODE!,
    signingSecret: env.FAMILY_SIGNING_SECRET!,
    allowedOrigins: [...list(env.FAMILY_ALLOWED_ORIGINS || "https://17hands.ai,https://www.17hands.ai"), ...deploymentOrigins],
    notifyNote: canEmail ? resendNoteNotifier({ apiKey: env.RESEND_API_KEY!, from: env.INTAKE_EMAIL_FROM!, to: env.FAMILY_NOTIFY_EMAIL! }) : undefined,
  };
  return cached;
}

/** Dependencies for `pnpm dev`: real Supabase when its keys are in .env, sample content otherwise. */
export function devFamilyDeps(env: Env, origins: string[], memory: MemoryFamilyStore): FamilyDeps {
  const hasSupabase = Boolean(env.FAMILY_SUPABASE_URL && env.FAMILY_SUPABASE_SERVICE_ROLE_KEY);
  return {
    store: withEnvContent(
      hasSupabase ? supabaseFamilyStore({ url: env.FAMILY_SUPABASE_URL!, serviceKey: env.FAMILY_SUPABASE_SERVICE_ROLE_KEY!, bucket: env.FAMILY_BUCKET || undefined }) : memory,
      env.FAMILY_CONTENT_JSON,
    ),
    passcode: env.FAMILY_PASSCODE || "dev",
    signingSecret: env.FAMILY_SIGNING_SECRET || "dev-only-family-signing-secret-not-for-production",
    allowedOrigins: origins,
    notifyNote: async ({ name }) => console.log(`[family dev] note from ${name} (stored ${hasSupabase ? "in Supabase" : "in memory"}, no email sent)`),
  };
}
