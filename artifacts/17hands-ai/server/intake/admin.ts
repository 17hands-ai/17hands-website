/**
 * The owner's private view of submissions, behind /intake-admin (public/intake-admin).
 *
 *   POST /api/bio-intake/admin/session      { action: "link", next? }   -> emails the owner a sign-in link
 *                                           { action: "signin", token } -> sets the session cookie
 *                                           { action: "signout" }       -> clears it
 *   GET  /api/bio-intake/admin/submissions            -> recent submissions, newest first
 *   GET  /api/bio-intake/admin/submissions?id=<uuid>  -> one submission with short-lived file links
 *
 * There is no password. The only way in is a link emailed to the owner's address, which is fixed
 * in configuration, so nothing typed into the page decides who receives it. Nothing here writes
 * to a submission: the view is read-only.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { IntakeStore, StoredSubmission } from "./store.js";
import { hashIp } from "./token.js";

export interface AdminDeps {
  store: Pick<IntakeStore, "hitRateLimit" | "listSubmissions" | "getSubmission" | "createDownloadUrl">;
  /** Email the sign-in link to the owner. The address comes from configuration, never the request. */
  sendLink(url: string): Promise<void>;
  signingSecret: string;
  /** Exact origins allowed to call the API, e.g. "https://17hands.ai". */
  allowedOrigins: string[];
  now?: () => Date;
}

export const COOKIE_NAME = "intake_admin";
export const SESSION_DAYS = 14;
const LINK_MINUTES = 15;
/** File links outlive a normal look at the page and little more. Reloading issues new ones. */
const FILE_LINK_SECONDS = 60 * 60;
const LINK_WINDOW_SECONDS = 15 * 60;
const LINKS_PER_IP = 3;
/** Caps how many emails strangers can make the page send to the owner. */
const LINKS_GLOBAL = 6;
const SIGNIN_PER_IP = 10;
const MAX_BODY_BYTES = 2_000;
const LIST_LIMIT = 100;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type Purpose = "link" | "session";

const mac = (secret: string, data: string) => createHmac("sha256", secret).update(data).digest("base64url");

/** An HMAC-signed expiry. The purpose is part of the signature, so a link token is never a session. */
export function signAdmin(secret: string, purpose: Purpose, exp: number): string {
  const body = Buffer.from(JSON.stringify({ exp })).toString("base64url");
  return `${body}.${mac(secret, `admin-${purpose}|${body}`)}`;
}

export function verifyAdmin(secret: string, purpose: Purpose, token: string | null, now: number): boolean {
  if (!token) return false;
  const [body, signature, extra] = token.split(".");
  if (!body || !signature || extra !== undefined) return false;
  const expected = Buffer.from(mac(secret, `admin-${purpose}|${body}`));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;
  try {
    const { exp } = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as { exp?: unknown };
    return typeof exp === "number" && exp > now;
  } catch {
    return false;
  }
}

