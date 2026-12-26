/* demo-program.js: two pictures for Study 6. Their numbers are read from the data tables
   that stand below them on the page, which come from content/figures.json.
   1 The possible savings, and what each decision leaves of them.
   2 The association's rule and the incomes in the apartments. */
(function () {
  "use strict";
  var A = window.Art, D = window.Draw, C = A.C, H1 = document.querySelector('[data-demo="program"]'), H2 = document.querySelector('[data-demo="rules"]');
  function table(host) { return Array.prototype.map.call(host.parentNode.querySelectorAll(".fig-foot tbody tr"), function (tr) { return Array.prototype.map.call(tr.children, function (c, i) { var v = c.textContent; return i && v !== "-" && !isNaN(+v) ? +v : v; }); }); }

  if (H1) (function (host) {
    var T = table(host), all = T[0][1], left = T.slice(0, 4).map(function (r) { return r[1]; }), alone = T[4][1];
    var STEPS = [["0", "What is possible?", "If every home took part, this community could save " + left[0] + " tonnes of CO₂ a year."],
      ["1", "Who can pay?", "Some households cannot pay the upfront cost, even with a grant. " + left[1] + " tonnes are left."],
      ["2", "Who wants it?", "Others could pay and still say no. This is the largest drop. " + left[2] + " tonnes are left."],
      ["3", "How do owners vote?", "The twelve apartment owners decide together on shared insulation, and most of these votes fail. " + left[3] + " tonnes are left, 32% of what is possible. Without the program it would be " + alone + "."]];
    var WHY = [null, "#6fbfca", "#d6cdea", "#eddfa7"], SAVED = A.hex("#6f9aca");
    // The four controls read the same stage totals as the waterfall.
    const options = STEPS.map(([value,label],i)=>
      '<label class="offer-step"><input type="radio" name="see" value="'+value+'"'+(i===3?' checked':'')+'>'+
      '<span class="offer-face"><i class="study-art scene-'+i+'" aria-hidden="true"></i>'+
      '<span class="offer-label">'+label+'</span><b>'+left[i].toFixed(1)+'<span class="sr"> tonnes of carbon dioxide per year</span></b></span></label>').join("");
    host.innerHTML = '<div class="offer-intro"><h3 id="offer-label">Annual CO₂ savings <span>Tonnes per year</span></h3>'+
      A.button("play", "Play the decisions", "play", "play")+'</div>'+
      '<fieldset class="offer-stages" aria-labelledby="offer-label"><div class="offer-steps">'+options+'</div></fieldset>'+
      '<div class="stagebox"><canvas role="img" aria-label="Eight detached houses, twenty row houses and a block of twelve apartments. Blue marks savings that remain. The chart below gives the values at each step."></canvas>' +
      A.key([["roof", "#6f9aca", "Still counted"], ["roof", WHY[1], "Cannot pay the upfront cost"], ["roof", WHY[2], "Could pay, but says no"], ["roof", WHY[3], "Shared work voted down"]]) + '<div class="waterfall"></div><p class="said" role="status"></p></div>';
    var c = host.querySelector("canvas"), said = host.querySelector(".said"), W, H, g, cur = [], out = [], timer, small, i, items = host.querySelectorAll(".keyline li");
    /* the step at which a home drops out: 5, 19 and 3 of 40, as in the study. Which homes, is chosen for the picture. */
    var PAY = [3, 12, 21, 31, 36], VOTE = [29, 34, 38], STAY = [0, 2, 5, 9, 11, 14, 17, 19, 22, 25, 30, 33, 39];
    for (i = 0; i < 40; i++) { out.push(PAY.indexOf(i) >= 0 ? 1 : VOTE.indexOf(i) >= 0 ? 3 : STAY.indexOf(i) >= 0 ? 9 : 2); cur.push(out[i] > 3 ? 1 : 0); }
    // The waterfall uses manuscript quantities, never the number of illustrated roofs.
    const fall=host.querySelector(".waterfall");
    const names=["Potential","Finance","Choice","Vote","Saved"];
    const values=[all,left[1],left[2],left[3],left[3]];
    fall.innerHTML='<div class="wf-title"><h3>Where the savings are lost</h3><span>Tonnes of CO₂ per year</span></div>'+
      '<div class="wf-canvas"><div class="wf-base" style="bottom:'+100*alone/all+'%"></div>'+
      values.map((value,i)=>{
        const high=i===0||i===4?value:values[i-1],low=i===0||i===4?0:value;
        const tint=i===0?"#b8cee4":i===4?"#6f9aca":WHY[i];
        const text=i===0||i===4?value.toFixed(1):"−"+(high-low).toFixed(1);
        return '<button class="wf-col" type="button" data-wf="'+i+'" style="--wf-top:'+100*high/all+'%;--wf-base:'+100*low/all+'%;--wf-tint:'+tint+'"><i></i><b>'+text+'<span class="sr"> tonnes of carbon dioxide per year'+(i>0&&i<4?', leaving '+low.toFixed(1):'')+'. </span></b>'+
          (i===4?'':'<em style="bottom:'+100*value/all+'%"></em>')+'<span>'+names[i]+(i>0&&i<4?'<small>−'+T[i][2]+'%</small>':i===4?'<small>'+Math.round(value/all*100)+'%</small>':'<small>100%</small>')+'</span></button>';
      }).join("")+'</div><div class="wf-unit"><span>Without a local program <b>'+alone+'</b></span><span>Losses use rounded values. Percentages refer to the original potential.</span></div>';
    const columns=Array.from(fall.querySelectorAll(".wf-col"));
    let selectedColumn = 3;
    columns.forEach((b,i)=>b.onclick=()=>{
      const radio=host.querySelectorAll('input[name="see"]')[Math.min(i,3)];
      radio.checked=true; halt(); show(i);
    });
    function updateFall(){
      const index=step();
      columns.forEach((b,i)=>{
        b.classList.toggle("future",i>index && index!==3);
        b.setAttribute("aria-pressed",String(selectedColumn===i));
      });
    }
    function step() { return +A.picked(host, "see"); }
    function size() { W = Math.round(c.parentNode.clientWidth); small = W < 640; H = Math.round(small ? W * 1.30 + 14 : W * 0.355 + 14); g = A.fit(c, W, H); draw(); }
    function look(k) { var why = WHY[out[k]]; return { roof: why ? A.mix(A.hex(why), SAVED, cur[k]) : SAVED, lit: cur[k], pump: 0 }; }
    function draw() {
      if (!g) return; g.clearRect(0, 0, W, H); var floor = H - 14, zone = small ? W : W * 0.60, w = (zone - 20) / 10, p = (zone - 20) / 8, i, y1 = small ? w * 2.0 : floor * 0.30, gap = small ? w * 1.86 : floor * 0.345;
      D.ground(g, 0, zone, y1, 12);
      for (i = 0; i < 8; i++) { if (i % 3 !== 1) D.tree(g, 10 + (i + 1) * p - p * 0.03, y1 + 1, w * (1.05 + 0.12 * (i % 3)), i + 2); D.terrace(g, 10 + i * p + p * 0.10, y1, w * 1.0, [look(i)], i); }
      [0, 1].forEach(function (q) { var y = y1 + gap * (q + 1), h = []; for (i = 0; i < 10; i++) h.push(look(8 + q * 10 + i)); D.ground(g, 0, zone, y, 12); D.terrace(g, 10, y, w, h, q * 2 + 1); });
      var bw = small ? W * 0.74 : W * 0.335, bx = small ? W * 0.15 : W - bw - 8, by = small ? floor - 6 : y1 + gap * 2, bh = small ? floor - (y1 + gap * 2) - 34 : by - 6;
      D.ground(g, bx - 34, Math.min(W, bx + bw + 30), by, 12); D.tree(g, bx - (small ? 16 : 26), by, bh * 0.44, 1);
      D.flats(g, bx, by, bw, bh, 4, 3, function (k) { var s = cur[28 + k]; return { lit: 0, tint: A.mix(A.hex(WHY[out[28 + k]] || "#ffffff"), SAVED, s), wash: 1 }; }); D.hedge(g, bx + bw * 0.04, by, bw * 0.2, bh * 0.06, 1);
      items.forEach(function (e, i) { e.style.opacity = i <= step() ? 1 : 0.55; });
    }
    function show(column = step()) { selectedColumn = column; updateFall(); said.textContent = STEPS[step()][2]; if (A.reduced) { cur = out.map(function (o) { return o <= step() ? 0 : 1; });  } draw(); }
    const replay=host.querySelector('[data-do="play"]');
    const radios = host.querySelectorAll('input[name="see"]');
    let paused = false;
    function halt(pause = false) {
      clearInterval(timer);
      timer = 0;
      paused = pause;
      A.relabel(replay.querySelector("span"), pause ? "Resume" : "Play the decisions");
    }
    host.addEventListener("change", function () { halt(); show(); });
    replay.addEventListener("click", function () {
      if (timer) { halt(true); return; }
      let k = paused ? step() : 0;
      paused = false;
      radios[k].checked = true;
      show();
      A.relabel(replay.querySelector("span"), "Pause");
      timer = setInterval(function () {
        radios[++k].checked = true;
        show();
        if (k === radios.length - 1) halt();
      }, A.reduced ? 3500 : 2800);
    });
    show(); A.whenSeen(host, function () { D.ready(size, true); }, "300px");
    A.loop(c, function (t, dt) { if (!g) return; var s = step(), busy = false; out.forEach(function (o, i) { var d = (o <= s ? 0 : 1) - cur[i]; if (!d) return; busy = true; cur[i] = Math.abs(d) < 0.01 ? cur[i] + d : cur[i] + d * Math.min(1, dt * (2.5 + (i % 7) * 0.7)); }); if (busy) draw(); });
    A.onResize(function () { if (g) size(); });
  })(H1);

  if (H2) (function (host) {
    var T = table(host), RULES = T.filter(function (r) { return r[1] === "Mixed"; }).map(function (r) { return [r[0], r[0]]; }), WHO = [["Mixed", "Mixed"], ["Lowest", "Mostly the lowest"], ["Highest", "Mostly the highest"]];
    var ROWS = [[5, "Chance that shared work is approved", 60, "%", 1], [6, "Lowest incomes taking part", 60, "%", 1], [2, "Extra savings, tonnes of CO₂ a year", 3, "", 2]], ORDER = [5, 2, 11, 0, 7, 9, 4, 10, 1, 6, 3, 8];
    host.innerHTML = '<div class="controls">' + A.choice("rule", "How shared work is approved", RULES) + A.choice("who", "Incomes in the apartments", WHO) + '</div><div class="stagebox"><div class="views lean"><div><canvas role="img" aria-label="A block of twelve apartments. Lit homes are the number expected to carry out a measure."></canvas><p class="fig-note"></p></div><div class="plot"></div></div><p class="said" role="status"></p></div>';
    var c = host.querySelector("canvas"), plot = host.querySelector(".plot"), note = host.querySelector(".fig-note"), said = host.querySelector(".said"), g, W, H, lit = ORDER.map(function () { return 0; }), goal = 0;
    function now() { var a = A.picked(host, "rule"), b = A.picked(host, "who"); return T.filter(function (r) { return r[0] === a && r[1] === b; })[0]; }
    function get(rule, who, k) { return T.filter(function (r) { return r[0] === rule && r[1] === who; })[0][k]; }
    function want(i) { return Math.max(0, Math.min(1, goal - ORDER.indexOf(i))); }
    function draw() { if (!g) return; g.clearRect(0, 0, W, H); D.ground(g, 0, W, H - 14, 14); D.tree(g, W * 0.10, H - 13, H * 0.42, 1); D.tree(g, W * 0.935, H - 12, H * 0.32, 4); D.flats(g, W * 0.16, H - 14, W * 0.74, H - 22, 4, 3, function (i) { return { lit: lit[i] }; }); D.hedge(g, W * 0.20, H - 13, W * 0.16, H * 0.05, 2); }
    function strips(R) {
      var K = window.Charts; plot.innerHTML = '<div class="legend-row">' + A.key([["dot", C.primaryMark, "This combination"], ["dot", C.greySoft, "The other eleven"]]) + "</div>"; var w = Math.round(plot.clientWidth), S = new K.Sheet(plot, w, 3 * 92 + 6, "Three outcomes of the chosen combination beside the other eleven. The data table below holds all values.");
      ROWS.forEach(function (q, z) {
        var y = z * 92 + 54, X = K.scale(0, q[2], 8, w - 14); K.label(S.back, 0, y - 32, q[1], { size: 15.5, weight: 640 }); K.rule(S.under, X(0), y, X(q[2]), y, { stroke: C.hair, w: 2 });
        (q[2] === 3 ? [0, 1, 2, 3] : [0, 20, 40, 60]).forEach(function (t) { K.label(S.back, X(t), y + 25, t + q[3], { size: 14, fill: C.ink2, anchor: t === 0 ? "start" : t === q[2] ? "end" : "middle" }); });
        T.forEach(function (r) { if (r !== R) S.mark([X(r[q[0]]) - 6, y - 11, 12, 22], r[0] + ", incomes: " + r[1].toLowerCase(), q[1] + ": " + r[q[0]].toFixed(q[4]) + q[3], function (h) { K.el("circle", { cx: X(r[q[0]]), cy: y, r: 5, fill: C.greySoft, opacity: 0.85 }, h); }); });
        S.mark([X(R[q[0]]) - 13, y - 16, 26, 32], R[0] + ", incomes: " + R[1].toLowerCase(), q[1] + ": " + R[q[0]].toFixed(q[4]) + q[3] + (z === 2 ? ", 95% interval " + R[3].toFixed(2) + " to " + R[4].toFixed(2) : ""), function (h) { if (z === 2) S.band(h, X(R[3]), X(R[4]), 0, y, 14, C.primarySoft); K.disc(h, X(R[q[0]]), y, 9, C.primaryMark); var end = X(R[q[0]]) > w - 90; K.label(h, X(z === 2 ? (end ? R[3] : R[4]) : R[q[0]]) + (end ? -17 : 17), y - 9, R[q[0]].toFixed(q[4]) + q[3], { cls: "num", size: 20, anchor: end ? "end" : "start" }); });
      }); S.finish(false);
    }
    function say(R) {
      var low = R[1] === "Lowest", loan = /loan/.test(R[0]), major = /^Majority/.test(R[0]), base = RULES[0][0];
      if (low && loan && major) return "Together, the majority rule and the loan bring in " + R[6] + "% of the lowest incomes. Alone they reach " + get(RULES[1][0], "Lowest", 6).toFixed(1) + "% and " + get(RULES[2][0], "Lowest", 6) + "%.";
      if (low && loan) return "A loan to the association replaces the upfront bill with a yearly charge. More votes pass, and " + R[6] + "% of the lowest incomes take part instead of " + get(base, "Lowest", 6) + "%.";
      if (low && major) return "An easier majority alone helps little here. The owners still have to pay the bill at once, and " + R[6].toFixed(1) + "% of the lowest incomes take part.";
      if (low) return "Grants for private measures hardly reach these owners. They depend on shared work, and it is approved with a chance of " + R[5] + "%.";
      if (R[5] === 0) return "The best offer contains no support for shared work. The money goes to private measures, and " + R[6] + "% of the lowest incomes, who now live in houses, take part.";
      if (major && R[1] === "Highest") return "With a majority of the votes cast, shared work is worth supporting again. It is approved with a chance of " + R[5].toFixed(1) + "%.";
      if (major) return "With a majority of the votes cast, shared work is approved with a chance of " + R[5].toFixed(1) + "%, against " + get(loan ? RULES[2][0] : base, R[1], 5).toFixed(1) + "% under the two-thirds rule.";
      return "Two thirds of all twelve owners is a high bar. Shared work is approved with a chance of " + R[5] + "%, and most of the effect comes from private grants.";
    }
    function show() { var R = now(); goal = R[7] / 100 * 12; note.textContent = "Lit: " + goal.toFixed(1) + " of the 12 apartments are expected to get a measure (" + R[7].toFixed(1) + "%)."; said.textContent = say(R); if (A.reduced || !g) lit = lit.map(function (_, i) { return want(i); }); strips(R); draw(); }
    function size() { W = Math.round(c.parentNode.clientWidth); H = Math.round(Math.min(300, W * 0.72)); g = A.fit(c, W, H); show(); }
    host.addEventListener("change", show); show(); A.whenSeen(host, function () { D.ready(size, true); }, "300px");
    A.loop(c, function (t, dt) { if (!g) return; var busy = false; lit.forEach(function (v, i) { var d = want(i) - v; if (Math.abs(d) > 0.01) { busy = true; lit[i] += d * Math.min(1, dt * 5); } }); if (busy) draw(); });
    A.onResize(size);
  })(H2);
})();
