/*
 * The owner's private view of intake submissions. Talks to /api/bio-intake/admin (server/intake/admin.ts).
 * Everything a client typed reaches the page through textContent, never as HTML.
 */
(function () {
  "use strict";

  var API = "/api/bio-intake/admin/";
  var view = document.getElementById("view");
  var signOut = document.getElementById("sign-out");

  /** el("p", { class: "note" }, "text", childNode) */
  function el(tag, attrs) {
    var node = document.createElement(tag);
    for (var name in attrs || {}) if (attrs[name] != null) node.setAttribute(name, attrs[name]);
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child == null || child === false) continue;
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    }
    return node;
  }

  function show() {
    view.replaceChildren.apply(view, Array.prototype.filter.call(arguments, Boolean));
    window.scrollTo(0, 0);
  }

  function call(path, body) {
    var options = body
      ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" }
      : { credentials: "same-origin" };
    return fetch(API + path, options).then(function (response) {
      return response.json().then(
        function (data) { return { status: response.status, data: data }; },
        function () { return { status: response.status, data: { ok: false, message: "The server sent something unexpected." } }; }
      );
    });
  }

  var selectedId = function () {
    var id = new URLSearchParams(location.search).get("id");
    return id && /^[0-9a-f-]{36}$/.test(id) ? id : null;
  };
  var reference = function (id) { return id.slice(0, 8).toUpperCase(); };
  var when = function (value, withTime) {
    if (!value) return "";
    var options = withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" };
    return new Date(value).toLocaleString("en-US", options);
  };
  var STATUS = { new: "New", in_progress: "In progress", delivered: "Delivered", cancelled: "Cancelled" };
  var statusTag = function (status) {
    return el("span", { class: "status status--" + (STATUS[status] ? status : "other") }, STATUS[status] || status);
  };

  /* Sign in */

  function gate(message) {
    signOut.hidden = true;
    var button = el("button", { class: "button", type: "button" }, "Email me a sign-in link");
    var status = el("p", { class: "note", role: "status" });
    button.addEventListener("click", function () {
      button.disabled = true;
      status.textContent = "Sending.";
      call("session", { action: "link", next: selectedId() || undefined }).then(function (result) {
        if (result.data.ok) {
          status.textContent = "Sent. Open the link in the email from 17hands on this device. It works once and lasts 15 minutes.";
        } else {
          status.textContent = result.data.message || "That did not work. Try again.";
          button.disabled = false;
        }
      }, function () {
        status.textContent = "No connection. Try again.";
        button.disabled = false;
      });
    });
    show(
      el("section", { class: "gate" },
        message ? el("p", { class: "error" }, message) : null,
        el("h1", null, "Sign in"),
        el("p", { class: "lede" }, "Client details are private. The link goes to the 17hands owner inbox and nowhere else."),
        button,
        status
      )
    );
  }

  /* List */

  function list() {
    call("submissions").then(function (result) {
      if (result.status === 401) return gate();
      if (!result.data.ok) return show(el("p", { class: "error" }, result.data.message || "Could not load submissions."));
      signOut.hidden = false;
      var rows = result.data.submissions;
      show(
        el("h1", null, "Submissions"),
        el("p", { class: "lede" }, rows.length ? rows.length + (rows.length === 1 ? " submission, newest first." : " submissions, newest first.") : "Nothing has come in yet."),
        el.apply(null, ["ul", { class: "ledger" }].concat(rows.map(function (row) {
          return el("li", null,
            el("a", { href: "/intake-admin?id=" + row.id },
              el("span", { class: "ledger__date" }, when(row.created_at)),
              el("span", { class: "ref" }, reference(row.id)),
              el("span", { class: "ledger__who" }, el("strong", null, row.business_name), el("span", null, row.full_name)),
              statusTag(row.status)
            )
          );
        })))
      );
    }, offline);
  }

  /* One submission */

  function copyButton(text) {
    var button = el("button", { class: "copy", type: "button" }, "Copy");
    button.addEventListener("click", function () {
      navigator.clipboard.writeText(text).then(function () {
        button.textContent = "Copied";
        button.classList.add("copy--done");
        setTimeout(function () { button.textContent = "Copy"; button.classList.remove("copy--done"); }, 1600);
      }, function () { button.textContent = "Select it"; });
    });
    return button;
  }

  var safeLink = function (url) {
    return /^https?:\/\//i.test(url || "") ? el("a", { href: url, rel: "noreferrer noopener", target: "_blank" }, url) : document.createTextNode(url || "");
  };

  function row(label, value, extra) {
    if (value == null || value === "") return null;
    return el("div", { class: "row" }, el("dt", null, label), el("dd", null, typeof value === "string" ? value : value, extra || null), typeof value === "string" ? copyButton(value) : null);
  }

  function swatches(text) {
    var found = (text || "").match(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi);
    if (!found) return null;
    var box = el("div", { class: "swatches" });
    found.slice(0, 12).forEach(function (hex) {
      var chip = el("i");
      chip.style.background = hex;
      box.appendChild(el("span", { class: "swatch" }, chip, hex.toUpperCase()));
    });
    return box;
  }

  function asset(file, label) {
    if (!file) return null;
    return el("figure", { class: "asset" },
      el("div", { class: "asset__frame" }, el("img", { src: file.view, alt: label })),
      el("figcaption", null, label, el("a", { class: "button button--quiet", href: file.download }, "Download"))
    );
  }

  var DOMAIN = { buy: "Wants their own domain (about $12 a year, in their name)", subdomain: "Free address ending in 17hands.ai" };

  function detail(id) {
    call("submissions?id=" + id).then(function (result) {
      if (result.status === 401) return gate();
      if (!result.data.ok) {
        return show(el("a", { class: "back", href: "/intake-admin" }, "All submissions"), el("p", { class: "error" }, result.data.message || "Could not load that submission."));
      }
      signOut.hidden = false;
      var s = result.data.submission;
      var files = result.data.files;
      document.title = s.business_name + " · 17hands";
      var domain = s.domain_choice === "own" ? "Already owns " + (s.own_domain || "a domain") : DOMAIN[s.domain_choice] || s.domain_choice;
      var gone = s.files_deleted_at ? "The photo and logo were deleted on " + when(s.files_deleted_at) + "." : null;

      show(
        el("a", { class: "back", href: "/intake-admin" }, "All submissions"),
        el("h1", null, s.business_name),
        el("p", { class: "meta" }, el("span", { class: "ref" }, reference(s.id)), " · received " + when(s.created_at, true) + " · ", statusTag(s.status)),
        el("div", { class: "sheet" },
          el("aside", { class: "assets" },
            el("h2", null, "Photo and logo"),
            asset(files.headshot, "Photo"),
            asset(files.logo, "Logo"),
            gone ? el("p", { class: "note" }, gone) : null,
            !gone && !files.logo ? el("p", { class: "note" }, "No logo was sent.") : null
          ),
          el("div", { class: "answers" },
            el("h2", null, "Contact"),
            el("dl", { class: "rows" },
              row("Full name", s.full_name),
              row("Business", s.business_name),
              row("Email", s.email),
              row("Phone", s.phone),
              row("Send inquiries to", s.inquiry_email)
            ),
            el("h2", null, "Page content"),
            el("dl", { class: "rows" },
              row("About", s.about),
              row("Brand colors", s.brand_colors, swatches(s.brand_colors)),
              row("Brand fonts", s.brand_fonts),
              row("Booking link", s.booking_url),
              row("Domain", domain),
              row("Social handles", s.social_handles)
            ),
            el("h2", null, "Links, in the order the client wants them"),
            el.apply(null, ["ol", { class: "links" }].concat((s.links || []).map(function (item) {
              return el("li", null, el("div", null, el("strong", null, item.label), safeLink(item.url)), copyButton(item.url));
            }))),
            el("h2", null, "Agreements"),
            el("dl", { class: "rows" },
              el("div", { class: "row" }, el("dt", null, "Privacy policy read"), el("dd", null, when(s.consent_privacy_at, true) + " (policy dated " + s.privacy_policy_version + ")")),
              el("div", { class: "row" }, el("dt", null, "Founding client terms"), el("dd", null, when(s.consent_founding_at, true))),
              el("div", { class: "row" }, el("dt", null, "Photo and logo permission"), el("dd", null, when(s.consent_assets_at, true))),
              el("div", { class: "row" }, el("dt", null, "Files deleted after"), el("dd", null, s.delete_files_after))
            )
          )
        )
      );
    }, offline);
  }

  function offline() {
    show(el("p", { class: "error" }, "No connection. Reload to try again."));
  }

  function route() {
    var id = selectedId();
    if (id) detail(id); else list();
  }

  signOut.addEventListener("click", function () {
    call("session", { action: "signout" }).then(function () { gate(); }, offline);
  });

  // A sign-in link carries its token in the fragment. Take it out of the address bar before using it.
  function start() {
    var match = /^#signin=([\w.-]+)$/.exec(location.hash);
    if (!match) return route();
    history.replaceState(null, "", location.pathname + location.search);
    call("session", { action: "signin", token: match[1] }).then(function (result) {
      if (result.data.ok) route(); else gate(result.data.message);
    }, offline);
  }
  // The link may open in a tab that already shows this page, which changes the fragment without a reload.
  window.addEventListener("hashchange", function () { if (location.hash.indexOf("#signin=") === 0) start(); });
  start();
})();
