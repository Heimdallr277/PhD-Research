/* charts.js
   Draws the published figures from the data embedded in each page, and the charts of
   the models. The same data fills the table under every published figure.

   One grammar for all of them, in the colors of the paintings (Art.C):
     lavender is the reference or a no, blue the change under study or a yes
     gold draws attention to one mark: a default, a message, the largest losses
     lavender is leaving or bad news
     a filled disc is a mean, an open ring a starting point or a single run
     a pale bar is a range or a 95% interval, and the text says which
     a dashed line is a threshold or a reference value, always with its name
     sentences in italics are notes; everything else is data
   Position and length are exact. Large fills carry a faint wash, like pigment on paper,
   and nothing has an outline.
   Point at a mark, or focus the chart and use the arrow keys, to read single values. */
(function () {
  "use strict";
  var A = window.Art, C = A.C, NS = "http://www.w3.org/2000/svg", uid = 0, PAPER = C.paper, AZURE = C.primarySoft, MIST = C.referenceSoft; /* the two soft fills of large bars */

  function el(tag, a, parent, text) {
    var e = document.createElementNS(NS, tag), k;
    for (k in a) e.setAttribute(k, a[k]);
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function label(g, x, y, text, o) {
    o = o || {}; var a = { x: x, y: y, "font-size": o.size || 15.5, fill: o.fill || C.ink, "text-anchor": o.anchor || "start" };
    if (o.cls) a["class"] = o.cls; else a["font-weight"] = o.weight || 540; return el("text", a, g, text);
  }
  function wrap(text, max) {
    var row = "", rows = [];
    String(text).split(" ").forEach(function (w) { if ((row + " " + w).trim().length > max && row) { rows.push(row); row = w; } else row = (row + " " + w).trim(); });
    rows.push(row); return rows;
  }
  /* several lines of text around y, or below it with o.down */
  function lines(g, x, y, text, max, o) {
    var rows = Array.isArray(text) ? text : wrap(text, max), lh = (o && o.lh) || 19, y0 = o && o.down ? y : y - (rows.length - 1) * lh / 2;
    rows.forEach(function (t, i) { label(g, x, y0 + i * lh, t, o); }); return rows.length;
  }
  function scale(a, b, c, d) { return function (v) { return c + (v - a) / (b - a) * (d - c); }; }
  function one(v) { return Number.isInteger(v) ? String(v) : v.toFixed(1); }
  function low(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function rule(g, x1, y1, x2, y2, o) { o = o || {}; return el("line", { x1: x1, y1: y1, x2: x2, y2: y2, stroke: o.stroke || C.hair, "stroke-width": o.w || 1.2, "stroke-dasharray": o.dash || "none", "stroke-linecap": o.cap || "butt", opacity: o.opacity || 1 }, g); }
  function tick(g, x, y, text, o) { o = o || {}; return label(g, x, y, text, { size: 14, fill: C.ink2, anchor: o.anchor || "middle", weight: o.weight || 540 }); }
  /* the marks: a plain disc or ring with a thin edge of paper around it */
  function disc(g, x, y, r, color) { el("circle", { cx: x, cy: y, r: r + 2, fill: PAPER }, g); return el("circle", { cx: x, cy: y, r: r, fill: color }, g); }
  function ring(g, x, y, r, color) { el("circle", { cx: x, cy: y, r: r + 2, fill: PAPER }, g); return el("circle", { cx: x, cy: y, r: r - 1, fill: PAPER, stroke: color, "stroke-width": 2.4 }, g); }
  function threshold(g, x, y0, y1, x1) { return rule(g, x, y0, x1 === undefined ? x : x1, y1, { stroke: C.ink2, w: 1.5, dash: "5 5" }); }
  /* a note in the margin, with an optional curved lead to what it is about */
  function note(g, x, y, text, max, o) { o = o || {}; lines(g, x, y, text, max, { cls: "say", size: o.size || 16, fill: C.ink2, anchor: o.anchor, lh: 20, down: 1 }); if (o.lead) { var q = o.lead; el("path", { d: "M" + q[0] + " " + q[1] + "Q" + q[2] + " " + q[3] + " " + q[4] + " " + q[5], fill: "none", stroke: C.ink2, "stroke-width": 1.5, "stroke-linecap": "round" }, g); el("circle", { cx: q[4], cy: q[5], r: 2.6, fill: C.ink2 }, g); } }
  function legend(host, items) { var d = document.createElement("div"); d.className = "legend-row"; d.innerHTML = A.key(items); host.insertBefore(d, host.firstChild); return d; }

  /* A drawing surface with a data layer that is revealed from left to right. */
  function Sheet(host, W, H, title) {
    this.host = host; this.W = W; this.H = H; this.marks = [];
    this.svg = el("svg", { viewBox: "0 0 " + W + " " + H, "class": "sheet halo", role: "img", tabindex: 0, "aria-label": title }, host); this.defs = el("defs", {}, this.svg);
    this.under = el("g", {}, this.svg); this.back = el("g", {}, this.svg); this.data = el("g", {}, this.svg); this.front = el("g", {}, this.svg);
  }
  /* A filled shape with a faint wash over it. The edge stays exact. */
  Sheet.prototype.paint = function (g, d, color, strength) {
    if (!this.wash) { this.wash = "wash" + (++uid); var p = el("pattern", { id: this.wash, width: 512, height: 256, patternUnits: "userSpaceOnUse" }, this.defs); el("image", { href: A.base + "wash.webp", width: 512, height: 256, preserveAspectRatio: "none" }, p); }
    el("path", { d: d, fill: color }, g); return el("path", { d: d, fill: "url(#" + this.wash + ")", opacity: (strength || 0.8) * 0.36 }, g);
  };
  /* a bar that grows from a baseline: square there, rounded at its end */
  Sheet.prototype.grow = function (g, x0, x1, y, h, color) { var s = x1 < x0 ? -1 : 1, r = Math.min(5, Math.abs(x1 - x0)); return this.paint(g, "M" + x0 + " " + y + "H" + (x1 - s * r) + "Q" + x1 + " " + y + " " + x1 + " " + (y + r) + "V" + (y + h - r) + "Q" + x1 + " " + (y + h) + " " + (x1 - s * r) + " " + (y + h) + "H" + x0 + "Z", color, 0.9); };
  /* a range or an interval: one pale bar whose ends are the values */
  Sheet.prototype.band = function (g, x0, x1, xm, y, h, color) { el("rect", { x: x0, y: y - h / 2, width: x1 - x0, height: h, rx: Math.min(4, h / 2), fill: color, opacity: 0.55 }, g); };
  /* A group of shapes that belongs to one value. draw(g) adds the shapes, text explains them.
     Marks with the same group stay visible together when one of them is read. */
  Sheet.prototype.mark = function (rect, title, text, draw, group) {
    var g = el("g", { "class": "mark" }, this.data), hit; draw(g);
    hit = el("rect", { x: rect[0], y: rect[1], width: Math.max(1, rect[2]), height: Math.max(1, rect[3]), "class": "hit" }, this.front);
    this.marks.push({ g: g, hit: hit, title: title, text: text, group: group, x: rect[0] + rect[2] / 2, y: rect[1], h: rect[3] }); return g;
  };
  Sheet.prototype.finish = function (animate) {
    var self = this, host = this.host, tip = document.createElement("div"), live = document.createElement("p"), now = -1;
    tip.className = "tip"; live.className = "sr"; live.setAttribute("aria-live", "polite"); host.appendChild(tip); host.appendChild(live);
    function show(i, x, quiet) {
      var m = self.marks[i], top = self.svg.getBoundingClientRect().top - host.getBoundingClientRect().top, k = host.clientWidth / self.W; now = i;
      tip.innerHTML = ""; var b = document.createElement("b"); b.textContent = m.title; tip.appendChild(b);
      if (typeof m.text === "string") tip.appendChild(document.createTextNode(m.text));
      else m.text.forEach(function (q) { var d = document.createElement("span"), s = document.createElement("i"), v = document.createElement("b"); d.className = "line"; s.style.background = q[0]; v.textContent = q[2]; d.appendChild(s); d.appendChild(document.createTextNode(q[1])); d.appendChild(v); tip.appendChild(d); });
      if (!quiet) tip.classList.add("show"); if (!m.keep) host.classList.add("lit");
      self.marks.forEach(function (q, j) { q.g.classList.toggle("now", j === i || m.group !== undefined && q.group === m.group); if (q.keep) q.g.setAttribute("opacity", j === i ? 1 : 0); });
      if (self.onread) self.onread(i);
      var px = x === undefined || m.keep ? m.x * k : x, left = Math.max(0, Math.min(host.clientWidth - tip.offsetWidth, px - tip.offsetWidth / 2)), over = top + m.y * k - tip.offsetHeight - 8;
      if (m.keep) left = px + 18 + tip.offsetWidth > host.clientWidth ? px - tip.offsetWidth - 18 : px + 18;
      tip.style.transform = "translate(" + left + "px," + (m.keep ? top + m.y * k + 6 : over < -112 ? top + (m.y + m.h) * k + 8 : over) + "px)";
    }
    function hide() { tip.classList.remove("show"); host.classList.remove("lit"); self.marks.forEach(function (q) { if (q.keep) q.g.setAttribute("opacity", 0); }); if (self.onread) self.onread(-1); }
    this.show = show; this.hide = hide; host.__sheet = this;
    if (this.near) { /* many small marks: the closest one is read */
      var find = function (e) { var b = self.svg.getBoundingClientRect(), i = self.near((e.clientX - b.left) / b.width * self.W, (e.clientY - b.top) / b.height * self.H); if (i < 0) hide(); else show(i, e.clientX - host.getBoundingClientRect().left); };
      this.svg.addEventListener("pointermove", find); this.svg.addEventListener("pointerdown", find); this.svg.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hide(); });
    } else this.marks.forEach(function (m, i) {
      function at(e) { show(i, e.clientX - host.getBoundingClientRect().left); }
      m.hit.addEventListener("pointerenter", at); m.hit.addEventListener("pointermove", at);
      m.hit.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hide(); });
    });
    /* on a touch screen the reading stays until the next tap elsewhere */
    var away = function (e) { if (!host.isConnected || !self.svg.isConnected) document.removeEventListener("pointerdown", away); else if (!self.svg.contains(e.target)) hide(); };
    document.addEventListener("pointerdown", away);
    this.svg.addEventListener("keydown", function (e) {
      var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d && self.marks.length) { show((now + d + self.marks.length) % self.marks.length); live.textContent = tip.innerText.replace(/\n/g, ". "); e.preventDefault(); } else if (e.key === "Escape") hide();
    });
    this.svg.addEventListener("blur", hide);
    if (!animate || A.reduced) return;
    var id = "reveal" + (++uid), clip = el("clipPath", { id: id }, this.defs), r = el("rect", { x: -20, y: -40, width: 0, height: this.H + 80 }, clip);
    this.data.setAttribute("clip-path", "url(#" + id + ")");
    A.whenSeen(host, function () {
      var t0 = null; requestAnimationFrame(function f(t) { if (t0 === null) t0 = t; var p = A.ease((t - t0) / 1100); r.setAttribute("width", p * (self.W + 40)); if (p < 1) requestAnimationFrame(f); else self.data.removeAttribute("clip-path"); });
    });
  };
  var KEYS = ". Use the arrow keys to read values. The data table below holds all of them.";
  /* a scale: lines through the whole plot, or only beside each row (rows holds their heights) when names stand above the marks */
  function axisX(g, X, ticks, y0, y1, unit, rows) { ticks.forEach(function (t) { if (rows) rows.forEach(function (y) { rule(g, X(t), y - 14, X(t), y + 14); }); else rule(g, X(t), y0, X(t), y1); tick(g, X(t), y1 + 20, t + (unit || "")); }); }

  /* Forty homes in one of three kinds of network, laid out so that the kind can be seen */
  function network(kind) {
    var n = 40, E = [], P = [], i, j, k, r = A.rng(kind === "Random" ? 12 : 5), deg = []; for (i = 0; i < n; i++) deg.push(0);
    function tie(a, b) { if (a === b || E.some(function (e) { return e[0] === a && e[1] === b || e[0] === b && e[1] === a; })) return; E.push([a, b]); deg[a]++; deg[b]++; }
    if (kind === "Small-world") { for (i = 0; i < n; i++) { tie(i, (i + 1) % n); if (r() < 0.88) tie(i, (i + 2) % n); else tie(i, (i + 9 + r.int(20)) % n); P.push([Math.cos(i / n * 6.283 - 1.57), Math.sin(i / n * 6.283 - 1.57)]); } }
    else {
      if (kind === "Scale-free") { tie(0, 1); tie(1, 2); tie(0, 2); for (i = 3; i < n; i++) { var bag = []; for (j = 0; j < i; j++) for (k = 0; k < deg[j] * deg[j]; k++) bag.push(j); tie(i, bag[r.int(bag.length)]); if (r() < 0.2) tie(i, bag[r.int(bag.length)]); } }
      else { for (i = 1; i < n; i++) tie(i, r.int(i)); while (E.length < 56) tie(r.int(n), r.int(n)); }
      for (i = 0; i < n; i++) P.push([Math.cos(i * 2.4) * Math.sqrt((i + 1) / n), Math.sin(i * 2.4) * Math.sqrt((i + 1) / n)]);
    }
    /* All three settle by the same rule. The small world starts from its ring and keeps the loop, loosely. */
    { var ring = kind === "Small-world"; for (k = 0; k < (ring ? 170 : 320); k++) { var f = P.map(function (p) { return [-p[0] * 0.05, -p[1] * 0.05]; }); for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) { var dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1], q = (ring ? 0.0072 : 0.0105) / (dx * dx + dy * dy + 0.002); f[i][0] += dx * q; f[i][1] += dy * q; f[j][0] -= dx * q; f[j][1] -= dy * q; } E.forEach(function (e) { for (var d = 0; d < 2; d++) { var u = (P[e[1]][d] - P[e[0]][d]) * 0.13; f[e[0]][d] += u; f[e[1]][d] -= u; } }); P.forEach(function (p, a) { p[0] += Math.max(-0.05, Math.min(0.05, f[a][0])); p[1] += Math.max(-0.05, Math.min(0.05, f[a][1])); }); }
      var m = [0, 0]; P.forEach(function (p) { m[0] += p[0] / n; m[1] += p[1] / n; }); var R = 0; P.forEach(function (p) { p[0] -= m[0]; p[1] -= m[1]; R = Math.max(R, Math.hypot(p[0], p[1])); }); P.forEach(function (p) { p[0] /= R; p[1] /= R; });
    }
    return { P: P, E: E, deg: deg, top: deg.map(function (d, i) { return [d, -i, i]; }).sort(function (a, b) { return b[0] - a[0] || b[1] - a[1]; }).slice(0, 5).map(function (q) { return q[2]; }) };
  }
  function drawNetwork(g, kind, x, y, r) {
    var N = network(kind), s = r / 74; N.E.forEach(function (e) { var a = N.P[e[0]], b = N.P[e[1]], bend = 0.94; el("path", { d: "M" + (x + a[0] * r) + " " + (y + a[1] * r) + "Q" + (x + (a[0] + b[0]) / 2 * r * bend) + " " + (y + (a[1] + b[1]) / 2 * r * bend) + " " + (x + b[0] * r) + " " + (y + b[1] * r), fill: "none", stroke: "#a3b2c9", "stroke-width": Math.max(.85, s), opacity: 0.70 }, g); });
    N.P.map(function (_, i) { return i; }).sort(function (a, b) { return N.top.indexOf(a) - N.top.indexOf(b); }).forEach(function (i) { var hub = N.top.indexOf(i) >= 0; el("circle", { cx: x + N.P[i][0] * r, cy: y + N.P[i][1] * r, r: (hub ? 5.3 : 3.9) * Math.max(0.74, s), fill: hub ? "#dccc88" : "#a5b9df" }, g); });
  }

  /* before and after on one common scale: an open ring moves to a filled disc */
  function change(host, f, W, o) {
    var rowH = 78, y0 = 4, H = y0 + f.rows.length * rowH + 28, D = o.domain, X = scale(D[0], D[1], 40, W - 68), end = y0 + f.rows.length * rowH, S, at;
    legend(host, [["ring", C.reference, f.columns[1]], ["dot", C.primaryMark, f.columns[2]]]); S = new Sheet(host, W, H, f.title + KEYS); at = f.rows.map(function (_, i) { return y0 + (i + 0.5) * rowH + 13; });
    axisX(S.back, X, o.ticks, y0, end, "%", at);
    f.rows.forEach(function (r, i) {
      var yy = at[i], up = r[2] >= r[1], a = X(r[1]), b = X(r[2]), on = !f.highlight || r[0] === f.highlight;
      label(S.back, 0, yy - 26, r[0], { weight: on ? 720 : 560 });
      S.mark([0, yy - 39, W, rowH - 2], r[0], o.say(r), function (g) {
        if (Math.abs(a - b) > 6) rule(g, a, yy, b, yy + 0.01, { stroke: on ? C.primarySoft : C.veil, w: on ? 7 : 6, cap: "round" });
        ring(g, a, yy, 7, C.reference); disc(g, b, yy, on ? 9.5 : 8, C.primaryMark);
        label(g, a + (up ? -15 : 15), yy + 5.5, r[1].toFixed(1), { anchor: up ? "end" : "start", size: 15, fill: C.ink2, weight: 560 }); label(g, b + (up ? 16 : -16), yy + 6, r[2].toFixed(1) + "%", { anchor: up ? "start" : "end", weight: 720, size: on ? 18 : 16 });
      });
    });
    return S;
  }

  var DRAW = {
    /* one stream of talk per campaign, the news that falls into it, and the ballot it reaches */
    scenarios: function (host, f, W) {
      var small = W < 700, rowH = small ? 164 : 104, top = small ? 0 : 8, H = top + f.rows.length * rowH + 30, S = new Sheet(host, W, H, f.title + KEYS), x0 = small ? 0 : 218, x1 = small ? W : W - 268, X = scale(0, 150, x0 + 4, x1 - 8), bx = small ? 0 : W - 214, B = scale(0, 100, bx, small ? W * 0.66 : W - 4), end = H - 30;
      [0, 50, 100, 150].forEach(function (t) { if (!small) rule(S.under, X(t), top + 18, X(t), end); tick(S.back, X(t), H - 8, t === 0 ? "Round 0" : t, { anchor: t === 0 ? "start" : small && t === 150 ? "end" : "middle" }); });
      f.rows.forEach(function (r, i) {
        var y = top + (i + 0.5) * rowH, bad = r[3] === "negative", none = r[4] === null, yt = small ? y + 8 : y + 6, yb = small ? y + 48 : y, when = String(r[2]).split(", ");
        label(S.back, 0, small ? y - 58 : y + 1, r[0], { weight: 700, size: 16 }); label(S.back, 0, small ? y - 38 : y + 21, r[1], { size: 14.5, fill: C.ink2 });
        S.mark([0, y - rowH / 2 + 1, W, rowH - 2], r[0], none ? "The discussion collapses in round 26 and ends without a ballot." : r[4] + "% vote yes in the ballot at round 150.", function (g) {
          S.paint(g, "M" + X(0) + " " + (yt - 7) + "H" + X(r[5]) + "V" + (yt + 7) + "H" + X(0) + "Q" + (X(0) - 5) + " " + yt + " " + X(0) + " " + (yt - 7) + "Z", C.referencePale, 0.9);
          when.forEach(function (t) { var x = X(+t); rule(g, x, yt - 17, x, yt + 7, { stroke: bad ? C.referenceInk : C.goldInk, w: 1.4 }); el("path", { d: "M" + (x - 7) + " " + (yt - 27) + "h14l-7 11z", fill: bad ? C.referenceInk : C.gold, stroke: bad ? C.referenceInk : C.gold, "stroke-width": 1.6, "stroke-linejoin": "round" }, g); });
          var late = +when[0] > 75; label(g, late ? X(+when[0]) - 13 : X(+when[1]) + 13, yt - 17, (bad ? "Bad news, rounds " : "Good news, rounds ") + when.join(" and "), { size: 14.5, weight: 600, anchor: late ? "end" : "start" });
          if (none) { rule(g, X(r[5]), yt - 11, X(r[5]), yt + 11, { stroke: C.referenceInk, w: 4, cap: "round" }); note(g, X(r[5]) + 14, yt + 6, small ? "Talk ends in round 26" : W < 900 ? "Talk ends in round 26" : "Support collapses, and the talk ends in round 26", 60, { size: small ? 14.5 : 16 }); label(g, bx, small ? yb - 2 : y + 5, "No ballot held", { cls: "num", size: 21, fill: C.ink2 }); }
          else { label(g, bx, small ? yb + 3 : y - 4, r[4] + "%", { cls: "num", size: small ? 25 : 29 }); if (i === 0) label(g, bx + (small ? 58 : 66), small ? yb + 1 : y - 6, "vote yes", { size: 14.5, fill: C.ink2 }); var by = small ? yb + 11 : y + 8; el("rect", { x: B(0), y: by, width: B(100) - B(0), height: 11, rx: 3, fill: C.veil }, g); S.grow(g, B(0), B(r[4]), by, 11, C.primarySoft); }
        });
      });
      return S;
    },

    /* the three kinds of network drawn, with what they lead to below them */
    pairs: function (host, f, W) {
      var small = W < 700, S, n = f.rows.length, cw = W / n;
      function parts(r) { return { kind: r[0].split(" (")[0], more: (r[0].match(/\((.+)\)/) || [])[1] || "" }; }
      function say(r) { return r[1].toFixed(1) + "% yes. Informing leaders first " + (r[2] > 0 ? "adds " : "costs ") + Math.abs(r[2]).toFixed(1) + " points."; }
      if (small) {
        var rh = 176, x0 = W < 330 ? 140 : 158, b = scale(-5, 10, x0, W - 44); S = new Sheet(host, W, n * rh + (W < 350 ? 44 : 26), f.title + KEYS);
        f.rows.forEach(function (r, i) { var q = parts(r), y = i * rh; S.mark([0, y, W, rh - 8], r[0], say(r), function (g) {
          drawNetwork(g, q.kind, 66, y + 78, 60); label(g, x0, y + 24, q.kind, { cls: "num", size: 18 }); if (q.more) label(g, x0, y + 44, cap(q.more), { size: 14, fill: C.ink2 });
          label(g, x0, y + 74, r[1].toFixed(1) + "% yes", { weight: 700, size: 17 }); rule(g, b(0), y + 92, b(0), y + 122, { stroke: C.ink2, w: 1.8 }); S.grow(g, b(0), b(r[2]), y + 97, 20, r[2] > 0 ? C.primarySoft : MIST); label(g, r[2] > 0 ? b(r[2]) + 8 : b(0) + 8, y + 113, (r[2] > 0 ? "+" : "−") + Math.abs(r[2]).toFixed(1), { weight: 720, size: 16 }); lines(g, x0, y + 142, "Leader advantage, points", Math.floor((W - x0) / 7), { size: 14, fill: C.ink2, lh: 17, down: 1 }); }); });
        note(S.back, 0, n * rh + 16, "Drawn schematically. Gold: the best-connected homes.", Math.floor(W / 6.6), { size: 14 }); return S;
      }
      S = new Sheet(host, W, 470, f.title + KEYS); var Y = scale(-4, 9, 452, 330);
      rule(S.back, 0, Y(0), W, Y(0), { stroke: C.ink2, w: 1.8 }); lines(S.back, 0, Y(0) - 50, ["Leader", "advantage,", "points"], 20, { size: 15, fill: C.ink2, weight: 600, down: 1 });
      f.rows.forEach(function (r, i) {
        var q = parts(r), x = cw * (i + 0.5), up = r[2] > 0; S.mark([cw * i, 0, cw, 470], r[0], say(r), function (g) {
          drawNetwork(g, q.kind, x, 98, 90); label(g, x, 228, q.kind, { cls: "num", size: 19, anchor: "middle" }); if (q.more) label(g, x, 249, cap(q.more), { size: 15, fill: C.ink2, anchor: "middle" });
          label(g, x, 288, r[1].toFixed(1) + "% vote yes", { weight: 680, size: 17, anchor: "middle" });
          var h = Math.abs(Y(r[2]) - Y(0)), yy = up ? Y(r[2]) : Y(0), bw = 40; S.paint(g, up ? "M" + (x - bw / 2) + " " + Y(0) + "V" + (yy + 5) + "q0-5 5-5H" + (x + bw / 2 - 5) + "q5 0 5 5V" + Y(0) + "Z" : "M" + (x - bw / 2) + " " + Y(0) + "V" + (yy + h - 5) + "q0 5 5 5H" + (x + bw / 2 - 5) + "q5 0 5-5V" + Y(0) + "Z", up ? C.primarySoft : MIST, 0.7);
          label(g, x + bw / 2 + 11, up ? yy + 17 : yy + h - 2, (up ? "+" : "−") + Math.abs(r[2]).toFixed(1), { cls: "num", size: 21 });
        });
      });
      note(S.back, W, 466, "Networks drawn schematically, with the best-connected homes in gold", 80, { anchor: "end", size: 15 }); return S;
    },

    /* which parts are switched on, and how far that carries: matrix and interval in one row */
    components: function (host, f, W) {
      var small = W < 860, n = f.rows.length, keys = f.columns.slice(4), rowH = small ? 74 : 47, top = small ? 34 : 64, px = small ? 8 : 212, pw = small ? 22 : 90, ix = small ? 140 : px + 5 * pw + 22, X = scale(30, 85, ix, W - 14), end = top + n * rowH, H = end + 52, S, base = f.rows[0];
      if (small) legend(host, keys.map(function (k, i) { return ["none", "", (i + 1) + " " + k]; })); S = new Sheet(host, W, H, f.title + KEYS);
      /* the interval of the baseline runs through all rows, so every other row can be held against it */
      el("rect", { x: X(base[2]), y: top - 6, width: X(base[3]) - X(base[2]), height: end - top + 6, rx: 4, fill: C.icePale, opacity: 0.5 }, S.under); threshold(S.back, X(base[1]), top - 6, end);
      [40, 50, 60, 70, 80].forEach(function (t) { if (small && t % 20) return; if (t !== 50) rule(S.under, X(t), top - 6, X(t), end); tick(S.back, X(t), end + 20, t + "%"); }); label(S.back, X(50), end + 41, small ? "baseline, with its 95% interval" : "The baseline's 95% interval", { cls: "say", size: small ? 14 : 16, fill: C.iceInk, anchor: "middle" });
      keys.forEach(function (k, j) { var x = px + (j + 0.5) * pw; if (small) label(S.back, x, 14, j + 1, { anchor: "middle", weight: 700, size: 14 }); else lines(S.back, x, 34, k, 11, { anchor: "middle", size: 14, weight: 600, fill: C.ink2, lh: 16 }); });
      if (!small) label(S.back, W - 14, 34, "Associations that succeed", { anchor: "end", size: 14, weight: 600, fill: C.ink2 });
      f.rows.forEach(function (r, i) {
        var y = top + (i + 0.5) * rowH + (small ? 12 : 0), full = r[1] > 60, c = full ? C.primaryMark : C.reference, on = []; r.slice(4).forEach(function (v, j) { if (v) on.push(j); }); function mx(j) { return px + (j + 0.5) * pw; }
        label(S.back, 0, small ? y - 24 : y + 5.5, r[0], { weight: full || !i ? 720 : 560, size: small ? 15 : 15.5 });
        S.mark([0, y - rowH / 2 - (small ? 12 : 0) + 1, W, rowH - 2], r[0], r[1] + " of 100 runs reach the majority. 95% interval " + r[2].toFixed(1) + " to " + r[3].toFixed(1) + "%.", function (g) {
          keys.forEach(function (_, j) { if (on.indexOf(j) < 0) el("circle", { cx: mx(j), cy: y, r: small ? 2.4 : 3, fill: "#c5cbda" }, g); }); if (on.length > 1) rule(g, mx(on[0]), y, mx(on[on.length - 1]), y, { stroke: full ? C.primarySoft : C.referenceSoft, w: 2.4 }); on.forEach(function (j) { el("circle", { cx: mx(j), cy: y, r: small ? 5.8 : 7.4, fill: c }, g); });
          S.band(g, X(r[2]), X(r[3]), X(r[1]), y, small ? 12 : 13, full ? C.primarySoft : C.referenceSoft); disc(g, X(r[1]), y, small ? 7 : 8.5, c); label(g, X(r[3]) + 10, y + 6, r[1], { cls: "num", size: small ? 17 : 19 });
        });
      });
      if (!small) note(S.back, 0, end + 41, "Only with all board parts does the result clear the baseline's interval", 90); return S;
    },

    /* two camps and the traffic between them; one point of chance is one pixel of width */
    camps: function (host, f, W) {
      var join = f.rows[0], leave = f.rows[1], pw = W / 2, small = W < 400, H = 372, S = new Sheet(host, W, H, f.title + KEYS), thin = W < 330, r0 = small ? 42 : 48, ya = 92, yb = 304, k = 1.15;
      [1, 2].forEach(function (m, z) {
        var cx = pw * (z + 0.5), t = f.columns[m];
        label(S.back, cx, 22, t, { anchor: "middle", weight: 700, size: 17 });
        [[ya, "Yes", C.primarySoft], [yb, "No", C.referenceSoft]].forEach(function (q) { var id = "M" + (cx - r0) + " " + q[0] + "a" + r0 + " " + r0 + " 0 1 1 " + 2 * r0 + " 0a" + r0 + " " + r0 + " 0 1 1 " + -2 * r0 + " 0Z"; S.paint(S.back, id, q[2], 0.5); el("text", { x: cx, y: q[0] + 7, "text-anchor": "middle", "font-size": 21, "class": "num bare", fill: C.ink }, S.back, q[1]); });
        [[leave, 1, -1, "leave", C.iceSoft, C.iceInk], [join, -1, 1, "join", C.primaryPale, C.primaryInk]].forEach(function (q) {
          var v = q[0][m], w = v * k, x = cx + q[2] * (thin ? 13 : small ? 20 : 24), a = q[1] > 0 ? ya + r0 + 5 : yb - r0 - 5, b = q[1] > 0 ? yb - r0 - 5 : ya + r0 + 5, s = q[1], head = Math.max(9, w * 0.62), side = q[2];
          S.mark([side < 0 ? cx - pw / 2 : cx, ya + r0, pw / 2, yb - ya - 2 * r0], q[0][0] + ", " + low(t), v.toFixed(1) + "% from one meeting to the next.", function (g) {
            S.paint(g, "M" + (x - w / 2) + " " + a + "V" + (b - s * head) + "H" + (x - w / 2 - 6) + "L" + x + " " + b + "L" + (x + w / 2 + 6) + " " + (b - s * head) + "H" + (x + w / 2) + "V" + a + "Z", q[4], 0.4);
            var lx = side < 0 ? x - w / 2 - (thin ? 5 : 11) : x + w / 2 + (thin ? 5 : 11), my = (ya + yb) / 2; label(g, lx, my - 1, v.toFixed(1) + "%", { cls: "num", size: thin ? 14 : small ? 17 : 20, anchor: side < 0 ? "end" : "start" }); label(g, lx, my + 19, q[3], { size: 15, fill: q[5], weight: 660, anchor: side < 0 ? "end" : "start" });
          }, q[3]);
        });
      });
      return S;
    },

    /* what a designer expects against what the offer delivers, in savings and in who takes part */
    expected: function (host, f, W) {
      var small = W < 720, rowH = 88, top = 54, n = f.rows.length, pH = top + n * rowH + 26, S, G = C.primaryMark, B = C.reference,
        P = small ? [[56, W - 74, 0], [56, W - 74, pH + 30]] : [[54, W * 0.56 - 52, 0], [W * 0.62 + 50, W - 68, 0]], D = [[0, 25, [0, 5, 10, 15, 20, 25], "", 1, 2, "Extra savings", "Tonnes of CO₂ a year", 2], [0, 100, [0, 25, 50, 75, 100], "%", 5, 6, "Lowest incomes taking part", "Share of the lowest income group", 1]];
      legend(host, [["ring", B, "Expected by the designer"], ["dot", G, "Obtained"]]); S = new Sheet(host, W, small ? pH * 2 + 30 : pH, f.title + KEYS);
      D.forEach(function (d, k) {
        var x0 = P[k][0], oy = P[k][2], X = scale(d[0], d[1], x0, P[k][1]), left = k && !small ? W * 0.62 : 0, end = oy + top + n * rowH, at = f.rows.map(function (_, i) { return oy + top + (i + 0.5) * rowH + 16; });
        label(S.back, left, oy + 16, d[6], { cls: "num", size: 18 }); label(S.back, left, oy + 37, d[7], { size: 14.5, fill: C.ink2 }); axisX(S.under, X, d[2], oy + top, end, d[3], at);
        f.rows.forEach(function (r, i) {
          var y = at[i], a = X(r[d[4]]), b = X(r[d[5]]), same = Math.abs(a - b) < 2, on = r[0] === f.highlight; function num(v) { return v.toFixed(d[8]) + d[3]; }
          if (!k || small) label(S.back, left, y - 27, r[0], { weight: on ? 720 : 600 });
          S.mark([left, y - 40, k || small ? W - left : W * 0.58, rowH - 4], r[0], [[B, "Expected", num(r[d[4]])], [G, "Obtained", num(r[d[5]])]], function (g) {
            if (!same) rule(g, b, y, a, y + 0.01, { stroke: C.veil, w: 8, cap: "round" });
            if (same) { el("circle", { cx: a, cy: y, r: 13, fill: PAPER, stroke: B, "stroke-width": 2.2 }, g); el("circle", { cx: b, cy: y, r: 7.4, fill: G }, g); label(g, b + 21, y + 6.5, num(r[d[5]]), { cls: "num", size: 20 }); return; }
            ring(g, a, y, 8, B); disc(g, b, y, 8.8, G); label(g, a + 16, y + 6, num(r[d[4]]), { size: 15.5, fill: C.ink2, weight: 600 }); label(g, b - 15, y + 6.5, num(r[d[5]]), { cls: "num", size: 20, anchor: "end" });
          }, r[0]);
        });
      });
      return S;
    },

    /* what is lost when one part is left out: mean and interval, largest first */
    leftout: function (host, f, W) {
      var small = W < 720, n = f.rows.length, rowH = small ? 60 : 41, top = small ? 4 : 44, gap = 16, X = scale(0, 0.45, small ? 4 : 326, W - (small ? 60 : 128)), end = top + n * rowH + gap, S = new Sheet(host, W, end + 30, f.title + KEYS), at = f.rows.map(function (_, i) { return top + (i + 0.5) * rowH + (small ? 11 : 0) + (i === n - 1 ? gap : 0); });
      if (!small) { label(S.back, X(0), 18, "Savings lost, tonnes of CO₂ a year", { size: 14.5, weight: 600, fill: C.ink2 }); lines(S.back, W, 14, ["Best offer changes", "in 100 communities"], 20, { size: 14.5, weight: 600, fill: C.ink2, anchor: "end", down: 1, lh: 17 }); }
      axisX(S.under, X, [0, 0.1, 0.2, 0.3, 0.4], top, end, "", small ? at : null);
      f.rows.forEach(function (r, i) {
        var y = at[i], big = i < f.highlight, all = i === n - 1, c = big ? C.gold : all ? C.ice : C.reference, right = X(r[3]);
        label(S.back, 0, small ? y - 20 : y + 5.5, r[0], { weight: big || all ? 720 : 560 }); if (!small) label(S.back, W, y + 6, r[4], { cls: "num", size: 18, anchor: "end" });
        S.mark([0, y - rowH / 2 - (small ? 11 : 0) + 1, W, rowH - 2], r[0], r[1].toFixed(2) + " tonnes lost, 95% interval " + r[2].toFixed(2) + " to " + r[3].toFixed(2) + ". The best offer changes in " + r[4] + " of 100 communities.", function (g) { S.band(g, X(r[2]), right, X(r[1]), y, 13, big ? C.goldSoft : all ? C.iceSoft : C.referenceSoft); disc(g, X(r[1]), y, 8, c); label(g, right + 13, y + 6, r[1].toFixed(2), { cls: "num", size: big ? 19 : 17 }); });
      });
      if (!small) note(S.back, X(0.215), at[6] + 6, "From the fourth row on, no single part costs more than 0.06", 34); return S;
    },

    /* before and after, one row per group */
    slopes: function (host, f, W) {
      var hi = 0; f.rows.forEach(function (r) { hi = Math.max(hi, r[1], r[2]); }); hi = hi > 60 ? 100 : hi > 25 ? 60 : Math.ceil(hi / 5) * 5; if (!f.highlight) f.highlight = f.rows[f.rows.length - 1][0];
      return change(host, f, W, { domain: [0, hi], ticks: hi === 100 ? [0, 25, 50, 75, 100] : hi === 60 ? [0, 20, 40, 60] : [0, 5, 10, 15, 20, 25].filter(function (t) { return t <= hi; }),
        say: function (r) { var d = r[2] - r[1]; return "From " + r[1].toFixed(1) + "% to " + r[2].toFixed(1) + "%, " + (d > 0 ? "up " : "down ") + Math.abs(d).toFixed(1) + " points."; } });
    },

    /* how far the outcome moves when one thing is changed */
    ablation: function (host, f, W) {
      var small = W < 700, ref = f.reference, lx = small ? 0 : 300, rowH = small ? 66 : 52, top = 40, H = top + f.rows.length * rowH + 28, D = f.domain, X = scale(D[0], D[1], lx + 12, W - (small ? 66 : 86)), S = new Sheet(host, W, H, f.title + KEYS), end = H - 28, at = f.rows.map(function (_, i) { return top + (i + 0.5) * rowH + (small ? 12 : 0); });
      axisX(S.under, X, [0, 25, 50, 75, 100], top, end, "%", small ? at : null); if (small) at.forEach(function (y) { threshold(S.back, X(ref), y - 16, y + 16); }); else threshold(S.back, X(ref), top - 8, end); label(S.back, X(ref) + (small ? 26 : 0), 22, "Full model, " + ref + "%", { weight: 700, anchor: small ? "end" : "middle" });
      f.rows.forEach(function (r, i) {
        var y = at[i], on = r[0] === f.highlight, d = r[1] - ref, base = i === 0, c = base ? C.ink : on ? C.gold : C.primaryMark;
        label(S.back, 0, small ? y - 22 : y + 5.5, r[0], { weight: on || base ? 720 : 560 }); label(S.back, W, y + 6.5, r[1].toFixed(1) + "%", { anchor: "end", cls: "num", size: 19 });
        S.mark([0, y - rowH / 2 - (small ? 12 : 0) + 1, W, rowH - 2], r[0], "Mean " + r[1].toFixed(1) + "%, 95% interval " + r[2].toFixed(1) + " to " + r[3].toFixed(1) + "%.", function (g) {
          if (Math.abs(d) > 1.5) S.grow(g, X(ref), X(r[1]), y - 7.5, 15, on ? C.goldPale : C.primaryPale);
          disc(g, X(r[1]), y, 8, c); if (X(r[3]) - X(r[2]) > 20) { rule(g, X(r[2]), y, X(r[3]), y, { stroke: C.ink, w: 2 }); [2, 3].forEach(function (q) { rule(g, X(r[q]), y - 5, X(r[q]), y + 5, { stroke: C.ink, w: 2, cap: "round" }); }); }
          if (on) { var t = X(ref) - X(0) < 470 ? "Nobody can go first" : "If the supplier waits for firm commitments, nobody can go first"; el("text", { x: X(0) + 20, y: y + 5.5, "class": "say bare", "font-size": small ? 14.5 : 16, fill: C.ink }, g, t); }
        });
      });
      return S;
    },

    /* small multiples: one input per panel, same vertical scale, every tested value named */
    sweeps: function (host, f, W) {
      var groups = {}, order = []; f.rows.forEach(function (r) { if (!groups[r[0]]) { groups[r[0]] = []; order.push(r[0]); } groups[r[0]].push([r[1], r[2]]); });
      var small = W < 700, cols = small ? 1 : 3, ax = 50, gap = 34, pw = (W - ax - gap * (cols - 1)) / cols, ph = small ? 300 : 340, S;
      legend(host, [["dot", C.gold, "Default setting"], ["dot", C.primaryMark, "Other settings tested"]]); S = new Sheet(host, W, small ? ph * 3 - 20 : ph - 12, f.title + KEYS);
      order.forEach(function (name, g0) {
        var ox = small ? ax : ax + g0 * (pw + gap), oy = small ? g0 * ph : 0, pts = groups[name], xs = pts.map(function (p) { return p[0]; }), X = scale(xs[0], xs[xs.length - 1], ox + 24, ox + pw - 46), Y = scale(0, 100, oy + ph - 50, oy + 84), part = name.split(", "), xe = X(xs[xs.length - 1]);
        label(S.back, ox, oy + 18, part[0], { cls: "num", size: 18 }); label(S.back, ox, oy + 39, part[1] ? cap(part[1]) : "Share of homes", { size: 14.5, fill: C.ink2 });
        [0, 50, 100].forEach(function (t) { rule(S.under, ox, Y(t), ox + pw, Y(t), t === 0 ? { stroke: C.axis, w: 1.6 } : {}); if (g0 === 0 || small) tick(S.back, ox - 9, Y(t) + 5, t + "%", { anchor: "end" }); });
        var d = "M" + pts.map(function (p) { return X(p[0]) + " " + Y(p[1]); }).join("L"); S.paint(S.under, d + "L" + xe + " " + Y(0) + "L" + X(xs[0]) + " " + Y(0) + "Z", "#e9ecf8", 0.7);
        el("path", { d: d, fill: "none", stroke: C.primaryMark, "stroke-width": 2.6, "stroke-linejoin": "round", "stroke-linecap": "round" }, S.data);
        pts.forEach(function (p, k) {
          var def = f.defaults[name] === p[0], x = X(p[0]), near = k ? (x - X(pts[k - 1][0])) / 2 : 20, far = k < pts.length - 1 ? (X(pts[k + 1][0]) - x) / 2 : 20, fall = k > 0 && pts[k - 1][1] > p[1] + 8, right = fall || def && k > 0;
          S.mark([x - near, oy + 52, near + far, ph - 72], part[0] + " " + p[0], "District heating ends with " + one(p[1]) + "% of homes on average" + (def ? ", the default setting." : "."), function (g) { disc(g, x, Y(p[1]), def ? 9.5 : 7, def ? C.gold : C.primaryMark); var tight = k === 1 && pts[0][1] - p[1] < 4 && !def && pts.length > 3; if (p[1] < 1) label(g, k ? x + 11 : x - 6, Y(0) - 12, one(p[1]) + "%", { cls: "num", size: 16.5, anchor: k ? "start" : "end" }); else if (!tight) label(g, right && k < pts.length - 1 ? x + (p[1] < 8 ? 3 : 11) : x, Y(p[1]) - (right && k < pts.length - 1 && p[1] >= 8 ? 9 : 16), one(p[1]) + "%", { cls: "num", size: def ? 19 : 16.5, anchor: right && k < pts.length - 1 ? "start" : "middle" }); });
          var l = k && x - X(pts[k - 1][0]) < 32, q = k < pts.length - 1 && X(pts[k + 1][0]) - x < 32; tick(S.back, x + (l ? 5 : 0) - (q ? 5 : 0), oy + ph - 28, p[0], { weight: def ? 760 : 540 });
        });
      });
      return S;
    },

    /* cost to the left, emissions to the right: what is short on one side is long on the other */
    bars2: function (host, f, W) {
      var small = W < 700, S, fill = { "District heating": AZURE, "Heat pump": MIST }, units = ["euros per year", "kg CO₂ per year"];
      function co2(g, x, y, anchor) { var t = label(g, x, y, W < 900 && !small || W < 330 ? "kg of CO" : "Kilograms of CO", { size: 14.5, fill: C.ink2, anchor: anchor }); el("tspan", { "font-size": 10, dy: 3 }, t, "2"); el("tspan", { dy: -3 }, t, " per year, homes that chose it"); }
      if (small) {
        S = new Sheet(host, W, 372, f.title + KEYS);
        [1, 2].forEach(function (m, g0) { var oy = g0 * 190, X = scale(0, 3000, 118, W - 34); label(S.back, 0, oy + 17, m === 1 ? "Yearly cost" : "Yearly emissions", { cls: "num", size: 18 }); if (m === 1) label(S.back, 0, oy + 38, "Euros per year, all 52 homes", { size: 14, fill: C.ink2 }); else co2(S.back, 0, oy + 38);
          [0, 1000, 2000].forEach(function (t) { rule(S.under, X(t), oy + 52, X(t), oy + 146, t ? {} : { stroke: C.axis, w: 1.6 }); tick(S.back, X(t), oy + 166, t.toLocaleString("en-US")); });
          f.rows.forEach(function (r, i) { var y = oy + 76 + i * 46; label(S.back, 0, y + 5.5, r[0], { weight: 620, size: 14.5 }); S.mark([0, y - 22, W, 44], r[0], r[m].toLocaleString("en-US") + " " + units[g0] + " on average.", function (g) { S.grow(g, X(0), X(r[m]), y - 10, 20, fill[r[0]]); label(g, X(r[m]) + 8, y + 6, r[m].toLocaleString("en-US"), { cls: "num", size: 17 }); }, r[0]); }); }); return S;
      }
      var mid = W / 2, half = 86, L = scale(0, 3000, mid - half, 34), R = scale(0, 3000, mid + half, W - 34), H = 286; S = new Sheet(host, W, H, f.title + KEYS);
      label(S.back, mid - half, 20, "Yearly cost", { cls: "num", size: 19, anchor: "end" }); label(S.back, mid - half, 42, "Euros per year, all 52 homes", { size: 14.5, fill: C.ink2, anchor: "end" }); label(S.back, mid + half, 20, "Yearly emissions", { cls: "num", size: 19 }); co2(S.back, mid + half, 42);
      [0, 1000, 2000, 3000].forEach(function (t) { [L, R].forEach(function (X) { rule(S.under, X(t), 62, X(t), 236, t ? {} : { stroke: C.axis, w: 1.6 }); tick(S.back, X(t), 258, t.toLocaleString("en-US")); }); });
      f.rows.forEach(function (r, i) {
        var y = 104 + i * 84; label(S.back, mid, y + 6, r[0], { anchor: "middle", weight: 720, size: 17 });
        [[1, L, "end", -11], [2, R, "start", 11]].forEach(function (q) { S.mark([q[0] === 1 ? 0 : mid, y - 40, mid, 80], r[0], r[q[0]].toLocaleString("en-US") + " " + units[q[0] - 1] + " on average.", function (g) { S.grow(g, q[1](0), q[1](r[q[0]]), y - 14, 28, fill[r[0]]); label(g, q[1](r[q[0]]) + q[3], y + 7, r[q[0]].toLocaleString("en-US"), { cls: "num", size: 21, anchor: q[2] }); }, r[0]); });
      });
      return S;
    }
  };

  function clear(host) { host.querySelectorAll("svg.sheet, .tip, p.sr, .legend-row").forEach(function (n) { n.remove(); }); host.classList.remove("lit"); }
  // Values are text in the document. Position comes from the same raw numbers.
  // Stable DOM rows let the plots wrap without shrinking their labels on phones.
  function reading(host, f, make) {
    const panel = document.createElement('div'), marks = [];
    panel.className = 'reading chart-' + f.type;
    const insight = document.createElement('p');
    insight.className = 'read-note';
    insight.setAttribute('role','status');
    let pinned = -1, idle;
    function show(i) {
      const current = marks[i];
      marks.forEach((m,k) => {
        m.el.classList.toggle('reading-now',i === k);
        m.el.classList.toggle('reading-related',!!current && !!m.group && m.group === current.group && i !== k);
        m.el.setAttribute('aria-pressed',String(k === pinned));
      });
      insight.textContent = current ? current.text : idle;
    }
    function clearPin() { pinned = -1; show(-1); }
    function register(el,title,text,group) {
      const i=marks.length;
      el.type='button'; el.classList.add('reading-row');
      marks.push({el,title,text,group});
      el.addEventListener('pointerenter',e=>{ if (e.pointerType === 'mouse') show(i); });
      el.addEventListener('pointerleave',()=>show(pinned));
      el.addEventListener('focus',()=>show(i));
      el.addEventListener('blur',()=>show(pinned));
      el.addEventListener('click',()=>{ pinned=pinned===i?-1:i; show(pinned); });
      el.addEventListener('keydown',e=>{
        if(e.key==='Escape') clearPin();
        const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];
        if(d){ e.preventDefault(); marks[(i+d+marks.length)%marks.length].el.focus(); }
      });
    }
    idle = make(panel,f,register);
    panel.appendChild(insight); host.appendChild(panel);
    host.__sheet = {marks,show,hide:()=>show(pinned)};
    show(-1);
  }
  const exact = v => v.toFixed(1)+'%';
  const position = (v,min,max) => ((v-min)/(max-min)*100)+'%';
  // Five small, non-quantitative scenes identify the framework's levels.
  // Cells and study labels come exclusively from the corresponding data table.
  function coverage(panel,f,register) {
    const icons=[
      '<path fill="#d2dded" d="M1 43Q19 30 39 38T78 31V49H1Z"/><circle cx="53" cy="12" r="8" fill="#ece0a3"/><path fill="#98a9c7" d="M21 45L23 14L25 45M54 43l1-17 2 17"/><path d="M23 16L25 1L21 11ZM23 16L7 22L17 21ZM23 16L35 28L31 20ZM56 28L64 17L57 23ZM56 28L44 25L50 29ZM56 28L60 40L60 32Z" fill="#687fa8"/><path d="M1 46Q28 40 77 44V49H1Z" fill="#b1c2dc"/>',
      '<path d="M10 19L39 4L68 19Z" fill="#9eaed1"/><path d="M17 23H61V42H17Z" fill="#dbe2ef"/><path stroke="#8195bb" stroke-width="5" d="M20 23V42M33 23V42M46 23V42M59 23V42"/><path d="M12 43H67V48H12ZM14 19H65V22H14Z" fill="#7388ae"/><circle fill="#f3edc6" cx="39" cy="14" r="3"/>',
      '<path fill="#c6d3e7" d="M7 22L22 9L37 22V42H7ZM43 22L56 9L70 22V42H43Z"/><path fill="#879dc0" d="M3 23L22 6L41 23ZM39 23L56 6L74 23Z"/><path d="M16 28H27V36H16ZM51 28H61V36H51Z" fill="#fff3dc"/><path stroke="#988ac0" stroke-width="3.5" stroke-linecap="round" fill="none" d="M4 47H74M22 46V37M56 46V37"/>',
      '<path fill="#afbfdd" d="M13 5H43Q50 5 50 12V24Q50 31 43 31H24L14 39V31H13Q6 31 6 24V12Q6 5 13 5Z"/><path fill="#beb7dc" d="M39 18H65Q72 18 72 25V35Q72 41 65 41H62V49L51 41H39Q32 41 32 35V25Q32 18 39 18Z"/><path d="M15 14H40M15 21H25M41 27H63M41 33H56" fill="none" stroke="#f8f8fc" stroke-width="2.8" stroke-linecap="round"/>',
      '<path fill="#c2d0e7" d="M16 24L37 6L58 24V47H16Z"/><path fill="#8499bf" d="M10 25L37 3L64 25ZM33 33H42V47H33Z"/><path fill="#f9edd4" d="M21 30H28V38H21ZM47 30H54V38H47Z"/><path d="M66 31V47" stroke="#7483a5" stroke-width="2"/><ellipse cx="66" cy="29" rx="6" ry="12" fill="#a5acce"/>'
    ];
    const labels=f.columns.slice(2);
    panel.innerHTML='<div class="layer-direction"><span>↓ Constraints on households</span><span>Collective effects ↑</span></div>'+
      '<div class="layer-labels"><span>Level</span>'+labels.map(n=>'<b>'+n+'</b>').join("")+'</div>';
    f.rows.forEach(([level,scale,...cells],i)=>{
      const r=document.createElement("section"); r.className="layer-row";
      r.innerHTML='<div class="layer-title"><svg aria-hidden="true" viewBox="0 0 78 52">'+icons[i]+'</svg><h4>'+level+'<small>'+scale+'</small></h4></div>';
      cells.forEach((value,k)=>{
        if(!value) {
          const blank=document.createElement("span");blank.setAttribute("aria-hidden","true");blank.className="layer-blank";blank.textContent="-";r.appendChild(blank);return;
        }
        const b=document.createElement("button");b.className="layer-entry";
        b.innerHTML='<strong>'+labels[k]+'</strong> <span>'+value+'</span>';
        b.setAttribute("aria-label",labels[k]+" "+value+", "+low(level));
        r.appendChild(b);
        const item=labels[k]+", "+low(level);
        const levels=f.rows.filter(row=>row[k+2]).map(row=>low(row[0]));
        register(b,item,labels[k]+" concentrates on "+["","one","two","three","four","all"][levels.length]+" of the five levels. "+level+": "+low(value)+".",labels[k]);
      });
      panel.appendChild(r);
    });
    return "Entries mark where each study concentrates. An empty cell is not the focus of that study, though its model may still contain a simple version. Select an entry to trace one study across levels.";
  }

  function screening(panel,f,register) {
    const total = f.rows[0][1], final = f.rows[f.rows.length-1][1];
    /* the names of the stages and the reasons are those of the data table */
    panel.innerHTML = '<div class="search-sources">'+f.sources.map(([name,n])=>
      '<span><b>'+n+'</b> '+name+'</span>').join('<i aria-hidden="true">+</i>')+
      '<i aria-hidden="true">=</i><span><b>'+total+'</b> records</span></div>'+
      '<div class="screen-head"><span>Stage</span><span>Records</span><span>Removed before this stage</span></div>';
    f.rows.forEach((r,i)=>{
      const past=i?f.rows[i-1]:null, before=i?past[1]:total, kept=r[1], removed=before-kept;
      const row=document.createElement('button');
      row.className='screen-stage'+(i===f.rows.length-1?' included':'');
      row.innerHTML='<span class="screen-phase">'+r[0]+'</span>'+
        '<span class="screen-kept">'+kept+'<span class="sr"> records</span></span>'+
        '<span class="screen-track" aria-hidden="true"><i style="width:'+position(kept,0,total)+'"></i><i style="width:'+position(removed,0,total)+'"></i></span>'+
        (i?'<span class="screen-why"><b>−'+removed+'</b><span>'+past[3]+'</span></span>':'<span class="screen-why first">Three databases together</span>');
      panel.appendChild(row);
      register(row,r[0],r[0]+': '+(i?kept+' of the '+before+' records from the stage before ('+exact(kept/before*100)+'), and '+exact(kept/total*100)+' of the search.':
        'the three databases returned '+total+' records.'));
    });
    return f.insight.replace('{share}',exact(final/total*100));
  }
  function baseline(panel,min,max,ticks) {
    return '<span class="measure-axis" aria-hidden="true">'+ticks.map(t=>
      '<span class="'+(t===70?'goal-tick':'')+'" style="left:'+position(t,min,max)+'">'+t+'%</span>').join('')+'</span>';
  }
  function guides(min,max,ticks) {
    return ticks.map(t=>'<i class="grid-guide'+(t===70?' is-rule':'')+'" style="left:'+position(t,min,max)+'"></i>').join('');
  }
  function procedures(panel,f,register) {
    const min=60, max=100, ticks=[60,70,80,90,100], who=['Everyone attends','Delegation','No delegation'];
    panel.innerHTML='<div class="reading-key"><span class="bench">Full attendance</span><span class="with">With delegation</span><span class="without">Without delegation</span><span class="limit">70% majority</span></div>'+
      '<div class="proc-head"><span>Decision rule</span>'+baseline(panel,min,max,ticks)+'<span>Support</span></div>';
    const arrangements=new Map();
    for(const r of f.rows) {
      const [setting,rule]=r[0].split(', ');
      if(!arrangements.has(rule)) arrangements.set(rule,[]);
      arrangements.get(rule).push({setting,r});
    }
    for (const [rule,rows] of arrangements) {
      rows.sort((a,b)=>who.indexOf(a.setting)-who.indexOf(b.setting));
      const block=document.createElement('div');
      block.className='proc-block'; block.innerHTML='<h4>'+cap(rule)+'</h4>';
      panel.appendChild(block);
      for(const {setting,r} of rows) {
        const [title,mean,low,high,n]=r, row=document.createElement('button'), bench=low===null;
        const idx=who.indexOf(setting);
        row.className='procedure '+['bench','with','without'][idx];
        row.innerHTML='<span class="setting">'+['Full attendance','With delegation','Without delegation'][idx]+'</span>'+
          '<span aria-hidden="true" class="measure">'+guides(min,max,ticks)+
          (bench?'':'<i class="span-range" style="left:'+position(low,min,max)+';width:'+position(high-low,0,max-min)+'"></i>')+
          '<i class="mean-mark" style="left:'+position(mean,min,max)+'"></i></span>'+
          '<b>'+exact(mean)+'</b><span class="sr">'+(bench?'Single run':'Range '+exact(low)+' to '+exact(high)+' over '+n+' runs')+'</span>';
        block.appendChild(row);
        register(row,title,cap(rule)+' · '+(bench?'Full attendance gave '+exact(mean)+' in one benchmark run.':(idx===1?'With':'Without')+' delegation, support averaged '+exact(mean)+' across '+n+' runs. The range was '+exact(low)+' to '+exact(high)+'.'),setting);
      }
    }
    return f.insight;
  }
  function choices(panel,f,register) {
    const ticks=[50,60,70,80,90,100], min=50,max=100;
    panel.innerHTML='<div class="reading-key"><span class="without">Without delegation</span><span class="with">With delegation</span><span class="limit">70% majority</span></div>'+
      '<div class="pair-head"><span>Available options</span>'+baseline(panel,min,max,ticks)+'<span>Without</span><span>With</span></div>';
    f.rows.forEach(([title,a,b,win])=>{
      const row=document.createElement('button'), x=position(a,min,max), y=position(b,min,max);
      row.className='option-pair';
      row.innerHTML='<span class="options-title">'+title+'<small>'+win+'</small></span>'+
        '<span aria-hidden="true" class="measure">'+guides(min,max,ticks)+
        '<i class="difference" style="left:'+x+';width:'+position(b-a,0,max-min)+'"></i>'+
        '<i class="mean-mark without" style="left:'+x+'"></i><i class="mean-mark with" style="left:'+y+'"></i></span>'+
        '<b class="without"><span>Without </span>'+exact(a)+'</b><b class="with"><span>With </span>'+exact(b)+'</b>';
      panel.appendChild(row);
      register(row,title,title+' · The two reported means differ by '+(b-a).toFixed(1)+' percentage points. '+win+'.');
    });
    return f.insight;
  }

  function render(host, first) {
    var data = host.__data || (host.__data = JSON.parse(host.querySelector("script").textContent));
    const layout = {flow:screening,coverage,procedures,slip:choices}[data.type];
    if(layout){ if(!host.querySelector('.reading')) reading(host,data,layout); return; }
    if (!DRAW[data.type]) return;
    clear(host); DRAW[data.type](host, data, Math.max(270, Math.round(host.clientWidth))).finish(first);
  }

  /* ---- charts of the models */

  /* The same runs under two settings. Each run is a disc in both rows, joined by a line, so
     a comparison stays a comparison of like with like. A strong line joins the two means.
     rows: { name, note, values (0 to 1, or null for a run without a result), color }; o.run names a run. */
  function repeats(host, title, rows, o) {
    o = o || {}; clear(host); var W = Math.round(host.clientWidth), small = W < 560, two = rows.length > 1, side = o.missing ? (small ? 78 : 124) : 0, off = small ? 24 : 30, xe = W - side - 12, room = small ? 62 : 74, gap = small ? 74 : 86, R = small ? 3.7 : 4.6, pitch = R * 2 + 0.5, ya = 32 + room, yb = ya + gap, H = (two ? yb + room + 62 : ya + 54), S = new Sheet(host, W, H, title + ". Use the arrow keys to read single runs."), from = o.from || 0, X = scale(from, 1, 10, xe), n = rows[0].values.length, spots = [[], []];
    var last = two ? yb + room : ya, axis = two ? H - 6 : ya + 48;
    var ticks = [], step = from >= 0.4 ? 0.1 : 0.25; for (var z = from; z < 1.001; z += step) ticks.push(Math.round(z * 100) / 100);
    ticks.forEach(function (t, i) { rule(S.under, X(t), ya - room, X(t), last); if (small && i && t < 1 && t !== 0.5 || o.threshold && Math.abs(t - o.threshold) < 0.12 && Math.abs(X(t) - X(o.threshold)) < 90) return; tick(S.back, i === 0 ? 0 : t === 1 ? X(t) + 10 : X(t), axis, Math.round(t * 100) + "%", { anchor: i === 0 ? "start" : t === 1 ? "end" : "middle" }); });
    if (o.threshold) { threshold(S.under, X(o.threshold), ya - room, last); tick(S.back, X(o.threshold), axis, o.threshold * 100 + (small ? "%" : "% majority"), { weight: 740 }); } if (o.missing) tick(S.back, xe + off, axis, o.missing, { anchor: "start" });
    rows.forEach(function (row, q) {
      var y = q ? yb : ya, s = q ? 1 : -1, bins = {}, lost = 0, t; rule(S.back, X(from), y, X(1), y, { stroke: C.axis, w: 1.6 }); if (o.missing) rule(S.back, xe + off, y, W, y, { stroke: C.axis, w: 1.6 });
      t = label(S.back, 0, q ? yb + room + 27 : 16, row.name, { weight: 720, size: 16 }); var tw = t.getComputedTextLength(), nt = label(S.back, small ? W : tw + 16, q ? yb + room + 27 : 16, row.note, { fill: C.ink2, size: 15, weight: 560, anchor: small ? "end" : "start" }); if (small && nt.getComputedTextLength() + tw + 10 > W) nt.remove();
      row.values.forEach(function (v, i) { if (v === null) return; var b = Math.round((X(v) - X(from)) / pitch); (bins[b] = bins[b] || []).push(i); });
      Object.keys(bins).forEach(function (b) { var d = Math.min(pitch, (room - 4) / bins[b].length); bins[b].forEach(function (i, k) { spots[q][i] = [X(from) + b * pitch, y + s * (R + 2.5 + k * d), X(row.values[i])]; }); });
      row.values.forEach(function (v, i) { if (v !== null) return; var per = small ? 6 : 9; spots[q][i] = [xe + off + 5 + (lost % per) * pitch, y + s * (R + 2.5 + Math.floor(lost / per) * pitch), xe + off + 5 + (lost % per) * pitch, 1]; lost++; });
    });
    var got = rows.map(function (r) { return r.values.filter(function (v) { return v !== null; }); }), m = got.map(function (g) { return g.length ? A.mean(g) : null; });
    for (var i = 0; i < n; i++) (function (i) {
      var text = rows.map(function (r) { return [r.color, r.name, r.values[i] === null ? (o.missing || "-").toLowerCase() : Math.round(r.values[i] * 100) + "%"]; });
      S.mark([spots[0][i][0], ya - room, 1, 1], (o.run || "Run") + " " + (i + 1), text, function (g) {
        if (two) { var a = spots[0][i], b = spots[1][i], up = rows[1].values[i] !== null && rows[1].values[i] >= rows[0].values[i]; el("path", { d: "M" + a[2] + " " + (ya + 3) + "C" + a[2] + " " + (ya + gap * 0.5) + " " + b[2] + " " + (yb - gap * 0.5) + " " + b[2] + " " + (yb - 3), fill: "none", stroke: up ? C.primaryMark : C.reference, "stroke-width": 1, "class": "thread-line" }, g); }
        rows.forEach(function (r, q) { var p = spots[q][i]; el("circle", { cx: p[0], cy: p[1], r: R, fill: p[3] ? PAPER : r.color, stroke: p[3] ? C.grey : PAPER, "stroke-width": p[3] ? 1.5 : 0.8 }, g); });
      }); S.marks[i].x = spots[0][i][2];
    })(i);
    /* the means */
    var over = S.front; if (m[0] !== null && two && m[1] !== null) rule(over, X(m[0]), ya, X(m[1]), yb, { stroke: PAPER, w: 9 });
    if (m[0] !== null && two && m[1] !== null) rule(over, X(m[0]), ya, X(m[1]), yb, { stroke: C.ink, w: 2.4, cap: "round" });
    /* the name of a mean stands on the side its line does not take */
    m.forEach(function (v, q) {
      if (v === null) return; var y = q ? yb : ya, x = X(v), w = small ? 72 : 82, other = two && m[1 - q] !== null ? m[1 - q] - v : 0, left = other > 0; if (left && x < w) left = false; if (!left && x + w + 14 > W) left = true;
      el("circle", { cx: x, cy: y, r: 5.6, fill: PAPER, stroke: C.ink, "stroke-width": 2.4 }, over); label(over, x + (left ? -13 : 13), q ? y - 11 : y + 22, "mean " + Math.round(v * 100) + "%", { weight: 720, size: small ? 14 : 15.5, anchor: left ? "end" : "start" });
    });
    S.near = function (x, y) { var b = -1, bd = 26; for (var i = 0; i < n; i++) { for (var q = 0; q < rows.length; q++) { var p = spots[q][i], d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = i; } } if (two && y > ya && y < yb) { var u = A.ease((y - ya) / gap), z = Math.abs(spots[0][i][2] + (spots[1][i][2] - spots[0][i][2]) * u - x) + 5; if (z < bd) { bd = z; b = i; } } } return b; };
    S.finish(false); return S;
  }

  /* Lines over time with a reading at every step. series: { name, color, values, width, faint, short }.
     With o.gap the space between two series is filled and named. */
  function lineplot(host, title, series, o) {
    clear(host); var W = Math.round(host.clientWidth), small = W < 560; if (small && o.ends) legend(host, series.map(function (s) { return ["line", s.color, s.name]; })); var H = (o.height || 270) + (o.strip ? 34 : 0), strip = o.strip ? 34 : 0, side = o.ends ? (small ? 58 : o.side || 170) : 14, n = o.count, S = new Sheet(host, W, H, title + ". Use the arrow keys to read values."), X = scale(0, n - 1, 60, W - side), Y = scale(0, 1, H - 34 - strip, 14);
    (o.ticks || [0, 0.5, 1]).forEach(function (t) { rule(S.under, 50, Y(t), W - side + 8, Y(t), t === 0 ? { stroke: C.axis, w: 1.6 } : {}); tick(S.back, 42, Y(t) + 5, t * 100 + "%", { anchor: "end" }); });
    o.labels.forEach(function (q) { if (small && q[2]) return; tick(S.back, X(q[0]), H - 9 - strip, q[1], { anchor: q[3] || "middle" }); });
    if (o.strip) { var w0 = (X(1) - X(0)) / 2; rule(S.back, X(0) - w0, H - 13, X(n - 1) + w0, H - 13, { stroke: C.rule, w: 3 }); o.strip.values.forEach(function (v, i) { if (v) el("rect", { x: X(i) - w0, y: H - 16.5, width: w0 * 2 + 0.6, height: 7, fill: o.strip.color }, S.data); }); label(S.back, small ? 0 : X(n - 1) + w0 + 12, small ? H + 8 : H - 8, o.strip.name, { size: 14.5, weight: 600, fill: C.ink2 }); }
    if (o.gap) { var a = series[0].values, b = series[1].values; S.paint(S.under, "M" + a.map(function (v, i) { return X(i) + " " + Y(v); }).join("L") + "L" + b.map(function (v, i) { return X(n - 1 - i) + " " + Y(b[n - 1 - i]); }).join("L") + "Z", C.primaryPale, 0.6); }
    var ends = [];
    series.forEach(function (s) {
      var pts = s.values.map(function (v, i) { return X(i) + " " + Y(v); }), last = s.values.length - 1;
      if (pts.length > 1) { el("path", { d: "M" + pts.join("L"), fill: "none", stroke: PAPER, "stroke-width": (s.width || 3) + 3, "stroke-linejoin": "round" }, S.data); el("path", { d: "M" + pts.join("L"), fill: "none", stroke: s.color, "stroke-width": s.width || 3, "stroke-linejoin": "round", "stroke-linecap": "round" }, S.data); }
      ends.push({ s: s, y: Y(s.values[last]), at: Y(s.values[last]), x: X(last), v: s.values[last] });
    });
    ends.forEach(function (e) { disc(S.data, e.x, e.y, 7.4, e.s.color); });
    if (o.ends) {
      ends.sort(function (a, b) { return a.y - b.y; }); ends.forEach(function (e, i) { if (i && e.at - ends[i - 1].at < 23) e.at = ends[i - 1].at + 23; }); if (ends[ends.length - 1].at > H - 38 - strip) ends.forEach(function (e, i) { e.at = Math.min(e.at, H - 38 - strip - (ends.length - 1 - i) * 23); });
      ends.forEach(function (e) { label(S.data, e.x + 15, e.at + 6, Math.round(e.v * 100) + "%", { cls: "num", size: 18 }); if (!small && !o.bare) label(S.data, e.x + 66, e.at + 5, e.s.name, { size: 15, weight: e.s.faint ? 540 : 700 }); });
    }
    if (o.gap && !small) { var g = Math.round(series[0].values[n - 1] * 100) - Math.round(series[1].values[n - 1] * 100), h = Y(series[1].values[n - 3]) - Y(series[0].values[n - 3]); if (Math.abs(h) > 34) note(S.back, X(n - 3) - 6, (Y(series[1].values[n - 3]) + Y(series[0].values[n - 3])) / 2 + 6, o.gap(g), 40, { anchor: "middle" }); }
    var seen = Math.max.apply(null, series.map(function (s) { return s.values.length; }));
    for (var i = 0; i < seen; i++) (function (i) {
      var w = X(1) - X(0); S.mark([X(i) - w / 2, 0, w, H - 28 - strip], o.at(i), series.map(function (s) { return [s.color, s.short || s.name, Math.round(s.values[i] * 100) + "%"]; }), function (g) { rule(g, X(i), 10, X(i), Y(0), { stroke: C.ink2, w: 1.6 }); series.forEach(function (s) { disc(g, X(i), Y(s.values[i]), 7, s.color); }); g.setAttribute("opacity", 0); });
      S.marks[i].keep = true; S.marks[i].x = X(i);
    })(i);
    S.finish(false); return S;
  }

  var hosts = Array.prototype.slice.call(document.querySelectorAll(".plot[data-chart]"));
  hosts.forEach(function (h) { render(h, true); });
  A.onResize(function () { hosts.forEach(function (h) { render(h, false); }); });
  window.addEventListener("beforeprint", function () { document.querySelectorAll(".plot g[clip-path]").forEach(function (n) { n.removeAttribute("clip-path"); }); });

  /* A number in the text points at its mark: <a href="#fig-x" data-mark="start of the title">. */
  document.querySelectorAll("a[data-mark]").forEach(function (a) {
    function on(quiet) { var f = document.querySelector(a.hash + " .plot"), S = f && f.__sheet, k = a.dataset.mark; if (!S) return; for (var i = 0; i < S.marks.length; i++) if (S.marks[i].title.indexOf(k) === 0) { S.show(i, undefined, quiet === true); return; } }
    function off() { var f = document.querySelector(a.hash + " .plot"); if (f && f.__sheet) f.__sheet.hide(); }
    a.addEventListener("pointerenter", on); a.addEventListener("focus", on); a.addEventListener("pointerleave", off); a.addEventListener("blur", off); a.addEventListener("click", function () { setTimeout(on, 700); });
  });
  window.Charts = { Sheet: Sheet, el: el, label: label, rule: rule, disc: disc, ring: ring, scale: scale, lines: lines, note: note, repeats: repeats, lineplot: lineplot };
})();
