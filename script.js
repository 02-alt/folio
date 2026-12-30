/* ============================================================
   Renders the project list (as links), scroll reveal, the signature draw,
   and the feed→case shared-element morph.
   ============================================================ */

// Real project screenshot (extracted from the site's webarchive).
function projectImage(p) {
  const dark = p.imageDark ? ` data-dark="${p.imageDark}"` : "";
  // width/height reserve the 16:9 box before the file loads, so the feed's layout
  // (and the card the Back morph lands on) is stable from the first frame.
  return `<img src="${p.image}"${dark} alt="${p.name}: ${p.tagline}" width="1024" height="576" loading="lazy" />`;
}

// ---- Build the project list ----
// Each card is a real link to its case-study page: keyboard-operable for free,
// works without JS, and supports ⌘/middle-click to open in a new tab.
const list = document.getElementById("projects");
const COPY_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8"/></svg>';

// A tool's card image: its demo on a dark stage, in a device, with the glass tabs
// naming what plays (the tool page's own presentation, in miniature).
function toolStage(p) {
  const d = p.demo, first = d.items[0];
  const tabs = d.items.map((it, i) => `<span${i ? "" : ' class="on"'}>${it.label}</span>`).join("");
  const screen = d.device === "iphone"
    ? `<video muted playsinline preload="none" poster="${first.poster}" aria-hidden="true"></video>`
    : d.items.map((it, i) => `<img src="${it.src}" alt="" ${i ? 'loading="lazy" ' : ""}decoding="async"${i ? "" : ' class="on"'} />`).join("");
  const frame = d.device === "iphone" ? "images/bezel-iphone16.webp?v=2" : "images/bezel-mbp14.webp?v=2";
  return `<div class="project__image tool-stage tool-stage--${d.device}" role="img" aria-label="${p.name}: ${p.tagline}">
      <div class="tool-tabs" aria-hidden="true">${tabs}</div>
      <div class="tool-dev"><div class="tool-dev__screen">${screen}</div><img class="tool-dev__frame" src="${frame}" alt="" /></div>
    </div>`;
}

// ---- Build the project list ----
// Each card is a real link to its case-study page: keyboard-operable for free,
// works without JS, and supports ⌘/middle-click to open in a new tab.
// A tool's "Copy prompt" capsule sits beside its link (a button can't live inside one).
list.innerHTML = window.PROJECTS.map((p) => {
  const card = `
  <a class="project" data-id="${p.id}" href="${p.page}">
    <div class="project__head">
      <h2 class="project__name">${p.name}</h2>
      ${p.page ? `<span class="project__badge">${p.badge || "Case study"}</span>` : ""}
    </div>
    <div class="project__year">${p.year}</div>
    <div class="project__tagline">${p.tagline}</div>
    <p class="project__desc">${p.description}</p>
    ${p.tool ? toolStage(p) : p.image ? `<div class="project__image">${projectImage(p)}</div>` : ""}
  </a>`;
  if (!p.tool) return card;
  return `<div class="tool-card" data-id="${p.id}">${card}
    <button type="button" class="tool-copy">${COPY_ICON}<span class="tool-copy__label">Copy prompt</span><kbd class="tool-copy__key" aria-hidden="true">⌘C</kbd></button>
  </div>`;
}).join("");

// Navigate to a case-study page, passing the card image's on-screen rect in the
// URL. The destination page (case.js) uses it to morph its hero in from exactly
// where the card was — a shared-element transition that works in every browser.
function navigateWithTransition(p) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = document.querySelector('.project[data-id="' + p.id + '"] .project__image');
  if (reduce || !el) { window.location.href = p.page; return; }
  const r = el.getBoundingClientRect();
  const rect = [r.left, r.top, r.width, r.height].map(Math.round).join(",");
  window.location.href = p.page + "#m=" + rect;
}

function openProject(id) {
  const p = window.PROJECTS.find((x) => x.id === id);
  if (p && p.page) navigateWithTransition(p);
}

// Intercept primary clicks to run the shared-element morph; let modified or
// middle clicks fall through so the link opens in a new tab as usual.
list.addEventListener("click", (e) => {
  const card = e.target.closest(".project");
  if (!card) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  openProject(card.dataset.id);
});

