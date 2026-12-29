/* BASIC-STRIKE · Harita parçaları: Cephe takımı
   Köy evlerinin ortak parçaları: pencere, kapı, dükkân, cumba, sarmaşık, fener, kiremit çatı. village_parts ve street_parts kullanır.
   Yerel ölçü: x sağa, y yukarı, z dışarı; duvar yüzü z = 0. Çağıran, B.at() ile yerine koyar. Hiçbiri mermiyi tutmaz. */
(function () {
  var P = window.BS_MAP_PARTS = window.BS_MAP_PARTS || {};

  // Ege köyü paleti: kireç, krem, açık aşı; tahtalar üç tonda
  var PAL = { wall: [0xedf0f2, 0xe9eaea, 0xe9e2d6, 0xe3d2bb, 0xe6d3c9], shutter: [0x55705f, 0x5f7f8b, 0x7a5439, 0x55705f], trim: 0xd8cfbc, stone: 0xd6cbb6, wood: 0x8a6a4c, dark: 0x55402c, iron: 0x3a3632, tile: 0xf2e2d4, leaf: 0x7f9a58, bloom: [0xa8486a, 0xb4593c, 0xc9a24a] };

  P.facade = function (K) {
    var B = K.brush(), Z = 0;                       // Z: cumba gibi öne çıkan yüzeyin payı
    function flat(x0, x1, y0, y1, z, c, mat) { B.quad('d', mat || 'flat', [[x0, y0, Z + z], [x1, y0, Z + z], [x1, y1, Z + z], [x0, y1, Z + z]], [0, 0, 1], null, c); }
    function box(mat, w, h, d, x, y, z, c) { B.box('d', mat, w, h, d, x, y, Z + z, c, [5]); }

    // yaprak kartı: ortası (x, y, z), yüzü n yönünde
    function card(kind, x, y, z, s, nx, ny, nz, c, roll) {
      var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
      var a = Math.abs(ny) > 0.9 ? [1, 0, 0] : [nz, 0, -nx], m = Math.sqrt(a[0] * a[0] + a[2] * a[2]); a = [a[0] / m, 0, a[2] / m];
      var b = [ny * a[2], nz * a[0] - nx * a[2], -ny * a[0]], q = Math.cos(roll || 0) * s / 2, r = Math.sin(roll || 0) * s / 2;
      function v(i, j) { var p = i * q - j * r, t = i * r + j * q; return [x + a[0] * p + b[0] * t, y + b[1] * t, z + a[2] * p + b[2] * t]; }
      B.quad(kind, 'leaf', [v(-1, -1), v(1, -1), v(1, 1), v(-1, 1)], [nx, ny, nz], [[0, 0], [1, 0], [1, 1], [0, 1]], c);
    }
    // eğimli kiremit yüzey: p = [saçak a, saçak b, mahya b, mahya a]
    function slope(kind, p, c) {
      var a = new THREE.Vector3().fromArray(p[0]), e = new THREE.Vector3().fromArray(p[1]).sub(a).normalize(), q = new THREE.Vector3().fromArray(p[2]).sub(a), n = new THREE.Vector3().crossVectors(e, q).normalize(); if (n.y < 0) n.negate();
      var up = new THREE.Vector3().crossVectors(n, e); if (up.y < 0) up.negate();
      B.quad(kind, 'tile', p, [n.x, n.y, n.z], p.map(function (v) { v = new THREE.Vector3().fromArray(v); return [v.dot(e), v.dot(up)]; }), c === undefined ? PAL.tile : c);
    }
    // dört yana eğimli çatı; mahya uzun kenar boyunca
    function hip(kind, x0, x1, z0, z1, y, rise, ov, c) {
      var alongX = x1 - x0 >= z1 - z0, h = Math.min(x1 - x0, z1 - z0) / 2, ye = y - ov * rise / h, yr = y + rise, X0 = x0 - ov, X1 = x1 + ov, Z0 = z0 - ov, Z1 = z1 + ov;
      var a = alongX ? [x0 + h, yr, (z0 + z1) / 2] : [(x0 + x1) / 2, yr, z0 + h], b = alongX ? [x1 - h, yr, (z0 + z1) / 2] : [(x0 + x1) / 2, yr, z1 - h];
      slope(kind, [[X0, ye, Z1], [X1, ye, Z1], alongX ? b : b, alongX ? a : b], c); slope(kind, [[X1, ye, Z0], [X0, ye, Z0], a, alongX ? b : a], c);
      slope(kind, [[X0, ye, Z0], [X0, ye, Z1], alongX ? a : b, a], c); slope(kind, [[X1, ye, Z1], [X1, ye, Z0], alongX ? b : a, b], c);
      if (kind !== 'f') { B.quad('d', 'flat', [[X0, ye - 0.02, Z0], [X1, ye - 0.02, Z0], [X1, ye - 0.02, Z1], [X0, ye - 0.02, Z1]], [0, -1, 0], null, PAL.wood); [[(X0 + X1) / 2, Z0, X1 - X0, 0.06], [(X0 + X1) / 2, Z1, X1 - X0, 0.06], [X0, (Z0 + Z1) / 2, 0.06, Z1 - Z0], [X1, (Z0 + Z1) / 2, 0.06, Z1 - Z0]].forEach(function (q) { B.box('d', 'flat', q[2], 0.13, q[3], q[0], ye - 0.02, q[1], 0x9a6048); }); }
      B.rod(kind === 'f' ? 'f' : 'd', 'flat', a, b, 0.1, 0xa8674e, 6);
    }
    // iki yana eğimli çatı: mahya x boyunca, uçlarda üçgen duvar
    function gable(x0, x1, z0, z1, y, rise, ov, mat, c) {
      var zm = (z0 + z1) / 2, h = (z1 - z0) / 2, ye = y - ov * rise / h, yr = y + rise, X0 = x0 - ov * 0.7, X1 = x1 + ov * 0.7, w = PAL.wood;
      slope('u', [[X0, ye + 0.05, z1 + ov], [X1, ye + 0.05, z1 + ov], [X1, yr + 0.05, zm], [X0, yr + 0.05, zm]]); slope('u', [[X1, ye + 0.05, z0 - ov], [X0, ye + 0.05, z0 - ov], [X0, yr + 0.05, zm], [X1, yr + 0.05, zm]]);
      [[x0, -1], [x1, 1]].forEach(function (q) { B.quad('u', mat, [[q[0], y, z0], [q[0], y, z1], [q[0], yr, zm], [q[0], yr, zm]], [q[1], 0, 0], null, c); });
      [X0, X1].forEach(function (q) { [z0 - ov, z1 + ov].forEach(function (p) { var L = Math.sqrt((h + ov) * (h + ov) + (yr - ye) * (yr - ye)), g = new THREE.BoxGeometry(0.07, 0.2, L), a = Math.atan2(yr - ye, h + ov) * (p < zm ? -1 : 1); g.rotateX(a); g.translate(q, (ye + yr) / 2 - 0.05, (p + zm) / 2); B.geo('d', 'flat', g, w); }); });
      [z0 - ov, z1 + ov].forEach(function (q) { B.box('d', 'flat', X1 - X0, 0.12, 0.06, (X0 + X1) / 2, ye, q, 0x9a6048); }); B.rod('d', 'flat', [X0, yr + 0.06, zm], [X1, yr + 0.06, zm], 0.11, 0xa8674e, 6);
      for (var i = 0, n = Math.round((x1 - x0) / 0.8); i <= n; i++) [[z0, -1], [z1, 1]].forEach(function (q) { B.box('d', 'flat', 0.09, 0.11, ov, x0 + i * (x1 - x0) / n, y - ov * rise / h / 2 - 0.07, q[0] + q[1] * ov / 2, w, null, q[1] * Math.atan2(rise, h)); });
    }
    // baca
    function chimney(kind, x, y, z, h) { B.box(kind, 'plaster', 0.62, h, 0.5, x, y + h / 2, z, 0xd9cdb6); B.box(kind, 'flat', 0.78, 0.09, 0.66, x, y + h, z, 0xa8674e); B.box(kind, 'flat', 0.44, 0.2, 0.34, x, y + h + 0.14, z, 0x6b4334); }

    // pencere: söve, cam, çıta, kepenk, denizlik; o.shut kapalı kepenk, o.pot saksı, o.bars demir
    function win(x, y, w, h, s, o) {
      o = o || {}; var x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2, f = s.frame || PAL.dark, i;
      box('flat', w + 0.26, h + 0.24, 0.05, x, y + 0.02, 0.025, s.trim || PAL.trim);
      if (o.shut) { flat(x0, x1, y0, y1, 0.055, 0x1f1a14); [-1, 1].forEach(function (k) { box('wood', w / 2 - 0.02, h - 0.02, 0.04, x + k * w / 4, y, 0.075, s.shutter); flat(x + k * w / 4 - w / 4 + 0.03, x + k * w / 4 + w / 4 - 0.03, y0 + h * 0.2, y0 + h * 0.2 + 0.07, 0.099, B.mul(s.shutter, 0.7)); flat(x + k * w / 4 - w / 4 + 0.03, x + k * w / 4 + w / 4 - 0.03, y1 - h * 0.2 - 0.07, y1 - h * 0.2, 0.099, B.mul(s.shutter, 0.7)); }); }
      else {
        flat(x0, x1, y0, y1, 0.053, [B.C(0x1c2226), B.C(0x242c30), B.C(0x5b6d73), B.C(0x46555b)]);
        [[x0, x0 + 0.06, y0, y1], [x1 - 0.06, x1, y0, y1], [x0, x1, y0, y0 + 0.06], [x0, x1, y1 - 0.06, y1], [x - 0.03, x + 0.03, y0, y1], [x0, x1, y0 + h * 0.62, y0 + h * 0.62 + 0.045]].forEach(function (q) { flat(q[0], q[1], q[2], q[3], 0.062, f); });
        if (o.bars) for (i = 1; i < 6; i++) box('flat', 0.025, h, 0.03, x0 + i * w / 6, y, 0.12, PAL.iron);
        else if (s.shutter) [-1, 1].forEach(function (k) { var c = x + k * (w / 2 + w / 4 + 0.06), q = w / 4 - 0.03; box('wood', w / 2 - 0.02, h + 0.06, 0.045, c, y, 0.06, s.shutter); flat(c - q, c + q, y0 + h * 0.18, y0 + h * 0.18 + 0.07, 0.086, B.mul(s.shutter, 0.7)); flat(c - q, c + q, y1 - h * 0.18 - 0.07, y1 - h * 0.18, 0.086, B.mul(s.shutter, 0.7)); });
      }
      box('flat', w + 0.4, 0.08, 0.2, x, y0 - 0.1, 0.1, s.trim || PAL.trim);
      if (o.pot) {
        box('flat', w - 0.06, 0.18, 0.2, x, y0 + 0.02, 0.16, 0x9a5f45); var n = Math.round(w / 0.24), c = PAL.bloom[Math.floor(B.hash(x + y, w + h + Z) * 2)];
        for (i = 0; i < n; i++) card('d', x0 + (i + 0.5) * w / n, y0 + 0.2 + (i % 2) * 0.05, Z + 0.2, 0.42, (i % 2 - 0.5) * 0.5, 0.5, 1, i % 3 === 1 ? c : PAL.leaf, i * 1.7);
      }
    }
    // kapı: taş söve, tahta kanat, eşik; o.top ışıklık, o.canopy kiremit saçak
    function door(x, w, h, s, o) {
      o = o || {}; var i, n = w > 1.3 ? 2 : 1, H = h + (o.top ? 0.42 : 0); Z += 0.05;      // süpürgelik ve silme kapının arkasında kalsın
      [-1, 1].forEach(function (k) { box('stone', 0.2, H + 0.02, 0.13, x + k * (w / 2 + 0.1), H / 2, 0.065, PAL.stone); }); box('stone', w + 0.56, 0.24, 0.17, x, H + 0.12, 0.085, PAL.stone);
      box('stone', w + 0.5, 0.12, 0.42, x, 0.06, 0.21, PAL.stone); flat(x - w / 2, x + w / 2, 0.1, H, 0.008, 0x1d1712);
      for (i = 0; i < n; i++) {
        var c = x + (i - (n - 1) / 2) * w / n, q = w / n / 2; box('wood', w / n - 0.03, h - 0.12, 0.05, c, h / 2 + 0.06, 0.035, s.door || PAL.wood);
        [0.42, h * 0.52, h - 0.28].forEach(function (y) { flat(c - q + 0.05, c + q - 0.05, y, y + 0.1, 0.063, B.mul(s.door || PAL.wood, 0.66)); }); box('flat', 0.05, 0.14, 0.05, c + (n === 2 ? (i ? -1 : 1) * (q - 0.1) : q - 0.13), 1.08, 0.085, PAL.iron);
      }
      if (o.top) { flat(x - w / 2, x + w / 2, h + 0.05, H, 0.03, 0x34434a); for (i = 1; i < 4; i++) flat(x - w / 2 + i * w / 4 - 0.02, x - w / 2 + i * w / 4 + 0.02, h + 0.05, H, 0.036, PAL.dark); }
      if (o.canopy) { var y = H + 0.42; slope('u', [[x - w / 2 - 0.5, y, Z + 0.85], [x + w / 2 + 0.5, y, Z + 0.85], [x + w / 2 + 0.5, y + 0.42, Z], [x - w / 2 - 0.5, y + 0.42, Z]]); box('flat', w + 1, 0.09, 0.07, x, y - 0.03, 0.8, PAL.wood); [-1, 1].forEach(function (k) { var X = x + k * (w / 2 + 0.36); B.rod('d', 'flat', [X, y - 0.62, Z + 0.04], [X, y - 0.05, Z + 0.72], 0.045, PAL.wood, 4); }); }
      Z -= 0.05;
    }
    // dükkân: tahta bölmeli vitrin ve kumaş tente
    function shop(x, w, s, cloth) {
      var n = Math.max(3, Math.round(w / 0.8)), i, c = s.shutter || PAL.shutter[2], cw = w / n; Z += 0.05;
      box('flat', w + 0.3, 2.85, 0.06, x, 1.425, 0.03, B.mul(c, 0.62)); box('flat', w + 0.4, 0.42, 0.12, x, 2.86, 0.06, c); box('flat', w + 0.5, 0.06, 0.18, x, 3.1, 0.09, B.mul(c, 0.8));
      for (i = 0; i < n; i++) {
        var X = x - w / 2 + (i + 0.5) * cw, d = i === Math.floor(n / 2);
        box('wood', cw - 0.1, d ? 1.0 : 0.72, 0.05, X, d ? 0.55 : 0.42, 0.075, c); flat(X - cw / 2 + 0.07, X + cw / 2 - 0.07, d ? 1.12 : 0.86, 2.56, 0.064, [B.C(0x1c2023), B.C(0x22282b), B.C(0x55646a), B.C(0x46545a)]); flat(X - cw / 2 + 0.07, X + cw / 2 - 0.07, 2.02, 2.07, 0.07, c);
      }
      awning(x, w + 0.5, 3.02, 1.15, cloth); Z -= 0.05;
    }
    // kumaş tente: açık-koyu şerit, önünde sarkan etek
    function awning(x, w, y, d, c) {
      var n = Math.max(4, Math.round(w / 0.42)), i, a = w / n, pale = B.mix(c, 0xded3bd, 0.78);
      for (i = 0; i < n; i++) { var k = i % 2 ? pale : B.mix(c, 0xb9ab90, 0.22), X = x - w / 2 + i * a; B.quad('u', 'cloth', [[X, y - 0.42, Z + d], [X + a, y - 0.42, Z + d], [X + a, y, Z + 0.02], [X, y, Z + 0.02]], [0, 0.93, 0.36], null, k); B.quad('d', 'cloth', [[X, y - 0.62 - (i % 2) * 0.03, Z + d + 0.01], [X + a, y - 0.62 - (i % 2) * 0.03, Z + d + 0.01], [X + a, y - 0.42, Z + d], [X, y - 0.42, Z + d]], [0, 0.1, 1], null, B.mul(k, 0.9)); }
      [-1, 1].forEach(function (s) { B.rod('d', 'flat', [x + s * w * 0.46, y - 0.75, Z + 0.03], [x + s * w * 0.46, y - 0.44, Z + d - 0.05], 0.022, PAL.iron, 4); });
    }
    // cumba: öne çıkan üst kat, altında payandalar
    function bay(x, w, y0, y1, d, s) {
      var h = y1 - y0, n = Math.max(2, Math.round(w / 1.1)), i;
      B.box('u', 'plaster', w, h, d, x, y0 + h / 2, d / 2, s.wall, [5]); [-1, 1].forEach(function (k) { B.box('d', 'flat', 0.13, h, 0.13, x + k * (w / 2 - 0.05), y0 + h / 2, d - 0.05, PAL.wood); });
      B.box('d', 'flat', w + 0.12, 0.16, d + 0.08, x, y0 + 0.02, d / 2 + 0.03, PAL.wood); B.box('d', 'flat', w + 0.06, 0.12, 0.09, x, y1 - 0.12, d, PAL.wood);
      for (i = 0; i < 3; i++) { var X = x + (i - 1) * (w / 2 - 0.16); B.rod('d', 'flat', [X, y0 - 0.62, 0.02], [X, y0 - 0.02, d - 0.05], 0.06, PAL.wood, 4); }
      Z = d; for (i = 0; i < n; i++) win(x + (i - (n - 1) / 2) * (w - 0.3) / n, y0 + h * 0.52, 0.62, 1.35, { shutter: null, trim: PAL.wood, frame: PAL.dark }); Z = 0;
    }
    // duvar feneri
    function lantern(x, y) { box('flat', 0.05, 0.05, 0.34, x, y + 0.24, 0.17, PAL.iron); box('flat', 0.22, 0.05, 0.22, x, y + 0.17, 0.3, PAL.iron); B.box('d', 'glow', 0.14, 0.22, 0.14, x, y + 0.03, Z + 0.3, 0xffe0a6); box('flat', 0.17, 0.03, 0.17, x, y - 0.09, 0.3, PAL.iron); }
    // sarmaşık ya da begonvil: x çevresinde yukarı açılır
    function vine(x, y0, y1, w, c, seed) {
      var n = Math.round((y1 - y0) * w * 3.2), i; B.rod('d', 'flat', [x, 0, 0.05], [x + (B.hash(seed, 1) - 0.5) * 0.5, y0 + 0.4, 0.07], 0.045, 0x6b5440, 5);
      for (i = 0; i < n; i++) { var a = B.hash(seed + i, 3), t = B.hash(seed - i, 7), k = Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.2)); card('d', x + (a - 0.5) * w * (0.5 + 0.5 * k), y0 + t * (y1 - y0), 0.1 + B.hash(i, seed) * 0.22, 0.75 + a * 0.3, (a - 0.5) * 0.9, 0.35, 1, B.hash(i, seed + 5) < 0.45 && c ? c : B.mul(PAL.leaf, 0.75 + t * 0.35), i * 2.3); }
    }
    return { PAL: PAL, card: card, slope: slope, hip: hip, gable: gable, chimney: chimney, win: win, door: door, shop: shop, awning: awning, bay: bay, lantern: lantern, vine: vine };
  };
})();