const cookie = (value: string, maxAge: number) =>
  `${COOKIE_NAME}=${value}; Path=/api/bio-intake/admin; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;

function readCookie(request: Request): string | null {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === COOKIE_NAME) return rest.join("=") || null;
  }
  return null;
}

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

const nowMs = (deps: AdminDeps) => (deps.now?.() ?? new Date()).getTime();

/** Same-origin only. A browser sends Sec-Fetch-Site on every request, Origin on every POST. */
function sameOrigin(request: Request, deps: AdminDeps, needOrigin: boolean): string | null {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return null;
  const origin = request.headers.get("origin");
  if (!origin) return needOrigin ? null : "";
  return deps.allowedOrigins.includes(origin) ? origin : null;
}

export async function handleAdminSession(request: Request, deps: AdminDeps): Promise<Response> {
  if (request.method !== "POST") return refuse(405, "method", "Use POST.");
  const origin = sameOrigin(request, deps, true);
  if (!origin) return refuse(403, "origin", "This request did not come from the page.");
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return refuse(415, "content-type", "Send JSON.");
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return refuse(413, "size", "That request is too large.");
  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return refuse(400, "body", "Bad request.");
    body = parsed as Record<string, unknown>;
  } catch {
    return refuse(400, "body", "Bad request.");
  }

  const ip = hashIp(deps.signingSecret, clientIp(request));
  const now = nowMs(deps);

  if (body.action === "signout") return json(200, { ok: true }, { "set-cookie": cookie("", 0) });

  if (body.action === "link") {
    const [mine, everyone] = await Promise.all([
      deps.store.hitRateLimit(`admin-link:${ip}`, LINK_WINDOW_SECONDS),
      deps.store.hitRateLimit("admin-link:all", LINK_WINDOW_SECONDS),
    ]);
    if (mine > LINKS_PER_IP || everyone > LINKS_GLOBAL) return refuse(429, "rate", "Too many sign-in emails. Please wait 15 minutes and try again.");
    // `next` only ever selects a submission by id, so the link cannot be pointed anywhere else.
    const next = typeof body.next === "string" && UUID.test(body.next) ? `?id=${body.next}` : "";
    const token = signAdmin(deps.signingSecret, "link", now + LINK_MINUTES * 60_000);
    // The token rides in the fragment, which browsers never send to a server or put in a Referer.
    await deps.sendLink(`${origin}/intake-admin${next}#signin=${token}`);
    return json(200, { ok: true });
  }

  if (body.action === "signin") {
    if ((await deps.store.hitRateLimit(`admin-signin:${ip}`, LINK_WINDOW_SECONDS)) > SIGNIN_PER_IP) {
      return refuse(429, "rate", "Too many tries. Please wait 15 minutes and try again.");
    }
    const token = typeof body.token === "string" ? body.token.slice(0, 400) : "";
    if (!verifyAdmin(deps.signingSecret, "link", token, now)) return refuse(401, "link", "That sign-in link has expired. Ask for a new one.");
    // One use per link: a second sign-in with the same token inside its lifetime is refused.
    const used = await deps.store.hitRateLimit(`admin-used:${mac(deps.signingSecret, token).slice(0, 32)}`, LINK_WINDOW_SECONDS * 2);
    if (used > 1) return refuse(401, "link", "That sign-in link was already used. Ask for a new one.");
    const session = signAdmin(deps.signingSecret, "session", now + SESSION_DAYS * 86_400_000);
    return json(200, { ok: true }, { "set-cookie": cookie(session, SESSION_DAYS * 86_400) });
  }

  return refuse(400, "action", "Bad request.");
}

const SLOTS = ["headshot", "logo"] as const;

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "client";

export async function handleAdminSubmissions(request: Request, deps: AdminDeps): Promise<Response> {
  if (request.method !== "GET") return refuse(405, "method", "Use GET.");
  if (sameOrigin(request, deps, false) === null) return refuse(403, "origin", "This request did not come from the page.");
  if (!verifyAdmin(deps.signingSecret, "session", readCookie(request), nowMs(deps))) return refuse(401, "signed-out", "Sign in to see submissions.");

  const id = new URL(request.url).searchParams.get("id");
  if (id === null) return json(200, { ok: true, submissions: await deps.store.listSubmissions(LIST_LIMIT) });
  if (!UUID.test(id)) return refuse(404, "missing", "No submission with that id.");
  const row = await deps.store.getSubmission(id);
  if (!row) return refuse(404, "missing", "No submission with that id.");

  const files: Record<string, { view: string; download: string; name: string }> = {};
  if (!row.files_deleted_at) {
    for (const slot of SLOTS) {
      const path = row[`${slot}_path`];
      if (!path) continue;
      const name = `${slug(row.business_name)}-${slot}${path.slice(path.lastIndexOf("."))}`;
      const [view, download] = await Promise.all([
        deps.store.createDownloadUrl(path, FILE_LINK_SECONDS),
        deps.store.createDownloadUrl(path, FILE_LINK_SECONDS, name),
      ]);
      files[slot] = { view, download, name };
    }
  }
  // Storage paths are internal; the page gets links, not paths.
  const { headshot_path: _headshot, logo_path: _logo, ...submission } = row satisfies StoredSubmission;
  return json(200, { ok: true, submission, files });
}

/** Wrap a handler so an unexpected failure (including missing configuration) is logged without personal data and answered plainly. */
export const guardedAdmin =
  (handler: (request: Request, deps: AdminDeps) => Promise<Response>, deps: () => AdminDeps) =>
  async (request: Request): Promise<Response> => {
    try {
      return await handler(request, deps());
    } catch (error) {
      console.error("bio-intake admin: request failed:", error instanceof Error ? error.message : error);
      return refuse(500, "server", "Something went wrong on our side. Please try again in a bit.");
    }
  };
