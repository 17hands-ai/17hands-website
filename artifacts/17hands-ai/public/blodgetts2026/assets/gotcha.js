/*
 * The landing intro, on every visit:
 *   1. A pretend hack in a movie-style terminal (a joke and a lesson: they scanned a QR code
 *      without checking it). Cartoonish on purpose: no browser, bank or OS look-alikes.
 *   2. The reveal: three safety tips and 17hands links.
 *   3. Challenge #1: tap the typo on our printed card ("Happy New 2027 Year"), which then flips.
 *   Then family.js takes over: the recap if already signed in, else Challenge #2, the code.
 * Text only (textContent), no network, no storage.
 */
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const hack = $(".hack");
  const reveal = $(".lesson");
  const gotcha = $(".gotcha");
  const skipIntro = $(".intro-skip");
  if (!hack || !reveal || !gotcha) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let finished = false;

  const showOnly = (section) => {
    for (const s of [hack, reveal, gotcha]) s.hidden = s !== section;
    section.classList.remove("is-in");
    void section.offsetWidth; // restart the fade-in
    section.classList.add("is-in");
  };

  // family.js loads after this script (both deferred) and may still be downloading when someone
  // taps a button. Deferred scripts all run before DOMContentLoaded, so wait for that if needed.
  // (readyState is already "interactive" while deferred scripts run, so track the event itself.)
  const scriptsDone = new Promise((resolve) => document.addEventListener("DOMContentLoaded", resolve, { once: true }));
  const family = async () => window.BlodgettsFamily || (await scriptsDone, window.BlodgettsFamily);

  /** Hand over to family.js: the recap when signed in, else the code form. */
  const finish = async () => {
    if (finished) return;
    finished = true;
    document.documentElement.classList.remove("is-hacked");
    const api = await family();
    if (api) return api.continue();
    // family.js failed to load: show the code form as it is, rather than a dead end.
    for (const node of document.querySelectorAll(".hack, .lesson, .gotcha, .intro-skip")) node.hidden = true;
    document.querySelector(".lock__entry").hidden = false;
  };

  /* ---------- 1. The hack ---------- */

  const screen = $(".hack__screen");
  const punch = $(".hack__punch");
  const LINES = [
    ["> Connecting to your phone", "OK"],
    ["> Bypassing firewall (it was a candy cane)", "OK"],
    ["> Accessing cookies 🍪", "3 gingerbread, 1 half-eaten sugar cookie"],
    ["> Accessing Christmas stockings 🧦", "2 candy canes, 1 lump of coal (?!)"],
    ["> Downloading wish list", "“world peace”, “AirPods”"],
    ["> Locating bank account", "FOUND"],
    ["> Transferring $217,017.17 to North Pole Holdings LLC", ""],
    ["> 3… 2… 1…", ""],
    ["> TRANSFER COMPLETE ✔", ""],
  ];
  let hackSkipped = false;

  const type = async (text, speed) => {
    if (reduceMotion) return void screen.append(text);
    for (const ch of text) {
      if (hackSkipped) return;
      screen.append(ch);
      await wait(speed);
    }
  };

  const playHack = async () => {
    document.documentElement.classList.add("is-hacked");
    showOnly(hack);
    await wait(500);
    for (const [left, right] of LINES) {
      if (hackSkipped) return;
      await type(left, 16);
      if (right) {
        await type(" ", 0);
        // Dots fill in like a progress check, then the result.
        for (let i = 0; i < 6 && !hackSkipped; i++) {
          screen.append(".");
          if (!reduceMotion) await wait(60);
        }
        await type(" " + right, 10);
      }
      screen.append("\n");
      await wait(reduceMotion ? 120 : left.includes("3…") ? 900 : 260);
    }
    if (hackSkipped) return;
    punch.textContent = "You're starting the new year $217,000 lighter. Think of it as a New Year's resolution. 💸";
    punch.hidden = false;
    await wait(3800);
    if (hackSkipped) return;
    hack.classList.add("is-glitching");
    await wait(reduceMotion ? 0 : 700);
    if (!hackSkipped) showReveal();
  };

  const showReveal = () => {
    hackSkipped = true;
    document.documentElement.classList.remove("is-hacked");
    hack.classList.remove("is-glitching");
    showOnly(reveal);
    skipIntro.hidden = false;
    window.scrollTo(0, 0);
    $(".lesson__title").focus({ preventScroll: true });
  };

  $("[data-skip-hack]").addEventListener("click", showReveal);

  /* ---------- 2. Reveal → card ---------- */

  const card = $(".xcard");
  const base = $(".xcard__base");
  const words = [...gotcha.querySelectorAll(".xcard__word")];
  const steps = [...gotcha.querySelectorAll(".gotcha__step")];
  const miss = $(".gotcha__miss");
  const announce = $("[data-announce]");

  const showStep = (name) => {
    for (const step of steps) step.hidden = step.dataset.step !== name;
    const shown = steps.find((s) => s.dataset.step === name);
    shown.classList.remove("is-in");
    void shown.offsetWidth;
    shown.classList.add("is-in");
  };

  $("[data-to-card]").addEventListener("click", async () => {
    showOnly(gotcha);
    showStep("ask");
    window.scrollTo(0, 0);
    $("#gotcha-title").focus({ preventScroll: true });
    // Already signed in? Then Challenge #2 is skipped: the last button opens the recap.
    const api = await family();
    if (api && (await api.signedIn())) $('[data-step="fixed"] [data-next]').textContent = "Now, let's open our year 🎄";
  });

  /* ---------- 3. Spot the typo ---------- */

  const MISSES = [
    "Not quite! Look at the greeting. 👀",
    "Warmer… read “Happy New … Year” slowly. 🤓",
    "So close! Something in that line is in the wrong order. 🔄",
  ];
  let misses = 0;
  let solved = false;

  /**
   * Swap "2027" and "Year", cut out of the printed card: the font is monospaced, so the two words
   * trade places exactly. Each arcs over or under the other while it spins (FLIP).
   */
  const flipWords = async () => {
    const before = new Map(words.map((w) => [w, w.getBoundingClientRect()]));
    card.classList.add("is-fixed");
    base.alt = "Our Christmas card, fixed: Merry Christmas and Happy New Year 2027! From our family to yours, the Blodgett Family.";
    if (reduceMotion || !Element.prototype.animate) return;
    const runs = words.map((w, i) => {
      const from = before.get(w);
      const to = w.getBoundingClientRect();
      const dx = from.left - to.left;
      const lift = (i === 0 ? -1 : 1) * Math.max(28, to.height * 0.9);
      return w.animate(
        [
          { transform: `translate(${dx}px, 0) rotateX(0deg)` },
          { transform: `translate(${dx / 2}px, ${lift}px) rotateX(180deg) scale(1.15)`, offset: 0.5 },
          { transform: "translate(0, 0) rotateX(360deg)" },
        ],
        { duration: 1200, easing: "cubic-bezier(.45,0,.2,1)" },
      ).finished;
    });
    await Promise.all(runs).catch(() => {});
  };

  const solve = async (how) => {
    if (solved) return;
    solved = true;
    for (const w of words) w.disabled = true;
    showStep(how);
    card.classList.add("is-spotted");
    await wait(4500); // long enough to read the line, for everyone
    card.classList.remove("is-spotted");
    await flipWords();
    announce.textContent = "The card now reads: Happy New Year 2027.";
    await wait(250);
    showStep("fixed");
    skipIntro.hidden = true; // the last step has its own button
    $('[data-step="fixed"] [data-next]').focus({ preventScroll: true });
  };

  words.forEach((w) => w.addEventListener("click", (event) => {
    event.stopPropagation();
    solve("caught");
  }));
  card.addEventListener("click", () => {
    if (solved) return;
    miss.textContent = MISSES[Math.min(misses++, MISSES.length - 1)];
    card.classList.remove("is-wrong");
    void card.offsetWidth;
    card.classList.add("is-wrong");
  });
  $("[data-giveup]").addEventListener("click", () => solve("missed"));

  for (const b of document.querySelectorAll("[data-next]")) b.addEventListener("click", finish);

  window.BlodgettsIntro = { finish };
  playHack();
})();
