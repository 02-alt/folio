/* ============================================================
   Shared-element morph for the case-study page.
   - Forward: hero grows from the feed card's rect (passed via #m= hash).
   - Back: the case page pulls away as the feed settles in (native
     cross-document view transition, see styles.css).
   The forward morph works without the View Transitions API.
   ============================================================ */
/* Theme-aware images: <img data-dark="…"> shows its dark variant in dark mode.
   Runs first so the morph and lightbox see the right source. */
(function () {
  if (document.documentElement.dataset.theme !== "dark") return;
  [].forEach.call(document.querySelectorAll("img[data-dark]"), function (img) {
    img.setAttribute("src", img.getAttribute("data-dark"));
  });
})();

(function () {
  var hero = document.querySelector(".case-hero");
  var wrap = document.querySelector(".case-wrap");
  if (!hero || !wrap) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var others = [].slice.call(wrap.children).filter(function (c) { return c !== hero; });

  /* ---------- Forward entrance ---------- */
  var match = location.hash.match(/#m=(-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)/);
  if (match) {
    var from = {
      left: parseFloat(match[1]), top: parseFloat(match[2]),
      width: parseFloat(match[3]), height: parseFloat(match[4]),
    };
    try { history.replaceState(null, "", location.pathname); } catch (e) { location.hash = ""; }

    if (!reduce) {
      var img = hero.querySelector("img");
      var enter = function () {
        var to = hero.getBoundingClientRect();
        if (!to.width || !to.height) { requestAnimationFrame(enter); return; }
        var dx = from.left - to.left, dy = from.top - to.top;
        var sx = from.width / to.width, sy = from.height / to.height;
        hero.style.transformOrigin = "top left";
        hero.style.transform = "translate(" + dx + "px," + dy + "px) scale(" + sx + "," + sy + ")";
        hero.style.willChange = "transform";
        others.forEach(function (c) { c.style.opacity = "0"; c.style.transform = "translateY(14px)"; });
        requestAnimationFrame(function () {
          hero.style.transition = "transform .5s var(--ease-out)";
          hero.style.transform = "none";
          others.forEach(function (c) {
            c.style.transition = "opacity .4s ease .05s, transform .5s var(--ease-out) .05s";
            c.style.opacity = ""; c.style.transform = "";
          });
          hero.addEventListener("transitionend", clearHero, { once: true });
        });
      };
      if (img && !img.complete) {
        img.addEventListener("load", function () { requestAnimationFrame(enter); }, { once: true });
        img.addEventListener("error", function () { requestAnimationFrame(enter); }, { once: true });
      } else {
        requestAnimationFrame(enter);
      }
    }
  }

  function clearHero() {
    hero.style.transition = ""; hero.style.transform = "";
    hero.style.transformOrigin = ""; hero.style.willChange = "";
    others.forEach(function (c) { c.style.transition = ""; });
  }

  /* ---------- Back: the case page pulls away as the feed settles in ----------
     Native cross-document view transition (styles.css "Return from a case
     page"). The page opts in only here, so forward links and the browser's own
     Back stay as they are. Without support, the page fades out and the feed
     fades up. */
  var back = document.querySelector(".case-back");
  if (!back) return;
  var nativeVT = "CSSViewTransitionRule" in window;

  // Floating chevron: once the top bar's Back has scrolled off, a small round
  // button takes its place in the corner (the gutter, on wide screens), and
  // goes back the same way.
  var float = document.createElement("a");
  float.className = "case-back case-back--float";
  float.href = back.getAttribute("href") || "/";
  float.setAttribute("aria-label", "Back");
  var chev = back.querySelector("svg");
  if (chev) float.appendChild(chev.cloneNode(true));
  // a ring around it fills as the page is read
  float.insertAdjacentHTML("beforeend",
    '<svg class="case-back__ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" pathLength="1"/></svg>');
  var ring = float.querySelector(".case-back__ring circle");
  document.body.appendChild(float);
  var fTick = false;
  function floatUpdate() {
    fTick = false;
    float.classList.toggle("is-on", back.getBoundingClientRect().bottom < 0);
    var max = document.documentElement.scrollHeight - innerHeight;
    ring.style.strokeDashoffset = String(1 - (max > 0 ? Math.min(1, scrollY / max) : 1));
  }
  function onFloatScroll() { if (!fTick) { fTick = true; requestAnimationFrame(floatUpdate); } }
  addEventListener("scroll", onFloatScroll, { passive: true });
  addEventListener("resize", onFloatScroll);
  floatUpdate();

  back.addEventListener("click", onBack);
  float.addEventListener("click", onBack);
  function onBack(e) {
    if (reduce) return; // let the link navigate normally
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    var href = back.getAttribute("href") || "/";
    try { sessionStorage.setItem("back", "1"); } catch (e2) {}
    float.classList.remove("is-on");   // the fixed button leaves with the page

    var go = function () {
      var fromFeed = false;
      try { fromFeed = new URL(document.referrer).origin === location.origin; } catch (e3) {}
      if (fromFeed && history.length > 1) history.back();
      else window.location.href = href;
    };

    if (nativeVT) {
      var opt = document.createElement("style");
      opt.id = "vt-opt-in";
      opt.textContent = "@view-transition { navigation: auto; }";
      document.head.appendChild(opt);
      go();
    } else {
      wrap.style.transition = "opacity .2s cubic-bezier(.4,0,1,1)";
      wrap.style.opacity = "0";
      setTimeout(go, 200);
    }
  }

  // A skipped transition rejects its promises; nothing to report.
  window.addEventListener("pageswap", function (e) {
    var t = e.viewTransition;
    if (t) [t.ready, t.finished, t.updateCallbackDone].forEach(function (p) { if (p) p.catch(function () {}); });
  });

  // Coming forward again through the back/forward cache: undo the opt-in / fade.
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    var opt = document.getElementById("vt-opt-in");
    if (opt) opt.remove();
    wrap.style.transition = ""; wrap.style.opacity = "";
  });
})();

