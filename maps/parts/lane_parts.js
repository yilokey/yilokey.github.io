/* BASIC-STRIKE · Harita parçaları: Kıvrımlı sokak
   Sınırı setMapLine ile verilen haritanın evleri, bahçe duvarı ve eğik duran siperleri (fıçı, kontrplak, kum torbası, odun yığını, sandık).
   Banana 1v1 kullanır. Yerel ölçü: x duvar boyunca sağa, y yukarı, z sokağa doğru; B.at() yerine koyar. */
(function () {
  var P = window.BS_MAP_PARTS = window.BS_MAP_PARTS || {};

  P.lane = function (K) {
    var B = K.brush(), F = P.facade(K), PAL = F.PAL, OV = 0.45, BACK = 1.1, SL = 0.42;

    // ---------- duvarlar ----------
    /* pts: köşeler · walls[i]: pts[i] ile sonrakinin arasındaki duvar
       { g: ev numarası (aynı ev aynı renk), h: yükseklik, garden: bahçe duvarı, look: fn(genişlik, biçim) cephedekiler } */
    function street(pts, walls, styles) {
      var n = pts.length, S = walls.map(function (w, i) {
        var a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.sqrt(dx * dx + dz * dz);
        return { a: a, b: b, dx: dx / l, dz: dz / l, nx: -dz / l, nz: dx / l, len: l, w: w };
      });
      // köşenin iki duvara birden eşit uzaklıktaki noktası: çatılar ve silmeler köşede birleşsin
      function miter(i, o) { var p = S[(i + n - 1) % n], q = S[i % n], k = 1 + p.nx * q.nx + p.nz * q.nz, v = pts[i % n]; if (k < 0.35) k = 0.35; return [v[0] + (p.nx + q.nx) / k * o, v[1] + (p.nz + q.nz) / k * o]; }
      function turn(i) { var p = S[(i + n - 1) % n], q = S[i % n]; return p.dx * q.dz - p.dz * q.dx; }       // eksi: sokağa çıkan köşe, artı: içe giren köşe

      S.forEach(function (s, i) {
        var st = styles[s.w.g], h = s.w.h, c0 = turn(i), c1 = turn(i + 1), no = [s.nx, 0, s.nz];
        function dark(u, y) {
          var d = 1; if (c0 > 0.3) d *= 1 - 0.28 * Math.max(0, 1 - u / 1.1); if (c1 > 0.3) d *= 1 - 0.28 * Math.max(0, 1 - (s.len - u) / 1.1);
          return d * (y < 0.05 ? 0.72 : 1) * (0.93 + B.smooth(s.a[0] + s.dx * u + 700, y * 1.5 + s.a[1] + s.dz * u + 700, 4) * 0.13);
        }
        function pt(u, y, o) { return [s.a[0] + s.dx * u + s.nx * o, y, s.a[1] + s.dz * u + s.nz * o]; }
        function band(mat, y0, y1, o, c) {
          var m = Math.max(1, Math.round(s.len / 2)), k, e0 = miter(i, o), e1 = miter(i + 1, o), g0 = (e0[0] - s.a[0]) * s.dx + (e0[1] - s.a[1]) * s.dz, g1 = (e1[0] - s.a[0]) * s.dx + (e1[1] - s.a[1]) * s.dz; g0 = Math.min(0, g0); g1 = Math.max(s.len, g1);
          for (k = 0; k < m; k++) { var u = k ? s.len * k / m : g0, t = k === m - 1 ? g1 : s.len * (k + 1) / m;      // uçlar köşede komşu duvarla birleşir
            B.quad('u', mat, [pt(u, y0, o), pt(t, y0, o), pt(t, y1, o), pt(u, y1, o)], no, [[u, y0], [t, y0], [t, y1], [u, y1]], [B.mul(c, dark(u, y0)), B.mul(c, dark(t, y0)), B.mul(c, dark(t, y1)), B.mul(c, dark(u, y1))]); }
        }
        // sırt duvarı boyunca giden silme; köşelerde birleşir
        function strip(y, t, o, c, mat) {
          var a0 = miter(i, 0), b0 = miter(i + 1, 0), a1 = miter(i, o), b1 = miter(i + 1, o);
          B.quad('d', mat || 'flat', [[a1[0], y, a1[1]], [b1[0], y, b1[1]], [b1[0], y + t, b1[1]], [a1[0], y + t, a1[1]]], no, null, c);
          B.quad('d', mat || 'flat', [[a1[0], y + t, a1[1]], [b1[0], y + t, b1[1]], [b0[0], y + t, b0[1]], [a0[0], y + t, a0[1]]], [0, 1, 0], null, c);
          B.quad('d', mat || 'flat', [[a1[0], y, a1[1]], [b1[0], y, b1[1]], [b0[0], y, b0[1]], [a0[0], y, a0[1]]], [0, -1, 0], null, B.mul(c, 0.6));
        }
        var mid = pt(s.len / 2, 0, 0), rot = Math.atan2(s.nx, s.nz);

        if (s.w.garden) {                                  // bahçe duvarı: sıva, taş harpuşta, üstünde çit
          band('stone', 0, 0.7, 0.03, PAL.stone); band('plaster', 0.62, h, 0, st.wall); strip(h - 0.02, 0.2, 0.14, PAL.stone, 'stone');
          B.quad('u', 'stone', [pt(0, h + 0.18, 0.14), pt(s.len, h + 0.18, 0.14), pt(s.len, h + 0.18, -0.5), pt(0, h + 0.18, -0.5)], [0, 1, 0], null, PAL.stone);
          B.at(mid[0], mid[2], rot, function () { fence(s.len, h + 0.18); if (s.w.look) s.w.look(s.len, st); });
          return;
        }
        if (st.stone) { band('stone', 0, 2.9, 0.03, PAL.stone); band('plaster', 2.8, h, 0, st.wall); strip(2.88, 0.14, 0.09, PAL.wood); }
        else { band('stone', 0, 0.75, 0.03, PAL.stone); band('plaster', 0.67, h, 0, st.wall); strip(3.3, 0.11, 0.07, st.trim); }
        // sokağa çıkan köşede köşe taşları
        [[c0, 0, 1], [c1, s.len, -1]].forEach(function (q) { if (q[0] > -0.35 || s.len < 0.7) return; for (var y = st.stone ? 3.2 : 0.95, j = 0; y < h - 0.4; y += 0.42, j++) { var l = j % 2 ? 0.5 : 0.3, p = pt(q[1] + q[2] * l / 2, 0, 0); B.at(p[0], p[2], rot, function () { B.box('d', 'stone', l, 0.36, 0.06, 0, y, 0.02, PAL.stone, [5]); }); } });
        B.at(mid[0], mid[2], rot, function () { if (s.w.look) s.w.look(s.len, st); });

        // kiremit saçak
        var ye = h + 0.1 - OV * SL, yb = h + 0.1 + BACK * SL, a = miter(i, OV), b = miter(i + 1, OV), c = miter(i + 1, -BACK), d = miter(i, -BACK), a2 = miter(i, 0), b2 = miter(i + 1, 0), tc = B.mix(PAL.tile, 0xd9b8a2, B.hash(s.w.g, 3));
        F.slope('u', [[a[0], ye, a[1]], [b[0], ye, b[1]], [c[0], yb, c[1]], [d[0], yb, d[1]]], tc);
        B.quad('d', 'flat', [[a[0], ye - 0.03, a[1]], [b[0], ye - 0.03, b[1]], [b2[0], ye - 0.03, b2[1]], [a2[0], ye - 0.03, a2[1]]], [0, -1, 0], null, PAL.wood);
        B.quad('d', 'flat', [[a[0], ye - 0.08, a[1]], [b[0], ye - 0.08, b[1]], [b[0], ye + 0.03, b[1]], [a[0], ye + 0.03, a[1]]], no, null, 0x9a6048);
        B.rod('d', 'flat', [d[0], yb, d[1]], [c[0], yb, c[1]], 0.1, 0xa8674e, 6);
        var m = Math.round(s.len / 0.75), k; for (k = 1; k < m; k++) { var r = pt(s.len * k / m, 0, OV / 2); B.at(r[0], r[2], rot, function () { B.box('d', 'flat', 0.09, 0.11, OV - 0.08, 0, ye - 0.08, 0, PAL.wood); }); }
        // komşusu alçaksa çatının açıkta kalan yanı
        [[(i + n - 1) % n, i, a, d, -1], [(i + 1) % n, i + 1, b, c, 1]].forEach(function (q) {
          var g = S[q[0]].w.h; if (g > h - 0.05) return; var p0 = q[3], p1 = pts[q[1] % n], x = p1[0] - p0[0], z = p1[1] - p0[1], L = Math.sqrt(x * x + z * z) || 1;
          B.quad('u', 'plaster', [[p0[0], g - 0.3, p0[1]], [p1[0], g - 0.3, p1[1]], [p1[0], h + 0.1, p1[1]], [p0[0], yb, p0[1]]], [s.dx * q[4], 0, s.dz * q[4]], [[0, g], [L, g], [L, h], [0, yb]], B.mul(st.wall, 0.92));
        });
      });
    }
    // duvarın üstündeki tahta çit: boyları ve eğimleri hafif farklı
    function fence(w, y) {
      var n = Math.round(w / 0.2), i; [0.28, 0.78].forEach(function (q) { B.box('d', 'flat', w - 0.1, 0.07, 0.04, 0, y + q, -0.21, 0xa39a88); });
      for (i = 0; i < n; i++) { var r = B.hash(i * 3.7, w), h = 0.98 + r * 0.16; B.box('d', 'wood', 0.125, h, 0.025, (i + 0.5) * w / n - w / 2, y + h / 2, -0.18, B.mix(0xc9c0ae, 0xa79a85, r), null, 0, (r - 0.5) * 0.05); }
      for (i = 0; i <= Math.round(w / 2.6); i++) B.box('d', 'wood', 0.13, 1.35, 0.13, i * w / Math.round(w / 2.6) - w / 2, y + 0.67, -0.27, 0xb4a994);
    }

    // ---------- cephe parçaları ----------
    function windows(list, y, o) { return function (w, s) { list.forEach(function (q) { F.win(q * w, y, 0.85, y > 3 ? 1.3 : 1.1, s, o || {}); }); }; }
    // taş kemerli büyük kapı; örülü kemer: brick
    function archway(x, w, h, s, brick) {
      var r = w / 2, g = new THREE.Shape(), i, n = 11; g.moveTo(-r, 0); g.lineTo(r, 0); g.lineTo(r, h - r); g.absarc(0, h - r, r, 0, Math.PI, false); g.lineTo(-r, 0);
      B.extrude('d', brick ? 'brick' : 'wood', g, 0.04, brick ? 0xd8c4b4 : s.door || PAL.wood, function (q) { q.translate(x, 0, 0.02); });
      if (!brick) { B.box('d', 'flat', 0.05, h, 0.03, x, h / 2, 0.07, PAL.iron); [0.6, h - r].forEach(function (y) { B.box('d', 'flat', w - 0.1, 0.1, 0.03, x, y, 0.07, PAL.iron); }); [-1, 1].forEach(function (k) { B.box('d', 'flat', 0.06, 0.2, 0.08, x + k * 0.14, 1.1, 0.09, PAL.iron); }); }
      [-1, 1].forEach(function (k) { for (i = 0; i < Math.round((h - r) / 0.42); i++) B.box('d', 'stone', i % 2 ? 0.34 : 0.44, 0.4, 0.14, x + k * (r + 0.16), 0.21 + i * (h - r) / Math.round((h - r) / 0.42), 0.07, PAL.stone, [5]); });
      for (i = 0; i < n; i++) { var a = (i + 0.5) * Math.PI / n, b = new THREE.BoxGeometry(0.4, (r + 0.2) * Math.PI / n * 0.95, i === (n - 1) / 2 ? 0.2 : 0.14); b.rotateZ(a); b.translate(x + Math.cos(a) * (r + 0.18), h - r + Math.sin(a) * (r + 0.18), 0.07); B.geo('d', 'stone', b, B.mul(PAL.stone, 0.9 + B.hash(i, w) * 0.14)); }
    }
    function pipe(x, h) { B.box('d', 'steel', 0.1, h - 0.4, 0.1, x, h / 2, 0.09, 0x8b8272); [0.9, 2.8, 4.8].forEach(function (y) { if (y < h - 0.5) B.box('d', 'steel', 0.17, 0.06, 0.14, x, y, 0.08, 0x6f675a); }); }
    // demir balkon: tahta döşeme, korkuluk, arkasında kapı
    function balcony(x, w, y, s) {
      var i, n = Math.round(w / 0.16); B.box('u', 'wood', w, 0.1, 0.9, x, y, 0.45, PAL.wood); [-0.4, 0.4].forEach(function (q) { B.rod('d', 'flat', [x + q * w, y - 0.6, 0.03], [x + q * w, y - 0.05, 0.8], 0.05, PAL.wood, 4); });
      F.win(x, y + 1.1, 1.0, 1.9, s, {}); for (i = 0; i <= n; i++) B.box('d', 'flat', 0.022, 0.85, 0.022, x - w / 2 + i * w / n, y + 0.47, 0.87, PAL.iron);
      B.box('d', 'flat', w + 0.04, 0.04, 0.05, x, y + 0.92, 0.87, PAL.iron); [-1, 1].forEach(function (k) { B.box('d', 'flat', 0.04, 0.04, 0.86, x + k * w / 2, y + 0.92, 0.45, PAL.iron); for (i = 1; i < 5; i++) B.box('d', 'flat', 0.022, 0.85, 0.022, x + k * w / 2, y + 0.47, i * 0.18, PAL.iron); });
    }
    // duvar dibinde ot ve çalı
    function bush(x, z, s, seed) { B.at(x, z, seed || 0, function () { for (var i = 0; i < 16; i++) { var a = i * 2.4, r = (0.12 + B.hash(i, x) * 0.38) * s, y = (0.16 + B.hash(z, i) * 0.5) * s; F.card('u', Math.cos(a) * r, y, Math.sin(a) * r, (0.42 + B.hash(i, 9) * 0.25) * s, Math.cos(a) * 0.7, 0.7, Math.sin(a) * 0.7, B.mul(PAL.leaf, 0.7 + B.hash(i, 5) * 0.45), i * 1.3); } }); }

    // ---------- siperler ----------
    // mermiyi de oyuncuyu da tutan eğik kutu
    function block(x, z, rot, hx, hz, y1, fn) { K.addSlant(x, z, rot, hx, hz, 0, y1); B.at(x, z, rot, function () { B.hitBox(-hx, hx, 0, y1, -hz, hz); fn(); }); }
    function barrel(x, z) {
      var r = 0.43, h = 1.12, k = 0.88 + B.hash(x, z) * 0.2;
      B.lathe('u', 'wood', [[r * 0.84, 0], [r * 0.95, h * 0.2], [r, h * 0.5], [r * 0.95, h * 0.8], [r * 0.84, h], [r * 0.78, h], [r * 0.78, h - 0.05]], 16, x, z, B.mul(0xb98d5f, k));
      var lid = new THREE.Shape(); lid.absarc(0, 0, r * 0.8, 0, Math.PI * 2, false); B.extrude('d', 'wood', lid, 0.02, B.mul(0xa87f54, k), function (q) { q.rotateX(-Math.PI / 2); q.rotateY(x * 5); q.translate(x, h - 0.06, z); }, 12);
      [[0.1, 0.9], [0.3, 0.985], [0.7, 0.985], [0.9, 0.9]].forEach(function (q) { B.lathe('d', 'flat', [[r * q[1] + 0.004, h * q[0] - 0.035], [r * q[1] + 0.014, h * q[0]], [r * q[1] + 0.004, h * q[0] + 0.035]], 16, x, z, 0x57504a); });
      var g = new THREE.CylinderGeometry(r * 0.9, r * 0.9, h, 12); g.translate(x, h / 2, z); B.hitGeo(g);
      K.props.push({ x0: x - r * 0.88, x1: x + r * 0.88, z0: z - r * 0.88, z1: z + r * 0.88, y0: 0, y1: h });
    }
    // dik duran iki kontrplak levha
    function plywood(x, z, rot, w, h) {
      block(x, z, rot, w / 2, 0.08, h, function () {
        [-1, 1].forEach(function (k) { var c = B.mix(0xd2a873, 0xbd9160, k > 0 ? 0.2 : 0.7); B.box('u', 'wood', w / 2 - 0.012, h - (k > 0 ? 0 : 0.05), 0.035, k * w / 4, (h - (k > 0 ? 0 : 0.05)) / 2, k * 0.012, c); });
        [0.35, h - 0.35].forEach(function (y) { B.box('u', 'wood', w - 0.06, 0.1, 0.05, 0, y, -0.05, 0x9c7a52); }); [-1, 1].forEach(function (k) { B.rod('u', 'wood', [k * w * 0.36, h * 0.72, -0.06], [k * w * 0.36, 0.02, -0.5], 0.035, 0x9c7a52, 4); });
      });
    }
    function sandbags(x, z, rot, w, d, h) {
      block(x, z, rot, w / 2, d / 2, h, function () {
        var rows = Math.round(h / 0.185), j, i, n = Math.round(w / 0.62), y = h / rows; for (j = 0; j < rows; j++) { var m = j % 2 ? n - 1 : n; for (i = 0; i < m; i++) for (var k = -1; k <= 1; k += 2) {
          var g = new THREE.SphereGeometry(0.5, 9, 6); g.scale(w / n * 1.06, y * 1.28, d * 0.56); g.rotateY((B.hash(i + j * 7, k) - 0.5) * 0.16); g.translate((i - (m - 1) / 2) * w / n, (j + 0.5) * y, k * d * 0.235); B.geo('u', 'bag', g, B.mul(B.mix(0xfff0cc, 0xe6cfa2, B.hash(i * 3 + j, k + 5)), 1.35)); } }
      });
    }
    // brandalı odun yığını: tomruk uçları iki yanda görünür
    function logs(x, z, rot, w, d, h, tarp) {
      block(x, z, rot, w / 2, d / 2, h, function () {
        var r = 0.125, rows = Math.round((h - (tarp ? 0.06 : 0)) / (r * 1.8)), n = Math.round(d / (r * 2)), i, j;
        for (j = 0; j < rows; j++) for (i = 0; i < n - j % 2; i++) { var q = r * (0.9 + B.hash(i, j + x) * 0.16), zz = -d / 2 + r + (i + (j % 2) * 0.5) * (d - 2 * r) / (n - 1), y = r + j * r * 1.8, L = w - B.hash(j, i) * 0.12, g = new THREE.CylinderGeometry(q, q, L, 8); g.rotateZ(Math.PI / 2); g.translate(0, y, zz);
          (function (L) { B.geo('u', 'wood', g, function (px, py, pz, ny) { return Math.abs(px) > L / 2 - 0.001 && Math.sqrt((py - y) * (py - y) + (pz - zz) * (pz - zz)) < q * 1.01 ? 0xc79a66 : 0x7a5f45; }); })(L); }
        [-1, 1].forEach(function (k) { [-1, 1].forEach(function (m) { B.box('u', 'wood', 0.09, h * 0.8, 0.09, k * w * 0.36, h * 0.4, m * (d / 2 + 0.03), 0x6d543c); }); });
        if (tarp) cloth(w + 0.1, d + 0.12, h, 0.42);
      });
    }
    // üstüne örtülen branda: tepesi hafif çökük, etekleri dalgalı
    function cloth(w, d, h, drop) {
      var c = 0xc09a62, n = 8, m = 5, i, j; function top(u, v) { return [u * w / 2, h + 0.03 + (B.smooth(u * 3 + w * 9, v * 3 + h * 7, 1) - 0.4) * 0.07, v * d / 2]; }
      for (i = 0; i < n; i++) for (j = 0; j < m; j++) { var u0 = i / n * 2 - 1, u1 = (i + 1) / n * 2 - 1, v0 = j / m * 2 - 1, v1 = (j + 1) / m * 2 - 1; B.quad('u', 'cloth', [top(u0, v0), top(u1, v0), top(u1, v1), top(u0, v1)], [0, 1, 0], null, B.mul(c, 0.92 + B.hash(i, j) * 0.14)); }
      function hang(u0, v0, u1, v1, no, s) { var a = top(u0, v0), b = top(u1, v1); function low(p, q) { return [p[0] + no[0] * 0.05, h - drop * (0.75 + B.hash(q, s) * 0.5), p[2] + no[2] * 0.05]; } B.quad('u', 'cloth', [low(a, u0 + v0 * 3), low(b, u1 + v1 * 3), b, a], no, null, [B.mul(c, 0.6), B.mul(c, 0.66), B.C(c), B.C(c)]); }
      for (i = 0; i < n; i++) { var p = i / n * 2 - 1, q = (i + 1) / n * 2 - 1; hang(p, 1, q, 1, [0, 0, 1], 1); hang(q, -1, p, -1, [0, 0, -1], 2); } for (j = 0; j < m; j++) { p = j / m * 2 - 1; q = (j + 1) / m * 2 - 1; hang(1, q, 1, p, [1, 0, 0], 3); hang(-1, p, -1, q, [-1, 0, 0], 4); }
    }
    function crate(x, z, rot, w, d, h, tarp) {
      block(x, z, rot, w / 2, d / 2, h, function () {
        B.box('u', 'wood', w - 0.04, h - 0.04, d - 0.04, 0, h / 2, 0, 0xb48d62); var t = 0.1;
        [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { B.box('u', 'wood', t, h, t, a * (w / 2 - t / 2), h / 2, b * (d / 2 - t / 2), 0x96724d); }); [t / 2, h - t / 2].forEach(function (y) { B.box('u', 'wood', w, t, 0.05, 0, y, a * (d / 2 - 0.02), 0x96724d); B.box('u', 'wood', 0.05, t, d, a * (w / 2 - 0.02), y, 0, 0x96724d); }); });
        if (tarp) cloth(w + 0.08, d + 0.08, h, 0.3);
      });
    }
    // yolu çaprazlama geçen taş su oluğu; yalnız görüntü
    function gutter(ax, az, bx, bz) { var dx = bx - ax, dz = bz - az, L = Math.sqrt(dx * dx + dz * dz); B.at((ax + bx) / 2, (az + bz) / 2, Math.atan2(-dz, dx), function () { B.quad('d', 'stone', [[-L / 2, 0.012, -0.16], [L / 2, 0.012, -0.16], [L / 2, 0.012, 0.16], [-L / 2, 0.012, 0.16]], [0, 1, 0], null, 0xa99c86); B.quad('d', 'flat', [[-L / 2, 0.016, -0.05], [L / 2, 0.016, -0.05], [L / 2, 0.016, 0.05], [-L / 2, 0.016, 0.05]], [0, 1, 0], null, 0x5b5347); }); }

    return { street: street, windows: windows, archway: archway, pipe: pipe, balcony: balcony, bush: bush, barrel: barrel, plywood: plywood, sandbags: sandbags, logs: logs, crate: crate, gutter: gutter, F: F, PAL: PAL };
  };
})();
