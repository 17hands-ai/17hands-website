import { beforeEach, describe, expect, it } from "vitest";
import { COOKIE_NAME, handleAdminSession, handleAdminSubmissions, signAdmin, verifyAdmin, type AdminDeps } from "./admin.js";
import { JPEG } from "./fixtures.js";
import { MemoryStore } from "./memory-store.js";
import type { SubmissionRow } from "./store.js";

const ORIGIN = "https://17hands.ai";
const SECRET = "test-signing-secret-that-is-long-enough";
const ID = "844019a2-1d5c-4d05-9180-d29bf1b6d0d8";
const NOW = new Date("2026-12-27T18:00:00.000Z");

const row = (overrides: Partial<SubmissionRow> = {}): SubmissionRow => ({
  id: ID,
  full_name: "Dana Reyes",
  business_name: "Reyes Realty",
  about: "<img src=x onerror=alert(1)>",
  email: "dana@example.com",
  phone: "(916) 555-0142",
  inquiry_email: "dana@example.com",
  brand_colors: null,
  brand_fonts: null,
  links: [{ label: "Listings", url: "https://example.com/listings" }],
  booking_url: null,
  domain_choice: "subdomain",
  own_domain: null,
  social_handles: null,
  headshot_path: `submissions/${ID}/headshot-abc.jpg`,
  logo_path: null,
  consent_privacy_at: "2026-11-28T20:00:00.000Z",
  consent_founding_at: "2026-11-28T20:00:00.000Z",
  consent_assets_at: "2026-11-28T20:00:00.000Z",
  privacy_policy_version: "2026-11-17",
  delete_files_after: "2027-11-28",
  ...overrides,
});

let store: MemoryStore;
let sent: string[];
let deps: AdminDeps;

beforeEach(async () => {
  store = new MemoryStore();
  sent = [];
  deps = { store, sendLink: async (url) => void sent.push(url), signingSecret: SECRET, allowedOrigins: [ORIGIN], now: () => NOW };
  await store.insertSubmission(row());
  store.files.set(row().headshot_path, JPEG);
});

const post = (body: unknown, headers: Record<string, string> = {}) =>
  handleAdminSession(
    new Request(`${ORIGIN}/api/bio-intake/admin/session`, {
      method: "POST",
      headers: { origin: ORIGIN, "content-type": "application/json", "x-real-ip": "203.0.113.7", ...headers },
      body: JSON.stringify(body),
    }),
    deps,
  );

const get = (query: string, cookie?: string, headers: Record<string, string> = {}) =>
  handleAdminSubmissions(
    new Request(`${ORIGIN}/api/bio-intake/admin/submissions${query}`, { headers: { ...(cookie ? { cookie } : {}), ...headers } }),
    deps,
  );

const tokenFrom = (url: string) => url.split("#signin=")[1];

async function signIn() {
  await post({ action: "link" });
  const response = await post({ action: "signin", token: tokenFrom(sent[0]) });
  return response.headers.get("set-cookie")!.split(";")[0];
}

