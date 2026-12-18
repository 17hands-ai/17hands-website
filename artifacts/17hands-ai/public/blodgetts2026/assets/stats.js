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

  /*
   * Every other button and link, as "button-click" with a fixed name: never the label, which can
   * hold a name. family.js counts the ornaments, gift and note buttons itself, with more detail.
   */
  const BUTTONS = [
    [".hack__save", "save-me"],
    ["[data-skip-hack]", "skip-hack"],
    ['.lesson a[href*="instagram.com"]', "lesson-instagram"],
    [".lesson a", "lesson-17hands"],
    ["[data-to-card]", "go-to-card"],
    [".xcard__word", "typo-found"],
    ["[data-giveup]", "give-up"],
    ["[data-final]", "finish-intro"],
    [".intro-skip", "skip-intro"],
    [".lock__form button", "submit-code"],
    ["[data-music]", "music"],
    ["[data-lang]", "language"],
    [".tree__replay", "replay-tree"],
    [".story__more", "see-highlights"],
    [".story__close", "close-card"],
    ['.story a[href*="cal.com"]', "gift-book-a-call"],
    [".inline-link", "instagram-in-text"],
    [".note button[type=submit]", "send-note"],
    ["#recap footer a", "footer-17hands"],
  ];
  // Capture phase: some buttons are removed or stop the event in their own handlers.
  document.addEventListener(
    "click",
    (event) => {
      const target = event.target.closest?.("button, a[href]");
      const known = target && BUTTONS.find(([selector]) => target.matches(selector));
      if (known) track("button-click", { button: known[1] });
    },
    true,
  );
  document.querySelector("#snow-level")?.addEventListener("change", () => track("button-click", { button: "snow" }), { once: true });

  window.BlodgettsStats = { track };
  track();
})();
