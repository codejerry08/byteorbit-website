/* ByteOrbit – small progressive enhancements.
   The site still works fully without JavaScript. */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1. Light / dark theme toggle ---------- */
  var themeBtn = document.querySelector(".theme-toggle");
  var darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function currentTheme() {
    return root.getAttribute("data-theme") || (darkQuery.matches ? "dark" : "light");
  }
  function updateThemeLabel() {
    if (!themeBtn) return;
    var next = currentTheme() === "dark" ? "light" : "dark";
    themeBtn.setAttribute("aria-label", "Switch to " + next + " mode");
    themeBtn.setAttribute("title", "Switch to " + next + " mode");
  }
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) { /* storage blocked – ignore */ }
      updateThemeLabel();
    });
    darkQuery.addEventListener("change", updateThemeLabel);
    updateThemeLabel();
  }

  /* ---------- 2. Mobile menu ---------- */
  var menuBtn = document.querySelector(".menu-toggle");
  var nav = document.getElementById("site-nav");

  function setMenu(open) {
    if (!menuBtn || !nav) return;
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
  }
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      setMenu(menuBtn.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        menuBtn.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (!nav.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false);
    });
    window.matchMedia("(min-width: 761px)").addEventListener("change", function (e) {
      if (e.matches) setMenu(false);
    });
  }

  /* ---------- 3. Header shadow once the page is scrolled ---------- */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- 4. Reveal elements as they scroll into view ---------- */
  var revealEls = document.querySelectorAll(".reveal");

  // Stagger items that sit in the same grid
  document.querySelectorAll(".grid, .news-list").forEach(function (group) {
    var items = group.querySelectorAll(":scope > .reveal");
    items.forEach(function (el, i) { el.style.setProperty("--delay", (i * 0.07) + "s"); });
  });

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.1 });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------- 5. Highlight the nav link of the section in view (home page) ---------- */
  function cleanPath(p) { return p.replace(/index\.html$/, ""); }
  var here = cleanPath(location.pathname);
  var sectionLinks = {};

  document.querySelectorAll(".nav a").forEach(function (a) {
    var url = new URL(a.href, location.href);
    if (url.hash && cleanPath(url.pathname) === here) sectionLinks[url.hash.slice(1)] = a;
  });

  var ids = Object.keys(sectionLinks);
  if (ids.length && "IntersectionObserver" in window) {
    var homeLink = document.querySelector('.nav a[aria-current="page"]');
    var visible = {};

    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { visible[entry.target.id] = entry.isIntersecting; });
      var active = null;
      ids.forEach(function (id) { if (visible[id]) active = id; });
      ids.forEach(function (id) { sectionLinks[id].classList.toggle("is-active", id === active); });
      if (homeLink) homeLink.classList.toggle("is-dimmed", !!active);
    }, { rootMargin: "-45% 0px -50% 0px" });

    ids.forEach(function (id) {
      var section = document.getElementById(id);
      if (section) spy.observe(section);
    });
  }
})();

/* ---------- 6. News: "x days ago" labels and category filter ---------- */
(function () {
  "use strict";
  var today = new Date(); today.setHours(0, 0, 0, 0);
  document.querySelectorAll(".ago[data-date]").forEach(function (el) {
    var p = el.getAttribute("data-date").split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    var days = Math.round((today - d) / 86400000);
    var text = days <= 0 ? "Today" : days === 1 ? "Yesterday" : days < 7 ? days + " days ago" :
      days < 14 ? "1 week ago" : days < 60 ? Math.floor(days / 7) + " weeks ago" : Math.floor(days / 30) + " months ago";
    el.textContent = text;
  });

  var chips = document.querySelectorAll(".filters .chip");
  var items = document.querySelectorAll(".news-list .news-item");
  var count = document.querySelector(".filter-count");
  function apply(filter) {
    var shown = 0;
    items.forEach(function (item) {
      var match = filter === "all" || item.getAttribute("data-category") === filter;
      item.hidden = !match;
      if (match) { shown++; item.classList.add("is-visible"); }
    });
    chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c.getAttribute("data-filter") === filter)); });
    if (count) count.textContent = shown + (shown === 1 ? " update" : " updates");
  }
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () { apply(chip.getAttribute("data-filter")); });
  });
  if (chips.length) apply("all");
})();
