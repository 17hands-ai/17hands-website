import { beforeEach, describe, expect, it } from "vitest";
import { handleContent, handleNote, handleUnlock, MESSAGE_MAX, type FamilyDeps } from "./handlers.js";
import { MemoryFamilyStore } from "./memory-store.js";
import { COOKIE_NAME, normalizePasscode } from "./session.js";

const ORIGIN = "https://17hands.ai";
const SECRET = "test-family-signing-secret-of-good-length";

let store: MemoryFamilyStore;
let deps: FamilyDeps;
let notified: { name: string; message: string }[];

beforeEach(() => {
  store = new MemoryFamilyStore();
  notified = [];
  deps = {
    store,
    passcode: "Jingle Bells",
    signingSecret: SECRET,
    allowedOrigins: [ORIGIN],
    notifyNote: async (note) => void notified.push(note),
  };
});

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`${ORIGIN}/api/family/${path}`, {
    method: "POST",
    headers: { origin: ORIGIN, "content-type": "application/json", "x-real-ip": "203.0.113.7", ...headers },
    body: JSON.stringify(body),
  });

const get = (cookie?: string) => new Request(`${ORIGIN}/api/family/content`, { headers: cookie ? { cookie } : {} });

async function unlock(passcode = "jingle bells") {
  const response = await handleUnlock(post("unlock", { passcode }), deps);
  const setCookie = response.headers.get("set-cookie") ?? "";
  return { response, cookie: setCookie.split(";")[0] };
}

describe("unlock", () => {
  it("accepts the passcode regardless of case, spaces and punctuation", async () => {
    const { response, cookie } = await unlock("  JINGLE-bells! ");
    expect(response.status).toBe(200);
    expect(cookie.startsWith(`${COOKIE_NAME}=`)).toBe(true);
    const header = response.headers.get("set-cookie")!;
    expect(header).toContain("HttpOnly");
    expect(header).toContain("Secure");
    expect(header).toContain("SameSite=Strict");
    expect(header).toContain("Path=/api/family");
  });

  it("refuses a wrong or empty passcode without a cookie", async () => {
    for (const passcode of ["jingle", "", "!!!"]) {
      const { response } = await unlock(passcode);
      expect(response.status).toBe(401);
      expect(response.headers.get("set-cookie")).toBeNull();
    }
  });

  it("refuses other origins and non-JSON bodies", async () => {
    expect((await handleUnlock(post("unlock", { passcode: "jingle bells" }, { origin: "https://evil.example" }), deps)).status).toBe(403);
    expect((await handleUnlock(post("unlock", { passcode: "jingle bells" }, { "content-type": "text/plain" }), deps)).status).toBe(415);
  });

  it("rate limits repeated guesses from one address", async () => {
    for (let i = 0; i < 10; i++) await unlock("wrong");
    expect((await unlock("jingle bells")).response.status).toBe(429);
  });
});

describe("content", () => {
  it("is locked without a valid session", async () => {
    expect((await handleContent(get(), deps)).status).toBe(401);
    expect((await handleContent(get(`${COOKIE_NAME}=forged.token`), deps)).status).toBe(401);
  });

  it("returns content with signed media and no bucket paths once unlocked", async () => {
    const { cookie } = await unlock();
    const response = await handleContent(get(cookie), deps);
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(text).not.toContain('"path"');
    const { content } = JSON.parse(text);
    expect(content.cover.src).toMatch(/^data:image\/svg\+xml/);
    expect(content.highlights[3].photo).toBeUndefined();
  });

  it("signs everyone out when the passcode changes", async () => {
    const { cookie } = await unlock();
    deps.passcode = "silent night";
    expect((await handleContent(get(cookie), deps)).status).toBe(401);
  });

  it("expires sessions", async () => {
    const { cookie } = await unlock();
    deps.now = () => new Date(Date.now() + 91 * 86_400_000);
    expect((await handleContent(get(cookie), deps)).status).toBe(401);
  });
});

