/* demo-neighborhood.js: 52 synthetic homes, a heat supplier and a grid limit.
   The model is window.Models.Street (thesis Appendix 6-B, defaults of Table B.1).
   The street is drawn as a section: eight terraces, and the heat pipe in the ground. */
(function () {
  "use strict";
  var A = window.Art, M = window.Models, D = window.Draw, host = document.querySelector('[data-demo="neighborhood"]'); if (!host) return;
  var REPEATS = 60, SEED0 = 101, N = 52, C = A.C, ROOF = ["#e2e6ee", "#8eb2d8", "#c2bbd4"].map(A.hex), NAME = ["is waiting", "has district heating", "has a heat pump"];
  host.innerHTML = '<div class="controls">' + A.range("pe", "Electricity price", 0.10, 0.40, 0.01, 0.25, ["€0.10", "€0.40"]) + A.range("tdh", "Heat tariff", 20, 100, 5, 40, ["€20", "€100"]) +
    A.choice("int", "The supplier counts", [["1", "Interested homes too"], ["0", "Only homes that chose it"]]) + A.choice("soc", "Neighbors influence each other", [["90", "Yes"], ["0", "No"]]) + "</div>" +
    A.transport("Play 25 rounds", "Round", 24, [A.button("new", "New draws", "bare", "again"), A.button("keep", "Keep for comparison", "bare", "keep"), A.button("reset", "Reset", "bare")]) +
    '<div class="stagebox"><h3 data-title>Round 1</h3><canvas data-street tabindex="0" role="img" aria-label="Eight terraces of homes above the pipe of the heat network. The color of a roof shows the heating choice, and homes with district heating are connected to the pipe. Use the arrow keys to read single homes."></canvas>' +
    A.key([["roof", "#8eb2d8", "District heating"], ["roof", "#c2bbd4", "Heat pump"], ["roof", "#e2e6ee", "Waiting"], ["line", C.primarySoft, "Heat network on offer"], ["dash", C.grey, "Not on offer"]]) + '<p class="said" role="status"></p>' +
    '<div class="repeats"><h3>This run, round by round</h3><div class="plot" data-time></div></div>' +
    '<div class="repeats"><h3>Sixty runs with these settings</h3><div class="plot" data-rep></div><p data-all role="status"></p></div></div>';
  function $(q) { return host.querySelector(q); }
  var street = $("[data-street]"), time = $("[data-time]"), rep = $("[data-rep]"), said = $(".said"), all = $("[data-all]"), title = $("[data-title]"), pe = $("#pe"), tdh = $("#tdh"), play = $('[data-do="play"] span');
  var S = new M.Street(A.rng(3)), R, t = 0, seed = SEED0, W, H, g, spot = [], mixs = [], ready = false, run = false, acc = 0, cancel, sums, base, pipe = 0, focus = -1, rowsAt = [];
  var line = A.Timeline(host, function (v) { if (!R) return; run = false; t = v; jump(); var end = t >= R.hist.length - 1; A.relabel(play, end ? "Play again" : t ? "Go on" : "Play 25 rounds"); said.textContent = end ? result() : "Paused in round " + (t + 1) + "."; });
  var kept = new A.Kept($(".stagebox"), ["Electricity", "Heat tariff", "Supplier counts", "Neighbors", "District heating, mean share", "Network on offer"], "Your comparison, 60 runs each");
  function set() { return { pe: +pe.value, tdh: +tdh.value, interest: A.picked(host, "int") === "1", social: +A.picked(host, "soc") }; }

  /* eight terraces; homes share their walls, as in the street of the study */
  function ground() {
    var small = W < 640, per = small ? 1 : 2, cw = W / per, hw = Math.min((cw - (small ? 16 : 44)) / 7, 66), rh = hw * 1.15 + hw * 0.32 + (small ? 34 : 42); H = Math.round(8 / per * rh + 2); g = A.fit(street, W, H); spot = []; rowsAt = [];
    M.ROWS.forEach(function (m, row) { var ox = (small ? 0 : (row % 2) * cw + (row % 2 ? 22 : 0)) + (small ? 8 : 8), y = (Math.floor(row / per) + 1) * rh - (small ? 26 : 32); rowsAt.push({ x: ox, y: y, w: hw, n: m, end: ox + 7 * hw }); for (var i = 0; i < m; i++) spot.push({ x: ox + i * hw, y: y, w: hw, row: row }); });
  }
  function paint() {
    if (!R || !ready) return; g.clearRect(0, 0, W, H); var h = R.hist[t], k = 0;
    rowsAt.forEach(function (r, row) {
      var y = r.y, deep = y + r.w * 0.27, first = k, homes = [], i; D.ground(g, r.x - 8, r.end + 8, y, r.w * 0.45);
      for (i = 0; i < r.n; i++, k++) { var m = mixs[k], c = [0, 1, 2].map(function (q) { return m[0] * ROOF[0][q] + m[1] * ROOF[1][q] + m[2] * ROOF[2][q]; }); homes.push({ roof: c, lit: 0.66 * (m[1] + m[2]), pump: m[2] }); }
      if (r.n < 7) { D.tree(g, r.x + 6.32 * r.w, y, r.w * 1.18, row); D.tree(g, r.x + 6.78 * r.w, y, r.w * 0.86, row + 3); }
      /* the pipe under the street, and a connection for every home that uses it */
      g.lineCap = "round"; if (pipe < 0.98) { g.globalAlpha = 1 - pipe; g.strokeStyle = C.grey; g.lineWidth = 2.2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(r.x - 4, deep); g.lineTo(r.end + 4, deep); g.stroke(); g.setLineDash([]); }
      if (pipe > 0.02) { [[4.4, C.primarySoft]].forEach(function (s) { g.strokeStyle = s[1]; g.globalAlpha = pipe; g.lineWidth = s[0]; g.beginPath(); g.moveTo(r.x - 4, deep); g.lineTo(r.end + 4, deep); g.stroke(); for (i = 0; i < r.n; i++) { var on = mixs[first + i][1]; if (on < 0.05) continue; g.globalAlpha = pipe * on; g.lineWidth = s[0] * 0.72; g.beginPath(); g.moveTo(r.x + (i + 0.5) * r.w, deep); g.lineTo(r.x + (i + 0.5) * r.w, y + 2); g.stroke(); } }); }
      g.globalAlpha = 1; g.lineCap = "butt"; D.terrace(g, r.x, y, r.w, homes, row);
      if (focus >= first && focus < k) { var p = spot[focus]; A.box(g, p.x - 1, y - r.w * 1.17, r.w + 2, r.w * 1.17 + 2, 6, null, C.ink, 2); }
    });
    line.set(t, "Round " + (t + 1) + " of 25"); title.textContent = "Round " + (t + 1) + ": " + (h.available ? "the network is on offer" : "the network is not on offer");
  }
  function lines() {
    function of(s) { return R.hist.slice(0, t + 1).map(function (h) { return h.state.filter(function (z) { return z === s; }).length / N; }); }
    window.Charts.lineplot(time, "Share of homes per heating choice over 25 rounds", [{ name: "Waiting", color: C.grey, values: of(0), width: 2.8, faint: 1 }, { name: "Heat pump", color: C.reference, values: of(2), width: 3.6 }, { name: "District heating", color: C.primaryInk, values: of(1), width: 3.6 }],
      { count: R.hist.length, height: 250, ends: true, side: 196, ticks: [0, 0.5, 1], strip: { name: "Network on offer", color: C.primarySoft, values: R.hist.slice(0, t + 1).map(function (h) { return h.available; }) }, labels: [[0, "Round 1", false, "start"], [9, "10", true], [R.hist.length - 1, time.clientWidth < 330 ? "Round 25" : "Round 25, final choice", false, "end"]], at: function (i) { return "Round " + (i + 1); } });
  }
  function result() {
    var e = R.hist[R.hist.length - 1].state, a = e.filter(function (s) { return s === 1; }).length, b = e.filter(function (s) { return s === 2; }).length, w = N - a - b;
    return (R.available ? "The network stays on offer to the end. " : "The network is not on offer at the end. ") + (a ? a + " homes choose district heating and " + b + " a heat pump." : b + " homes choose a heat pump.") + (w ? " " + w + " more wanted a heat pump, but the grid has no room for them." : "");
  }
  function goal() { return R.hist[t].state; }
  function jump() { mixs = goal().map(function (s) { return [0, 1, 2].map(function (q) { return q === s ? 1 : 0; }); }); pipe = R.hist[t].available ? 1 : 0; paint(); lines(); }
  function stop(end) { run = false; A.relabel(play, end ? "Play again" : "Go on"); if (end) said.textContent = result(); }
  function start() { if (!R) return; if (t >= R.hist.length - 1) { t = 0; jump(); } if (A.reduced) { t = R.hist.length - 1; jump(); stop(true); return; } run = true; acc = 0; A.relabel(play, "Pause"); said.textContent = "Households weigh price, comfort, what their neighbors choose and what is on offer."; }

  function many(o, done) { var v = [], av = 0; return A.portions(REPEATS, 6, function (i) { var q = S.run(o, A.rng(3000 + i)); v.push(q.dh); if (q.available) av++; }, function () { done({ v: v, av: av }); }); }
  function compare() {
    if (cancel) cancel(); var o = set(); cancel = many(o, function (s) { sums = s; if (!base) cancel = many({}, function (b) { base = b; plot(); }); else plot(); });
  }
  function isBase() { var o = set(); return o.pe === 0.25 && o.tdh === 40 && o.interest && o.social === 90; }
  function plot() {
    var f = function (s) { return "network on offer in " + s.av + " of 60"; }, list = [{ name: "Your settings", note: f(sums), values: sums.v, color: C.primarySoft }]; if (!isBase()) list.unshift({ name: "Default settings", note: f(base), values: base.v, color: C.referenceSoft }); window.Charts.repeats(rep, "Share of homes with district heating in sixty runs, for your settings and the defaults", list);
    all.textContent = "Each dot is one run, placed by the share of homes that end with district heating. With your settings the share is " + Math.round(A.mean(sums.v) * 100) + "% on average, and the network is on offer at the end of " + sums.av + " of 60 runs.";
  }
  function change() {
    $('output[for="pe"]').textContent = "€" + (+pe.value).toFixed(2) + " per kWh"; $('output[for="tdh"]').textContent = "€" + tdh.value + " per MWh"; if (!W) return;
    R = S.run(set(), A.rng(seed)); t = 0; jump(); run = false; A.relabel(play, "Play 25 rounds"); compare();
  }
  function size() { W = Math.round(street.parentNode.clientWidth) ; ground(); if (R) { jump(); if (sums && base) plot(); } }
  [pe, tdh].forEach(function (e) { e.addEventListener("input", change); e.addEventListener("change", start); });
  host.addEventListener("change", function (e) { if (e.target.type === "radio") { change(); start(); } });
  host.addEventListener("click", function (e) {
    var b = e.target.closest("[data-do]"); if (!b) return; var d = b.dataset.do, o = set();
    if (d === "play") { if (run) stop(); else start(); }
    if (d === "new") { seed++; R = S.run(o, A.rng(seed)); t = 0; jump(); start(); }
    if (d === "reset") { seed = SEED0; pe.value = 0.25; tdh.value = 40; A.track(pe); A.track(tdh); $('input[name="int"]').checked = $('input[name="soc"]').checked = true; kept.clear(); change(); start(); }
    if (d === "keep" && sums) kept.add(["€" + o.pe.toFixed(2), "€" + o.tdh, o.interest ? "Interested homes too" : "Only chosen", o.social ? "Yes" : "No", Math.round(A.mean(sums.v) * 100) + "%", sums.av + " of 60 runs"]);
  });
  /* one home: what it has now, and how often it changed its mind */
  function follow(i) {
    if (i === focus || !R) return; focus = i; paint(); if (i < 0) { said.textContent = t >= R.hist.length - 1 ? result() : run ? "Households weigh price, comfort, what their neighbors choose and what is on offer." : "Paused in round " + (t + 1) + "."; return; }
    var s = R.hist.slice(0, t + 1).map(function (h) { return h.state[i]; }), n = s.filter(function (q, k) { return k && q !== s[k - 1]; }).length, now = s[t], next = S.adj[i].filter(function (j) { return R.hist[t].state[j] === now; }).length;
    said.textContent = "This home " + NAME[now] + " in round " + (t + 1) + (n ? " and has changed its choice " + (n === 1 ? "once" : n === 2 ? "twice" : n + " times") : " and has not changed its choice") + ". " + (next ? next + " of its " + S.adj[i].length + (S.adj[i].length === 1 ? " direct neighbor does" : " direct neighbors do") + " the same." : "No direct neighbor does the same.");
  }
  function pointer(e) { if (!spot.length || e.type === "pointerleave") { follow(-1); return; } var b = street.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H, best = -1; spot.forEach(function (p, i) { if (x >= p.x && x < p.x + p.w && y > p.y - p.w * 1.2 && y < p.y + 6) best = i; }); follow(best); }
  ["pointermove", "pointerdown", "pointerleave"].forEach(function (n) { street.addEventListener(n, pointer); });
  street.addEventListener("keydown", function (e) { var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { follow((focus + d + N) % N); e.preventDefault(); } }); street.addEventListener("blur", function () { follow(-1); });
  A.tracks(host); change();
  A.whenSeen(host, function () { D.ready(function () { ready = true; size(); change(); start(); }); }, "0px 0px -20% 0px");
  A.loop(street, function (now, dt) {
    if (!R || !ready || !mixs.length) return; var busy = false; if (run) { acc += dt; if (acc > 0.26) { acc = 0; if (t < R.hist.length - 1) { t++; lines(); busy = true; } else stop(true); } }
    var s = goal(), p = R.hist[t].available ? 1 : 0; mixs.forEach(function (m, i) { for (var q = 0; q < 3; q++) { var d = (s[i] === q ? 1 : 0) - m[q]; if (Math.abs(d) > 0.01) { busy = true; m[q] += d * Math.min(1, dt * 17); } } }); if (Math.abs(p - pipe) > 0.01) { pipe += (p - pipe) * Math.min(1, dt * 6); busy = true; } if (busy) paint();
  });
  A.onResize(function () { if (ready) size(); });
})();
