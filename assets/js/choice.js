/* choice.js: the same thirty preferences under a vote and under separate choices.
   A conceptual illustration. The 70% rule follows Study 3; the 40% is invented. */
(function () {
  "use strict";
  var A = window.Art, D = window.Draw, host = document.querySelector('[data-demo="choice"]'); if (!host) return;
  var N = 30, box = document.createElement("div"); host.appendChild(box);
  box.innerHTML = '<div class="duo-control">' + A.range("share", "Homes that want to leave gas", 0, 30, 1, 18) + '<div class="gates" aria-hidden="true"><span data-gate="12" style="left:40%">12 homes<br>heat network</span><span data-gate="21" style="left:70%">21 homes<br>70% vote</span></div></div>' +
    '<div class="duo"><div><h3>One building, one vote</h3><canvas data-a role="img" aria-label="An apartment building with thirty windows"></canvas><p class="out" data-oa role="status"></p></div>' +
    '<div><h3>One street, thirty choices</h3><canvas data-b role="img" aria-label="A street with thirty homes"></canvas><p class="out" data-ob role="status"></p></div></div>' +
    A.key([["cell", "#93b7d9", "Leaves gas"], ["cell", "#cbc5dc", "Stays as it is"], ["under", A.C.gold, "Wanted to leave gas, but cannot"]]);
  var s = box.querySelector("#share"), ca = box.querySelector("[data-a]"), cb = box.querySelector("[data-b]"), oa = box.querySelector("[data-oa]"), ob = box.querySelector("[data-ob]"), order = A.rng(8).shuffle(Array.apply(null, Array(N)).map(function (_, i) { return i; })), rank = [], litA = [], litB = [], g1, g2, W, H, ready, raf, WALL = [A.hex("#cdc7de"), A.hex("#8fb1d9")], PANE = [A.hex("#cbc5dc"), A.hex("#8fb1d9")];
  order.forEach(function (h, i) { rank[h] = i; }); for (var i = 0; i < N; i++) { litA.push(0); litB.push(0); }
  A.tracks(box);
  function draw() {
    var n = +s.value, i; if (!ready) return; var net = n >= 12, base = H - 14, bw = Math.min(W - 46, H * 1.28), bx = (W - bw) / 2, col = 10, w = (W - 8) / col, gap = (H - 22 - 3 * w * 1.38) / 3;
    g1.clearRect(0, 0, W, H); D.ground(g1, 0, W, base, 14); D.tree(g1, bx - 12, base, H * 0.5, 0); D.tree(g1, bx + bw + 10, base, H * 0.62, 7);
    D.flats(g1, bx, base, bw, H - 32, 6, 5, function (i) { return { lit: 0, wash: 1, tint: A.mix(PANE[0], PANE[1], litA[i]), under: rank[i] < n ? 1 - litA[i] : 0 }; }); D.hedge(g1, bx + bw * 0.03, base, bw * 0.15, H * 0.045, 1);
    g2.clearRect(0, 0, W, H);
    for (var row = 0; row < 3; row++) {
      var y = (row + 1) * (w * 1.38 + gap) + 4, deep = y + Math.min(9, gap * 0.36); D.ground(g2, 0, W, y, gap * 0.7);
      if (net) [[4.4, A.C.primarySoft]].forEach(function (q) { g2.strokeStyle = q[1]; g2.lineWidth = q[0]; g2.lineCap = "round"; g2.beginPath(); g2.moveTo(6, deep); g2.lineTo(W - 6, deep); g2.stroke(); });
      for (i = 0; i < col; i++) { var k = row * col + i; D.gable(g2, 4 + (i + 0.5) * w, y, w, (i * 3 + row * 2) % 8, litB[k], A.mix(WALL[0], WALL[1], litB[k]), rank[k] < n ? 1 - litB[k] : 0); }
    }
  }
  function run() {
    var n = +s.value, pass = n >= 21, net = n >= 12, p = Math.round(n / N * 100); box.querySelector("output").textContent = n + " of 30 (" + p + "%)"; box.querySelectorAll("[data-gate]").forEach(function (e) { e.classList.toggle("met", n >= +e.dataset.gate); });
    oa.textContent = pass ? "The plan reaches 70% and passes. All 30 homes leave gas" + (n < N ? ", including " + (N - n) + " that voted no." : ".") : n === 0 ? "Nobody asks for a change." : "The plan misses 70%. No home changes, although " + n + " wanted to.";
    ob.textContent = net ? "Enough homes for a heat network. " + (n === N ? "All 30 connect." : n + " connect and " + (N - n) + " stay on gas. Nobody decided this for the street.") : n === 0 ? "Nobody asks for a change." : "Too few homes for a heat network, so it is not built. The " + n + " that wanted it cannot connect.";
    cancelAnimationFrame(raf);
    (function f() { var busy = false; for (var i = 0; i < N; i++) { var a = pass ? 1 : 0, b = net && rank[i] < n ? 1 : 0; if (A.reduced) { litA[i] = a; litB[i] = b; } litA[i] += (a - litA[i]) * 0.14; litB[i] += (b - litB[i]) * 0.14; if (Math.abs(a - litA[i]) > 0.01 || Math.abs(b - litB[i]) > 0.01) busy = true; else { litA[i] = a; litB[i] = b; } } draw(); if (busy) raf = requestAnimationFrame(f); })();
  }
  function size() { W = Math.round(ca.parentNode.clientWidth); H = Math.round(Math.max(W * 0.56, (W - 8) / 10 * 1.38 * 3 + 66)); g1 = A.fit(ca, W, H); g2 = A.fit(cb, W, H); run(); }
  s.addEventListener("input", run);
  A.whenSeen(host, function () { D.ready(function () { ready = 1; size(); }); }, "400px"); A.onResize(function () { if (ready) size(); });
  run();
})();
