/*
 * The landing "gotcha": our printed card says "Happy New 2027 Year". We own it with a wink, flip
 * the words into place, then show the code form. Text only (textContent), no network, no storage.
 */
(() => {
  "use strict";

  const root = document.querySelector(".gotcha");
  const entry = document.querySelector(".lock__entry");
  if (!root || !entry) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const steps = [...root.querySelectorAll(".gotcha__step")];
  const card = root.querySelector(".xcard");
  const base = root.querySelector(".xcard__base");
  const num = root.querySelector('[data-word="year-num"]');
  const year = root.querySelector('[data-word="year"]');
  const announce = root.querySelector("[data-announce]");
  // Reading time is the same for everyone; reduced motion only drops the animation, not the pause.
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const skip = root.querySelector(".gotcha__skip");
  const show = (name) => {
    for (const step of steps) step.hidden = step.dataset.step !== name;
    skip.hidden = name === "fixed"; // the last step has its own button
    const shown = steps.find((s) => s.dataset.step === name);
    if (shown) {
      shown.classList.remove("is-in");
      void shown.offsetWidth; // restart the fade-in
      shown.classList.add("is-in");
    }
  };

  /**
   * Swap "2027" and "Year", cut out of the printed card: the font is monospaced, so the two words
   * trade places exactly. Each arcs over or under the other while it spins (FLIP).
   */
  const flipWords = async () => {
    const before = new Map([num, year].map((w) => [w, w.getBoundingClientRect()]));
    card.classList.add("is-fixed");
    base.alt = "Our Christmas card, fixed: Merry Christmas and Happy New Year 2027! From our family to yours, the Blodgett Family.";
    if (reduceMotion || !Element.prototype.animate) return;
    const runs = [num, year].map((w, i) => {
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

  let busy = false;
  root.querySelectorAll("[data-choice]").forEach((button) =>
    button.addEventListener("click", async () => {
      if (busy) return;
      busy = true;
      show(button.dataset.choice);
      card.classList.add("is-spotted");
      await wait(4500); // long enough to read the gotcha line
      card.classList.remove("is-spotted");
      await flipWords();
      announce.textContent = "The card now reads: Happy New Year 2027.";
      await wait(250);
      show("fixed");
      root.querySelector('[data-step="fixed"] [data-next]').focus({ preventScroll: true });
    }),
  );

  /** Hide the intro and show the code form. family.js calls this too, e.g. after a sign-in expires. */
  const done = () => {
    root.hidden = true;
    entry.hidden = false;
    entry.classList.add("is-in");
    const input = entry.querySelector("input");
    if (input) input.focus({ preventScroll: true });
  };
  root.querySelectorAll("[data-next]").forEach((b) => b.addEventListener("click", done));

  window.BlodgettsGotcha = { done };
  show("ask");
})();
