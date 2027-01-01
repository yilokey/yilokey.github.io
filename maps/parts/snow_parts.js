/* BASIC-STRIKE · Harita parçaları: Karlı istasyon kasabası
   Vagon, ray, peron sundurması, çatılı bina, otobüs, donmuş çeşme, kar ve kömür yığını, kazan, büfe, saat kulesi, çam.
   town() duvarları, karlı çatıları, zemini ve dışarıdaki dağları kurar. Ayaz kullanır. Görüntü K.brush() ile çizilir (game/world/brush.js).
   Duvar ve zemin türü zone() ile, üstü kapalı yerler roof() ile bildirilir; ikisi de town()'dan önce çağrılır. */
(function () {
  var P = window.BS_MAP_PARTS = window.BS_MAP_PARTS || {};

  var SNOW = 0xeef3f8, SHADE = 0xbfccdb, ICE = 0xb4cfdf, IRON = 0x3a3f44, TIMBER = 0x7a6048, DARK = 0x4a3a2c, PINE = 0x4f6b5c, STONE = 0xc4c0b8, WARM = 0xffcf86;
  var TEAM = { blue: 0x3f6483, red: 0x8c4634 };
  // dış duvar türleri: [taban dokusu, taban yüksekliği, üst doku, renkler]
  var WALLS = {
    town: ['stone', 0.9, 'plaster', [0xd6dbe6, 0xc9d2de, 0xdcd6da]], station: ['stone', 0.9, 'brick', [0xe0cfc4]], timber: ['stone', 0.7, 'wood', [0xa88a6c, 0x9a8068]],
    stone: ['stone', 0.9, 'stone', [0xa9a59d]], depot: ['stone', 0.7, 'wood', [0xb09272]], hall: ['wood', 1.2, 'plaster', [0xdfe0e2]]
  };

  P.snow = function (K) {
    var B = K.brush(), F = P.facade(K), st = B.snow || (B.snow = { zones: [], roofs: [], gates: [], signs: [] });      // bilgiler fırçada durur: build ile postBuild aynı listeyi görür

    // ---------- ortak ----------
    function own(x0, x1, z0, z1, y0, y1, roof) { K.props.push({ x0: x0, x1: x1, z0: z0, z1: z1, y0: y0, y1: y1, roof: !!roof, own: true }); }
    function block(x0, x1, z0, z1, h) { B.hitBox(x0, x1, 0, h, z0, z1); own(x0, x1, z0, z1, 0, h); }
    // yumuşak kenarlı kar örtüsü
    function pillow(x0, x1, z0, z1, y, t, kind) {
      var b = Math.min(t * 1.3, (x1 - x0) / 3, (z1 - z0) / 3), k = kind || 'd', a = x0 + b, c = x1 - b, e = z0 + b, f = z1 - b, s = B.mul(SNOW, 0.86);
      B.quad(k, 'snow', [[a, y + t, e], [c, y + t, e], [c, y + t, f], [a, y + t, f]], [0, 1, 0], null, SNOW);
      B.quad(k, 'snow', [[x0, y, z0], [x1, y, z0], [c, y + t, e], [a, y + t, e]], [0, 0.6, -0.8], null, s); B.quad(k, 'snow', [[x0, y, z1], [x1, y, z1], [c, y + t, f], [a, y + t, f]], [0, 0.6, 0.8], null, s);
      B.quad(k, 'snow', [[x0, y, z0], [x0, y, z1], [a, y + t, f], [a, y + t, e]], [-0.8, 0.6, 0], null, s); B.quad(k, 'snow', [[x1, y, z0], [x1, y, z1], [c, y + t, f], [c, y + t, e]], [0.8, 0.6, 0], null, s);
    }
    function icicle(x, y, z, l) { B.cyl('d', 'flat', 0.003, 0.03, l, x, y - l / 2, z, 0xd3e4ef, 4, true); }
    function wheel(x, y, z, r, w, c) { var g = new THREE.CylinderGeometry(r, r, w, 14); g.rotateZ(Math.PI / 2); g.translate(x, y, z); B.geo('d', 'steel', g, c || IRON); }
    function roofAt(x, z) { for (var i = 0; i < st.roofs.length; i++) { var r = st.roofs[i]; if (x > r.x && x < r.x + r.w && z > r.z && z < r.z + r.d) return r; } return null; }
    function zoneAt(x, z) { for (var i = st.zones.length - 1; i >= 0; i--) { var r = st.zones[i]; if (x > r.x && x < r.x + r.w && z > r.z && z < r.z + r.d) return r; } return { wall: 'town', floor: 'snow' }; }

    /* zone: bu alanın duvarı (town, station, timber, stone, depot, hall) ve zemini (snow, setts, slab, wood, stone) */
    function zone(x, z, w, d, wall, floor) { st.zones.push({ x: x, z: z, w: w, d: d, wall: wall, floor: floor || 'snow' }); }

    // ---------- üstü kapalı yer ----------
    // h tavan yüksekliği; lamps: lambaların [x, z] yerleri
    function roof(x, z, w, d, h, lamps) {
      st.roofs.push({ x: x, z: z, w: w, d: d, h: h });
      var along = w >= d, n = Math.max(1, Math.round((along ? w : d) / 2.8)), i, a;
      B.box('s', 'wood', w, 0.22, d, x + w / 2, h + 0.12, z + d / 2, 0x7d6650); own(x, x + w, z, z + d, h, h + 0.25, true);
      for (i = 0; i <= n; i++) { a = (along ? x : z) + Math.max(0.16, Math.min((along ? w : d) - 0.16, i * (along ? w : d) / n)); B.box('d', 'wood', along ? 0.22 : w, 0.26, along ? d : 0.22, along ? a : x + w / 2, h - 0.12, along ? z + d / 2 : a, 0x8a6f55); }
      (lamps || []).forEach(function (l) {
        B.cyl('d', 'flat', 0.015, 0.015, 0.5, l[0], h - 0.25, l[1], IRON, 5); B.lathe('d', 'cloth', [[0.34, h - 0.86], [0.28, h - 0.74], [0.1, h - 0.6], [0.05, h - 0.5], [0, h - 0.5]], 14, l[0], l[1], function (px, y, pz, ny) { return ny > 0 ? 0x3f5048 : 0xd8d2c0; });
        B.cyl('d', 'glow', 0.1, 0.08, 0.14, l[0], h - 0.8, l[1], WARM, 10);
        var L = new THREE.PointLight(0xffd6a0, 0.85, 19, 1.6); L.position.set(l[0], h - 1, l[1]); K.worldRoot.add(L);
      });
    }

    // ---------- demiryolu (kuzey-güney) ----------
    function track(x, z, len) {
      var i, n = Math.round(len / 0.75); [-0.72, 0.72].forEach(function (q) { B.box('d', 'steel', 0.07, 0.1, len, x + q, 0.05, z + len / 2, 0x7a7470); });
      for (i = 0; i < n; i++) { var h = B.hash(x + i, z); B.box('d', 'wood', 2.3, 0.05, 0.2, x, 0.012 + h * 0.012, z + (i + 0.5) * len / n, B.mix(0x6d5846, SHADE, h * 0.55)); }
    }
    // x orta, z kuzey ucu. kind: box kapalı vagon, tank tanker, flat tomruk yüklü
    function wagon(x, z, len, kind, color) {
      var w = 2.7, hw = w / 2, z1 = z + len, cz = z + len / 2, i, n, h = kind === 'flat' ? 2.0 : 3.55, c = color || 0x77806f;
      B.box('u', 'steel', 2.3, 0.34, len - 0.2, x, 0.72, cz, IRON); B.box('d', 'steel', 2.5, 0.1, len, x, 0.92, cz, B.mul(IRON, 1.3));
      [z + 1.1, z + 2.5, z1 - 2.5, z1 - 1.1].forEach(function (q) { [-0.78, 0.78].forEach(function (p) { wheel(x + p, 0.46, q, 0.42, 0.12); wheel(x + p * 1.1, 0.46, q, 0.14, 0.1, 0x6b6f72); }); B.box('d', 'steel', 1.5, 0.1, 0.1, x, 0.46, q, IRON); });
      [z, z1].forEach(function (q, k) { [-0.8, 0.8].forEach(function (p) { B.box('d', 'steel', 0.3, 0.3, 0.16, x + p, 0.8, q + (k ? 0.06 : -0.06), 0x55595c); }); B.box('d', 'steel', 0.14, 0.14, 0.3, x, 0.76, q + (k ? 0.1 : -0.1), IRON); });
      pillow(x - hw * 0.9, x + hw * 0.9, z + 0.2, z1 - 0.2, 0, 0.3);
      if (kind === 'tank') {
        var g = new THREE.CylinderGeometry(1.14, 1.14, len - 0.7, 22); g.rotateX(Math.PI / 2); g.translate(x, 2.16, cz); B.geo('u', 'sheet', g, c);
        [z + 0.35, z1 - 0.35].forEach(function (q, k) { var s = new THREE.SphereGeometry(1.14, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2); s.scale(1, 0.22, 1); s.rotateX(k ? Math.PI / 2 : -Math.PI / 2); s.translate(x, 2.16, q); B.geo('u', 'sheet', s, B.mul(c, 0.92)); });
        n = Math.round(len / 1.8); for (i = 1; i < n; i++) { g = new THREE.CylinderGeometry(1.17, 1.17, 0.08, 22, 1, true); g.rotateX(Math.PI / 2); g.translate(x, 2.16, z + i * len / n); B.geo('d', 'steel', g, B.mul(c, 0.7)); }
        g = new THREE.CylinderGeometry(1.2, 1.2, len - 0.7, 12, 1, true, -0.85, 1.7); g.rotateX(-Math.PI / 2); g.rotateZ(Math.PI); g.scale(1, 1, 1); g.computeBoundingBox(); if (g.boundingBox.max.y < 1) g.rotateZ(Math.PI); g.translate(x, 2.18, cz); B.geo('d', 'snow', g, SNOW);
        B.cyl('u', 'sheet', 0.42, 0.42, 0.4, x, 3.4, cz, c, 14); pillow(x - 0.36, x + 0.36, cz - 0.36, cz + 0.36, 3.6, 0.1);
        [-0.95, 0.95].forEach(function (p) { for (i = 0; i < 4; i++) B.box('d', 'steel', 0.16, 0.6, 0.2, x + p * 0.75, 1.15, z + 0.9 + i * (len - 1.8) / 3, IRON); });
        [-1, 1].forEach(function (s) { [-0.2, 0.2].forEach(function (q) { B.box('d', 'steel', 0.04, 2.3, 0.04, x + s * 1.24, 2.1, cz + q, IRON); }); for (i = 0; i < 7; i++) B.box('d', 'steel', 0.04, 0.04, 0.4, x + s * 1.24, 1.1 + i * 0.32, cz, IRON); });
      } else if (kind === 'flat') {
        B.box('u', 'wood', w, 0.12, len, x, 1.02, cz, 0x7d6650); var rows = [5, 4, 3], y = 1.08;
        rows.forEach(function (m, r) { for (i = 0; i < m; i++) { var R = 0.235, lg = new THREE.CylinderGeometry(R * (0.92 + B.hash(i, r) * 0.1), R, len - 0.5 - B.hash(r, i) * 0.4, 9), px = x + (i - (m - 1) / 2) * 0.49, py = y + R + r * 0.41; lg.rotateX(Math.PI / 2); lg.translate(px, py, cz); (function (px, py, L) { B.geo('u', 'wood', lg, function (a, b, q) { return Math.abs(q - cz) > L ? 0xb78f60 : b > py + 0.14 ? SNOW : 0x6d5644; }); })(px, py, len / 2 - 0.5); } });
        for (i = 0; i < 4; i++) [-1, 1].forEach(function (s) { B.box('d', 'steel', 0.09, 1.25, 0.09, x + s * (hw - 0.06), 1.6, z + 0.7 + i * (len - 1.4) / 3, IRON); });
      } else {
        B.box('u', 'wood', w, 2.45, len, x, 2.2, cz, c); n = Math.round(len / 1.25);
        for (i = 0; i <= n; i++) [-1, 1].forEach(function (s) { B.box('d', 'steel', 0.07, 2.45, 0.1, x + s * (hw + 0.02), 2.2, z + Math.max(0.06, Math.min(len - 0.06, i * len / n)), B.mul(c, 0.55)); });
        [-1, 1].forEach(function (s) { [1.02, 3.38].forEach(function (y) { B.box('d', 'steel', 0.08, 0.12, len, x + s * (hw + 0.02), y, cz, B.mul(c, 0.55)); }); B.box('d', 'wood', 0.09, 2.15, 2.1, x + s * (hw + 0.05), 2.15, cz, B.mul(c, 0.82)); B.box('d', 'steel', 0.1, 0.07, 4.2, x + s * (hw + 0.08), 3.27, cz, IRON); B.box('d', 'steel', 0.06, 0.4, 0.06, x + s * (hw + 0.13), 1.9, cz + 0.8, 0x9a9c98); });
        [z, z1].forEach(function (q, k) { [-0.9, 0, 0.9].forEach(function (p) { B.box('d', 'steel', 0.1, 2.45, 0.07, x + p, 2.2, q + (k ? 0.02 : -0.02), B.mul(c, 0.55)); }); });
        B.box('u', 'steel', w + 0.16, 0.1, len + 0.14, x, 3.46, cz, B.mul(c, 0.5)); pillow(x - hw - 0.08, x + hw + 0.08, z - 0.07, z1 + 0.07, 3.5, 0.26, 'u');
        for (i = 0; i < len * 2; i++) if (B.hash(i, x + z) < 0.4) icicle(x + (i % 2 ? 1 : -1) * (hw + 0.07), 3.44, z + (i + 0.5) / 2, 0.12 + B.hash(z, i) * 0.26);
      }
      block(x - hw, x + hw, z, z1, h);
    }

    // peron sundurması: ortada direkler, kanat çatı, uçları karlı
    function canopy(x, z, w, d) {
      var y = 3.65, cx = x + w / 2, n = Math.max(1, Math.round(d / 5.5)), i, k; st.canopy = st.canopy || []; st.canopy.push([x, z, w, d]);
      B.box('u', 'wood', w, 0.12, d, cx, y + 0.1, z + d / 2, 0x84694f); B.hitBox(x, x + w, y, y + 0.2, z, z + d); own(x, x + w, z, z + d, y, y + 0.25, true); pillow(x - 0.1, x + w + 0.1, z - 0.1, z + d + 0.1, y + 0.16, 0.3, 'u');
      [x + 0.05, x + w - 0.05].forEach(function (q) { B.box('d', 'wood', 0.08, 0.32, d, q, y + 0.02, z + d / 2, PINE); for (k = 0; k < d * 2.4; k++) if (B.hash(k, q) < 0.42) icicle(q, y - 0.12, z + (k + 0.5) / 2.4, 0.1 + B.hash(q, k) * 0.3); });
      [z + 0.05, z + d - 0.05].forEach(function (q) { B.box('d', 'wood', w, 0.32, 0.08, cx, y + 0.02, q, PINE); });
      for (i = 0; i <= n; i++) {
        var pz = z + 0.6 + i * (d - 1.2) / n; B.box('u', 'wood', 0.24, y, 0.24, cx, y / 2, pz, PINE); B.box('d', 'stone', 0.4, 0.36, 0.4, cx, 0.18, pz, STONE); B.box('d', 'wood', w - 0.2, 0.16, 0.14, cx, y - 0.06, pz, 0x6d5644);
        [-1, 1].forEach(function (s) { B.rod('d', 'steel', [cx + s * 0.1, y - 0.95, pz], [cx + s * Math.min(1.3, w / 2 - 0.2), y - 0.12, pz], 0.05, PINE, 5); });
        block(cx - 0.16, cx + 0.16, pz - 0.16, pz + 0.16, y);
        if (i < n) { var lz = pz + (d - 1.2) / n / 2; B.box('d', 'steel', 0.3, 0.05, 0.3, cx, y - 0.1, lz, IRON); B.box('d', 'glow', 0.17, 0.2, 0.17, cx, y - 0.22, lz, WARM); }
      }
    }

    // ---------- araçlar: doğu-batı durur, önü doğuya. kind: bus, fire, van ----------
    function bus(x, z, kind) {
      var len = kind === 'van' ? 4.6 : 6.8, w = 2.2, h = kind === 'van' ? 2.05 : 2.55, c = kind === 'fire' ? TEAM.red : kind === 'bus' ? TEAM.blue : 0x7b8579, cz = z + w / 2, x1 = x + len, i, cab = kind === 'fire' ? 2.2 : 0, s, lo = B.mul(c, 0.55);
      s = new THREE.Shape(); s.moveTo(x, 0.42); s.lineTo(x1 - 0.05, 0.42); s.lineTo(x1, 0.6); s.lineTo(x1, 1.25); s.lineTo(x1 - 0.28, h - 0.12); s.lineTo(x1 - 0.42, h); s.lineTo(x + 0.12, h); s.lineTo(x, h - 0.12); s.lineTo(x, 0.42);
      B.extrude('u', 'steel', s, w, function (px, y) { return y < 0.62 ? lo : c; }, function (g) { g.translate(0, 0, z); });
      [z - 0.012, z + w + 0.012].forEach(function (q, k) {
        var dir = k ? 1 : -1, a = kind === 'fire' ? x1 - cab : x + 0.25, b = x1 - 0.55, m = kind === 'fire' ? 1 : kind === 'van' ? 2 : 5, t = (b - a) / m;
        for (i = 0; i < m; i++) B.quad('d', 'steel', [[a + i * t + 0.05, 1.3, q], [a + (i + 1) * t - 0.05, 1.3, q], [a + (i + 1) * t - 0.05, h - 0.35, q], [a + i * t + 0.05, h - 0.35, q]], [0, 0, dir], null, [B.C(0x1e262b), B.C(0x1e262b), B.C(0x6d828e), B.C(0x5b707c)]);
        B.box('d', 'steel', len - 0.1, 0.09, 0.03, x + len / 2, 1.14, q, 0xcfc9bb);
        if (kind === 'fire') for (i = 0; i < 3; i++) { B.box('d', 'sheet', 1.3, 1.1, 0.04, x + 0.85 + i * 1.42, 1.75, q, 0xa9aeb0); B.box('d', 'steel', 0.3, 0.05, 0.05, x + 0.85 + i * 1.42, 1.3, q + dir * 0.02, IRON); }
        [x + len * 0.2, x + len * 0.78].forEach(function (p) { [[0.5, 0.2, 0x24282b], [0.24, 0.24, 0x8c9092]].forEach(function (r) { var g = new THREE.CylinderGeometry(r[0], r[0], r[1], 16); g.rotateX(Math.PI / 2); g.translate(p, 0.5, q - dir * 0.08); B.geo('u', 'steel', g, r[2]); }); });
      });
      B.quad('d', 'steel', [[x1 + 0.012, 1.3, z + 0.15], [x1 + 0.012, 1.3, z + w - 0.15], [x1 - 0.245, h - 0.22, z + w - 0.2], [x1 - 0.245, h - 0.22, z + 0.2]], [0.97, 0.2, 0], null, [B.C(0x1e262b), B.C(0x1e262b), B.C(0x7d929e), B.C(0x6d828e)]);
      B.box('d', 'steel', 0.14, 0.24, w + 0.06, x1 + 0.02, 0.52, cz, IRON); B.box('d', 'steel', 0.12, 0.24, w, x - 0.02, 0.52, cz, IRON); [-0.75, 0.75].forEach(function (q) { B.box('d', 'glow', 0.05, 0.17, 0.24, x1 + 0.01, 0.86, cz + q, 0xefe6cf); B.box('d', 'steel', 0.05, 0.22, 0.12, x - 0.01, 0.95, cz + q, 0x8a3328); });
      pillow(x + 0.05, x1 - 0.42, z + 0.05, z + w - 0.05, h, 0.17, 'u');
      if (kind === 'fire') { [-0.35, 0.35].forEach(function (q) { B.box('u', 'steel', len - 1.6, 0.08, 0.07, x + len / 2 - 0.5, h + 0.34, cz + q, 0xb9bcba); }); for (i = 0; i < 12; i++) B.box('d', 'steel', 0.05, 0.05, 0.7, x + 0.5 + i * 0.42, h + 0.34, cz, 0xb9bcba); B.box('d', 'glow', 0.24, 0.16, 0.5, x1 - 1.1, h + 0.12, cz, 0x7fa8d8); }
      block(x, x1, z, z + w, h);
    }

    // ---------- meydan ----------
    // donmuş çeşme; x, z ortası
    function fountain(x, z) {
      B.lathe('u', 'stone', [[2.3, 0], [2.3, 0.14], [2.12, 0.2], [2.12, 0.6], [2.3, 0.66], [2.3, 0.78], [1.98, 0.78], [1.96, 0.55]], 8, x, z, STONE);
      B.lathe('d', 'flat', [[2.0, 0.6], [1.2, 0.63], [0, 0.66]], 16, x, z, function (px, y, pz) { return B.mix(ICE, SNOW, B.smooth(px * 3 + 90, pz * 3 + 90, 1.4)); });
      B.lathe('u', 'stone', [[0.62, 0.5], [0.5, 0.75], [0.3, 0.95], [0.26, 1.7], [0.42, 1.8], [1.05, 1.95], [1.1, 2.08], [0.3, 2.12], [0.2, 2.5], [0.3, 2.75], [0.12, 2.95], [0, 3]], 16, x, z, STONE);
      B.lathe('d', 'snow', [[1.06, 2.09], [0.95, 2.2], [0.5, 2.27], [0.2, 2.28]], 16, x, z, SNOW); B.lathe('d', 'snow', [[2.28, 0.79], [2.2, 0.88], [2.06, 0.88], [1.98, 0.79]], 8, x, z, SNOW); B.lathe('d', 'snow', [[0.3, 2.76], [0.22, 2.96], [0.08, 3.06], [0, 3.08]], 10, x, z, SNOW);
      for (var i = 0; i < 26; i++) { var a = i * 0.2417 * 2, r = 0.98 + B.hash(i, 3) * 0.12, l = 0.35 + B.hash(i, 5) * 1.05; B.cyl('d', 'flat', 0.012, 0.07 + B.hash(i, 8) * 0.05, l, x + Math.cos(a) * r, 1.98 - l / 2, z + Math.sin(a) * r, B.mix(ICE, 0xe4f0f7, B.hash(i, 2)), 6); }
      var g = new THREE.CylinderGeometry(2.25, 2.25, 0.8, 8); g.translate(x, 0.4, z); B.hitGeo(g); g = new THREE.CylinderGeometry(1.0, 0.5, 2.2, 8); g.translate(x, 1.9, z); B.hitGeo(g);
      own(x - 2.25, x + 2.25, z - 0.95, z + 0.95, 0, 0.8); own(x - 0.95, x + 0.95, z - 2.25, z + 2.25, 0, 0.8); own(x - 1.65, x + 1.65, z - 1.65, z + 1.65, 0, 0.8); own(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 0, 3);
    }
    // yığın: kind snow kar, coal kömür. x, z köşesi
    function mound(x, z, w, d, h, kind) {
      var coal = kind === 'coal', cx = x + w / 2, cz = z + d / 2, g = new THREE.SphereGeometry(1, 18, 7, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position, i;
      for (i = 0; i < p.count; i++) { var X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 0.88 + B.smooth(X * 2 + x + 60, Z * 2 + z + 60, 0.7) * 0.2; p.setXYZ(i, cx + X * w / 2 * (Y < 0.05 ? 1.04 : k), Math.pow(Y, 0.8) * h * (Y > 0.95 ? 0.97 : k), cz + Z * d / 2 * (Y < 0.05 ? 1.04 : k)); }
      g.computeVertexNormals(); B.geo('s', coal ? 'flat' : 'snow', g, coal ? function (a, y, b, ny) { return ny > 0.8 && B.hash(a * 3, b * 3) < 0.35 ? 0xaab4c0 : B.mix(0x2a2d31, 0x43474c, B.hash(a, b)); } : SNOW);
      if (coal) for (i = 0; i < 40; i++) { var a = B.hash(i, x) * 6.28, q = 0.5 + B.hash(z, i) * 0.62, s = 0.08 + B.hash(i, 7) * 0.13, b = new THREE.DodecahedronGeometry(s, 0); b.rotateY(a); b.translate(cx + Math.cos(a) * w / 2 * q, Math.max(0.04, h * Math.sqrt(Math.max(0, 1 - q * q))), cz + Math.sin(a) * d / 2 * q); B.geo('d', 'flat', b, 0x34383d); }
      own(x + w * 0.1, x + w * 0.9, z + d * 0.1, z + d * 0.9, 0, h * 0.62); own(x + w * 0.24, x + w * 0.76, z + d * 0.24, z + d * 0.76, 0, h * 0.95);
    }
    // büfe: 2,4 m kare tahta kulübe, tezgâhı güneye bakar
    function kiosk(x, z) {
      var w = 2.4, h = 2.45, cx = x + w / 2, cz = z + w / 2; B.box('u', 'wood', w, h, w, cx, h / 2, cz, 0x6f8574); [[x, z], [x + w, z], [x, z + w], [x + w, z + w]].forEach(function (q) { B.box('d', 'flat', 0.14, h, 0.14, q[0], h / 2, q[1], DARK); });
      B.quad('d', 'glow', [[x + 0.3, 1.1, z + w + 0.012], [x + w - 0.3, 1.1, z + w + 0.012], [x + w - 0.3, 2.0, z + w + 0.012], [x + 0.3, 2.0, z + w + 0.012]], [0, 0, 1], null, [0xb98a50, 0xb98a50, 0xffd798, 0xffd798].map(B.C)); [0.3, 0.9, 1.5, 2.1].forEach(function (q) { B.box('d', 'flat', 0.05, 0.92, 0.05, x + q, 1.55, z + w + 0.02, DARK); });
      B.box('u', 'wood', w - 0.2, 0.07, 0.4, cx, 1.04, z + w + 0.16, 0x9a7a58); B.quad('u', 'cloth', [[x - 0.05, 2.05, z + w + 0.7], [x + w + 0.05, 2.05, z + w + 0.7], [x + w + 0.05, 2.35, z + w], [x - 0.05, 2.35, z + w]], [0, 0.92, 0.38], null, PINE);
      B.box('u', 'wood', w + 0.5, 0.12, w + 0.5, cx, h + 0.06, cz, DARK); pillow(x - 0.28, x + w + 0.28, z - 0.28, z + w + 0.28, h + 0.12, 0.3, 'u'); block(x, x + w, z, z + w, h);
    }
    function bench(x, z, alongX) { B.at(x, z, alongX ? 0 : Math.PI / 2, function () { [0.2, 0.36].forEach(function (q, i) { B.box('u', 'wood', 1.8, 0.05, 0.13, 0, 0.46, q - 0.28, 0x8a6b4d); B.box('u', 'wood', 1.8, 0.12, 0.04, 0, 0.68 + i * 0.17, -0.26, 0x8a6b4d); }); [-0.75, 0.75].forEach(function (q) { B.box('d', 'flat', 0.06, 0.9, 0.06, q, 0.45, -0.24, IRON); B.box('d', 'flat', 0.06, 0.45, 0.06, q, 0.22, 0.12, IRON); }); if (!roofAt(x, z)) B.box('d', 'snow', 1.7, 0.05, 0.34, 0, 0.5, -0.06, SNOW); }); own(x - (alongX ? 0.9 : 0.3), x + (alongX ? 0.9 : 0.3), z - (alongX ? 0.3 : 0.9), z + (alongX ? 0.3 : 0.9), 0, 0.9); }
    function lamp(x, z) { B.lathe('u', 'steel', [[0.16, 0], [0.15, 0.3], [0.07, 0.42], [0.05, 3.1], [0.09, 3.16]], 8, x, z, IRON); B.lathe('d', 'glow', [[0.09, 3.18], [0.17, 3.5], [0, 3.52]], 6, x, z, WARM); B.lathe('d', 'steel', [[0.24, 3.52], [0.08, 3.72], [0, 3.76]], 6, x, z, IRON); B.lathe('d', 'snow', [[0.22, 3.56], [0.1, 3.76], [0, 3.8]], 6, x, z, SNOW); block(x - 0.12, x + 0.12, z - 0.12, z + 0.12, 3.2); }
    // çam: katları karlı; yürünen yerdeyse gövdesi engeldir
    function pine(x, z, s, far) {
      var i, k = far ? 'f' : 'u', r = B.dice(x * 3 + z), h = 5.6 * s; B.cyl(k, 'flat', 0.2 * s, 0.13 * s, 1.6 * s, x, 0.8 * s, z, 0x5a4838, 7);
      for (i = 0; i < 5; i++) { var y = (0.9 + i * 0.92) * s, R = (1.75 - i * 0.31) * s, t = (1.65 - i * 0.12) * s, a = r() * 6; [[R, t, 0, B.mix(0x33503f, 0x2a4538, r())], [R * 0.86, t * 0.84, t * 0.2, SNOW]].forEach(function (q, j) { var g = new THREE.ConeGeometry(q[0], q[1], 9, 1, true), p = g.attributes.position, m; for (m = 0; m < p.count; m++) if (p.getY(m) < 0) { var e = 0.86 + B.hash(m % 9 + i, x + j) * 0.24; p.setXYZ(m, p.getX(m) * e, p.getY(m) - (e - 1) * 0.5 * s, p.getZ(m) * e); } g.rotateY(a); g.translate(x, y + q[1] / 2 + q[2], z); B.geo(k, j ? 'snow' : 'flat', g, q[3]); }); }
      if (!far) { var g = new THREE.ConeGeometry(1.2 * s, h - 1.4 * s, 7); g.translate(x, 1.4 * s + (h - 1.4 * s) / 2, z); B.hitGeo(g); g = new THREE.CylinderGeometry(0.2, 0.24 * s, 1.6 * s, 6); g.translate(x, 0.8 * s, z); B.hitGeo(g); own(x - 0.3 * s, x + 0.3 * s, z - 0.3 * s, z + 0.3 * s, 0, 2.2 * s); }
    }
    // kazan: kuzey-güney yatan silindir, güney ucunda ateş kapağı. x orta, z kuzey ucu
    function boiler(x, z, len) {
      var r = 0.92, g = new THREE.CylinderGeometry(r, r, len, 20), i, cz = z + len / 2; g.rotateX(Math.PI / 2); g.translate(x, 1.18, cz); B.geo('u', 'sheet', g, 0x6a6460);
      for (i = 0; i <= 3; i++) { g = new THREE.CylinderGeometry(r + 0.035, r + 0.035, 0.09, 20, 1, true); g.rotateX(Math.PI / 2); g.translate(x, 1.18, z + 0.1 + i * (len - 0.2) / 3); B.geo('d', 'steel', g, IRON); }
      [z + 0.7, z + len - 0.7].forEach(function (q) { B.box('u', 'brick', 1.7, 0.62, 0.6, x, 0.31, q, 0xd9c6ba); }); B.box('u', 'brick', 1.9, 0.5, len - 0.3, x, 0.25, cz, 0xcfbcb0);
      g = new THREE.CylinderGeometry(0.4, 0.4, 0.09, 16); g.rotateX(Math.PI / 2); g.translate(x, 1.1, z + len + 0.04); B.geo('d', 'steel', g, IRON); B.quad('d', 'glow', [[x - 0.2, 0.98, z + len + 0.095], [x + 0.2, 0.98, z + len + 0.095], [x + 0.2, 1.2, z + len + 0.095], [x - 0.2, 1.2, z + len + 0.095]], [0, 0, 1], null, 0xf08a3c);
      B.cyl('u', 'sheet', 0.26, 0.26, 2.7, x, 3.2, z + 0.9, 0x5a5552, 12); B.cyl('d', 'steel', 0.14, 0.14, 0.1, x + 0.62, 1.95, cz, 0xb8a06a, 10); B.rod('d', 'steel', [x - 0.5, 1.95, z + len - 0.6], [x - 0.5, 4.4, z + len - 0.6], 0.06, 0x8c5c40, 6);
      block(x - 0.95, x + 0.95, z, z + len, 2.05);
    }
    // ahşap taşıyıcı direk
    function post(x, z, h) { B.box('u', 'wood', 0.34, h, 0.34, x, h / 2, z, 0x8a6f55); B.box('d', 'stone', 0.5, 0.3, 0.5, x, 0.15, z, STONE); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (q) { B.rod('d', 'flat', [x + q[0] * 0.12, h - 1.1, z + q[1] * 0.12], [x + q[0] * 1.0, h - 0.18, z + q[1] * 1.0], 0.07, 0x7a6048, 4); }); block(x - 0.2, x + 0.2, z - 0.2, z + 0.2, h); }
    function sign(ch, x, y, z, rot, dir, size) {
      st.signs.push([x, z]);                      // town() bu bölmeye pencere koymaz
      var w = dir ? size * 2 : size, m = new THREE.Mesh(new THREE.PlaneGeometry(w, size), new THREE.MeshLambertMaterial({ map: K.signTexture(ch, dir) })); m.material.userData.ownMap = true; m.userData.noHit = true; m.receiveShadow = true;
      m.position.set(x + Math.sin(rot) * 0.05, y, z + Math.cos(rot) * 0.05); m.rotation.y = rot; K.worldRoot.add(m); B.at(x, z, rot, function () { B.box('d', 'flat', w + 0.1, size + 0.1, 0.07, 0, y, 0, IRON); B.box('d', 'snow', w + 0.12, 0.07, 0.13, 0, y + size / 2 + 0.08, 0.03, SNOW); });
    }
    function site(x, z, w, d, ch, color) {
      var mat = new THREE.MeshLambertMaterial({ map: K.sitePaintTexture(ch, w, d, color), transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
      mat.userData.ownMap = true; m.rotation.x = -Math.PI / 2; m.position.set(x + w / 2, 0.016, z + d / 2); m.receiveShadow = true; m.userData.noHit = true; m.renderOrder = -1; K.worldRoot.add(m);
    }
    // sokağın üstünden geçen askı teli (kuzey-güney)
    function wire(x, z0, z1, y) { B.rod('d', 'flat', [x, y, z0], [x, y, z1], 0.05, IRON, 6); }
    // bölgenin üstünde asılı, dört yüzü de okunan ışıklı tabela. y ortası, top bağlandığı yer; bar: duvardan sundurmaya uzanan askı çubuğunun iki ucu (x)
    function beacon(ch, x, y, z, size, top, bar) {
      var h = size / 2, m = new THREE.MeshLambertMaterial({ map: K.signTexture(ch, 0), emissive: 0x8a8a8a }); m.emissiveMap = m.map; m.userData.ownMap = true;
      for (var i = 0; i < 4; i++) { var a = i * Math.PI / 2, p = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m); p.position.set(x + Math.sin(a) * (h + 0.06), y, z + Math.cos(a) * (h + 0.06)); p.rotation.y = a; p.userData.noHit = true; K.worldRoot.add(p); }
      B.box('d', 'flat', size + 0.09, size + 0.09, size + 0.09, x, y, z, IRON); [-h * 0.7, h * 0.7].forEach(function (q) { B.rod('d', 'flat', [x + q, y + h, z], [x + q, top, z], 0.035, IRON, 5); });
      if (bar) { B.rod('d', 'flat', [bar[0], top, z], [bar[1], top, z], 0.06, IRON, 6); B.rod('d', 'flat', [bar[1], 3.8, z], [bar[1], top + 0.06, z], 0.07, IRON, 6); }
      if (bar) pillow(x - h - 0.08, x + h + 0.08, z - h - 0.08, z + h + 0.08, y + h + 0.05, 0.16);
    }
    // takım kapısı: duvara oturan kemerli kanat. side: n, s, e, w duvarın yeri
    function gate(x, z, side, team) { st.gates.push([x, z, side, team]); }
    // saat kulesi: binaların arasından yükselir, haritanın her yerinden yön gösterir
    function tower(x, z, h) {
      var w = 4.2, i, s; B.box('u', 'stone', w, h, w, x, h / 2, z, 0xcac5bb); [h * 0.45, h - 3.4, h - 0.1].forEach(function (y) { B.box('u', 'stone', w + 0.34, 0.24, w + 0.34, x, y, z, 0xb0aba1); });
      for (i = 0; i < 4; i++) B.at(x, z, i * Math.PI / 2, function () {
        var g = new THREE.CircleGeometry(1.18, 28); g.translate(0, h - 1.75, w / 2 + 0.05); B.geo('d', 'glow', g, 0xf6e6bf); g = new THREE.TorusGeometry(1.22, 0.1, 6, 28); g.translate(0, h - 1.75, w / 2 + 0.05); B.geo('d', 'flat', g, IRON);
        for (var k = 0; k < 12; k++) { var a = k * Math.PI / 6, m = new THREE.BoxGeometry(0.05, k % 3 ? 0.13 : 0.24, 0.02); m.translate(0, 0.98, 0); m.rotateZ(a); m.translate(0, h - 1.75, w / 2 + 0.07); B.geo('d', 'flat', m, IRON); }
        [[0.1, 0.62, 2.2], [0.065, 0.92, -0.9]].forEach(function (q) { var m = new THREE.BoxGeometry(q[0], q[1], 0.02); m.translate(0, q[1] / 2 - 0.08, 0); m.rotateZ(q[2]); m.translate(0, h - 1.75, w / 2 + 0.085); B.geo('d', 'flat', m, 0x26292c); });
        B.quad('d', 'flat', [[-0.45, h * 0.62, w / 2 + 0.02], [0.45, h * 0.62, w / 2 + 0.02], [0.45, h * 0.62 + 1.5, w / 2 + 0.02], [-0.45, h * 0.62 + 1.5, w / 2 + 0.02]], [0, 0, 1], null, 0x2a3034);
      });
      s = new THREE.ConeGeometry(w * 0.86, 4.2, 4, 1, true); s.rotateY(Math.PI / 4); s.translate(x, h + 2.1, z); B.geo('u', 'snow', s, SNOW); B.rod('d', 'flat', [x, h + 4, z], [x, h + 5.4, z], 0.05, IRON, 5);
    }

    // ---------- duvarlar kurulduktan sonra ----------
    function lit(x, y, w, h, s, o) {
      F.win(x, y, w, h, s, o); if (o.shut) return; var x0 = x - w / 2 + 0.05, x1 = x + w / 2 - 0.05, y0 = y - h / 2 + 0.05, y1 = y + h / 2 - 0.05;
      if (o.lit) B.quad('d', 'glow', [[x0, y0, 0.058], [x1, y0, 0.058], [x1, y1, 0.058], [x0, y1, 0.058]], [0, 0, 1], null, [B.C(0xd08a44), B.C(0xe2a050), B.C(0xffd792), B.C(0xf5c274)]);
      B.box('d', 'snow', w + 0.36, 0.06, 0.18, x, y - h / 2 - 0.03, 0.1, SNOW);
    }
    // bir ev bölmesi: genişlik w, tür ve tohum q
    function lot(w, wall, q, H, plain) {
      var s = { trim: 0xc9c4b8, shutter: [PINE, 0x6b5644, 0x5d6f7a][Math.floor(q * 3)], frame: DARK, door: [PINE, TIMBER][Math.floor(q * 97) % 2] }, up = H - 1.45, a = B.hash(q * 60, 3), b = B.hash(q * 60, 9), n = w > 4.2 ? 2 : 1, i;
      if (wall === 'stone') { if (w > 3 && a < 0.45) lit(0, 3.6, 0.8, 0.7, s, { bars: true }); return 0; }
      if (wall === 'depot') { if (w > 3) { B.quad('d', 'glow', [[-0.9, 3.3, 0.02], [0.9, 3.3, 0.02], [0.9, 4.2, 0.02], [-0.9, 4.2, 0.02]], [0, 0, 1], null, [0x8ea6b8, 0x8ea6b8, 0xc6d8e4, 0xc6d8e4].map(B.C)); [-0.92, -0.3, 0.3, 0.92].forEach(function (x) { B.box('d', 'flat', 0.07, 1.0, 0.07, x, 3.75, 0.04, DARK); }); [3.27, 4.23].forEach(function (y) { B.box('d', 'flat', 2, 0.09, 0.08, 0, y, 0.04, DARK); }); } return 0; }
      if (wall === 'hall') { if (w > 3) { B.box('d', 'flat', 1.9, 1.15, 0.06, 0, 2.2, 0.03, DARK); B.quad('d', 'flat', [[-0.88, 1.7, 0.07], [0.88, 1.7, 0.07], [0.88, 2.7, 0.07], [-0.88, 2.7, 0.07]], [0, 0, 1], null, 0x24302b); for (i = 0; i < 5; i++) B.box('d', 'flat', 1.1 + B.hash(i, q * 9) * 0.45, 0.05, 0.02, -0.15 + B.hash(i, 2) * 0.1, 1.82 + i * 0.18, 0.075, 0xd9c98e); } return 0; }
      for (i = 0; i < n; i++) lit((i - (n - 1) / 2) * w / n, up, 0.85, 1.15, s, { lit: B.hash(i + q * 50, 4) < 0.42, shut: B.hash(i + q * 50, 6) < 0.14 });
      if (plain || w < 2.4) return 0;
      if (a < 0.34) { F.door(n === 2 ? -w / 4 : 0, 1.0, 2.15, s, { top: true, canopy: false }); if (n === 2) lit(w / 4, 1.75, 0.9, 1.15, s, { lit: b < 0.6, bars: true }); F.lantern((n === 2 ? -w / 4 : 0) + 0.95, 2.4); return n === 2 ? -w / 4 : 0.001; }
      for (i = 0; i < n; i++) if (n === 1 || b < 0.75 || i) lit((i - (n - 1) / 2) * w / n, 1.75, 0.95, 1.2, s, { lit: B.hash(i + q * 70, 5) < 0.5, bars: wall === 'station' });
      return 0;
    }
    function town() {
      var H = K.WALL_H, T = B.T, walkable = K.walkable, GX = K.GX, GZ = K.GZ, GW = K.GW, GD = K.GD, list = [], i, j, up = [0, 1, 0]; B.hideEngine();
      // duvarları bölge ve çatı sınırında böl
      B.edges().forEach(function (e) {
        var u0 = 0, prev = null, u; function key(u) { var p = B.pt(e, u + 0.5, 0.5, 0), r = roofAt(p[0], p[2]); return zoneAt(p[0], p[2]).wall + (r ? '|' + r.h : ''); }
        for (u = 0; u <= e.len; u++) { var k = u < e.len ? key(u) : null; if (prev !== null && k !== prev) { list.push({ x: e.x + e.dx * u0, z: e.z + e.dz * u0, len: u - u0, dx: e.dx, dz: e.dz, nx: e.nx, nz: e.nz, wall: prev.split('|')[0], roof: +prev.split('|')[1] || 0 }); u0 = u; } prev = k; }
      });
      function gateOn(e, u, w) { var p = B.pt(e, u, 0, 0); return st.gates.some(function (g) { return Math.abs(g[0] - p[0]) < (e.dx ? w / 2 + 2.2 : 0.6) && Math.abs(g[1] - p[2]) < (e.dz ? w / 2 + 2.2 : 0.6); }); }
      function signOn(e, u, w) { var p = B.pt(e, u, 0, 0); return st.signs.some(function (g) { return Math.abs(g[0] - p[0]) < (e.dx ? w / 2 : 0.6) && Math.abs(g[1] - p[2]) < (e.dz ? w / 2 : 0.6); }); }
      list.forEach(function (e, ei) {
        var W = WALLS[e.wall] || WALLS.town, col = W[3][Math.floor(B.hash(e.x + 3, e.z + 7) * W[3].length)], n = Math.max(1, Math.round(e.len / 5.6)), w = e.len / n, k, top = e.roof || H, doors = [];
        B.skin([e], [{ y0: 0, y1: W[1], mat: W[0], color: W[0] === 'wood' ? 0x8f7358 : STONE }, { y0: W[1], y1: top, mat: W[2], color: col }]);
        B.on('d', W[0] === 'wood' ? 'wood' : 'stone', e, e.len / 2, e.len, W[1] + 0.02, 0.1, 0.06, 0, W[0] === 'wood' ? 0x7a6048 : 0xaaa59b);
        for (k = 0; k <= n; k++) { var c = k === 0 ? B.corner(e, -1) : k === n ? B.corner(e, e.len) : 0; if (c < 0) continue; if (e.wall === 'town' && k > 0 && k < n) B.on('d', 'flat', e, k * w, 0.1, top / 2, top - 0.3, 0.1, 0.02, 0x7d8386); else if (e.wall !== 'stone') B.on('u', e.wall === 'station' ? 'brick' : 'wood', e, k * w, e.wall === 'station' ? 0.6 : 0.24, top / 2, top, 0.1, 0, e.wall === 'station' ? 0xd2bfb3 : 0x6d5644); }
        if (!e.roof) B.on('d', 'wood', e, e.len / 2, e.len, H * 0.53, 0.13, 0.06, 0, 0x6d5644);
        for (k = 0; k < n; k++) { var m = (k + 0.5) * w, p = B.pt(e, m, T / 2, 0); if (gateOn(e, m, w) || signOn(e, m, w)) continue; B.at(p[0], p[2], Math.atan2(e.nx, e.nz), function () { var d = lot(w, e.wall, B.hash(e.x * 3 + k * 5, e.z * 7 + ei), H, false); if (d) doors.push([m, d]); }); }
        if (e.roof) return;
        // saçak, buz sarkıtları ve duvar dibine savrulan kar
        var c0 = B.corner(e, -1), c1 = B.corner(e, e.len), q0 = c0 > 0 ? -0.55 : 0, q1 = e.len + (c1 > 0 ? 0.55 : 0), a = B.pt(e, q0, -T / 2 - 0.2, 0), b = B.pt(e, q1, T / 2 + 0.42, 0);
        B.on('u', 'wood', e, (q0 + q1) / 2, q1 - q0, H - 0.02, 0.14, 0.4, 0, DARK, [2]); pillow(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2]), H + 0.05, 0.34, 'u');
        for (k = 0; k < e.len * 3; k++) if (B.hash(k + ei, e.x + e.z) < 0.27) { p = B.pt(e, (k + 0.5) / 3, T / 2 + 0.38, 0); icicle(p[0], H - 0.08, p[2], 0.14 + B.hash(e.z, k + ei) * 0.4); }
        var f = zoneAt.apply(null, (function (p) { return [p[0], p[2]]; })(B.pt(e, e.len / 2, 0.6, 0))).floor; if (f !== 'snow' && f !== 'setts') return;
        function drift(u) { var p = B.pt(e, u, 0, 0), v = B.smooth(p[0] + 400, p[2] + 400, 2.3); if ((u < 0.01 && c0 >= 0) || (u > e.len - 0.01 && c1 >= 0)) v *= 0.15; doors.forEach(function (d) { if (Math.abs(u - d[0]) < w / 2) v *= 0.25; }); if (gateOn(e, u, 0)) v = 0.02; return [0.05 + v * 0.55, 0.15 + v * 1.05]; }
        for (k = 0; k < e.len; k++) { var r = drift(k), s = drift(k + 1), o = T / 2; B.quad('d', 'snow', [B.pt(e, k, o, r[0]), B.pt(e, k + 1, o, s[0]), B.pt(e, k + 1, o + s[1], 0.012), B.pt(e, k, o + r[1], 0.012)], [e.nx * 0.42, 0.9, e.nz * 0.42], null, [B.C(SNOW), B.C(SNOW), B.mul(SNOW, 0.92), B.mul(SNOW, 0.92)]); }
      });
      gates();
      fascias();
      roofs();
      floors();
      // dışarıda duran kasa ve varillerin üstüne kar
      K.props.forEach(function (p) {
        if (p.own || p.roof || p.y1 > 2.3 || roofAt((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2)) return;
        if (K.props.some(function (q) { return q !== p && Math.abs(q.y0 - p.y1) < 0.05 && q.x0 < p.x1 && q.x1 > p.x0 && q.z0 < p.z1 && q.z1 > p.z0; })) return;
        if (p.x1 - p.x0 === 1 && p.y1 === 0.95) B.lathe('d', 'snow', [[0.47, 0.95], [0.4, 1.03], [0.2, 1.07], [0, 1.08]], 14, (p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2, SNOW); else pillow(p.x0, p.x1, p.z0, p.z1, p.y1 + 0.02, 0.09);
      });
      B.contact();
      outside();

      function gates() {
        st.gates.forEach(function (g) {
          var r = { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 }[g[2]], f = T / 2; B.at(g[0] + (g[2] === 'w' ? f : g[2] === 'e' ? -f : 0), g[1] + (g[2] === 'n' ? f : g[2] === 's' ? -f : 0), r, function () {
            var c = TEAM[g[3]] || PINE, i, w = 3.4, h = 3.1; B.box('d', 'flat', w, h, 0.04, 0, h / 2, 0.03, DARK); for (i = 0; i < 8; i++) B.box('d', 'wood', w / 8 - 0.02, h - 0.06, 0.05, (i - 3.5) * w / 8, h / 2, 0.07, B.mul(c, 0.92 + B.hash(i, g[0]) * 0.14)); [0.45, 1.5, 2.6].forEach(function (y) { B.box('d', 'flat', w, 0.12, 0.04, 0, y, 0.115, B.mul(c, 0.66)); }); B.box('d', 'flat', 0.05, h, 0.05, 0, h / 2, 0.12, DARK);
            [-1, 1].forEach(function (s) { B.box('d', 'stone', 0.36, h + 0.1, 0.18, s * (w / 2 + 0.18), h / 2, 0.09, STONE); F.lantern(s * (w / 2 + 0.75), 2.5); }); B.box('u', 'stone', w + 1.1, 0.34, 0.24, 0, h + 0.2, 0.12, STONE); B.box('d', 'snow', w + 1.1, 0.09, 0.26, 0, h + 0.4, 0.13, SNOW);
          });
        });
      }
      // üstü kapalı yerin ağzı: tavandan saçağa kadar kapatan alın
      function fascias() {
        function ceil(i, j) { if (!walkable(i, j)) return -1; var r = roofAt(i + 0.5, j + 0.5); return r ? r.h : 99; }
        function put(ax, at, p, q, lo, out) {
          var L = q - p, m = (p + q) / 2, y0 = lo - 0.28, h = H + 0.1 - y0, X = ax === 'x'; function bx(kind, mat, l, hh, t, c, y, o, col) { B.box(kind, mat, X ? l : t, hh, X ? t : l, X ? c : at + o, y, X ? at + o : c, col); }
          bx('s', 'wood', L, h, 0.28, m, y0 + h / 2, 0, 0x8f7358); own(X ? p : at - 0.15, X ? q : at + 0.15, X ? at - 0.15 : p, X ? at + 0.15 : q, y0, H, true);
          bx('d', 'wood', L, 0.2, 0.4, m, y0 + 0.1, 0, 0x5f4a38); [p + 0.12, q - 0.12].forEach(function (c) { bx('u', 'wood', 0.24, y0, 0.4, c, y0 / 2, 0, 0x5f4a38); }); if (out) { bx('u', 'wood', L, 0.12, 0.42, m, H, out * 0.3, DARK); pillow(X ? p - 0.2 : at - 0.2 + Math.min(0, out * 0.5), X ? q + 0.2 : at + 0.2 + Math.max(0, out * 0.5), X ? at - 0.2 + Math.min(0, out * 0.5) : p - 0.2, X ? at + 0.2 + Math.max(0, out * 0.5) : q + 0.2, H + 0.06, 0.34, 'u'); for (var k = 0; k < L * 3; k++) if (B.hash(k, at + p) < 0.4) icicle(X ? p + (k + 0.5) / 3 : at + out * 0.48, H - 0.05, X ? at + out * 0.48 : p + (k + 0.5) / 3, 0.15 + B.hash(at, k) * 0.35); }
        }
        var i, j, a, b, s, k; function open(a, b) { return a >= 0 && b >= 0 && a !== b ? Math.min(a, b) + ',' + (a === 99 ? -1 : b === 99 ? 1 : 0) : ''; }
        for (j = GZ; j <= GZ + GD; j++) for (i = GX; i < GX + GW; i++) { k = open(ceil(i, j - 1), ceil(i, j)); if (!k) continue; s = i; while (open(ceil(i + 1, j - 1), ceil(i + 1, j)) === k) i++; put('x', j, s, i + 1, +k.split(',')[0], +k.split(',')[1]); }
        for (i = GX; i <= GX + GW; i++) for (j = GZ; j < GZ + GD; j++) { k = open(ceil(i - 1, j), ceil(i, j)); if (!k) continue; s = j; while (open(ceil(i - 1, j + 1), ceil(i, j + 1)) === k) j++; put('z', i, s, j + 1, +k.split(',')[0], +k.split(',')[1]); }
      }
      // karlı çatılar: açık alandan uzaklaştıkça yükselen yüzey
      function roofs() {
        var M = 10, x0 = GX - M, z0 = GZ - M, nx = (GW + 2 * M) / 2, nz = (GD + 2 * M) / 2, D = [], i, j, k, it; function open(i, j) { var x = x0 + i * 2 + 0.5, z = z0 + j * 2 + 0.5; return walkable(Math.floor(x), Math.floor(z)) && !roofAt(x, z); }
        function id(i, j) { return j * (nx + 1) + i; }
        for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) D[id(i, j)] = open(i, j) || open(i - 1, j) || open(i, j - 1) || open(i - 1, j - 1) ? 0 : 9;
        for (it = 0; it < 4; it++) for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) { var b = D[id(i, j)]; for (k = 0; k < 9; k++) { var a = i + k % 3 - 1, c = j + Math.floor(k / 3) - 1; if (a >= 0 && c >= 0 && a <= nx && c <= nz) b = Math.min(b, D[id(a, c)] + 1); } D[id(i, j)] = b; }
        function v(i, j) { var d = Math.min(3, D[id(i, j)]), x = x0 + i * 2, z = z0 + j * 2; return [x, H + 0.12 + d * 1.05 + (d ? B.smooth(x + 500, z + 500, 5) * 0.4 : 0), z]; }
        for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { if (open(i, j)) continue; var p = [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)], ax = p[2][1] - p[0][1], bz = p[1][1] - p[3][1], n = [-(ax + bz) / 4, 1, -(ax - bz) / 4], l = Math.sqrt(n[0] * n[0] + 1 + n[2] * n[2]); B.quad('u', 'snow', p, [n[0] / l, n[1] / l, n[2] / l], null, SNOW); }
        // bacalar
        for (k = 0; k < 26; k++) { var cx = GX + B.hash(k, 11) * GW, cz = GZ + B.hash(k, 23) * GD, ok = true; for (i = -2; i < 3; i++) for (j = -2; j < 3; j++) if (walkable(Math.floor(cx + i), Math.floor(cz + j))) ok = false; if (!ok) continue; B.box('u', 'brick', 0.8, 2.4, 0.7, cx, H + 2.1, cz, 0xd5c1b4); B.box('d', 'stone', 0.98, 0.14, 0.88, cx, H + 3.3, cz, STONE); pillow(cx - 0.5, cx + 0.5, cz - 0.45, cz + 0.45, H + 3.36, 0.16); }
      }
      function floors() {
        var tone = { snow: function (x, z) { return B.mix(SNOW, 0xbcc6d2, Math.max(0, B.smooth(x + 50, z + 90, 5) - 0.45) * 0.95); }, setts: function (x, z) { return B.mul(B.mix(0xa3adba, 0xf0f5fc, B.smooth(x + 20, z + 60, 3.4)), 1.42); }, slab: function (x, z) { return B.mix(0xb9bcbd, 0xe6ebf0, Math.max(0, B.smooth(x + 70, z + 10, 4) - 0.35)); }, wood: function (x, z) { return B.mix(0xa5886a, 0x8b7258, B.smooth(x, z, 4)); }, stone: function (x, z) { return B.mix(0x9c9a94, 0x84827d, B.smooth(x, z, 3)); } }, i, j;
        function t(f, x, z) { return B.mul((tone[f] || tone.snow)(x, z), 0.9 + B.smooth(x + 900, z + 900, 9) * 0.14); }
        for (j = GZ; j < GZ + GD; j += 2) for (i = GX; i < GX + GW; i += 2) if (walkable(i, j)) { var f = zoneAt(i + 1, j + 1).floor; B.quad('d', f, [[i, 0, j], [i + 2, 0, j], [i + 2, 0, j + 2], [i, 0, j + 2]], up, null, [t(f, i, j), t(f, i + 2, j), t(f, i + 2, j + 2), t(f, i, j + 2)]); }
        // taş döşemede ayak basılmayan yerlerde kalan kar
        function left(x, z) { var v = (B.smooth(x + 300, z + 200, 2.6) - 0.5) * 3.2, k, e; for (k = 0; k < 4; k++) { e = [[1, 0], [-1, 0], [0, 1], [0, -1]][k]; if (!walkable(Math.floor(x + e[0] * 1.5), Math.floor(z + e[1] * 1.5))) v += 0.45; } return [SNOWC[0], SNOWC[1], SNOWC[2], Math.max(0, Math.min(0.92, v))]; }
        var SNOWC = B.C(SNOW);
        for (j = GZ; j < GZ + GD; j++) for (i = GX; i < GX + GW; i++) if (walkable(i, j) && zoneAt(i + 0.5, j + 0.5).floor === 'setts') { var q = [left(i, j), left(i + 1, j), left(i + 1, j + 1), left(i, j + 1)]; if (q[0][3] + q[1][3] + q[2][3] + q[3][3] > 0.02) B.quad('d', 'paint', [[i, 0.011, j], [i + 1, 0.011, j], [i + 1, 0.011, j + 1], [i, 0.011, j + 1]], up, null, q); }
        B.quad('f', 'snow', [[GX - 260, -0.03, GZ - 260], [GX + GW + 260, -0.03, GZ - 260], [GX + GW + 260, -0.03, GZ + GD + 260], [GX - 260, -0.03, GZ + GD + 260]], up, null, 0xd6e0ea);
      }
      // çamlar ve dağlar
      function outside() {
        var cx = GX + GW / 2, cz = GZ + GD / 2, i, k, n = 46, r = B.dice(41);
        for (i = 0; i < 54; i++) { var a = i / 54 * 6.283 + r() * 0.1, R = 0.5 + r() * 0.24, x = cx + Math.cos(a) * (GW * R + 14), z = cz + Math.sin(a) * (GD * R + 14); if (x > GX - 6 && x < GX + GW + 6 && z > GZ - 6 && z < GZ + GD + 6) continue; pine(x, z, 1.9 + r() * 1.5, true); }
        [[210, 62, 0xb9c8d8, 5], [280, 104, 0xa9bbce, 17]].forEach(function (q) {
          function ridge(i) { var a = (i % n) / n * 6.283; return [cx + Math.cos(a) * q[0], q[1] * (0.42 + B.hash((i % n) * 3, q[3]) * 0.58), cz + Math.sin(a) * q[0], Math.cos(a), Math.sin(a)]; }
          for (i = 0; i < n; i++) { var A = ridge(i), C = ridge(i + 1), m = 0.42 + B.hash(i, q[3] + 2) * 0.2, k = 0.9 + B.hash(i, q[3] + 9) * 0.2; function at(p, h, o) { return [p[0] + p[3] * o, h, p[2] + p[4] * o]; }
            B.quad('f', 'flat', [at(A, -2, -60), at(C, -2, -60), at(C, C[1] * m, -25), at(A, A[1] * m, -25)], [-A[3], 0.5, -A[4]], [[0, 0], [1, 0], [1, 1], [0, 1]], B.mul(B.mix(q[2], 0x7f93a6, 0.45), k)); B.quad('f', 'flat', [at(A, A[1] * m, -25), at(C, C[1] * m, -25), at(C, C[1], 0), at(A, A[1], 0)], [-A[3], 0.8, -A[4]], [[0, 0], [1, 0], [1, 1], [0, 1]], B.mul(0xe9eff5, k)); }
        });
      }
    }
    return { zone: zone, roof: roof, track: track, wagon: wagon, canopy: canopy, bus: bus, fountain: fountain, mound: mound, kiosk: kiosk, bench: bench, lamp: lamp, pine: pine, boiler: boiler, post: post, sign: sign, wire: wire, beacon: beacon, site: site, gate: gate, tower: tower, town: town };
  };
})();
