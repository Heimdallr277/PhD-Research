/* demo-field.js: the 84 reviewed studies, sorted by four coding dimensions.
   Each bar is a count, and all rows share a baseline, so their lengths compare.
   What a topic means stands beside its name; reading one row quiets the others.
   Counts are those of the figure "field" in content/figures.json. */
(function () {
  "use strict";
  var host = document.querySelector('[data-demo="field"]'), A = window.Art; if (!host) return;
  var SETS = {
    "Decision mode": [["Emerges from interaction", 31, "No one decides for the group. Study 5 works this way."], ["Markets and trading", 20, "Prices and trades connect people."], ["Deliberation", 9, "People talk before they decide, as in Studies 2 to 4.", 1], ["Strategic bargaining", 8, "Parties anticipate each other's moves."], ["Delegation", 3, "Someone decides on others' behalf, as in Study 4.", 1]],
    "Energy setting": [["Energy communities and trading", 32, "Mostly electricity shared between homes."], ["Solar panels and batteries", 19, "Usually one household at a time."], ["Heat", 9, "The setting of Studies 2 to 5.", 1], ["Mobility", 6, "Mostly charging electric cars."], ["Microgrids", 6, "Small local power systems."], ["Large-scale planning", 6, "Regions and national plans."], ["Demand response", 4, "Shifting use over the day."], ["Efficiency and retrofit", 4, "The setting of Studies 3 and 6.", 1], ["Hydro and water", 3, "Shared water and power."]],
    "Modeling method": [["Agent-based simulation", 35, "The method of Studies 2 to 6."], ["Reinforcement learning", 16, "Agents that learn from reward."], ["Game theory", 12, "Strategic and evolutionary games."], ["Empirical and qualitative", 10, "Surveys, interviews and cases."], ["Optimization", 9, "Best plans under constraints."], ["Decision support", 6, "Tools that weigh criteria."]],
    "Social factor": [["Values and motivations", 22, "What people care about."], ["Peers and social norms", 17, "Central to Studies 2 and 5."], ["Equity and justice", 16, "Who gains and who pays."], ["Governance and collaboration", 15, "Rules and roles, as in Studies 2 to 4."], ["Risk and uncertainty", 15, "Central to Study 3."], ["Strategic behavior", 14, "Acting on what others may do."], ["Information and knowledge", 10, "Central to Studies 2 and 3.", 1], ["Trust", 7, "Central to Studies 2 to 4.", 1]]
  };
  var SAY = {
    "Decision mode": "Deliberation and delegation are the formal ways a group decides. Together they account for 12 labels.",
    "Energy setting": "Electricity dominates. Heat and retrofit are less common, although both often depend on shared buildings and pipes.",
    "Modeling method": "Agent-based simulation leads. A wider check search also brought up more game theory and governance research.",
    "Social factor": "Values and peers are modeled most, trust least."
  };
  host.innerHTML = '<div class="controls">' + A.choice("dim", "Sort by", Object.keys(SETS).map(function (n) { return [n, n]; })) + '</div><div class="stagebox"><p class="said" role="status"></p><ul class="groups"></ul>' +
    A.key([["line", "#a89bcf", "Ten studies or fewer, and taken up in this research"], ["line", "#879dc3", "All other topics"]]) + "</div>";
  var list = host.querySelector(".groups"), said = host.querySelector(".said"), now;
  function part(n) { return (n / 84 * 100).toFixed(1) + "%"; }
  function show() {
    list.classList.remove("lit"); now = A.picked(host, "dim"); said.textContent = SAY[now];
    host.querySelector(".keyline").hidden = !SETS[now].some(function (c) { return c[3]; }); /* nothing to explain when all bars are alike */
    list.innerHTML = SETS[now].map(function (c, k) { return '<li tabindex="0"' + (c[3] ? ' class="ours"' : "") + ' data-k="' + k + '"><div><b>' + c[0] + "</b><small>" + c[2] + '</small></div><div class="row"><span class="units" aria-hidden="true" style="--n:' + c[1] + ";animation-delay:" + k * 40 + 'ms"></span><span class="n">' + c[1] + '</span><span class="pct">' + part(c[1]) + "</span></div></li>"; }).join("");
  }
  function point(e) {
    var li = e.target.closest("li"); if (!li) return; list.classList.add("lit");
    list.querySelectorAll("li").forEach(function (q) { q.classList.toggle("now", q === li); });
    var c = SETS[now][+li.dataset.k]; said.innerHTML = "<b>" + c[0] + "</b> · " + c[1] + " of 84 studies (" + part(c[1]) + "). " + c[2];
  }
  function leave() { list.classList.remove("lit"); list.querySelectorAll("li").forEach(function (q) { q.classList.remove("now"); }); said.textContent = SAY[now]; }
  list.addEventListener("pointerover", point); list.addEventListener("focusin", point); list.addEventListener("pointerleave", leave); list.addEventListener("focusout", leave);
  host.addEventListener("change", show); show();
})();
