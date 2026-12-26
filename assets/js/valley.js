/* valley.js
   The painted river valley on the home page. Tabs move the painting to one of
   six places, and each place carries a small living illustration of its study. */
(function () {
  "use strict";
  var A = window.Art, root = document.querySelector(".explorer"); if (!root) return;
  var stage = root.querySelector("[data-valley]"), strip = stage.querySelector(".strip"), said = root.querySelector(".stage-foot .said"), spot = root.querySelector(".spot"), canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true"); stage.appendChild(canvas);
  var W, H, TW, g, x0 = 0, here = 0, option = 0, t0 = 0, now = 0, S = {}, still = A.reduced;
  var GOLD = A.hex("#e9db98"), BLUE = A.hex("#a9b7dc"), PALE = A.hex("#e1e5f0"), GREY = A.hex("#b7bece");
  function X(u) { return x0 + u * TW; } function Y(v) { return v * H; }
  function soft(v) { return A.mix([172,163,195], [100,147,193], v); }
  function since(a, d) { return still ? 1 : A.ease((now - t0 - a) / d); }

  var FIELD = (function () { var r = A.rng(17), p = [], n = 0; while (p.length < 84 && n++ < 9000) { var u = 0.05 + 0.9 * r(), v = 0.72 + 0.2 * r() + 0.02 * Math.sin(u * 9); if (!p.some(function (q) { return Math.hypot((q[0] - u) * 2, q[1] - v) < 0.052; })) p.push([u, v, r.int(6), r()]); } return p; })();
  var HOMES = [[0.272, 0.52, 0.185], [0.366, 0.528, 0.213], [0.455, 0.52, 0.17], [0.585, 0.526, 0.207], [0.668, 0.53, 0.194], [0.762, 0.524, 0.181]];
  var TIES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 2], [3, 5], [1, 3]];
  var ROWS = []; (function () { for (var i = 0; i < 8; i++) ROWS.push([0.225 + i * 0.05, 0.505, 0.15]); for (i = 0; i < 9; i++) ROWS.push([0.319 + i * 0.058, 0.585, 0.185]); })();
  var RING = (function () { var r = A.rng(4), inn = [], out = [], i; for (i = 0; i < 17; i++) { var a = i / 17 * 6.283, q = i % 2 ? 0.80 : 0.42; inn.push([0.5 + Math.cos(a) * 0.205 * q, 0.52 + Math.sin(a) * 0.074 * q]); } for (i = 0; i < 13; i++) { a = (i + 0.5) / 13 * 6.283; out.push([0.5 + Math.cos(a) * (0.275 + 0.04 * r()), 0.525 + Math.sin(a) * (0.115 + 0.012 * r())]); } return { inn: inn, out: out.map(function (p) { var b = 0, bd = 9; inn.forEach(function (q, k) { var d = Math.hypot(p[0] - q[0], (p[1] - q[1]) * 0.5) * (1 + 0.5 * ((k * 7 % 5) / 5)); if (d < bd) { bd = d; b = k; } }); return p.concat(b); }) }; })();

  /* Crisp foreground marks and a single fine stroke for each connection */
  function dab(x, y, size, color, i) { A.node(g, x, y, size * .82, color); }
  function thread(a, mx, my, b, color, w) {
    g.save(); g.strokeStyle=A.css(color); g.lineWidth=Math.max(1,TW*(w||.0125)*.11);
    g.lineCap="round"; g.globalAlpha=.72; g.beginPath(); g.moveTo(a[0],a[1]);
    g.quadraticCurveTo(mx,my,b[0],b[1]); g.stroke(); g.restore();
  }

  var PLACES = [
    { kind: "Published result", options: [["All 84", "Each small flower in the meadow is one reviewed study."], ["Deliberation", "Nine of the 84 studies model people deliberating."], ["Delegation", "Three of the 84 studies model someone deciding on others' behalf."], ["Heat", "Nine of the 84 studies are about heat."]],
      draw: function () {
        var n = [0, 9, 3, 9][option], start = [0, 11, 40, 57][option];
        FIELD.forEach(function (p, i) { var q = (i * 29 % 84) - start, on = option === 0 || q >= 0 && q < n, a = since(p[3] * 0.6, 0.7), c = !on ? PALE : option ? GOLD : A.mix(A.hex("#bcb6d0"), A.hex("#ddd3ea"), p[3]), z = TW * (0.55 + p[1] * 0.6) * (0.4 + 0.6 * a) * (on && option ? 1.2 : 1), x = X(p[0]), y = Y(p[1]); g.globalAlpha = on ? 0.95 : 0.7;
          g.save(); g.translate(x,y); g.scale(1,.74); g.rotate(p[2]+p[3]);
          g.fillStyle=A.css(c); g.beginPath();
          for(var d=0;d<5;d++){
            var w=d*2*Math.PI/5, a1=w-Math.PI/5, a2=w+Math.PI/5;
            if(!d)g.moveTo(Math.cos(a1)*z*.0045,Math.sin(a1)*z*.0045);
            g.quadraticCurveTo(Math.cos(w)*z*.014,Math.sin(w)*z*.014,Math.cos(a2)*z*.0045,Math.sin(a2)*z*.0045);
          }
          g.closePath(); g.fill(); A.disc(g,0,0,z*.0022,"#f7e5b3");
          g.restore(); g.globalAlpha=1;
        });
      } },
    { kind: "Conceptual illustration", options: [["Good news", "Blue flags show support spreading as neighbors with similar views share good news."], ["Bad news", "Flags turn lilac as bad news spreads. A discussion can end without a vote."]],
      enter: function () { var f = [0.62, 0.5, 0.42, 0.56, 0.4, 0.52]; S.o = f.slice(); S.t = -1; },
      draw: function (dt) {
        if (!S.o) this.enter(); var goal = option ? 0.03 : 0.95, age = now - t0, i;
        for (i = 0; i < 6; i++) { var a = still ? 1 : A.ease((age - 0.8 - Math.abs(i - 1) * 0.9) / 2); S.o[i] = still ? goal : S.o[i] + ((a * goal + (1 - a) * [0.62, 0.5, 0.42, 0.56, 0.4, 0.52][i]) - S.o[i]) * 0.08; }
        var P = HOMES.map(function (h, i) { return [X(h[0]), Y(h[1] - h[2] - 0.075) + (still ? 0 : Math.sin(now * 0.8 + i) * 2.5)]; });
        TIES.forEach(function (q, z) { var a = P[q[0]], b = P[q[1]], my = Math.min(a[1], b[1]) - H * 0.10; thread(a, (a[0] + b[0]) / 2, my, b, A.mix(A.mix(soft(S.o[q[0]]), soft(S.o[q[1]]), 0.5), [255, 255, 255], 0.45));
          if (!still) { var u = (now * 0.35 + z * 0.37) % 1.6; if (u < 1) dab( (1 - u) * (1 - u) * a[0] + u * (1 - u) * (a[0] + b[0]) + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * my + u * u * b[1], TW * 0.0075, soft(S.o[q[0]]), z); } });
        P.forEach(function (p, i) {
          var u=TW*.028, x=p[0], y=p[1], drift=still?0:Math.sin(now*1.6+i)*.09;
          g.save(); g.translate(x,y); g.scale(u,u);
          g.beginPath(); g.strokeStyle="#748786"; g.lineWidth=.055; g.moveTo(0,-.17); g.lineTo(0,1.35); g.stroke();
          g.fillStyle=A.css(soft(S.o[i]),.94); g.beginPath(); g.moveTo(0,-.17);
          g.quadraticCurveTo(.47,-.09,.97,.11+drift); g.quadraticCurveTo(.47,.18,0,.49); g.closePath(); g.fill(); g.restore();
        });
      } },
    { kind: "Simplified simulation", options: [["Owners only", "Thirty owners vote again and again. A lit window is a yes. Supporters leave with a chance of 15.9% per meeting, the rate in the study."], ["With a board", "With a board that shares information, supporters leave with a chance of 9.0%. More windows stay lit."]],
      enter: function () { S.h = null; S.seed = (S.seed || 40) + 1; },
      draw: function () {
        if (!S.h) { S.h = window.Models.meetings(30, 10, 0.55, option ? 0.198 : 0.238, option ? 0.09 : 0.159, 0.7, A.rng(S.seed)); S.lit = S.h.votes[0].slice(); }
        var m = still ? 9 : Math.min(9, Math.floor((now - t0) / 1.15)), v = S.h.votes[m];
        for (var i = 0; i < 30; i++) { S.lit[i] = still ? v[i] : S.lit[i] + (v[i] - S.lit[i]) * 0.12; var x = X(0.3483 + (i % 6) * 0.0667), y = Y(0.5209 - Math.floor(i / 6) * 0.0623), w = TW * 0.0345, h = H * 0.034; window.Draw.pane(g, x, y, w * 1.06, h * 1.12, i, S.lit[i]); }
        g.font = A.font(Math.max(15, H * 0.041), 600, true); g.fillStyle = A.C.ink; g.textAlign = "left"; g.fillText("Meeting " + (m + 1) + ": " + v.reduce(function (a, b) { return a + b; }, 0) + " of 30", X(0.316), Y(0.195));
      } },
    { kind: "Conceptual illustration", options: [["Absent owners left out", "Seventeen owners meet in the clearing. The thirteen who stayed away have no say."], ["With proxies", "Each absent owner hands a vote to someone they trust. Now all thirty shares are in the clearing."]],
      draw: function () {
        var got = RING.inn.map(function () { return 0; });
        RING.out.forEach(function (o, i) {
          var a = [X(o[0]), Y(o[1])], q = RING.inn[o[2]], b = [X(q[0]), Y(q[1])], s = option ? since(0.4 + i * 0.22, 0.8) : 0;
          if (s > 0) { got[o[2]] += s; var mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - H * 0.075, ex = (1 - s) * (1 - s) * a[0] + 2 * s * (1 - s) * mx + s * s * b[0], ey = (1 - s) * (1 - s) * a[1] + 2 * s * (1 - s) * my + s * s * b[1]; thread(a, a[0] + (mx - a[0]) * s, a[1] + (my - a[1]) * s, [ex, ey], A.hex("#ebdfaa")); if (s < 1) dab(ex, ey, TW * 0.008, GOLD, i); }
          dab(a[0], a[1], TW * 0.0155, A.mix(A.hex("#a3b1d5"), A.hex("#d8dced"), s), i);
        });
        RING.inn.forEach(function (p, i) { dab(X(p[0]), Y(p[1]), TW * (0.0135 + 0.0058 * Math.sqrt(got[i])), A.hex("#85a9d1"), i + 2); });
      } },
    { kind: "Conceptual illustration", options: [["Only firm choices count", "The supplier waits for homes that have already chosen the network. No home can go first, so each buys its own heat pump."], ["Early interest counts", "The supplier also counts homes that would like to join. The network is built, and most of the street connects."]],
      draw: function () {
        var on = option, i, s = on ? since(0.5, 1.4) : 0;
        if (s > 0) for (i = 0; i < 17; i++) { var u = 0.165 + i * 0.039; if (u < 0.165 + s * 0.66) A.stroke(g, X(u), Y(0.612 + 0.0025 * (i % 3 - 1)), TW * 0.05, A.hex("#87acd2"), i, 0.012 * (i % 3 - 1), 0.42); }
        ROWS.forEach(function (h, i) { var hp = !on || i === 3 || i === 11, a = since(on ? 1.2 + (i * 5 % 17) * 0.09 : 0.4 + (i * 7 % 17) * 0.16, 0.8); if (a <= 0) return; g.save(); g.globalAlpha = a * (hp ? 0.62 : 0.88); g.translate(X(h[0]), Y(h[1] - h[2] * 0.805)); g.scale(1, i < 8 ? 0.92 : 1.12); A.touch(g, 0, 0, TW * 0.0208, hp ? A.hex("#c1b9d1") : A.hex("#8eb1d1"), 16 + (i * 3) % 4); g.restore(); g.globalAlpha = 1; });
      } },
    { kind: "Manuscript result", options: [["What is possible", "If every home took part, this community could save 29.6 tonnes of CO₂ a year."], ["Who can pay", "Some households cannot pay the upfront cost. 25.7 tonnes are left."], ["Who wants it", "Others could pay and still say no. 11.8 tonnes are left."], ["How they vote", "Most votes on shared insulation fail. 9.5 tonnes are left, 32% of what is possible."]],
      draw: function () {
        // Use the manuscript totals directly. A continuous scale avoids rounding to whole homes.
        var left = [29.6,25.7,11.8,9.5][option], frac = left/29.6, w = Math.min(475,W*.7,TW*.57);
        var x = Math.min(W-w/2-14,Math.max(w/2+14,X(.5))), y = Y(.764);
        g.save();
        var haze=g.createLinearGradient(0,Y(.57),0,H);
        haze.addColorStop(0,"rgba(247,248,251,0)"); haze.addColorStop(.54,"rgba(247,248,251,.8)"); haze.addColorStop(1,"rgba(247,248,251,0)");
        g.fillStyle=haze; g.fillRect(0,Y(.57),W,H);
        A.text(g, left.toFixed(1)+" t CO₂ saved per year", x, y-13, {align:"center",serif:true,size:W<570?18:24,weight:650,halo:0});
        A.box(g,x-w/2,y,w,8,4,"#d1dcea");
        A.box(g,x-w/2,y,w*frac,8,4,"#628db7");
        A.text(g,Math.round(frac*100)+"% of the potential",x,y+30,{align:"center",size:W<570?14:16,weight:650,halo:0});
        g.restore();
      } }
  ];

  function size() { W = Math.round(stage.clientWidth); H = Math.round(stage.clientHeight); TW = 2 * H; g = A.fit(canvas, W, H); canvas.style.height = "100%"; go(here, true); }
  function offset(i) { return Math.round(Math.max(W - 6 * TW, Math.min(0, W / 2 - (i + 0.5) * TW))); }
  var timer;
  function go(i, jump) {
    var moved = i !== here; here = i; var x = offset(i);
    strip.style.transitionDuration = jump || still ? "0s" : ""; strip.style.transform = "translate3d(" + x + "px,0,0)"; x0 = x + i * TW;
    clearTimeout(timer); if (moved && !jump && !still) { stage.classList.add("moving"); timer = setTimeout(function () { stage.classList.remove("moving"); reset(); }, 900); }
    reset();
  }
  function reset() { t0 = now; var p = PLACES[here]; if (p.enter) p.enter(); if (still) paint(0); }
  function options() {
    var p = PLACES[here]; option = 0;
    spot.innerHTML = '<fieldset><legend class="sr">What the picture shows</legend><div class="choice">' + p.options.map(function (o, i) { return '<label><input type="radio" name="spot" value="' + i + '"' + (i ? "" : " checked") + "><span>" + o[0] + "</span></label>"; }).join("") + "</div></fieldset>"; caption();
  }
  function caption() { var p = PLACES[here]; said.innerHTML = "<span></span>"; said.firstChild.textContent = p.options[option][1] + " "; var e = document.createElement("span"); e.className = "source"; e.textContent = p.kind + "."; said.firstChild.appendChild(e); }
  function paint(dt) { if (!g) return; g.clearRect(0, 0, W, H); PLACES[here].draw(dt); }

  spot.addEventListener("change", function (e) { option = +e.target.value; caption(); reset(); });
  var list = root.querySelector('[role="tablist"]'), steps = root.querySelector(".steps");
  var tabs = window.Tabs(list, function (i, tab) { go(i); options(); if (steps.scrollWidth > steps.clientWidth) steps.scrollTo({ left: tab.offsetLeft - steps.clientWidth / 2 + tab.offsetWidth / 2, behavior: still ? "auto" : "smooth" }); });
  root.querySelector(".arrows").addEventListener("click", function (e) { var b = e.target.closest("[data-go]"); if (b) tabs.go(tabs.now() + +b.dataset.go); });
  var from = null;
  stage.addEventListener("pointerdown", function (e) { from = [e.clientX, e.clientY]; });
  stage.addEventListener("pointerup", function (e) { if (!from) return; var dx = e.clientX - from[0]; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - from[1])) tabs.go(tabs.now() + (dx < 0 ? 1 : -1)); else if (Math.abs(dx) < 6) { var r = spot.querySelectorAll("input"), n = r[(option + 1) % r.length]; n.checked = true; option = +n.value; caption(); reset(); } from = null; });
  A.image("panes.webp"); A.image("touches.webp", function () { tabs.go(0); size(); if (still) paint(0); else A.loop(stage, function (t, dt) { now = t; paint(dt); }); });
  A.onResize(size);
})();
