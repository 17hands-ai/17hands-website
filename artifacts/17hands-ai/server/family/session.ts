/**
 * The passcode check and the session cookie it earns.
 *
 * The cookie is an HMAC-signed expiry, HttpOnly, Secure, SameSite=Strict and scoped to
 * /api/family, so page scripts cannot read it and other sites cannot send it.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE_NAME = "blodgetts_family";
export const SESSION_DAYS = 90;

const mac = (secret: string, data: string) => createHmac("sha256", secret).update(data).digest("base64url");

/** Case, spacing and punctuation don't matter, so "Jingle Bells!" and "jinglebells" both open the page. */
export const normalizePasscode = (value: string) => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Constant-time comparison, done on HMACs so the lengths always match. */
export function passcodeMatches(secret: string, expected: string, given: string): boolean {
  const a = Buffer.from(mac(secret, `passcode:${normalizePasscode(expected)}`));
  const b = Buffer.from(mac(secret, `passcode:${normalizePasscode(given)}`));
  return normalizePasscode(given).length > 0 && timingSafeEqual(a, b);
}

/**
 * The passcode version is part of the signature, so changing FAMILY_PASSCODE signs everyone out.
 */
export function signSession(secret: string, passcode: string, now: number): string {
  const exp = now + SESSION_DAYS * 86_400_000;
  const body = Buffer.from(JSON.stringify({ exp })).toString("base64url");
  return `${body}.${mac(secret, `${body}|${mac(secret, normalizePasscode(passcode))}`)}`;
}

export function verifySession(secret: string, passcode: string, token: string | null, now: number): boolean {
  if (!token) return false;
  const [body, signature, extra] = token.split(".");
  if (!body || !signature || extra !== undefined) return false;
  const expected = Buffer.from(mac(secret, `${body}|${mac(secret, normalizePasscode(passcode))}`));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;
  try {
    const { exp } = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as { exp?: unknown };
    return typeof exp === "number" && exp > now;
  } catch {
    return false;
  }
}

export function readCookie(request: Request, name = COOKIE_NAME): string | null {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=") || null;
  }
  return null;
}

export const sessionCookie = (token: string) =>
  `${COOKIE_NAME}=${token}; Path=/api/family; Max-Age=${SESSION_DAYS * 86_400}; HttpOnly; Secure; SameSite=Strict`;

export const clearedCookie = () => `${COOKIE_NAME}=; Path=/api/family; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;

/** Rate limiting needs to recognise an address again, not to know it, so only a keyed hash is used. */
export const hashIp = (secret: string, ip: string) => createHmac("sha256", secret).update(`family-ip:${ip}`).digest("hex").slice(0, 32);
