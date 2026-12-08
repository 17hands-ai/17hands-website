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
});

it("normalizes passcodes", () => {
  expect(normalizePasscode(" Jingle-Bells 2026! ")).toBe("jinglebells2026");
});
