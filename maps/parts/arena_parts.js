/* BASIC-STRIKE · Harita parçaları: Tuğla fabrikası avlusu
   Kemerli köprü, basamak, beton bariyer, tuğla istifi, dekovil vagonu, sürgülü kapı; yard() bütün duvarları ve zemini giydirir, dışarıya fabrikayı kurar.
   Kaldrix kullanır. Görüntü K.brush() ile çizilir (game/world/brush.js), oyuncunun çarptığı kutular props'a eklenir. */
(function () {
  var P = window.BS_MAP_PARTS = window.BS_MAP_PARTS || {};

  // paylaşılan renkler: takım boyası README'deki kurallarla aynı
  var TEAM = { blue: 0x3f6483, red: 0x8c4634 }, CONC = 0xc4bcab, DARK = 0x9d9585, IRON = 0x4a4641, PALE = 0xe9e1d2;

  P.arena = function (K) {
    var B = K.brush();

    // beton bariyer: altı geniş, üstü dar; 2,4 m'de bir ek yeri
    function barrier(x, z, len, alongX, h) {
      h = h || 0.95; var n = Math.max(1, Math.round(len / 2.4)), i, s = new THREE.Shape();
      s.moveTo(-0.35, 0); s.lineTo(-0.35, 0.1); s.lineTo(-0.24, 0.3); s.lineTo(-0.15, h - 0.04); s.lineTo(-0.11, h); s.lineTo(0.11, h); s.lineTo(0.15, h - 0.04); s.lineTo(0.24, 0.3); s.lineTo(0.35, 0.1); s.lineTo(0.35, 0); s.lineTo(-0.35, 0);
      B.at(alongX ? x : x + 0.35, alongX ? z + 0.35 : z, alongX ? 0 : -Math.PI / 2, function () {
        for (i = 0; i < n; i++) (function (i) {
          var a = i * len / n + 0.012, w = len / n - 0.024, t = B.mul(CONC, 0.92 + B.hash(x + i, z) * 0.14);
          B.extrude('s', 'conc', s, w, t, function (g) { g.rotateY(Math.PI / 2); g.translate(a, 0, 0); });
          [0.22, w - 0.22].forEach(function (q) { B.box('d', 'flat', 0.16, 0.05, 0.05, a + q, h + 0.01, 0, IRON); });          // kaldırma halkası
          if (B.hash(x * 3 + i, z + 7) < 0.34) for (var k = 0; k < 6; k++) [1, -1].forEach(function (f) { B.quad('d', 'paint', [[a + w * k / 6, 0.62, f * 0.203], [a + w * (k + 0.5) / 6, 0.62, f * 0.203], [a + w * (k + 0.9) / 6, h - 0.06, f * 0.158], [a + w * (k + 0.4) / 6, h - 0.06, f * 0.158]], [0, 0.13, f], null, B.C(0xb98a34).concat(0.62)); });
        })(i);
      });
      B.solid(x, x + (alongX ? len : 0.7), z, z + (alongX ? 0.7 : len), 0, h);
    }

    // beton kütle: kenarı pahlı blok ya da alçak kademe
    function block(x, z, w, d, h) {
      B.box('s', 'conc', w, h, d, x + w / 2, h / 2, z + d / 2, B.mul(CONC, 0.94 + B.hash(x, z) * 0.1));
      if (h > 0.25) [[x + w / 2, z + 0.02, w, 0.05], [x + w / 2, z + d - 0.02, w, 0.05], [x + 0.02, z + d / 2, 0.05, d], [x + w - 0.02, z + d / 2, 0.05, d]].forEach(function (q) { B.box('d', 'flat', q[2] + 0.012, 0.045, q[3] + 0.012, q[0], h - 0.018, q[1], DARK); });
      B.solid(x, x + w, z, z + d, 0, h);
    }

    // paletli tuğla istifi: her palet iki kat, aralarında parmak boşluk, çelik bantla bağlı
    function bricks(x, z, w, d, h) {
      var nx = Math.max(1, Math.round(w / 1.15)), nz = Math.max(1, Math.round(d / 1.15)), ny = Math.max(1, Math.round(h / 1.05)), i, j, k, pw = w / nx, pd = d / nz, ph = h / ny;
      for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) for (k = 0; k < ny; k++) (function (r) {
        var cx = x + (i + 0.5) * pw + (r(1) - 0.5) * 0.05, cz = z + (j + 0.5) * pd + (r(2) - 0.5) * 0.05, y = k * ph, a, t = [0xffffff, 0xe9d6c8, 0xf4e4d8][Math.floor(r(3) * 3)], bw = pw - 0.07, bd = pd - 0.07, top = y + ph - (k === ny - 1 && r(4) < 0.3 ? 0.17 : 0.012);
        for (a = -1; a <= 1; a++) { B.box('d', 'wood', 0.1, 0.09, bd, cx + a * (bw / 2 - 0.05), y + 0.05, cz, 0xa98a62); B.box('d', 'wood', bw, 0.03, 0.14, cx, y + 0.11, cz + a * (bd / 2 - 0.07), 0xb5966c); }
        B.box('u', 'brick', bw, top - y - 0.125, bd, cx, (top + y + 0.125) / 2, cz, t);
        [-0.25, 0.25].forEach(function (q) { B.box('d', 'flat', 0.03, top - y - 0.115, bd + 0.012, cx + q * bw, (top + y + 0.13) / 2, cz, IRON); });
      })(function (s) { return B.hash(x * 3 + i * 7 + s, z * 5 + j * 11 + k * 17 + s); });
      B.hitBox(x + 0.03, x + w - 0.03, 0, h, z + 0.03, z + d - 0.03); B.solid(x, x + w, z, z + d, 0, h);
    }

    // dekovil vagonu: V tekneli, tuğla yüklü. x, z ortası; ray kuzey-güney
    function wagon(x, z) {
      var c = 0x6b5a4c, s = new THREE.Shape(); s.moveTo(-0.34, 0.46); s.lineTo(-0.66, 1.26); s.lineTo(0.66, 1.26); s.lineTo(0.34, 0.46); s.lineTo(-0.34, 0.46);
      B.extrude('u', 'sheet', s, 2.0, c, function (g) { g.translate(x, 0, z - 1); });
      [[-0.67, 1], [0.67, 1]].forEach(function (q) { B.box('d', 'steel', 0.07, 0.08, 2.1, x + q[0], 1.25, z, IRON); }); [-1.0, 1.0].forEach(function (q) { B.box('d', 'steel', 1.36, 0.08, 0.07, x, 1.25, z + q, IRON); B.box('d', 'steel', 0.08, 0.8, 0.05, x, 0.86, z + q * 1.02, IRON); });
      for (var i = 0; i < 40; i++) { var a = B.hash(x + i, z), b = B.hash(z - i, x + 3), g = new THREE.BoxGeometry(0.25, 0.09, 0.12); g.rotateY(a * 6); g.rotateX((b - 0.5) * 0.7); g.translate(x + (a - 0.5) * 0.95, 1.24 + B.hash(i, 5) * 0.24, z + (b - 0.5) * 1.7); B.geo('d', 'flat', g, B.mix(0xa35d47, 0x7d463a, B.hash(i, 9))); }
      B.box('u', 'steel', 0.62, 0.12, 2.3, x, 0.37, z, IRON);
      [-0.62, 0.62].forEach(function (q) { [-0.31, 0.31].forEach(function (p) { var w = new THREE.CylinderGeometry(0.2, 0.2, 0.07, 14); w.rotateZ(Math.PI / 2); w.translate(x + p, 0.21, z + q); B.geo('d', 'steel', w, 0x3a3632); }); B.box('d', 'steel', 0.7, 0.05, 0.05, x, 0.21, z + q, 0x3a3632); });
      B.hitBox(x - 0.55, x + 0.55, 0.3, 1.42, z - 1, z + 1); B.solid(x - 0.66, x + 0.66, z - 1.1, z + 1.1, 0, 1.42);
    }
    // yere gömülü dar hat ray
    function track(x, z, len, alongX) {
      B.at(x, z, alongX ? Math.PI / 2 : 0, function () { [-0.31, 0.31].forEach(function (q) { B.box('d', 'steel', 0.05, 0.02, len, q, 0.012, len / 2, 0x6f6259); B.box('d', 'steel', 0.06, 0.008, len, q + (q < 0 ? 0.06 : -0.06), 0.006, len / 2, 0x3b342e); }); });
    }

    // basamak: dir 1 batıya, -1 doğuya doğru iner; top en üst yükseklik, w toplam boy, d derinlik
    function steps(x, z, w, d, top, n, dir) {
      for (var i = 0; i < n; i++) {
        var h = top * (i + 1) / n, r = w / n, x0 = dir > 0 ? x + i * r : x + w - (i + 1) * r;
        B.box('s', 'conc', r, h, d, x0 + r / 2, h / 2, z + d / 2, B.mul(CONC, 0.93 + (i % 2) * 0.05)); B.solid(x0, x0 + r, z, z + d, 0, h);
        B.box('d', 'flat', 0.09, 0.02, d + 0.01, dir > 0 ? x0 + 0.05 : x0 + r - 0.05, h + 0.004, z + d / 2, 0x8b8272);
      }
      // iki yanda tuğla yan duvar: basamakların altı dolu görünür
      [z - 0.012, z + d + 0.012].forEach(function (q, k) {
        for (var i = 0; i < n; i++) { var h = top * (i + 1) / n - 0.2, r = w / n, x0 = dir > 0 ? x + i * r : x + w - (i + 1) * r; if (h > 0.1) B.quad('d', 'brick', [[x0, 0, q], [x0 + r, 0, q], [x0 + r, h, q], [x0, h, q]], [0, 0, k ? 1 : -1], null, [0xb9aca0, 0xb9aca0, 0xffffff, 0xffffff]); }
      });
    }

    /* kemerli köprü: x, z, w, d güverte; H üst yüzey. Ayak ve kemer ölçüleri güvertenin (x, z) köşesinden sayılır
       legs: [x0, x1, z0, z1] tuğla ayaklar · arches: [eksen 'x' ya da 'z', yüzeyin yeri, başlangıç, bitiş, dışa bakan yön] */
    function bridge(x, z, w, d, H, legs, arches) {
      var U = H - 0.4;
      legs = legs.map(function (l) { return [l[0] + x, l[1] + x, l[2] + z, l[3] + z]; });
      arches = arches.map(function (q) { return q[0] === 'x' ? ['x', q[1] + z, q[2] + x, q[3] + x, q[4]] : ['z', q[1] + x, q[2] + z, q[3] + z, q[4]]; });
      B.box('s', 'conc', w, 0.4, d, x + w / 2, H - 0.2, z + d / 2, B.mul(CONC, 0.98)); B.solid(x, x + w, z, z + d, U, H);
      legs.forEach(function (l) {
        var lw = l[1] - l[0], ld = l[3] - l[2], cx = (l[0] + l[1]) / 2, cz = (l[2] + l[3]) / 2;
        B.box('s', 'brick', lw, U, ld, cx, U / 2, cz, 0xffffff, [2, 3]); B.solid(l[0], l[1], l[2], l[3], 0, H);
        B.box('d', 'conc', lw + 0.08, 0.3, ld + 0.08, cx, 0.15, cz, DARK, [3]); B.box('d', 'conc', lw + 0.1, 0.12, ld + 0.1, cx, 1.5, cz, DARK);
      });
      arches.forEach(function (q) {
        var a = q[2], b = q[3], half = (b - a) / 2, m = (a + b) / 2, s = new THREE.Shape(), o = new THREE.Shape(), y0 = 1.56, rise = U - y0 - 0.16, i, n = 22, t = 0.42;
        s.moveTo(-half, y0); for (i = 0; i <= 12; i++) { var g = Math.PI * i / 12; s.lineTo(-Math.cos(g) * half, y0 + Math.sin(g) * rise); } s.lineTo(half, U); s.lineTo(-half, U); s.lineTo(-half, y0);
        function place(out) { return function (g) { g.translate(0, 0, -t + (out || 0)); if (q[0] === 'x') { if (q[4] < 0) g.rotateY(Math.PI); g.translate(m, 0, q[1]); } else { g.rotateY(q[4] * Math.PI / 2); g.translate(q[1], 0, m); } }; }
        B.extrude('s', 'brick', s, t, 0xf3e6dc, place(0));
        for (i = 0; i < n; i++) {                   // kemer taşları: dik dizilmiş tuğla
          var f = Math.PI * (i + 0.5) / n, bx = -Math.cos(f) * (half + 0.09), by = y0 + Math.sin(f) * (rise + 0.09), k = new THREE.BoxGeometry(0.21, Math.PI * (half + rise) / 2 / n - 0.02, 0.05); k.rotateZ(Math.atan2(Math.sin(f) * half, -Math.cos(f) * rise)); k.translate(bx, by, t + 0.015); place(0)(k); B.geo('d', 'flat', k, B.mul(i % 2 ? 0x9a5644 : 0x864a3c, 0.94 + B.hash(i, m) * 0.14));
        }
      });
      // korniş, damlalık, güverte kenarında aşınmış uyarı boyası
      [[x + w / 2, z - 0.06, w + 0.24, 0.12], [x + w / 2, z + d + 0.06, w + 0.24, 0.12], [x - 0.06, z + d / 2, 0.12, d], [x + w + 0.06, z + d / 2, 0.12, d]].forEach(function (q) { B.box('u', 'conc', q[2], 0.18, q[3], q[0], H - 0.11, q[1], PALE); B.box('d', 'conc', q[2] - 0.05, 0.12, Math.max(0.07, q[3] - 0.05), q[0], H - 0.29, q[1], DARK); });
      var c = B.C(0xb98a34); function strip(x0, z0, x1, z1) { var n = Math.ceil(Math.max(x1 - x0, z1 - z0)), i; for (i = 0; i < n; i++) { var a = i / n, b = (i + 1) / n, X = x1 - x0 > z1 - z0, k = [c[0], c[1], c[2], 0.25 + 0.6 * B.hash(i + x0, z0)]; B.quad('d', 'paint', X ? [[x0 + (x1 - x0) * a, H + 0.006, z0], [x0 + (x1 - x0) * b, H + 0.006, z0], [x0 + (x1 - x0) * b, H + 0.006, z1], [x0 + (x1 - x0) * a, H + 0.006, z1]] : [[x0, H + 0.006, z0 + (z1 - z0) * a], [x1, H + 0.006, z0 + (z1 - z0) * a], [x1, H + 0.006, z0 + (z1 - z0) * b], [x0, H + 0.006, z0 + (z1 - z0) * b]], [0, 1, 0], null, [k, k, k, k]); } }
      strip(x + 0.12, z + 0.12, x + w - 0.12, z + 0.26); strip(x + 0.12, z + d - 0.26, x + w - 0.12, z + d - 0.12);
    }

    // duvara oturan sürgülü çelik kapı, takım renginde. x, z orta; w en; ns 1 güneye, -1 kuzeye bakar
    function door(x, z, w, ns, team) {
      var c = TEAM[team] || TEAM.blue, h = 3.7, f = K.WALL_T / 2, n = Math.round(w / 0.5), i;
      B.at(x, z + ns * f, ns > 0 ? 0 : Math.PI, function () {
        B.box('d', 'steel', w + 0.5, h + 0.25, 0.05, 0, (h + 0.25) / 2, 0.03, 0x3a342e);
        for (i = 0; i < n; i++) B.box('d', 'sheet', w / n - 0.03, h, 0.05 + (i % 2) * 0.035, -w / 2 + (i + 0.5) * w / n, h / 2, 0.075, B.mul(c, 0.92 + B.hash(i, x) * 0.14));
        [0.35, h * 0.5, h - 0.25].forEach(function (y) { B.box('d', 'steel', w, 0.12, 0.05, 0, y, 0.15, B.mul(c, 0.7)); });
        B.box('d', 'steel', 0.06, h, 0.06, 0, h / 2, 0.15, 0x3a342e); [-0.3, 0.3].forEach(function (q) { B.box('d', 'steel', 0.05, 0.5, 0.07, q, 1.15, 0.17, 0xb9b2a2); });
        B.box('u', 'steel', w + 1.6, 0.16, 0.18, 0, h + 0.28, 0.1, IRON); for (i = 0; i < 4; i++) B.cyl('d', 'steel', 0.1, 0.1, 0.06, -w / 2 + 0.6 + i * (w - 1.2) / 3, h + 0.13, 0.2, IRON, 10);
        B.box('d', 'conc', w + 0.8, 0.05, 0.5, 0, 0.025, 0.25, DARK);
        [-1, 1].forEach(function (s) { B.box('d', 'glow', 0.16, 0.12, 0.1, s * (w / 2 + 0.55), h + 0.62, 0.16, 0xffe2a8); B.lathe('d', 'cloth', [[0.24, h + 0.66], [0.12, h + 0.78], [0.05, h + 0.84], [0, h + 0.84]], 12, s * (w / 2 + 0.55), 0.16, IRON); });
      });
    }
    // yere sürülmüş doğuş alanı: çerçeve ve köşe taraması
    function zone(x, z, w, d, team) {
      var c = TEAM[team] || TEAM.blue, t = 0.14, i; B.paint(x, z, x + w, z + t, c, 0.8); B.paint(x, z + d - t, x + w, z + d, c, 0.8); B.paint(x, z, x + t, z + d, c, 0.8); B.paint(x + w - t, z, x + w, z + d, c, 0.8);
      for (i = 1; i < 5; i++) B.paint(x + i * w / 5 - t / 2, z, x + i * w / 5 + t / 2, z + d, c, 0.6);
    }

    // ---------- duvarlar kurulduktan sonra ----------
    // tuğla ayaklar arasında demir pencere, kör kemer ya da çıplak duvar
    function bay(e, u, w, seed) {
      var q = B.hash(seed, 3), H = K.WALL_H, ww = Math.min(2.4, w - 1.5), y0 = 2.5, h = 1.9, i, n = 24, s, half = ww / 2, rise = 0.5;
      if (ww < 1.4) return;
      if (q < 0.72) {                               // kemerli pencere; bir kısmı tuğlayla örülmüş
        var shut = B.hash(seed, 8) < 0.3; s = new THREE.Shape(); s.moveTo(-half, 0); s.lineTo(half, 0); s.lineTo(half, h); for (i = 1; i < 10; i++) s.lineTo(half - ww * i / 10, h + Math.sin(Math.PI * i / 10) * rise); s.lineTo(-half, h); s.lineTo(-half, 0);
        var g = B.metric(new THREE.ShapeGeometry(s), 'brick'); B.stick('d', shut ? 'brick' : 'flat', g, e, u, y0, 0.012, shut ? 0xb9a79a : function (x, y) { return B.mix(0x33403f, 0x7f9192, Math.max(0, Math.min(1, (y - y0) / (h + rise)))); });
        for (i = 0; i <= 14; i++) { var f = Math.PI * i / 14, bx = Math.cos(f) * half, by = h + Math.sin(f) * rise, k = new THREE.BoxGeometry(0.24, 0.13, 0.07); k.rotateZ(Math.atan2(Math.sin(f), Math.cos(f) * 0.75)); k.translate(Math.cos(f) * (half + 0.1), by + Math.sin(f) * 0.09, 0); B.stick('d', 'flat', k, e, u, y0, 0.035, i % 2 ? 0x8f5040 : 0x7c4437); }
        B.on('d', 'conc', e, u, ww + 0.4, y0 - 0.08, 0.16, 0.16, 0, PALE);
        if (!shut) { for (i = 1; i < 5; i++) B.on('d', 'flat', e, u - half + i * ww / 5, 0.035, y0 + (h + rise * 0.8) / 2, h + rise * 0.8, 0.04, 0.015, IRON); for (i = 0; i < 4; i++) B.on('d', 'flat', e, u, ww, y0 + i * h / 3, 0.035, 0.045, 0.015, IRON);
          if (B.hash(seed, 12) < 0.5) B.face('d', 'flat', e, u - half + ww * 0.2, u - half + ww * 0.4, y0 + 0.02, y0 + h / 3, 0.02, 0x15120f, 0x1c1814); }      // kırık cam
      } else if (q < 0.86) {                        // havalandırma pervazı
        B.on('d', 'conc', e, u, 1.5, 4.1, 1.1, 0.06, 0, PALE); for (i = 0; i < 6; i++) B.on('d', 'flat', e, u, 1.24, 3.68 + i * 0.165, 0.05, 0.05, 0.05, IRON);
      }
      if (B.hash(seed, 21) < 0.34) {                // duvar dibinden geçen boru
        B.on('d', 'flat', e, u + half + 0.35, 0.11, H / 2 - 0.2, H - 0.5, 0.11, 0.03, 0x6f5c4c); for (i = 0; i < 4; i++) B.on('d', 'flat', e, u + half + 0.35, 0.2, 0.7 + i * 1.5, 0.06, 0.14, 0, IRON);
      }
    }
    function hall(x, z, w, d, h, seed) {            // testere dişli çatılı fabrika
      var n = Math.max(2, Math.round(w / 6)), i, t = w / n, c = B.mul(0xe6d5c8, 0.95), s;
      B.box('f', 'brick', w, h, d, x + w / 2, h / 2, z + d / 2, c, [3]); B.box('f', 'conc', w + 0.3, 0.3, d + 0.3, x + w / 2, h, z + d / 2, PALE);
      for (i = 0; i < n; i++) {
        s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(t, 0); s.lineTo(t, 2.6); s.lineTo(0, 0); B.extrude('f', 'brick', s, d, 0xd8c6b8, function (g) { g.translate(x + i * t, h + 0.1, z); });
        B.quad('f', 'sheet', [[x + i * t, h + 0.16, z - 0.2], [x + (i + 1) * t, h + 2.78, z - 0.2], [x + (i + 1) * t, h + 2.78, z + d + 0.2], [x + i * t, h + 0.16, z + d + 0.2]], [-0.4, 0.91, 0], null, 0x7d5d4e);
        B.quad('f', 'flat', [[x + (i + 1) * t + 0.03, h + 0.4, z + 0.6], [x + (i + 1) * t + 0.03, h + 0.4, z + d - 0.6], [x + (i + 1) * t + 0.03, h + 2.4, z + d - 0.6], [x + (i + 1) * t + 0.03, h + 2.4, z + 0.6]], [1, 0, 0], null, [0x46585c, 0x46585c, 0x9fb4b8, 0x9fb4b8]);
      }
      for (var y = 7.2; y < h - 1.2; y += 3) [[z - 0.03, -1], [z + d + 0.03, 1]].forEach(function (f) { for (i = 0; i < Math.floor(w / 2.6); i++) { var a = x + (i + 0.5) * w / Math.floor(w / 2.6); B.quad('f', 'flat', [[a - 0.6, y, f[0]], [a + 0.6, y, f[0]], [a + 0.6, y + 1.5, f[0]], [a - 0.6, y + 1.5, f[0]]], [0, 0, f[1]], null, [0x2f3a3a, 0x2f3a3a, 0x71868a, 0x71868a]); } });
      for (y = 7.2; y < h - 1.2; y += 3) [[x - 0.03, -1], [x + w + 0.03, 1]].forEach(function (f) { for (i = 0; i < Math.floor(d / 2.6); i++) { var a = z + (i + 0.5) * d / Math.floor(d / 2.6); B.quad('f', 'flat', [[f[0], y, a - 0.6], [f[0], y, a + 0.6], [f[0], y + 1.5, a + 0.6], [f[0], y + 1.5, a - 0.6]], [f[1], 0, 0], null, [0x2f3a3a, 0x2f3a3a, 0x71868a, 0x71868a]); } });
    }
    function chimney(x, z, h) {
      B.box('f', 'brick', 4.2, 6, 4.2, x, 3, z, 0xe6d5c8); B.box('f', 'conc', 4.6, 0.4, 4.6, x, 6.1, z, PALE);
      B.cyl('f', 'brick', 1.75, 1.05, h - 6, x, 6 + (h - 6) / 2, z, 0xffffff, 20, true);
      B.lathe('f', 'brick', [[1.05, h - 1.4], [1.35, h - 1.1], [1.4, h - 0.3], [1.25, h], [0.85, h], [0.85, h - 1]], 20, x, z, 0x8a6a5e);
      for (var y = 10; y < h - 2; y += 4) { var r = 1.75 - 0.7 * (y - 6) / (h - 6); B.cyl('f', 'flat', r + 0.03, r + 0.02, 0.14, x, y, z, IRON, 20, true); }
    }
    function tank(x, z, h) {                        // su kulesi
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { B.rod('f', 'flat', [x + q[0] * 1.7, 0, z + q[1] * 1.7], [x + q[0] * 1.2, h, z + q[1] * 1.2], 0.12, IRON, 6); });
      [[h * 0.45, 1.48], [h * 0.75, 1.34]].forEach(function (q) { [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (n) { B.box('f', 'flat', n[0] ? 0.1 : q[1] * 2, 0.1, n[0] ? q[1] * 2 : 0.1, x + n[0] * q[1], q[0], z + n[1] * q[1], IRON); }); });
      B.lathe('f', 'sheet', [[0, h - 0.5], [1.7, h], [1.9, h + 0.15], [1.9, h + 2.8], [2.0, h + 2.85], [0, h + 3.7]], 20, x, z, 0x84614f);
    }
    // bütün duvarlar, zemin ve dışarısı
    function yard() {
      var H = K.WALL_H, list = B.edges(), T = B.T; B.hideEngine();
      B.ground('slab', function (x, z) { return B.mix(0xe9e6de, 0xcfa890, Math.max(0, B.smooth(x + 50, z + 20, 7) - 0.42) * 0.9); }, ['slab', 0xc4b8aa]);      // tuğla tozu yer yer kızartır
      B.skin(list, [{ y0: 0, y1: 0.75, mat: 'conc', color: B.mul(DARK, 1.05) }, { y0: 0.75, y1: H, mat: 'brick', color: 0xffffff }]);
      list.forEach(function (e, ei) {
        var n = Math.max(1, Math.round(e.len / 5.6)), w = e.len / n, i, k, m = Math.floor(e.len / 0.5), c0 = B.corner(e, -1), c1 = B.corner(e, e.len), mid = e.len / 2;
        B.on('d', 'conc', e, mid, e.len, 0.79, 0.09, 0.07, 0, PALE);
        for (i = 0; i <= n; i++) { if ((i === 0 && c0 < 0) || (i === n && c1 < 0)) continue; B.on('u', 'brick', e, i * w, 0.85, H / 2 - 0.1, H - 0.5, 0.13, 0, 0xf2e3d8); B.on('d', 'conc', e, i * w, 0.95, 0.42, 0.84, 0.17, 0, DARK); B.on('d', 'conc', e, i * w, 0.97, H - 0.72, 0.12, 0.18, 0, PALE); }
        B.on('d', 'brick', e, mid, e.len, H - 0.42, 0.18, 0.09, 0, 0xead6c8); for (i = 0; i < m; i++) B.on('d', 'flat', e, (i + 0.5) * e.len / m, 0.2, H - 0.58, 0.14, 0.07, 0, 0x8f5040);      // diş sırası
        B.on('u', 'conc', e, mid, e.len + 0.3, H - 0.02, 0.2, T + 0.34, -T - 0.17, PALE);
        for (i = 0; i < n; i++) { var p = B.pt(e, (i + 0.5) * w, 0, 0); if (Math.abs(p[0]) < 6 && Math.abs(e.nz) === 1 && e.len > 20) continue; bay(e, (i + 0.5) * w, w, ei * 40 + i + 2); }      // kapıların üstü boş kalır
      });
      var x0 = K.GX + 2, x1 = K.GX + K.GW - 2, z0 = K.GZ + 2, z1 = K.GZ + K.GD - 2;
      hall(x0 - 4, z0 - 21, x1 - x0 - 6, 14, 10.5, 1); hall(x1 + 6, z0 + 8, 18, 26, 9.5, 2); hall(x0 - 25, z1 - 32, 18, 24, 11, 3); hall(x0 + 14, z1 + 7, 28, 14, 9, 4);
      chimney(x0 - 10, z0 + 8, 34); chimney(x1 + 13, z1 - 8, 25); tank(x0 - 9, z1 + 6, 11);
      B.contact();
    }
    return { barrier: barrier, block: block, bricks: bricks, wagon: wagon, track: track, steps: steps, bridge: bridge, door: door, zone: zone, yard: yard };
  };
})();
