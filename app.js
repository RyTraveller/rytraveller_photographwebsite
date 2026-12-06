/* =========================================================================
   Photo Reason — portfolio template runtime.
   Renders the page from the content globals defined in content/*.js:
     window.PORTFOLIO_SITE   — structure (projects, images, social)
     window.PORTFOLIO_I18N   — { en, 'zh-hans' } text per language
   No framework, no build step, no fetch() (so it works from file:// too).
   ========================================================================= */

(function () {
  "use strict";

  var SITE = window.PORTFOLIO_SITE || { projects: [], social: [] };
  var I18N = window.PORTFOLIO_I18N || {};

  // Fixed display order + native labels for the language switch.
  var LOCALES = [
    { code: "en", label: "EN" },
    { code: "zh-hans", label: "简体" },
  ].filter(function (l) {
    return I18N[l.code];
  });

  var STORAGE_KEY = "pf-lang";
  var isAbout = document.body.dataset.page === "about";
  var rootURL = new URL("./", document.currentScript.src);
  var expandedProjects = {};
  var projectSelections = {};
  var currentProjectId = null;
  var projectOpener = null;

  // ---- helpers ------------------------------------------------------------

  function $(id) {
    return document.getElementById(id);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  /** A labelled placeholder block (shown when an image is missing/absent). */
  function placeholder(aspect) {
    var ph = el("div", "ph", "Image");
    if (aspect) ph.style.aspectRatio = aspect;
    return ph;
  }

  /** An <img> that degrades to a labelled placeholder if the file is missing.
   *  If no src is given at all, returns the placeholder straight away. */
  function imgEl(src, alt, aspect) {
    if (!src) return placeholder(aspect);
    var img = document.createElement("img");
    img.src = new URL(src, rootURL).href;
    img.alt = alt || "";
    img.loading = "lazy";
    img.decoding = "async";
    img.addEventListener("error", function () {
      if (img.parentNode) img.parentNode.replaceChild(placeholder(aspect), img);
    });
    return img;
  }

  function resolveLocale() {
    var params = new URLSearchParams(window.location.search);
    var savedLocale = null;
    try {
      savedLocale = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      /* private mode or blocked storage — continue without a saved choice */
    }
    var order = [
      params.get("lang"),
      savedLocale,
      SITE.defaultLocale,
      (navigator.language || "en").toLowerCase(),
    ];
    for (var i = 0; i < order.length; i++) {
      var want = (order[i] || "").toLowerCase();
      if (!want) continue;
      if (I18N[want]) return want;
      if (want.indexOf("zh") === 0 && I18N["zh-hans"]) return "zh-hans";
      if (want.indexOf("en") === 0 && I18N["en"]) return "en";
    }
    return LOCALES.length ? LOCALES[0].code : "en";
  }

  // ---- state --------------------------------------------------------------

  var locale = resolveLocale();
  var t = I18N[locale] || {};

  function projectText(id) {
    return (t.projects && t.projects[id]) || {};
  }

  function localize(value) {
    if (!value) return "";
    if (typeof value === "string") return value;
    return value[locale] || value.en || value["zh-hans"] || "";
  }

  // ---- rendering ----------------------------------------------------------

  function renderLangSwitch() {
    var box = $("langSwitch");
    box.innerHTML = "";
    // With only one language there's nothing to switch — hide the control.
    // (display must be forced: .lang-switch's `display:flex` beats [hidden].)
    if (LOCALES.length <= 1) {
      box.style.display = "none";
      return;
    }
    box.style.display = "";
    LOCALES.forEach(function (l) {
      var b = el("button", null, l.label);
      b.type = "button";
      b.setAttribute("aria-pressed", String(l.code === locale));
      b.addEventListener("click", function () {
        setLocale(l.code);
      });
      box.appendChild(b);
    });
  }

  // Explicit locale in cross-page links also works when storage is unavailable.
  function pageLink(path, hash) {
    var url = new URL(path, rootURL);
    url.searchParams.set("lang", locale);
    url.hash = hash || "";
    return url.href;
  }

  function homeLink(hash) {
    return pageLink("index.html", hash);
  }

  function renderNav() {
    var nav = $("nav");
    nav.innerHTML = "";
    var items = t.nav || {};
    [
      ["home", isAbout ? homeLink() : "#top", items.home],
      ["scenery", isAbout ? homeLink("#/travel") : "#/travel", items.scenery],
      ["people", isAbout ? homeLink("#/people") : "#/people", items.people],
      ["sky", isAbout ? homeLink("#/sky") : "#/sky", items.sky],
      ["about", pageLink("about/index.html"), items.about],
    ].forEach(function (item) {
      if (!item[2]) return;
      var a = el("a", "site-nav__link", item[2]);
      a.href = item[1];
      a.dataset.nav = item[0];
      if (isAbout && item[0] === "about") a.setAttribute("aria-current", "page");
      nav.appendChild(a);
    });
    if (isAbout) {
      $("siteName").textContent = (t.hero && t.hero.name) || "RyTraveller";
      $("siteName").href = homeLink();
    }
    updateNavCurrent();
  }

  function updateNavCurrent() {
    if (isAbout) return;
    var hash = window.location.hash;
    var current = hash.indexOf("#/travel") === 0 ? "scenery"
      : hash.indexOf("#/people") === 0 ? "people"
      : hash.indexOf("#/sky") === 0 || hash.indexOf("#/p/sunsets") === 0 ? "sky"
      : hash.indexOf("#/p/people-") === 0 ? "people"
      : hash.indexOf("#/p/china-") === 0 || hash.indexOf("#/p/spain") === 0 || hash.indexOf("#/p/new-zealand") === 0 || hash.indexOf("#/p/sydney") === 0 ? "scenery"
      : "home";
    $("nav").querySelectorAll("[data-nav]").forEach(function (a) {
      if (a.dataset.nav === current) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  function renderHero() {
    var heroImg = $("heroImg");
    if (SITE.heroImage && heroImg) {
      heroImg.src = new URL(SITE.heroImage, rootURL).href;
      heroImg.addEventListener("error", function () { heroImg.style.display = "none"; });
    } else if (heroImg) {
      heroImg.style.display = "none";
    }
    var hero = t.hero || {};
    $("heroEyebrow").textContent = hero.eyebrow || "";
    $("heroName").textContent = hero.name || "";
    $("heroTagline").textContent = hero.tagline || "";
  }

  function atlasDrawing(kind, interactive) {
    var box = el("div", "atlas-map__drawing atlas-map__drawing--" + kind);
    var markup = window.PORTFOLIO_MAPS && window.PORTFOLIO_MAPS[kind];
    box.innerHTML = markup || "";
    box.querySelectorAll("[data-route]").forEach(function (country) {
      if (!interactive) {
        country.removeAttribute("tabindex");
        country.removeAttribute("role");
        return;
      }
      country.addEventListener("click", function (event) {
        event.stopPropagation();
        window.location.hash = country.dataset.route;
      });
      country.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          window.location.hash = country.dataset.route;
        }
      });
    });
    return box;
  }

  function getProject(id) {
    return (SITE.projects || []).filter(function (p) { return p.id === id; })[0];
  }

  function projectCard(project, number) {
    var text = projectText(project.id);
    var a = el("a", "series-card");
    a.href = "#/p/" + encodeURIComponent(project.id);
    a.appendChild(el("span", "series-card__number", number || ""));
    var figure = el("figure", "series-card__image");
    figure.appendChild(imgEl(project.coverImage, text.title || "", "4 / 3"));
    a.appendChild(figure);
    var details = el("span", "series-card__details");
    details.appendChild(el("span", "series-card__meta", [project.year, localize(project.location)].filter(Boolean).join(" · ")));
    details.appendChild(el("span", "series-card__title", text.title || project.id));
    details.appendChild(el("span", "series-card__arrow", "↗"));
    a.appendChild(details);
    return a;
  }

  function homeCard(id, route, imageProjectId, mapArt) {
    var a = el("a", "home-card home-card--" + id);
    a.href = route;
    var project = imageProjectId ? getProject(imageProjectId) : null;
    if (mapArt) a.appendChild(atlasDrawing("world"));
    else if (project) {
      var figure = el("figure", "home-card__image");
      figure.appendChild(imgEl(project.coverImage, projectText(project.id).title || "", "4 / 3"));
      a.appendChild(figure);
    }
    var content = el("span", "home-card__content");
    content.appendChild(el("span", "home-card__meta", (t.home[id] || {}).meta || ""));
    content.appendChild(el("span", "home-card__title", (t.home[id] || {}).title || id));
    content.appendChild(el("span", "home-card__description", (t.home[id] || {}).description || ""));
    a.appendChild(content);
    return a;
  }

  function renderWork() {
    $("workLabel").textContent = (t.labels && t.labels.work) || "";
    var cards = $("collections");
    cards.innerHTML = "";
    cards.appendChild(homeCard("travel", "#/travel", null, true));
    cards.appendChild(homeCard("people", "#/people", "people-sports", false));
    cards.appendChild(homeCard("sky", "#/sky", "sunsets", false));
  }

  function renderAbout() {
    var about = t.about || {};
    $("aboutHeading").textContent =
      about.heading || (t.labels && t.labels.about) || "About";
    $("aboutKicker").textContent = [about.role, about.location]
      .filter(Boolean)
      .join(" · ");
    $("aboutStatement").textContent = about.statement || "";
    $("aboutStatement").hidden = !about.statement;
    var biography = $("aboutBio");
    biography.innerHTML = "";
    var paragraphs = Array.isArray(about.bio) ? about.bio : [about.bio];
    paragraphs.filter(Boolean).forEach(function (paragraph) {
      biography.appendChild(el("p", null, paragraph));
    });
    $("aboutRepresentation").textContent = about.representation || "";
    $("aboutRepresentation").hidden = !about.representation;
    var portrait = $("aboutPortrait");
    portrait.innerHTML = "";
    portrait.hidden = !SITE.portraitImage;
    $("aboutIntro").classList.toggle("-no-image", !SITE.portraitImage);
    if (SITE.portraitImage) {
      portrait.appendChild(
        imgEl(SITE.portraitImage, about.imageAlt || "", "4 / 5"),
      );
      if (about.imageCaption)
        portrait.appendChild(el("figcaption", null, about.imageCaption));
    }
    var sections = $("aboutSections");
    sections.innerHTML = "";
    (about.sections || []).forEach(function (section) {
      var entries = (section.entries || []).filter(function (entry) {
        return entry.title;
      });
      if (!section.title || !entries.length) return;
      var block = el("section", "cv-section");
      block.appendChild(el("h2", null, section.title));
      var list = el("ul", "cv-list");
      entries.forEach(function (entry) {
        var item = el("li");
        item.classList.toggle("-undated", !entry.year);
        if (entry.year) item.appendChild(el("span", "cv-year", entry.year));
        var body = el("div");
        body.appendChild(el("span", "cv-title", entry.title));
        if (entry.detail)
          body.appendChild(el("span", "cv-place", entry.detail));
        item.appendChild(body);
        list.appendChild(item);
      });
      block.appendChild(list);
      sections.appendChild(block);
    });
  }

  function renderContact() {
    $("contactLabel").textContent = (t.labels && t.labels.contact) || "";
    var email = SITE.email || "";
    var link = $("contactEmail");
    link.textContent = email;
    link.href = email ? "mailto:" + email : "#";
    link.hidden = !email;

    var ul = $("social");
    ul.innerHTML = "";
    (SITE.social || []).forEach(function (s) {
      var li = document.createElement("li");
      var a = el("a", null, s.label);
      a.href = s.href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      li.appendChild(a);
      ul.appendChild(li);
    });
  }

  function renderFooter() {
    var year = new Date().getFullYear();
    var rights = (t.footer && t.footer.rights) || "";
    $("footer").textContent = rights.replace("{year}", year);
  }

  function renderMeta() {
    document.documentElement.lang = locale === "zh-hans" ? "zh-Hans" : locale;
    var meta = t.meta || {};
    if (isAbout) {
      var about = t.about || {};
      meta = {
        title:
          about.metaTitle ||
          (about.heading || "About") +
            " — " +
            ((t.hero && t.hero.name) || "RyTraveller"),
        description:
          about.metaDescription || about.statement || meta.description,
      };
    }
    if (meta.title) document.title = meta.title;
    setMeta("name", "description", meta.description || "");
    setMeta("property", "og:title", meta.title || "");
    setMeta("property", "og:description", meta.description || "");
    if (SITE.heroImage) {
      // og:image must be an absolute URL to work when the link is shared.
      setMeta("property", "og:image", new URL(SITE.heroImage, rootURL).href);
    }
  }

  function setMeta(attr, key, value) {
    var node = document.head.querySelector("meta[" + attr + '="' + key + '"]');
    if (!node) {
      node = document.createElement("meta");
      node.setAttribute(attr, key);
      document.head.appendChild(node);
    }
    node.setAttribute("content", value);
  }

  function renderAll() {
    renderLangSwitch();
    renderNav();
    if (isAbout) renderAbout();
    else {
      renderHero();
      renderWork();
    }
    renderContact();
    renderFooter();
    renderMeta();
    // Re-render whatever route is active (e.g. an open project) in the new lang.
    if (!isAbout) handleRoute();
  }

  function addRouteBar(view, backHref, backTitle) {
    var bar = el("div", "pv__bar");
    var back = el("a", "pv__back", "← " + (backTitle || (t.ui && t.ui.back) || "Back"));
    back.href = backHref || "#top";
    bar.appendChild(back);
    var nav = el("nav", "route-nav");
    [["#top", (t.ui && t.ui.home) || "Home"], ["#/travel", (t.ui && t.ui.scenery) || "Scenery"], ["#/people", (t.ui && t.ui.people) || "People"]].forEach(function (item) {
      var a = el("a", null, item[1]);
      a.href = item[0];
      nav.appendChild(a);
    });
    bar.appendChild(nav);
    return bar;
  }

  function beginRoutePage(backHref, backTitle) {
    closeLightbox();
    var view = $("projectView");
    if (view.hidden) projectOpener = document.activeElement;
    view.innerHTML = "";
    view.appendChild(addRouteBar(view, backHref, backTitle));
    view.hidden = false;
    currentProjectId = null;
    document.body.style.overflow = "hidden";
    return view;
  }

  function appendRouteIntro(view, copy, accent) {
    var intro = el("header", "route-intro route-intro--" + accent);
    intro.appendChild(el("span", "eyebrow", copy.eyebrow || ""));
    intro.appendChild(el("h1", null, copy.title || ""));
    if (copy.intro) intro.appendChild(el("p", null, copy.intro));
    view.appendChild(intro);
  }

  function appendMiniContact(view) {
    var footer = el("footer", "route-contact");
    footer.appendChild(el("span", "route-contact__label", (t.ui && t.ui.contact) || "Contact"));
    var email = el("a", null, SITE.email || "");
    email.href = SITE.email ? "mailto:" + SITE.email : "#";
    footer.appendChild(email);
    (SITE.social || []).forEach(function (social) {
      var a = el("a", null, social.label + " ↗");
      a.href = social.href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      footer.appendChild(a);
    });
    view.appendChild(footer);
  }

  function finishRoutePage(view, label) {
    appendMiniContact(view);
    view.tabIndex = -1;
    view.setAttribute("role", "region");
    view.setAttribute("aria-label", label || "RyTraveller");
    setPageCovered(true);
    view.focus({ preventScroll: true });
    view.scrollTop = 0;
  }

  function worldMapPoint(lat, lon) {
    // The world SVG uses a 1000 × 500 equirectangular viewBox.
    return { x: (lon + 180) / 360 * 100, y: (90 - lat) / 180 * 100 };
  }

  function chinaMapPoint(lat, lon) {
    // Natural Earth China SVG: viewBox 520 × 500; boundary extent x=24.7..445.6,
    // y=30..327.4, corresponding to 73.5..134.8°E and 17.9..53.6°N.
    var x = 24.7 + (lon - 73.5) / (134.8 - 73.5) * (445.6 - 24.7);
    var y = 30 + (53.6 - lat) / (53.6 - 17.9) * (327.4 - 30);
    return { x: x / 520 * 100, y: y / 500 * 100 };
  }

  function makeMapZoomable(container) {
    var layer = el("div", "map-zoom-layer");
    Array.from(container.children).forEach(function (child) {
      if (child.matches(".atlas-map__drawing, .atlas-pin, .china-pin")) layer.appendChild(child);
    });
    container.insertBefore(layer, container.firstChild);

    var controls = el("div", "map-zoom-controls");
    var buttonLabels = locale === "zh-hans"
      ? { in: "放大地图", out: "缩小地图", reset: "重置地图" }
      : { in: "Zoom in", out: "Zoom out", reset: "Reset map" };
    var scale = 1;
    var dx = 0;
    var dy = 0;
    var drag = null;
    var moved = false;
    function render() {
      var maxX = container.clientWidth * (scale - 1) / 2;
      var maxY = container.clientHeight * (scale - 1) / 2;
      dx = Math.max(-maxX, Math.min(maxX, dx));
      dy = Math.max(-maxY, Math.min(maxY, dy));
      layer.style.transform = "translate3d(" + dx + "px," + dy + "px,0) scale(" + scale + ")";
      controls.querySelector("[data-map-zoom='reset']").disabled = scale === 1;
    }
    function setScale(next) {
      var previous = scale;
      scale = Math.max(1, Math.min(3.5, next));
      var ratio = scale / previous;
      dx *= ratio;
      dy *= ratio;
      render();
    }
    function addButton(label, symbol, action, key) {
      var button = el("button", "map-zoom-controls__button", symbol);
      button.type = "button";
      button.setAttribute("aria-label", label);
      button.setAttribute("title", label);
      button.setAttribute("data-map-zoom", key);
      button.addEventListener("click", function (event) {
        event.stopPropagation();
        action();
      });
      controls.appendChild(button);
    }
    addButton(buttonLabels.in, "+", function () { setScale(scale * 1.25); }, "in");
    addButton(buttonLabels.out, "−", function () { setScale(scale / 1.25); }, "out");
    addButton(buttonLabels.reset, "↺", function () { scale = 1; dx = 0; dy = 0; render(); }, "reset");
    container.appendChild(controls);
    container.addEventListener("wheel", function (event) {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      setScale(scale * (event.deltaY < 0 ? 1.12 : 1 / 1.12));
    }, { passive: false });
    container.addEventListener("pointerdown", function (event) {
      if (event.pointerType !== "mouse" || event.button !== 0 || scale <= 1 || event.target.closest("a, button, [data-route]")) return;
      drag = { x: event.clientX, y: event.clientY, dx: dx, dy: dy };
      moved = false;
      container.setPointerCapture(event.pointerId);
    });
    container.addEventListener("pointermove", function (event) {
      if (!drag) return;
      dx = drag.dx + event.clientX - drag.x;
      dy = drag.dy + event.clientY - drag.y;
      moved = moved || Math.abs(event.clientX - drag.x) + Math.abs(event.clientY - drag.y) > 4;
      render();
    });
    function endDrag() {
      if (!drag) return;
      drag = null;
      if (moved) {
        container.classList.add("is-map-panning");
        window.setTimeout(function () { container.classList.remove("is-map-panning"); }, 0);
      }
    }
    container.addEventListener("pointerup", endDrag);
    container.addEventListener("pointercancel", endDrag);
    render();
  }

  function addWorldMapDrawing(container, markers) {
    container.appendChild(atlasDrawing("world", true));
    (markers || []).forEach(function (marker, index) {
      var pin = el("a", "atlas-pin" + (marker.china ? " atlas-pin--china" : ""));
      pin.href = marker.href;
      pin.style.left = marker.x + "%";
      pin.style.top = marker.y + "%";
      if (marker.x > 85) pin.classList.add("atlas-pin--left-label");
      pin.setAttribute("aria-label", marker.label);
      pin.appendChild(el("span", "atlas-pin__dot", ""));
      pin.appendChild(el("span", "atlas-pin__label", marker.label));
      container.appendChild(pin);
    });
  }

  function renderSeriesGrid(view, projects, accent) {
    var grid = el("div", "series-grid series-grid--" + accent);
    projects.forEach(function (project, index) {
      grid.appendChild(projectCard(project, String(index + 1).padStart(2, "0")));
    });
    view.appendChild(grid);
  }

  function renderTravelPage() {
    var copy = t.pages.travel || {};
    var view = beginRoutePage("#top", (t.ui && t.ui.home) || "Home");
    appendRouteIntro(view, copy, "travel");
    var section = el("section", "travel-atlas");
    section.appendChild(el("span", "atlas-kicker", (t.map && t.map.world) || "World map"));
    var map = el("div", "world-map");
    var markers = (SITE.projects || []).filter(function (p) { return p.group === "travel"; }).map(function (p) {
      var pt = projectText(p.id);
      var point = worldMapPoint(p.map.lat, p.map.lon);
      return { href: "#/p/" + p.id, label: pt.title || p.id, x: point.x, y: point.y };
    });
    var chinaPoint = worldMapPoint(35.8617, 104.1954);
    markers.push({ href: "#/travel/china", label: locale === "zh-hans" ? "中国" : "China", x: chinaPoint.x, y: chinaPoint.y, china: true });
    addWorldMapDrawing(map, markers);
    makeMapZoomable(map);
    section.appendChild(map);
    section.appendChild(el("span", "map-credit", (t.map && t.map.credit) || "Map data · Natural Earth"));
    view.appendChild(section);

    var grid = el("div", "series-grid series-grid--travel travel-countries");
    ["new-zealand", "spain", "sydney"].forEach(function (id, index) {
      var p = getProject(id);
      if (p) grid.appendChild(projectCard(p, String(index + 1).padStart(2, "0")));
    });
    var china = el("a", "series-card series-card--china");
    china.href = "#/travel/china";
    china.appendChild(el("span", "series-card__number", "04"));
    china.appendChild(atlasDrawing("china"));
    var chinaInfo = el("span", "series-card__details");
    chinaInfo.appendChild(el("span", "series-card__meta", locale === "zh-hans" ? "地图 · 9 个地点" : "MAP · 9 PLACES"));
    chinaInfo.appendChild(el("span", "series-card__title", locale === "zh-hans" ? "中国旅途" : "Journeys in China"));
    chinaInfo.appendChild(el("span", "series-card__arrow", "↗"));
    china.appendChild(chinaInfo);
    grid.appendChild(china);
    view.appendChild(grid);
    finishRoutePage(view, copy.title);
  }

  function renderChinaPage() {
    var copy = t.pages.china || {};
    var view = beginRoutePage("#/travel", (t.map && t.map.back) || "Back to map");
    appendRouteIntro(view, copy, "travel");
    var projects = (SITE.projects || []).filter(function (p) { return p.group === "china"; });
    var layout = el("div", "china-atlas-layout");
    var map = el("div", "china-map");
    map.appendChild(atlasDrawing("china"));
    map.appendChild(el("span", "map-credit", (t.map && t.map.credit) || "Map data · Natural Earth"));
    projects.forEach(function (p) {
      var text = projectText(p.id);
      var pin = el("a", "china-pin");
      pin.href = "#/p/" + p.id;
      var point = chinaMapPoint(p.map.lat, p.map.lon);
      pin.style.left = point.x + "%";
      pin.style.top = point.y + "%";
      pin.setAttribute("aria-label", text.title || p.id);
      pin.setAttribute("title", text.title || p.id);
      var location = localize(p.location);
      var placeName = locale === "zh-hans"
        ? location.split("·").pop().trim()
        : location.split(",")[0].trim();
      pin.appendChild(el("span", "china-pin__label", placeName));
      map.appendChild(pin);
    });
    makeMapZoomable(map);
    layout.appendChild(map);
    var index = el("div", "china-index");
    index.appendChild(el("span", "eyebrow", (t.map && t.map.index) || "Place index"));
    projects.forEach(function (p, i) {
      var text = projectText(p.id);
      var a = el("a", "china-index__item");
      a.href = "#/p/" + p.id;
      a.appendChild(el("span", "china-index__number", String(i + 1).padStart(2, "0")));
      var copyWrap = el("span", "china-index__copy");
      copyWrap.appendChild(el("span", "china-index__title", text.title || p.id));
      copyWrap.appendChild(el("span", "china-index__meta", localize(p.location)));
      a.appendChild(copyWrap);
      a.appendChild(el("span", "china-index__arrow", "↗"));
      index.appendChild(a);
    });
    layout.appendChild(index);
    view.appendChild(layout);
    finishRoutePage(view, copy.title);
  }

  function renderCollectionPage(group) {
    var copy = t.pages[group] || {};
    var view = beginRoutePage("#top", (t.ui && t.ui.home) || "Home");
    appendRouteIntro(view, copy, group === "people" ? "people" : "sky");
    var projects = (SITE.projects || []).filter(function (p) { return p.group === group; });
    if (group === "people") {
      var travelPeople = projects.filter(function (p) { return p.kind === "travel"; });
      var eventPeople = projects.filter(function (p) { return p.kind !== "travel"; });
      [
        { items: travelPeople, copy: t.pages.peopleTravel, accent: "travel" },
        { items: eventPeople, copy: t.pages.peopleEvents, accent: "people" },
      ].forEach(function (section) {
        if (!section.items.length) return;
        var block = el("section", "route-group route-group--" + section.accent);
        block.appendChild(el("h2", null, (section.copy && section.copy.title) || ""));
        if (section.copy && section.copy.intro) block.appendChild(el("p", "route-group__intro", section.copy.intro));
        var grid = el("div", "series-grid series-grid--" + section.accent);
        section.items.forEach(function (project, index) {
          grid.appendChild(projectCard(project, String(index + 1).padStart(2, "0")));
        });
        block.appendChild(grid);
        view.appendChild(block);
      });
    } else {
      renderSeriesGrid(view, projects, group);
    }
    finishRoutePage(view, copy.title);
  }

  // ---- project detail (hash route: #/p/<id>) ------------------------------

  function findProject(id) {
    return (SITE.projects || []).filter(function (p) {
      return p.id === id;
    })[0];
  }

  function renderProject(p) {
    var text = projectText(p.id);
    var backHref = p.group === "china" ? "#/travel/china"
      : p.group === "travel" ? "#/travel"
      : p.group === "people" ? "#/people" : "#/sky";
    var backText = p.group === "china" ? (t.map && t.map.back) || "Back to map"
      : p.group === "travel" ? (t.pages.travel && t.pages.travel.title) || "Travel"
      : p.group === "people" ? (t.pages.people && t.pages.people.title) || "People"
      : (t.pages.sky && t.pages.sky.title) || "Sky";
    var view = beginRoutePage(backHref, backText);
    var bar = view.querySelector(".pv__bar");
    bar.appendChild(el("span", "pv__meta", [p.year, localize(p.location)].filter(Boolean).join(" · ")));

    currentProjectId = p.id;
    gallery = (p.images || []).filter(function (im) { return im.src; }).map(function (im, i) {
      return {
        src: im.src,
        thumb: im.thumb || im.src,
        alt: im.alt || (text.title || "") + " — " + (i + 1),
        caption: localize(im.caption),
      };
    });
    galleryIndex = Math.min(projectSelections[p.id] || 0, Math.max(0, gallery.length - 1));

    var body = el("div", "pv__body pv__body--dark");
    var head = el("div", "pv__head");
    head.appendChild(el("span", "eyebrow", [p.year, localize(p.location)].filter(Boolean).join(" · ")));
    head.appendChild(el("h1", "pv__title", text.title || p.id));
    var galleryButton = el("button", "pv__gallery", ui("gallery"));
    galleryButton.type = "button";
    galleryButton.hidden = !gallery.length;
    galleryButton.addEventListener("click", function () { openLightboxAt(galleryIndex); });
    head.appendChild(galleryButton);

    var indexWrap = el("details", "pv__index");
    indexWrap.hidden = !gallery.length;
    indexWrap.appendChild(el("summary", "pv__index-label", ui("allPhotos") + " · " + gallery.length));
    var contactSheet = el("div", "photo-index");
    contactSheet.setAttribute("role", "group");
    contactSheet.setAttribute("aria-label", ui("allPhotos"));
    indexWrap.appendChild(contactSheet);
    indexWrap.addEventListener("toggle", function () {
      if (!indexWrap.open || contactSheet.childNodes.length) return;
      renderThumbnails(contactSheet, function (index) {
        setProjectPhoto(index);
        indexWrap.open = false;
        $("projectEnlarge").focus({ preventScroll: true });
      });
      markProjectThumbnail();
    });
    head.appendChild(indexWrap);
    body.appendChild(head);

    var stage = el("div", "pv__stage");
    stage.hidden = !gallery.length;
    var figure = el("figure", "pv__single");
    var enlarge = el("button", "pv__enlarge");
    enlarge.id = "projectEnlarge";
    enlarge.type = "button";
    enlarge.addEventListener("click", function () { openLightboxAt(galleryIndex); });
    figure.appendChild(enlarge);
    var caption = el("figcaption");
    caption.id = "projectCaption";
    figure.appendChild(caption);
    stage.appendChild(figure);
    var controls = el("div", "pv__controls");
    var previous = el("button", "pv__previous", "←");
    previous.type = "button";
    previous.setAttribute("aria-label", ui("previous"));
    previous.hidden = gallery.length < 2;
    previous.addEventListener("click", function () { stepProject(-1); });
    var count = el("span", "pv__count");
    count.id = "projectCount";
    count.setAttribute("role", "status");
    count.setAttribute("aria-live", "polite");
    var nextPhoto = el("button", "pv__next-photo", "→");
    nextPhoto.type = "button";
    nextPhoto.setAttribute("aria-label", ui("nextPhoto"));
    nextPhoto.hidden = gallery.length < 2;
    nextPhoto.addEventListener("click", function () { stepProject(1); });
    controls.appendChild(previous);
    controls.appendChild(count);
    controls.appendChild(nextPhoto);
    stage.appendChild(controls);
    body.appendChild(stage);
    if (!gallery.length) body.appendChild(el("p", "pv__empty", ui("noPhotos")));
    view.appendChild(body);
    setProjectPhoto(galleryIndex);
    finishRoutePage(view, text.title || p.id);
  }

  function markProjectThumbnail() {
    $("projectView")
      .querySelectorAll(".pv__index [data-photo]")
      .forEach(function (button) {
        button.setAttribute(
          "aria-current",
          String(Number(button.dataset.photo) === galleryIndex),
        );
      });
  }

  function setProjectPhoto(index) {
    var item = gallery[index];
    if (!item || !$("projectEnlarge")) return;
    galleryIndex = index;
    projectSelections[currentProjectId] = index;
    var button = $("projectEnlarge");
    button.innerHTML = "";
    button.setAttribute("aria-label", ui("enlarge") + ": " + item.alt);
    var image = imgEl(item.src, item.alt, "4 / 3");
    if (image.tagName === "IMG") image.loading = "eager";
    button.appendChild(image);
    button.parentNode.id = "project-photo-" + index;
    $("projectCaption").textContent = item.caption;
    $("projectCaption").hidden = !item.caption;
    $("projectCount").textContent = index + 1 + " / " + gallery.length;
    markProjectThumbnail();
  }

  function stepProject(delta) {
    if (gallery.length > 1)
      setProjectPhoto((galleryIndex + delta + gallery.length) % gallery.length);
  }

  function setPageCovered(covered) {
    $("siteShell").inert = covered;
  }

  function closeProject() {
    closeLightbox();
    var view = $("projectView");
    var wasOpen = !view.hidden;
    view.hidden = true;
    setPageCovered(false);
    if (wasOpen && projectOpener && projectOpener.isConnected)
      projectOpener.focus({ preventScroll: true });
    projectOpener = null;
    view.innerHTML = "";
    currentProjectId = null;
    document.body.style.overflow = "";
  }

  function handleRoute() {
    if (isAbout) return;
    if (window.location.hash === "#about") {
      window.location.replace(pageLink("about/index.html"));
      return;
    }
    updateNavCurrent();
    var hash = window.location.hash;
    if (hash === "#/travel") { renderTravelPage(); return; }
    if (hash === "#/travel/china") { renderChinaPage(); return; }
    if (hash === "#/people") { renderCollectionPage("people"); return; }
    if (hash === "#/sky") { renderCollectionPage("sky"); return; }
    var m = hash.match(/^#\/p\/(.+)$/);
    if (m) {
      var id;
      try { id = decodeURIComponent(m[1]); }
      catch (e) { closeProject(); return; }
      var project = getProject(id);
      if (project) { renderProject(project); return; }
    }
    closeProject();
  }

  // ---- language switch ----------------------------------------------------

  function setLocale(code) {
    if (!I18N[code] || code === locale) return;
    locale = code;
    t = I18N[code];
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch (e) {
      /* private mode — ignore */
    }
    try {
      var url = new URL(location.href);
      url.searchParams.set("lang", locale);
      history.replaceState(null, "", url.href);
    } catch (e) {
      /* Some offline hosts disallow history updates; cross-page links retain it. */
    }
    // Brief cross-fade of the page content.
    var main = $("main");
    main.style.transition = "opacity .22s ease";
    main.style.opacity = "0";
    window.setTimeout(function () {
      renderAll();
      main.style.opacity = "1";
    }, 160);
  }

  // ---- gallery: one project's sequence, without a framework ----------------

  // About uses the shared content/navigation runtime, without gallery listeners.
  if (isAbout) {
    renderAll();
    return;
  }

  var lightbox = $("lightbox");
  var lightboxImg = lightbox.querySelector(".lightbox__img");
  var lightboxPrev = lightbox.querySelector(".lightbox__nav.-prev");
  var lightboxNext = lightbox.querySelector(".lightbox__nav.-next");
  var canvas = $("galleryCanvas");
  var gallery = [];
  var galleryIndex = 0;
  var zoomed = false;
  var zoomScale = 1;
  var imageReady = false;
  var surface = $("gallerySurface");
  var zoomRange = $("galleryZoomRange");
  var imageFailed = false;
  var galleryLabels = {
    viewProject: "View project",
    photographCount: "{count} photographs",
    gallery: "Gallery mode",
    allPhotos: "All photographs",
    enlarge: "Enlarge photograph",
    zoom: "Zoom",
    zoomLevel: "Zoom level",
    fit: "Fit image",
    previous: "Previous photograph",
    nextPhoto: "Next photograph",
    close: "Close",
    imageError: "This photograph could not be loaded.",
    noPhotos: "No photographs in this project yet.",
  };

  function ui(key) {
    return (t.ui && t.ui[key]) || (galleryLabels && galleryLabels[key]) || key;
  }

  function renderThumbnails(container, select) {
    container.innerHTML = "";
    gallery.forEach(function (item, index) {
      var button = el("button", "photo-thumb");
      button.type = "button";
      button.dataset.photo = String(index);
      button.setAttribute(
        "aria-label",
        index + 1 + " / " + gallery.length + ": " + item.alt,
      );
      button.appendChild(imgEl(item.thumb, "", "1 / 1"));
      button.addEventListener("click", function () {
        select(index);
      });
      container.appendChild(button);
    });
  }

  function syncZoomControls() {
    var disabled = !imageReady || imageFailed || !$("gallerySheet").hidden;
    $("galleryZoom").disabled = zoomRange.disabled = disabled;
  }

  // Scale relative to fit-to-screen. Keep the chosen image point at the same
  // viewport position, clamping only when an image edge prevents further panning.
  function setZoom(value, point) {
    var frame = canvas.getBoundingClientRect();
    var old = lightboxImg.getBoundingClientRect();
    var x = point ? point.x - frame.left : canvas.clientWidth / 2;
    var y = point ? point.y - frame.top : canvas.clientHeight / 2;
    var u = old.width ? (frame.left + x - old.left) / old.width : 0.5;
    var v = old.height ? (frame.top + y - old.top) / old.height : 0.5;
    u = Math.max(0, Math.min(1, u));
    v = Math.max(0, Math.min(1, v));
    zoomScale = typeof value === "boolean" ? (value ? 2 : 1) : value;
    zoomScale = Math.max(1, Math.min(4, zoomScale));
    if (!imageReady || imageFailed) zoomScale = 1;
    zoomed = zoomScale > 1;
    canvas.classList.toggle("is-zoomed", zoomed);
    var percent = Math.round(zoomScale * 100);
    zoomRange.value = String(percent);
    zoomRange.setAttribute("aria-valuetext", percent + "%");
    $("galleryZoomValue").textContent = percent + "%";
    $("galleryZoom").textContent = ui(zoomed ? "fit" : "zoom");
    $("galleryZoom").setAttribute("aria-pressed", String(zoomed));
    $("galleryImageButton").setAttribute(
      "aria-label",
      ui(zoomed ? "fit" : "zoom"),
    );
    if (!lightbox.open || !canvas.clientWidth || !canvas.clientHeight) return;
    var naturalWidth = lightboxImg.naturalWidth || canvas.clientWidth;
    var naturalHeight = lightboxImg.naturalHeight || canvas.clientHeight;
    var fit = Math.min(
      canvas.clientWidth / naturalWidth,
      canvas.clientHeight / naturalHeight,
    );
    var width = naturalWidth * fit * zoomScale;
    var height = naturalHeight * fit * zoomScale;
    surface.style.width = Math.ceil(Math.max(canvas.clientWidth, width)) + "px";
    surface.style.height =
      Math.ceil(Math.max(canvas.clientHeight, height)) + "px";
    var button = $("galleryImageButton");
    button.style.width = width + "px";
    button.style.height = height + "px";
    if (!zoomed) {
      canvas.scrollLeft = canvas.scrollTop = 0;
    } else {
      var current = lightboxImg.getBoundingClientRect();
      canvas.scrollLeft += current.left - frame.left + u * current.width - x;
      canvas.scrollTop += current.top - frame.top + v * current.height - y;
    }
  }

  function setSheet(open) {
    $("gallerySheet").hidden = !open;
    $("galleryIndex").setAttribute("aria-expanded", String(open));
    // Keep covered controls out of keyboard navigation.
    lightbox.querySelector(".lightbox__stage").inert = open;
    lightbox.querySelector(".lightbox__footer").inert = open;
    syncZoomControls();
  }

  function updateGallery() {
    var item = gallery[galleryIndex];
    if (!item) return;
    imageFailed = false;
    imageReady = false;
    $("galleryError").hidden = true;
    setSheet(false);
    setZoom(false);
    lightboxImg.src = item.src;
    lightboxImg.alt = item.alt;
    $("galleryCaption").textContent = item.caption;
    $("galleryCount").textContent = galleryIndex + 1 + " / " + gallery.length;
    lightboxPrev.hidden = lightboxNext.hidden = gallery.length < 2;
    lightbox.querySelectorAll("[data-photo]").forEach(function (button) {
      button.setAttribute(
        "aria-current",
        String(Number(button.dataset.photo) === galleryIndex),
      );
    });
    var currentThumb = $("galleryThumbs").children[galleryIndex];
    if (currentThumb)
      currentThumb.scrollIntoView({
        block: "nearest",
        inline: "nearest",
        behavior: "instant",
      });
  }

  function openLightboxAt(index) {
    if (!gallery[index]) return;
    galleryIndex = index;
    if (!lightbox.open) {
      var route = window.location.hash.match(/^#\/p\/(.+)$/);
      $("galleryTitle").textContent = route
        ? projectText(decodeURIComponent(route[1])).title || ""
        : "";
      $("galleryIndex").textContent = $("gallerySheetTitle").textContent =
        ui("allPhotos");
      $("galleryError").textContent = ui("imageError");
      zoomRange.setAttribute("aria-label", ui("zoomLevel"));
      lightboxPrev.setAttribute("aria-label", ui("previous"));
      lightboxNext.setAttribute("aria-label", ui("nextPhoto"));
      lightbox.querySelector(".lightbox__close").textContent = ui("close");
      $("galleryThumbs").setAttribute("aria-label", ui("allPhotos"));
      $("galleryThumbs").setAttribute("role", "group");
      renderThumbnails($("galleryThumbs"), function (i) {
        openLightboxAt(i);
      });
      renderThumbnails($("gallerySheetImages"), function (i) {
        openLightboxAt(i);
        $("galleryIndex").focus();
      });
      lightbox.showModal();
      $("projectView").inert = true;
    }
    updateGallery();
  }

  function stepLightbox(delta) {
    if (gallery.length > 1)
      openLightboxAt((galleryIndex + delta + gallery.length) % gallery.length);
  }

  function closeLightbox() {
    if (!lightbox.open) return;
    $("projectView").inert = false;
    lightbox.close();
    setZoom(false);
    setSheet(false);
    lightboxImg.removeAttribute("src");
    imageReady = false;
    syncZoomControls();
    setProjectPhoto(galleryIndex);
  }

  lightboxImg.addEventListener("error", function () {
    if (!lightbox.open) return;
    imageFailed = true;
    imageReady = false;
    $("galleryError").hidden = false;
    setZoom(false);
    syncZoomControls();
  });
  lightboxImg.addEventListener("load", function () {
    if (!lightbox.open) return;
    imageFailed = false;
    imageReady = true;
    $("galleryError").hidden = true;
    setZoom(false);
    syncZoomControls();
  });
  $("galleryZoom").addEventListener("click", function () {
    setZoom(!zoomed);
  });
  $("galleryImageButton").addEventListener("click", function (event) {
    setZoom(
      !zoomed,
      event.detail ? { x: event.clientX, y: event.clientY } : null,
    );
  });
  zoomRange.addEventListener("input", function () {
    setZoom(Number(zoomRange.value) / 100);
  });
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(function () {
      if (lightbox.open && imageReady) setZoom(zoomScale);
    }).observe(canvas, { box: "border-box" });
  } else {
    window.addEventListener("resize", function () {
      if (lightbox.open && imageReady) setZoom(zoomScale);
    });
  }
  $("galleryIndex").addEventListener("click", function () {
    setZoom(false);
    setSheet($("gallerySheet").hidden);
  });
  lightbox
    .querySelector(".lightbox__close")
    .addEventListener("click", closeLightbox);
  lightboxPrev.addEventListener("click", function () {
    stepLightbox(-1);
  });
  lightboxNext.addEventListener("click", function () {
    stepLightbox(1);
  });
  lightbox.addEventListener("cancel", function (event) {
    event.preventDefault();
    if (!$("gallerySheet").hidden) {
      setSheet(false);
      $("galleryIndex").focus();
    } else if (zoomed) setZoom(false);
    else closeLightbox();
  });
  document.addEventListener("keydown", function (event) {
    if (lightbox.open) {
      if (event.key === "Tab") {
        var controls = Array.prototype.filter.call(
          lightbox.querySelectorAll("button, input[type=range]"),
          function (button) {
            return (
              !button.disabled &&
              !button.closest("[inert]") &&
              button.getClientRects().length
            );
          },
        );
        var first = controls[0],
          last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
      if (
        (event.key === "ArrowLeft" || event.key === "ArrowRight") &&
        event.target !== zoomRange
      ) {
        event.preventDefault();
        stepLightbox(event.key === "ArrowLeft" ? -1 : 1);
        // A contact-sheet button may have become hidden on navigation.
        if (document.activeElement.closest("#gallerySheet"))
          $("galleryIndex").focus();
      }
      return;
    }
    if (
      !$("projectView").hidden &&
      (event.key === "ArrowLeft" || event.key === "ArrowRight") &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.target.closest(
        "input, textarea, select, [contenteditable], .pv__index",
      )
    ) {
      event.preventDefault();
      stepProject(event.key === "ArrowLeft" ? -1 : 1);
    }
    if (event.key === "Escape" && window.location.hash.indexOf("#/p/") === 0)
      window.location.hash = "";
  });

  // Drag to pan a zoomed image; touch users can also scroll the enlarged canvas.
  var drag = null;
  canvas.addEventListener("pointerdown", function (event) {
    if (!zoomed || event.pointerType !== "mouse" || event.button !== 0) return;
    drag = {
      x: event.clientX,
      y: event.clientY,
      left: canvas.scrollLeft,
      top: canvas.scrollTop,
      moved: false,
    };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", function (event) {
    if (!drag) return;
    if (Math.abs(event.clientX - drag.x) + Math.abs(event.clientY - drag.y) > 5)
      drag.moved = true;
    canvas.scrollLeft = drag.left + drag.x - event.clientX;
    canvas.scrollTop = drag.top + drag.y - event.clientY;
  });
  canvas.addEventListener("pointerup", function (event) {
    if (canvas.hasPointerCapture(event.pointerId))
      canvas.releasePointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointercancel", function () {
    drag = null;
  });
  canvas.addEventListener(
    "click",
    function (event) {
      if (drag && drag.moved) {
        event.preventDefault();
        event.stopPropagation();
      } else if (drag && (event.target === canvas || event.target === surface))
        setZoom(false);
      drag = null;
    },
    true,
  );

  // ---- boot ---------------------------------------------------------------

  window.addEventListener("hashchange", handleRoute);
  renderAll();
})();