describe("notes", () => {
  it("needs a session", async () => {
    expect((await handleNote(post("note", { name: "Ann", message: "Hi" }), deps)).status).toBe(401);
  });

  it("stores a cleaned note and notifies", async () => {
    const { cookie } = await unlock();
    const response = await handleNote(post("note", { name: "  Aunt Ann ", message: "Merry\u0007 Christmas!\nLove you" }, { cookie }), deps);
    expect(response.status).toBe(200);
    expect(store.notes).toHaveLength(1);
    expect(store.notes[0]).toMatchObject({ name: "Aunt Ann", message: "Merry Christmas!\nLove you", year: 2026 });
    expect(notified).toHaveLength(1);
  });

  it("validates length and drops honeypot submissions quietly", async () => {
    const { cookie } = await unlock();
    expect((await handleNote(post("note", { name: "Ann", message: "x".repeat(MESSAGE_MAX + 1) }, { cookie }), deps)).status).toBe(400);
    expect((await handleNote(post("note", { name: "", message: "hi" }, { cookie }), deps)).status).toBe(400);
    expect((await handleNote(post("note", { name: "Bot", message: "spam", website: "x" }, { cookie }), deps)).status).toBe(200);
    expect(store.notes).toHaveLength(0);
  });

  it("stores a card request with its reply email, message optional", async () => {
    const { cookie } = await unlock();
    const ok = await handleNote(post("note", { name: "Ann", message: "", request: true, email: " ann@example.com " }, { cookie }), deps);
    expect(ok.status).toBe(200);
    expect(store.notes[0].message).toBe("🎁 Interactive card request. Reply to: ann@example.com");
    expect(notified[0]).toMatchObject({ name: "Ann", request: true });
    await handleNote(post("note", { name: "Bo", message: "Love it", request: true, email: "bo@example.com" }, { cookie }), deps);
    expect(store.notes[1].message).toBe("🎁 Interactive card request. Reply to: bo@example.com\n\nLove it");
  });

  it("refuses a card request without a valid email, and ignores an email on a plain note", async () => {
    const { cookie } = await unlock();
    expect((await handleNote(post("note", { name: "Ann", message: "hi", request: true, email: "nope" }, { cookie }), deps)).status).toBe(400);
    expect((await handleNote(post("note", { name: "Ann", message: "hi", request: true }, { cookie }), deps)).status).toBe(400);
    expect((await handleNote(post("note", { name: "Ann", message: "", email: "ann@example.com" }, { cookie }), deps)).status).toBe(400);
    await handleNote(post("note", { name: "Ann", message: "hi", email: "ann@example.com" }, { cookie }), deps);
    expect(store.notes.map((n) => n.message)).toEqual(["hi"]);
  });
});

it("normalizes passcodes", () => {
  expect(normalizePasscode(" Jingle-Bells 2026! ")).toBe("jinglebells2026");
});

