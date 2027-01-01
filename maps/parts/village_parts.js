/* BASIC-STRIKE · Harita parçaları: Köy
   Ev, ağaç, tezgâh, çeşme, kuyu, saman, araba, bank, çit, değirmen, şapel ve ahır. Köy ve Banana kullanır.
   Görüntü K.brush() ve cephe takımıyla (facade_parts.js) çizilir. Mermiyi hitBox / hitGeo ile konan sade şekiller, oyuncuyu props kutuları tutar. */
(function () {
  var P = window.BS_MAP_PARTS = window.BS_MAP_PARTS || {};

  P.village = function (K) {
    var B = K.brush(), F = P.facade(K), PAL = F.PAL, props = K.props, WOOD = 0xb08a62, DARK = 0x7a5c42;
    function hexOf(c) { return typeof c === 'string' ? parseInt(c.slice(1), 16) : c; }
    // döndürülmüş cismin yer kapladığı kutu
    function push(x, z, rot, hx, hz, h) { var c = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot)); props.push({ x0: x - (c * hx + s * hz), x1: x + (c * hx + s * hz), z0: z - (s * hx + c * hz), z1: z + (s * hx + c * hz), y0: 0, y1: h }); }
    // binanın dört cephesi: fn(genişlik, sıra) duvarın yerel ölçüsüyle çizer; 0 güney, 1 doğu, 2 kuzey, 3 batı
    function sides(x, z, w, d, fn) { [[0, d / 2, 0, w], [w / 2, 0, Math.PI / 2, d], [0, -d / 2, Math.PI, w], [-w / 2, 0, -Math.PI / 2, d]].forEach(function (q, i) { B.at(x + q[0], z + q[1], q[2], function () { fn(q[3], i); }); }); }
    // duvar yüzü: dibi ve üstü ayrı tonda
    function wall(kind, mat, w, y0, y1, c, z) { w += (z || 0) * 2; var k = y0 < 0.05 && kind !== 'f' ? 0.72 : 0.95; B.quad(kind, mat, [[-w / 2, y0, z || 0], [w / 2, y0, z || 0], [w / 2, y1, z || 0], [-w / 2, y1, z || 0]], [0, 0, 1], null, [B.mul(c, k), B.mul(c, k), B.C(c), B.C(c)]); }
    function quoins(w, y0, y1) { for (var y = y0 + 0.2, j = 0; y < y1 - 0.2; y += 0.42, j++) [-1, 1].forEach(function (s) { var l = j % 2 ? 0.5 : 0.3; B.box('d', 'stone', l, 0.36, 0.05, s * (w / 2 - l / 2 + 0.03), y, 0.025, PAL.stone, [5]); }); }

    // sokak arkasındaki ev: çatısı ve üst katı silüet verir, çarpışması yok
    function house(x, z, w, d, h, wallColor, roofColor) {
      var c = B.mix(hexOf(wallColor), PAL.wall[Math.floor(B.hash(x, z) * 5)], 0.5), H = h + 1.7, rise = Math.min(w, d) * 0.24;
      sides(x, z, w, d, function (L) {
        wall('f', 'plaster', L, 0, H, c); var n = Math.max(1, Math.round(L / 3)), i;
        for (i = 0; i < n; i++) { var X = (i - (n - 1) / 2) * L / n, y = H - 1.35; B.quad('f', 'flat', [[X - 0.42, y - 0.6, 0.02], [X + 0.42, y - 0.6, 0.02], [X + 0.42, y + 0.6, 0.02], [X - 0.42, y + 0.6, 0.02]], [0, 0, 1], null, 0x39434a); [-1, 1].forEach(function (s) { B.quad('f', 'wood', [[X + s * 0.64 - 0.2, y - 0.62, 0.03], [X + s * 0.64 + 0.2, y - 0.62, 0.03], [X + s * 0.64 + 0.2, y + 0.62, 0.03], [X + s * 0.64 - 0.2, y + 0.62, 0.03]], [0, 0, 1], null, PAL.shutter[Math.floor(B.hash(z, x) * 4)]); }); }
      });
      F.hip('f', x - w / 2, x + w / 2, z - d / 2, z + d / 2, H, rise, 0.5, B.mix(PAL.tile, B.mul(hexOf(roofColor), 3), 0.15)); F.chimney('f', x + w * 0.22, H + rise * 0.3, z, 1.5);
    }

    // zeytin ya da çınar: gövde, dallar, yaprak kartları
    function tree(x, z, s) {
      s = s || 1; var r = B.dice(x * 7 + z * 3), olive = r() < 0.55, bark = olive ? 0x8d8070 : 0x7d6a54, c = olive ? 0xc3cda4 : 0xb4cb86, i, lean = (r() - 0.5) * 0.3;
      var blobs = [[0, 2.95, 0, 1.15], [0.78, 2.5, 0.35, 0.85], [-0.72, 2.55, -0.3, 0.9], [0.1, 2.5, -0.8, 0.75], [-0.15, 2.45, 0.8, 0.78]];
      B.at(x, z, r() * 6.28, function () {
        B.lathe('u', 'flat', [[0.3 * s, 0], [0.21 * s, 0.25 * s], [0.17 * s, 0.9 * s], [0.13 * s, 1.75 * s]], 8, 0, 0, bark);
        blobs.forEach(function (b) { B.rod('u', 'flat', [0, 1.5 * s, 0], [b[0] * s * 0.7, b[1] * s, b[2] * s * 0.7], 0.06 * s, bark, 5); });
        blobs.forEach(function (b) {
          for (i = 0; i < 13; i++) {
            var y = 1 - 2 * (i + 0.5) / 13, a = i * 2.4 + r(), q = Math.sqrt(1 - y * y), nx = Math.cos(a) * q, nz = Math.sin(a) * q, R = b[3] * s * 0.62;
            F.card('u', (b[0] + lean) * s + nx * R, b[1] * s + y * R * 0.85, b[2] * s + nz * R, (0.95 + r() * 0.4) * s, nx, y * 0.7 + 0.55, nz, B.mul(c, (0.72 + 0.4 * (y + 1) / 2) * (0.88 + r() * 0.26)), r() * 6.28);
          }
        });
      });
      var g = new THREE.CylinderGeometry(0.17 * s, 0.28 * s, 2.3 * s, 6); g.translate(x, 1.15 * s, z); B.hitGeo(g); g = new THREE.SphereGeometry(1.32 * s, 7, 5); g.scale(1, 0.85, 1); g.translate(x, 2.7 * s, z); B.hitGeo(g);
      props.push({ x0: x - 0.32 * s, x1: x + 0.32 * s, z0: z - 0.32 * s, z1: z + 0.32 * s, y0: 0, y1: 2.3 * s });
    }

    // pazar tezgâhı: çizgili tente, tahta masa, meyve sandıkları
    function stall(x, z, rot, color) {
      rot = rot || 0; var goods = [0xb4593c, 0xc79a45, 0x7f9450, 0x8c4a4a], i, j, k;
      B.at(x, z, rot, function () {
        [[-1.25, -0.85], [1.25, -0.85], [-1.25, 0.85], [1.25, 0.85]].forEach(function (q) { B.box('u', 'wood', 0.1, q[1] < 0 ? 2.45 : 2.05, 0.1, q[0], q[1] < 0 ? 1.225 : 1.025, q[1], WOOD); });
        var n = 8, w = 2.9 / n, base = B.mix(color, 0xb9ab90, 0.3), pale = B.mix(color, 0xded3bd, 0.8);
        for (i = 0; i < n; i++) { var X = -1.45 + i * w, c = i % 2 ? pale : base; B.quad('u', 'cloth', [[X, 2.03, 1.12], [X + w, 2.03, 1.12], [X + w, 2.48, -1.05], [X, 2.48, -1.05]], [0, 0.98, 0.2], null, c); B.quad('d', 'cloth', [[X, 1.8 - (i % 2) * 0.03, 1.14], [X + w, 1.8 - (i % 2) * 0.03, 1.14], [X + w, 2.03, 1.12], [X, 2.03, 1.12]], [0, 0.1, 1], null, B.mul(c, 0.9)); }
        B.box('u', 'wood', 2.36, 0.07, 1.14, 0, 0.67, 0.05, WOOD); B.box('d', 'wood', 2.2, 0.5, 0.05, 0, 0.38, 0.56, DARK); B.box('d', 'wood', 2.2, 0.5, 0.05, 0, 0.38, -0.46, DARK);
        [-1.1, 1.1].forEach(function (q) { B.box('d', 'wood', 0.09, 0.64, 1.0, q, 0.32, 0.05, DARK); });
        for (i = 0; i < 3; i++) {
          var cx = -0.74 + i * 0.74, col = goods[Math.floor(B.hash(x + i, z) * 4)]; B.box('d', 'wood', 0.64, 0.2, 0.78, cx, 0.8, 0.08, 0xc2a074, [2]);
          for (j = 0; j < 4; j++) for (k = 0; k < 5; k++) { var g = new THREE.IcosahedronGeometry(0.085, 0); g.translate(cx - 0.22 + j * 0.147, 0.88 + B.hash(j + i * 5, k + x) * 0.06, -0.23 + k * 0.155); B.geo('d', 'flat', g, B.mul(col, 0.85 + B.hash(k, j + z) * 0.3)); }
        }
        B.hitBox(-1.18, 1.18, 0, 0.72, -0.48, 0.6); B.hitBox(-0.98, 0.98, 0.7, 0.92, -0.3, 0.46);
      });
      props.push({ x0: x - 1.2, x1: x + 1.2, z0: z - 0.55, z1: z + 0.65, y0: 0, y1: 0.7 });
    }

    function water(x, z, r, y) { var g = new THREE.CircleGeometry(r, 24); g.rotateX(-Math.PI / 2); g.translate(x, y, z); for (var i = 0, u = g.attributes.uv; i < u.count; i++) u.setXY(i, u.getX(i) * r, u.getY(i) * r); B.geo('d', 'water', g, function (a, b, c) { var t = Math.min(1, Math.sqrt((a - x) * (a - x) + (c - z) * (c - z)) / r); return B.mix(0x6f9a9c, 0x38585c, t); }); }
    // meydan çeşmesi
    function fountain(x, z) {
      var c = PAL.stone;
      B.lathe('u', 'stone', [[2.5, 0], [2.5, 0.12], [2.36, 0.16], [2.32, 0.56], [2.44, 0.62], [2.44, 0.75], [2.02, 0.75], [2.02, 0.3]], 28, x, z, c); water(x, z, 2.03, 0.6);
      B.lathe('u', 'stone', [[0.46, 0.4], [0.46, 0.85], [0.3, 0.95], [0.22, 1.2], [0.2, 1.9], [0.3, 2.02], [0.34, 2.1], [0.86, 2.36], [0.92, 2.5], [0.8, 2.52], [0.72, 2.44], [0, 2.4]], 18, x, z, c); water(x, z, 0.76, 2.47);
      B.lathe('d', 'stone', [[0.16, 2.4], [0.1, 2.66], [0.2, 2.8], [0.13, 2.95], [0, 3.02]], 12, x, z, c);
      for (var i = 0; i < 4; i++) { var a = i * Math.PI / 2 + 0.6; B.rod('d', 'flat', [x + Math.cos(a) * 0.86, 2.44, z + Math.sin(a) * 0.86], [x + Math.cos(a) * 1.15, 0.6, z + Math.sin(a) * 1.15], 0.018, 0xb9d0cf, 4); }
      var g = new THREE.CylinderGeometry(2.4, 2.5, 0.75, 12); g.translate(x, 0.375, z); B.hitGeo(g); g = new THREE.CylinderGeometry(0.24, 0.3, 1.8, 6); g.translate(x, 1.6, z); B.hitGeo(g); g = new THREE.CylinderGeometry(0.9, 0.4, 0.4, 8); g.translate(x, 2.34, z); B.hitGeo(g);
      props.push({ x0: x - 2.3, x1: x + 2.3, z0: z - 2.3, z1: z + 2.3, y0: 0, y1: 0.75 });
    }
    // kiremit çatılı kuyu, makara ve kova
    function villageWell(x, z) {
      B.lathe('u', 'stone', [[1.16, 0], [1.08, 0.1], [1.05, 0.8], [1.16, 0.84], [1.16, 0.95], [0.8, 0.95], [0.8, 0.5]], 18, x, z, PAL.stone); water(x, z, 0.82, 0.62);
      B.at(x, z, 0, function () {
        [-1, 1].forEach(function (s) { B.box('u', 'wood', 0.14, 2.35, 0.14, s * 1.12, 1.175, 0, WOOD); B.rod('d', 'flat', [s * 1.12, 1.9, 0], [s * 1.12, 2.3, 0.4], 0.04, DARK, 4); B.rod('d', 'flat', [s * 1.12, 1.9, 0], [s * 1.12, 2.3, -0.4], 0.04, DARK, 4); });
        var g = new THREE.CylinderGeometry(0.1, 0.1, 2.2, 8); g.rotateZ(Math.PI / 2); g.translate(0, 1.72, 0); B.geo('d', 'wood', g, DARK); B.rod('d', 'flat', [0.1, 1.66, 0.08], [0.1, 1.2, 0.08], 0.015, 0xb9a98a, 4); B.cyl('d', 'wood', 0.13, 0.16, 0.28, 0.1, 1.08, 0.08, WOOD, 10);
        F.gable(-1.3, 1.3, -0.52, 0.52, 2.32, 0.42, 0.22, 'wood', WOOD);
      });
      var g = new THREE.CylinderGeometry(1.1, 1.15, 0.95, 10); g.translate(x, 0.475, z); B.hitGeo(g); [-1, 1].forEach(function (s) { B.hitBox(x + s * 1.12 - 0.07, x + s * 1.12 + 0.07, 0.9, 2.35, z - 0.07, z + 0.07); }); B.hitBox(x - 1.4, x + 1.4, 2.3, 2.62, z - 0.6, z + 0.6);
      props.push({ x0: x - 1.15, x1: x + 1.15, z0: z - 1.15, z1: z + 1.15, y0: 0, y1: 0.95 });
    }
    // ortası direkli, yuvarlak omuzlu saman yığını
    function villageHaystack(x, z, s) {
      s = s || 1; var seed = B.hash(x, z), prof = [[1.24, 0], [1.3, 0.3], [1.27, 0.8], [1.14, 1.3], [0.88, 1.75], [0.5, 2.12], [0.16, 2.36], [0, 2.42]].map(function (p) { return [p[0] * s, p[1] * s]; }), i;
      var g = new THREE.LatheGeometry(prof.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 18), a = g.attributes.position, uv = g.attributes.uv;
      for (i = 0; i < a.count; i++) { var px = a.getX(i), pz = a.getZ(i), y = a.getY(i), t = Math.atan2(pz, px), k = 1 + 0.035 * Math.sin(t * 3 + seed * 9 + y * 2) + 0.03 * Math.sin(t * 7 + y * 5); a.setX(i, px * k); a.setZ(i, pz * k); uv.setXY(i, uv.getX(i) * 5, y / 1.5); }
      g.computeVertexNormals(); g.translate(x, 0, z); B.geo('u', 'straw', g, function (px, y, pz) { return B.mix(0xa39c90, 0xe2dfd6, Math.min(1, y / (1.9 * s)) * 0.75 + B.smooth(px * 3 + 50, y * 3 + pz * 3 + 50, 1) * 0.25); });
      B.rod('d', 'flat', [x, 2.2 * s, z], [x + 0.05, 2.85 * s, z], 0.045, DARK, 5); B.lathe('d', 'straw', [[0.36 * s, 2.2 * s], [0.2 * s, 2.42 * s], [0.06, 2.6 * s]], 10, x, z, 0xcfcabd);
      for (i = 0; i < 9; i++) { var q = i * 0.7 + seed * 6, r = (1.3 + B.hash(i, x) * 0.12) * s; B.rod('d', 'flat', [x + Math.cos(q) * r, 0.02, z + Math.sin(q) * r], [x + Math.cos(q + 0.3) * (r + 0.3), 0.03, z + Math.sin(q + 0.3) * (r + 0.3)], 0.016, 0xcfb274, 3); }
      g = new THREE.CylinderGeometry(1.15 * s, 1.27 * s, 1.3 * s, 10); g.translate(x, 0.65 * s, z); B.hitGeo(g); g = new THREE.CylinderGeometry(0.25 * s, 1.14 * s, 1.0 * s, 10); g.translate(x, 1.8 * s, z); B.hitGeo(g);
      props.push({ x0: x - 1.25 * s, x1: x + 1.25 * s, z0: z - 1.25 * s, z1: z + 1.25 * s, y0: 0, y1: 1.6 * s });
    }
    // dört tekerlekli yük arabası; bir kısmı saman, bir kısmı çuval yüklü
    function villageCart(x, z, rot) {
      rot = rot || 0; var load = B.hash(x, z), i;
      B.at(x, z, rot, function () {
        B.box('u', 'wood', 2.5, 0.09, 1.1, 0, 0.62, 0, WOOD); [-0.4, 0.4].forEach(function (q) { B.box('d', 'wood', 2.3, 0.1, 0.09, 0, 0.53, q, DARK); });
        [-1, 1].forEach(function (s) {
          B.box('u', 'wood', 2.5, 0.16, 0.04, 0, 0.78, s * 0.53, WOOD); B.box('u', 'wood', 2.5, 0.13, 0.04, 0, 0.98, s * 0.53, WOOD); for (i = 0; i < 4; i++) B.box('d', 'wood', 0.07, 0.46, 0.05, -1.17 + i * 0.78, 0.83, s * 0.565, DARK);
          B.box('u', 'wood', 0.04, 0.4, 1.04, s * 1.23, 0.84, 0, WOOD);
          [-0.78, 0.78].forEach(function (q) {
            var g = new THREE.TorusGeometry(0.37, 0.045, 4, 16); g.translate(q, 0.42, s * 0.67); B.geo('u', 'flat', g, DARK); var h = new THREE.CylinderGeometry(0.075, 0.075, 0.16, 8); h.rotateX(Math.PI / 2); h.translate(q, 0.42, s * 0.67); B.geo('d', 'flat', h, DARK);
            for (i = 0; i < 8; i++) { var a = i * Math.PI / 4 + q; B.rod('d', 'flat', [q, 0.42, s * 0.67], [q + Math.cos(a) * 0.36, 0.42 + Math.sin(a) * 0.36, s * 0.67], 0.022, WOOD, 4); }
          });
        });
        [-0.78, 0.78].forEach(function (q) { B.box('d', 'flat', 0.08, 0.08, 1.3, q, 0.42, 0, PAL.iron); }); B.rod('d', 'flat', [1.2, 0.5, 0], [1.75, 0.12, 0], 0.045, DARK, 5);
        if (load < 0.5) { var g = new THREE.SphereGeometry(1, 12, 6, 0, 6.283, 0, 1.571); g.scale(1.14, 0.42, 0.5); g.translate(0, 0.74, 0); B.geo('u', 'straw', g, 0xdcd8cc); }
        else if (load < 0.8) [[-0.75, 0], [-0.1, 0.05], [0.6, -0.04]].forEach(function (q, k) { var g = new THREE.SphereGeometry(0.42, 10, 6); g.scale(0.82, 0.5, 1); g.rotateY(k * 0.4 - 0.3); g.translate(q[0], 0.86, q[1]); B.geo('u', 'bag', g, 0xe6d8b8); });
        B.hitBox(-1.25, 1.25, 0.5, 1.04, -0.56, 0.56); [-0.78, 0.78].forEach(function (q) { [-1, 1].forEach(function (s) { B.hitBox(q - 0.3, q + 0.3, 0.05, 0.8, s * 0.67 - 0.05, s * 0.67 + 0.05); }); });
      });
      push(x, z, rot, 1.35, 0.75, 1.05);
    }
    function villageBench(x, z, rot) {
      rot = rot || 0;
      B.at(x, z, rot, function () {
        [-0.15, 0.02, 0.19].forEach(function (q) { B.box('u', 'wood', 1.9, 0.05, 0.15, 0, 0.47, q, WOOD); }); [0.66, 0.84].forEach(function (y) { B.box('u', 'wood', 1.9, 0.13, 0.04, 0, y, -0.26 - (y - 0.6) * 0.15, WOOD); });
        [-0.78, 0.78].forEach(function (q) { B.box('d', 'flat', 0.06, 0.45, 0.06, q, 0.225, 0.2, PAL.iron); B.box('d', 'flat', 0.06, 0.92, 0.05, q, 0.46, -0.24, PAL.iron); B.box('d', 'flat', 0.06, 0.05, 0.46, q, 0.42, 0, PAL.iron); });
        B.hitBox(-0.95, 0.95, 0.4, 0.5, -0.26, 0.26); B.hitBox(-0.95, 0.95, 0.5, 0.92, -0.32, -0.22);
      });
      push(x, z, rot, 1.0, 0.3, 0.5);
    }
    function villageFence(x, z, len, alongX) {
      var n = Math.max(2, Math.round(len / 1.6) + 1), i;
      B.at(x, z, alongX ? 0 : -Math.PI / 2, function () {
        for (i = 0; i < n; i++) { var u = i * len / (n - 1), h = 1.02 + B.hash(i, x + z) * 0.1; B.cyl('u', 'wood', 0.075, 0.06, h, u, h / 2, 0, WOOD, 7); if (i < n - 1) [0.36, 0.76].forEach(function (y, k) { B.rod('u', 'wood', [u, y + (B.hash(i, k) - 0.5) * 0.08, 0.05], [u + len / (n - 1), y + (B.hash(i + 1, k) - 0.5) * 0.08, 0.05], 0.045, B.mul(WOOD, 0.9 + B.hash(i, k + 5) * 0.2), 6); }); }
        B.hitBox(0, len, 0.3, 0.43, -0.05, 0.1); B.hitBox(0, len, 0.7, 0.82, -0.05, 0.1); for (i = 0; i < n; i++) B.hitBox(i * len / (n - 1) - 0.07, i * len / (n - 1) + 0.07, 0, 1.02, -0.07, 0.07);
      });
      props.push(alongX ? { x0: x, x1: x + len, z0: z - 0.14, z1: z + 0.14, y0: 0, y1: 1.0 } : { x0: x - 0.14, x1: x + 0.14, z0: z, z1: z + len, y0: 0, y1: 1.0 });
    }
    // taş kenarlı bahçe tarhı
    function villageGarden(x, z, w, d) {
      var t = 0.22, nx = Math.max(1, Math.round((w - 0.6) / 0.5)), nz = Math.max(1, Math.round((d - 0.6) / 0.45)), i, j;
      [[x + w / 2, z + t / 2, w, t], [x + w / 2, z + d - t / 2, w, t], [x + t / 2, z + d / 2, t, d - t * 2], [x + w - t / 2, z + d / 2, t, d - t * 2]].forEach(function (q) { B.box('u', 'stone', q[2], 0.62, q[3], q[0], 0.31, q[1], PAL.stone); });
      B.quad('d', 'flat', [[x + t, 0.54, z + t], [x + w - t, 0.54, z + t], [x + w - t, 0.54, z + d - t], [x + t, 0.54, z + d - t]], [0, 1, 0], null, 0x6b5340);
      for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) { var px = x + 0.35 + (i + 0.5) * (w - 0.7) / nx, pz = z + 0.35 + (j + 0.5) * (d - 0.7) / nz, a = B.hash(px, pz) * 3.1, c = B.mul(j % 2 ? 0x8fa85c : 0x7c9a5e, 0.85 + B.hash(pz, px) * 0.3), h = B.hash(px + 3, pz); [0, 1.57].forEach(function (q) { F.card('d', px, 0.7 + h * 0.06, pz, 0.5, Math.cos(a + q), 0.5, Math.sin(a + q), c, 0); }); F.card('d', px, 0.74, pz, 0.42, 0.05, 1, 0, h < 0.16 ? PAL.bloom[1] : B.mul(c, 1.1), a); }
      B.hitBox(x, x + w, 0, 0.62, z, z + d); props.push({ x0: x, x1: x + w, z0: z, z1: z + d, y0: 0, y1: 0.62 });
    }
    // dökme demir sokak lambası
    function villageLamp(x, z) {
      var c = 0x3f4a44;
      B.lathe('u', 'steel', [[0.15, 0], [0.15, 0.16], [0.1, 0.24], [0.085, 0.7], [0.1, 0.74], [0.055, 0.82], [0.045, 2.9], [0.075, 2.94], [0.04, 3.0], [0.04, 3.3], [0, 3.36]], 9, x, z, c); B.rod('d', 'steel', [x, 3.14, z], [x + 0.44, 3.24, z], 0.02, c, 5); B.rod('d', 'steel', [x, 2.86, z], [x + 0.3, 3.18, z], 0.016, c, 4);
      B.lathe('d', 'cloth', [[0.17, 3.08], [0.06, 3.2], [0, 3.22]], 8, x + 0.42, z, c); B.lathe('d', 'glow', [[0, 2.82], [0.07, 2.84], [0.11, 3.08], [0, 3.08]], 8, x + 0.42, z, 0xffe0a6);
      B.hitBox(x - 0.07, x + 0.07, 0, 3.2, z - 0.07, z + 0.07); props.push({ x0: x - 0.15, x1: x + 0.15, z0: z - 0.15, z1: z + 0.15, y0: 0, y1: 3.2 });
    }
    function villagePlanter(x, z, rot) {
      bananaPlanter(x, z, rot); props.push({ x0: x - 0.56, x1: x + 0.56, z0: z - 0.26, z1: z + 0.26, y0: 0, y1: 0.45 });
    }
    // toprak saksılar: üç boy, içinde sardunya
    function bananaPlanter(x, z, rot) {
      B.at(x, z, rot || 0, function () {
        [[-0.36, 0.19, 0.4], [0.06, 0.16, 0.32], [0.4, 0.13, 0.26]].forEach(function (q, k) {
          B.lathe('u', 'flat', [[q[1] * 0.68, 0], [q[1] * 0.95, q[2] - 0.06], [q[1] * 1.1, q[2] - 0.06], [q[1] * 1.1, q[2]], [q[1] * 0.85, q[2]], [q[1] * 0.8, q[2] - 0.05]], 12, q[0], 0, 0xb0694c);
          var bl = PAL.bloom[Math.floor(B.hash(x + k, z) * 3)], i; for (i = 0; i < 6; i++) { var a = i * 1.05 + k; F.card('d', q[0] + Math.cos(a) * 0.1, q[2] + 0.13 + (i % 2) * 0.09, Math.sin(a) * 0.1, q[1] * 2.5, Math.cos(a), 0.7, Math.sin(a), i % 3 === 2 ? bl : PAL.leaf, a); }
        });
      });
    }
    // Ege yel değirmeni: kireç badanalı kule, konik çatı, yelken bezli kanatlar
    function villageWindmill(x, z) {
      B.lathe('u', 'stone', [[2.5, 0], [2.42, 1.1]], 24, x, z, PAL.stone); B.lathe('u', 'plaster', [[2.4, 1.1], [1.92, 7.0], [2.0, 7.05], [2.0, 7.2]], 24, x, z, function (a, y) { return B.mul(PAL.wall[0], y < 1.2 ? 0.86 : 1); });
      B.lathe('u', 'straw', [[2.3, 7.1], [2.2, 7.22], [1.3, 8.2], [0.35, 9.1], [0, 9.25]], 24, x, z, 0xb0a48e); B.rod('d', 'flat', [x, 9.1, z], [x, 9.8, z], 0.05, DARK, 5);
      B.at(x, z + 2.47, 0, function () { F.door(0, 1.1, 2.1, { door: PAL.shutter[1] }); }); [[0.9, 3.7], [2.6, 4.3], [4.4, 5.4], [3.5, 2.9]].forEach(function (q) { var r = 2.4 - (q[1] - 1.1) * 0.082; B.at(x + Math.sin(q[0]) * r, z + Math.cos(q[0]) * r, q[0], function () { F.win(0, q[1], 0.5, 0.7, { trim: PAL.trim, shutter: null }); }); });
      var hy = 6.9, hz = z + 2.75, i, n = 10, R = 3.4; B.rod('d', 'flat', [x, hy, z + 1.5], [x, hy, hz + 0.5], 0.14, DARK, 8);
      for (i = 0; i < n; i++) {
        var a = i * 6.283 / n + 0.2, b = a + 6.283 / n, p = [x + Math.cos(a) * R, hy + Math.sin(a) * R, hz], q = [x + Math.cos(b) * R, hy + Math.sin(b) * R, hz], t = 0.62;
        B.rod('u', 'flat', [x, hy, hz], p, 0.045, WOOD, 5); B.rod('d', 'flat', p, q, 0.012, 0xb9a98a, 3); B.rod('d', 'flat', p, [x, hy, hz + 0.5], 0.01, 0xb9a98a, 3);
        B.quad('u', 'cloth', [[x + Math.cos(a) * 0.7, hy + Math.sin(a) * 0.7, hz], p, [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, hz + 0.16], [x + Math.cos(a) * 0.7, hy + Math.sin(a) * 0.7, hz]], [0, 0.1, 1], null, i % 5 === 2 ? 0xc7a58c : 0xe0d6c0);
      }
      var g = new THREE.CylinderGeometry(1.95, 2.45, 7.2, 14); g.translate(x, 3.6, z); B.hitGeo(g); g = new THREE.CylinderGeometry(0.2, 2.2, 2, 10); g.translate(x, 8.2, z); B.hitGeo(g);
      props.push({ x0: x - 2.5, x1: x + 2.5, z0: z - 2.5, z1: z + 2.5, y0: 0, y1: 7.2 });
    }
    // eğik çatılı yapının mermi engeli
    function roofHit(x, z, w, d, h, rise) { var s = new THREE.Shape(); s.moveTo(-d / 2 - 0.4, 0); s.lineTo(d / 2 + 0.4, 0); s.lineTo(0, rise); s.lineTo(-d / 2 - 0.4, 0); var g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x - w / 2, h, z); B.hitGeo(g); }
    function gableRoof(x, z, w, d, h, mat, c) { var rise = Math.max(1.2, Math.min(w, d) * 0.3); F.gable(x - w / 2, x + w / 2, z - d / 2, z + d / 2, h, rise, 0.45, mat || 'plaster', c === undefined ? PAL.wall[0] : c); roofHit(x, z, w, d, h, rise); }
    // kemerli pencere ya da kapı: söve, koyu cam ya da kanat
    function arched(x, y, w, h, c, glass, out) {
      var s = new THREE.Shape(), i, r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0);
      var g = B.metric(new THREE.ShapeGeometry(s, 8), glass ? 'flat' : 'wood'); g.translate(x, y, out || 0.03); B.geo('d', glass ? 'flat' : 'wood', g, c);
      [-1, 1].forEach(function (k) { B.box('d', 'stone', 0.2, h - r, 0.12, x + k * (r + 0.09), y + (h - r) / 2, 0.06, PAL.trim, [5]); });
      for (i = 0; i < 9; i++) { var a = Math.PI * (i + 0.5) / 9, k = new THREE.BoxGeometry(0.22, Math.PI * (r + 0.1) / 9 - 0.015, 0.13); k.rotateZ(a); k.translate(x + Math.cos(a) * (r + 0.09), y + h - r + Math.sin(a) * (r + 0.09), 0.065); B.geo('d', 'flat', k, B.mul(PAL.trim, 0.92 + (i % 2) * 0.08)); }
    }
    function villageChapel(x, z) {
      var tx = x + 7.0, tz = z + 2.6, c = PAL.wall[0];
      sides(x, z, 12, 8, function (L, i) {
        wall('u', 'stone', L, 0, 0.9, PAL.stone, 0.03); wall('u', 'plaster', L, 0.9, 6, c); B.box('d', 'flat', L + 0.1, 0.1, 0.09, 0, 0.92, 0.045, PAL.trim, [5]); B.box('d', 'flat', L + 0.1, 0.16, 0.12, 0, 5.7, 0.06, PAL.trim, [5]); quoins(L, 0.95, 5.7);
        if (i === 0) { arched(0, 0.1, 1.9, 3.3, 0x5f7f8b, false, 0.1); [-0.04, 0.04].forEach(function (q) { B.box('d', 'flat', 0.03, 2.9, 0.04, q, 1.6, 0.11, 0x3d5058); }); B.box('d', 'stone', 3, 0.12, 0.7, 0, 0.06, 0.35, PAL.stone); [-3.7, 3.4].forEach(function (q) { arched(q, 2.2, 0.8, 2.2, 0x33414a, true); }); }
        else if (i === 2) [-3.6, 0, 3.6].forEach(function (q) { arched(q, 2.2, 0.8, 2.2, 0x33414a, true); }); else if (i === 3) { arched(0, 2.2, 0.9, 2.3, 0x33414a, true); } else arched(1.6, 2.2, 0.8, 2.2, 0x33414a, true);
      });
      gableRoof(x, z, 12, 8, 6, 'plaster', c); B.hitBox(x - 6, x + 6, 0, 6, z - 4, z + 4);
      sides(tx, tz, 2.6, 2.6, function (L) {
        wall('u', 'stone', L, 0, 0.9, PAL.stone, 0.03); wall('u', 'plaster', L, 0.9, 10.5, c); quoins(L, 0.95, 10.3); [0.92, 6.9, 10.2].forEach(function (y) { B.box('d', 'flat', L + 0.18, 0.14, 0.12, 0, y, 0.06, PAL.trim, [5]); }); arched(0, 7.4, 1.1, 2.3, 0x231d17, true); arched(0, 3.6, 0.5, 1.3, 0x33414a, true);
        B.lathe('d', 'cloth', [[0.34, 7.95], [0.24, 8.12], [0.2, 8.45], [0.08, 8.6], [0, 8.62]], 10, 0, 0.02, 0x9a7a45);
      });
      F.hip('u', tx - 1.3, tx + 1.3, tz - 1.3, tz + 1.3, 10.5, 1.7, 0.3); B.box('d', 'flat', 0.08, 0.9, 0.08, tx, 12.6, tz, PAL.iron); B.box('d', 'flat', 0.5, 0.08, 0.08, tx, 12.75, tz, PAL.iron); B.hitBox(tx - 1.3, tx + 1.3, 0, 10.6, tz - 1.3, tz + 1.3);
      props.push({ x0: x - 6, x1: x + 6, z0: z - 4, z1: z + 4, y0: 0, y1: 7.2 }); props.push({ x0: tx - 1.3, x1: tx + 1.3, z0: tz - 1.3, z1: tz + 1.3, y0: 0, y1: 10.5 });
    }
    // çapraz kuşaklı tahta kapı kanadı
    function barnLeaf(x, w, h, c) { B.box('d', 'wood', w - 0.04, h, 0.07, x, h / 2 + 0.05, 0.165, c, [5]); [0.25, h / 2, h - 0.2].forEach(function (y) { B.box('d', 'flat', w - 0.06, 0.15, 0.04, x, y + 0.05, 0.21, DARK, [5]); }); [[0.33, h / 2 - 0.08], [h / 2 + 0.08, h - 0.28]].forEach(function (q) { B.rod('d', 'flat', [x - w / 2 + 0.1, q[0] + 0.05, 0.2], [x + w / 2 - 0.1, q[1] + 0.05, 0.2], 0.05, DARK, 4); }); }
    function villageBarn(x, z) {
      sides(x, z, 14, 9, function (L, i) {
        wall('u', 'stone', L, 0, 2.2, PAL.stone, 0.05); wall('u', 'wood', L, 2.2, 5.6, 0xa07c58); B.box('d', 'flat', L + 0.14, 0.2, 0.16, 0, 2.25, 0.08, DARK, [5]); B.box('d', 'flat', L + 0.06, 0.2, 0.12, 0, 5.4, 0.06, DARK, [5]);
        var n = Math.round(L / 2.3), k; for (k = 0; k <= n; k++) B.box('d', 'wood', 0.2, 3.2, 0.11, -L / 2 + 0.1 + k * (L - 0.2) / n, 3.8, 0.055, DARK, [5]);
        if (i === 0 || i === 2) { B.box('d', 'flat', 3.7, 3.95, 0.17, 0, 1.97, 0.085, DARK, [5]); barnLeaf(-0.85, 1.65, 3.6, 0xb08a62); barnLeaf(0.85, 1.65, 3.6, 0xb08a62); [-4.6, 4.6].forEach(function (q) { F.win(q, 3.8, 1.0, 0.9, { trim: DARK, shutter: PAL.shutter[2] }, { shut: q > 0 }); }); } else F.win(0, 3.9, 1.2, 1.2, { trim: DARK, shutter: PAL.shutter[2] }, { shut: true });
      });
      gableRoof(x, z, 14, 9, 5.6, 'wood', 0xa07c58); B.hitBox(x - 7, x + 7, 0, 5.6, z - 4.5, z + 4.5); props.push({ x0: x - 7, x1: x + 7, z0: z - 4.5, z1: z + 4.5, y0: 0, y1: 5.8 });
    }
    // yol ortasındaki taş ev: dört yanı da görünür
    function villageSightBlock(x, z, w, d, h) {
      var s = { wall: PAL.wall[z < 0 ? 2 : 0], shutter: PAL.shutter[z < 0 ? 0 : 1], trim: PAL.trim, door: PAL.shutter[z < 0 ? 0 : 1] }, up = h - 1.15, seed = Math.abs(x * 3 + z);
      sides(x, z, w, d, function (L, i) {
        wall('u', 'stone', L, 0, 2.75, PAL.stone, 0.03); wall('u', 'plaster', L, 2.75, h, s.wall); B.box('d', 'flat', L + 0.1, 0.15, 0.1, 0, 2.78, 0.05, PAL.wood, [5]); quoins(L, 2.9, h);
        if (i === 0) { F.door(-L * 0.2, 1.6, 2.2, s, { canopy: false }); F.win(L * 0.24, 1.6, 0.8, 1.05, s, { bars: true }); F.lantern(-L * 0.2 + 1.35, 2.3); }
        else if (i === 2) { F.shop(-L * 0.12, 3.2, { shutter: PAL.shutter[2] }, 0xb4593c); F.win(L * 0.34, 1.6, 0.8, 1.05, s, { bars: true }); }
        else { F.door(L * 0.24, 1.05, 2.15, s, { top: true }); F.win(-L * 0.2, 1.6, 0.8, 1.05, s, { bars: true }); if (i === 1) F.vine(-L / 2 + 0.7, 1.7, 4.3, 1.8, PAL.bloom[0], Math.round(seed) + 11); }
        var n = Math.round(L / 2.9), k; for (k = 0; k < n; k++) F.win((k - (n - 1) / 2) * L / n, up - 0.12, 0.85, 1.1, s, { pot: i % 2 === 0, shut: B.hash(k + i * 5, seed) < 0.15 });
      });
      gableRoof(x, z, w, d, h, 'plaster', s.wall); F.chimney('u', x + w * 0.28, h + 0.7, z - d * 0.18, 1.7); B.hitBox(x - w / 2, x + w / 2, 0, h, z - d / 2, z + d / 2);
      props.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: 0, y1: h });
    }
    return { house: house, tree: tree, stall: stall, fountain: fountain, villageWell: villageWell, villageHaystack: villageHaystack, villageCart: villageCart, villageBench: villageBench, villageFence: villageFence, villageGarden: villageGarden, villageLamp: villageLamp, villagePlanter: villagePlanter, bananaPlanter: bananaPlanter, villageWindmill: villageWindmill, gableRoof: gableRoof, villageChapel: villageChapel, villageBarn: villageBarn, villageSightBlock: villageSightBlock };
  };
})();
