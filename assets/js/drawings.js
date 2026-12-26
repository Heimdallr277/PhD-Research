/* drawings.js
   Painted homes for the models: terraced houses, town houses, an apartment block and trees.
   They come from the same brush as the landscapes, so nothing is outlined. A house has four
   layers in homes.webp: the house, the part that takes the color of its state, light and
   shade for that part, and its lit windows. Exposes window.Draw.
   All positions are in canvas pixels; y is the ground line. */
(function () {
  "use strict";
  var A = window.Art, CW = 132, CH = 190, HW = 112, FOOT = 12, ROWS = 6, TOWN = 8, tints = {}, held = 0;
  /* the two blocks. Windows: middle, width and height as shares of the picture */
  var BLOCK = { w: 760, h: 640, left: 40, right: 725, top: 32, foot: 606, panes: [[0.1284, 0.8068, 0.0840, 0.0835], [0.2735, 0.8078, 0.0840, 0.0835], [0.3990, 0.8056, 0.0840, 0.0835], [0.5472, 0.8084, 0.0840, 0.0835], [0.6697, 0.8056, 0.0840, 0.0835], [0.8166, 0.8068, 0.0840, 0.0835], [0.1310, 0.6563, 0.0840, 0.0835], [0.2788, 0.6569, 0.0840, 0.0835], [0.4013, 0.6572, 0.0840, 0.0835], [0.5451, 0.6546, 0.0840, 0.0835], [0.6718, 0.6583, 0.0840, 0.0835], [0.8196, 0.6554, 0.0840, 0.0835], [0.1282, 0.5085, 0.0840, 0.0835], [0.2782, 0.5066, 0.0840, 0.0835], [0.3999, 0.5078, 0.0840, 0.0835], [0.5466, 0.5098, 0.0840, 0.0835], [0.6717, 0.5051, 0.0840, 0.0835], [0.8188, 0.5109, 0.0840, 0.0835], [0.1308, 0.3579, 0.0840, 0.0835], [0.2769, 0.3574, 0.0840, 0.0835], [0.4000, 0.3576, 0.0840, 0.0835], [0.5483, 0.3590, 0.0840, 0.0835], [0.6706, 0.3599, 0.0840, 0.0835], [0.8178, 0.3582, 0.0840, 0.0835], [0.1300, 0.2097, 0.0840, 0.0835], [0.2754, 0.2081, 0.0840, 0.0835], [0.4020, 0.2098, 0.0840, 0.0835], [0.5442, 0.2092, 0.0840, 0.0835], [0.6720, 0.2093, 0.0840, 0.0835], [0.8182, 0.2107, 0.0840, 0.0835]] };

  var SMALL = { w: 540, h: 430, left: 36, right: 512, top: 38, foot: 396, panes: [[0.1781, 0.7364, 0.1219, 0.1291], [0.3906, 0.7413, 0.1219, 0.1291], [0.5738, 0.7396, 0.1219, 0.1291], [0.7846, 0.7449, 0.1219, 0.1291], [0.1756, 0.5100, 0.1219, 0.1291], [0.3884, 0.5127, 0.1219, 0.1291], [0.5733, 0.5106, 0.1219, 0.1291], [0.7856, 0.5081, 0.1219, 0.1291], [0.1796, 0.2802, 0.1219, 0.1291], [0.3943, 0.2795, 0.1219, 0.1291], [0.5714, 0.2838, 0.1219, 0.1291], [0.7882, 0.2776, 0.1219, 0.1291]] };

  function tree(g, x, y, h, k) { var im = A.image("trees.webp"); if (!im) return; var w = h * 136 / 184; g.drawImage(im, (k % 8) * 136, 0, 136, 184, x - w / 2, y - h * 0.965, w, h); }
  /* low planting: soft blots of unequal size */
  function hedge(g, x, y, w, h, k) { g.save(); g.globalAlpha *= 0.82; for (var i = 0, n = Math.max(3, Math.round(w / (h * 0.55))); i < n; i++) { var q = (i * 7 + k * 3) % 5; A.touch(g, x + (i + 0.5 + 0.12 * (q - 2)) / n * w, y - h * (0.30 + 0.07 * q), h * (0.44 + 0.05 * q), A.hex(["#a3b6a0", "#b6c4a4", "#97ada1", "#c5c8a2", "#b9b7cb"][q]), i % 6, q); } g.restore(); }
  /* the ground: a wash that fades downward and toward both ends */
  function ground(g, x0, x1, y, depth) {
    var w = x1 - x0, q = g.createLinearGradient(x0, 0, x1, 0); [[0, 0], [0.06, 0.55], [0.5, 0.62], [0.94, 0.55], [1, 0]].forEach(function (s) { q.addColorStop(s[0], "rgba(168,182,160," + s[1] + ")"); });
    g.save(); g.fillStyle = q; for (var i = 0; i < 4; i++) { g.globalAlpha = 0.34; g.beginPath(); g.ellipse(x0 + w / 2, y + 0.5, w / 2, depth * (0.24 + 0.24 * i), 0, 0, Math.PI); g.fill(); } g.restore();
  }

  /* one layer of a house, colored once and then kept */
  function layer(cell, color) {
    var im = A.image("homes.webp"), q = cell + "/" + color.map(function (v) { return Math.round(v / 5); }).join(), c = tints[q], g; if (c) return c;
    if (++held > 520) { tints = {}; held = 1; }
    c = tints[q] = document.createElement("canvas"); c.width = CW; c.height = CH; g = c.getContext("2d");
    g.drawImage(im, cell * CW, CH, CW, CH, 0, 0, CW, CH); g.globalCompositeOperation = "source-in"; g.fillStyle = A.css(color); g.fillRect(0, 0, CW, CH); g.globalCompositeOperation = "source-atop"; g.drawImage(im, cell * CW, 2 * CH, CW, CH, 0, 0, CW, CH); return c;
  }
  function home(g, cell, x, y, w, color, lit, flip) {
    var im = A.image("homes.webp"); if (!im) return; var k = w / HW, W = CW * k, H = CH * k, X = -W / 2, Y = -(CH - FOOT) * k; g.save(); g.translate(x, y); if (flip) g.scale(-1, 1);
    g.drawImage(im, cell * CW, 0, CW, CH, X, Y, W, H); g.drawImage(layer(cell, color), X, Y, W, H);
    if (lit > 0.02) { g.globalAlpha *= Math.min(1, lit); g.drawImage(im, cell * CW, 3 * CH, CW, CH, X, Y, W, H); } g.restore();
  }

  /* A terrace seen from the street. x is its left end, w the width of one home.
     homes: { roof: [r, g, b], lit, pump } with lit and pump from 0 to 1. Returns its height. */
  function terrace(g, x, y, w, homes, seed) {
    var s = seed || 0; homes.forEach(function (h, i) { home(g, (i * 5 + s * 2 + (i % 3)) % ROWS, x + (i + 0.5) * w, y, w, h.roof, h.lit, (i * 3 + s) % 4 === 1); });
    homes.forEach(function (h, i) {
      var l = x + i * w, side = (i * 3 + s) % 4 === 1 ? 0.06 : 0.62; if ((i + s) % 3) hedge(g, l + side * w, y + 1, w * 0.34, w * 0.10, i + s);
      if (h.pump < 0.03) return; var px = l + w * 0.50, py = y - w * 0.075; g.save(); g.globalAlpha *= h.pump; A.box(g, px - w * 0.115, py - w * 0.085, w * 0.23, w * 0.165, w * 0.035, "#f1f3f8"); A.touch(g, px - w * 0.02, py, w * 0.052, A.hex("#94a3c8"), i % 6); g.restore();
    });
    return w * 1.18;
  }
  /* A town house. kind picks one of eight fronts; the whole front takes the color. ring adds a
     honey stroke at its foot. */
  function gable(g, x, y, w, kind, lit, color, ring) {
    home(g, ROWS + kind % TOWN, x, y, w * 0.98, color, lit, kind % 3 === 1); if (ring > 0.02) under(g, x, y + w * 0.075, w * 0.80, ring, kind);
  }
  /* the honey stroke under a home: it wanted something it did not get */
  function under(g, x, y, w, a, k) { var im = A.image("panes.webp"); if (!im) return; var s = w / 74; g.save(); g.globalAlpha *= Math.min(1, a); g.drawImage(im, (k % 6) * 96, 168, 96, 84, x - 48 * s, y - 42 * s, 96 * s, 84 * s); g.restore(); }

  /* An apartment block of 30 homes, or of 12, fitted into w by h and standing on y. cell(i) describes home i, counted
     from the ground floor: { lit, ring, ringColor, dim, tint, wash }. Returns a function that gives
     the rectangle of a home. */
  function flats(g, x, y, w, h, cols, rows, cell) {
    var few = cols * rows === 12, im = A.image(few ? "block-small.webp" : "block.webp"), pn = A.image("panes.webp"), B = few ? SMALL : BLOCK, k = Math.min(w / (B.right - B.left), h / (B.foot - B.top)), ox = x + (w - (B.right - B.left) * k) / 2 - B.left * k, oy = y - B.foot * k;
    function rect(i) { var p = B.panes[i]; return [ox + (p[0] - p[2] / 2) * B.w * k, oy + (p[1] - p[3] / 2) * B.h * k, p[2] * B.w * k, p[3] * B.h * k]; }
    if (!im || !pn) return rect; g.drawImage(im, ox, oy, B.w * k, B.h * k);
    B.panes.forEach(function (p, i) {
      var s = cell(i), cx = ox + p[0] * B.w * k, cy = oy + p[1] * B.h * k, v = (i * 5 + 1) % 6, a = s.dim ? 0.35 : 1;
      function put(row, alpha) { if (alpha < 0.02) return; g.globalAlpha = alpha * a; g.drawImage(pn, v * 96, row * 84, 96, 84, cx - 48 * k, cy - 42 * k, 96 * k, 84 * k); }
      g.save(); if (s.dim) { g.globalAlpha = 0.55; A.touch(g, cx, cy, p[2] * B.w * k * 0.62, A.hex("#f1ebdf"), v); }
      put(0, s.lit); if (s.wash > 0.02) { g.globalAlpha = 0.85 * s.wash * a; g.drawImage(tinted(pn, v, s.tint), cx - 48 * k, cy - 42 * k, 96 * k, 84 * k); }
      if (s.under > 0.02) { g.globalAlpha = a; under(g, cx, cy + p[3] * B.h * k * 0.70, p[2] * B.w * k * 1.12, s.under, i); }
      if (s.ring) { var r = rect(i); g.globalAlpha = 1; A.box(g, r[0] - 5 * k - 1, r[1] - 6 * k - 1, r[2] + 10 * k + 2, r[3] + 12 * k + 2, 9 * k, null, s.ringColor || A.C.gold, Math.max(1.6, 4.2 * k)); } g.restore();
    });
    return rect;
  }
  function tinted(im, v, color) { var q = "p" + v + color.map(Math.round).join(), c = tints[q], g; if (c) return c; held++; c = tints[q] = document.createElement("canvas"); c.width = 96; c.height = 84; g = c.getContext("2d"); g.drawImage(im, v * 96, 84, 96, 84, 0, 0, 96, 84); g.globalCompositeOperation = "source-in"; g.fillStyle = A.css(color); g.fillRect(0, 0, 96, 84); return c; }

  /* one painted window, w by h around x, y; lit from 0 to 1 */
  function pane(g, x, y, w, h, i, lit) { var pn = A.image("panes.webp"); if (!pn) return; var v = (i * 5 + 1) % 6, a = w * 96 / 64, b = h * 84 / 54; g.save(); g.globalAlpha = 0.9; g.drawImage(tinted(pn, v, [184, 196, 222]), x - a / 2, y - b / 2, a, b); if (lit > 0.02) { g.globalAlpha = lit; g.drawImage(pn, v * 96, 0, 96, 84, x - a / 2, y - b / 2, a, b); } g.restore(); }

  /* call then() once the painted parts are there. few asks for the block of 12 */
  function ready(then, few) { var left = 5; ["homes.webp", few ? "block-small.webp" : "block.webp", "panes.webp", "trees.webp", "touches.webp"].forEach(function (n) { A.image(n, function () { if (!--left) then(); }); }); }
  window.Draw = { terrace: terrace, gable: gable, flats: flats, tree: tree, hedge: hedge, ground: ground, pane: pane, ready: ready };
})();
