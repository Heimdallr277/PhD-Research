/* site.js: page header, in-page navigation, tab lists. */
(function () {
  "use strict";
  var top = document.querySelector(".top"), menu = document.querySelector(".top details");
  function moved() { top.classList.toggle("moved", window.scrollY > 24); }
  window.addEventListener("scroll", moved, { passive: true }); moved();
  document.addEventListener("click", function (e) { if (menu.open && (!menu.contains(e.target) || e.target.closest(".menu a"))) menu.open = false; });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); } });

  /* tables behind figures are open in the page source and folded once scripts run */
  document.querySelectorAll("details.data").forEach(function (d) { d.open = false; });

  /* Arrow keys, Home and End move through a tab list. show(i) displays panel i. */
  window.Tabs = function (list, show) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]')), now = 0;
    function go(i, focus) {
      now = (i + tabs.length) % tabs.length;
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === now); t.tabIndex = k === now ? 0 : -1; document.getElementById(t.getAttribute("aria-controls")).hidden = k !== now; });
      if (focus) tabs[now].focus({ preventScroll: true });
      if (show) show(now, tabs[now]);
    }
    list.addEventListener("click", function (e) { var t = e.target.closest('[role="tab"]'); if (t) go(tabs.indexOf(t)); });
    list.addEventListener("keydown", function (e) {
      var k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (k) go(now + k, true); else if (e.key === "Home") go(0, true); else if (e.key === "End") go(tabs.length - 1, true); else return;
      e.preventDefault();
    });
    return { go: go, now: function () { return now; } };
  };
  var signs = document.querySelector(".signs");
  if (signs) window.Tabs(signs).go(0);

  /* mark the section being read */
  var links = Array.prototype.slice.call(document.querySelectorAll(".toc ol a"));
  if (links.length) {
    var parts = links.map(function (a) { return document.getElementById(a.hash.slice(1)); }), wait = false;
    var mark = function () {
      wait = false; var at = 0; parts.forEach(function (p, i) { if (p && p.getBoundingClientRect().top < window.innerHeight * 0.38) at = i; });
      if (window.innerHeight + window.scrollY > document.documentElement.scrollHeight - 40) at = parts.length - 1;
      links.forEach(function (a, i) { a.classList.toggle("here", i === at); if (i === at) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    };
    window.addEventListener("scroll", function () { if (!wait) { wait = true; requestAnimationFrame(mark); } }, { passive: true }); mark();
  }

  /* point at a study number to see its methods */
  var matrix = document.querySelector("[data-matrix]");
  if (matrix) {
    var pick = function (col) { matrix.classList.toggle("pick", col > 0); matrix.querySelectorAll("tbody tr").forEach(function (r) { var c = r.cells[col], on = col <= 0 || c.classList.contains("on") || c.classList.contains("some"); Array.prototype.forEach.call(r.cells, function (q) { q.classList.toggle("dim", !on); }); }); };
    matrix.querySelectorAll("thead .k").forEach(function (h) {
      ["pointerenter", "focusin"].forEach(function (e) { h.addEventListener(e, function () { pick(h.cellIndex); }); });
      ["pointerleave", "focusout"].forEach(function (e) { h.addEventListener(e, function () { pick(0); }); });
    });
  }
})();