// ---- Live preview: hovering a card with a `preview` (data.js) brings it to
// life, with a capsule naming what's shown and a bar per item.
//   clips:  real recordings play inside the phone of the card image (6s each)
//   stills: the app's key screens replace the card image in turn
// Pointer devices only; off for reduced motion and Save-Data. Leaving pauses
// it; coming back resumes where it stopped.
(function () {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (navigator.connection && navigator.connection.saveData) return;

  function capsule(box, pv, items, seg) {
    const cap = document.createElement("div");
    cap.className = "preview__cap";
    cap.setAttribute("aria-hidden", "true");
    cap.style.setProperty("--seg", seg + "ms");
    cap.innerHTML = '<span></span><span class="preview__clip"></span><span class="preview__bars">' + items.map(() => "<i></i>").join("") + "</span>";
    cap.firstChild.textContent = pv.name;
    box.appendChild(cap);
    const label = cap.querySelector(".preview__clip"), bars = [...cap.querySelectorAll(".preview__bars i")];
    return function mark(i) {                       // name item i, fill the bars up to it
      label.textContent = items[i].label;
      bars.forEach((b, j) => { b.className = j < i ? "done" : ""; });
      void bars[i].offsetWidth;                     // restart the fill
      bars[i].className = "cur";
    };
  }

  // Recordings inside the phone screen (pv.screen = its box, % of the image)
  function clips(card, box, pv) {
    const SEG = 6000;
    let screen, video, mark, i = 0, on = false, wait = 0, timer = 0, startT = 0, left = SEG;
    function build() {
      screen = document.createElement("div");
      screen.className = "preview";
      const [l, t, w, h] = pv.screen;
      Object.assign(screen.style, { left: l + "%", top: t + "%", width: w + "%", height: h + "%" });
      video = document.createElement("video");
      video.muted = true; video.playsInline = true; video.preload = "auto";
      video.setAttribute("aria-hidden", "true");
      screen.appendChild(video);
      box.appendChild(screen);
      mark = capsule(box, pv, pv.clips, SEG);
      video.addEventListener("playing", () => { if (on) { box.classList.add("is-previewing"); screen.classList.remove("is-switching"); } });
      load(0);
    }
    function load(k) {
      i = k;
      const c = pv.clips[i];
      const v = pv.v ? "?v=" + pv.v : "";   // cache-buster, bumped when the clips are re-recorded
      video.innerHTML = '<source src="' + c.src + '.hevc.mp4' + v + '" type=\'video/mp4; codecs="hvc1"\'><source src="' + c.src + '.mp4' + v + '" type="video/mp4">';
      video.load();
      mark(i);
      left = SEG;
    }
    function run() { clearTimeout(timer); startT = performance.now(); timer = setTimeout(next, left); }
    function next() {
      screen.classList.add("is-switching");
      setTimeout(() => { load((i + 1) % pv.clips.length); if (on) video.play().then(run, () => {}); }, 150);
    }
    return {
      start() { on = true; if (!video) build(); video.play().then(run, () => {}); },
      stop() {
        on = false;
        if (!video) return;
        if (!video.paused) { video.pause(); clearTimeout(timer); left = Math.max(400, left - (performance.now() - startT)); }
        box.classList.remove("is-previewing");
      },
    };
  }

  // Key screens over the card, one after another. With `overlay`, each image is
  // the card's own size and only repaints the phone (an item without `src` is
  // the card image itself), so the mockup stays and just its screen changes.
  function stills(card, box, pv) {
    const STEP = 2400;
    let layer, imgs, mark, i = 0, on = false, timer = 0;
    function build() {
      layer = document.createElement("div");
      layer.className = "preview-stills" + (pv.overlay ? " is-overlay" : "");
      imgs = pv.stills.map((s) => {
        if (!s.src) return null;
        const im = new Image();
        im.alt = ""; im.decoding = "async"; im.src = s.src;
        layer.appendChild(im);
        return im;
      });
      box.appendChild(layer);
      mark = capsule(box, pv, pv.stills, STEP);
    }
    function show(k) {
      i = k;
      imgs.forEach((im, j) => { if (im) im.classList.toggle("on", j === k); });
      mark(k);
      clearTimeout(timer);
      timer = setTimeout(() => show((i + 1) % imgs.length), STEP);
    }
    return {
      start() {
        on = true;
        if (!layer) build();
        const first = imgs[i];
        (first && first.decode ? first.decode() : Promise.resolve()).catch(() => {}).then(() => {
          if (!on) return;
          box.classList.add("is-previewing");
          show(i);                                  // resume on the screen it stopped at
        });
      },
      stop() { on = false; clearTimeout(timer); box.classList.remove("is-previewing"); },
    };
  }

  window.PROJECTS.forEach((p) => {
    const pv = p.preview;
    const card = pv && list.querySelector('.project[data-id="' + p.id + '"]');
    const box = card && card.querySelector(".project__image");
    if (!box) return;
    const player = pv.clips ? clips(card, box, pv) : stills(card, box, pv);
    let wait = 0;
    const stop = () => { clearTimeout(wait); player.stop(); };
    card.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      clearTimeout(wait);
      wait = setTimeout(player.start, 300);         // a beat, so passing over a card doesn't start it
    });
    card.addEventListener("pointerleave", stop);
    document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
    addEventListener("pagehide", stop);
  });
})();

