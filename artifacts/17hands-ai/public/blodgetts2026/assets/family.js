// Blodgetts 2026 family recap. Nothing private ships in this file: the recap comes from
// /api/family/content after the passcode check, and is rendered with textContent only.
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const lock = $("#lock");
  const recap = $("#recap");
  const controls = $(".controls");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const el = (tag, attrs = {}, children = []) => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value === undefined || value === null || value === false) continue;
      if (key === "text") node.textContent = value;
      else if (key === "class") node.className = value;
      else node.setAttribute(key, value === true ? "" : value);
    }
    for (const child of [].concat(children)) if (child) node.append(child);
    return node;
  };

  /** Blank lines start a new paragraph. */
  const paragraphs = (text, className = "prose") =>
    el("div", { class: className }, String(text || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => el("p", { text: p })));

  const image = (photo, sizes) =>
    photo && photo.src ? el("img", { src: photo.src, alt: photo.alt || "", loading: "lazy", decoding: "async", sizes }) : null;

  const say = (target, message, tone) => {
    target.textContent = message;
    if (tone) target.dataset.tone = tone;
    else delete target.dataset.tone;
  };

  async function api(path, options = {}) {
    const response = await fetch(`/api/family/${path}`, {
      credentials: "same-origin",
      cache: "no-store",
      ...options,
      headers: options.body ? { "content-type": "application/json" } : undefined,
    });
    let data = {};
    try {
      data = await response.json();
    } catch {
      /* non-JSON error page */
    }
    return { status: response.status, data };
  }

  /* ---------- Lock screen ---------- */

  const lockForm = $(".lock__form");
  const lockMessage = $(".form-message", lockForm);

  lockForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = $("#passcode");
    const button = $("button", lockForm);
    if (!input.value.trim()) return say(lockMessage, "Enter the code from your card.", "error");
    button.disabled = true;
    say(lockMessage, "Opening…");
    try {
      const { status, data } = await api("unlock", { method: "POST", body: JSON.stringify({ passcode: input.value }) });
      if (status === 200) {
        input.value = "";
        say(lockMessage, "");
        await load();
      } else {
        say(lockMessage, data.message || "Something went wrong. Please try again.", "error");
        input.select();
      }
    } catch {
      say(lockMessage, "Couldn't reach the page. Check your connection and try again.", "error");
    } finally {
      button.disabled = false;
    }
  });

  /* ---------- Recap ---------- */

  async function load() {
    let result;
    try {
      result = await api("content");
    } catch {
      return showLock();
    }
    if (result.status !== 200) return showLock(result.status >= 500 ? "The page is having a moment. Please try again soon." : "");
    lock.hidden = true;
    recap.hidden = false;
    controls.hidden = false;
    render(result.data.content);
    document.title = result.data.content ? `${result.data.content.title}` : document.title;
  }

  function showLock(message) {
    lock.hidden = false;
    recap.hidden = true;
    controls.hidden = false;
    if (message) say(lockMessage, message, "error");
  }

  function render(content) {
    recap.replaceChildren();
    if (!content) {
      recap.append(
        el("section", { class: "empty" }, [
          el("div", {}, [
            el("p", { class: "hero__year", "aria-hidden": "true", text: "2026" }),
            el("h1", { class: "hero__title", text: "The Blodgetts' year in review" }),
            el("p", { class: "prose empty__text", text: "We're putting it together. Check back soon." }),
          ]),
        ]),
      );
      return;
    }

    // Hero
    const cover = image(content.cover, "(min-width: 64rem) 64rem, 100vw");
    if (cover) cover.loading = "eager";
    recap.append(
      el("header", { class: "hero" }, [
        el("p", { class: "hero__year", "aria-hidden": "true", text: String(content.year || 2026) }),
        el("h1", { class: "hero__title", text: content.title }),
        paragraphs(content.intro, "prose hero__intro"),
        cover && el("figure", { class: "hero__cover" }, cover),
      ]),
    );

    // Highlights
    if (content.highlights && content.highlights.length) {
      recap.append(
        el("section", { class: "section", "aria-labelledby": "highlights-title" }, [
          el("p", { class: "eyebrow", text: "Our year" }),
          el("h2", { class: "section__title", id: "highlights-title", text: "Highlights" }),
          el(
            "ol",
            { class: "highlights" },
            content.highlights.map((h) => {
              const photo = image(h.photo, "(min-width: 48rem) 30rem, 100vw");
              return el("li", { class: `highlight reveal${photo ? " highlight--photo" : ""}` }, [
                el("div", {}, [
                  h.when && el("p", { class: "eyebrow", text: h.when }),
                  el("h3", { class: "highlight__title", text: h.title }),
                  paragraphs(h.text, "prose highlight__text"),
                ]),
                photo && el("figure", { class: "highlight__photo" }, photo),
              ]);
            }),
          ),
        ]),
      );
    }

    // People
    if (content.people && content.people.length) {
      recap.append(
        el("section", { class: "section", "aria-labelledby": "people-title" }, [
          el("p", { class: "eyebrow", text: "Who we are this year" }),
          el("h2", { class: "section__title", id: "people-title", text: "The family" }),
          el(
            "div",
            { class: "people" },
            content.people.map((p) => {
              const photo = image(p.photo, "136px");
              return el("article", { class: "person reveal" }, [
                photo && el("div", { class: "person__photo" }, photo),
                el("h3", { class: "person__name", text: p.name }),
                p.tagline && el("p", { class: "person__tagline", text: p.tagline }),
                paragraphs(p.text, "person__text"),
                p.favorites && p.favorites.length
                  ? el("ul", { class: "chips", "aria-label": `${p.name}'s favorites` }, p.favorites.map((f) => el("li", { text: f })))
                  : null,
              ]);
            }),
          ),
        ]),
      );
    }

    // Closing
    if (content.closing || content.signoff) {
      recap.append(
        el("section", { class: "section closing reveal" }, [
          content.closing && paragraphs(content.closing),
          content.signoff && el("p", { class: "signoff", text: content.signoff }),
        ]),
      );
    }

    recap.append(noteSection());
    recap.append(el("footer", {}, el("a", { href: "/" }, ["Made with love · ", el("b", { text: "17hands.ai" })])));

    setupMusic(content.music);
    setupReveal();
  }

  /* ---------- Notes ---------- */

  function noteSection() {
    const message = el("p", { class: "form-message", role: "status", "aria-live": "polite" });
    const nameInput = el("input", { name: "name", type: "text", maxlength: "60", autocomplete: "name", required: true });
    const textInput = el("textarea", { name: "message", maxlength: "1000", required: true, rows: "5" });
    const trap = el("input", { name: "website", type: "text", tabindex: "-1", autocomplete: "off" });
    const button = el("button", { type: "submit", class: "button", text: "Send note" });
    const form = el("form", { class: "note__form", novalidate: true }, [
      el("label", {}, ["Your name", nameInput]),
      el("label", {}, ["Your note", textInput]),
      el("div", { class: "trap", "aria-hidden": "true" }, el("label", {}, ["Leave this empty", trap])),
      button,
      message,
    ]);

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!nameInput.value.trim()) return say(message, "Add your name.", "error");
      if (!textInput.value.trim()) return say(message, "Write a note.", "error");
      button.disabled = true;
      say(message, "Sending…");
      try {
        const { status, data } = await api("note", {
          method: "POST",
          body: JSON.stringify({ name: nameInput.value, message: textInput.value, website: trap.value }),
        });
        if (status === 200) {
          form.reset();
          say(message, "Thank you! Your note is on its way to us.");
        } else if (status === 401) {
          showLock("Please enter the code again.");
        } else {
          say(message, data.message || "Something went wrong. Please try again.", "error");
        }
      } catch {
        say(message, "Couldn't send. Check your connection and try again.", "error");
      } finally {
        button.disabled = false;
      }
    });

    return el("section", { class: "section note reveal", "aria-labelledby": "note-title" }, [
      el("p", { class: "eyebrow", text: "Say hello" }),
      el("h2", { class: "section__title", id: "note-title", text: "Leave us a note" }),
      el("p", { class: "prose note__lede", text: "We'd love to hear from you. Only our family reads these." }),
      form,
      el("p", { class: "note__fine", text: "We keep your name and note so we can read them. Nothing else about you is stored." }),
    ]);
  }

  /* ---------- Reveal on scroll ---------- */

  function setupReveal() {
    const items = recap.querySelectorAll(".reveal");
    if (reduceMotion || !("IntersectionObserver" in window)) return items.forEach((n) => n.classList.add("is-visible"));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    items.forEach((n) => observer.observe(n));
  }

  /* ---------- Music: never autoplays ---------- */

  let audio;
  function setupMusic(music) {
    const button = $("[data-music]");
    if (!music || !music.src) return (button.hidden = true);
    audio = audio || new Audio();
    audio.src = music.src;
    audio.loop = true;
    audio.preload = "none";
    audio.volume = 0.6;
    button.hidden = false;
    button.title = music.credit ? `${music.title} · ${music.credit}` : music.title;
    button.setAttribute("aria-label", `Play music: ${music.title}`);
    button.onclick = async () => {
      if (audio.paused) {
        try {
          await audio.play();
          button.setAttribute("aria-pressed", "true");
        } catch {
          button.setAttribute("aria-pressed", "false");
        }
      } else {
        audio.pause();
        button.setAttribute("aria-pressed", "false");
      }
    };
  }

  /* ---------- Snow ---------- */

  const snow = (() => {
    const canvas = $(".snow");
    const ctx = canvas.getContext("2d");
    const button = $("[data-snow]");
    let flakes = [];
    let frame = 0;
    let running = false;
    let width = 0;
    let height = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.round(Math.min(90, (width * height) / 14000));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.8 + Math.random() * 2.2,
        speed: 0.25 + Math.random() * 0.7,
        drift: Math.random() * Math.PI * 2,
      }));
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.y += f.speed;
        f.drift += 0.01;
        f.x += Math.sin(f.drift) * 0.35;
        if (f.y > height + 4) {
          f.y = -4;
          f.x = Math.random() * width;
        }
        ctx.beginPath();
        ctx.fillStyle = f.r > 2 ? "rgba(250, 236, 228, 0.75)" : "rgba(250, 248, 253, 0.5)";
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (running) return;
      running = true;
      canvas.hidden = false;
      resize();
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
      ctx.clearRect(0, 0, width, height);
      canvas.hidden = true;
    };

    // On by default unless the visitor prefers reduced motion; their choice is remembered.
    let wanted = reduceMotion ? false : true;
    try {
      const saved = localStorage.getItem("blodgetts2026-snow");
      if (saved !== null) wanted = saved === "on";
    } catch {
      /* storage blocked */
    }
    const apply = () => {
      button.setAttribute("aria-pressed", String(wanted));
      if (wanted && !document.hidden) start();
      else stop();
    };
    button.addEventListener("click", () => {
      wanted = !wanted;
      try {
        localStorage.setItem("blodgetts2026-snow", wanted ? "on" : "off");
      } catch {
        /* storage blocked */
      }
      apply();
    });
    document.addEventListener("visibilitychange", apply);
    window.addEventListener("resize", () => running && resize());
    return { apply };
  })();

  snow.apply();
  load();
})();
