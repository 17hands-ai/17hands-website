/**
 * The family recap API, written against web-standard Request/Response so the same code runs as
 * Vercel functions (api/family), in the Vite dev server and in tests.
 *
 *   POST /api/family/unlock   { passcode }        -> sets the session cookie
 *   GET  /api/family/content                     -> recap with signed media URLs (session required)
 *   POST /api/family/note     { name, message, request?, email? }  -> stores a note for the family (session required).
 *                             request: true marks a request for an interactive card; it needs a reply email and the message is optional.
 */
import { randomUUID } from "node:crypto";
import { mediaPaths, signContent } from "./content.js";
import { hashIp, passcodeMatches, readCookie, sessionCookie, signSession, verifySession } from "./session.js";
import type { FamilyStore } from "./store.js";

export const RECAP_YEAR = 2026;

export interface FamilyDeps {
  store: FamilyStore;
  passcode: string;
  signingSecret: string;
  /** Exact origins allowed to POST, e.g. "https://17hands.ai". */
  allowedOrigins: string[];
  /** Tell the family a note arrived. Throwing is logged and does not fail the request. */
  notifyNote?(note: { name: string; message: string; request?: boolean }): Promise<void>;
  now?: () => Date;
}

const MAX_BODY_BYTES = 8_000;
const UNLOCK_PER_IP = 10;
const UNLOCK_GLOBAL = 300;
const UNLOCK_WINDOW_SECONDS = 15 * 60;
const NOTES_PER_IP = 5;
const NOTES_WINDOW_SECONDS = 3600;
/** Long enough to read the page in one sitting; a reload signs new ones. */
const MEDIA_URL_SECONDS = 6 * 3600;
export const NAME_MAX = 60;
export const MESSAGE_MAX = 1000;
export const EMAIL_MAX = 254;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const json = (status: number, body: Record<string, unknown>, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, private",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex, nofollow",
      ...headers,
    },
  });

const refuse = (status: number, error: string, message: string) => json(status, { ok: false, error, message });

const clientIp = (request: Request) =>
  request.headers.get("x-real-ip")?.trim() || request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";

const now = (deps: FamilyDeps) => (deps.now?.() ?? new Date()).getTime();

const signedIn = (request: Request, deps: FamilyDeps) =>
  verifySession(deps.signingSecret, deps.passcode, readCookie(request), now(deps));

/** POST checks: method, same-origin, JSON only (forces a CORS preflight nobody answers), size. */
async function readPost(request: Request, deps: FamilyDeps): Promise<Record<string, unknown> | Response> {
  if (request.method !== "POST") return refuse(405, "method", "Use POST.");
  const origin = request.headers.get("origin");
  if (!origin || !deps.allowedOrigins.includes(origin)) return refuse(403, "origin", "This request did not come from the page.");
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return refuse(403, "origin", "This request did not come from the page.");
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return refuse(415, "content-type", "Send JSON.");
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return refuse(413, "size", "That's too long.");
  try {
    const body = JSON.parse(text) as unknown;
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : refuse(400, "body", "Bad request.");
  } catch {
    return refuse(400, "body", "Bad request.");
  }
}

export async function handleUnlock(request: Request, deps: FamilyDeps): Promise<Response> {
  const body = await readPost(request, deps);
  if (body instanceof Response) return body;
  const ip = hashIp(deps.signingSecret, clientIp(request));
  const [mine, everyone] = await Promise.all([
    deps.store.hitRateLimit(`family-unlock:${ip}`, UNLOCK_WINDOW_SECONDS),
    deps.store.hitRateLimit("family-unlock:all", UNLOCK_WINDOW_SECONDS),
  ]);
  if (mine > UNLOCK_PER_IP || everyone > UNLOCK_GLOBAL) return refuse(429, "rate", "Too many tries. Please wait 15 minutes and try again.");
  const passcode = typeof body.passcode === "string" ? body.passcode.slice(0, 200) : "";
  if (!passcodeMatches(deps.signingSecret, deps.passcode, passcode)) {
    return refuse(401, "passcode", "That's not quite it. Check the code on your card.");
  }
  return json(200, { ok: true }, { "set-cookie": sessionCookie(signSession(deps.signingSecret, deps.passcode, now(deps))) });
}

export async function handleContent(request: Request, deps: FamilyDeps): Promise<Response> {
  if (request.method !== "GET") return refuse(405, "method", "Use GET.");
  if (!signedIn(request, deps)) return refuse(401, "locked", "Enter the family passcode.");
  const content = await deps.store.getContent(RECAP_YEAR);
  if (!content) return json(200, { ok: true, content: null });
  const urls = await deps.store.signUrls(mediaPaths(content), MEDIA_URL_SECONDS);
  return json(200, { ok: true, content: signContent(content, urls) });
}

const clean = (value: unknown, max: number) =>
  typeof value === "string"
    ? value
        .normalize("NFC")
        // Drop control characters other than newlines and tabs.
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
        .trim()
    : "";

export async function handleNote(request: Request, deps: FamilyDeps): Promise<Response> {
  const body = await readPost(request, deps);
  if (body instanceof Response) return body;
  if (!signedIn(request, deps)) return refuse(401, "locked", "Enter the family passcode.");
  // Honeypot: a field people never see. Pretend it worked.
  if (typeof body.website === "string" && body.website.trim()) return json(200, { ok: true });
  const name = clean(body.name, NAME_MAX);
  const text = clean(body.message, MESSAGE_MAX);
  const cardRequest = body.request === true;
  const email = cardRequest ? clean(body.email, EMAIL_MAX) : "";
  if (!name || name.length > NAME_MAX) return refuse(400, "name", `Add your name (up to ${NAME_MAX} characters).`);
  if ((!text && !cardRequest) || text.length > MESSAGE_MAX) return refuse(400, "message", `Write a note (up to ${MESSAGE_MAX} characters).`);
  if (cardRequest && (email.length > EMAIL_MAX || !EMAIL_PATTERN.test(email))) return refuse(400, "email", "Add an email so we can reply.");
  // A card request travels as a marked note, so it lands in the same table and email as every other note.
  const message = cardRequest ? `🎁 Interactive card request. Reply to: ${email}${text ? `\n\n${text}` : ""}` : text;
  const ip = hashIp(deps.signingSecret, clientIp(request));
  if ((await deps.store.hitRateLimit(`family-note:${ip}`, NOTES_WINDOW_SECONDS)) > NOTES_PER_IP) {
    return refuse(429, "rate", "Thank you! That's a lot of notes for one hour. Please try again later.");
  }
  await deps.store.insertNote({ id: randomUUID(), year: RECAP_YEAR, name, message });
  try {
    await deps.notifyNote?.({ name, message, request: cardRequest });
  } catch (error) {
    console.error("family: note email failed:", error instanceof Error ? error.message : error);
  }
  return json(200, { ok: true });
}

/** Wrap a handler so an unexpected failure (including missing configuration) is logged without content and answered plainly. */
export const guarded =
  (handler: (request: Request, deps: FamilyDeps) => Promise<Response>, deps: () => FamilyDeps) =>
  async (request: Request): Promise<Response> => {
    try {
      return await handler(request, deps());
    } catch (error) {
      console.error("family: request failed:", error instanceof Error ? error.message : error);
      return refuse(500, "server", "Something went wrong on our side. Please try again in a bit.");
    }
  };
