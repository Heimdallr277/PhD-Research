/* core.js
   Shared tools for the paintings and models: random streams, colors, painted
   touches for the home page, crisp marks for the study pages, controls, and
   animation that rests when nobody is looking. Exposes window.Art. */
(function () {
  "use strict";
  var base = (document.currentScript.src || "").replace(/js\/core\.js.*$/, "img/");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* A seeded random stream. The same seed always gives the same numbers. */
  function rng(seed) {
    var s = (seed >>> 0) || 1;
    function r() { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
    r.int = function (n) { return Math.floor(r() * n); };
    r.normal = function (m, sd) { return m + sd * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r()); };
    r.shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = r.int(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
    return r;
  }
  /* Watts-Strogatz small world: a ring of neighbors with some ties rewired. */
  function smallWorld(n, k, p, r) {
    var set = [], i, j; for (i = 0; i < n; i++) set.push({});
    for (j = 1; j <= k / 2; j++) for (i = 0; i < n; i++) {
      var b = (i + j) % n;
      if (r() < p) { var g = 0; do { b = r.int(n); } while ((b === i || set[i][b]) && g++ < 50); }
      if (b !== i) { set[i][b] = 1; set[b][i] = 1; }
    }
    return set.map(function (o) { return Object.keys(o).map(Number); });
  }

  /* ---- color */
  function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function css(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + (a === undefined ? 1 : a) + ")"; }
  var STOPS = ["#7187ba", "#b1bfde", "#e9e9ec", "#f1e8bd", "#e0cd83"].map(hex);
  /* opinion 0 (against, blue) to 1 (in favor, gold) */
  function ramp(v) { v = Math.max(0, Math.min(0.9999, v)) * 4; var i = Math.floor(v); return mix(STOPS[i], STOPS[i + 1], v - i); }
  /* The colors of the figures: water, late sun, pond, sky and lilac, as they lie beside each
     other in the paintings. Every hue has a mark, an ink for text, a soft step for large fills and a
     pale step for ranges. Blue has two marks: primaryMark for discs and lines, primary for larger shapes.
     Lavender is the reference or a no, blue the change under study or a yes, and gold only draws
     attention. Name marks in words as well as color. */
  var C = { ink: "#2a3450", ink2: "#56627c", rule: "#ccd2e1", hair: "#dee3ec", axis: "#abb5ca", paper: "#f7f8fb", mist: "#ecf0f6", veil: "#e1e6f0",
    reference: "#8b83a6", referenceInk: "#5f5977", referenceSoft: "#c4bed5", referencePale: "#dfddea", gold: "#c6b56c", goldInk: "#746432", goldSoft: "#e7da98", goldPale: "#f2ecd0", primaryMark: "#517fb1", primary: "#759ec9", primaryInk: "#3e5f87", primarySoft: "#9fbfe0", primaryPale: "#dcebf7",
    ice: "#84b6ca", iceInk: "#416c82", iceSoft: "#b9dbe5", icePale: "#dcebf3", rose: "#738ba2", roseInk: "#496980", roseSoft: "#b5cddb", rosePale: "#e0ebf1", grey: "#9ca5b8", greyInk: "#5d6477", greySoft: "#c3cbdf", greyPale: "#dde1e8" };

  /* ---- images */
  var images = {};
  function image(name, then) {
    var q = images[name];
    if (!q) { q = images[name] = { img: new Image(), wait: [] }; q.img.onload = function () { q.ready = true; q.wait.forEach(function (f) { f(q.img); }); q.wait = []; }; q.img.src = base + name; }
    if (then) { if (q.ready) then(q.img); else q.wait.push(then); }
    return q.ready ? q.img : null;
  }

  /* ---- painted touches: a shape is tinted, then its lights and darks go on top */
  var CELL = 96, tints = {}, count = 0;
  function touch(ctx, x, y, r, color, variant, angle) {
    var sheet = image("touches.webp"), v = variant || 0, q = Math.round(color[0] / 6) + "," + Math.round(color[1] / 6) + "," + Math.round(color[2] / 6) + "/" + v, t = tints[q];
    if (!sheet) { ctx.fillStyle = css(color); ctx.beginPath(); ctx.arc(x, y, r * 0.85, 0, 7); ctx.fill(); return; }
    if (!t) {
      if (++count > 700) { tints = {}; count = 0; }
      t = tints[q] = document.createElement("canvas"); t.width = t.height = CELL; var g = t.getContext("2d");
      g.drawImage(sheet, v * CELL, 0, CELL, CELL, 0, 0, CELL, CELL); g.globalCompositeOperation = "source-in"; g.fillStyle = css(color); g.fillRect(0, 0, CELL, CELL);
      g.globalCompositeOperation = "source-atop"; g.drawImage(sheet, v * CELL, CELL, CELL, CELL, 0, 0, CELL, CELL); g.drawImage(sheet, v * CELL, 2 * CELL, CELL, CELL, 0, 0, CELL, CELL);
    }
    var d = r * 2.75;
    if (angle) { ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.drawImage(t, -d / 2, -d / 2, d, d); ctx.restore(); } else ctx.drawImage(t, x - d / 2, y - d / 2, d, d);
  }
  function stroke(ctx, x, y, len, color, variant, angle, flat) {
    var sheet = image("touches.webp");
    if (!sheet) { ctx.fillStyle = css(color); ctx.fillRect(x - len / 2, y - len * 0.13, len, len * 0.26); return; }
    ctx.save(); ctx.translate(x, y); if (angle) ctx.rotate(angle); ctx.scale(1, flat || 1); touch(ctx, 0, 0, len / 1.95, color, 6 + (variant || 0) % 4); ctx.restore();
  }

  /* ---- crisp marks for the scientific figures */
  function disc(g, x, y, r, fill, line, w) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w || 1.5; g.stroke(); } }
  function box(g, x, y, w, h, r, fill, line, lw) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw || 1.5; g.stroke(); } }
  /* Data marks have mathematically smooth edges. The painted sprites belong to scenery. */
  function node(g, x, y, r, color) { disc(g, x, y, r, typeof color === "string" ? color : css(color)); }

  /* ---- canvas and time */
  function fit(canvas, w, h, most) {
    var d = Math.min(most || 2, window.devicePixelRatio || 1); canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); canvas.style.height = h + "px";
    var g = canvas.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); return g;
  }
  function font(size, weight, serif, italic) { return (italic ? "italic " : "") + (weight || 400) + " " + size + "px " + (serif ? "Lora, Georgia, serif" : "'DM Sans', system-ui, sans-serif"); }
  /* text on a canvas, with an edge of paper that keeps it readable over lines */
  function text(g, t, x, y, o) {
    o = o || {}; g.font = font(o.size || 15, o.weight || (o.serif ? 700 : 540), o.serif, o.italic); g.textAlign = o.align || "left"; g.textBaseline = o.base || "alphabetic"; g.lineJoin = "round";
    if (o.halo !== 0) { g.strokeStyle = o.halo || C.paper; g.lineWidth = 5; g.strokeText(t, x, y); } g.fillStyle = o.fill || C.ink; g.fillText(t, x, y); g.textBaseline = "alphabetic"; return g.measureText(t).width;
  }
  /* Call draw(time, step) about 30 times a second, only while el is on screen. */
  function loop(el, draw) {
    var on = false, id = 0, last = 0;
    function tick(t) { id = 0; if (!on) return; if (t - last > 30) { var dt = Math.min(0.1, (t - last) / 1000); last = t; draw(t / 1000, dt); } id = requestAnimationFrame(tick); }
    function set(v) { on = v && !document.hidden; if (on && !id) id = requestAnimationFrame(tick); }
    var seen = false;
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; set(seen); }, { rootMargin: "60px" }).observe(el);
    document.addEventListener("visibilitychange", function () { set(seen); });
  }
  function whenSeen(el, then, margin) {
    var o = new IntersectionObserver(function (e) { if (e.some(function (q) { return q.isIntersecting; })) { o.disconnect(); then(); } }, { rootMargin: margin || "0px 0px -12% 0px" });
    o.observe(el);
  }
  /* Call then() after the width changes, and once when the typefaces arrive after the first drawing. */
  function onResize(then) { var w = window.innerWidth, t, F = "500 16px 'DM Sans'"; if (document.fonts && !document.fonts.check(F)) document.fonts.load(F).then(then); window.addEventListener("resize", function () { if (window.innerWidth === w) return; w = window.innerWidth; clearTimeout(t); t = setTimeout(then, 150); }); }
  function ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function mean(a) { var s = 0, i; for (i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0; }

  /* ---- controls shared by the models */
  function choice(name, legend, options, chosen, cls) {
    return "<fieldset><legend>" + legend + '</legend><div class="choice' + (cls ? " " + cls : "") + '">' + options.map(function (o, i) {
      return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + ((chosen === undefined ? i === 0 : o[0] === chosen) ? " checked" : "") + "><span>" + o[1] + "</span></label>"; }).join("") + "</div></fieldset>";
  }
  function range(id, label, min, max, step, value, ends) { return '<div class="range"><label for="' + id + '">' + label + '<output for="' + id + '"></output></label><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '">' + (ends ? '<p class="ends" aria-hidden="true"><span>' + ends[0] + "</span><span>" + ends[1] + "</span></p>" : "") + "</div>"; }
  function track(el) { el.style.setProperty("--at", (el.value - el.min) / (el.max - el.min) * 100 + "%"); }
  function tracks(host) { host.querySelectorAll('input[type="range"]').forEach(function (e) { track(e); e.addEventListener("input", function () { track(e); }); }); }
  var ICON = { play: '<path d="M4.5 2.6v10.8c0 .5.5.8.9.5l8-5.4c.4-.2.4-.8 0-1l-8-5.4c-.4-.3-.9 0-.9.5z" fill="currentColor"/>', again: '<path d="M13 8a5 5 0 1 1-1.6-3.7M12.8 1.8v3h-3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>', keep: '<path d="M8 3.2v9.6M3.2 8h9.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>', pause: "M4.6 2.6h2.2v10.8H4.6zM9.2 2.6h2.2v10.8H9.2z" };
  function button(name, label, kind, icon) {
    return '<button type="button" class="btn' + (kind ? " btn-" + kind : "") + '" data-do="' + name + '">' + (icon ? '<svg viewBox="0 0 16 16" aria-hidden="true">' + ICON[icon] + "</svg>" : "") + "<span>" + label + "</span></button>";
  }
  /* new text on a button; the play icon turns into a pause sign and back */
  function relabel(span, text) { span.textContent = text; var i = span.parentNode.querySelector("path"); if (i) i.setAttribute("d", text === "Pause" ? ICON.pause : ICON.play.match(/d="([^"]+)"/)[1]); }
  /* Play button, timeline and actions in one bar. actions are finished buttons. */
  function transport(play, label, max, actions) {
    return '<div class="transport">' + button("play", play, "play", "play") + '<div class="scrub"><div class="rail"><input type="range" min="0" max="' + max + '" step="1" value="0" aria-label="' + label + '" data-scrub></div><output></output></div><div class="acts">' + actions.join("") + "</div></div>";
  }
  /* The timeline shows where a run is, and moves it. go(value) is called when a visitor moves it. */
  function Timeline(host, go) {
    var el = host.querySelector("[data-scrub]"), out = host.querySelector(".scrub output"), rail = host.querySelector(".rail");
    el.addEventListener("input", function (e) { e.stopPropagation(); track(el); go(+el.value); });
    el.addEventListener("change", function (e) { e.stopPropagation(); });
    return {
      set: function (v, text) { el.value = v; track(el); out.textContent = text; el.setAttribute("aria-valuetext", text); },
      max: function (m) { el.max = m; track(el); },
      flags: function (at, title) { rail.querySelectorAll(".flag").forEach(function (f) { f.remove(); }); at.forEach(function (v) { var f = document.createElement("span"); f.className = "flag"; f.title = title; f.style.left = "calc(" + v / el.max + " * (100% - 1.2rem) + 0.6rem)"; rail.appendChild(f); }); }
    };
  }
  /* The key of a figure. Every sample is drawn like the mark it explains: [kind, color, text]. */
  function key(items) {
    return '<ul class="keyline">' + items.map(function (q) {
      var c = q[1], w = 20, d = { dot: '<circle cx="10" cy="9" r="6.6" fill="' + c + '"/>', ring: '<circle cx="10" cy="9" r="5.6" fill="#f7f8fb" stroke="' + c + '" stroke-width="2.2"/>', halo: '<circle cx="10" cy="9" r="4.4" fill="' + C.greySoft + '"/><circle cx="10" cy="9" r="7.6" fill="none" stroke="' + c + '" stroke-width="1.5"/>',
        bloom: '<circle cx="10" cy="9" r="7" fill="' + c + '"/><circle cx="10" cy="9" r="2" fill="#6b5540"/>',
        cell: '<rect x="2" y="2" width="16" height="14" rx="4.5" fill="' + c + '"/>', under: '<rect x="3.5" y="1" width="13" height="11" rx="4" fill="' + C.referencePale + '"/><path d="M3.5 15.4h13" stroke="' + c + '" stroke-width="3" stroke-linecap="round"/>', frame: '<rect x="2.5" y="2.5" width="15" height="13" rx="4.5" fill="none" stroke="' + c + '" stroke-width="2"/>',
        news: '<path d="M4 4h12l-6 10z" fill="' + c + '"/>', roof: '<path d="M3 11V8.6h14V16q0 1-1 1H4q-1 0-1-1z" fill="#f1ebdf"/><path d="M1.6 9.4L4 3.2q.3-.7 1.1-.7h9.8q.8 0 1.1.7l2.4 6.2q.3 1-.7 1H2.3q-1 0-.7-1z" fill="' + c + '"/>' }[q[0]];
      if (q[0] === "line") { w = 28; d = '<path d="M2 9h24" stroke="' + c + '" stroke-width="3.4" stroke-linecap="round"/>'; }
      if (q[0] === "thin") { w = 28; d = '<path d="M2 9h24" stroke="' + c + '" stroke-width="1.8" stroke-linecap="round"/>'; }
      if (q[0] === "dash") { w = 30; d = '<path d="M1 9h28" stroke="' + c + '" stroke-width="1.8" stroke-dasharray="5 4"/>'; }
      if (q[0] === "range") { w = 36; d = '<rect x="1" y="3.5" width="34" height="11" rx="5.5" fill="' + c + '"/>'; }
      if (q[0] === "whisker") { w = 36; d = '<path d="M2 9h32M2 4.5v9M34 4.5v9" stroke="' + c + '" stroke-width="2.2" fill="none"/>'; }
      if (q[0] === "curve") { w = 34; d = '<path d="M2 14Q17 1 32 14" stroke="' + c + '" stroke-width="1.8" fill="none" stroke-linecap="round"/>'; }
      if (q[0] === "far") { w = 34; d = '<path d="M2 14Q17 1 32 14" stroke="' + c + '" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-dasharray="1 5"/>'; }
      if (q[0] === "grow") { w = 52; d = [[3, 1.8], [12, 3], [25, 4.4], [42, 5.8]].map(function (z) { return '<circle cx="' + z[0] + '" cy="9" r="' + z[1] + '" fill="' + c + '"/>'; }).join(""); }
      if (q[0] === "ribbon") { w = 36; d = '<path d="M1 4Q12 1 35 5V13Q14 17 1 12Z" fill="' + c + '" opacity=".45"/><path d="M1 8Q14 9 35 8.6" stroke="' + C.ink + '" stroke-width="2" fill="none"/>'; }
      if (q[0] === "none") return "<li>" + q[2] + "</li>";
      return '<li><svg width="' + w + '" height="18" viewBox="0 0 ' + w + ' 18" aria-hidden="true">' + d + "</svg>" + q[2] + "</li>";
    }).join("") + "</ul>";
  }
  function picked(host, name) { return host.querySelector('input[name="' + name + '"]:checked').value; }

  /* A table of settings the visitor wants to compare. rows are arrays of text. */
  function Kept(host, columns, title) {
    var rows = [], box = document.createElement("div"); box.className = "kept"; box.hidden = true; host.appendChild(box);
    function draw() {
      box.hidden = !rows.length;
      box.innerHTML = "<h3>" + (title || "Your comparison") + '</h3><div class="table-scroll" tabindex="0" role="region" aria-label="Settings you kept"><table><thead><tr>' + columns.map(function (c) { return '<th scope="col">' + c + "</th>"; }).join("") + '<th scope="col"><span class="sr">Remove</span></th></tr></thead><tbody>' +
        rows.map(function (r, i) { return "<tr>" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + '<td><button type="button" class="drop" data-i="' + i + '" aria-label="Remove row ' + (i + 1) + '">×</button></td></tr>'; }).join("") + "</tbody></table></div>";
    }
    box.addEventListener("click", function (e) { var b = e.target.closest(".drop"); if (b) { rows.splice(+b.dataset.i, 1); draw(); } });
    return { add: function (r) { if (rows.some(function (q) { return q.join() === r.join(); })) return; rows.push(r); if (rows.length > 6) rows.shift(); draw(); }, clear: function () { rows = []; draw(); } };
  }
  /* Repeat work(i) for i below n in small portions, then call done. Returns a cancel function. */
  function portions(n, size, work, done) {
    var i = 0, off = false;
    (function some() { if (off) return; for (var k = 0; k < size && i < n; k++) work(i++); if (i < n) setTimeout(some, 0); else done(); })();
    return function () { off = true; };
  }

  window.Art = { base: base, reduced: reduced, rng: rng, smallWorld: smallWorld, hex: hex, mix: mix, css: css, ramp: ramp, C: C, image: image, touch: touch, stroke: stroke, disc: disc, box: box, node: node, fit: fit, font: font, text: text, loop: loop, whenSeen: whenSeen, onResize: onResize, ease: ease, mean: mean, choice: choice, range: range, tracks: tracks, track: track, button: button, transport: transport, Timeline: Timeline, key: key, relabel: relabel, picked: picked, Kept: Kept, portions: portions };
})();
