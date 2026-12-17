/*
 * The landing intro, on every visit:
 *   1. A pretend hack in a movie-style terminal (a joke and a lesson: they scanned a QR code
 *      without checking it). Cartoonish on purpose: no browser, bank or OS look-alikes. It ends on
 *      a red, shaking "breach" screen that waits for the visitor: "Oh no! Save me!".
 *   2. The reveal: three safety tips and 17hands links.
 *   3. Spot the typo on our printed card ("Happy New 2027 Year") by tapping it; it then flips.
 *   Then family.js takes over: the recap if already signed in, else the code form.
 * Text comes from i18n.js (English or Russian) and is set with textContent. No network, no storage.
 */
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const hack = $(".hack");
  const lesson = $(".lesson");
  const gotcha = $(".gotcha");
  const skipIntro = $(".intro-skip");
  const i18n = window.BlodgettsI18n;
  if (!hack || !lesson || !gotcha || !i18n) return;
  const { t } = i18n;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let finished = false;

  const showOnly = (section) => {
    for (const s of [hack, lesson, gotcha]) s.hidden = s !== section;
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
  const save = $(".hack__save");
  const LINES = 9;
  let run = 0; // bumped to stop a typing run (skip, or a language switch restarts it)

  // The whole terminal text at once (used when the language changes after the typing is done).
  const hackText = () => {
    let out = "";
    for (let i = 1; i <= LINES; i++) {
      const [left, right] = t(`hack.line${i}`).split("|");
      out += left + (right ? " ...... " + right : "") + "\n";
    }
    return out;
  };

  const playHack = async () => {
    const me = ++run;
    const live = () => me === run;
    document.documentElement.classList.add("is-hacked");
    hack.classList.remove("is-breached", "is-glitching");
    screen.textContent = "";
    punch.hidden = true;
    save.hidden = true;
    const type = async (text, speed) => {
      if (reduceMotion) return void screen.append(text);
      for (const ch of text) {
        if (!live()) return;
        screen.append(ch);
        await wait(speed);
      }
    };
    await wait(500);
    for (let i = 1; i <= LINES; i++) {
      if (!live()) return;
      const [left, right] = t(`hack.line${i}`).split("|");
      await type(left, 42);
      if (right) {
        // Dots fill in like a progress check, then the result.
        await type(" ", 0);
        for (let d = 0; d < 6 && live(); d++) {
          screen.append(".");
          if (!reduceMotion) await wait(140);
        }
        await type(" " + right, 34);
      }
      if (!live()) return;
      screen.append("\n");
      await wait(reduceMotion ? 120 : i === 8 ? 1600 : 750);
    }
    if (!live()) return;
    // The breach: red, shaking, and it waits for the visitor.
    hack.classList.add("is-breached");
    punch.hidden = false;
    save.hidden = false;
    save.focus({ preventScroll: true });
  };

  const showLesson = async () => {
    run++; // stop any typing
    if (!reduceMotion && !hack.hidden) {
      hack.classList.remove("is-breached");
      hack.classList.add("is-glitching");
      await wait(700);
    }
    document.documentElement.classList.remove("is-hacked");
    hack.classList.remove("is-glitching", "is-breached");
    showOnly(lesson);
    skipIntro.hidden = false;
    window.scrollTo(0, 0);
    $(".lesson__title").focus({ preventScroll: true });
  };

  save.addEventListener("click", showLesson);
  $("[data-skip-hack]").addEventListener("click", () => {
    run++;
    hack.hidden = true; // no glitch when skipping
    showLesson();
  });

  /* ---------- 2. Lesson → card ---------- */

  const card = $(".xcard");
  const base = $(".xcard__base");
  const words = [...gotcha.querySelectorAll(".xcard__word")];
  const steps = [...gotcha.querySelectorAll(".gotcha__step")];
  const miss = $(".gotcha__miss");
  const announce = $("[data-announce]");
  const final = $("[data-final]");
  let signedIn = false;
  let misses = 0;
  let solved = false;
  let fixed = false;

  const showStep = (name) => {
    for (const step of steps) step.hidden = step.dataset.step !== name;
    const shown = steps.find((s) => s.dataset.step === name);
    shown.classList.remove("is-in");
    void shown.offsetWidth;
    shown.classList.add("is-in");
  };

  /** Text that depends on where the visitor is; re-run when the language changes. */
  const refresh = () => {
    base.alt = t(fixed ? "card.altFixed" : "card.alt");
    final.textContent = t(signedIn ? "card.toRecap" : "card.toCode");
    if (misses) miss.textContent = t(`card.miss${Math.min(misses, 3)}`);
    if (fixed) announce.textContent = t("card.announce");
  };

  $("[data-to-card]").addEventListener("click", async () => {
    showOnly(gotcha);
    showStep("ask");
    window.scrollTo(0, 0);
    $("#gotcha-title").focus({ preventScroll: true });
    // Already signed in? Then the code is skipped: the last button opens the recap.
    const api = await family();
    signedIn = Boolean(api && (await api.signedIn()));
    refresh();
  });

  /* ---------- 3. Spot the typo ---------- */

  /**
   * Swap "2027" and "Year", cut out of the printed card: the font is monospaced, so the two words
   * trade places exactly. Each arcs over or under the other while it spins (FLIP).
   */
  const flipWords = async () => {
    const before = new Map(words.map((w) => [w, w.getBoundingClientRect()]));
    card.classList.add("is-fixed");
    fixed = true;
    refresh();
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
    await wait(250);
    showStep("fixed");
    skipIntro.hidden = true; // the last step has its own button
    final.focus({ preventScroll: true });
  };

  words.forEach((w) =>
    w.addEventListener("click", (event) => {
      event.stopPropagation();
      solve("caught");
    }),
  );
  card.addEventListener("click", () => {
    if (solved) return;
    misses++;
    refresh();
    card.classList.remove("is-wrong");
    void card.offsetWidth;
    card.classList.add("is-wrong");
  });
  $("[data-giveup]").addEventListener("click", () => solve("missed"));

  for (const b of document.querySelectorAll("[data-next]")) b.addEventListener("click", finish);

  // Switching language mid-hack restarts the typing in the new language; elsewhere just re-label.
  i18n.onChange(() => {
    refresh();
    if (hack.hidden) return;
    if (hack.classList.contains("is-breached")) screen.textContent = hackText();
    else playHack();
  });

  window.BlodgettsIntro = { finish };
  refresh();
  showOnly(hack);
  playHack();
})();