describe("public photos and env content", () => {
  it("signs story chapter photos and keeps timeline fields", async () => {
    const { mediaPaths, signContent } = await import("./content.js");
    const content = {
      year: 2026, title: "t", intro: "i", highlights: [],
      people: [{
        name: "A", text: "", layout: "timeline" as const,
        chapters: [
          { when: "May", title: "One", text: "x", photos: [{ path: "/blodgetts2026/assets/stories/s5/01.webp", alt: "a", caption: "c" }] },
          { when: "Always", tone: "quiet" as const, text: "y", photos: [{ path: "2026/b.jpg", alt: "b" }, { path: "2026/missing.jpg", alt: "m" }] },
        ],
      }],
    };
    expect(mediaPaths(content)).toEqual(["2026/b.jpg", "2026/missing.jpg"]);
    const person = signContent(content, { "2026/b.jpg": "https://signed/b" }).people[0];
    expect(person.layout).toBe("timeline");
    expect(person.chapters?.[0]).toMatchObject({ when: "May", photos: [{ src: "/blodgetts2026/assets/stories/s5/01.webp", caption: "c" }] });
    expect(person.chapters?.[1]).toMatchObject({ tone: "quiet" });
    expect(person.chapters?.[1].photos?.[0]).toMatchObject({ src: "https://signed/b", alt: "b" });
    // The unsigned photo keeps its slot (no src), so captions matched by position stay aligned.
    expect(person.chapters?.[1].photos).toHaveLength(2);
    expect(person.chapters?.[1].photos?.[1]).toEqual({ alt: "m", caption: undefined });
  });

  it("signs family story chapter photos and keeps its signature", async () => {
    const { mediaPaths, signContent } = await import("./content.js");
    const content = {
      year: 2026, title: "t", intro: "i", highlights: [], people: [],
      together: {
        title: "Us", text: "intro", signature: "— K",
        chapters: [{ when: "April", text: "trip", photos: [{ path: "2026/us.jpg", alt: "u", caption: "c" }] }],
      },
    };
    expect(mediaPaths(content)).toEqual(["2026/us.jpg"]);
    const together = signContent(content, { "2026/us.jpg": "https://signed/us" }).together;
    expect(together).toMatchObject({ title: "Us", signature: "— K" });
    expect(together?.chapters?.[0]).toMatchObject({ when: "April", photos: [{ src: "https://signed/us", caption: "c" }] });
  });

  it("serves site photo paths as they are and signs only bucket paths", async () => {
    const { mediaPaths, signContent } = await import("./content.js");
    const content = {
      year: 2026, title: "t", intro: "i", highlights: [],
      cover: { path: "/blodgetts2026/assets/ornaments/photos/ornament-6.webp", alt: "us" },
      people: [
        { name: "A", text: "a", photo: { path: "/blodgetts2026/assets/ornaments/photos/ornament-1.webp", alt: "A" } },
        { name: "B", text: "b", photo: { path: "2026/photos/b.jpg", alt: "B" } },
        { name: "C", text: "c", photo: { path: "/blodgetts2026/assets/../../etc/passwd", alt: "C" } },
      ],
    };
    expect(mediaPaths(content)).toEqual(["2026/photos/b.jpg", "/blodgetts2026/assets/../../etc/passwd"]);
    const signed = signContent(content, { "2026/photos/b.jpg": "https://signed/b" });
    expect(signed.cover?.src).toBe("/blodgetts2026/assets/ornaments/photos/ornament-6.webp");
    expect(signContent({ ...content, ru: { title: "Год", people: [{ text: "привет" }] } }, {}).ru?.people?.[0].text).toBe("привет");
    expect(signed.people.map((p) => p.photo?.src)).toEqual(["/blodgetts2026/assets/ornaments/photos/ornament-1.webp", "https://signed/b", undefined]);
  });

  it("reads the recap from FAMILY_CONTENT_JSON before the bucket, and rejects bad JSON", async () => {
    const { withEnvContent } = await import("./config.js");
    const store = new MemoryFamilyStore();
    const json = JSON.stringify({ year: 2026, title: "Env", intro: "", highlights: [], people: [] });
    const wrapped = withEnvContent(store, json);
    expect((await wrapped.getContent(2026))?.title).toBe("Env");
    expect(await wrapped.hitRateLimit("k", 60)).toBe(1);
    await expect(wrapped.signUrls([], 60)).resolves.toEqual({});
    expect(withEnvContent(store, undefined)).toBe(store);
    expect(() => withEnvContent(store, "{nope")).toThrow(/not valid JSON/);
    expect(() => withEnvContent(store, "{}")).toThrow(/needs year/);
  });

  it("reads a gzip-compressed FAMILY_CONTENT_JSON", async () => {
    const { withEnvContent } = await import("./config.js");
    const { gzipSync } = await import("node:zlib");
    const store = new MemoryFamilyStore();
    const json = JSON.stringify({ year: 2026, title: "Год ✨", intro: "", highlights: [], people: [] });
    const wrapped = withEnvContent(store, `gzip:${gzipSync(json).toString("base64")}`);
    expect((await wrapped.getContent(2026))?.title).toBe("Год ✨");
    expect(() => withEnvContent(store, "gzip:not-gzip")).toThrow(/not valid JSON/);
  });
});
