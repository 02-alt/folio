/* Tool pages: Copy buttons ([data-copy] = the id of the element holding the text)
   and the "Get it" segmented control (Prompt / Terminal / Download). */
(function () {
  [].forEach.call(document.querySelectorAll("[data-copy]"), function (btn) {
    var src = document.getElementById(btn.dataset.copy);
    var label = btn.querySelector(".btn__label");
    var idle = label && label.textContent;
    btn.addEventListener("click", function () {
      if (!src || !navigator.clipboard) return;
      navigator.clipboard.writeText(src.textContent.trim()).then(function () {
        btn.classList.add("is-done");
        if (label) label.textContent = "Copied";
        clearTimeout(btn._t);
        btn._t = setTimeout(function () { btn.classList.remove("is-done"); if (label) label.textContent = idle; }, 1600);
      }, function () {});
    });
  });

  [].forEach.call(document.querySelectorAll(".gseg"), function (seg) {
    var tabs = [].slice.call(seg.querySelectorAll('[role="tab"]'));
    function pick(i, focus) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute("aria-selected", on);
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { pick(i); });
      t.addEventListener("keydown", function (e) {
        var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (n == null) return;
        e.preventDefault();
        pick((n + tabs.length) % tabs.length, true);
      });
    });
  });
})();