/* ============================================================
   Lightbox: click a case-study image for a clearer view.
   Fit-to-screen with a FLIP zoom from the image's spot; click the
   enlarged image to toggle actual size (scrollable); Esc / ✕ / click to close.
   ============================================================ */
(function () {
  var imgs = document.querySelectorAll(".case-hero img, .case-figure img");
  if (!imgs.length) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var lb = document.createElement("div");
  lb.className = "lightbox";
  lb.setAttribute("aria-hidden", "true");
  lb.setAttribute("role", "dialog");
  lb.setAttribute("aria-modal", "true");
  lb.setAttribute("aria-label", "Image viewer");
  lb.innerHTML =
    '<div class="lightbox__backdrop"></div>' +
    '<button class="lightbox__close" aria-label="Close">×</button>' +
    '<div class="lightbox__stage"><img class="lightbox__img" alt="" role="button" tabindex="0" aria-label="Toggle actual size"></div>' +
    '<div class="lightbox__hint">Click image for actual size</div>';
  document.body.appendChild(lb);

  var stage = lb.querySelector(".lightbox__stage");
  var limg = lb.querySelector(".lightbox__img");
  var closeBtn = lb.querySelector(".lightbox__close");
  var source = null, lastFocus = null, isActual = false;

  function fitRect(nw, nh) {
    var pad = 28;
    var s = Math.min((innerWidth - pad * 2) / nw, (innerHeight - pad * 2) / nh);
    var w = nw * s, h = nh * s;
    return { w: w, h: h, left: (innerWidth - w) / 2, top: (innerHeight - h) / 2 };
  }

  function placeFit() {
    var nw = source.naturalWidth || source.width;
    var nh = source.naturalHeight || source.height;
    var to = fitRect(nw, nh);
    limg.style.position = "fixed";
    limg.style.margin = "0";
    limg.style.maxWidth = "none";
    limg.style.maxHeight = "none";
    limg.style.left = to.left + "px";
    limg.style.top = to.top + "px";
    limg.style.width = to.w + "px";
    limg.style.height = to.h + "px";
    return to;
  }

  function open(img) {
    source = img; isActual = false;
    lastFocus = document.activeElement;
    limg.src = img.currentSrc || img.src;
    limg.alt = img.alt || "";
    stage.classList.remove("actual");
    lb.classList.add("open");
    lb.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    closeBtn.focus();

    var to = placeFit();
    if (reduce) { lb.classList.add("show"); return; }

    var from = img.getBoundingClientRect();
    var dx = from.left - to.left, dy = from.top - to.top;
    var sx = from.width / to.w, sy = from.height / to.h;
    limg.style.transformOrigin = "top left";
    limg.style.transform = "translate(" + dx + "px," + dy + "px) scale(" + sx + "," + sy + ")";
    requestAnimationFrame(function () {
      lb.classList.add("show");
      limg.style.transition = "transform .45s var(--ease-out)";
      limg.style.transform = "none";
    });
  }

  function close() {
    if (!source) return;
    var img = source;
    var cleanup = function () {
      lb.classList.remove("open", "show");
      lb.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      limg.style.cssText = "";
      stage.scrollTop = 0; stage.classList.remove("actual");
      source = null;
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };
    if (reduce || isActual) { lb.classList.remove("show"); setTimeout(cleanup, 160); return; }

    var to = limg.getBoundingClientRect();
    var from = img.getBoundingClientRect();
    var dx = from.left - to.left, dy = from.top - to.top;
    var sx = from.width / to.width, sy = from.height / to.height;
    lb.classList.remove("show");
    limg.style.transformOrigin = "top left";
    limg.style.transition = "transform .32s var(--ease-out)";   /* exits quicker than it entered */
    limg.style.transform = "translate(" + dx + "px," + dy + "px) scale(" + sx + "," + sy + ")";
    var done = false;
    var end = function () { if (done) return; done = true; cleanup(); };
    limg.addEventListener("transitionend", end, { once: true });
    setTimeout(end, 380);
  }

  function toggleActual() {
    if (!source) return;
    isActual = !isActual;
    limg.style.transition = "";
    if (isActual) {
      stage.classList.add("actual");
      limg.style.position = "static";
      limg.style.transform = "none";
      limg.style.left = ""; limg.style.top = "";
      limg.style.width = (source.naturalWidth || source.width) + "px";
      limg.style.height = "auto";
      limg.style.margin = "0 auto";
    } else {
      stage.classList.remove("actual");
      placeFit();
    }
  }

  imgs.forEach(function (img) {
    img.style.cursor = "zoom-in";
    img.setAttribute("role", "button");
    img.setAttribute("tabindex", "0");
    if (!img.getAttribute("aria-label")) {
      img.setAttribute("aria-label", "Enlarge image" + (img.alt ? ": " + img.alt : ""));
    }
    img.addEventListener("click", function (e) { e.preventDefault(); open(img); });
    img.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(img); }
    });
  });
  limg.addEventListener("click", function (e) { e.stopPropagation(); toggleActual(); });
  limg.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleActual(); }
  });
  stage.addEventListener("click", function (e) { if (e.target === stage) close(); });
  lb.querySelector(".lightbox__backdrop").addEventListener("click", close);
  closeBtn.addEventListener("click", close);
  document.addEventListener("keydown", function (e) {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") { close(); return; }
    // Trap focus within the dialog (close button ⇄ image).
    if (e.key === "Tab") {
      var focusables = [closeBtn, limg];
      var first = focusables[0], last = focusables[focusables.length - 1];
      var active = document.activeElement;
      if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
      else if (focusables.indexOf(active) === -1) { e.preventDefault(); first.focus(); }
    }
  });
  addEventListener("resize", function () { if (source && !isActual) placeFit(); });
})();

