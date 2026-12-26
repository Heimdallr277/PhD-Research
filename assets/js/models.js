/* models.js
   Small browser versions of the mechanisms behind Studies 2 to 5, written from
   the equations printed in the thesis. They run on synthetic households only.
   They are illustrations: their numbers are not results of the studies.
   Exposes window.Models. */
(function (root) {
  "use strict";
  function clip(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mean(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0; }

  function hops(adj) {
    return adj.map(function (_, s) {
      var d = adj.map(function () { return Infinity; }), q = [s]; d[s] = 0;
      while (q.length) { var u = q.shift(); adj[u].forEach(function (v) { if (d[v] === Infinity) { d[v] = d[u] + 1; q.push(v); } }); }
      return d;
    });
  }

  /* ---------- Study 2: opinion, intention, vote ----------
     Bounded confidence with relative agreement (thesis Eqs. 2-3), social pressure
     (Eq. 12), information that decays with distance and time (Eq. 10), intention
     build-up (Eqs. 5-7) and the stable-intention vote rule (Eqs. 8-9). */
  var STYLES = [
    { name: "deliberative", a: 0.4, b: 0.4, g: 0.3, eta: 0.5, press: 0.7 },
    { name: "social comparison", a: 0.6, b: 0.3, g: 0.1, eta: 0.8, press: 1.2 },
    { name: "repetition", a: 0.2, b: 0.2, g: 0.6, eta: 0.2, press: 0.5 },
    { name: "imitation", a: 0.8, b: 0.1, g: 0.1, eta: 1.0, press: 1.5 }
  ];
  /* Three separate random streams keep campaigns comparable: one builds the neighborhood,
     one drives the talk between neighbors, one only picks who hears the news first.
     With the same seed, campaigns share households, network and every random draw, so
     without a message the choice of recipients cannot change anything. */
  function Voting(opt, seed, rng, graph) {
    var n = 40, i, r = rng(seed * 7919 + 1), pick = rng(seed * 7919 + 3);
    this.n = n; this.T = 150; this.t = 0; this.opt = opt; this.r = rng(seed * 7919 + 2);
    this.adj = graph(n, 8, 0.2, r); this.hop = hops(this.adj);
    this.x = []; this.u = []; this.style = []; this.vi = []; this.above = []; this.trust = []; this.info = []; this.stopped = false;
    this.talk = []; /* who moved whom in the last round: [speaker, listener, strength]. Only for the picture. */
    this.group = this.adj.map(function (_, k) { return Math.floor(k * 5 / n); }); /* the five communities */
    for (i = 0; i < n; i++) {
      var e = clip(r.normal(0.66, 0.2), 0, 1), v = clip(r.normal(0.52, 0.2), 0, 1), c = clip(r.normal(0.56, 0.2), 0, 1);
      this.x.push(clip(0.4 * e + 0.3 * v + 0.2 * c + 0.1 * r() + r.normal(0, 0.09), 0, 1));
      this.u.push(0.3); this.style.push(r.int(4)); this.vi.push(0); this.above.push([]);
    }
    var self = this;
    this.adj.forEach(function (ns, a) { self.trust[a] = {}; ns.forEach(function (b) { self.trust[a][b] = 0.55 + 0.35 * (1 - Math.abs(self.x[a] - self.x[b])); }); });
    this.leaders = this.findLeaders(5);
    this.targets = opt.target === "leaders" ? this.leaders : pick.shuffle(this.x.map(function (_, k) { return k; })).slice(0, 5);
    this.when = opt.timing === "late" ? [120, 125] : [10, 15];
    this.impact = opt.message === "none" ? [0, 0] : opt.message === "negative" ? [-0.4, -0.3] : [0.2, 0.3];
  }
  /* The best connected household of each community stands in for its leader. */
  Voting.prototype.findLeaders = function (k) {
    var self = this, out = [];
    for (var c = 0; c < k; c++) {
      var best = -1, bs = -1;
      self.group.forEach(function (own, i) {
        if (own !== c) return; var inside = self.adj[i].filter(function (j) { return self.group[j] === c; }).length, s = self.adj[i].length + inside;
        if (s > bs) { bs = s; best = i; }
      });
      out.push(best);
    }
    return out;
  };
  Voting.prototype.step = function () {
    if (this.t >= this.T || this.stopped) return false;
    var self = this, n = this.n, r = this.r, x = this.x, i, eps = 0.2; this.t++; this.talk = [];
    this.when.forEach(function (w, k) {
      if (self.t === w && self.impact[k]) {
        self.info.push({ t: w, v: self.impact[k] });
        if (self.impact[k] < 0) self.targets.forEach(function (s) { x[s] = clip(x[s] + 0.3 * self.impact[k], 0, 1); });
      }
    });
    var dx = new Float64Array(n);
    for (i = 0; i < n; i++) {
      var st = this.style[i], S = STYLES[st], ns = this.adj[i], w = 0, maj = 0, near = 0, ra = 0;
      ns.forEach(function (j) { var T = self.trust[i][j]; w += T; maj += T * x[j]; });
      maj /= w || 1;
      ns.forEach(function (j) {
        if (r() > 0.35) return;
        var d = Math.abs(x[j] - x[i]);
        if (d <= eps) {
          var h = Math.max(0, Math.min(x[i] + self.u[i], x[j] + self.u[j]) - Math.max(x[i] - self.u[i], x[j] - self.u[j]));
          var a = h / self.u[i] - 1;
          ra += self.trust[i][j] * Math.max(0, a) * (x[j] - x[i]); near++; self.talk.push([j, i, self.trust[i][j] * Math.max(0, a) * d]);
          self.u[i] = clip(self.u[i] * (a > 0 ? 0.997 : 1.003), 0.12, 0.45);
          self.trust[i][j] = clip(self.trust[i][j] + 0.1 * (Math.max(0, a) - self.trust[i][j]) * 0.1, 0.1, 1);
        }
      });
      var minority = Math.abs(maj - x[i]) > 0.2 ? 1 : 0;
      var P = 0.42 * Math.pow(ns.length, 0.5) / 2.2 * S.press * (maj - x[i]) * (1 - 0.08 * minority);
      var IF = 0;
      this.info.forEach(function (m) {
        var age = self.t - m.t, dec = m.v < 0 ? 0.02 : 0.05, amp = m.v < 0 ? 4.2 : 1;
        self.targets.forEach(function (s) { IF += amp * m.v * Math.exp(-0.15 * self.hop[s][i]) * Math.exp(-dec * age); });
      });
      dx[i] = 0.05 * ((near ? S.a * ra / near * 2.2 : 0) + S.b * P * 1.5 + (0.12 + S.g * 0.35) * IF * 0.21) + r.normal(0, 0.004);
    }
    for (i = 0; i < n; i++) {
      x[i] = clip(x[i] + dx[i], 0, 1);
      var nb = this.adj[i].map(function (j) { return x[j]; }), m = mean(nb);
      var C = 1 - Math.sqrt(mean(nb.map(function (v) { return (v - m) * (v - m); })));
      var dv = STYLES[this.style[i]].eta * C * (1 - this.u[i]) * 0.22;
      this.vi[i] = clip(this.vi[i] + (x[i] > 0.6 ? dv : -dv), 0, 1);
      this.above[i].push(x[i] > 0.6 ? 1 : 0); if (this.above[i].length > 10) this.above[i].shift();
    }
    if (x.filter(function (v) { return v < 0.1; }).length / n > 0.9) this.stopped = true;
    return true;
  };
  /* The ballot: 1 for yes, 0 for no. A discussion that was broken off has no ballot, so null. */
  Voting.prototype.ballot = function () {
    if (this.stopped || this.t < this.T) return null;
    var self = this;
    return this.x.map(function (_, i) { return self.vi[i] >= 0.9 && mean(self.above[i]) >= 0.8 ? 1 : 0; });
  };

  /* ---------- Study 3: a two-state picture of vote switching ----------
     Every owner either supports the proposal or not. Between meetings a supporter
     leaves with probability d and an opponent joins with probability c. The default
     rates are the conditional probabilities in thesis Table 4.9 (common window). */
  function meetings(n, rounds, start, c, d, threshold, r) { /* one draw per owner and meeting, so settings can be compared draw for draw */
    var v = [], hist = [], reached = null, i, t;
    for (i = 0; i < n; i++) v.push(i < Math.round(start * n) ? 1 : 0);
    v = r.shuffle(v); hist.push(v.slice());
    for (t = 1; t < rounds; t++) { v = v.map(function (s) { var z = r(); return s ? (z < d ? 0 : 1) : (z > 1 - c ? 1 : 0); }); hist.push(v.slice()); }
    var share = hist.map(mean);
    share.forEach(function (s, k) { if (reached === null && s >= threshold - 1e-9) reached = k + 1; });
    return { votes: hist, share: share, reached: reached };
  }

  /* Normal-normal belief update (thesis Section 4.3.2). */
  function belief(mu, sd, signal, sdSignal) {
    var a = 1 / (sd * sd), b = 1 / (sdSignal * sdSignal);
    return { mu: (a * mu + b * signal) / (a + b), sd: Math.sqrt(1 / (a + b)) };
  }

  /* ---------- Study 4: delegation, then consensus ----------
     Trust (thesis Eq. 4), delegation (B1-B2), consensus routine and stopping
     rules (B3-B9). Option scores are Table 5.7. Households are synthetic. */
  var OPTIONS = [
    { key: "CB", name: "Combi boiler", v: [0.9, 0.202, 0.689] },
    { key: "DH", name: "District heating", v: [0.75, 0.517, 0.533] },
    { key: "HP1", name: "Heat pump 1", v: [0.3, 0.7, 0.47] },
    { key: "HP2", name: "Heat pump 2", v: [0.475, 0.683, 0.559] }
  ];
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  function nearest(p, opts) { var b = 0, bd = 9; opts.forEach(function (o, k) { var d = dist(p, o.v); if (d < bd) { bd = d; b = k; } }); return b; }

  function Association(r, graph) {
    var n = 50, i, j, self = this; this.n = n;
    this.adj = graph(n, 6, 0.3, r); this.p = []; this.who = [];
    /* first choices follow the shares in thesis Table C6: 70% DH, 20% HP2, 8% boiler, 2% HP1 */
    var first = r.shuffle([].concat(Array(35).fill(1), Array(10).fill(3), Array(4).fill(0), Array(1).fill(2)));
    first.forEach(function (k) {
      var p, g = 0;
      do { p = OPTIONS[k].v.map(function (v, a) { return clip(v + (k === 1 ? [-0.05, 0.03, 0][a] : 0) + r.normal(0, 0.09), 0, 1); }); } while (nearest(p, OPTIONS) !== k && g++ < 60);
      self.p.push(p); self.who.push([r(), r(), r(), r(), r.int(4)]);
    });
    var hop = hops(this.adj), deg = this.adj.map(function (a) { return a.length / (n - 1); });
    this.T = [];
    for (i = 0; i < n; i++) {
      this.T.push([]);
      for (j = 0; j < n; j++) {
        if (i === j) { this.T[i].push(1); continue; }
        var h = hop[i][j], fd = h === 1 ? 1 : h === 2 ? 0.6 : h === 3 ? 0.3 : h === Infinity ? 0.05 : 0.1, a = this.who[i], b = this.who[j];
        var sim = 0.2 * (4 - Math.abs(a[0] - b[0]) - Math.abs(a[1] - b[1]) - Math.abs(a[2] - b[2]) - Math.abs(a[3] - b[3]) + (a[4] === b[4] ? 1 : 0));
        this.T[i].push(clip(0.4 * fd + 0.3 * sim + 0.25 * deg[j] + 0.05 * r.normal(0.5, 0.12), 0, 1));
      }
    }
  }
  Association.prototype.meet = function (r, attendance, delegate, keys) {
    var n = this.n, self = this, opts = OPTIONS.filter(function (o) { return keys.indexOf(o.key) >= 0; }), here = [], i;
    for (i = 0; i < n; i++) if (r() < attendance) here.push(i);
    if (!here.length) here = [0];
    var w = {}, proxy = {}; here.forEach(function (j) { w[j] = 1; });
    if (delegate) for (i = 0; i < n; i++) if (here.indexOf(i) < 0) {
      var best = here[0]; here.forEach(function (j) { if (self.T[i][j] > self.T[i][best]) best = j; });
      proxy[i] = best; w[best]++;
    }
    var T = here.map(function (a) { return here.map(function (b) { return self.T[a][b]; }); });
    var v = here.map(function (j) { return opts[nearest(self.p[j], opts)].v.slice(); }), W = here.reduce(function (s, j) { return s + w[j]; }, 0);
    var path = [], stable = 0, prev = null, res, t;
    for (t = 0; t < 30; t++) {
      var pick = v.map(function (q) { return nearest(q, opts); }), sup = opts.map(function () { return 0; });
      pick.forEach(function (k, a) { sup[k] += w[here[a]] / W; });
      var win = sup.indexOf(Math.max.apply(null, sup)), agree = sup[win];
      path.push({ v: v.map(function (q) { return q.slice(); }), pick: pick, support: agree, win: win });
      if (t > 0) {
        var lam = 0.15 * Math.exp(-t / 20);
        for (var a = 0; a < here.length; a++) for (var b = 0; b < here.length; b++) if (a !== b) T[a][b] = clip(T[a][b] + lam * (1 - dist(v[a], v[b]) / Math.sqrt(3) - 0.5), 0, 1);
      }
      if (prev) {
        var same = pick.every(function (k, q) { return k === prev[q]; });
        stable = same && agree >= 0.7 ? stable + 1 : 0;
        var stalled = t >= 20 && agree - path[path.length - 5].support < 0.02;
        if (stable >= 3 || agree >= 0.85 || stalled) break;
      }
      prev = pick;
      var eta = 0.15 * Math.exp(-t / 10);
      v = v.map(function (q, a) {
        var s = 0, g = [0, 0, 0];
        T[a].forEach(function (tw, b) { s += tw; g[0] += tw * v[b][0]; g[1] += tw * v[b][1]; g[2] += tw * v[b][2]; });
        return q.map(function (c, d) { return clip(c + eta * (g[d] / s - c), 0, 1); });
      });
    }
    res = path[path.length - 1];
    return { here: here, weight: w, proxy: proxy, path: path, options: opts, winner: opts[res.win], support: res.support, iterations: path.length, represented: W };
  };

  /* ---------- Study 5: households, a heat supplier and the grid ----------
     Utility, choice, viability and grid rules from thesis Appendix 6-B with the
     defaults of Table B.1. The 52 dwellings are synthetic, drawn around the group
     averages in Section 6.4.3; no simulation data of the study is used. */
  var ROWS = [7, 6, 7, 6, 7, 6, 7, 6];
  function crf(r, L) { var q = Math.pow(1 + r, L); return r * q / (q - 1); }
  function Street(r) {
    var self = this, k = 0; this.homes = []; this.adj = [];
    ROWS.forEach(function (m, row) {
      for (var i = 0; i < m; i++, k++) {
        var Q = clip(r.normal(8500, 2300), 3500, 15000), E = Q / 2.93;
        self.homes.push({ row: row, i: i, Q: Q, E: E, peak: 1.1 + Q / 6500,
          Khp: clip(r.normal(9060, 700), 6500, 12000), Kdh: clip(r.normal(3690, 250), 2800, 4600),
          w: clip(r.normal(0.003, 0.0005), 0.001, 0.005), g: clip(r.normal(0.05, 0.01), 0.01, 0.08), a: clip(r.normal(0.1, 0.03), 0.03, 0.2) });
        self.adj.push([]); if (i > 0) { self.adj[k].push(k - 1); self.adj[k - 1].push(k); }
      }
    });
  }
  var BASE = { pe: 0.25, tdh: 40, fid: 0.1, interest: true, social: 90, bonus: 10, carbon: 0.05, cap: 0.4, rounds: 25 };
  Street.prototype.run = function (opt, r) {
    var o = {}, H = this.homes, n = H.length, adj = this.adj, i, t; for (var q in BASE) o[q] = opt && opt[q] !== undefined ? opt[q] : BASE[q];
    var st = H.map(function () { return 0; }), hold = H.map(function () { return 0; }), hist = [], avail = false, disc = 0, wants = H.map(function () { return false; });
    var capkW = o.cap * H.reduce(function (s, h) { return s + h.peak; }, 0), blocked = 0; /* 0 waiting, 1 district heating, 2 heat pump */
    for (t = 1; t <= o.rounds; t++) {
      var nDH = 0, bill = 0, billW = 0, nInt = 0;
      for (i = 0; i < n; i++) { if (st[i] === 1) { nDH++; bill += H[i].Q / 850; } else if (st[i] === 0 && wants[i]) { nInt++; billW += H[i].Q / 850; } }
      var eff = nDH + (o.interest ? 0.8 * nInt : 0), sh = eff / n, base = nDH ? bill : o.interest ? billW : 0;
      avail = eff >= 2 && sh >= o.fid && o.tdh * base >= 400 + 20 * base;
      disc = avail ? Math.min(0.15, 0.1 * sh) : 0;
      var gDH = nDH / n, gHP = st.filter(function (s) { return s === 2; }).length / n, next = st.slice(), diff = [];
      blocked = 0;
      for (i = 0; i < n; i++) {
        var h = H[i], lD = 0, lH = 0; adj[i].forEach(function (j) { if (st[j] === 1) lD++; else if (st[j] === 2) lH++; });
        lD /= adj[i].length; lH /= adj[i].length;
        var cHP = o.pe * h.E + crf(0.04, 25) * h.Khp * (gHP >= 0.02 ? 0.9 : 1) + 0.015 * h.Khp;
        var cDH = (1 - disc) * o.tdh * h.Q / 850 + crf(0.04, 30) * h.Kdh;
        var uHP = -h.w * cHP + h.a * o.social * (0.3 * lH + 0.12 * gHP) - h.g * o.carbon * 0.4 * h.E;
        var uDH = -h.w * cDH + h.a * o.social * (0.3 * lD + 0.12 * gDH) - h.g * o.carbon * 0.25 * h.Q + (avail ? 0.05 * o.bonus : 0);
        wants[i] = uDH > uHP; diff[i] = uHP - uDH;
        var last = t === o.rounds, uOH = (uHP + uDH) / 2 - 0.1 * hold[i], m = Math.max(uHP, uDH, uOH);
        var eH = Math.exp(uHP - m), eD = avail ? Math.exp(uDH - m) : 0, eO = last ? 0 : Math.exp(uOH - m), z = r() * (eH + eD + eO);
        next[i] = z < eD ? 1 : z < eD + eH ? 2 : 0;
      }
      var load = 0; for (i = 0; i < n; i++) if (next[i] === 2) load += 0.7 * H[i].peak;
      if (load > capkW) {
        var fresh = []; for (i = 0; i < n; i++) if (next[i] === 2 && st[i] !== 2) fresh.push(i);
        fresh.sort(function (a, b) { return diff[a] - diff[b]; });
        while (load > capkW && fresh.length) { var f = fresh.shift(); next[f] = 0; load -= 0.7 * H[f].peak; blocked++; }
      }
      for (i = 0; i < n; i++) hold[i] = next[i] === 0 ? hold[i] + 1 : 0;
      st = next; hist.push({ state: st.slice(), available: avail, discount: disc, blocked: blocked });
    }
    return { hist: hist, dh: st.filter(function (s) { return s === 1; }).length / n, hp: st.filter(function (s) { return s === 2; }).length / n, available: avail, blocked: blocked };
  };

  var api = { Voting: Voting, STYLES: STYLES, meetings: meetings, belief: belief, OPTIONS: OPTIONS, Association: Association, Street: Street, ROWS: ROWS, BASE: BASE, mean: mean };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Models = api;
})(typeof window !== "undefined" ? window : this);
