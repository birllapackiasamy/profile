// Shared behaviour for every page on the site. Loaded synchronously from <head>
// so the per-article colour theme is applied before first paint.
(function () {
  var THEMES = 5;
  var root = new URL(".", document.currentScript.src).href;

  function themeFor(key) {
    var h = 0;
    for (var i = 0; i < key.length; i++) h = (h * 37 + key.charCodeAt(i)) >>> 0;
    return String(h % THEMES);
  }

  function formatDate(iso) {
    return new Date(iso).toLocaleDateString("en-GB", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    });
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  // Builds one card (used on the home page and in "Keep reading").
  function card(item) {
    var isDeck = item.kind === "presentation";
    var a = el("a", "card");
    a.href = root + item.href;
    a.dataset.theme = isDeck ? "deck" : themeFor(item.file.replace(/\.html$/, ""));
    if (isDeck) {
      a.target = "_blank";
      a.rel = "noopener";
    }

    var cover = el("div", "card-cover");
    cover.setAttribute("aria-hidden", "true");
    cover.append(el("span", "chip chip-light", isDeck ? "Presentation" : "Article"));
    a.append(cover);

    var body = el("div", "card-body");
    var time = el("time", "card-date", formatDate(item.date));
    time.dateTime = item.date;
    body.append(time, el("h3", "card-title", item.title));
    if (item.description) body.append(el("p", "card-blurb", item.description));

    var foot = el("div", "card-foot");
    foot.append(
      el("span", null, isDeck ? "Open slides" : item.readingMinutes + " min read"),
      el("span", "arrow", isDeck ? "\u2197" : "\u2192")
    );
    body.append(foot);
    a.append(body);
    return a;
  }

  function loadManifest() {
    return fetch(root + "manifest.json", { cache: "no-store" }).then(function (r) {
      return r.json();
    });
  }

  window.Site = { root: root, themeFor: themeFor, card: card, formatDate: formatDate, loadManifest: loadManifest };

  var m = location.pathname.match(/\/articles\/([^/]+?)(?:\.html)?\/?$/);
  if (m) document.documentElement.dataset.theme = themeFor(m[1]);

  document.addEventListener("DOMContentLoaded", function () {
    var prose = document.querySelector(".prose");

    // Reading time + progress bar (article pages)
    var rt = document.getElementById("reading-time");
    if (prose && rt) {
      var words = prose.textContent.split(/\s+/).filter(Boolean).length;
      rt.textContent = Math.max(1, Math.round(words / 220)) + " min read";
    }
    var bar = document.querySelector(".progress");
    if (bar && prose) {
      var update = function () {
        var rect = prose.getBoundingClientRect();
        var total = rect.height - window.innerHeight * 0.5;
        var done = Math.min(Math.max(-rect.top + window.innerHeight * 0.2, 0), total);
        bar.style.transform = "scaleX(" + (total > 0 ? done / total : 0) + ")";
      };
      window.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      update();
    }

    // "Keep reading" (article pages)
    var more = document.getElementById("more-grid");
    if (more) {
      var current = location.pathname.split("/").pop().replace(/\.html$/, "");
      loadManifest()
        .then(function (items) {
          var others = items
            .filter(function (i) { return i.file.replace(/\.html$/, "") !== current; })
            .slice(0, 3);
          if (!others.length) return;
          more.append.apply(more, others.map(card));
          document.getElementById("more").hidden = false;
        })
        .catch(function () {});
    }
  });
})();
