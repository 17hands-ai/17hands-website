import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

describe("family page statistics", () => {
  it("the page's CSP allows the endpoint stats.js sends to, and no outside scripts", () => {
    const endpoint = read("public/blodgetts2026/assets/stats.js").match(/ENDPOINT = "([^"]+)"/)![1];
    const rule = JSON.parse(read("vercel.json")).headers.find((h: { source: string }) => h.source.startsWith("/blodgetts2026"));
    const csp: string = rule.headers.find((h: { key: string }) => h.key === "Content-Security-Policy").value;
    const directive = (name: string) => csp.split(";").map((d) => d.trim().split(" ")).find(([n]) => n === name)!.slice(1);
    expect(directive("connect-src")).toEqual(["'self'", new URL(endpoint).origin]);
    expect(directive("script-src")).toEqual(["'self'"]);
  });
});