// ---- Tools: the demo plays while the card is on screen, cycling through its
// items with the glass tabs following; "Copy prompt" (or ⌘C over the card)
// copies the install prompt. Reduced motion and Save-Data keep the first frame.
(function () {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator.connection && navigator.connection.saveData);
  window.PROJECTS.filter((p) => p.tool).forEach((p) => {
    const wrap = list.querySelector('.tool-card[data-id="' + p.id + '"]');
    if (!wrap) return;
    const btn = wrap.querySelector(".tool-copy"), label = btn.querySelector(".tool-copy__label");
    const copy = () => {
      const done = () => {
        btn.classList.add("is-done"); label.textContent = "Copied";
        clearTimeout(btn._t);
        btn._t = setTimeout(() => { btn.classList.remove("is-done"); label.textContent = "Copy prompt"; }, 1600);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(p.prompt).then(done, () => {});
    };
    btn.addEventListener("click", copy);
    let over = false;
    wrap.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") over = true; });
    wrap.addEventListener("pointerleave", () => { over = false; });
    document.addEventListener("keydown", (e) => {
      if (!over || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "c" || String(getSelection())) return;
      e.preventDefault(); copy();
    });

    const d = p.demo, stage = wrap.querySelector(".tool-stage");
    if (still) { const v = stage.querySelector("video"); if (v && d.still) v.poster = d.still; return; }
    const tabs = [...stage.querySelectorAll(".tool-tabs span")];
    let i = 0, on = false, timer = 0;
    const mark = (k) => tabs.forEach((t, j) => t.classList.toggle("on", j === k));
    let play, pause;
    if (d.device === "iphone") {
      const video = stage.querySelector("video"), v = d.v ? "?v=" + d.v : "";
      const load = (k) => {
        i = k; mark(k);
        const it = d.items[k];
        video.poster = it.poster;
        video.innerHTML = `<source src="${it.src}.hevc.mp4${v}" type='video/mp4; codecs="hvc1"'><source src="${it.src}.mp4${v}" type="video/mp4">`;
        video.load();
      };
      video.addEventListener("ended", () => { load((i + 1) % d.items.length); if (on) video.play().catch(() => {}); });
      play = () => { if (!video.currentSrc && !video.querySelector("source")) load(0); video.play().catch(() => {}); };
      pause = () => video.pause();
    } else {
      const imgs = [...stage.querySelectorAll(".tool-dev__screen img")];
      const show = (k) => { i = k; mark(k); imgs.forEach((im, j) => im.classList.toggle("on", j === k)); };
      const tick = () => { timer = setTimeout(() => { show((i + 1) % imgs.length); tick(); }, 2600); };
      play = () => { clearTimeout(timer); tick(); };
      pause = () => clearTimeout(timer);
    }
    const sync = (vis) => { const run = vis && !document.hidden; if (run === on) return; on = run; on ? play() : pause(); };
    let visible = false;
    new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; sync(visible); }, { threshold: 0.5 }).observe(stage);
    document.addEventListener("visibilitychange", () => sync(visible));
  });
})();

// ---- Entrance: one page-load sequence, no scroll reveals ----
// What's in view at load rises in top to bottom; anything below the fold is
// simply visible once scrolled to. The signature keeps its own observer (below)
// so it draws when it comes into view.
(function () {
  let i = 0;
  const vh = innerHeight;
  document.querySelectorAll(".reveal, .project").forEach((el) => {
    if (el.classList.contains("signature")) return;
    const inView = el.getBoundingClientRect().top < vh;   // also flushes the hidden state, so the rise animates
    if (inView) el.style.setProperty("--d", (i++ * 70) + "ms");
    el.classList.add("in");
    if (!inView) el.classList.add("is-static");
  });
})();

// ---- Signature: a stroke that draws itself when it scrolls into view ----
// (click it to replay). The .in class from the reveal observer triggers the CSS.
(function () {
  const sig = document.querySelector(".signature");
  const path = sig && sig.querySelector(".signature__path");
  if (!path || typeof path.getTotalLength !== "function") { if (sig) sig.classList.add("in"); return; }
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { sig.classList.add("in"); return; }
  path.style.setProperty("--len", Math.ceil(path.getTotalLength()));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { sig.classList.add("in"); io.unobserve(sig); } });
  }, { threshold: 0.12 });
  io.observe(sig);
  const replay = () => {
    sig.classList.remove("in");     // reset to hidden (no transition off .in)
    void sig.getBoundingClientRect(); // force reflow so the reset lands instantly
    sig.classList.add("in");        // draw again
  };
  sig.addEventListener("click", replay);
  // Keyboard operable (the element is role="button" tabindex="0" in the markup).
  sig.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); replay(); }
  });
})();

// ---- Theme-aware images: <img data-dark="…"> shows its dark variant in dark mode ----
function syncThemeImages() {
  const dark = document.documentElement.dataset.theme === "dark";
  document.querySelectorAll("img[data-dark]").forEach((img) => {
    if (!img.dataset.light) img.dataset.light = img.getAttribute("src");
    const want = dark ? img.dataset.dark : img.dataset.light;
    if (img.getAttribute("src") !== want) img.setAttribute("src", want);
  });
}
syncThemeImages();

// ---- Appearance toggle (light ⇄ dark), remembered across pages ----
(function () {
  const btn = document.querySelector(".theme-toggle");
  if (!btn) return;
  const root = document.documentElement;
  const sync = () => btn.setAttribute("aria-pressed", String(root.dataset.theme === "dark"));
  sync();
  btn.addEventListener("click", () => {
    const dark = root.dataset.theme !== "dark";
    if (dark) root.dataset.theme = "dark"; else delete root.dataset.theme;
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch (e) {}
    sync();
    syncThemeImages();
  });
})();
