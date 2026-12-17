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
  // An @handle in a paragraph that mentions Instagram becomes a link to that profile. The handle is
  // matched strictly, so the URL is built only from letters, digits, dots and underscores.
  const HANDLE = /(@[A-Za-z0-9._]{0,29}[A-Za-z0-9_])/;
  const instagramLink = (handle) =>
    el("a", {
      class: "inline-link",
      href: `https://www.instagram.com/${handle.slice(1)}/`,
      target: "_blank",
      rel: "noopener noreferrer",
      text: handle,
    });
  const paragraph = (p) =>
    /instagram/i.test(p)
      ? el("p", {}, p.split(HANDLE).map((part, i) => (i % 2 ? instagramLink(part) : part)))
      : el("p", { text: p });

  const paragraphs = (text, className = "prose") =>
    el("div", { class: className }, String(text || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map(paragraph));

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
    showRecap(result.data.content);
  }

  function showRecap(content) {
    lock.hidden = true;
    recap.hidden = false;
    controls.hidden = false;
    render(content);
    document.title = content ? `${content.title}` : document.title;
    window.scrollTo(0, 0);
  }

  /** The code form, with the intro (gotcha.js) put away. */
  function showLock(message) {
    lock.hidden = false;
    recap.hidden = true;
    controls.hidden = false;
    for (const node of lock.querySelectorAll(".hack, .lesson, .gotcha, .intro-skip")) node.hidden = true;
    const entry = $(".lock__entry");
    entry.hidden = false;
    entry.classList.add("is-in");
    $("#passcode").focus({ preventScroll: true });
    if (message) say(lockMessage, message, "error");
  }

  // Every visit opens with the intro, signed in or not. Meanwhile, quietly check the session.
  let sessionCheck;
  const checkSession = () => (sessionCheck ||= api("content").catch(() => null));
  window.BlodgettsFamily = {
    signedIn: async () => (await checkSession())?.status === 200,
    /** Called when the intro ends or is skipped: straight into the recap when signed in, else the code. */
    async continue() {
      const result = await checkSession();
      sessionCheck = undefined; // a later check (e.g. after unlocking) must ask again
      if (result && result.status === 200) return showRecap(result.data.content);
      showLock(result && result.status >= 500 ? "The page is having a moment. Please try again soon." : "");
    },
  };

  function render(content) {
    recap.replaceChildren();
    // Before the recap is uploaded, still paint the tree, just without ornaments.
    if (!content) {
      recap.append(
        el("header", { class: "hero" }, [
          el("p", { class: "hero__year", "aria-hidden": "true", text: "2026" }),
          el("h1", { class: "hero__title", text: "The Blodgetts' year in review" }),
        ]),
        treeScene(null),
        el("div", { class: "intro" }, el("p", { class: "prose hero__intro", text: "We're still putting our stories together. Check back soon!" })),
      );
      startTree();
      return;
    }

    // Hero
    recap.append(
      el("header", { class: "hero" }, [
        el("p", { class: "hero__year", "aria-hidden": "true", text: String(content.year || 2026) }),
        el("h1", { class: "hero__title", text: content.title }),
      ]),
    );

    // The painted tree, with an ornament for the family and one for each person, then the intro.
    recap.append(treeScene(content), el("div", { class: "intro" }, paragraphs(content.intro, "prose hero__intro")));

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
    startTree();
    setupReveal();
  }

  /* ---------- Painted tree and ornaments ---------- */

  // Positions in the tree's 1000 x 1170 drawing space. Photo ornaments: centre of the photo and its
  // radius. Decorative ornaments: centre and width.
  const FAMILY_SPOT = { x: 500, y: 668, r: 104 };
  const PERSON_SPOTS = [
    { x: 390, y: 372, r: 54 },
    { x: 622, y: 392, r: 54 },
    { x: 282, y: 780, r: 56 },
    { x: 718, y: 800, r: 56 },
    { x: 500, y: 950, r: 56 },
    { x: 330, y: 578, r: 46 },
    { x: 676, y: 600, r: 46 },
    { x: 650, y: 985, r: 46 },
  ];
  const ASSETS = "/blodgetts2026/assets/ornaments/";
  // Painted ornaments (made with Higgsfield), hung between the photo ornaments.
  const DECOR = [
    { img: "gold-dome", x: 466, y: 292, w: 46 },
    { img: "amethyst-drop", x: 548, y: 326, w: 28 },
    { img: "cranberry", x: 328, y: 532, w: 50 },
    { img: "midnight", x: 662, y: 540, w: 52 },
    { img: "copper-star", x: 744, y: 668, w: 56 },
    { img: "emerald", x: 250, y: 636, w: 48 },
    { img: "candy", x: 388, y: 858, w: 46 },
    { img: "rose", x: 614, y: 872, w: 46 },
    { img: "emerald", x: 214, y: 958, w: 52 },
    { img: "cranberry", x: 790, y: 950, w: 50 },
    { img: "amethyst-drop", x: 352, y: 960, w: 26 },
  ];
  // Frame art: where the empty circle sits inside each frame image, as fractions of its size.
  const FRAMES = {
    person: { src: "frame.webp", ratio: 520 / 428, cx: 0.495, cy: 306 / 520, inner: 352 / 428 },
    family: { src: "frame-family.webp", ratio: 520 / 462, cx: 0.495, cy: 289 / 520, inner: 351 / 462 },
  };
  // Until the recap is uploaded, placeholders hang in every photo spot.
  const PLACEHOLDER_PEOPLE = Array.from({ length: 5 }, () => ({ placeholder: true, name: "Coming soon" }));

  let startTree = () => {};

  const initials = (name) =>
    String(name || "?")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("");

  const pct = (value, total) => `${(value / total) * 100}%`;

  /** A painted frame with a photo (or placeholder) in its window. A real button that opens a story. */
  function photoOrnament(spot, { label, name, photo, family, placeholder, onOpen }) {
    const W = window.PaintedTree.WIDTH;
    const H = window.PaintedTree.HEIGHT;
    const frame = family ? FRAMES.family : FRAMES.person;
    // Size the frame so its window is slightly larger than the photo circle, which tucks under the rim.
    const width = (spot.r * 2) / frame.inner;
    const height = width * frame.ratio;
    const face = placeholder
      ? el("span", { class: "ornament__placeholder" })
      : photo && photo.src
        ? el("img", { src: photo.src, alt: "", loading: "lazy", decoding: "async" })
        : el("span", { class: "ornament__initials", text: initials(name) });
    const window_ = el("span", { class: "ornament__photo" }, face);
    window_.style.left = pct(frame.cx - frame.inner / 2 - 0.02, 1);
    window_.style.top = pct(frame.cy - (frame.inner / 2 + 0.02) / frame.ratio, 1);
    window_.style.width = pct(frame.inner + 0.04, 1);
    const button = el(
      "button",
      { type: "button", class: `ornament ornament--photo${family ? " ornament--family" : ""}${placeholder ? " is-placeholder" : ""}`, "aria-label": label },
      [
        window_,
        el("img", { class: "ornament__frame", src: ASSETS + frame.src, alt: "", decoding: "async" }),
        // Placeholders hang unlabelled: six "coming soon" tags would crowd the tree.
        placeholder ? null : el("span", { class: "ornament__name", "aria-hidden": "true", text: name }),
      ],
    );
    button.style.left = pct(spot.x - width * frame.cx, W);
    button.style.top = pct(spot.y - height * frame.cy, H);
    button.style.width = pct(width, W);
    button.addEventListener("click", onOpen);
    return button;
  }

  function decorOrnament(d) {
    const W = window.PaintedTree.WIDTH;
    const H = window.PaintedTree.HEIGHT;
    const img = el("img", { class: "ornament ornament--decor", src: `${ASSETS}${d.img}.webp`, alt: "", "aria-hidden": "true", decoding: "async" });
    img.style.left = pct(d.x - d.w / 2, W);
    img.style.top = pct(d.y - d.w * 0.6, H);
    img.style.width = pct(d.w, W);
    return img;
  }

  function treeScene(content) {
    const canvas = el("canvas", { class: "tree__canvas", "aria-hidden": "true" });
    const brush = el("div", { class: "tree__brush", "aria-hidden": "true", hidden: true });
    brush.innerHTML =
      '<svg viewBox="0 0 64 160" width="64" height="160"><path d="M14 150c-6-10-4-26 4-36l14-4c8 10 8 28 0 38-6 6-14 8-18 2z" fill="#2f7a4f"/><path d="M18 114l14-4 2-12-16 4z" fill="#cfd3de"/><rect x="20" y="10" width="12" height="92" rx="6" transform="rotate(4 26 56)" fill="#7928ca"/><circle cx="27" cy="20" r="3" fill="#e0a786"/></svg>';
    const ornaments = el("div", { class: "tree__ornaments" });
    const stage = el("div", { class: "tree__stage" }, [canvas, ornaments, brush]);
    const replay = el("button", { type: "button", class: "tree__replay", hidden: true, text: "Paint it again" });
    const hint = el("p", {
      class: "tree__hint",
      text: content ? "Tap a photo ornament to open each of our years." : "Our photos and stories are on their way. Tap an ornament to peek.",
    });
    // The intro now sits right under the tree and says the same, so skip the hint then.
    if (content && String(content.intro || "").trim()) hint.hidden = true;

    // Decorations first, so photo ornaments sit on top of them.
    const decor = DECOR.map(decorOrnament);
    const people = content ? content.people || [] : PLACEHOLDER_PEOPLE;
    const photos = [
      photoOrnament(FAMILY_SPOT, {
        family: true,
        name: content ? "All of us" : "Coming soon",
        label: "Open our year together",
        photo: content && content.cover,
        // No family photo yet: keep the placeholder silhouette rather than "AO" initials.
        placeholder: !(content && content.cover),
        onOpen: () => openStory(content ? familyStory(content) : comingSoonStory(true)),
      }),
      ...people.slice(0, PERSON_SPOTS.length).map((person, i) =>
        photoOrnament(PERSON_SPOTS[i], {
          name: person.name,
          label: person.placeholder ? "A family member's year, coming soon" : `Open ${person.name}'s year`,
          photo: person.photo,
          placeholder: person.placeholder,
          onOpen: () => openStory(person.placeholder ? comingSoonStory(false) : personStory(person)),
        }),
      ),
    ];
    ornaments.append(...decor, ...photos);

    const hang = () => {
      // Decorations and photos pop in interleaved, then sway gently at their own pace.
      const order = [];
      for (let i = 0; i < Math.max(decor.length, photos.length); i++) {
        if (photos[i]) order.push(photos[i]);
        if (decor[i]) order.push(decor[i]);
      }
      order.forEach((node, i) => {
        node.style.transitionDelay = reduceMotion ? "0ms" : `${i * 110}ms`;
        node.style.animationDelay = `${-((i * 0.37) % 4)}s`;
        node.classList.add("is-hung");
      });
      hint.classList.add("is-visible");
      replay.hidden = false;
    };
    const unhang = () => {
      [...ornaments.children].forEach((node) => {
        node.style.transitionDelay = "0ms";
        node.classList.remove("is-hung");
      });
      hint.classList.remove("is-visible");
      replay.hidden = true;
    };

    startTree = () => {
      const tree = window.PaintedTree.create(canvas, brush, { onStart: unhang, onDone: hang });
      // Tapping the tree while it paints skips to the finished tree.
      stage.addEventListener("click", (event) => {
        if (!tree.done && !event.target.closest(".ornament")) tree.finish();
      });
      replay.addEventListener("click", () => tree.play());
      // Paint once the tree's top has scrolled a quarter of the way up the screen, so nobody misses
      // it. A margin rather than a visibility ratio, because a ratio can be unreachable when the
      // tree is taller than a short (e.g. landscape phone) viewport.
      if ("IntersectionObserver" in window) {
        const seen = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            seen.disconnect();
            tree.play();
          }
        }, { rootMargin: "0px 0px -25% 0px", threshold: 0 });
        seen.observe(stage);
      } else tree.play();
    };

    return el("section", { class: "section tree", "aria-labelledby": "tree-title" }, [
      el("h2", { class: "sr-only", id: "tree-title", text: "Our tree" }),
      stage,
      hint,
      replay,
    ]);
  }

  /* ---------- Story dialog ---------- */

  let dialog;
  function openStory(body) {
    if (!dialog) {
      dialog = el("dialog", { class: "story", "aria-labelledby": "story-title" });
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
      });
      document.body.append(dialog);
    }
    const close = el("button", { type: "button", class: "story__close", "aria-label": "Close" });
    close.textContent = "\u00d7";
    close.addEventListener("click", () => dialog.close());
    dialog.replaceChildren(close, body);
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  function personStory(person) {
    const photo = image(person.photo, "(min-width: 40rem) 18rem, 60vw");
    return el("article", { class: "story__body" }, [
      photo ? el("div", { class: "story__portrait" }, photo) : el("div", { class: "story__portrait story__portrait--initials", text: initials(person.name) }),
      el("h2", { class: "story__title", id: "story-title", text: person.name }),
      person.tagline && el("p", { class: "story__tagline", text: person.tagline }),
      paragraphs(person.text, "prose story__text"),
      person.favorites && person.favorites.length
        ? el("ul", { class: "chips", "aria-label": `${person.name}'s favorites` }, person.favorites.map((f) => el("li", { text: f })))
        : null,
    ]);
  }

  function comingSoonStory(family) {
    return el("article", { class: "story__body" }, [
      el("div", { class: `story__portrait story__portrait--placeholder${family ? " is-family" : ""}` }),
      el("h2", { class: "story__title", id: "story-title", text: family ? "Our year together" : "Coming soon" }),
      el("p", {
        class: "prose story__text story__text--center",
        text: family ? "Our family photo and story are on their way. Check back soon!" : "This ornament's story is on its way. Check back soon!",
      }),
    ]);
  }

  function familyStory(content) {
    const photo = image(content.cover, "(min-width: 40rem) 36rem, 90vw");
    const together = content.together || {};
    const toHighlights = el("button", { type: "button", class: "button story__more", text: "See our highlights" });
    toHighlights.addEventListener("click", () => {
      dialog.close();
      const target = document.getElementById("highlights-title");
      if (target) target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    });
    return el("article", { class: "story__body" }, [
      photo && el("div", { class: "story__cover" }, photo),
      el("h2", { class: "story__title", id: "story-title", text: together.title || "Our year together" }),
      paragraphs(together.text || content.intro, "prose story__text"),
      content.highlights && content.highlights.length ? toHighlights : null,
    ]);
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
  checkSession();
  // No intro (script blocked or failed)? Go straight on.
  if (!window.BlodgettsIntro) window.BlodgettsFamily.continue();
})();