/* ============================================================
   Screen-recording clips: silent loops that play only while on
   screen. A play/pause button per clip; with reduced motion they
   start paused on their poster and play only when asked.
   ============================================================ */
(function () {
  var clips = document.querySelectorAll(".clip");
  if (!clips.length) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ICONS =
    '<svg class="i-pause" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1.2"/><rect x="14" y="4.5" width="4" height="15" rx="1.2"/></svg>' +
    '<svg class="i-play" viewBox="0 0 24 24" fill="currentColor"><path d="M7.5 4.8v14.4c0 .8.9 1.3 1.6.9l11.3-7.2c.6-.4.6-1.4 0-1.8L9.1 3.9c-.7-.4-1.6.1-1.6.9z"/></svg>';

  clips.forEach(function (clip) {
    // A clip holds one video, or two (Mac + iPhone) that play and pause together.
    var videos = [].slice.call(clip.querySelectorAll("video"));
    var card = clip.querySelector(".clip__card");
    if (!videos.length || !card) return;
    clip._videos = videos;
    videos.forEach(function (video) {
      video.muted = true;
      // Keep the poster painted behind the video: Safari hides the poster as soon as
      // play() is called and shows black until the first frame has buffered.
      if (video.poster) {
        video.style.background = "#000 url(\"" + video.poster + "\") center / cover no-repeat";
      }
    });
    clip._userPaused = reduce;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "clip__btn";
    btn.innerHTML = ICONS;
    card.appendChild(btn);

    function sync() {
      var paused = videos.every(function (v) { return v.paused; });
      clip.classList.toggle("is-paused", paused);
      btn.setAttribute("aria-label", (paused ? "Play" : "Pause") + (videos.length > 1 ? " videos" : " video"));
    }
    videos.forEach(function (v) { v.addEventListener("play", sync); v.addEventListener("pause", sync); });
    sync();

    btn.addEventListener("click", function () {
      if (videos.every(function (v) { return v.paused; })) { clip._userPaused = false; playAll(clip); }
      else { clip._userPaused = true; pauseAll(clip); }
    });
  });

  // A video is "off" when its device is hidden by the view switch (Mac only / iPhone only).
  function isOff(v) {
    // the view lives on the card, or on the zoom layer while the mockup is enlarged
    var scope = v.closest("[data-view]"), view = scope && scope.dataset.view;
    if (!view || view === "both" || !v.closest(".clip__stage")) return false;
    return !v.closest(".device--" + view);
  }
  function playAll(clip) {
    clip._videos.forEach(function (v) {
      if (isOff(v)) { if (!v.paused) v.pause(); }
      else v.play().catch(function () {});
    });
  }
  function pauseAll(clip) { clip._videos.forEach(function (v) { if (!v.paused) v.pause(); }); }

  // View switch: a segmented control for cards that declare data-views.
  var LABELS = { both: "Both", mac: "Mac", iphone: "iPhone", device: "MacBook", window: "Window" };
  clips.forEach(function (clip) {
    var card = clip.querySelector(".clip__card[data-views]");
    if (!card) return;
    var views = card.dataset.views.split(",");
    card.dataset.view = views[0];
    var seg = document.createElement("div");
    seg.className = "seg";
    seg.setAttribute("role", "group");
    seg.setAttribute("aria-label", "Show");
    seg.innerHTML = '<span class="seg__thumb" aria-hidden="true"></span>' + views.map(function (v) {
      return '<button type="button" class="seg__btn" data-v="' + v + '">' + LABELS[v] + "</button>";
    }).join("");
    card.appendChild(seg);
    var thumb = seg.querySelector(".seg__thumb");
    var btns = [].slice.call(seg.querySelectorAll(".seg__btn"));
    function place() {
      var on = btns.filter(function (b) { return b.dataset.v === card.dataset.view; })[0];
      btns.forEach(function (b) { b.setAttribute("aria-pressed", String(b === on)); });
      thumb.style.width = on.offsetWidth + "px";
      thumb.style.transform = "translateX(" + on.offsetLeft + "px)";
    }
    // The devices' left/width change with the view; move them there with a
    // transform instead (FLIP): measured from wherever they are right now, so a
    // quick second click simply turns around, and the videos never relayout.
    var stage = card.querySelector(".clip__stage");
    var devs = stage ? [].slice.call(stage.querySelectorAll(".device")) : [];
    var EASE = "cubic-bezier(.32, .72, 0, 1)";
    function switchTo(v) {
      var before = devs.map(function (d) { return d.getBoundingClientRect(); });
      devs.forEach(function (d) { if (d._flip) { d._flip.cancel(); d._flip = null; } });
      card.dataset.view = v;
      if (reduce || !Element.prototype.animate) return;
      devs.forEach(function (d, i) {
        var a = before[i], b = d.getBoundingClientRect();
        if (!a.width || !b.width) return;
        var dx = (a.left + a.width / 2) - (b.left + b.width / 2);
        var dy = (a.top + a.height / 2) - (b.top + b.height / 2);
        var k = a.width / b.width;
        if (Math.abs(dx) < .5 && Math.abs(dy) < .5 && Math.abs(k - 1) < .001) return;
        d._flip = d.animate(
          [{ transform: "translate(" + dx + "px," + dy + "px) scale(" + k + ")" }, { transform: "none" }],
          { duration: 500, easing: EASE, composite: "add" });   /* added on top of the view's own fade/slide */
        d._flip.onfinish = function () { d._flip = null; };
      });
    }
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        if (card.dataset.view === b.dataset.v) return;
        switchTo(b.dataset.v);
        place();
        if (!clip._userPaused) playAll(clip); else pauseAll(clip);
      });
    });
    place();
    addEventListener("resize", place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  });

  if (!("IntersectionObserver" in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var clip = e.target;
      if (!clip._videos) return;
      if (e.isIntersecting && !clip._userPaused) playAll(clip);
      else if (!e.isIntersecting) pauseAll(clip);
    });
  }, { threshold: 0.35 });
  clips.forEach(function (clip) { io.observe(clip); });
})();

