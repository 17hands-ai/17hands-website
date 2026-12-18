/*
 * Anonymous visit counts for this page, sent to the same Umami account as the rest of the site.
 * Umami's own script is not loaded here: the page's Content-Security-Policy only runs our files.
 * NEVER pass names, the family code, or anything typed in the note form. Cards are identified by
 * their position on the tree ("person-1"), because names are only shown after the passcode.
 */
(() => {
  "use strict";

  const ENDPOINT = "https://gateway.umami.is/api/send"; // its origin must be in connect-src (vercel.json)
  const website = document.querySelector('meta[name="umami-website-id"]')?.content || "";
  const canonical = document.querySelector('link[rel="canonical"]')?.href || "";
  // Counts only on the live site. In dev the placeholders are unfilled, and previews have another host.
  const live = /^[0-9a-f-]{36}$/.test(website) && canonical.startsWith(`${location.origin}/`);

  /** Without a name this counts a page view. Never throws and never delays the page. */
  const track = (name, data) => {
    if (!live) return;
    const payload = {
      website,
      hostname: location.hostname,
      url: location.pathname,
      title: "The Blodgetts 2026",
      language: navigator.language,
      screen: `${screen.width}x${screen.height}`,
      referrer: "",
      ...(name ? { name, data } : {}),
    };
    fetch(ENDPOINT, {
      method: "POST",
      keepalive: true,
      credentials: "omit",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "event", payload }),
    }).catch(() => {});
  };

  window.BlodgettsStats = { track };
  track();
})();