describe("sign-in link", () => {
  it("is emailed, points at this site, and is not returned to the caller", async () => {
    const response = await post({ action: "link", next: ID });
    expect(await response.json()).toEqual({ ok: true });
    expect(sent).toHaveLength(1);
    expect(sent[0].startsWith(`${ORIGIN}/intake-admin?id=${ID}#signin=`)).toBe(true);
  });

  it("ignores a next value that is not a submission id", async () => {
    await post({ action: "link", next: "//evil.example/" });
    expect(sent[0].startsWith(`${ORIGIN}/intake-admin#signin=`)).toBe(true);
  });

  it("refuses another site, a missing origin and a cross-site fetch", async () => {
    expect((await post({ action: "link" }, { origin: "https://evil.example" })).status).toBe(403);
    expect((await post({ action: "link" }, { origin: "" })).status).toBe(403);
    expect((await post({ action: "link" }, { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect(sent).toHaveLength(0);
  });

  it("stops sending after a few requests", async () => {
    for (let i = 0; i < 3; i++) expect((await post({ action: "link" })).status).toBe(200);
    expect((await post({ action: "link" })).status).toBe(429);
    expect(sent).toHaveLength(3);
  });

  it("caps emails across all addresses", async () => {
    for (let i = 0; i < 6; i++) await post({ action: "link" }, { "x-real-ip": `198.51.100.${i}` });
    expect((await post({ action: "link" }, { "x-real-ip": "198.51.100.99" })).status).toBe(429);
    expect(sent).toHaveLength(6);
  });
});

describe("signing in", () => {
  it("trades a fresh link for a locked-down session cookie, once", async () => {
    await post({ action: "link" });
    const token = tokenFrom(sent[0]);
    const response = await post({ action: "signin", token });
    expect(response.status).toBe(200);
    const cookie = response.headers.get("set-cookie")!;
    expect(cookie).toMatch(new RegExp(`^${COOKIE_NAME}=[\\w.-]+; Path=/api/bio-intake/admin; Max-Age=\\d+; HttpOnly; Secure; SameSite=Strict$`));
    expect((await post({ action: "signin", token })).status).toBe(401);
  });

  it("refuses an expired link, a forged one and a session token used as a link", async () => {
    const expired = signAdmin(SECRET, "link", NOW.getTime() - 1);
    const forged = signAdmin("another-secret-another-secret-another", "link", NOW.getTime() + 60_000);
    const session = signAdmin(SECRET, "session", NOW.getTime() + 60_000);
    for (const token of [expired, forged, session, "", "a.b.c"]) expect((await post({ action: "signin", token })).status).toBe(401);
  });

  it("does not accept a link token as a session", () => {
    const link = signAdmin(SECRET, "link", NOW.getTime() + 60_000);
    expect(verifyAdmin(SECRET, "link", link, NOW.getTime())).toBe(true);
    expect(verifyAdmin(SECRET, "session", link, NOW.getTime())).toBe(false);
  });

  it("signs out by clearing the cookie", async () => {
    const response = await post({ action: "signout" });
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
  });
});

describe("submissions", () => {
  it("shows nothing without a session", async () => {
    for (const query of ["", `?id=${ID}`]) {
      const response = await get(query);
      expect(response.status).toBe(401);
      expect(JSON.stringify(await response.json())).not.toContain("Dana");
    }
    expect((await get("", `${COOKIE_NAME}=${signAdmin(SECRET, "link", NOW.getTime() + 60_000)}`)).status).toBe(401);
  });

  it("refuses a request another site made with the owner's cookie", async () => {
    const cookie = await signIn();
    expect((await get("", cookie, { "sec-fetch-site": "cross-site" })).status).toBe(403);
  });

  it("lists submissions for the owner, with no cache", async () => {
    const response = await get("", await signIn());
    expect(response.headers.get("cache-control")).toBe("no-store, private");
    const body = (await response.json()) as { submissions: Record<string, unknown>[] };
    expect(body.submissions).toEqual([{ id: ID, created_at: "2026-11-28T20:00:00.000Z", status: "new", full_name: "Dana Reyes", business_name: "Reyes Realty" }]);
  });

  it("returns one submission with file links and without storage paths", async () => {
    const response = await get(`?id=${ID}`, await signIn());
    const body = (await response.json()) as { submission: Record<string, unknown>; files: Record<string, { view: string; download: string; name: string }> };
    expect(body.submission.email).toBe("dana@example.com");
    expect(body.submission).not.toHaveProperty("headshot_path");
    expect(body.submission).not.toHaveProperty("logo_path");
    expect(Object.keys(body.files)).toEqual(["headshot"]);
    expect(body.files.headshot.name).toBe("reyes-realty-headshot.jpg");
    expect(body.files.headshot.download).toContain("download=reyes-realty-headshot.jpg");
  });

  it("offers no file links once the files are deleted", async () => {
    await store.markFilesDeleted(ID, NOW.toISOString());
    const body = (await (await get(`?id=${ID}`, await signIn())).json()) as { files: object };
    expect(body.files).toEqual({});
  });

  it("answers 404 for an unknown or malformed id", async () => {
    const cookie = await signIn();
    expect((await get("?id=00000000-0000-0000-0000-000000000000", cookie)).status).toBe(404);
    expect((await get("?id=1%20or%201=1", cookie)).status).toBe(404);
  });

  it("ends the session when it expires", async () => {
    const cookie = await signIn();
    deps.now = () => new Date(NOW.getTime() + 15 * 86_400_000);
    expect((await get("", cookie)).status).toBe(401);
  });
});
