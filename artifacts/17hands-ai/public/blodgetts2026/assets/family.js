// Blodgetts 2026 family recap. Nothing private ships in this file: the recap comes from
// /api/family/content after the passcode check, and is rendered with textContent only.
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const lock = $("#lock");
  const recap = $("#recap");
  const controls = $(".controls");
  const noteLink = $("[data-note-link]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const i18n = window.BlodgettsI18n;
  const t = (key, vars) => (i18n ? i18n.t(key, vars) : key);
  const lang = () => (i18n ? i18n.lang : "en");
  /** Anonymous counts (stats.js). Never pass names or anything the visitor typed. */
  const track = (name, data) => window.BlodgettsStats && window.BlodgettsStats.track(name, data);
  /** Server errors by code, in the visitor's language (the API answers in English). */
  const apiError = (data, fallback = "err.generic") =>
    t({ passcode: "lock.wrong", rate: "lock.rate", server: "err.server", name: "note.needName", message: "note.needMessage", email: "note.badEmail" }[data && data.error] || fallback);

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
  // **like this** becomes bold; never parsed as HTML. A bold bare domain (**example.com**) becomes a
  // link to https://example.com/; the strict pattern means the URL holds only letters, digits, dots and hyphens.
  const DOMAIN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;
  const siteLink = (domain) =>
    el("a", { class: "inline-link", href: `https://${domain}/`, target: "_blank", rel: "noopener noreferrer" }, el("strong", { text: domain }));
  const bold = (text) =>
    text.split(/\*\*(.+?)\*\*/).map((part, i) => (i % 2 ? (DOMAIN.test(part) ? siteLink(part) : el("strong", { text: part })) : part));
  const paragraph = (p) =>
    /instagram/i.test(p)
      ? el("p", {}, p.split(HANDLE).flatMap((part, i) => (i % 2 ? [instagramLink(part)] : bold(part))))
      : el("p", {}, bold(p));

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
    if (!input.value.trim()) return say(lockMessage, t("lock.empty"), "error");
    button.disabled = true;
    say(lockMessage, t("lock.opening"));
    try {
      const { status, data } = await api("unlock", { method: "POST", body: JSON.stringify({ passcode: input.value }) });
      if (status === 200) {
        input.value = "";
        say(lockMessage, "");
        await load();
        trackOpened("code");
      } else {
        say(lockMessage, apiError(data), "error");
        input.select();
      }
    } catch {
      say(lockMessage, t("err.offline"), "error");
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
    if (result.status !== 200) return showLock(result.status >= 500 ? t("err.server") : "");
    showRecap(result.data.content);
  }

  let openedTracked = false; // once per visit
  function trackOpened(how) {
    if (recap.hidden || openedTracked) return;
    openedTracked = true;
    track("recap-open", { how });
  }

  let shownContent; // kept so a language switch can re-render the recap
  function showRecap(content) {
    lock.hidden = true;
    recap.hidden = false;
    controls.hidden = false;
    shownContent = content;
    noteLink.hidden = !content; // the note form only exists once the recap is uploaded
    render(localize(content));
    document.title = content ? localize(content).title : t("doc.title");
    window.scrollTo(0, 0);
  }

  /** The code form, with the intro (gotcha.js) put away. */
  function showLock(message) {
    lock.hidden = false;
    recap.hidden = true;
    controls.hidden = false;
    noteLink.hidden = true;
    for (const node of lock.querySelectorAll(".hack, .lesson, .gotcha, .intro-skip")) node.hidden = true;
    const entry = $(".lock__entry");
    entry.hidden = false;
    entry.classList.add("is-in");
    $("#passcode").focus({ preventScroll: true });
    if (message) say(lockMessage, message, "error");
  }

  /**
   * The recap in the visitor's language. Russian lives in an optional `ru` block of the content
   * (people and highlights matched by position); anything missing there stays in English.
   */
  function localize(content) {
    if (!content || lang() !== "ru" || !content.ru) return content;
    const ru = content.ru;
    const pick = (base, over, keys) => {
      const out = { ...base };
      for (const k of keys) if (over && over[k] !== undefined && over[k] !== "") out[k] = over[k];
      return out;
    };
    // Chapters are matched by position; captions to photos by position.
    const chapters = (list, over) =>
      list &&
      list.map((c, j) => {
        const tr = (over && over.chapters && over.chapters[j]) || {};
        return {
          ...pick(c, tr, ["when", "title", "text"]),
          photos: (c.photos || []).map((ph, k) => (tr.captions && tr.captions[k] ? { ...ph, caption: tr.captions[k] } : ph)),
        };
      });
    return {
      ...pick(content, ru, ["title", "intro", "closing", "signoff"]),
      together: content.together && {
        ...pick(content.together, ru.together, ["title", "text", "signature"]),
        chapters: chapters(content.together.chapters, ru.together),
      },
      people: (content.people || []).map((p, i) => {
        const over = (ru.people || [])[i];
        const out = pick(p, over, ["name", "tagline", "text", "favorites"]);
        if (p.chapters) out.chapters = chapters(p.chapters, over);
        return out;
      }),
      highlights: (content.highlights || []).map((h, i) => pick(h, (ru.highlights || [])[i], ["when", "title", "text"])),
    };
  }

  // A language switch re-renders whatever is showing.
  if (i18n)
    i18n.onChange(() => {
      say(lockMessage, "");
      if (!recap.hidden && shownContent !== undefined) {
        if (dialog && dialog.open) dialog.close();
        // Keep a half-written note and the reading position across the re-render.
        const draft = ["name", "message", "email"].map((n) => (recap.querySelector(`.note [name="${n}"]`) || {}).value || "");
        const y = window.scrollY;
        showRecap(shownContent);
        ["name", "message", "email"].forEach((n, i) => {
          const field = recap.querySelector(`.note [name="${n}"]`);
          if (field && draft[i]) field.value = draft[i];
        });
        window.scrollTo(0, y);
      }
    });

  // Every visit opens with the intro, signed in or not. Meanwhile, quietly check the session.
  let sessionCheck;
  const checkSession = () => (sessionCheck ||= api("content").catch(() => null));
  window.BlodgettsFamily = {
    signedIn: async () => (await checkSession())?.status === 200,
    /** Called when the intro ends or is skipped: straight into the recap when signed in, else the code. */
    async continue() {
      const result = await checkSession();
      sessionCheck = undefined; // a later check (e.g. after unlocking) must ask again
      if (result && result.status === 200) {
        showRecap(result.data.content);
        return trackOpened("returning");
      }
      showLock(result && result.status >= 500 ? t("err.server") : "");
    },
  };

  function render(content) {
    recap.replaceChildren();
    // Before the recap is uploaded, still paint the tree, just without ornaments.
    if (!content) {
      recap.append(
        el("header", { class: "hero" }, [
          el("p", { class: "hero__year", "aria-hidden": "true", text: "2026" }),
          el("h1", { class: "hero__title", text: t("recap.defaultTitle") }),
        ]),
        treeScene(null),
        el("div", { class: "intro" }, el("p", { class: "prose hero__intro", text: t("recap.empty") })),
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
    const nudge = el("button", { type: "button", class: "note-nudge", text: t("note.nudge") });
    nudge.addEventListener("click", () => {
      track("note-open", { from: "tree" });
      goToNote();
    });
    recap.append(treeScene(content), el("div", { class: "intro" }, [paragraphs(content.intro, "prose hero__intro"), nudge]));

    // Highlights
    if (content.highlights && content.highlights.length) {
      recap.append(
        el("section", { class: "section", "aria-labelledby": "highlights-title" }, [
          el("p", { class: "eyebrow", text: t("recap.ourYear") }),
          el("h2", { class: "section__title", id: "highlights-title", text: t("recap.highlights") }),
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
    recap.append(el("footer", {}, el("a", { href: "/" }, [t("recap.footer"), el("b", { text: "17hands.ai" })])));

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
  const PLACEHOLDER_PEOPLE = Array.from({ length: 5 }, () => ({ placeholder: true, name: "" }));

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

  /** A painted ornament that tells a Christmas joke when tapped. */
  function decorOrnament(d, i) {
    const W = window.PaintedTree.WIDTH;
    const H = window.PaintedTree.HEIGHT;
    const button = el("button", { type: "button", class: "ornament ornament--decor", "aria-label": t("joke.label") }, [
      el("img", { src: `${ASSETS}${d.img}.webp`, alt: "", decoding: "async" }),
    ]);
    button.style.left = pct(d.x - d.w / 2, W);
    button.style.top = pct(d.y - d.w * 0.6, H);
    button.style.width = pct(d.w, W);
    button.addEventListener("click", () => {
      track("card-open", { card: "joke" });
      openJoke(i);
    });
    return button;
  }

  // Each painted ornament starts on its own joke; "Another one" walks through the rest.
  const JOKES = 11;
  function openJoke(start) {
    let n = start % JOKES;
    const question = el("h2", { class: "story__title joke__question", id: "story-title" });
    const answer = el("p", { class: "joke__answer", "aria-live": "polite" });
    const reveal = el("button", { type: "button", class: "button", text: t("joke.reveal") });
    const next = el("button", { type: "button", class: "button button--ghost", text: t("joke.next") });
    const show = () => {
      question.textContent = t(`joke.${n + 1}.q`);
      answer.textContent = t(`joke.${n + 1}.a`);
      answer.hidden = true;
      reveal.hidden = false;
    };
    reveal.addEventListener("click", () => {
      answer.hidden = false;
      reveal.hidden = true;
    });
    next.addEventListener("click", () => {
      n = (n + 1) % JOKES;
      show();
    });
    show();
    openStory(
      el("article", { class: "story__body gift-story joke-story" }, [
        el("div", { class: "gift-story__art", "aria-hidden": "true", text: "🎄😄" }),
        question,
        answer,
        el("div", { class: "gift-story__actions" }, [reveal, next]),
      ]),
    );
  }

  function treeScene(content) {
    const canvas = el("canvas", { class: "tree__canvas", "aria-hidden": "true" });
    const brush = el("div", { class: "tree__brush", "aria-hidden": "true", hidden: true });
    brush.innerHTML =
      '<svg viewBox="0 0 64 160" width="64" height="160"><path d="M14 150c-6-10-4-26 4-36l14-4c8 10 8 28 0 38-6 6-14 8-18 2z" fill="#2f7a4f"/><path d="M18 114l14-4 2-12-16 4z" fill="#cfd3de"/><rect x="20" y="10" width="12" height="92" rx="6" transform="rotate(4 26 56)" fill="#7928ca"/><circle cx="27" cy="20" r="3" fill="#e0a786"/></svg>';
    const ornaments = el("div", { class: "tree__ornaments" });
    const stage = el("div", { class: "tree__stage" }, [canvas, ornaments, brush]);
    const replay = el("button", { type: "button", class: "tree__replay", hidden: true, text: t("tree.replay") });
    const hint = el("p", {
      class: "tree__hint",
      text: content ? t("tree.hint") : t("tree.hintEmpty"),
    });
    // The intro now sits right under the tree and says the same, so skip the hint then.
    if (content && String(content.intro || "").trim()) hint.hidden = true;
    // The painted ornaments tell jokes; nothing else gives that away.
    const jokeHint = el("p", { class: "tree__hint tree__hint--jokes", text: t("tree.jokeHint") });

    // Decorations first, so photo ornaments sit on top of them.
    const decor = DECOR.map((d, i) => decorOrnament(d, i));
    const people = content ? content.people || [] : PLACEHOLDER_PEOPLE;
    const photos = [
      photoOrnament(FAMILY_SPOT, {
        family: true,
        name: content ? t("tree.allOfUs") : t("tree.comingSoon"),
        label: t("tree.openTogether"),
        photo: content && content.cover,
        // No family photo yet: keep the placeholder silhouette rather than "AO" initials.
        placeholder: !(content && content.cover),
        onOpen: () => {
          track("card-open", { card: "family" });
          openStory(content ? familyStory(content) : comingSoonStory(true));
        },
      }),
      ...people.slice(0, PERSON_SPOTS.length).map((person, i) =>
        photoOrnament(PERSON_SPOTS[i], {
          name: person.name,
          label: person.placeholder ? t("tree.openSoon") : t("tree.openPerson", { name: person.name }),
          photo: person.photo,
          placeholder: person.placeholder,
          onOpen: () => {
            track("card-open", { card: `person-${i + 1}` });
            openStory(person.placeholder ? comingSoonStory(false) : personStory(person));
          },
        }),
      ),
    ];
    // A present under the tree: an invitation to order an interactive card of your own.
    const gift = el("button", { type: "button", class: "ornament gift", "aria-label": t("gift.label") });
    gift.innerHTML = '<svg viewBox="0 0 120 112" aria-hidden="true"><ellipse cx="60" cy="106" rx="50" ry="5" fill="rgba(0,0,0,0.35)"/><rect x="14" y="44" width="92" height="60" rx="6" fill="#5b1f97"/><rect x="14" y="44" width="92" height="60" rx="6" fill="url(#giftShade)"/><rect x="8" y="32" width="104" height="18" rx="5" fill="#7928ca"/><rect x="52" y="32" width="16" height="72" fill="#e0a786"/><rect x="8" y="38" width="104" height="5" fill="rgba(255,255,255,0.12)"/><path d="M60 32c-8-16-30-22-32-10-2 9 18 12 32 10z" fill="#e0a786" stroke="#b97a5c" stroke-width="2"/><path d="M60 32c8-16 30-22 32-10 2 9-18 12-32 10z" fill="#e0a786" stroke="#b97a5c" stroke-width="2"/><circle cx="60" cy="31" r="6" fill="#f2c4a6" stroke="#b97a5c" stroke-width="2"/><circle cx="30" cy="66" r="2.4" fill="#f2c4a6"/><circle cx="88" cy="82" r="2.4" fill="#f2c4a6"/><circle cx="36" cy="90" r="1.8" fill="#f2c4a6"/><circle cx="84" cy="58" r="1.8" fill="#f2c4a6"/><defs><linearGradient id="giftShade" x1="0" x2="1"><stop offset="0" stop-color="rgba(255,255,255,0.1)"/><stop offset="1" stop-color="rgba(0,0,0,0.25)"/></linearGradient></defs></svg>';
    gift.append(el("span", { class: "gift__tag", text: t("gift.tag") }));
    gift.addEventListener("click", openGift);
    ornaments.append(...decor, ...photos, gift);

    const hang = () => {
      // Decorations and photos pop in interleaved, then sway gently at their own pace.
      const order = [];
      for (let i = 0; i < Math.max(decor.length, photos.length); i++) {
        if (photos[i]) order.push(photos[i]);
        if (decor[i]) order.push(decor[i]);
      }
      order.push(gift);
      order.forEach((node, i) => {
        node.style.transitionDelay = reduceMotion ? "0ms" : `${i * 110}ms`;
        node.style.animationDelay = `${-((i * 0.37) % 4)}s`;
        node.classList.add("is-hung");
      });
      hint.classList.add("is-visible");
      jokeHint.classList.add("is-visible");
      replay.hidden = false;
    };
    const unhang = () => {
      [...ornaments.children].forEach((node) => {
        node.style.transitionDelay = "0ms";
        node.classList.remove("is-hung");
      });
      hint.classList.remove("is-visible");
      jokeHint.classList.remove("is-visible");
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
      el("h2", { class: "sr-only", id: "tree-title", text: t("tree.title") }),
      stage,
      hint,
      jokeHint,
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
    const close = el("button", { type: "button", class: "story__close", "aria-label": t("story.close") });
    close.textContent = "\u00d7";
    close.addEventListener("click", () => dialog.close());
    dialog.replaceChildren(close, body);
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  function personStory(person) {
    const photo = image(person.photo, "(min-width: 40rem) 18rem, 60vw");
    return el("article", { class: `story__body${person.layout === "timeline" ? " story--timeline" : ""}` }, [
      photo ? el("div", { class: "story__portrait" }, photo) : el("div", { class: "story__portrait story__portrait--initials", text: initials(person.name) }),
      el("h2", { class: "story__title", id: "story-title", text: person.name }),
      person.tagline && el("p", { class: "story__tagline", text: person.tagline }),
      paragraphs(person.text, "prose story__text"),
      person.favorites && person.favorites.length
        ? el("ul", { class: "chips", "aria-label": t("story.favorites", { name: person.name }) }, person.favorites.map((f) => el("li", { text: f })))
        : null,
      ...(person.chapters || []).map(chapter),
    ]);
  }

  /** One part of a longer story: heading, text, then its photos (one large, or a row to swipe). */
  function chapter(part) {
    const photos = (part.photos || []).filter((p) => p && p.src);
    const figure = (p) => {
      const img = image(p, "(min-width: 40rem) 30rem, 85vw");
      const open = el("button", { type: "button", class: "chapter__open", "aria-label": t("story.enlarge", { what: p.caption || p.alt || "" }) }, img);
      open.addEventListener("click", () => openPhoto(p));
      return el("figure", { class: "chapter__figure" }, [open, p.caption ? el("figcaption", { text: p.caption }) : null]);
    };
    const tone = part.tone === "quiet" || part.tone === "highlight" ? ` chapter--${part.tone}` : "";
    return el("section", { class: `chapter${tone}` }, [
      part.when ? el("p", { class: "chapter__when", text: part.when }) : null,
      part.title ? el("h3", { class: "chapter__title", text: part.title }) : null,
      paragraphs(part.text, "prose story__text"),
      photos.length === 1
        ? el("div", { class: "chapter__single" }, figure(photos[0]))
        : photos.length
          ? el("div", { class: "chapter__strip", tabindex: "0", role: "group", "aria-label": t("story.photos") }, photos.map(figure))
          : null,
    ]);
  }

  /** A photo from a story, large, on top of the story. */
  let viewer;
  function openPhoto(p) {
    if (!viewer) {
      viewer = el("dialog", { class: "viewer", "aria-label": t("story.photo") });
      viewer.addEventListener("click", () => viewer.close());
      document.body.append(viewer);
    }
    const close = el("button", { type: "button", class: "story__close", "aria-label": t("story.close") });
    close.textContent = "\u00d7";
    viewer.replaceChildren(
      close,
      el("img", { src: p.src, alt: p.alt || "" }),
      p.caption ? el("p", { class: "viewer__caption", text: p.caption }) : null,
    );
    viewer.showModal();
  }

  function comingSoonStory(family) {
    return el("article", { class: "story__body" }, [
      el("div", { class: `story__portrait story__portrait--placeholder${family ? " is-family" : ""}` }),
      el("h2", { class: "story__title", id: "story-title", text: family ? t("story.together") : t("tree.comingSoon") }),
      el("p", {
        class: "prose story__text story__text--center",
        text: family ? t("story.soonFamily") : t("story.soonPerson"),
      }),
    ]);
  }

  function familyStory(content) {
    const photo = image(content.cover, "(min-width: 40rem) 36rem, 90vw");
    const together = content.together || {};
    const toHighlights = el("button", { type: "button", class: "button story__more", text: t("story.toHighlights") });
    toHighlights.addEventListener("click", () => {
      dialog.close();
      const target = document.getElementById("highlights-title");
      if (target) target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    });
    const parts = together.chapters || [];
    return el("article", { class: `story__body${parts.length ? " story--timeline" : ""}` }, [
      photo && el("div", { class: "story__cover" }, photo),
      el("h2", { class: "story__title", id: "story-title", text: together.title || t("story.together") }),
      paragraphs(together.text || content.intro, "prose story__text"),
      ...parts.map(chapter),
      together.signature && el("p", { class: "story__signature", text: together.signature }),
      content.highlights && content.highlights.length ? toHighlights : null,
    ]);
  }

  function openGift() {
    track("card-open", { card: "gift" });
    const request = el("button", { type: "button", class: "button", text: t("gift.request") });
    request.addEventListener("click", () => {
      track("note-open", { from: "gift" });
      dialog.close();
      wantCard = true;
      const box = document.querySelector('.note [name="card"]');
      if (box) {
        // The form is there: just tick the box, keeping anything already typed.
        box.checked = true;
        box.dispatchEvent(new Event("change"));
      } else {
        // A note was already sent: bring the form back, ready for a request.
        noteSent = false;
        const section = document.getElementById("note");
        if (section) section.replaceWith(noteSection());
      }
      goToNote();
    });
    openStory(
      el("article", { class: "story__body gift-story" }, [
        el("div", { class: "gift-story__art", "aria-hidden": "true", text: "🎅🎁" }),
        el("h2", { class: "story__title", id: "story-title", text: t("gift.title") }),
        el("p", { class: "prose story__text story__text--center", text: t("gift.text") }),
        el("p", { class: "gift-story__sign", text: t("gift.sign") }),
        el("div", { class: "gift-story__actions" }, [
          request,
          el("a", { class: "button button--ghost", href: "https://cal.com/17hands", target: "_blank", rel: "noopener noreferrer", text: t("gift.call") }),
        ]),
      ]),
    );
  }

  /* ---------- Notes ---------- */

  let noteSent = false; // after sending, the form gives way to a thank-you (kept across re-renders)
  let sentRequest = false; // whether what was sent was a card request
  let wantCard = false; // the "I'd like an interactive card" box

  /** Scroll to the note form (or the thank-you) and put the cursor in it. */
  function goToNote() {
    const section = document.getElementById("note");
    if (!section) return;
    section.classList.add("is-visible");
    section.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    const target = section.querySelector('[name="name"]') || section.querySelector(".note__thanks");
    if (target) target.focus({ preventScroll: true });
  }

  function noteThanks() {
    if (sentRequest) {
      return el("div", { class: "note__thanks", tabindex: "-1", role: "status" }, [
        el("p", { class: "note__thanks-title", text: t("note.requestThanksTitle") }),
        el("p", { class: "prose", text: t("note.requestThanksText") }),
      ]);
    }
    const ps = el("button", { type: "button", class: "note-nudge note__ps-button", text: t("note.psButton") });
    ps.addEventListener("click", openGift);
    return el("div", { class: "note__thanks", tabindex: "-1", role: "status" }, [
      el("p", { class: "note__thanks-title", text: t("note.thanksTitle") }),
      el("p", { class: "prose", text: t("note.thanksText") }),
      el("p", { class: "note__ps" }, [el("span", { text: t("note.ps") }), " ", ps]),
    ]);
  }

  function noteSection() {
    const message = el("p", { class: "form-message", role: "status", "aria-live": "polite" });
    const nameInput = el("input", { name: "name", type: "text", maxlength: "60", autocomplete: "name", required: true });
    const textInput = el("textarea", { name: "message", maxlength: "1000", required: true, rows: "5" });
    const trap = el("input", { name: "website", type: "text", tabindex: "-1", autocomplete: "off" });
    const cardBox = el("input", { name: "card", type: "checkbox" });
    cardBox.checked = wantCard;
    const emailInput = el("input", { name: "email", type: "email", maxlength: "254", autocomplete: "email", inputmode: "email" });
    const emailField = el("div", { class: "note__email" }, [
      el("label", {}, [t("note.email"), emailInput]),
      el("p", { class: "note__email-fine", text: t("note.emailFine") }),
    ]);
    const messageLabel = el("span", {});
    const syncCard = () => {
      wantCard = cardBox.checked;
      emailField.hidden = !wantCard;
      emailInput.required = wantCard;
      textInput.required = !wantCard;
      messageLabel.textContent = t(wantCard ? "note.messageOptional" : "note.message");
    };
    cardBox.addEventListener("change", () => {
      syncCard();
      if (wantCard) emailInput.focus();
    });
    const button = el("button", { type: "submit", class: "button", text: t("note.send") });
    const form = el("form", { class: "note__form", novalidate: true }, [
      el("label", {}, [t("note.name"), nameInput]),
      el("label", { class: "note__check" }, [cardBox, el("span", { text: t("note.wantCard") })]),
      emailField,
      el("label", {}, [messageLabel, textInput]),
      el("div", { class: "trap", "aria-hidden": "true" }, el("label", {}, ["Leave this empty", trap])),
      button,
      message,
    ]);
    syncCard();
    // Someone began writing (opening the note only moves the cursor there, so it doesn't count).
    form.addEventListener("input", () => track("note-start"), { once: true });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!nameInput.value.trim()) return say(message, t("note.needName"), "error");
      if (wantCard && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim())) {
        emailInput.focus();
        return say(message, t("note.badEmail"), "error");
      }
      if (!wantCard && !textInput.value.trim()) return say(message, t("note.needMessage"), "error");
      button.disabled = true;
      say(message, t("note.sending"));
      try {
        const { status, data } = await api("note", {
          method: "POST",
          body: JSON.stringify({
            name: nameInput.value,
            message: textInput.value,
            website: trap.value,
            ...(wantCard ? { request: true, email: emailInput.value } : {}),
          }),
        });
        if (status === 200) {
          noteSent = true;
          sentRequest = wantCard;
          track("note-sent", { type: wantCard ? "card-request" : "note" });
          wantCard = false;
          const thanks = noteThanks();
          form.replaceWith(thanks);
          thanks.focus({ preventScroll: true });
        } else if (status === 401) {
          showLock(t("lock.again"));
        } else {
          say(message, data && data.error === "rate" ? t("note.rate") : apiError(data), "error");
        }
      } catch {
        say(message, t("note.offline"), "error");
      } finally {
        button.disabled = false;
      }
    });

    return el("section", { class: "section note reveal", id: "note", "aria-labelledby": "note-title" }, [
      el("p", { class: "eyebrow", text: t("note.eyebrow") }),
      el("h2", { class: "section__title", id: "note-title", text: t("note.title") }),
      el("p", { class: "prose note__lede", text: t("note.lede") }),
      noteSent ? noteThanks() : form,
      el("p", { class: "note__fine", text: t("note.fine") }),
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
    // A re-render (e.g. a language switch) keeps the same track playing rather than restarting it.
    if (!audio || audio.dataset.track !== music.src) {
      if (audio) audio.pause();
      audio = new Audio();
      audio.dataset.track = music.src;
      audio.src = music.src;
      audio.loop = true;
      audio.preload = "none";
      audio.volume = 0.6;
    }
    button.setAttribute("aria-pressed", String(!audio.paused));
    button.hidden = false;
    button.title = music.credit ? `${music.title} · ${music.credit}` : music.title;
    button.setAttribute("aria-label", t("music.play", { title: music.title }));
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

  /* ---------- Snow: a slider from none to blizzard ---------- */

  const snow = (() => {
    const canvas = $(".snow");
    const ctx = canvas.getContext("2d");
    const slider = $("#snow-level");
    const word = $(".snow-level__word");
    const KEY = "blodgetts2026-snow-level";
    let flakes = [];
    let frame = 0;
    let running = false;
    let width = 0;
    let height = 0;
    let level = 0; // 0 to 1

    // Default: gentle snow (as before), none for reduced motion. The visitor's choice is remembered,
    // including the old on/off setting.
    let value = reduceMotion ? 0 : 35;
    try {
      const saved = localStorage.getItem(KEY);
      const old = localStorage.getItem("blodgetts2026-snow");
      if (saved !== null && !Number.isNaN(Number(saved))) value = Math.max(0, Math.min(100, Number(saved)));
      else if (old === "off") value = 0;
    } catch {
      /* storage blocked */
    }

    // How far flakes travel sideways per unit of fall, so new ones start far enough upwind
    // (off the left edge) to cover the whole screen on their diagonal path, not just one corner.
    let slope = 0;
    const newFlake = (top) => ({
      x: top ? Math.random() * (width + slope * height + 40) - slope * height - 20 : Math.random() * width,
      y: top ? -10 - Math.random() * 40 : Math.random() * height,
      r: 0.8 + Math.random() * 2.2,
      speed: 0.25 + Math.random() * 0.7,
      drift: Math.random() * Math.PI * 2,
    });

    /** How many flakes for this level and screen: a gentle 90-ish by default, hundreds in a blizzard. */
    const target = () => {
      const area = Math.max(0.45, Math.min(1.6, (width * height) / 1e6));
      return Math.round(Math.pow(level, 1.6) * 760 * area);
    };
    const fill = () => {
      const want = target();
      while (flakes.length < want) flakes.push(newFlake(false));
      if (flakes.length > want) flakes.length = want;
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      fill();
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      // Stronger snow falls faster, bigger and sideways; past halfway the wind picks up.
      const fall = 1 + level * level * 4;
      const wind = level > 0.5 ? (level - 0.5) * 2 * 2.6 : 0;
      slope = (wind * 1.2) / (0.6 * fall); // average sideways drift / average fall speed
      const grow = 1 + level * 0.7;
      const streak = level > 0.7;
      for (const f of flakes) {
        f.y += f.speed * fall;
        f.drift += 0.01 + level * 0.03;
        f.x += Math.sin(f.drift) * 0.35 + wind * (0.6 + f.speed);
        if (f.y > height + 6 || f.x > width + 20) Object.assign(f, newFlake(true));
        const r = f.r * grow;
        ctx.fillStyle = r > 2.4 ? "rgba(250, 236, 228, 0.8)" : "rgba(250, 248, 253, 0.55)";
        ctx.strokeStyle = ctx.fillStyle;
        if (streak) {
          // Blizzard flakes blur into short streaks along their path.
          ctx.lineWidth = r;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(f.x, f.y);
          ctx.lineTo(f.x - wind * 2.2, f.y - f.speed * fall * 2.2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // A whiteout haze at the top of the scale.
      if (level > 0.75) {
        ctx.fillStyle = `rgba(235, 240, 255, ${((level - 0.75) / 0.25) * 0.2})`;
        ctx.fillRect(0, 0, width, height);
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

    const label = () => t(`snow.level${value === 0 ? 0 : value < 30 ? 1 : value < 60 ? 2 : value < 85 ? 3 : 4}`);
    const apply = () => {
      level = value / 100;
      slider.value = String(value);
      slider.setAttribute("aria-valuetext", label());
      word.textContent = label();
      slider.parentElement.classList.toggle("is-blizzard", value >= 85);
      if (level > 0 && !document.hidden) {
        start();
        fill();
      } else stop();
    };
    slider.addEventListener("input", () => {
      value = Number(slider.value);
      try {
        localStorage.setItem(KEY, String(value));
      } catch {
        /* storage blocked */
      }
      apply();
    });
    document.addEventListener("visibilitychange", apply);
    window.addEventListener("resize", () => running && resize());
    if (i18n) i18n.onChange(apply);
    return { apply };
  })();

  snow.apply();
  noteLink.addEventListener("click", () => {
    track("note-open", { from: "top-button" });
    goToNote();
  });
  checkSession();
  // No intro (script blocked or failed)? Go straight on.
  if (!window.BlodgettsIntro) window.BlodgettsFamily.continue();
})();
