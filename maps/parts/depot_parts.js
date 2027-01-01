/* BASIC-STRIKE · Harita parçaları: Depo
   hall() bütün duvarları giydirir: boyalı tuğla, çelik direkler, demir pencereler, zemindeki yol çizgileri ve temas gölgesi.
   shutter() takım renginde kepenk, pane() pencere, panel() ve hose() duvar donanımı, line() ve area() zemin boyası. Aim Redline kullanır. Görüntü K.brush() ile çizilir (game/world/brush.js). */
(function () {
  var P = window.BS_MAP_PARTS = window.BS_MAP_PARTS || {};
  var TEAM = { blue: 0x3f6483, red: 0x8c4634 }, STEEL = 0x4b5654, DADO = 0x7f958f, PALE = 0xd9d3c4;

  P.depot = function (K) {
    var B = K.brush();
    // duvara oturan yerel çizim: x sağa, y yukarı, z odaya doğru. side: 'n','s','e','w' duvarın yeri
    function wallAt(x, z, side, fn) { var f = K.WALL_T / 2, r = { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 }[side]; B.at(x + (side === 'w' ? f : side === 'e' ? -f : 0), z + (side === 'n' ? f : side === 's' ? -f : 0), r, fn); }

    // oluklu kepenk kapı; süs, duvarın yüzeyinde kalır
    function shutter(x, z, side, w, h, team) {
      var c = TEAM[team] || 0x7d8582, n = Math.round(h / 0.17), i;
      wallAt(x, z, side, function () {
        B.box('d', 'steel', w, h, 0.02, 0, h / 2, 0.012, 0x2b2b28);
        for (i = 0; i < n; i++) B.box('d', 'sheet', w, h / n - 0.02, 0.03 + (i % 2) * 0.02, 0, (i + 0.5) * h / n, 0.03, B.mul(c, 0.94 + B.hash(i, x + z) * 0.1));
        [-1, 1].forEach(function (s) { B.box('d', 'steel', 0.16, h + 0.1, 0.12, s * (w / 2 + 0.08), h / 2, 0.06, STEEL); B.box('d', 'steel', 0.2, 1.0, 0.2, s * (w / 2 + 0.34), 0.5, 0.12, 0xb08a38); [0.25, 0.6].forEach(function (y) { B.box('d', 'steel', 0.206, 0.14, 0.206, s * (w / 2 + 0.34), y, 0.12, 0x2d2b27); }); });
        B.box('u', 'sheet', w + 0.4, 0.42, 0.3, 0, h + 0.2, 0.15, B.mul(c, 0.72)); B.box('d', 'steel', 0.3, 0.05, 0.05, 0, 0.62, 0.08, 0x2d2b27);
      });
    }
    // çelik çerçeveli geniş pencere
    function pane(x, z, side, w, h, y) {
      var n = Math.round(w / 0.55), i;
      wallAt(x, z, side, function () {
        B.quad('d', 'glow', [[-w / 2, y - h / 2, 0.012], [w / 2, y - h / 2, 0.012], [w / 2, y + h / 2, 0.012], [-w / 2, y + h / 2, 0.012]], [0, 0, 1], null, [0xaebcbb, 0xaebcbb, 0xdfe7e4, 0xdfe7e4]);
        [-1, 1].forEach(function (s) { B.box('d', 'steel', 0.09, h + 0.16, 0.1, s * (w / 2 + 0.03), y, 0.05, STEEL); B.box('d', 'steel', w + 0.1, 0.09, 0.1, 0, y + s * (h / 2 + 0.03), 0.05, STEEL); });
        for (i = 1; i < n; i++) B.box('d', 'steel', 0.035, h, 0.05, -w / 2 + i * w / n, y, 0.03, STEEL); [-0.17, 0.17].forEach(function (q) { B.box('d', 'steel', w, 0.035, 0.05, 0, y + q * h, 0.03, STEEL); });
        B.box('d', 'conc', w + 0.3, 0.1, 0.2, 0, y - h / 2 - 0.12, 0.1, PALE);
        i = Math.floor(B.hash(x, z) * n); B.quad('d', 'flat', [[-w / 2 + i * w / n, y - h * 0.17, 0.014], [-w / 2 + (i + 1) * w / n, y - h * 0.17, 0.014], [-w / 2 + (i + 1) * w / n, y + h * 0.17, 0.014], [-w / 2 + i * w / n, y + h * 0.17, 0.014]], [0, 0, 1], null, 0x6e7773);      // karton kapatılmış göz
      });
    }
    // elektrik panosu ve tavana çıkan boru
    function panel(x, z, side) { wallAt(x, z, side, function () { B.box('d', 'sheet', 0.7, 0.95, 0.18, 0, 1.65, 0.09, 0x87908a); B.box('d', 'steel', 0.62, 0.87, 0.02, 0, 1.65, 0.19, 0x79827c); B.box('d', 'steel', 0.05, 0.14, 0.03, 0.22, 1.65, 0.21, 0x2d2b27); [-0.18, 0.02, 0.2].forEach(function (q) { B.box('d', 'steel', 0.045, K.WALL_H - 2.5, 0.05, q, 2.1 + (K.WALL_H - 2.5) / 2, 0.05, 0x6c746f); }); }); }
    // yangın dolabı
    function hose(x, z, side) { wallAt(x, z, side, function () { B.box('d', 'steel', 0.62, 0.72, 0.2, 0, 1.35, 0.1, 0x8c3a2c); B.box('d', 'steel', 0.5, 0.6, 0.02, 0, 1.35, 0.205, 0xb9b3a4); B.cyl('d', 'steel', 0.085, 0.085, 0.5, 0.55, 1.05, 0.12, 0x8c3a2c, 10); B.box('d', 'steel', 0.05, 0.1, 0.05, 0.55, 1.35, 0.12, 0x2d2b27); }); }
    // yere sürülmüş yol çizgisi
    function line(x0, z0, x1, z1, color) { B.paint(x0, z0, x1, z1, color, 0.75); }
    // takım alanı: ince çerçeve, köşesinde tarama
    function area(x, z, w, d, team) {
      var c = TEAM[team] || TEAM.blue, t = 0.12, i; line(x, z, x + w, z + t, c); line(x, z + d - t, x + w, z + d, c); line(x, z, x + t, z + d, c); line(x + w - t, z, x + w, z + d, c);
      for (i = 1; i < 6; i++) line(x + t, z + i * d / 6, x + w - t, z + i * d / 6 + t * 0.6, c);
    }
    // ---------- duvarlar kurulduktan sonra ----------
    function hall() {
      var H = K.WALL_H, list = B.edges(); B.hideEngine();
      B.ground('floor', function (x, z) { return B.mix(0xe4e1d8, 0xb9b4a8, Math.max(0, B.smooth(x + 20, z + 60, 5.5) - 0.45) * 0.9); });
      B.skin(list, [{ y0: 0, y1: 1.3, mat: 'white', color: DADO }, { y0: 1.3, y1: H, mat: 'white', color: 0xf6f6f4 }]);
      list.forEach(function (e) {
        var n = Math.max(1, Math.round(e.len / 5.6)), i, k, c0 = B.corner(e, -1), c1 = B.corner(e, e.len);
        B.on('d', 'steel', e, e.len / 2, e.len, 1.32, 0.07, 0.03, 0, 0x3f4c49); B.on('d', 'conc', e, e.len / 2, e.len, 0.09, 0.18, 0.05, 0, 0x8f897b);
        for (i = 0; i <= n; i++) {                  // I kesitli çelik direk, makasın altına oturur
          if ((i === 0 && c0 < 0) || (i === n && c1 < 0)) continue; var u = i * e.len / n;
          B.on('u', 'steel', e, u, 0.26, H / 2 - 0.2, H - 0.5, 0.03, 0.15, STEEL); B.on('u', 'steel', e, u, 0.05, H / 2 - 0.2, H - 0.5, 0.15, 0, B.mul(STEEL, 0.8)); B.on('d', 'steel', e, u, 0.36, 0.03, 0.06, 0.24, 0, STEEL);
          for (k = 0; k < 4; k++) B.on('d', 'paint', e, u, 0.262, 0.35 + k * 0.3, 0.14, 0.005, 0.18, [0.42, 0.24, 0.03, 0.85]);
        }
        B.on('d', 'steel', e, e.len / 2, e.len, H - 1.5, 0.09, 0.09, 0.02, 0x6c746f);      // boydan boya boru
      });
      // zemindeki derzler: 4 metrelik dökümler
      for (var x = K.GX; x < K.GX + K.GW; x += 1) for (var z = K.GZ; z < K.GZ + K.GD; z += 1) if (K.walkable(x, z)) {
        if ((x + 400) % 4 === 0) B.quad('d', 'shade', [[x, 0.008, z], [x + 0.022, 0.008, z], [x + 0.022, 0.008, z + 1], [x, 0.008, z + 1]], [0, 1, 0], null, [0.03, 0.025, 0.02, 0.5]);
        if ((z + 401) % 4 === 0) B.quad('d', 'shade', [[x, 0.008, z], [x + 1, 0.008, z], [x + 1, 0.008, z + 0.022], [x, 0.008, z + 0.022]], [0, 1, 0], null, [0.03, 0.025, 0.02, 0.5]);
      }
      B.contact();
    }
    return { shutter: shutter, pane: pane, panel: panel, hose: hose, line: line, area: area, hall: hall };
  };
})();
