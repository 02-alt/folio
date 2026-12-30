/* ==========================================================================
   Device Showcase · behaviour
   - builds the device frame (SVG), the section and view controls, the notch
     menu and the focus/close buttons from the scenes in the markup
   - switches scenes with a crossfade, loads media the first time it's needed,
     plays video only while it's on screen
   - focus mode: the stage is lifted into the top layer (Popover API; nothing
     is moved in the DOM, so iframes and videos keep playing), the device flies
     to full size with a FLIP measured from wherever it is on screen, so every
     move can be interrupted and turned around
   Plain JS, no dependencies. Exposes window.DeviceShowcase.
   ========================================================================== */
(function () {
  "use strict";

  var EASE = "cubic-bezier(.32, .72, 0, 1)";
  var mqReduce = matchMedia("(prefers-reduced-motion: reduce)");
  var hasPopover = typeof HTMLElement.prototype.showPopover === "function";
  var uid = 0;
  var NATIVE = { mac: 1512, iphone: 393 };   // screen width in points: live UIs render at this size, then scale

  /* ---- Device frames (original drawings, no Apple artwork) ---------------- */
  function macFrame(id) {
    // 1800 × 1068. Lid, black bezel with a hole for the screen, notch with the camera, hinge, base with the lip notch, feet.
    return '<svg class="ds-frame" viewBox="0 0 1800 1068" aria-hidden="true" focusable="false">' +
      '<defs>' +
        '<linearGradient id="' + id + 'l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--ds-lid-top,#3a3a3d)"/><stop offset="1" style="stop-color:var(--ds-lid-bot,#1b1b1d)"/></linearGradient>' +
        '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--ds-base-hi,#6b6b70)"/><stop offset=".12" style="stop-color:var(--ds-base-mid,#38383b)"/><stop offset=".6" style="stop-color:var(--ds-base-lo,#1d1d1f)"/><stop offset="1" style="stop-color:var(--ds-base-edge,#0c0c0d)"/></linearGradient>' +
        '<linearGradient id="' + id + 'n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--ds-base-lo,#1d1d1f)"/><stop offset="1" style="stop-color:var(--ds-base-mid,#38383b)"/></linearGradient>' +
        '<linearGradient id="' + id + 's" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".08" stop-color="#000" stop-opacity="0"/><stop offset=".92" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>' +
      '</defs>' +
      '<path fill="url(#' + id + 'l)" fill-rule="evenodd" d="M198 0h1404a48 48 0 0 1 48 48v910a48 48 0 0 1-48 48H198a48 48 0 0 1-48-48V48a48 48 0 0 1 48-48ZM208 36h1384a22 22 0 0 1 22 22v896a10 10 0 0 1-10 10H196a10 10 0 0 1-10-10V58a22 22 0 0 1 22-22Z"/>' +
      '<rect x="150.75" y=".75" width="1498.5" height="1004.5" rx="47.25" fill="none" stroke="var(--ds-edge,rgba(255,255,255,.22))" stroke-width="1.5"/>' +
      '<path fill="var(--ds-bezel,#050506)" fill-rule="evenodd" d="M199 7h1402a42 42 0 0 1 42 42v908a42 42 0 0 1-42 42H199a42 42 0 0 1-42-42V49a42 42 0 0 1 42-42Z' +
        'M208 36h1384a22 22 0 0 1 22 22v896a10 10 0 0 1-10 10H196a10 10 0 0 1-10-10V58a22 22 0 0 1 22-22Z"/>' +
      '<path fill="var(--ds-bezel,#050506)" d="M806 35h188v19a14 14 0 0 1-14 14H820a14 14 0 0 1-14-14Z"/>' +
      '<circle cx="900" cy="51" r="5.5" fill="#15151c"/><circle cx="901.5" cy="49.5" r="1.6" fill="#3b3b52"/>' +
      '<rect x="230" y="996" width="1340" height="20" rx="4" fill="#0a0a0b"/>' +
      '<path fill="url(#' + id + 'b)" d="M24 1012h1752v22a24 24 0 0 1-24 24H48a24 24 0 0 1-24-24Z"/>' +
      '<path fill="url(#' + id + 's)" d="M24 1012h1752v22a24 24 0 0 1-24 24H48a24 24 0 0 1-24-24Z"/>' +
      '<rect x="24" y="1012" width="1752" height="2.5" fill="var(--ds-base-shine,rgba(255,255,255,.28))"/>' +
      '<path fill="url(#' + id + 'n)" d="M772 1012h256v4a12 12 0 0 1-12 12H784a12 12 0 0 1-12-12Z"/>' +
      '<rect x="160" y="1056" width="170" height="8" rx="4" fill="#0b0b0c"/><rect x="1470" y="1056" width="170" height="8" rx="4" fill="#0b0b0c"/>' +
    '</svg>';
  }
  function iphoneFrame(id) {
    // 452 × 908. Band with the buttons, black border, a hole for the screen, Dynamic Island.
    return '<svg class="ds-frame" viewBox="0 0 452 908" aria-hidden="true" focusable="false">' +
      '<defs><linearGradient id="' + id + 'm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--ds-band-edge,#2a2a2c)"/><stop offset=".5" style="stop-color:var(--ds-band,#4a4a4d)"/><stop offset="1" style="stop-color:var(--ds-band-edge,#2a2a2c)"/></linearGradient></defs>' +
      '<g fill="url(#' + id + 'm)"><rect x="1" y="166" width="7" height="40" rx="2.5"/><rect x="1" y="232" width="7" height="66" rx="2.5"/><rect x="1" y="312" width="7" height="66" rx="2.5"/>' +
      '<rect x="444" y="276" width="7" height="104" rx="2.5"/><rect x="445" y="560" width="5" height="76" rx="2.5"/></g>' +
      '<path fill="url(#' + id + 'm)" fill-rule="evenodd" d="M80 0h292a74 74 0 0 1 74 74v760a74 74 0 0 1-74 74H80a74 74 0 0 1-74-74V74A74 74 0 0 1 80 0ZM82 20h288a56 56 0 0 1 56 56v756a56 56 0 0 1-56 56H82a56 56 0 0 1-56-56V76a56 56 0 0 1 56-56Z"/>' +
      '<rect x="6.75" y=".75" width="438.5" height="906.5" rx="73.25" fill="none" stroke="var(--ds-edge,rgba(255,255,255,.22))" stroke-width="1.5"/>' +
      '<path fill="var(--ds-bezel,#050506)" fill-rule="evenodd" d="M80 4h292a70 70 0 0 1 70 70v760a70 70 0 0 1-70 70H80a70 70 0 0 1-70-70V74A70 70 0 0 1 80 4Z' +
        'M82 20h288a56 56 0 0 1 56 56v756a56 56 0 0 1-56 56H82a56 56 0 0 1-56-56V76a56 56 0 0 1 56-56Z"/>' +
      '<rect x="164" y="37" width="124" height="36" rx="18" fill="#000"/>' +
      '<circle cx="268" cy="55" r="6" fill="#0d0d14"/><circle cx="269.5" cy="53.5" r="1.6" fill="#2e2e44"/>' +
    '</svg>';
  }
  var FRAMES = { mac: macFrame, iphone: iphoneFrame };

  var ICON = {
    focus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    chev:  '<svg class="ds-island__chev" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>',
    play:  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
  };

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function visible(e) { return e.checkVisibility ? e.checkVisibility({ visibilityProperty: true }) : !!(e.offsetParent || e.getClientRects().length); }

  /* ---- One showcase ------------------------------------------------------- */
  function init(root) {
    if (root._ds) return root._ds;
    var n = ++uid, id = "ds" + n;
    var type = root.dataset.device === "iphone" ? "iphone" : "mac";
    var stage = root.querySelector(".ds-stage");
    var device = root.querySelector(".ds-device");
    var screen = root.querySelector(".ds-screen");
    var caption = root.querySelector(".ds-caption") ||                       // inside the figure, or in the text beside it
      (root.dataset.captionFor ? document.getElementById(root.dataset.captionFor) : root.parentElement && root.parentElement.querySelector(".ds-caption"));
    var scenes = [].slice.call(root.querySelectorAll(".ds-scene"));
    if (!stage || !device || !screen || !scenes.length) return null;
    var L = {
      sections: root.dataset.sectionsLabel || "Section",
      views: root.dataset.viewsLabel || "View",
      name: root.getAttribute("aria-label") || (caption && caption.textContent) || "Product"
    };

    // Model: sections in order of first appearance, each with its views
    var model = [];
    scenes.forEach(function (sc) {
      var name = sc.dataset.section || "Main";
      var sec = model.filter(function (s) { return s.name === name; })[0];
      if (!sec) { sec = { name: name, views: [], last: 0 }; model.push(sec); }
      sec.views.push({ name: sc.dataset.view || "", scene: sc });
      sc.setAttribute("aria-hidden", "true"); sc.inert = true;
    });
    var anyViews = model.some(function (s) { return s.views.length > 1 || s.views[0].name; });

    stage.dataset.device = type;
    device.classList.add("ds-device--" + type);
    device.insertAdjacentHTML("beforeend", FRAMES[type](id));
    screen.id = screen.id || id + "-screen";

    // Section control (above)
    var tabs = [], segTop = null, segBot = null;
    if (model.length > 1) {
      segTop = el("div", "ds-seg ds-seg--sections");
      segTop.setAttribute("role", "tablist");
      segTop.setAttribute("aria-label", L.sections);
      segTop.appendChild(el("span", "ds-seg__thumb")).setAttribute("aria-hidden", "true");
      model.forEach(function (s, i) {
        var b = el("button", "ds-seg__btn"); b.type = "button"; b.textContent = s.name;
        b.id = id + "-tab" + i;
        b.setAttribute("role", "tab"); b.setAttribute("aria-controls", screen.id);
        b.addEventListener("click", function () { go(i); });
        b.addEventListener("pointerenter", function () { warm(i); });
        b.addEventListener("keydown", function (e) {               // arrows move along the tabs, like a native tab list
          var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], to = e.key === "Home" ? 0 : e.key === "End" ? model.length - 1 : null;
          if (d) to = (cur.s + d + model.length) % model.length;
          if (to == null) return;
          e.preventDefault(); go(to); tabs[to].focus();
        });
        tabs.push(b); segTop.appendChild(b);
      });
      stage.insertBefore(segTop, device);
      screen.setAttribute("role", "tabpanel");
    }
    // View control (below)
    if (anyViews) {
      segBot = el("div", "ds-seg ds-seg--views");
      segBot.setAttribute("role", "group");
      segBot.setAttribute("aria-label", L.views);
      device.after(segBot);
    }
    // Buttons
    var focusBtn = el("button", "ds-btn ds-btn--focus", ICON.focus);
    focusBtn.type = "button"; focusBtn.setAttribute("aria-label", "Focus mode: " + L.name);
    stage.appendChild(focusBtn);
    var hasVideo = !!root.querySelector(".ds-scene video");
    var playBtn = null;
    if (hasVideo) { playBtn = el("button", "ds-btn ds-btn--play"); playBtn.type = "button"; stage.appendChild(playBtn); }
    var scrim = el("div", "ds-scrim"); scrim.setAttribute("aria-hidden", "true");
    stage.insertBefore(scrim, stage.firstChild);
    var closeBtn = el("button", "ds-close", ICON.close); closeBtn.type = "button"; closeBtn.setAttribute("aria-label", "Close focus mode");
    stage.appendChild(closeBtn);

    // Notch menu
    var island = el("div", "ds-island");
    island.innerHTML =
      '<div class="ds-island__shape">' +
        '<button type="button" class="ds-island__pill" aria-expanded="false" aria-controls="' + id + '-menu">' +
          '<span class="ds-island__dot" aria-hidden="true"></span><span class="ds-island__txt"><b></b> <span class="ds-island__sub"></span></span>' + ICON.chev + '</button>' +
        '<div class="ds-island__body" id="' + id + '-menu" inert>' +
          (model.length > 1 ? '<div class="ds-island__tools" role="group" aria-label="' + L.sections + '"></div>' : '') +
          '<div class="ds-island__opts" role="group" aria-label="' + L.views + '"></div>' +
        '</div>' +
      '</div>';
    stage.appendChild(island);
    var shape = island.querySelector(".ds-island__shape"), pill = island.querySelector(".ds-island__pill");
    var body = island.querySelector(".ds-island__body"), tools = island.querySelector(".ds-island__tools");
    var opts = island.querySelector(".ds-island__opts"), dot = island.querySelector(".ds-island__dot");
    var txtB = island.querySelector(".ds-island__txt b"), txtS = island.querySelector(".ds-island__sub");
    if (tools) model.forEach(function (s, i) {
      var b = el("button"); b.type = "button"; b.textContent = s.name;
      b.addEventListener("click", function () {
        go(i);
        if (!hasViews(i)) setMenu(false);
      });
      tools.appendChild(b);
    });

    /* ---- Media: load on demand, play only what's on screen ---- */
    function hydrate(sc) {
      if (!sc || sc._ds) return;
      sc._ds = 1;
      [].forEach.call(sc.querySelectorAll("[data-src],[data-srcset],[data-poster]"), function (m) {
        if (m.dataset.poster) m.poster = m.dataset.poster;
        if (m.dataset.srcset) m.srcset = m.dataset.srcset;
        if (m.dataset.src) m.src = m.dataset.src;
        if (m.tagName === "SOURCE" && m.parentNode.tagName === "VIDEO") m.parentNode._dsLoad = 1;
      });
      [].forEach.call(sc.querySelectorAll("video"), function (v) { if (v._dsLoad) v.load(); });
    }
    function warm(i) { model[i].views.forEach(function (v) { idle(function () { hydrate(v.scene); }); }); }
    function idle(fn) { if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 2000 }); else setTimeout(fn, 1); }

    var inView = false, userPaused = false, userPlay = false;
    function videosOf(sc) { return [].slice.call(sc.querySelectorAll("video")); }
    function syncVideo() {
      var sc = scene(), vids = videosOf(sc);
      var run = (inView || lifted) && !userPaused && (!mqReduce.matches || userPlay);
      scenes.forEach(function (s) { if (s !== sc) videosOf(s).forEach(function (v) { if (!v.paused) v.pause(); }); });
      vids.forEach(function (v) { v.muted = true; v.playsInline = true; if (run) { var p = v.play(); if (p) p.catch(function () {}); } else if (!v.paused) v.pause(); });
      if (playBtn) {
        playBtn.hidden = !vids.length;
        playBtn.innerHTML = run ? ICON.pause : ICON.play;
        playBtn.setAttribute("aria-label", run ? "Pause video" : "Play video");
      }
    }
    if (playBtn) playBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var playing = playBtn.getAttribute("aria-label") === "Pause video";
      userPaused = playing; userPlay = !playing;
      syncVideo();
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { inView = es[es.length - 1].isIntersecting; syncVideo(); }, { threshold: 0.35 }).observe(stage);
    } else inView = true;

    /* ---- Live UIs scale with the screen ---- */
    var native = parseFloat(root.dataset.nativeWidth) || NATIVE[type];
    if (root.dataset.nativeWidth) stage.style.setProperty("--ds-native-w", native + "px");
    if (root.dataset.nativeHeight) stage.style.setProperty("--ds-native-h", root.dataset.nativeHeight + "px");
    function scale() { screen.style.setProperty("--ds-k", screen.clientWidth / native); }
    if ("ResizeObserver" in window) new ResizeObserver(scale).observe(screen);
    scale();

    /* ---- Switching ---- */
    var cur = { s: -1, v: -1 };
    function scene() { return model[cur.s].views[cur.v].scene; }
    function hasViews(i) { return model[i].views.length > 1 || !!model[i].views[0].name; }
    function place(seg, btn, still) {
      var th = seg && seg.querySelector(".ds-seg__thumb");
      if (!th || !btn) return;
      if (still) seg.classList.add("is-still");
      th.style.width = btn.offsetWidth + "px";
      th.style.transform = "translateX(" + btn.offsetLeft + "px)";
      if (still) { void th.offsetWidth; seg.classList.remove("is-still"); }
    }
    function buildViews(i) {
      if (!segBot) return;
      var sec = model[i];
      segBot.innerHTML = '<span class="ds-seg__thumb" aria-hidden="true"></span>';
      if (!hasViews(i)) { segBot.setAttribute("data-empty", ""); return; }
      segBot.removeAttribute("data-empty");
      sec.views.forEach(function (v, k) {
        var b = el("button", "ds-seg__btn"); b.type = "button"; b.textContent = v.name;
        b.addEventListener("click", function () { go(cur.s, k); });
        segBot.appendChild(b);
      });
    }
    function placeAll(still) {
      if (segTop) place(segTop, tabs[cur.s], still);
      if (segBot && hasViews(cur.s)) place(segBot, segBot.querySelectorAll(".ds-seg__btn")[cur.v], still);
    }

    function go(s, v, quiet) {
      var sec = model[s];
      if (v == null) v = sec.last;
      v = Math.max(0, Math.min(v, sec.views.length - 1));
      if (s === cur.s && v === cur.v) return;
      var prev = cur.s >= 0 ? scene() : null, newSection = s !== cur.s;
      cur.s = s; cur.v = v; sec.last = v;
      var sc = scene();
      hydrate(sc);
      if (prev) { prev.classList.remove("is-on"); prev.setAttribute("aria-hidden", "true"); prev.inert = true; }
      sc.classList.add("is-on"); sc.removeAttribute("aria-hidden"); sc.inert = false;
      if (mqReduce.matches || quiet) { sc.style.transition = "none"; void sc.offsetWidth; sc.style.transition = ""; }

      tabs.forEach(function (t, i) { t.setAttribute("aria-selected", String(i === s)); t.tabIndex = i === s ? 0 : -1; });
      if (tabs.length) screen.setAttribute("aria-labelledby", tabs[s].id);
      if (newSection) buildViews(s);
      if (segBot) [].forEach.call(segBot.querySelectorAll(".ds-seg__btn"), function (b, k) { b.setAttribute("aria-pressed", String(k === v)); });
      if (segTop) place(segTop, tabs[s], quiet);
      if (segBot && hasViews(s)) place(segBot, segBot.querySelectorAll(".ds-seg__btn")[v], quiet || newSection);   // a new row of views starts with its thumb in place

      device.classList.toggle("is-zoomable", !sc.hasAttribute("data-interactive"));
      var line = sc.dataset.caption;
      if (caption && line && !quiet) caption.textContent = line;
      warm(s);
      syncVideo();
      syncIsland();
      root.dispatchEvent(new CustomEvent("ds:change", { detail: { section: sec.name, view: sec.views[v].name, index: [s, v] } }));
    }

    /* ---- Thumbnails (notch dot and menu tiles) ----
       data-thumb on the scene, else its image or video poster, else a live
       clone of the scene scaled down (only for plain HTML, never iframes). */
    function thumbInto(box, sc) {
      box.style.backgroundImage = ""; box.textContent = "";
      var src = sc.dataset.thumb, img = sc.querySelector("img"), vid = sc.querySelector("video");
      if (!src && img) src = img.currentSrc || img.getAttribute("src") || img.dataset.src;
      if (!src && vid) src = vid.getAttribute("poster") || vid.dataset.poster;
      if (src) { box.style.backgroundImage = 'url("' + src + '")'; return; }
      if (vid || sc.querySelector("iframe")) return;
      var mini = el("div", "ds-mini"), clone = sc.cloneNode(true);
      clone.classList.add("is-on"); clone.removeAttribute("aria-hidden");
      [].forEach.call(clone.querySelectorAll("[id]"), function (x) { x.removeAttribute("id"); });
      mini.setAttribute("aria-hidden", "true"); mini.inert = true;
      mini.appendChild(clone); box.appendChild(mini);
      requestAnimationFrame(function () {
        // render the scene at the screen's size, then shrink it to cover the box, top-centre
        var w = box.clientWidth || 32, h = box.clientHeight || 32;
        var sw = screen.clientWidth || native, sh = screen.clientHeight || native, k = Math.max(w / sw, h / sh);
        mini.style.width = sw + "px"; mini.style.height = sh + "px";
        mini.style.transformOrigin = "0 0";
        mini.style.transform = "translateX(" + (w - sw * k) / 2 + "px) scale(" + k + ")";
        mini.style.setProperty("--ds-k", sw / native);
      });
    }

    /* ---- Notch menu ---- */
    var menuOpen = false, byKey = false;
    function syncIsland() {
      var sec = model[cur.s], v = sec.views[cur.v];
      txtB.textContent = model.length > 1 ? sec.name : (v.name || sec.name);
      txtS.textContent = model.length > 1 ? v.name : "";
      pill.setAttribute("aria-label", (txtB.textContent + " " + txtS.textContent).trim() + ", change " + (anyViews ? L.sections.toLowerCase() + " or " + L.views.toLowerCase() : L.sections.toLowerCase()));
      if (lifted) thumbInto(dot, scene());
      if (menuOpen) renderMenu();
      else if (lifted) sizeIsland(false);
    }
    function renderMenu() {
      if (tools) [].forEach.call(tools.children, function (b, i) { b.setAttribute("aria-pressed", String(i === cur.s)); });
      var sec = model[cur.s];
      opts.innerHTML = "";
      if (!hasViews(cur.s)) {
        var p = el("p", "ds-island__note"); p.textContent = scene().dataset.caption || sec.name;
        opts.appendChild(p); opts.style.setProperty("--n", 1); opts.style.setProperty("--c", 1);
      } else {
        opts.style.setProperty("--n", Math.min(4, sec.views.length));
        opts.style.setProperty("--c", Math.max(3, Math.min(4, sec.views.length)));
        sec.views.forEach(function (v, k) {
          var b = el("button", "ds-island__opt", '<span class="ds-thumb" aria-hidden="true"></span><span></span>');
          b.type = "button"; b.lastChild.textContent = v.name;
          b.setAttribute("aria-pressed", String(k === cur.v));
          b.addEventListener("click", function () { go(cur.s, k); setMenu(false); });
          opts.appendChild(b);
          hydrate(v.scene);
          thumbInto(b.firstChild, v.scene);
        });
      }
      requestAnimationFrame(function () { sizeIsland(menuOpen); });
    }
    function sizeIsland(open) {
      if (open) { shape.style.setProperty("--w", body.offsetWidth + "px"); shape.style.setProperty("--h", body.offsetHeight + "px"); }
      else { shape.style.setProperty("--w", Math.ceil(pill.offsetWidth) + "px"); shape.style.setProperty("--h", "44px"); }
    }
    function setMenu(open) {
      if (open === menuOpen) return;
      menuOpen = open;
      island.classList.toggle("is-menu", open);
      pill.setAttribute("aria-expanded", String(open));
      body.inert = !open;
      if (open) renderMenu(); else sizeIsland(false);
      if (!byKey) return;
      requestAnimationFrame(function () {
        if (open) { var on = opts.querySelector('[aria-pressed="true"]') || (tools && tools.querySelector('[aria-pressed="true"]')); if (on) on.focus({ preventScroll: true }); }
        else pill.focus({ preventScroll: true });
      });
    }
    pill.addEventListener("click", function (e) { byKey = e.detail === 0; setMenu(true); });   // focus moves in only when opened from the keyboard
    island.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") byKey = true;
      // arrows move between the buttons of a row
      var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      var row = e.target.parentNode;
      if (!d || !menuOpen || (row !== tools && row !== opts)) return;
      var bs = [].slice.call(row.querySelectorAll("button")), i = bs.indexOf(e.target);
      e.preventDefault(); bs[(i + d + bs.length) % bs.length].focus();
    });

    /* ---- Focus mode ---- */
    var lifted = false, focused = false, anim = null, islandAnim = null, ph = null, lastFocus = null;
    function flipFrom(from, dur) {
      var to = device.getBoundingClientRect();
      if (mqReduce.matches || !device.animate) {
        anim = device.animate ? device.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease" }) : null;
        return anim;
      }
      var k = from.width / to.width;
      anim = device.animate(
        [{ transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(" + k + ")" }, { transform: "none" }],
        { duration: dur, easing: EASE });
      return anim;
    }
    // The notch grows out of the section control: it starts on the control's rect and settles at the top
    function morphIsland(fromRect, reverse) {
      if (islandAnim) { islandAnim.cancel(); islandAnim = null; }
      if (!fromRect || mqReduce.matches || !island.animate) return;
      var to = shape.getBoundingClientRect();
      if (!to.width) return;
      var t = "translate(" + ((fromRect.left + fromRect.width / 2) - (to.left + to.width / 2)) + "px," + ((fromRect.top + fromRect.height / 2) - (to.top + to.height / 2)) + "px) " +
              "translateX(-50%) scale(" + (fromRect.width / to.width) + "," + (fromRect.height / to.height) + ")";
      var frames = [{ transform: t, opacity: 0 }, { opacity: 1, offset: .35 }, { transform: "translateX(-50%)", opacity: 1 }];
      if (reverse) frames = [{ transform: "translateX(-50%)", opacity: 1 }, { opacity: 1, offset: .65 }, { transform: t, opacity: 0 }];
      islandAnim = island.animate(frames, { duration: reverse ? 380 : 500, easing: EASE, fill: reverse ? "forwards" : "none" });
      if (!reverse) pill.animate([{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }], { duration: 500, easing: "ease" });
    }
    function lock(on) {
      var de = document.documentElement;
      if (on) { de.classList.toggle("ds-lock--gutter", innerWidth > de.clientWidth); de.classList.add("ds-lock"); }
      else de.classList.remove("ds-lock", "ds-lock--gutter");
    }
    function dialog(on) {
      if (on) { stage.setAttribute("role", "dialog"); stage.setAttribute("aria-modal", "true"); stage.setAttribute("aria-label", L.name + ", focus mode"); }
      else { stage.removeAttribute("role"); stage.removeAttribute("aria-modal"); stage.removeAttribute("aria-label"); }
    }

    function open() {
      if (focused) return;
      var from = device.getBoundingClientRect();
      var segRect = segTop && !lifted ? segTop.getBoundingClientRect() : null;
      if (anim) { anim.cancel(); anim = null; }
      if (islandAnim) { islandAnim.cancel(); islandAnim = null; }
      if (!lifted) {
        lastFocus = document.activeElement;
        ph = stage.cloneNode(false);
        ph.classList.add("ds-ph"); ph.removeAttribute("id"); ph.setAttribute("aria-hidden", "true");
        ph.style.height = stage.offsetHeight + "px";
        stage.after(ph);
        lock(true);
        if (hasPopover) { stage.setAttribute("popover", "manual"); stage.showPopover(); }
        stage.classList.add("is-lifted");
        lifted = true;
      }
      stage.classList.remove("is-returning");
      stage.style.top = stage.style.left = stage.style.width = stage.style.height = "";
      stage.classList.add("is-focus");
      focused = true;
      dialog(true);
      scale();
      flipFrom(from, 500);
      shape.style.transition = "none";                          // the notch takes its closed size at once
      syncIsland();
      sizeIsland(false);
      void shape.offsetWidth; shape.style.transition = "";
      void scrim.offsetWidth;                                   // let the scrim start from 0
      stage.classList.add("is-open");
      morphIsland(segRect, false);
      closeBtn.focus({ preventScroll: true });
      syncVideo();
      root.dispatchEvent(new CustomEvent("ds:focus", { detail: { open: true } }));
    }

    function close() {
      if (!focused) return;
      byKey = false; setMenu(false);
      var from = device.getBoundingClientRect();
      if (anim) { anim.cancel(); anim = null; }
      focused = false;
      stage.classList.remove("is-focus", "is-open");
      var r = ph.getBoundingClientRect();
      stage.classList.add("is-returning");
      stage.style.top = r.top + "px"; stage.style.left = r.left + "px";
      stage.style.width = r.width + "px"; stage.style.height = r.height + "px";
      scale();
      placeAll(true);
      var a = flipFrom(from, 420);
      morphIsland(segTop ? segTop.getBoundingClientRect() : null, true);
      if (a) a.onfinish = land; else land();
      root.dispatchEvent(new CustomEvent("ds:focus", { detail: { open: false } }));
    }
    function land() {
      if (focused || !lifted) return;
      if (islandAnim) { islandAnim.cancel(); islandAnim = null; }
      if (hasPopover && stage.matches(":popover-open")) stage.hidePopover();
      stage.removeAttribute("popover");
      stage.classList.remove("is-lifted", "is-returning");
      stage.style.top = stage.style.left = stage.style.width = stage.style.height = "";
      if (ph) { ph.remove(); ph = null; }
      lock(false);
      lifted = false; anim = null;
      dialog(false);
      scale(); placeAll(true);
      var f = lastFocus; lastFocus = null;
      if (f && f.focus && document.contains(f)) f.focus({ preventScroll: true });
      syncVideo();
    }

    focusBtn.addEventListener("click", function (e) { e.stopPropagation(); open(); });
    closeBtn.addEventListener("click", function (e) { e.stopPropagation(); close(); });
    // a click on the device opens; in focus, a click outside the menu folds it, then a click anywhere else closes
    // a scene marked data-interactive (a live iframe, a demo you can use) keeps its clicks
    function interactive(t) { return t.closest(".ds-device") && scene().hasAttribute("data-interactive"); }
    stage.addEventListener("click", function (e) {
      var t = e.target;
      if (!focused) {
        if (t.closest(".ds-device") && !interactive(t) && !lifted) open();
        else if (lifted) open();                                // caught on its way home: turn around
        return;
      }
      if (t.closest(".ds-island")) return;
      if (menuOpen) { byKey = false; setMenu(false); return; }
      if (t.closest(".ds-btn") || interactive(t)) return;
      close();
    });
    document.addEventListener("keydown", function (e) {
      if (!focused) return;
      if (e.key === "Escape") {
        e.preventDefault(); e.stopImmediatePropagation();
        if (menuOpen) { byKey = true; setMenu(false); } else close();
        return;
      }
      if (e.key !== "Tab") return;
      // focus stays inside the lifted stage: close button, notch menu, and anything interactive on screen
      var stops = [].filter.call(stage.querySelectorAll("button, [href], input, select, textarea, iframe, [tabindex]:not([tabindex='-1'])"), function (x) {
        return !x.closest("[inert]") && !x.disabled && visible(x) && !x.closest(".ds-seg");
      });
      if (!stops.length) return;
      var i = stops.indexOf(document.activeElement);
      if (i === -1 || (e.shiftKey && i === 0) || (!e.shiftKey && i === stops.length - 1)) {
        e.preventDefault();
        stops[e.shiftKey ? (i <= 0 ? stops.length - 1 : i - 1) : (i === stops.length - 1 ? 0 : i + 1)].focus();
      }
    }, true);

    // Layout: thumbs follow text width (fonts, resize); the menu re-measures
    function relayout() { placeAll(true); if (menuOpen) sizeIsland(true); else if (lifted) sizeIsland(false); }
    addEventListener("resize", relayout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
    mqReduce.addEventListener && mqReduce.addEventListener("change", syncVideo);

    // Start on the scene marked .is-on, else the first
    var start = scenes.filter(function (s) { return s.classList.contains("is-on"); })[0] || scenes[0];
    start.classList.remove("is-on");
    model.some(function (s, i) { return s.views.some(function (v, k) { if (v.scene === start) { go(i, k, true); return true; } }); });

    var api = {
      root: root,
      go: function (section, view) {
        var s = typeof section === "number" ? section : model.map(function (m) { return m.name; }).indexOf(section);
        if (s < 0) return;
        var v = typeof view === "number" ? view : view == null ? null : model[s].views.map(function (x) { return x.name; }).indexOf(view);
        go(s, v === -1 ? 0 : v);
      },
      open: open, close: close,
      openMenu: function () { if (focused) setMenu(true); },
      closeMenu: function () { setMenu(false); },
      get state() { return { section: model[cur.s].name, view: model[cur.s].views[cur.v].name, focused: focused, menu: menuOpen }; }
    };
    root._ds = api;
    return api;
  }

  function initAll(scope) { return [].map.call((scope || document).querySelectorAll(".ds"), init); }
  window.DeviceShowcase = { init: init, initAll: initAll };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { initAll(); });
  else initAll();
})();
