/* demo-learning.js: thirty owners vote on the same proposal at ten meetings.
   Every owner has the same chances of joining and leaving (thesis Table 4.9).
   Both settings use the same random draws, one per owner and meeting. */
(function () {
  "use strict";
  var A = window.Art, M = window.Models, host = document.querySelector('[data-demo="learning"]'), N = 30, T = 10, REPEATS = 1200;
  var RATE = { alone: { join: 0.238, leave: 0.159 }, board: { join: 0.198, leave: 0.09 } }, C = A.C, YES = "#89afd9", NO = "#bbb2d1", STAY = [C.referencePale, C.primaryPale], LEAVE = "#66b6c2", JOIN = "#4777ae";
  if (host) building(host);
  var small = document.querySelector('[data-demo="belief"]'); if (small) owner(small);

  function building(host) {
    host.innerHTML = '<div class="controls">' + A.choice("who", "Who informs the owners", [["alone", "Only other owners"], ["board", "A board that shares information"]], "alone", "long") +
      A.range("start", "Yes votes at the first meeting", 30, 80, 5, 55, ["9 of 30", "24 of 30"]) + A.range("need", "Majority needed", 50, 80, 5, 70, ["50%", "80%"]) + '<p class="fig-note" data-rates></p></div>' +
      A.transport("Play ten meetings", "Meeting", T - 1, [A.button("new", "New draws", "bare", "again"), A.button("keep", "Keep for comparison", "bare", "keep"), A.button("reset", "Reset", "bare")]) +
      '<div class="stagebox"><div class="views lean"><div><h3 data-title>Meeting 1</h3><canvas data-flat tabindex="0" role="img" aria-label="An apartment building with thirty homes. Lit windows are owners who vote yes at this meeting, and a frame marks a vote that changed. Use the arrow keys to follow single owners."></canvas></div>' +
      '<div><h3>Where the votes go, meeting by meeting</h3><canvas data-grid role="img" aria-label="Ten columns, one per meeting, split into yes votes below and no votes above. Bands between the columns show owners who stay, join or leave."></canvas></div></div>' +
      A.key([["cell", STAY[1], "Stays with yes"], ["cell", JOIN, "Joins"], ["cell", LEAVE, "Leaves"], ["cell", STAY[0], "Stays with no"], ["dash", C.ink, "Majority needed"]]) +
      '<p class="said" role="status"></p>' +
      '<div class="repeats"><h3>How often a majority is reached by each meeting</h3><div class="plot" data-curve></div><p data-all role="status"></p></div></div>';
    function $(q) { return host.querySelector(q); }
    var flat = $("[data-flat]"), grid = $("[data-grid]"), curve = $("[data-curve]"), said = $(".said"), title = $("[data-title]"), play = $('[data-do="play"] span'), start = $("#start"), need = $("#need");
    var seed = 3, R, F, now = 0, seen = 0, lit = [], W, H, GW, g1, g2, ink, G, rect, running = false, acc = 0, cancel, K = null, focus = -1;
    var line = A.Timeline(host, function (m) { if (!G) return; running = false; go(m); lit = R.votes[m].slice(); draw(); stop(); });
    var kept = new A.Kept($(".stagebox"), ["Who informs", "First meeting", "Majority", "Reached by meeting 10"], "Your comparison, " + REPEATS.toLocaleString("en-US") + " buildings each");
    function rate() { return RATE[A.picked(host, "who")]; }
    function build() {
      var q = rate(); R = M.meetings(N, T, start.value / 100, q.join, q.leave, need.value / 100, A.rng(seed * 131)); seen = 0;
      /* places in the columns, counted from the bottom: yes below, no above. Owners who
         change sit next to the border, so only bands of movers cross. */
      F = R.votes.map(function (v, m) {
        function order(other, sign) { var a = v.map(function (_, i) { return i; }), rank = function (i) { var stays = !other || other[i] === v[i]; return v[i] ? (stays ? 0 : 1) : (stays ? 3 : 2); }, pos = []; a.sort(function (x, y) { return rank(x) - rank(y) || x - y; }).forEach(function (i, k) { pos[i] = k; }); return pos; }
        return { yes: v.reduce(function (a, b) { return a + b; }, 0), into: order(m ? R.votes[m - 1] : null), out: order(m < T - 1 ? R.votes[m + 1] : null) };
      });
    }
    function size() {
      W = Math.round(flat.parentNode.clientWidth); GW = Math.round(grid.parentNode.clientWidth); H = Math.round(Math.max(300, Math.min(390, W * 0.9))); g1 = A.fit(flat, W, H); g2 = A.fit(grid, GW, H);
      var narrow = GW < 430, L = 64, rx = narrow ? 40 : 40, w = narrow ? 5 : 6; G = { L: L, w: w, top: 12, bot: H - 54, step: (GW - L - rx - w) / (T - 1), narrow: narrow, x: function (m) { return L + m * this.step; }, y: function (k) { return this.bot - k / N * (this.bot - this.top); } }; river(); draw(); plot();
    }
    /* all ten meetings, drawn once and then uncovered */
    function river() {
      ink = document.createElement("canvas"); var q = A.fit(ink, GW, H), m;
      function band(m, test, a, b, color) { /* owners of one kind lie next to each other on both sides */
        var who = R.votes[m].map(function (_, i) { return i; }).filter(function (i) { return R.votes[m][i] === a && R.votes[m + 1][i] === b; }); if (!who.length) return;
        var p = Math.min.apply(null, who.map(function (i) { return F[m].out[i]; })), r = Math.min.apply(null, who.map(function (i) { return F[m + 1].into[i]; })), n = who.length, x0 = G.x(m) + G.w, x1 = G.x(m + 1), mid = (x0 + x1) / 2;
        q.beginPath(); q.moveTo(x0, G.y(p)); q.bezierCurveTo(mid, G.y(p), mid, G.y(r), x1, G.y(r)); q.lineTo(x1, G.y(r + n)); q.bezierCurveTo(mid, G.y(r + n), mid, G.y(p + n), x0, G.y(p + n)); q.closePath(); q.fillStyle = color; q.fill();
      }
      for (m = 0; m < T - 1; m++) { band(m, 0, 0, 0, STAY[0]); band(m, 0, 1, 1, STAY[1]); q.globalAlpha = 0.9; band(m, 0, 1, 0, LEAVE); band(m, 0, 0, 1, JOIN); q.globalAlpha = 1; }
      for (m = 0; m < T; m++) { var x = G.x(m), y = F[m].yes; A.box(q, x, G.y(y) + 1, G.w, G.bot - G.y(y) - 1, 2.5, C.primarySoft); A.box(q, x, G.top, G.w, G.y(y) - G.top - 1, 2.5, C.referenceSoft); }
    }
    function draw() {
      if (!g1 || !R) return; var i, v = R.votes[now], old = now ? R.votes[now - 1] : v, join = 0, leave = 0, bw = Math.min(W - (W < 400 ? 26 : 70), 460), bh = Math.min(H - 34, bw * 0.92), bx = (W - bw) / 2, D = window.Draw, base = H - 16;
      v.forEach(function (q, i) { if (q > old[i]) join++; if (q < old[i]) leave++; });
      g1.clearRect(0, 0, W, H); D.ground(g1, 0, W, base, 14); D.tree(g1, bx - 8, base, bh * 0.52, 2); D.tree(g1, bx + bw + 6, base, bh * 0.62, 6);
      rect = D.flats(g1, bx, base, bw, bh, 6, 5, function (i) { var moved = v[i] !== old[i]; return { lit: lit[i] || 0, ring: moved || focus === i, ringColor: focus === i ? C.ink : v[i] ? JOIN : LEAVE, dim: focus >= 0 && focus !== i }; }); D.hedge(g1, bx + bw * 0.02, base, bw * 0.16, bh * 0.05, 1); D.hedge(g1, bx + bw * 0.42, base, bw * 0.14, bh * 0.045, 2);
      /* the river of votes, up to this meeting */
      var px = ink.width / GW, cut = G.x(now) + G.w + 1, th = need.value / 100 * N; g2.clearRect(0, 0, GW, H);
      [0, 0.5, 1].forEach(function (t) { g2.strokeStyle = t ? C.hair : C.axis; g2.lineWidth = t ? 1.2 : 1.6; g2.beginPath(); g2.moveTo(G.L - 6, G.y(t * N)); g2.lineTo(G.x(T - 1) + G.w, G.y(t * N)); g2.stroke(); A.text(g2, t * 100 + "%", G.L - 10, G.y(t * N) + 5, { size: 14, align: "right", fill: C.ink2 }); });
      if (seen > now) { g2.globalAlpha = 0.24; g2.drawImage(ink, 0, 0, (G.x(seen) + G.w + 1) * px, ink.height, 0, 0, G.x(seen) + G.w + 1, H); g2.globalAlpha = 1; }
      g2.save(); g2.beginPath(); g2.rect(0, 0, cut, H); g2.clip(); g2.clearRect(G.L, 0, cut - G.L, G.bot + 2); g2.globalAlpha = focus < 0 ? 1 : 0.5; g2.drawImage(ink, 0, 0, GW, H); g2.restore();
      for (i = 0; i < T; i++) { A.text(g2, i + 1, G.x(i) + G.w / 2, G.bot + 21, { size: 14, align: "center", fill: C.ink2, halo: 0 }); if (i <= now) A.text(g2, F[i].yes, G.x(i) + G.w / 2, G.bot + 45, { size: i === now ? 19 : 16, serif: 1, align: "center", fill: F[i].yes >= th - 1e-9 ? C.primaryInk : C.ink, halo: 0 }); }
      A.text(g2, "Meeting", 0, G.bot + 21, { size: 14, fill: C.ink2, halo: 0 }); A.text(g2, "Yes", 0, G.bot + 44, { size: 14, weight: 700, halo: 0 }); var side = G.x(T - 1) + G.w + 9; A.text(g2, "No", side, G.top + 16, { size: 15, weight: 700, halo: 0 }); A.text(g2, "Yes", side, G.bot - 6, { size: 15, weight: 700, halo: 0 });
      g2.strokeStyle = C.ink; g2.lineWidth = 2; g2.setLineDash([6, 5]); g2.beginPath(); g2.moveTo(G.L - 6, G.y(th)); g2.lineTo(G.x(T - 1) + G.w + 4, G.y(th)); g2.stroke(); g2.setLineDash([]); if (th !== N / 2) A.text(g2, need.value + "%", G.L - 10, G.y(th) + 5, { size: 14, weight: 760, align: "right" });
      if (focus >= 0) { /* one owner through all meetings held so far */
        [[6.5, C.paper], [3.2, C.ink]].forEach(function (s) { g2.strokeStyle = s[1]; g2.lineWidth = s[0]; g2.lineJoin = "round"; g2.beginPath(); for (var m = 0; m <= now; m++) { var ya = G.y(F[m].into[focus] + 0.5), yb = G.y(F[m].out[focus] + 0.5), x = G.x(m); if (!m) g2.moveTo(x, yb); else { var mid = x - (G.step - G.w) / 2, yo = G.y(F[m - 1].out[focus] + 0.5); g2.bezierCurveTo(mid, yo, mid, ya, x, ya); } if (m < now) g2.lineTo(x + G.w, yb); else g2.lineTo(x + G.w, ya); } g2.stroke(); });
      }
      line.set(now, "Meeting " + (now + 1) + " of " + T);
      title.textContent = F[now].yes + " of 30 vote yes" + (now ? "; " + join + " joined, " + leave + " left" : "");
    }
    function report() {
      if (focus >= 0) { var mine = R.votes.slice(0, now + 1).map(function (v) { return v[focus]; }), turns = mine.filter(function (q, m) { return m && q !== mine[m - 1]; }).length; said.textContent = "This owner votes " + (mine[now] ? "yes" : "no") + " at meeting " + (now + 1) + (now ? turns ? " and has changed sides " + (turns === 1 ? "once" : turns === 2 ? "twice" : turns + " times") + " so far." : " and has not changed sides so far." : "."); return; }
      var s = R.share[now], first = R.reached === now + 1, last = now === T - 1, p = need.value + "%";
      said.textContent = first ? "The majority of " + p + " is reached for the first time at meeting " + (now + 1) + "." : last ? (R.reached ? "The majority was reached at meeting " + R.reached + ". Votes keep moving after it." : "Ten meetings pass without a majority of " + p + ".") : now === 0 && !running ? "Press play to hold the next meetings. Point at a home to follow its owner." : s >= need.value / 100 - 1e-9 ? "The majority holds." : R.reached && now + 1 > R.reached ? "The majority has slipped away again." : "Not enough votes yet.";
    }
    function go(m) { now = m; seen = Math.max(seen, m); if (A.reduced) lit = R.votes[m].slice(); draw(); report(); }
    function stop() { running = false; A.relabel(play, now >= T - 1 ? "Play again" : "Play ten meetings"); report(); }
    function begin() { if (A.reduced) { go(T - 1); stop(); return; } if (now >= T - 1) go(0); running = true; acc = 0; A.relabel(play, "Pause"); report(); }

    /* share of repeats that reached the majority by each meeting */
    function many() {
      if (cancel) cancel(); var out = { alone: Array(T + 1).fill(0), board: Array(T + 1).fill(0) }, st = start.value / 100, th = need.value / 100;
      cancel = A.portions(REPEATS, 60, function (i) { ["alone", "board"].forEach(function (k) { var q = RATE[k], r = M.meetings(N, T, st, q.join, q.leave, th, A.rng(90000 + i)); if (r.reached) for (var m = r.reached; m <= T; m++) out[k][m]++; }); }, function () { K = out; plot(); });
    }
    function plot() {
      if (!K) return; var pick = A.picked(host, "who"); function share(k) { return K[k].slice(1).map(function (v) { return v / REPEATS; }); }
      window.Charts.lineplot(curve, "Two rising curves, one for owners alone and one with a board", [{ name: "With a board", color: C.primaryInk, values: share("board"), faint: pick !== "board", width: pick === "board" ? 4.6 : 2.8 }, { name: "Only other owners", color: C.reference, values: share("alone"), faint: pick !== "alone", width: pick === "alone" ? 4.6 : 2.8 }],
        { count: T, ends: true, side: 214, height: 290, gap: function (g) { return "The board adds " + g + " points"; }, labels: Array.apply(null, Array(T)).map(function (_, i) { return [i, i ? i + 1 : "Meeting 1", i % 3 !== 0]; }), at: function (i) { return "By meeting " + (i + 1); } });
      $("[data-all]").textContent = "Over " + REPEATS.toLocaleString("en-US") + " simulated buildings, a majority of " + need.value + "% is reached within ten meetings in " + Math.round(K.alone[T] / REPEATS * 100) + "% of cases when owners only have each other (lilac) and in " + Math.round(K.board[T] / REPEATS * 100) + "% with a board (blue).";
    }
    function change() {
      host.querySelector('output[for="start"]').textContent = Math.round(start.value / 100 * N) + " of 30"; host.querySelector('output[for="need"]').textContent = need.value + "%";
      var q = rate(); $("[data-rates]").textContent = "Between two meetings a supporter leaves with a chance of " + (q.leave * 100).toFixed(1) + "%, and an opponent joins with a chance of " + (q.join * 100).toFixed(1) + "%.";
      if (!G) return; /* the pictures are still loading; the settings are read again when they are there */
      build(); river(); running = false; go(0); lit = R.votes[0].slice(); draw(); stop(); many();
    }
    host.addEventListener("input", function (e) { if (e.target.type === "range") change(); }); host.addEventListener("change", function (e) { if (e.target.type === "radio") change(); });
    host.addEventListener("click", function (e) {
      var b = e.target.closest("[data-do]"); if (!b || !G) return; var d = b.dataset.do;
      if (d === "play") { if (running) stop(); else begin(); }
      if (d === "new") { seed++; build(); river(); go(0); begin(); }
      if (d === "reset") { seed = 3; start.value = 55; need.value = 70; host.querySelector('input[value="alone"]').checked = true; host.querySelectorAll('input[type="range"]').forEach(A.track); kept.clear(); change(); }
      if (d === "keep" && K) { var w = A.picked(host, "who"); kept.add([w === "board" ? "A board" : "Other owners", Math.round(start.value / 100 * N) + " of 30", need.value + "%", Math.round(K[w][T] / REPEATS * 100) + "%"]); }
    });
    /* follow one owner in the building and in the river */
    function follow(i) { if (i === focus) return; focus = i; draw(); report(); }
    function home(e) { if (!rect || e.type === "pointerleave") { follow(-1); return; } var b = flat.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H, best = -1; for (var i = 0; i < N; i++) { var r = rect(i); if (x > r[0] - 5 && x < r[0] + r[2] + 5 && y > r[1] - 7 && y < r[1] + r[3] + 7) best = i; } follow(best); }
    function band(e) { if (!R || e.type === "pointerleave") { follow(-1); return; } var b = grid.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * GW, y = (e.clientY - b.top) / b.height * H, m = Math.max(0, Math.min(now, Math.round((x - G.L - G.w / 2) / G.step))), k = Math.floor((G.bot - y) / (G.bot - G.top) * N); follow(k < 0 || k >= N || x > G.x(now) + G.w + 12 ? -1 : (x < G.x(m) + G.w / 2 ? F[m].into : F[m].out).indexOf(k)); }
    [[flat, home], [grid, band]].forEach(function (q) { ["pointermove", "pointerdown", "pointerleave"].forEach(function (n) { q[0].addEventListener(n, q[1]); }); });
    flat.addEventListener("keydown", function (e) { var d = { ArrowRight: 1, ArrowUp: 6, ArrowLeft: -1, ArrowDown: -6 }[e.key]; if (d) { follow((focus + d + N) % N); e.preventDefault(); } }); flat.addEventListener("blur", function () { follow(-1); });
    A.tracks(host);
    A.whenSeen(host, function () { window.Draw.ready(function () { build(); lit = R.votes[0].slice(); size(); change(); if (!A.reduced) setTimeout(begin, 500); }); }, "0px 0px -20% 0px");
    A.loop(flat, function (t, dt) {
      if (!R || !G) return; var busy = false; if (running) { acc += dt; if (acc > 1.1) { acc = 0; if (now < T - 1) go(now + 1); if (now >= T - 1) stop(); } }
      R.votes[now].forEach(function (v, i) { var d = v - (lit[i] || 0); if (Math.abs(d) > 0.01) busy = true; lit[i] = (lit[i] || 0) + d * Math.min(1, dt * 7); }); if (busy) draw();
    });
    A.onResize(function () { if (R) size(); });
  }

  /* One owner: a belief sharpens with every signal, and a vote is still a draw. */
  function owner(host) {
    host.innerHTML = '<div class="transport"><div class="acts">' + A.button("neighbor", "Hear from a neighbor") + A.button("board", "Hear from the board") + A.button("vote", "Draw 20 votes", "quiet", "again") + A.button("reset", "Reset", "bare") + "</div></div>" +
      '<div class="stagebox"><div class="views"><div><h3>What the owner believes</h3><canvas data-b role="img" aria-label="A bell curve of the owner\'s belief about comfort"></canvas></div><div><h3 data-p>Chance of a yes vote</h3><canvas data-v role="img" aria-label="Twenty votes drawn with the same chance"></canvas></div></div>' +
      A.key([["line", C.primaryMark, "Belief now"], ["thin", C.grey, "Before the last signal"], ["dash", C.reference, "What was heard last"]]) + '<p class="said" role="status"></p></div>';
    var cb = host.querySelector("[data-b]"), cv = host.querySelector("[data-v]"), said = host.querySelector(".said"), h3 = host.querySelector("[data-p]"), b, shown, prior, last, heard, r, votes, W, H = 260, g, gv, raf;
    function chance(mu) { return 1 / (1 + Math.exp(-6 * (mu - 0.5))); }
    function draw20() { var p = chance(b.mu); votes = []; for (var i = 0; i < 20; i++) votes.push(r() < p ? 1 : 0); }
    function reset() { r = A.rng(21); b = { mu: 0.35, sd: 0.2 }; shown = { mu: b.mu, sd: b.sd }; prior = last = null; heard = 0; draw20(); said.textContent = "The owner starts out unsure and slightly doubtful. Let someone share an experience."; h3.textContent = "Chance of a yes vote: " + Math.round(chance(b.mu) * 100) + "%"; draw(); }
    function hear(sd, who) { var x = Math.max(0.05, Math.min(0.95, r.normal(0.72, sd))); last = { x: x, sd: sd }; prior = { mu: b.mu, sd: b.sd }; b = M.belief(b.mu, b.sd, x, sd); heard++; draw20(); h3.textContent = "Chance of a yes vote: " + Math.round(chance(b.mu) * 100) + "%"; said.textContent = who + " reports a comfort of " + x.toFixed(2) + (sd > 0.2 ? ", without much certainty. The curve moves a little." : ", with more certainty. The curve moves further and becomes narrower."); move(); }
    function size() { W = Math.round(cb.parentNode.clientWidth); g = A.fit(cb, W, H); gv = A.fit(cv, W, H - 30); draw(); }
    function draw() {
      if (!g) return; var x0 = 8, x1 = W - 8, y0 = H - 50; function X(v) { return x0 + v * (x1 - x0); } function top(s) { return y0 - 1 / s * k; } function curve(m, s) { g.beginPath(); for (var i = 0; i <= 160; i++) { var v = i / 160, y = y0 - Math.exp(-0.5 * Math.pow((v - m) / s, 2)) / s * k; g[i ? "lineTo" : "moveTo"](X(v), y); } }
      g.clearRect(0, 0, W, H); g.lineJoin = "round"; var k = (y0 - 30) / 10.4;
      curve(shown.mu, shown.sd); g.lineTo(X(1), y0); g.lineTo(X(0), y0); g.closePath(); var wash = g.createLinearGradient(0, top(shown.sd), 0, y0); wash.addColorStop(0, C.primarySoft); wash.addColorStop(1, "#f2f1f9"); g.fillStyle = wash; g.fill();
      if (prior) { curve(prior.mu, prior.sd); g.strokeStyle = C.grey; g.lineWidth = 2; g.stroke(); }
      if (last) { curve(last.x, last.sd); g.strokeStyle = C.reference; g.lineWidth = 2.4; g.setLineDash([8, 5]); g.stroke(); g.setLineDash([]); }
      curve(shown.mu, shown.sd); g.strokeStyle = C.primaryMark; g.lineWidth = 3; g.stroke(); g.strokeStyle = C.axis; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.stroke();
      /* the middle of the belief, read on the axis */
      var xm = X(shown.mu); g.strokeStyle = C.ink; g.lineWidth = 1.8; g.beginPath(); g.moveTo(xm, top(shown.sd) + 3); g.lineTo(xm, y0 + 7); g.stroke(); A.text(g, "Expects " + shown.mu.toFixed(2), Math.max(52, Math.min(W - 52, xm)), y0 + 23, { size: 15, weight: 720, align: "center" });
      A.text(g, "0, uncomfortable", 0, H - 6, { size: 14, fill: C.ink2, halo: 0 }); A.text(g, "1, comfortable", W, H - 6, { size: 14, fill: C.ink2, align: "right", halo: 0 });
      /* the chance as a bar, then twenty votes drawn with it */
      var p = chance(shown.mu), y = votes.reduce(function (a, c) { return a + c; }, 0), cw = Math.min((W - 26) / 9, 46), rr = Math.min(12, cw * 0.38); gv.clearRect(0, 0, W, H);
      A.box(gv, 0, 12, W, 16, 5, C.referencePale); A.box(gv, 0, 12, W * p, 16, 5, YES); [["0%", 0, "left"], ["50%", W / 2, "center"], ["100%", W, "right"]].forEach(function (t) { A.text(gv, t[0], t[1], 48, { size: 14, align: t[2], fill: C.ink2, halo: 0 }); });
      votes.forEach(function (v, i) { var x = rr + 2 + cw * (i % 10), yy = 92 + Math.floor(i / 10) * 40; if (v) A.disc(gv, x, yy, rr * .85, "#5b8dc2"); else A.disc(gv, x, yy, rr * .85 - 1.2, null, "#9183bd", 2.2); }); // a no is an open ring
      var w = A.text(gv, y, 0, 190, { size: 27, serif: 1, halo: 0 }); A.text(gv, "yes (blue)", w + 8, 189, { size: 15.5, weight: 600, halo: 0 }); w += 109; var z = A.text(gv, 20 - y, w, 190, { size: 27, serif: 1, halo: 0 }); A.text(gv, "no (lilac)", w + z + 8, 189, { size: 15.5, weight: 600, halo: 0 });
    }
    function move() { cancelAnimationFrame(raf); if (A.reduced) { shown = { mu: b.mu, sd: b.sd }; draw(); return; } (function f() { shown.mu += (b.mu - shown.mu) * 0.12; shown.sd += (b.sd - shown.sd) * 0.12; draw(); if (Math.abs(b.mu - shown.mu) + Math.abs(b.sd - shown.sd) > 0.0008) raf = requestAnimationFrame(f); })(); }
    host.addEventListener("click", function (e) {
      var q = e.target.closest("[data-do]"); if (!q) return; var d = q.dataset.do; if (d === "neighbor") hear(0.3, "A neighbor"); if (d === "board") hear(0.12, "A board member"); if (d === "reset") reset();
      if (d === "vote") { draw20(); draw(); said.textContent = "Twenty new votes with exactly the same belief. The count changes by chance alone, so one changed vote says nothing about learning."; }
    });
    reset(); size(); window.Draw.ready(draw); A.onResize(size);
  }
})();