/* ============================================================
   Zoom: click (or Enter on) a device mockup and it grows out of its
   card to fill the screen, re-laid out at full size so the recording
   and a 2× bezel render sharp. Click anywhere, Esc or × to send it
   back to its spot. Interruptible: each move starts from where the
   mockup is on screen. Reduced motion: a short fade instead.
   ============================================================ */
(function () {
  var cards = document.querySelectorAll(".clip__card");
  if (!cards.length || !Element.prototype.animate) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var EASE = "cubic-bezier(.32, .72, 0, 1)";   /* = --ease-out in styles.css */

  var zoom = document.createElement("div");
  zoom.className = "zoom";
  zoom.setAttribute("role", "dialog");
  zoom.setAttribute("aria-modal", "true");
  zoom.setAttribute("aria-label", "Enlarged view");
  zoom.innerHTML =
    '<div class="zoom__scrim"></div>' +
    '<div class="zoom__layer"></div>' +
    '<button type="button" class="zoom__close" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  document.body.appendChild(zoom);
  var layer = zoom.querySelector(".zoom__layer");
  var closeBtn = zoom.querySelector(".zoom__close");

  // 2× bezels: fetched once the page is idle, swapped in when a mockup is enlarged
  var HI = /bezel-(iphone16|mbp14)\.webp(\?.*)?$/, hiLoads = {};
  function hiSrc(src) { return HI.test(src) ? src.replace(HI, "bezel-$1@2x.webp") : null; }
  function load(hi) {
    if (!hiLoads[hi]) {
      var img = new Image();
      img.src = hi;
      hiLoads[hi] = img.decode ? img.decode() : new Promise(function (ok) { img.onload = ok; });
    }
    return hiLoads[hi];
  }
  function frames(root, fn) {
    [].forEach.call(root.querySelectorAll(".device__frame"), function (f) {
      var hi = hiSrc(f.getAttribute("src"));
      if (hi) fn(f, hi);
    });
  }
  addEventListener("load", function () {
    setTimeout(function () { frames(document, function (f, hi) { load(hi); }); }, 1500);
  });
  function sharpen(el) {
    frames(el, function (f, hi) { load(hi).then(function () { f.src = hi; }, function () {}); });
  }

  var el = null, card = null, ph = null, anim = null, fit = null, focus = null, mode = null, maxW = 0,
      saved = "", lastFocus = null, isOpen = false;

  function target(c) { return c.querySelector(".clip__stage") || c.querySelector(".device"); }

  // What the zoom settles on. A landscape MacBook can't grow on a portrait phone, so
  // there it dives into the screen instead: the bezel fades and the app window fills
  // the width (or, for Mac + iPhone in iPhone view, the phone fills the screen).
  function modeFor(c) {
    var view = c.dataset.view, portrait = innerWidth < 700 && innerHeight > innerWidth;
    if (!portrait || !c.querySelector(".device--mac")) return { view: view, dive: false, focus: null };
    if (view === "iphone") return { view: view, dive: false, focus: ".device--iphone" };
    // a recording sits in a window (.device__win); a still of a web app fills the screen itself
    return { view: view === "both" ? "mac" : view, dive: true, focus: c.querySelector(".device__win") ? ".device__win" : ".device__screen" };
  }
  function setState(m) {
    if (m.view) layer.dataset.view = m.view; else delete layer.dataset.view;
    layer.classList.toggle("is-dive", m.dive);
  }
  // The rect to fit, in units of the mockup's width, measured in its zoomed state
  function measure(r) {
    if (!mode.focus) return { x: 0, y: 0, w: 1, h: r.height / r.width };
    layer.classList.add("is-measuring");     // no transitions: read the end state now
    setState(mode);
    var f = el.querySelector(mode.focus).getBoundingClientRect();
    setState({ view: card.dataset.view, dive: false });
    void el.offsetWidth;
    layer.classList.remove("is-measuring");
    return { x: (f.left - r.left) / r.width, y: (f.top - r.top) / r.width, w: f.width / r.width, h: f.height / r.width };
  }
  // Size the mockup so its focus rect is as large as the viewport allows, centred
  function fitTo(f) {
    var narrow = innerWidth < 600, mx = narrow ? 20 : 56, my = narrow ? 24 : 56;
    var w = Math.min((innerWidth - mx * 2) / f.w, (innerHeight - my * 2) / f.h, maxW);
    return { left: innerWidth / 2 - (f.x + f.w / 2) * w, top: innerHeight / 2 - (f.y + f.h / 2) * w, w: w };
  }
  function lay() {
    el.style.left = fit.left + "px";
    el.style.top = fit.top + "px";
    el.style.width = fit.w + "px";
  }
  // transform that makes the full-size mockup look like it sits at rect r
  function at(r) {
    return "translate(" + (r.left - fit.left) + "px," + (r.top - fit.top) + "px) scale(" + r.width / fit.w + ")";
  }
  // Move the mockup between the page and the overlay without interrupting its videos
  function move(parent, before) {
    var playing = [].filter.call(el.querySelectorAll("video"), function (v) { return !v.paused; });
    parent.insertBefore(el, before || null);
    playing.forEach(function (v) { if (v.paused) v.play().catch(function () {}); });
  }
  // Start from wherever the mockup is on screen right now (mid-flight included)
  function run(to, dur) {
    var from = "none";
    if (anim) { from = getComputedStyle(el).transform; anim.cancel(); }
    anim = el.animate([{ transform: from }, { transform: to }], { duration: dur, easing: EASE, fill: "forwards" });
    return anim;
  }

  function open(c) {
    if (isOpen) return;
    if (el && card !== c) return;            // another mockup is still flying home
    isOpen = true;
    if (!el) {
      card = c; el = target(c);
      lastFocus = document.activeElement;
      var r = el.getBoundingClientRect();
      ph = document.createElement("div");
      ph.className = el.className + " zoom-ph";
      ph.style.aspectRatio = r.width + " / " + r.height;
      ph.setAttribute("aria-hidden", "true");
      saved = el.getAttribute("style") || "";
      mode = modeFor(c);
      setState({ view: c.dataset.view, dive: false });
      sharpen(el);
      el.parentNode.insertBefore(ph, el);
      move(layer);
      el.style.position = "absolute";
      el.style.margin = "0";
      el.style.maxWidth = "none";
      el.style.transformOrigin = "0 0";
      zoom.classList.add("is-on");
      fit = { left: r.left, top: r.top, w: r.width };
      lay();                                 // same size as on the page, to measure
      maxW = r.width * (mode.focus ? 6 : 3);  // a focused part (window, phone) starts smaller
      focus = measure(r);
      fit = fitTo(focus);
      lay();
      document.documentElement.classList.add("zoom-lock");
      if (reduce) {
        anim = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease" });
      } else {
        anim = el.animate([{ transform: at(r) }, { transform: "none" }], { duration: 500, easing: EASE, fill: "forwards" });
      }
    } else {
      run("none", 400);                      // caught on its way back: turn around
    }
    anim.onfinish = null;
    requestAnimationFrame(function () { zoom.classList.add("is-open"); setState(mode); });
    closeBtn.focus({ preventScroll: true });
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    zoom.classList.remove("is-open");
    setState({ view: card.dataset.view, dive: false });
    var a;
    if (reduce) {
      if (anim) anim.cancel();
      a = anim = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease", fill: "forwards" });
    } else {
      a = run(at(ph.getBoundingClientRect()), 400);
    }
    a.onfinish = function () {
      move(ph.parentNode, ph);
      ph.remove();
      el.setAttribute("style", saved);
      if (!saved) el.removeAttribute("style");
      a.cancel();
      zoom.classList.remove("is-on");
      document.documentElement.classList.remove("zoom-lock");
      var f = lastFocus;
      el = card = ph = anim = mode = null;
      if (f && f.focus) f.focus({ preventScroll: true });
    };
  }

  [].forEach.call(cards, function (c) {
    var t = target(c);
    if (!t) return;
    var v = c.querySelector("video");
    t.setAttribute("role", "button");
    t.setAttribute("tabindex", "0");
    t.setAttribute("aria-label", "Enlarge" + (v && v.getAttribute("aria-label") ? ": " + v.getAttribute("aria-label") : ""));
    c.classList.add("is-zoomable");
    c.addEventListener("click", function (e) {
      if (e.target.closest(".seg, .clip__btn")) return;
      open(c);
    });
    t.addEventListener("keydown", function (e) {
      if (isOpen || (e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault();
      open(c);
    });
  });

  zoom.addEventListener("click", function (e) { e.stopPropagation(); if (e.target.closest(".zoom__ui")) return; close(); });
  zoom.addEventListener("touchmove", function (e) { e.preventDefault(); }, { passive: false });   // keep the page still
  document.addEventListener("keydown", function (e) {
    if (!isOpen) return;
    var inUi = document.activeElement && document.activeElement.closest && document.activeElement.closest(".zoom__ui");
    if (e.key === "Escape" || ((e.key === "Enter" || e.key === " ") && document.activeElement !== closeBtn && !inUi)) { e.preventDefault(); close(); }
    else if (e.key === "Tab") {   // focus stays in the overlay: the close button, plus any controls a page adds (.zoom__ui)
      e.preventDefault();
      var stops = [closeBtn].concat([].filter.call(zoom.querySelectorAll(".zoom__ui button"), function (b) { return b.offsetParent && !b.closest("[inert]"); }));
      var i = stops.indexOf(document.activeElement);
      stops[(i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
    }
  });
  addEventListener("resize", function () {
    if (!el || !isOpen) return;
    fit = fitTo(focus);
    lay();
  });
})();

/* ============================================================
   Side menu: a compact table of contents in the left gutter on wide
   screens. Built from the page's section titles (or, for a section made
   of feature rows, from the feature titles). Highlights the section in
   view, shows "n / N", appears once the hero has scrolled past.
   ============================================================ */
(function () {
  var wrap = document.querySelector(".case-wrap");
  if (!wrap) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var targets = [], groups = {};
  var featSections = [].filter.call(wrap.querySelectorAll(".section"), function (s) { return s.querySelector(".feature__title"); });
  [].forEach.call(wrap.querySelectorAll(".section"), function (sec) {
    var feats = sec.querySelectorAll(".feature__title");
    if (feats.length) {
      // several apps on one page: label each group with its section title
      var st = sec.querySelector(".section-title");
      if (featSections.length > 1 && st) groups[targets.length] = st.textContent;
      [].push.apply(targets, feats);
    } else {
      var h = sec.querySelector(".section-title");
      if (h && !h.classList.contains("visually-hidden")) targets.push(h);
    }
  });
  if (targets.length < 2) return;

  // Reading time left from each section to the end (same rate as the page's
  // "N min read": ~220 words a minute, plus a few seconds per visual)
  function blockOf(t) { return t.closest(".feature") || t.closest(".section") || t; }
  var minsLeft = [], acc = 0;
  for (var bi = targets.length - 1; bi >= 0; bi--) {
    var blk = blockOf(targets[bi]);
    acc += (blk.innerText || "").split(/\s+/).filter(Boolean).length / 220 + blk.querySelectorAll("figure").length * 8 / 60;
    minsLeft[bi] = acc;
  }
  function countText(i) {
    var m = minsLeft[i];
    return (i + 1) + " / " + targets.length + " · " + (m < 0.75 ? "< 1" : Math.round(m)) + " min left";
  }

  function slug(s) { return s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  var nav = document.createElement("nav");
  nav.className = "toc";
  nav.setAttribute("aria-label", "On this page");
  var count = document.createElement("div");
  count.className = "toc__count";
  count.setAttribute("aria-hidden", "true");
  var list = document.createElement("ol");
  list.className = "toc__list";
  var groupOf = [], lastG = null;
  var links = targets.map(function (t, i) {
    if (!t.id) t.id = slug(t.textContent);
    var li = document.createElement("li");
    var a = document.createElement("a");
    a.className = "toc__link";
    a.href = "#" + t.id;
    a.innerHTML = '<span class="toc__num">' + (i + 1) + '</span><span class="toc__label"></span><span class="toc__dash" aria-hidden="true"></span>';
    a.querySelector(".toc__label").textContent = t.textContent;
    a.title = t.textContent;
    a.addEventListener("click", function (e) {
      e.preventDefault();
      // land on the whole row/section (title + its figure), not just the heading
      var block = t.closest(".feature") || t.closest(".section") || t;
      var y = block.getBoundingClientRect().top + scrollY - 48;
      window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
      try { history.replaceState(null, "", "#" + t.id); } catch (e2) {}
      t.setAttribute("tabindex", "-1");
      t.focus({ preventScroll: true });
    });
    // hovering a row previews where that jump lands: "4 / 6 · 1 min left"
    a.addEventListener("mouseenter", function () { count.textContent = countText(i); });
    li.appendChild(a);
    if (groups[i] != null) {
      var g = document.createElement("li");
      g.className = "toc__group";
      g.setAttribute("aria-hidden", "true");
      g.textContent = groups[i];
      list.appendChild(g);
      lastG = g;
    }
    groupOf[i] = lastG;
    list.appendChild(li);
    return a;
  });
  nav.appendChild(count);
  nav.appendChild(list);
  list.addEventListener("mouseleave", function () { if (current >= 0) count.textContent = countText(current); });
  // row index, for the staggered entrance and hover reveal
  [].forEach.call(list.children, function (li, k) { li.style.setProperty("--i", k + 1); });
  document.body.appendChild(nav);

  // Like an overlay scrollbar: the dashes fade to a ghost once the scroll has
  // rested; any scroll (or a hover, in CSS) brings them back.
  var idleT = 0;
  function goIdle() { nav.classList.add("is-idle"); }
  function wake(delay) {
    nav.classList.remove("is-idle");
    clearTimeout(idleT);
    idleT = setTimeout(goIdle, delay);
  }

  // The menu's first appearance, and reaching a new app, briefly show the
  // current title (and the app's name), then the menu settles back to its
  // dashes. Waits for the scroll to rest, so a long jump doesn't flash titles
  // on the way. Moving between sections of the same app stays quiet.
  var peekT = 0, hideT = 0, peekedGroup = null;
  function unpeek() { [].forEach.call(nav.querySelectorAll(".is-peek"), function (e) { e.classList.remove("is-peek"); }); }
  function schedulePeek(delay) { clearTimeout(peekT); peekT = setTimeout(peek, delay); }
  function peek() {
    if (!nav.classList.contains("is-on") || current < 0) return;
    unpeek();
    links[current].classList.add("is-peek");
    var g = groupOf[current];
    if (g && g !== peekedGroup) g.classList.add("is-peek");
    peekedGroup = g;
    clearTimeout(hideT);
    hideT = setTimeout(unpeek, 1200);
    wake(1500);                                                      // stay lit until the title has gone
  }

  var hero = document.querySelector(".case-hero");
  var current = -1, ticking = false;
  function update() {
    ticking = false;
    // shown once the hero has mostly scrolled away
    var heroBottom = hero ? hero.getBoundingClientRect().bottom : 0;
    var on = heroBottom < innerHeight * 0.35;
    var first = on && !nav.classList.contains("is-on");
    if (first) schedulePeek(450);                                    // after the dashes draw in
    nav.classList.toggle("is-on", on);
    if (on) wake(1000);                                              // a scroll lights the dashes; rest fades them
    // active = last section whose block starts above 40% of the viewport
    var line = innerHeight * 0.4, idx = 0;
    targets.forEach(function (t, i) {
      var block = t.closest(".feature") || t.closest(".section") || t;
      if (block.getBoundingClientRect().top <= line) idx = i;
    });
    if (idx !== current) {
      current = idx;
      links.forEach(function (a, i) {
        a.classList.toggle("is-active", i === idx);
        a.style.setProperty("--d", Math.abs(i - idx));              // distance from the current section
        if (i === idx) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      });
      if (!list.matches(":hover")) count.textContent = countText(idx);
      if (on && !first && groupOf[idx] !== peekedGroup) schedulePeek(200);
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  update();
})();

/* ============================================================
   More projects at the foot of every case page: the other projects as a
   tvOS-style focus list, starting with the next one. The pointer or ↑ ↓
   moves the focus; ↵ opens; ⌘C copies the link. A legend names the keys
   for the row in focus. Data-driven from window.PROJECTS.
   ============================================================ */
(function () {
  var wrap = document.querySelector(".case-wrap");
  var footer = wrap && wrap.querySelector(".case-footer");
  var all = window.PROJECTS;
  if (!wrap || !footer || !all || !all.length) return;

  var id = document.body.dataset.project || "";
  var here = all.findIndex(function (p) { return p.id === id; });
  if (here < 0) return;
  var items = [];
  for (var k = 1; k < all.length; k++) {                     // cyclic, so the next project comes first
    var p = all[(here + k) % all.length];
    if (p.page && p.id !== id) items.push(p);
  }
  if (!items.length) return;

  var dark = document.documentElement.dataset.theme === "dark";
  // Pages in a folder (tools/) set data-root="../" so the site-relative paths in data.js resolve
  var root = document.body.dataset.root || "";
  var sec = document.createElement("nav");
  sec.className = "pmore";
  sec.setAttribute("aria-label", "More projects");
  sec.innerHTML = '<p class="pmore__label" aria-hidden="true">More projects</p><ul class="pmore__list"></ul>' +
    '<p class="pmore__legend" aria-hidden="true">' +
      '<span><span class="pmore__key">↵</span><span class="pmore__open"></span></span>' +
      '<span><span class="pmore__key">↑↓</span>Move</span>' +
      '<span class="pmore__copy"><span class="pmore__key">⌘C</span><span>Copy link</span></span>' +
    "</p>";
  var ul = sec.querySelector("ul");
  var rows = items.map(function (p) {
    var li = document.createElement("li");
    var a = document.createElement("a");
    a.className = "pmore__row";
    a.href = root + p.page;
    a.innerHTML =
      '<span class="pmore__media"><img alt="" loading="lazy" decoding="async"></span>' +
      '<span class="pmore__txt"><span class="pmore__name"></span><span class="pmore__tag"></span></span>' +
      '<span class="pmore__badge"></span>';
    a.querySelector(".pmore__name").textContent = p.name;
    a.querySelector(".pmore__tag").textContent = p.tagline || "";
    a.querySelector(".pmore__badge").textContent = p.badge || "Case study";
    var img = a.querySelector("img");
    img.src = root + (dark && p.imageDark ? p.imageDark : p.image);
    if (p.imageDark) { img.dataset.light = root + p.image; img.dataset.dark = root + p.imageDark; }
    // Replace the current project in history instead of pushing a new entry, so
    // chaining projects never stacks up — Back always returns to the feed.
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      location.replace(a.href);
    });
    li.appendChild(a);
    ul.appendChild(li);
    return a;
  });
  wrap.insertBefore(sec, footer);

  var open = sec.querySelector(".pmore__open"), copyLbl = sec.querySelector(".pmore__copy span:last-child");
  var hl = -1;
  function focusRow(i) {
    if (i === hl) return;
    hl = i;
    rows.forEach(function (r, j) {
      r.classList.toggle("is-hl", j === i);
      r.tabIndex = j === i ? 0 : -1;                         // one tab stop; ↑ ↓ move within
    });
    var p = items[i];
    open.textContent = "Open " + p.name;
  }
  focusRow(0);

  rows.forEach(function (r, i) {
    r.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") focusRow(i); });
    r.addEventListener("focus", function () { focusRow(i); });
  });
  // The legend's keys work while the pointer rests on the list, not only with
  // keyboard focus in it (hovering doesn't move focus, and Safari doesn't Tab
  // to links by default).
  var over = false;
  ul.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") over = true; });
  ul.addEventListener("pointerleave", function () { over = false; });
  document.addEventListener("keydown", function (e) {
    var inside = ul.contains(document.activeElement);
    if (!over && !inside) return;
    var t = document.activeElement;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      var n = Math.max(0, Math.min(rows.length - 1, hl + (e.key === "ArrowDown" ? 1 : -1)));
      focusRow(n);
      if (inside) rows[n].focus();
    } else if (e.key === "Enter" && !inside && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      rows[hl].click();                             // focused rows open natively
    } else if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "c" && !String(getSelection())) {
      e.preventDefault();
      var url = rows[hl].href;
      var done = function () {
        copyLbl.textContent = "Link copied";
        clearTimeout(copyLbl._t);
        copyLbl._t = setTimeout(function () { copyLbl.textContent = "Copy link"; }, 1400);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () {});
    }
  });
  // theme switch while on the page: swap thumbnails
  new MutationObserver(function () {
    var d = document.documentElement.dataset.theme === "dark";
    rows.forEach(function (r) { var im = r.querySelector("img"); if (im.dataset.dark) im.src = d ? im.dataset.dark : im.dataset.light; });
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
})();

/* ============================================================
   Map figure leaders (alan.html): one hairline per callout, from its anchor on
   the mockup to its title row. Each note's data-anchor holds "x y" as fractions
   of the mockup image; the note is re-centred on the anchor row so every leader
   is perfectly horizontal.
   ============================================================ */
(function () {
  var fig = document.querySelector(".mapfig");
  if (!fig) return;
  var svg = fig.querySelector(".mapfig__leaders");
  var img = fig.querySelector(".mapfig__shot img");
  var notes = [].slice.call(fig.querySelectorAll(".mapfig__note[data-anchor]"));
  if (!svg || !img || !notes.length) return;
  var NS = "http://www.w3.org/2000/svg";
  var GAP = 10;      /* px between the leader's end and the title row */
  var R = 3.5;       /* anchor dot radius */

  function draw() {
    if (getComputedStyle(svg).display === "none") return;   /* phones: pins instead */
    var fr = fig.getBoundingClientRect(), ir = img.getBoundingClientRect();
    if (!ir.width) return;
    svg.setAttribute("viewBox", "0 0 " + fr.width + " " + fr.height);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    notes.forEach(function (note) {
      var a = note.getAttribute("data-anchor").split(/\s+/).map(parseFloat);
      var ax = ir.left - fr.left + a[0] * ir.width;
      var ay = ir.top - fr.top + a[1] * ir.height;
      /* centre the title row on the anchor row */
      var name = note.querySelector(".name");
      var col = note.parentNode.getBoundingClientRect();
      note.style.transform = "none";
      note.style.top = (ay - (col.top - fr.top) - name.offsetHeight / 2) + "px";
      var nr = name.getBoundingClientRect();
      var y = Math.round(ay) + 0.5;                 /* crisp 1px line */
      var line = document.createElementNS(NS, "line");
      line.setAttribute("x1", Math.round(ax)); line.setAttribute("y1", y);
      line.setAttribute("x2", Math.round(nr.left - fr.left - GAP)); line.setAttribute("y2", y);
      var dot = document.createElementNS(NS, "circle");
      dot.setAttribute("cx", Math.round(ax)); dot.setAttribute("cy", y); dot.setAttribute("r", R);
      svg.appendChild(line); svg.appendChild(dot);
    });
  }
  var tick = false;
  function schedule() { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; draw(); }); } }
  if (img.complete) draw(); else img.addEventListener("load", draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  if (window.ResizeObserver) new ResizeObserver(schedule).observe(fig); else addEventListener("resize", schedule);
})();
