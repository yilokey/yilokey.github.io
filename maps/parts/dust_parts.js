/* BASIC-STRIKE · Harita parçaları: Çöl kasabası
   Kapı, tünel tavanı, araba, kum torbası, tabela, palmiye, uzak evler; trims() ise bütün duvarları bina cephesine çevirir ve zemini döşer.
   Dust II Flat kullanır. Oyuncunun çarptığı parçalar K.props'a eklenir; süsler yalnız görünür.
   Duvarların rengi odanın adından seçilir (aşağıda ZONES): A tarafı kiremit, B tarafı petrol mavisi, T tarafı aşı boyası, orta ve CT kireç rengi. */
(function () {
  var P = window.BS_MAP_PARTS = window.BS_MAP_PARTS || {};

  // wall: sıva renkleri · dado: duvarın alt boyası · accent: kapı ve kepenk · trim: söve ve saçak
  var ZONES = {
    a: { wall: [0xdeb693, 0xe5cfab, 0xd4a685], dado: 0xa9644b, accent: [0x9c5b45, 0x8a6c4e], trim: 0xdcc39b },
    b: { wall: [0xdbd0b4, 0xd3c9ac, 0xe3d5b2], dado: 0x547876, accent: [0x44747a, 0x8d7656], trim: 0xcabb99 },
    t: { wall: [0xdfbd8a, 0xd3aa76, 0xe6cda2], dado: 0xad7440, accent: [0x927250, 0x9a6b48], trim: 0xd2b684 },
    m: { wall: [0xe8dabc, 0xdccba9, 0xeadfc6], dado: 0x978a6c, accent: [0x7f8668, 0x8e7354], trim: 0xd3c29c },
    u: { wall: [0xc8b592, 0xbfab87, 0xcdbb9a], dado: 0, accent: [0x87694a, 0x87694a], trim: 0xb39f79 }
  };
  function zoneOf(name) {
    name = String(name || '');
    if (/Outside Tunnel|^T |Suicide/.test(name)) return 't';
    if (/Tunnel/.test(name)) return 'u';
    if (/^A |Long|Pit|Goose/.test(name)) return 'a';
    if (/^B |Window/.test(name)) return 'b';
    return 'm';
  }
  // taş döşeli odalar; gerisi kum
  function paved(name) { return /^CT|^Mid Doors|^Catwalk|^A Short|^A Plat|^B Site|^B Doors|^Window|Tunnel/.test(name) && !/Outside/.test(name); }

  P.dust = function (K) {
    var walkable = K.walkable, bins = {}, lamps = [], roofs = [], masses = [], H = K.WALL_H, T = K.WALL_T, FW = 9.2, ARCH = 3.05;
    function lam(o) { var m = new THREE.MeshLambertMaterial(o); m.vertexColors = true; m.shadowSide = THREE.DoubleSide; return m; }
    var M = {
      facade: lam({ map: K.texFacade }), blocks: lam({ map: K.texBlocks }), flat: lam({ map: K.texGrain }), steel: lam({ map: K.texGrain, userData: { hole: 'metal' } }), wood: lam({ map: K.texPlanks }), bag: lam({ map: K.texSandbag }),
      cloth: lam({ map: K.texGrain, side: THREE.DoubleSide }), leaf: lam({ map: K.texFrond, side: THREE.DoubleSide, alphaTest: 0.4 }),
      sand: lam({ map: K.texSandFloor }), pave: lam({ map: K.texPaving, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }),
      patch: lam({ map: K.texPatch, alphaTest: 0.5 }), dirt: lam({ map: K.texDirt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }),
      glow: new THREE.MeshBasicMaterial({ color: 0xffdf9e }), hit: new THREE.MeshBasicMaterial()
    };

    // ---------- renk, rastgelelik ----------
    var colors = {};
    function C(hex) { if (typeof hex !== 'number') return hex || [1, 1, 1]; var c = colors[hex]; if (!c) { c = new THREE.Color(hex).convertSRGBToLinear(); c = colors[hex] = [c.r, c.g, c.b]; } return c; }
    function mul(c, k) { c = C(c); return [c[0] * k, c[1] * k, c[2] * k]; }
    function mix(a, b, t) { a = C(a); b = C(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    function hash(a, b) { var h = Math.imul(Math.round(a * 16) | 0, 374761393) + Math.imul(Math.round(b * 16) | 0, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
    function dice(seed) { var n = 0; return function () { return hash(seed * 1.37 + 5.1, ++n * 3.19 + seed); }; }
    function smooth(x, z, s) {                      // yumuşak gürültü, s metre
      var fx = x / s, fz = z / s, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      var a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }

    /* ---------- geometri kovaları: aynı malzeme tek çizim olur ----------
       kind: s katı parça · u gölge düşüren süs · d ince süs · f uzak bina. s dışındakiler mermi hesabına girmez.
       Ayrıntılı parçalar 'u' ile çizilir, mermiyi arkalarındaki sade görünmez şekil tutar (hit): her merminin ve bot bakışının bütün üçgenleri taraması gerekmesin */
    function bin(kind, mat) { var k = kind + '|' + mat; return bins[k] || (bins[k] = { kind: kind, mat: mat, pos: [], nor: [], uv: [], col: [], idx: [], n: mat === 'pave' ? 4 : 3 }); }
    function quad(b, p, n, uv, c) {                 // p: sırayla dört köşe, c: tek renk ya da köşe başına renk
      var o = b.pos.length / 3, i, k, one = typeof c[0] === 'number';
      for (i = 0; i < 4; i++) { b.pos.push(p[i][0], p[i][1], p[i][2]); b.nor.push(n[0], n[1], n[2]); b.uv.push(uv[i][0], uv[i][1]); k = one ? c : c[i]; b.col.push(k[0], k[1], k[2]); if (b.n === 4) b.col.push(k[3]); }
      var ax = p[1][0] - p[0][0], ay = p[1][1] - p[0][1], az = p[1][2] - p[0][2], bx = p[2][0] - p[0][0], by = p[2][1] - p[0][1], bz = p[2][2] - p[0][2];
      if ((ay * bz - az * by) * n[0] + (az * bx - ax * bz) * n[1] + (ax * by - ay * bx) * n[2] >= 0) b.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
      else b.idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
    }
    // c: renk ya da (x, y, z) alan fonksiyon · skip: çizilmeyecek kutu yüzleri (0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z)
    function geo(kind, mat, g, c, skip) {
      var b = bin(kind, mat), o = b.pos.length / 3, A = g.attributes, i, k, n = A.position.count, fn = typeof c === 'function', q = fn ? null : C(c);
      for (i = 0; i < n; i++) {
        var x = A.position.getX(i), y = A.position.getY(i), z = A.position.getZ(i);
        k = fn ? c(x, y, z) : q;
        b.pos.push(x, y, z); b.nor.push(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)); b.uv.push(A.uv ? A.uv.getX(i) : 0, A.uv ? A.uv.getY(i) : 0); b.col.push(k[0], k[1], k[2]);
      }
      if (g.index) for (i = 0; i < g.index.count; i++) { if (skip && skip.indexOf(Math.floor(i / 6)) >= 0) continue; b.idx.push(g.index.getX(i) + o); } else for (i = 0; i < n; i++) b.idx.push(i + o);
      g.dispose();
    }
    function box(kind, mat, w, h, d, x, y, z, uv, c, skip) { var g = K.boxGeo(w, h, d, uv || 1); if (mat === 'wood') K.grainAlong(g, w, h, d); g.translate(x, y, z); geo(kind, mat, g, c, skip); }
    function hit(g) { geo('s', 'hit', g, [1, 1, 1]); }
    function hitBox(x0, x1, y0, y1, z0, z1) { var g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); hit(g); }
    function solid(x0, x1, z0, z1, y0, y1, roof) { K.props.push({ x0: x0, x1: x1, z0: z0, z1: z1, y0: y0, y1: y1, roof: !!roof }); }      // roof: mini haritada çizilmez

    // ---------- tünel ışığı: lambalar köşe rengine işlenir, ayrı ışık yoktur ----------
    function roofed(x, z) { for (var i = 0; i < roofs.length; i++) { var r = roofs[i]; if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) return true; } return false; }
    function lampLight(x, y, z) {
      var s = 0, i, l, d;
      for (i = 0; i < lamps.length; i++) { l = lamps[i]; d = (x - l[0]) * (x - l[0]) + (z - l[1]) * (z - l[1]) + (y - 2.9) * (y - 2.9); if (d < 110) s += 1 / (1 + d / 6.5) - 0.056; }
      s = Math.min(1.25, s);
      return [0.52 + s * 2.25, 0.53 + s * 1.62, 0.60 + s * 0.80];
    }
    function build(b, lit) {
      var i, v, n = b.pos.length / 3, w = b.n;
      if (lit && roofs.length) for (i = 0; i < n; i++) {
        if (b.pos[i * 3 + 1] > 3.3 || !roofed(b.pos[i * 3] + b.nor[i * 3] * 0.35, b.pos[i * 3 + 2] + b.nor[i * 3 + 2] * 0.35)) continue;
        v = lampLight(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]);
        b.col[i * w] *= v[0]; b.col[i * w + 1] *= v[1]; b.col[i * w + 2] *= v[2];
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, w));
      g.setIndex(n > 65000 ? new THREE.Uint32BufferAttribute(b.idx, 1) : new THREE.Uint16BufferAttribute(b.idx, 1));
      return g;
    }
    function finish() {
      for (var k in bins) {
        var b = bins[k]; if (!b.idx.length) continue;
        var m = new THREE.Mesh(build(b, b.kind !== 'f' && b.mat !== 'glow' && b.mat !== 'hit'), M[b.mat]);
        m.castShadow = b.kind === 's' || b.kind === 'u'; m.receiveShadow = b.kind !== 'f' && b.mat !== 'glow';
        if (b.kind !== 's') m.userData.noHit = true;
        if (b.mat === 'hit') m.visible = false;
        if (b.mat === 'pave') m.renderOrder = -3; if (b.mat === 'dirt') m.renderOrder = -2;
        K.worldRoot.add(m);
      }
      bins = {}; lamps = []; roofs = []; masses = [];
    }

    // ---------- odalar ----------
    function roomAt(x, z) {
      var best = null, a = Infinity, i, r;
      for (i = 0; i < K.ROOMS.length; i++) { r = K.ROOMS[i]; if (x >= r.x && x < r.x + r.w && z >= r.z && z < r.z + r.d && r.w * r.d < a) { a = r.w * r.d; best = r; } }
      return best;
    }
    function zoneAt(x, z) { var r = roomAt(x, z); return zoneOf(r && r.name); }

    // ---------- duvar dilinden ortak parçalar ----------
    function fv(y) { return y <= H ? y / H : 2 - y / H; }           // cephe dokusu saçaktan yukarı aynalanır, ek yeri belli olmaz
    // sıvalı kutu: kapı kemerleri ve alçak duvarlar
    function plaster(kind, x0, x1, y0, y1, z0, z1, c) {
      var b = bin(kind, 'facade'), lo = mul(c, y0 < 0.2 ? 0.82 : 0.97);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (n) {
        var p = n[0] ? [[n[0] > 0 ? x1 : x0, z0], [n[0] > 0 ? x1 : x0, z1]] : [[x0, n[1] > 0 ? z1 : z0], [x1, n[1] > 0 ? z1 : z0]], u0 = (n[0] ? z0 : x0) / FW, u1 = (n[0] ? z1 : x1) / FW, t = C(c);
        quad(b, [[p[0][0], y0, p[0][1]], [p[1][0], y0, p[1][1]], [p[1][0], y1, p[1][1]], [p[0][0], y1, p[0][1]]], [n[0], 0, n[1]], [[u0, fv(y0)], [u1, fv(y0)], [u1, fv(y1)], [u0, fv(y1)]], [lo, lo, t, t]);
      });
      [y0, y1].forEach(function (y, i) { quad(b, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, i ? 1 : -1, 0], [[x0 / FW, 0.5], [x1 / FW, 0.5], [x1 / FW, 0.5 + (z1 - z0) / H], [x0 / FW, 0.5 + (z1 - z0) / H]], C(c)); });
    }

    /* Kapı: axis 'x' duvar x boyunca uzanır (z = at), 'z' ise z boyunca (x = at). a..b bütün genişlik, o1..o2 açıklık.
       leaf1 / leaf2: 0 yok, 'shut' kapalı kanat, 1 ya da -1 o yöne açılmış kanat. Kanat boyu 1,85 */
    function gate(axis, at, a, b, o1, o2, leaf1, leaf2) {
      var TH = 0.62, L = 1.85, X = axis === 'x', mid = (o1 + o2) / 2, Z = ZONES[X ? zoneAt(mid, at + 1.5) : zoneAt(at - 1.5, mid)], wall = Z.wall[1], W2 = TH / 2 + 0.08;
      function slab(p, q, y0, y1, roof) {
        if (q - p < 0.02) return;
        if (X) { plaster('s', p, q, y0, y1, at - TH / 2, at + TH / 2, wall); solid(p, q, at - TH / 2, at + TH / 2, y0, y1, roof); }
        else { plaster('s', at - TH / 2, at + TH / 2, y0, y1, p, q, wall); solid(at - TH / 2, at + TH / 2, p, q, y0, y1, roof); }
      }
      function bar(kind, mat, p, q, y0, y1, half, c, uv) { if (X) box(kind, mat, q - p, y1 - y0, half * 2, (p + q) / 2, (y0 + y1) / 2, at, uv, c); else box(kind, mat, half * 2, y1 - y0, q - p, at, (y0 + y1) / 2, (p + q) / 2, uv, c); }
      function jamb(p, q, y0, y1) { if (X) hitBox(p, q, y0, y1, at - W2, at + W2); else hitBox(at - W2, at + W2, y0, y1, p, q); }
      slab(a, o1, 0, H); slab(o2, b, 0, H); slab(o1, o2, ARCH, H, true);
      // söve: üst üste taşlar, biri geniş biri dar
      [[o1, -1], [o2, 1]].forEach(function (e) {
        for (var i = 0, y = 0; i < 6; i++) {
          var h = ARCH / 6, w = i % 2 ? 0.30 : 0.44, p = e[1] < 0 ? e[0] - w : e[0], k = 0.92 + hash(at + i, e[0]) * 0.14;
          bar('u', 'flat', p, p + w, y + 0.008, y + h - 0.008, W2, mul(Z.trim, k)); y += h;
        }
        jamb(e[1] < 0 ? e[0] - 0.37 : e[0], e[1] < 0 ? e[0] : e[0] + 0.37, 0, ARCH);
      });
      // lento taşları ve ortadaki kilit taşı
      var n = 7, sw = (o2 - o1 + 0.88) / n, i;
      for (i = 0; i < n; i++) { var p0 = o1 - 0.44 + i * sw; bar('u', 'flat', p0 + 0.008, p0 + sw - 0.008, ARCH, ARCH + (i === 3 ? 0.50 : 0.36), i === 3 ? W2 + 0.04 : W2, mul(Z.trim, 0.92 + hash(i * 3 + at, o1) * 0.14)); }
      jamb(o1 - 0.44, o2 + 0.44, ARCH, ARCH + 0.36);
      // köşe dirsekleri: açıklığın üstünü yumuşatır, baş hizasının üstünde kalır
      [[o1, 1], [o2, -1]].forEach(function (e) {
        var s = new THREE.Shape(), r = 0.62; s.moveTo(0, 0); s.lineTo(r, 0); s.quadraticCurveTo(0.08, -0.08, 0, -r); s.lineTo(0, 0);
        var g = new THREE.ExtrudeGeometry(s, { depth: TH, bevelEnabled: false, curveSegments: 7 }); g.translate(0, 0, -TH / 2);
        if (X) { if (e[1] < 0) g.rotateY(Math.PI); g.translate(e[0], ARCH, at); } else { g.rotateY(e[1] > 0 ? -Math.PI / 2 : Math.PI / 2); g.translate(at, ARCH, e[0]); }
        geo('u', 'flat', g, mul(Z.trim, 0.94));
      });
      bar('d', 'flat', a, b, H - 0.05, H + 0.10, TH / 2 + 0.1, Z.trim);
      // kanatlar: tahta, kuşak, demir menteşe
      [[leaf1, o1, 1], [leaf2, o2, -1]].forEach(function (q) {
        var v = q[0], h = q[1], s = q[2], t = 0.12, x0, x1, z0, z1, top = ARCH - 0.08, c = mul(Z.accent[1], 1.05);
        if (!v) return;
        if (v === 'shut') { x0 = Math.min(h, h + s * L); x1 = Math.max(h, h + s * L); z0 = at - t / 2; z1 = at + t / 2; }
        else { x0 = Math.min(h, h + s * t); x1 = Math.max(h, h + s * t); z0 = Math.min(at, at + v * L); z1 = Math.max(at, at + v * L); }
        if (!X) { var e = x0, f = x1; x0 = z0; x1 = z1; z0 = e; z1 = f; }
        var w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, wide = w > d;
        box('s', 'wood', w, top, d, cx, top / 2, cz, 1, c);
        [0.32, 1.5, 2.62].forEach(function (y) { box('d', 'wood', w + (wide ? -0.06 : 0.09), 0.2, d + (wide ? 0.09 : -0.06), cx, y, cz, 1.7, mul(c, 0.72)); });
        [0.32, 2.62].forEach(function (y) {
          box('d', 'flat', w + (wide ? -0.5 : 0.12), 0.07, d + (wide ? 0.12 : -0.5), cx, y, cz, 1, 0x3a352f);
          for (var k = 0; k < 4; k++) { var r = -0.6 + k * 0.4; box('d', 'flat', wide ? 0.05 : w + 0.15, 0.05, wide ? d + 0.15 : 0.05, cx + (wide ? r : 0), y, cz + (wide ? 0 : r), 1, 0x57504a); }
        });
        solid(x0, x1, z0, z1, 0, top);
      });
    }

    // tünel tavanı: tahta kaplama, kalın kirişler, duvarda taş konsollar, kafesli lambalar
    function roof(x, z, w, d, L) {
      var y = 3.25, t = 0.3, along = w >= d, n = Math.max(2, Math.floor((along ? w : d) / 2.7)), i, j, b = bin('d', 'wood'), nx = Math.ceil(w / 1.3), nz = Math.ceil(d / 1.3), dark = C(0xa08868);
      roofs.push([x, x + w, z, z + d]);
      box('s', 'flat', w + 0.3, t, d + 0.3, x + w / 2, y + t / 2 + 0.01, z + d / 2, 0.5, 0xbfa781);
      for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) {
        var x0 = x + i * w / nx, x1 = x + (i + 1) * w / nx, z0 = z + j * d / nz, z1 = z + (j + 1) * d / nz;
        quad(b, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, -1, 0], (along ? [[z0, x0], [z0, x1], [z1, x1], [z1, x0]] : [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]).map(function (q) { return [q[0] * 0.7, q[1] * 0.7]; }), dark);
      }
      solid(x - 0.15, x + w + 0.15, z - 0.15, z + d + 0.15, y, y + t, true);
      for (i = 0; i < n; i++) {
        var p = (along ? x : z) + (i + 0.5) * (along ? w : d) / n, len = along ? d : w, s = Math.ceil(len / 1.4), base = along ? z : x;
        for (j = 0; j < s; j++) { var c = base + (j + 0.5) * len / s; box('d', 'wood', along ? 0.26 : len / s, 0.24, along ? len / s : 0.26, along ? p : c, y - 0.12, along ? c : p, 1.3, 0x8f7858); }
        [base + 0.36, base + len - 0.36].forEach(function (c) { if (walkable && K.GW && !walkable(Math.floor(along ? p : c), Math.floor(along ? c : p))) return; box('d', 'flat', along ? 0.34 : 0.3, 0.2, along ? 0.3 : 0.34, along ? p : c, y - 0.33, along ? c : p, 1, 0xb09a74); });
      }
      (L || []).forEach(function (l) {
        lamps.push(l);
        box('d', 'flat', 0.34, 0.06, 0.34, l[0], y - 0.27, l[1], 1, 0x3b3833); box('d', 'glow', 0.17, 0.2, 0.17, l[0], y - 0.40, l[1]);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { box('d', 'flat', 0.022, 0.24, 0.022, l[0] + q[0] * 0.13, y - 0.41, l[1] + q[1] * 0.13, 1, 0x2d2a26); });
        box('d', 'flat', 0.3, 0.025, 0.3, l[0], y - 0.53, l[1], 1, 0x2d2a26);
      });
    }

    // araba: x,z,w,d taban kutusu (w uzunluk), önü batıya bakar. Kaput siper olur, kabin daha yüksek
    function car(x, z, w, d, color) {
      var cz = z + d / 2, f = w / 4.2, R = 0.43, xf = w * 0.2, xr = w * 0.8, dusty = function (px, y) { return mix(color, 0xc9ae80, Math.max(0.10, Math.min(0.72, 0.86 - y))); };
      function ext(s, depth, bevel, c) { var g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 10 }); g.translate(x, 0, cz - depth / 2 + bevel); geo('u', 'steel', g, c); g = new THREE.ExtrudeGeometry(s, { depth: depth, bevelEnabled: false, curveSegments: 2 }); g.translate(x, 0, cz - depth / 2); hit(g); }
      var s = new THREE.Shape();
      s.moveTo(0.05, 0.30); s.lineTo(0, 0.44); s.lineTo(0.02, 0.70); s.quadraticCurveTo(0.05, 0.82, 0.22, 0.85); s.lineTo(w * 0.29, 0.94); s.lineTo(w * 0.80, 0.97); s.lineTo(w - 0.14, 0.92); s.quadraticCurveTo(w, 0.90, w, 0.72); s.lineTo(w - 0.02, 0.42); s.lineTo(w - 0.08, 0.32);
      s.lineTo(xr + R, 0.32); s.absarc(xr, 0.34, R, 0, Math.PI, false); s.lineTo(xf + R, 0.30); s.absarc(xf, 0.34, R, 0, Math.PI, false); s.lineTo(0.05, 0.30);
      ext(s, d, 0.05, dusty);
      s = new THREE.Shape(); s.moveTo(w * 0.285, 0.93); s.lineTo(w * 0.40, 1.44); s.quadraticCurveTo(w * 0.42, 1.52, w * 0.47, 1.53); s.lineTo(w * 0.70, 1.52); s.quadraticCurveTo(w * 0.74, 1.51, w * 0.76, 1.44); s.lineTo(w * 0.83, 0.95); s.lineTo(w * 0.285, 0.93);
      ext(s, d * 0.86, 0.06, function (px, y) { return mix(color, 0xc9ae80, y > 1.5 ? 0.34 : 0.12); });
      // camlar: kabinin yüzeyinden bir parmak dışarıda
      var b = bin('d', 'steel'), hz = d * 0.43 + 0.004, g0 = C(0x1f2a2e), g1 = C(0x55656a), zero = [[0, 0], [1, 0], [1, 1], [0, 1]];
      [1, -1].forEach(function (k) {
        [[0.345, 0.525, 0.43, 0.525], [0.555, 0.775, 0.555, 0.735]].forEach(function (q) { quad(b, [[x + w * q[0], 1.0, cz + k * hz], [x + w * q[1], 1.0, cz + k * hz], [x + w * q[3], 1.42, cz + k * hz], [x + w * q[2], 1.42, cz + k * hz]], [0, 0, k], zero, [g0, g0, g1, g1]); });
        [0.335, 0.54, 0.775].forEach(function (q) { box('d', 'steel', 0.014, 0.44, 0.012, x + w * q, 0.71, cz + k * (d / 2 + 0.001), 1, mul(color, 0.35)); });
        box('d', 'steel', w * 0.60, 0.03, 0.03, x + w * 0.5, 0.80, cz + k * (d / 2 + 0.008), 1, 0x9c9a92);
        [0.49, 0.72].forEach(function (q) { box('d', 'steel', 0.15, 0.03, 0.035, x + w * q, 0.88, cz + k * (d / 2 + 0.012), 1, 0xb9b6ac); });
        box('d', 'steel', 0.10, 0.11, 0.17, x + w * 0.335, 1.03, cz + k * (d * 0.43 + 0.12), 1, 0x2a2a2a);
        [xf, xr].forEach(function (p) {
          var y = 0.34, zc = cz + k * (d / 2 - 0.13), g = new THREE.CylinderGeometry(0.34, 0.34, 0.21, 20); h = new THREE.CylinderGeometry(0.34, 0.34, 0.21, 8); h.rotateX(Math.PI / 2); h.translate(x + p, y, zc); hit(h); g.rotateX(Math.PI / 2); g.translate(x + p, y, zc); geo('u', 'steel', g, function (a, h) { return mix(0x24211e, 0x7c6a4e, h < 0.1 ? 0.6 : 0.16); });
          g = new THREE.CylinderGeometry(0.205, 0.205, 0.22, 16); g.rotateX(Math.PI / 2); g.translate(x + p, y, zc + k * 0.004); geo('d', 'steel', g, 0x8e8a80);
          g = new THREE.CylinderGeometry(0.075, 0.09, 0.25, 12); g.rotateX(Math.PI / 2); g.translate(x + p, y, zc + k * 0.008); geo('d', 'steel', g, 0x57534c);
          for (var i = 0; i < 6; i++) box('d', 'steel', 0.035, 0.035, 0.225, x + p + Math.cos(i * 1.047) * 0.145, y + Math.sin(i * 1.047) * 0.145, zc + k * 0.006, 1, 0x3b3935);
        });
        var h = new THREE.CylinderGeometry(0.105, 0.105, 0.05, 14); h.rotateZ(Math.PI / 2); h.translate(x + 0.005, 0.63, cz + k * d * 0.34); geo('d', 'steel', h, 0xe6e2d2);
        box('d', 'steel', 0.04, 0.13, 0.24, x + w - 0.012, 0.70, cz + k * d * 0.37, 1, 0x8c2a20);
      });
      [[0.292, 0.398, 1], [0.826, 0.762, -1]].forEach(function (q) {     // ön ve arka cam
        var k = q[2], x0 = x + w * q[0] - k * 0.012, x1 = x + w * q[1] - k * 0.012, zz = d * 0.355;
        quad(b, [[x0 + (x1 - x0) * 0.12, 1.0, cz - zz], [x0 + (x1 - x0) * 0.12, 1.0, cz + zz], [x1, 1.43, cz + zz * 0.94], [x1, 1.43, cz - zz * 0.94]], [-k * 0.77, 0.63, 0], zero, [g0, g0, g1, g1]);
      });
      box('d', 'steel', 0.03, 0.15, d * 0.46, x + 0.004, 0.62, cz, 1, 0x35332f);
      for (var i = 0; i < 4; i++) box('d', 'steel', 0.035, 0.014, d * 0.45, x + 0.001, 0.57 + i * 0.035, cz, 1, 0xa7a49a);
      [[0.0, 1], [w, -1]].forEach(function (q) { box('d', 'steel', 0.12, 0.13, d * 0.97, x + q[0], 0.41, cz, 1, 0x9a978d); box('d', 'steel', 0.02, 0.11, 0.42, x + q[0] - q[1] * 0.066, 0.42, cz, 1, 0xd9d2bd); });
      box('d', 'steel', w * 0.9, 0.12, d * 0.8, x + w / 2, 0.29, cz, 1, 0x1c1a18);
      solid(x, x + w, z, z + d, 0, 0.97); solid(x + w * 0.29, x + w * 0.81, z + 0.1, z + d - 0.1, 0.97, 1.55);
    }

    // kum torbası yığını: yastık biçimli çuvallar, tuğla gibi şaşırtmalı
    function sandbags(x, z, w, d) {
      var rows = 4, h = 0.9 / rows, along = w > d, len = along ? w : d, dep = along ? d : w, n = Math.max(1, Math.round(len / 0.6)), r, i, R = dice(x * 3 + z);
      for (r = 0; r < rows; r++) for (i = 0; i < n - (r % 2); i++) {
        var p = (i + 0.5 + (r % 2) / 2) * len / n, g = new THREE.SphereGeometry(1, 12, 8), v = g.attributes.position, k, q = [0, 0, 0], j;
        for (k = 0; k < v.count; k++) {
          q = [v.getX(k), v.getY(k), v.getZ(k)]; for (j = 0; j < 3; j++) q[j] = (q[j] < 0 ? -1 : 1) * Math.pow(Math.abs(q[j]), j === 1 ? 0.75 : 0.5);
          var sag = 1 - 0.13 * q[0] * q[0]; v.setXYZ(k, q[0] * len / n * 0.52, q[1] * h * 0.60 * sag, q[2] * dep * 0.49 * sag);
        }
        g.computeVertexNormals(); g.rotateY((R() - 0.5) * 0.12 + (along ? 0 : Math.PI / 2)); g.rotateZ((R() - 0.5) * 0.05);
        g.translate(along ? x + p : x + w / 2, h * (r + 0.5), along ? z + d / 2 : z + p);
        geo('u', 'bag', g, mul([2.1, 2.0, 1.85], 0.84 + R() * 0.26));
      }
      for (r = 0; r < rows; r++) { var e = (r % 2) / 2 * len / n, m = dep * 0.04; if (along) hitBox(x + e, x + w - e, h * r, h * (r + 1), z + m, z + d - m); else hitBox(x + m, x + w - m, h * r, h * (r + 1), z + e, z + d - e); }
      solid(x, x + w, z, z + d, 0, 0.9);
    }

    // duvardaki emaye tabela: harf ve yön oku. nx,nz duvarın baktığı yön; dir -1 sol, 1 sağ, 0 düz
    function sign(ch, x, y, z, nx, nz, dir, size) {
      var s = (size || 1.5) * 0.62, w = dir ? s * 2 : s, mat = new THREE.MeshLambertMaterial({ map: K.signTexture(ch, dir || 0) });
      mat.userData.ownMap = true;
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, s), mat);
      m.position.set(x + nx * 0.075, y, z + nz * 0.075); m.rotation.y = Math.atan2(nx, nz); m.receiveShadow = true; m.userData.noHit = true;
      box('d', 'flat', nx ? 0.06 : w + 0.05, s + 0.05, nx ? w + 0.05 : 0.06, x + nx * 0.035, y, z + nz * 0.035, 1, 0x4a3b2a);
      K.worldRoot.add(m);
    }
    // yerdeki yazı: harfler uzamasın diye dikdörtgen
    function groundText(txt, w, x, z, rot) {
      var mat = new THREE.MeshLambertMaterial({ map: K.labelTexture(txt), transparent: true, depthWrite: false });
      mat.userData.ownMap = true;
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), mat);
      m.rotation.x = -Math.PI / 2; m.rotation.z = rot || 0; m.position.set(x, 0.021, z); m.receiveShadow = true; m.userData.noHit = true;
      K.worldRoot.add(m);
    }
    // bomba bölgesi: yere sürülmüş, aşınmış boya; tam kurulabilen yer kadar
    function site(s, ch) {
      var mat = new THREE.MeshLambertMaterial({ map: K.sitePaintTexture(ch, s.w, s.d), transparent: true, opacity: 0.86, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
      mat.userData.ownMap = true;
      var m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.d), mat);
      m.rotation.x = -Math.PI / 2; m.position.set(s.x + s.w / 2, 0.014, s.z + s.d / 2); m.receiveShadow = true; m.userData.noHit = true; m.renderOrder = -1;
      K.worldRoot.add(m);
    }

    // ================= duvarlar kurulduktan sonra =================
    // yürünen yerle duvarın birleştiği kenarlar: x,z başlangıç, d yönü, n içeri bakan yön
    function edges() {
      var out = [], i, j, s, j0, i0;
      function side(p, q) { return p === q ? 0 : p ? -1 : 1; }
      for (i = K.GX; i <= K.GX + K.GW; i++) for (j = K.GZ; j < K.GZ + K.GD; j++) {
        s = side(walkable(i - 1, j), walkable(i, j)); if (!s) continue;
        j0 = j; while (j + 1 < K.GZ + K.GD && side(walkable(i - 1, j + 1), walkable(i, j + 1)) === s) j++;
        out.push({ x: i, z: j0, len: j + 1 - j0, dx: 0, dz: 1, nx: s, nz: 0 });
      }
      for (j = K.GZ; j <= K.GZ + K.GD; j++) for (i = K.GX; i < K.GX + K.GW; i++) {
        s = side(walkable(i, j - 1), walkable(i, j)); if (!s) continue;
        i0 = i; while (i + 1 < K.GX + K.GW && side(walkable(i + 1, j - 1), walkable(i + 1, j)) === s) i++;
        out.push({ x: i0, z: j, len: i + 1 - i0, dx: 1, dz: 0, nx: 0, nz: s });
      }
      return out;
    }
    // kenarın u metresindeki hücre; in 0,1,2… yürünen tarafa, -1,-2… binanın içine doğru
    function cell(e, u, i) { return e.dx ? [e.x + u, e.nz > 0 ? e.z + i : e.z - 1 - i] : [e.nx > 0 ? e.x + i : e.x - 1 - i, e.z + u]; }
    function walk(e, u, i) { var c = cell(e, u, i); return walkable(c[0], c[1]); }
    function corner(e, u) { return walk(e, u, 0) ? (walk(e, u, -1) ? 1 : 0) : -1; }          // 1 dışa dönen köşe, -1 içe dönen köşe
    function pt(e, u, out, y) { return [e.x + e.dx * u + e.nx * out, y, e.z + e.dz * u + e.nz * out]; }
    function eu(e, u) { return (e.dx ? e.x + u : e.z + u) / FW; }

    // kenar boyunca kutu: u ortası, out duvar yüzünden uzaklık
    function on(f, mat, u, w, y, h, t, out, c, uv, kind) {
      var e = f.e, p = pt(e, u, f.face + out + t / 2, y), skip = [e.nx > 0 ? 1 : e.nx < 0 ? 0 : e.nz > 0 ? 5 : 4];      // duvara dayanan yüz çizilmez
      if (h > 0.3 && w < 0.07) skip.push(2, 3); else if (w > 0.3 && h < 0.05) skip.push(e.dx ? 0 : 4, e.dx ? 1 : 5);
      box(kind || f.kind, mat, e.dx ? w : t, h, e.dx ? t : w, p[0], p[1], p[2], uv || 1, c, skip);
    }
    function stick(f, mat, g, u, y, out, c, kind) { var p = pt(f.e, u, f.face + out, y); g.rotateY(Math.atan2(f.e.nx, f.e.nz)); g.translate(p[0], p[1], p[2]); geo(kind || f.kind, mat, g, c); }
    function plate(f, u, w, y, h, out, lo, hi) {    // düz yüzey, altı lo üstü hi renk
      var e = f.e, o = f.face + out; quad(bin(f.kind, 'flat'), [pt(e, u - w / 2, o, y - h / 2), pt(e, u + w / 2, o, y - h / 2), pt(e, u + w / 2, o, y + h / 2), pt(e, u - w / 2, o, y + h / 2)], [e.nx, 0, e.nz], [[0, 0], [w, 0], [w, h], [0, h]], [C(lo), C(lo), C(hi), C(hi)]);
    }

    // pencere: how 'bars' demir parmaklık, 'open' açık kepenk, 'shut' kapalı kepenk, '' yalın
    function windowOn(f, u, y, w, h, how, Z, accent) {
      var tr = mul(Z.trim, 0.98), i, s;
      if (f.kind === 'f') {
        plate(f, u, w + 0.22, y, h + 0.24, 0.02, tr, tr); if (how !== 'shut') { plate(f, u, w, y, h, 0.03, 0x3c352c, 0x171412); plate(f, u, 0.05, y, h, 0.035, 0x8a7050, 0x8a7050); }
        if (how) [-1, 1].forEach(function (k) { plate(f, how === 'open' ? u + k * (w * 0.75 + 0.12) : u + k * w / 4, w / 2 - 0.02, y, h, 0.04, mul(accent, 0.9), accent); });
        return;
      }
      plate(f, u, w, y, h, 0.012, 0x3c352c, 0x171412);
      [-1, 1].forEach(function (k) { on(f, 'flat', u + k * (w / 2 + 0.05), 0.1, y, h + 0.02, 0.055, 0, tr); });
      on(f, 'flat', u, w + 0.34, y + h / 2 + 0.07, 0.14, 0.075, 0, tr); on(f, 'flat', u, w + 0.30, y - h / 2 - 0.045, 0.09, 0.15, 0, mul(tr, 0.95));
      if (how !== 'shut') { on(f, 'wood', u, 0.045, y, h, 0.025, 0.012, 0x7a5c3c); on(f, 'wood', u, w, y + h * 0.16, 0.045, 0.025, 0.012, 0x7a5c3c); }
      if (how === 'bars') {
        s = Math.max(3, Math.round(w / 0.2)); for (i = 1; i < s; i++) on(f, 'flat', u - w / 2 + i * w / s, 0.02, y, h, 0.02, 0.055, 0x3a342e);
        [-0.3, 0.3].forEach(function (k) { on(f, 'flat', u, w + 0.08, y + k * h, 0.03, 0.016, 0.06, 0x3a342e); });
      }
      if (how === 'open' || how === 'shut') [-1, 1].forEach(function (k) {
        var pw = w / 2 - 0.01, pu = how === 'open' ? u + k * (w / 2 + 0.11 + pw / 2) : u + k * (pw / 2 + 0.005), po = how === 'open' ? 0.012 : 0.02;
        on(f, 'wood', pu, pw, y, h, 0.035, po, accent, 1.6);
        [-0.34, 0.34].forEach(function (q) { on(f, 'wood', pu, pw - 0.05, y + q * h, 0.08, 0.025, po + 0.035, mul(accent, 0.72), 2); });
      });
    }
    // kapalı ev kapısı; yalnız süs, duvarın yüzeyinde kalır
    function doorOn(f, u, Z, accent) {
      var tr = mul(Z.trim, 0.96), h = 2.12, w = 1.04;
      on(f, 'wood', u, w, h / 2, h, 0.03, 0.004, accent, 1.2);
      [-1, 1].forEach(function (k) { on(f, 'flat', u + k * (w / 2 + 0.09), 0.18, h / 2, h, 0.085, 0, tr); });
      on(f, 'flat', u, w + 0.52, h + 0.1, 0.2, 0.11, 0, tr);
      [0.34, 1.12, 1.88].forEach(function (y) { on(f, 'wood', u, w - 0.06, y, 0.13, 0.025, 0.034, mul(accent, 0.7), 2); });
      on(f, 'flat', u + 0.36, 0.05, 1.05, 0.16, 0.05, 0.034, 0x3a342e);
      on(f, 'flat', u, w + 0.36, 0.03, 0.06, 0.2, 0, mul(tr, 0.86));
    }
    // dükkân kepengi: oluklu sac, üstünde sarma kutusu
    function rollerOn(f, u, w, Z, tone) {
      var h = 2.35, n = 15, i, tr = mul(Z.trim, 0.94);
      for (i = 0; i < n; i++) on(f, 'steel', u, w, (i + 0.5) * h / n, h / n - 0.012, 0.035 + (i % 2) * 0.014, 0.002, mul(tone, i ? 0.95 + (i % 3) * 0.04 : 0.7));
      plate(f, u, w, h / 2, h, 0.003, 0x2a251f, 0x2a251f);
      on(f, 'steel', u, w + 0.22, h + 0.15, 0.3, 0.15, 0, mul(tone, 0.82));
      [-1, 1].forEach(function (k) { on(f, 'flat', u + k * (w / 2 + 0.07), 0.14, h / 2, h, 0.09, 0, tr); });
    }
    // çizgili tente
    function awningOn(f, u, w, y, c1, c2) {
      var n = Math.round(w / 0.42), e = f.e, b = bin('u', 'cloth'), i, uv = [[0, 0], [0.4, 0], [0.4, 1], [0, 1]], drop = 0.42, deep = 1.05, o = f.face;
      for (i = 0; i < n; i++) {
        var a = u - w / 2 + i * w / n, q = a + w / n, c = C(i % 2 ? c2 : c1), sl = [e.nx * 0.37, 0.93, e.nz * 0.37];
        quad(b, [pt(e, a, o + deep, y - drop), pt(e, q, o + deep, y - drop), pt(e, q, o, y), pt(e, a, o, y)], sl, uv, c);
        quad(b, [pt(e, a, o + deep, y - drop - 0.17), pt(e, q, o + deep, y - drop - 0.17), pt(e, q, o + deep, y - drop), pt(e, a, o + deep, y - drop)], [e.nx, 0, e.nz], uv, mul(c, 0.9));
      }
      [-1, 1].forEach(function (k) {
        var A = pt(e, u + k * (w / 2 - 0.06), o, y - 0.62), B = pt(e, u + k * (w / 2 - 0.06), o + deep - 0.03, y - drop - 0.03);
        rod(A, B, 0.016, 0x4a433a, 'd');
      });
    }
    function rod(A, B, r, c, kind) {
      var a = new THREE.Vector3(A[0], A[1], A[2]), v = new THREE.Vector3(B[0], B[1], B[2]).sub(a), g = new THREE.CylinderGeometry(r, r, v.length(), 5, 1, true);
      g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()))); a.addScaledVector(v, 0.5); g.translate(a.x, a.y, a.z); geo(kind, 'flat', g, c);
    }
    // kör kemer: duvara gömülü gibi duran niş
    function nicheOn(f, u, w, h, Z, wall) {
      function arch(s, a, top) { s.moveTo(-a, 0); s.lineTo(-a, top - a); s.quadraticCurveTo(-a, top - a * 0.2, 0, top); s.quadraticCurveTo(a, top - a * 0.2, a, top - a); s.lineTo(a, 0); }
      var s = new THREE.Shape(); arch(s, w / 2, h); s.lineTo(-w / 2, 0);
      stick(f, 'flat', new THREE.ShapeGeometry(s, 8), u, 0.36, 0.02, function (x, y) { var q = 0.62 + 0.12 * Math.min(1, y / h); return [wall[0] * q * 1.06, wall[1] * q * 0.98, wall[2] * q * 0.84]; });
      var o = new THREE.Shape(); arch(o, w / 2 + 0.17, h + 0.19); o.lineTo(w / 2, 0); o.lineTo(w / 2, h - w / 2); o.quadraticCurveTo(w / 2, h - w * 0.1, 0, h); o.quadraticCurveTo(-w / 2, h - w * 0.1, -w / 2, h - w / 2); o.lineTo(-w / 2, 0); o.lineTo(-w / 2 - 0.17, 0);
      stick(f, 'flat', new THREE.ExtrudeGeometry(o, { depth: 0.07, bevelEnabled: false, curveSegments: 8 }), u, 0.36, 0, mul(Z.trim, 0.97));
      on(f, 'flat', u, w + 0.4, 0.33, 0.1, 0.12, 0, mul(Z.trim, 0.92));
    }
    function pipeOn(f, u, y0, y1, c) {
      var g = new THREE.CylinderGeometry(0.045, 0.045, y1 - y0, 7, 1, true); stick(f, 'steel', g, u, (y0 + y1) / 2, 0.075, c);
      for (var y = y0 + 0.4; y < y1; y += 1.35) on(f, 'steel', u, 0.15, y, 0.045, 0.125, 0, mul(c, 0.75));
      on(f, 'steel', u, 0.10, y0 + 0.02, 0.10, 0.17, 0.02, mul(c, 0.9));
    }

    // kenarları 7-14 metrelik binalara böler
    function makeLots() {
      var L = [];
      edges().forEach(function (e) {
        function zone(u) { var c = cell(e, u, 0); return zoneAt(c[0] + 0.5, c[1] + 0.5); }
        function dark(u) { var c = cell(e, u, 0); return roofed(c[0] + 0.5, c[1] + 0.5); }
        for (var a = 0, i = 1, z = zone(0), k = dark(0); i <= e.len; i++) {
          if (i < e.len && zone(i) === z && dark(i) === k) continue;
          var n = k ? 1 : Math.max(1, Math.round((i - a) / 10)), cut = a, j;
          for (j = 1; j <= n; j++) {
            var to = j === n ? i : a + Math.round((i - a) * j / n + (hash(e.x + j * 5, e.z) - 0.5) * 3);
            L.push({ e: e, a: cut, b: to, zone: z, roofed: k }); cut = to;
          }
          if (i < e.len) { a = i; z = zone(i); k = dark(i); }
        }
      });
      L.forEach(function (l, i) {
        var e = l.e, r = l.r = dice(e.x * 13 + e.z * 7 + l.a * 3 + e.nx * 31 + e.nz * 57), u, k, deep = 9, Z = l.Z = ZONES[l.zone];
        for (u = l.a; u < l.b; u++) { for (k = 1; k <= 9 && !walk(e, u, -k); k++); deep = Math.min(deep, k - 1); }
        l.id = i; l.face = T / 2; l.kind = 'd';
        l.c0 = l.a === 0 ? corner(e, -1) : 0; l.c1 = l.b === e.len ? corner(e, e.len) : 0;
        l.u0 = l.a - (l.c0 > 0 ? T / 2 : 0); l.u1 = l.b + (l.c1 > 0 ? T / 2 : 0);
        l.wall = mul(Z.wall[Math.floor(r() * 3)], 0.95 + r() * 0.1); l.accent = Z.accent[r() < 0.62 ? 0 : 1];
        l.stone = l.zone === 'u' || (l.zone !== 't' && r() < 0.2); l.dado = Z.dado && r() < 0.55 && !l.stone; l.off = l.stone ? 0 : r();
        if (l.stone && l.zone !== 'u') l.wall = mix(l.wall, 0xd8c8a8, 0.62);
        var len = l.b - l.a, q = r();
        l.up = !l.roofed && deep >= 3 && len >= 4 ? (q < 0.26 ? 3.0 : q < 0.46 ? 2.3 : 0) : 0;
        l.par = l.roofed ? 0 : l.up ? 0.35 : [0.12, 0.45, 0.8, 0.28][Math.floor(r() * 4)];
        l.deep = Math.min(6, deep - 0.35); l.cope = Math.floor(r() * 3);
      });
      return L;
    }

    // duvar yüzü: dibi ve iç köşesi koyulaşır, alt bandı boyalı olabilir
    function wallFace(l) {
      var e = l.e, b = bin('u', l.stone ? 'blocks' : 'facade'), cols = [l.u0], u, i, j, band = l.dado ? 1.15 : 0.9, rows = [[0, 0.3], [0.3, band], [band, l.roofed ? 2.2 : H]], len = l.u1 - l.u0;
      if (l.roofed) rows.push([2.2, H]);
      if (l.c0 < 0 && len > 2) cols.push(l.a + T / 2, l.a + 0.65, l.a + 1.4);
      for (u = l.roofed ? 1.2 : 4; u < len - 1.5; u += l.roofed ? 1.2 : 4) if (l.u0 + u > cols[cols.length - 1] + 0.4) cols.push(l.u0 + u);
      if (l.c1 < 0 && len > 3.4) { while (cols[cols.length - 1] > l.b - 1.5) cols.pop(); cols.push(l.b - 1.4, l.b - 0.65, l.b - T / 2); }
      cols.push(l.u1);
      function ao(u, y) {
        var k = 1, d;
        if (l.c0 < 0) { d = u - l.a - T / 2; k *= 1 - 0.26 * Math.max(0, 1 - Math.max(0, d) / 1.2); }
        if (l.c1 < 0) { d = l.b - T / 2 - u; k *= 1 - 0.26 * Math.max(0, 1 - Math.max(0, d) / 1.2); }
        return k * (y < 0.05 ? 0.78 : y < 0.4 ? 0.93 : 1);
      }
      for (i = 0; i + 1 < cols.length; i++) for (j = 0; j < rows.length; j++) {
        var p = cols[i], q = cols[i + 1], y0 = rows[j][0], y1 = rows[j][1], c = j < 2 && l.dado ? mix(ZONES[l.zone].dado, l.wall, 0.16) : l.wall;
        quad(b, [pt(e, p, T / 2, y0), pt(e, q, T / 2, y0), pt(e, q, T / 2, y1), pt(e, p, T / 2, y1)], [e.nx, 0, e.nz], [[eu(e, p) + l.off, y0 / H], [eu(e, q) + l.off, y0 / H], [eu(e, q) + l.off, y1 / H], [eu(e, p) + l.off, y1 / H]], [mul(c, ao(p, y0)), mul(c, ao(q, y0)), mul(c, ao(q, y1)), mul(c, ao(p, y1))]);
      }
      if (l.dado) on(l, 'flat', (l.u0 + l.u1) / 2, len, band + 0.02, 0.045, 0.012, 0, mul(ZONES[l.zone].dado, 0.62));
      if (l.a > 0 && !l.roofed) {
        if (hash(l.id, 31) < 0.55) for (i = 0; i < 11; i++) on(l, 'flat', l.a, i % 2 ? 0.34 : 0.52, (i + 0.5) * H / 11, H / 11 - 0.018, 0.055, 0, mul(l.Z.trim, 0.90 + hash(l.id, i) * 0.13));
        else on(l, 'flat', l.a, 0.36, H / 2, H, 0.09, 0, mul(l.wall, 0.97));
      }
    }
    // saçaktan yukarısı: korkuluk duvarı ya da üst kat
    function crown(l) {
      var e = l.e, top = H + (l.up || l.par), mat = l.stone ? 'blocks' : 'facade', b = bin('u', mat), c = l.wall, len = l.u1 - l.u0, mid = (l.u0 + l.u1) / 2, back = l.up ? -l.deep : -T / 2, v1 = fv(top), i;
      var s0 = l.u0 + (l.c0 > 0 ? 0.03 : 0.004), s1 = l.u1 - (l.c1 > 0 ? 0.03 : 0.004), lift = (l.id % 7) * 0.004;
      function wall(p0, o0, p1, o1, n, y0) { var w = Math.abs(p1 - p0) + Math.abs(o1 - o0), k = eu(e, p0) + l.off; quad(b, [pt(e, p0, o0, y0), pt(e, p1, o1, y0), pt(e, p1, o1, top), pt(e, p0, o0, top)], n, [[k, fv(y0)], [k + w / FW, fv(y0)], [k + w / FW, v1], [k, v1]], c); }
      wall(l.u0, T / 2, l.u1, T / 2, [e.nx, 0, e.nz], H); wall(s0, back, s1, back, [-e.nx, 0, -e.nz], l.up ? H : 0.001);
      wall(s0, back, s0, T / 2, [-e.dx, 0, -e.dz], l.up ? H - 0.4 : H - 0.4); wall(s1, back, s1, T / 2, [e.dx, 0, e.dz], H - 0.4);
      quad(b, [pt(e, l.u0, back, top + lift), pt(e, l.u1, back, top + lift), pt(e, l.u1, T / 2, top + lift), pt(e, l.u0, T / 2, top + lift)], [0, 1, 0], [[0, 0.5], [len / FW, 0.5], [len / FW, 0.9], [0, 0.9]], mul(c, 1.02));
      if (l.up) mass(pt(e, l.u0, back, 0), pt(e, l.u1, T / 2, 0), top);
      if (l.roofed) return;
      // saçak
      var tr = mul(l.Z.trim, 0.96 + (l.id % 3) * 0.03), over = l.cope === 2 ? 0.05 : 0.11, ends = (l.c0 > 0 ? over : 0) + (l.c1 > 0 ? over : 0), cu = mid + ((l.c1 > 0 ? over : 0) - (l.c0 > 0 ? over : 0)) / 2;
      on({ e: e, face: -T / 2, kind: 'u' }, 'flat', cu, len + ends, top + 0.03 + lift, l.cope === 2 ? 0.10 : 0.13, T + over, 0, tr);
      if (l.cope === 1) for (i = 0; i < Math.floor(len / 0.62); i++) on(l, 'flat', l.u0 + 0.31 + i * (len / Math.floor(len / 0.62)), 0.15, top - 0.11, 0.13, 0.09, 0, tr);
      if (l.up) {                                   // kat silmesi, üst kat pencereleri, damdaki depo
        on(l, 'flat', mid, len, H + 0.02, 0.12, 0.06, 0, tr);
        var n = Math.max(1, Math.floor(len / 2.9)), how = l.r() < 0.55 ? 'open' : '', y = H + l.up * 0.5;
        for (i = 0; i < n; i++) windowOn(l, l.u0 + (i + 0.5) * len / n, y, 0.82, 1.18, how && hash(l.id, i) < 0.3 ? 'shut' : how, l.Z, l.accent);
        if (l.r() < 0.5) roofTank(pt(e, mid + (l.r() - 0.5) * len * 0.5, -l.deep * 0.5, top), l.r);
        if (l.r() < 0.45) antenna(pt(e, mid + (l.r() - 0.5) * len * 0.6, -l.deep * 0.35, top), l.r);
      }
    }
    function roofTank(p, r, kind) {
      kind = kind || 'u'; var g, k; [-0.4, 0.4].forEach(function (a) { [-0.4, 0.4].forEach(function (b) { box(kind, 'flat', 0.06, 0.6, 0.06, p[0] + a, p[1] + 0.3, p[2] + b, 1, 0x6a5b48); }); });
      g = new THREE.CylinderGeometry(0.56, 0.56, 1.05, 14); g.translate(p[0], p[1] + 1.12, p[2]); k = r() < 0.5 ? 0xb9b2a2 : 0x54626a; geo(kind, 'flat', g, k);
      g = new THREE.ConeGeometry(0.58, 0.2, 14); g.translate(p[0], p[1] + 1.74, p[2]); geo(kind, 'flat', g, mul(k, 0.9));
    }
    function antenna(p, r, kind) {
      kind = kind || 'd'; var h = 1.5 + r() * 0.8, i; box(kind, 'flat', 0.035, h, 0.035, p[0], p[1] + h / 2, p[2], 1, 0x5a5248);
      for (i = 0; i < 4; i++) box(kind, 'flat', 0.02, 0.02, 0.9 - i * 0.16, p[0] + i * 0.13, p[1] + h - 0.1, p[2], 1, 0x5a5248);
      box(kind, 'flat', 0.6, 0.02, 0.02, p[0] + 0.2, p[1] + h - 0.1, p[2], 1, 0x5a5248);
    }

    // zemin kat: ev, dükkân, kör kemer ya da çıplak duvar
    function groundFloor(l, noWindow) {
      var r = l.r, len = l.b - l.a, s = l.a + (l.c0 < 0 ? 0.7 : 0.35), t = l.b - (l.c1 < 0 ? 0.7 : 0.35), n = Math.floor((t - s) / 3.1), i, q = r(), kind = q < 0.44 ? 'home' : q < 0.60 && n >= 1 ? 'shop' : q < 0.74 ? 'arch' : 'bare', e = l.e, doorAt = Math.floor(r() * Math.max(1, n)), how = r() < 0.6 ? 'bars' : 'shut', w = (t - s) / Math.max(1, n);
      function free(u) { var p = pt(e, u, 0.6, 0); return !noWindow(e.x + e.dx * u, e.z + e.dz * u) && !roofed(p[0], p[2]); }
      if (l.roofed) return;
      for (i = 0; i < n; i++) {
        var u = s + (i + 0.5) * w; if (!free(u)) continue;
        if (kind === 'home') { if (i === doorAt) doorOn(l, u, l.Z, l.accent); else windowOn(l, u, 1.98, 0.9, 1.12, how, l.Z, l.accent); }
        else if (kind === 'shop') {
          if (i === doorAt) { rollerOn(l, u, Math.min(2.4, w - 0.7), l.Z, r() < 0.5 ? 0x8d9285 : mul(l.Z.dado || 0x8d9285, 0.9)); awningOn(l, u, Math.min(2.9, w - 0.2), 3.35, l.zone === 'b' ? 0x3d6e72 : l.zone === 'a' ? 0xa14a33 : 0xb58a48, 0xe6dcc4); }
          else windowOn(l, u, 2.0, 0.9, 1.1, 'bars', l.Z, l.accent);
        }
        else if (kind === 'arch') nicheOn(l, u, Math.min(1.7, w - 0.9), 2.35, l.Z, l.wall);
        else if (hash(l.id, i * 3) < 0.4) { plate(l, u, 0.5, 3.35, 0.3, 0.012, 0x2c2620, 0x15120f); for (var k = 0; k < 4; k++) on(l, 'flat', u, 0.56, 3.24 + k * 0.075, 0.025, 0.045, 0, mul(l.Z.trim, 0.85)); }
      }
      if (len > 5 && free(l.b - 0.5) && r() < 0.42) pipeOn(l, l.b - 0.42 - (l.c1 < 0 ? 0.5 : 0), 0.12, H + (l.up ? l.up : 0) - 0.1, r() < 0.5 ? 0x8a7a62 : 0x7a4d34);
      if (n && len > 6 && r() < 0.3 && free(s + 0.25)) { on(l, 'steel', s + 0.12, 0.42, 1.55, 0.56, 0.14, 0, 0x8e9184); on(l, 'steel', s + 0.12, 0.36, 1.55, 0.02, 0.15, 0, 0x4d4f47); on(l, 'steel', s + 0.12, 0.04, 3.1, 2.55, 0.035, 0, 0x5a554b); }
    }

    // zemin rengi: duvar dibi koyu, aralarda yumuşak lekeler
    function groundTone(x, z) {
      var a = 0, i, w = 0; for (i = 0; i < 4; i++) { if (walkable(Math.floor(x) - (i & 1), Math.floor(z) - (i >> 1))) w++; }
      if (w && w < 4 && x % 1 === 0 && z % 1 === 0) a = 0.27;
      var k = 0.90 + smooth(x + 900, z + 900, 9) * 0.17 + smooth(x + 300, z + 700, 3.1) * 0.08 - a, y = smooth(x + 40, z + 90, 14) * 0.05;
      return [k * (1 + y), k, k * (1 - y * 1.4)];
    }
    function ground() {
      K.texSandFloor.repeat.set(1, 1);              // yükleyici düz zemin için sıklaştırır; burada ölçü köşelerde
      var b = bin('d', 'sand'), p = bin('d', 'pave'), i, j, x, z, F = 220, up = [0, 1, 0], x0 = K.GX, z0 = K.GZ, x1 = x0 + K.GW, z1 = z0 + K.GD, isPaved = {};
      function put(a, c, d, e, col) { quad(b, [[a, 0, c], [d, 0, c], [d, 0, e], [a, 0, e]], up, [[a / 5, -c / 5], [d / 5, -c / 5], [d / 5, -e / 5], [a / 5, -e / 5]], col); }
      function near(a, c) { for (var p = -1; p < 2; p++) for (var q = -1; q < 2; q++) if (walkable(a + p, c + q)) return true; return false; }
      for (j = z0; j < z1; j++) for (i = x0; i < x1; i++) {
        if (!near(i, j)) { for (x = i; x < x1 && !near(x, j); x++); put(i, j, x, j + 1, [0.95, 0.95, 0.95]); i = x - 1; continue; }
        put(i, j, i + 1, j + 1, [groundTone(i, j), groundTone(i + 1, j), groundTone(i + 1, j + 1), groundTone(i, j + 1)]);
        if (walkable(i, j)) { var r = roomAt(i + 0.5, j + 0.5); if (r && paved(r.name)) isPaved[i + ',' + j] = 1; }
      }
      var o = [0.98, 0.98, 0.98]; put(x0 - F, z0 - F, x1 + F, z0, o); put(x0 - F, z1, x1 + F, z1 + F, o); put(x0 - F, z0, x0, z1, o); put(x1, z0, x1 + F, z1, o);
      function alpha(x, z) {                        // kum, döşemenin kenarına ve duvar diplerine doluşur
        var k, a, c, edge = 0, open = 0; for (k = 0; k < 4; k++) { a = x - (k & 1); c = z - (k >> 1); if (!isPaved[a + ',' + c]) { if (walkable(a, c)) open = 1; else edge = 1; } }
        if (open) return 0;
        return Math.max(0, Math.min(1, (edge ? 0.30 : 0.62) + (smooth(x + 500, z + 500, 4.2) - 0.42) * 1.5));
      }
      for (var key in isPaved) {
        key = key.split(','); x = +key[0]; z = +key[1];
        var cs = [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]];
        quad(p, cs.map(function (q) { return [q[0], 0.006, q[1]]; }), up, cs.map(function (q) { return [q[0] / 4, -q[1] / 4]; }), cs.map(function (q) { var t = groundTone(q[0], q[1]); return [t[0], t[1], t[2], alpha(q[0], q[1])]; }));
      }
    }
    // duvar dibi: rüzgârın yığdığı kum, moloz, kuru ot
    function wallFoot(l) {
      var e = l.e, r = l.r, u, b = bin('d', 'sand'), n = l.b - l.a, o = T / 2 - 0.02, i, hs = [];
      if (!l.roofed && n >= 3 && r() < 0.62) {
        for (i = 0; i <= n; i++) hs.push(i === 0 || i === n ? 0 : 0.03 + hash(l.id + i, 7) * 0.13);
        for (i = 0; i < n; i++) {
          var A = pt(e, l.a + i, o, hs[i]), B = pt(e, l.a + i + 1, o, hs[i + 1]), D = pt(e, l.a + i + 1, o + 0.15 + hs[i + 1] * 5, 0.004), E = pt(e, l.a + i, o + 0.15 + hs[i] * 5, 0.004);
          quad(b, [A, B, D, E], [e.nx * 0.25, 0.968, e.nz * 0.25], [A, B, D, E].map(function (q) { return [q[0] / 5, -q[2] / 5]; }), [0.88, 0.99, 0.99, 0.88].map(function (k, j) { return mul(groundTone(l.e.x + 0.5, l.e.z + 0.5), j < 2 ? 0.92 : 1); }));
        }
      }
      for (i = 0; i < Math.floor(n / 2.2); i++) {
        u = l.a + 0.6 + r() * (n - 1.2); var p = pt(e, u, T / 2 + 0.08 + r() * 0.28, 0), k = r();
        if (k < 0.52 || l.roofed) {
          var m = 1 + Math.floor(r() * 3), q; for (q = 0; q < m; q++) { var s = 0.035 + r() * 0.085, g = new THREE.IcosahedronGeometry(s, 0); g.scale(1.25, 0.72, 1); g.rotateY(r() * 6); g.translate(p[0] + (r() - 0.5) * 0.4, s * 0.4, p[2] + (r() - 0.5) * 0.4); geo('d', 'flat', g, mul(0xb79f78, 0.8 + r() * 0.35)); }
        } else if (k < 0.8) tuft(p[0], p[2], r);
      }
    }
    // sıvası dökülmüş yerler: duvarın renginden etkilenmez
    function patches(l) {
      if (l.stone || l.roofed) return;
      var r = l.r, e = l.e, n = l.b - l.a, m = Math.floor(n / 6 + r() * 1.1), b = bin('d', 'patch'), i;
      for (i = 0; i < m; i++) {
        var w = 0.7 + r() * 1.0, h = w * (0.42 + r() * 0.2), u = l.a + 0.9 + r() * (n - 1.8), y = r() < 0.75 ? h / 2 + 0.12 + r() * 0.75 : 2.6 + r() * 1.2, s = r() < 0.5 ? 0 : 0.5, f = r() < 0.5, u0 = f ? s + 0.5 : s, u1 = f ? s : s + 0.5, o = T / 2 + 0.006;
        if (n < 2.4) continue;
        if (l.dado && Math.abs(y - 1.17) < h / 2 + 0.05) y = r() < 0.6 ? Math.max(h / 2, 1.12 - h / 2) : 1.24 + h / 2;      // boya kuşağının çizgisine binmesin
        quad(b, [pt(e, u - w / 2, o, y - h / 2), pt(e, u + w / 2, o, y - h / 2), pt(e, u + w / 2, o, y + h / 2), pt(e, u - w / 2, o, y + h / 2)], [e.nx, 0, e.nz], [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], mul([1, 1, 1], 0.92));
      }
    }
    // zemine serpiştirilmiş toprak ve çakıl
    function dirt() {
      var r = dice(41), b = bin('d', 'dirt'), i, k;
      for (i = 0; i < 260; i++) {
        var x = K.GX + r() * K.GW, z = K.GZ + r() * K.GD, s = 0.9 + r() * 1.7, a = r() * 6.283, half = r() < 0.6 ? 0 : 0.5, ok = true;
        for (k = 0; k < 8 && ok; k++) ok = walkable(Math.floor(x + Math.cos(k * 0.785) * s * 0.9), Math.floor(z + Math.sin(k * 0.785) * s * 0.9));
        if (!ok || roofed(x, z)) continue;
        var c = Math.cos(a) * s, d = Math.sin(a) * s;
        quad(b, [[x - c + d, 0.008, z - d - c], [x + c + d, 0.008, z + d - c], [x + c - d, 0.008, z + d + c], [x - c - d, 0.008, z - d + c]], [0, 1, 0], [[half, 0], [half + 0.5, 0], [half + 0.5, 1], [half, 1]], [1, 1, 1]);
      }
    }
    function tuft(x, z, r) {
      var b = bin('d', 'cloth'), i, n = 7 + Math.floor(r() * 5); for (i = 0; i < n; i++) {
        var a = r() * 6.283, h = 0.12 + r() * 0.2, l = 0.05 + r() * 0.13, c = Math.cos(a), s = Math.sin(a), w = 0.012, q = mix(0x8f8a4e, 0xb49d63, r());
        quad(b, [[x - s * w, 0, z + c * w], [x + s * w, 0, z - c * w], [x + c * l + s * 0.002, h, z + s * l], [x + c * l - s * 0.002, h, z + s * l]], [0, 1, 0], [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]], [mul(q, 0.6), mul(q, 0.6), q, q]);
      }
    }
    // karşılıklı iki duvar arasında tel; bazısında çamaşır asılı
    function lines(L) {
      var made = 0, mids = [];
      L.forEach(function (l) {
        if (l.roofed || l.b - l.a < 4 || made >= 13) return;
        var e = l.e, u = Math.floor((l.a + l.b) / 2), k, c; for (k = 0; k < 20 && walk(e, u, k); k++) { c = cell(e, u, k); if (roofed(c[0] + 0.5, c[1] + 0.5)) return; }
        if (k < 4 || k > 15 || hash(l.id + 3, 11) > 0.42) return;
        c = pt(e, u, k / 2, 0); if (mids.some(function (m) { return Math.abs(m[0] - c[0]) + Math.abs(m[2] - c[2]) < 10; })) return;
        mids.push(c); made++;
        var y = H - 0.14, sag = 0.18 + k * 0.035, A = pt(e, u + 0.5, T / 2, y), B = pt(e, u + 0.5 + (hash(l.id, 5) - 0.5), k - T / 2, y - 0.1), g, cloth = k < 11 && hash(l.id, 21) < 0.5;
        function at(t) { return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - sag * 4 * t * (1 - t), A[2] + (B[2] - A[2]) * t]; }
        for (g = 0; g < 9; g++) rod(at(g / 9), at((g + 1) / 9), cloth ? 0.009 : 0.014, 0x2f2a24, 'd');
        if (!cloth) return;
        var b = bin('u', 'cloth'), t = 0.2, tones = [0xd8cfba, 0xa65a42, 0x54787a, 0xc9a25e, 0xe0d9c8, 0x7b6a52];
        while (t < 0.8) {
          var w = 0.5 + hash(l.id, t * 40) * 0.45, h = 0.55 + hash(l.id + 9, t * 40) * 0.4, t2 = t + w / k, p = at(t), q = at(t2), cl = C(tones[Math.floor(hash(l.id + 2, t * 77) * 6)]);
          quad(b, [[p[0] + e.dx * 0.05, p[1] - h, p[2] + e.dz * 0.05], [q[0] + e.dx * 0.05, q[1] - h * 0.96, q[2] + e.dz * 0.05], q, p], [e.dx, 0, e.dz], [[0, 0], [w, 0], [w, h], [0, h]], [mul(cl, 0.86), mul(cl, 0.86), cl, cl]); t = t2 + 0.18 / k;
        }
      });
    }
    // noWindow(x, z): kapı ya da pencere konmayacak yerler
    function trims(noWindow) {
      noWindow = noWindow || function () { return false; };
      // motorun düz duvarı ve zemini mermi hesabı için kalır, yerine bunlar görünür
      K.worldRoot.children.forEach(function (m) { if (m.isMesh && (m.material === K.worldMats.wall || m.material === K.worldMats.floor)) m.visible = false; });
      var L = makeLots();
      ground(); L.forEach(function (l) { wallFace(l); crown(l); groundFloor(l, noWindow); patches(l); wallFoot(l); }); dirt(); lines(L);
    }

    function mass(A, B, top) { masses.push([Math.min(A[0], B[0]), Math.max(A[0], B[0]), Math.min(A[2], B[2]), Math.max(A[2], B[2]), top]); }
    function buried(x, z, h) { return walkable(Math.floor(x), Math.floor(z)) || masses.some(function (m) { return m[4] > h - 2.5 && x > m[0] - 0.5 && x < m[1] + 0.5 && z > m[2] - 0.5 && z < m[3] + 0.5; }); }
    function palm(x, z, h, seed) {
      if (buried(x, z, h)) {
        for (var rr = 0.75, spot = null; rr < 7 && !spot; rr += 0.75) for (var an = 0; an < 16 && !spot; an++) { var px = x + Math.cos(an * 0.3927) * rr, pz = z + Math.sin(an * 0.3927) * rr; if (!buried(px, pz, h)) spot = [px, pz]; }
        if (!spot) return; x = spot[0]; z = spot[1];
      }
      var i, k, lean = (seed % 5 - 2) * 0.05, n = 9, tx = x + lean * 8.75, R = dice(seed * 7 + x), g;
      for (i = 0; i < n; i++) { var t = i / n, r = 0.21 - t * 0.075; g = new THREE.CylinderGeometry(r * 1.16, r * 0.92, h / n + 0.03, 9, 1, true); g.translate(x + lean * 8.75 * t * t, h * (t + 0.5 / n), z); geo('f', 'flat', g, mul(0x9a7d57, i % 2 ? 0.86 : 1.02)); }
      for (i = 0; i < 24; i++) {                    // dış halka sarkar, iç halka dik durur, en alttakiler kurudur
        var dry = i >= 18, up = dry ? -0.1 : i % 2 ? 0.95 : 0.42, len = (dry ? 1.7 : 2.5) + R() * 0.7, a = i * 2.399 + seed, v; g = new THREE.PlaneGeometry(len, 1, 7, 2); v = g.attributes.position;
        for (k = 0; k < v.count; k++) { var q = v.getX(k) / len + 0.5, w = v.getY(k); v.setXYZ(k, q * len * (dry ? 0.7 : 0.94), up * Math.sin(q * 2.2) * 1.35 - q * q * (dry ? 2.0 : 2.05 - up * 0.5) - Math.abs(w) * 0.42, w * 0.86); }
        g.computeVertexNormals(); g.rotateY(a); g.translate(tx, h, z); geo('f', 'leaf', g, mul(dry ? 0xc9a56a : 0xc3cf8e, 0.82 + R() * 0.36));
      }
    }

    // duvarların arkasındaki binalar: altında yürünen yer varsa kurulmaz. o.dome: kubbe yarıçapı
    var HOUSE = { ochre: 0xdcaf84, cream: 0xe4d6b8, yellow: 0xe0c186 };
    function house(x, z, w, d, h, mat, o) {
      for (var i = Math.floor(x); i < x + w; i++) for (var j = Math.floor(z); j < z + d; j++) if (walkable(i, j)) return false;
      o = o || {};
      var R = dice(x * 3 + z * 5), c = mul(HOUSE[mat] || HOUSE.cream, 0.93 + R() * 0.12), Z = { trim: 0xd8c7a2 }, b = bin('f', 'facade'), acc = [0x6b7355, 0x8b4b32, 0x3c666a, 0x77593a][Math.floor(R() * 4)], how = R() < 0.6 ? 'open' : '', top = bin('f', 'flat');
      function shell(x0, z0, x1, z1, y0, y1, win) {
        [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (n) {
          var len = n[0] ? z1 - z0 : x1 - x0, e = { x: n[0] ? (n[0] > 0 ? x1 : x0) : x0, z: n[0] ? z0 : n[1] > 0 ? z1 : z0, dx: n[0] ? 0 : 1, dz: n[0] ? 1 : 0, nx: n[0], nz: n[1] }, f = { e: e, face: 0, kind: 'f' }, k, y, cuts = y0 < H && y1 > H ? [y0, H, y1] : [y0, y1];
          for (k = 0; k + 1 < cuts.length; k++) quad(b, [pt(e, 0, 0, cuts[k]), pt(e, len, 0, cuts[k]), pt(e, len, 0, cuts[k + 1]), pt(e, 0, 0, cuts[k + 1])], [n[0], 0, n[1]], [[eu(e, 0), fv(cuts[k])], [eu(e, len), fv(cuts[k])], [eu(e, len), fv(cuts[k + 1])], [eu(e, 0), fv(cuts[k + 1])]], n[1] < 0 || n[0] < 0 ? mul(c, 0.94) : c);
          on(f, 'flat', len / 2, len + 0.24, y1 + 0.02, 0.16, 0.12, 0, Z.trim);
          if (win) { var m = Math.max(1, Math.floor(len / 3.1)); for (k = 0; k < m; k++) { y = y1 - 1.55; if (hash(x + k * 3 + n[0] * 5, z + n[1] * 9) > 0.18) windowOn(f, (k + 0.5) * len / m, y, 0.85, 1.2, how && hash(x + k, z + n[0]) < 0.3 ? 'shut' : how, Z, acc); } }
        });
        quad(top, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], [[0, 0], [(x1 - x0) / 7, 0], [(x1 - x0) / 7, (z1 - z0) / 7], [0, (z1 - z0) / 7]], mul(0xcdb68d, 0.98));
      }
      shell(x, z, x + w, z + d, 0, h, true); mass([x, 0, z], [x + w, 0, z + d], h);
      if (o.dome) {
        var cx = x + w / 2, cz = z + d / 2, r = o.dome, g = new THREE.CylinderGeometry(r * 1.03, r * 1.03, 1.1, 24, 1, true); g.translate(cx, h + 0.55, cz); geo('f', 'flat', g, Z.trim);
        g = new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.92, 1); g.translate(cx, h + 1.1, cz); geo('f', 'flat', g, function (px, y) { return mix(0x5e7f78, 0x8aa29a, Math.max(0, (y - h - 1.1) / r)); });
        g = new THREE.TorusGeometry(r * 1.03, 0.09, 6, 28); g.rotateX(Math.PI / 2); g.translate(cx, h + 1.1, cz); geo('f', 'flat', g, mul(Z.trim, 0.9));
        box('f', 'flat', 0.06, 1.0, 0.06, cx, h + 1.1 + r * 0.92 + 0.45, cz, 1, 0x8c7a4c); g = new THREE.SphereGeometry(0.16, 10, 8); g.translate(cx, h + 1.1 + r * 0.92 + 0.5, cz); geo('f', 'flat', g, 0xa8904e);
        for (i = 0; i < 8; i++) { var a = i * 0.7854 + 0.39; g = new THREE.BoxGeometry(0.42, 0.62, 0.05); g.translate(0, 0, r * 1.03); g.rotateY(a); g.translate(cx, h + 0.55, cz); geo('f', 'flat', g, 0x2a2520); }
      } else {                                      // merdiven kulesi, depo, anten
        var hw = 2.4, hx = x + 0.8 + R() * (w - hw - 1.6), hz = z + 0.8 + R() * (d - hw - 1.6); shell(hx, hz, hx + hw, hz + hw, h, h + 2.05, false);
        roofTank([x + (hx > x + w / 2 ? 1.5 : w - 1.5), h, z + 1.6 + R() * (d - 3.2)], R, 'f'); antenna([x + w * (0.3 + R() * 0.4), h, z + d * (R() < 0.5 ? 0.18 : 0.82)], R, 'f');
      }
      return true;
    }
    // kule: taş gövde, şerefe, küçük kubbe
    function minaret(x, z, h) {
      var g = new THREE.CylinderGeometry(0.78, 0.98, h, 8, 1, true), uv = g.attributes.uv, i; for (i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.6, 0.15 + uv.getY(i) * 1.7);
      g.translate(x, h / 2, z); geo('f', 'blocks', g, 0xe0cba4);
      [[1.02, 1.32, 0.42, 0.76], [1.32, 1.32, 0.16, 0.79], [0.86, 0.9, 0.3, 1.0]].forEach(function (q) { g = new THREE.CylinderGeometry(q[1], q[0], q[2], 8); g.translate(x, h * q[3], z); geo('f', 'flat', g, 0xd6c096); });
      for (i = 0; i < 8; i++) { var a = i * 0.7854 + 0.3927; box('f', 'flat', 0.08, 0.7, 0.08, x + Math.cos(a) * 1.22, h * 0.79 + 0.4, z + Math.sin(a) * 1.22, 1, 0xcbb58b); g = new THREE.BoxGeometry(0.3, 1.0, 0.06); g.translate(0, 0, 0.80); g.rotateY(i * 0.7854); g.translate(x, h * 0.9, z); if (i % 2) geo('f', 'flat', g, 0x2a2520); }
      g = new THREE.TorusGeometry(1.22, 0.05, 5, 8); g.rotateX(Math.PI / 2); g.rotateY(0.3927); g.translate(x, h * 0.79 + 0.76, z); geo('f', 'flat', g, 0xcbb58b);
      g = new THREE.SphereGeometry(0.80, 16, 9, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 1.35, 1); g.translate(x, h + 0.12, z); geo('f', 'flat', g, 0x6c8a82);
      box('f', 'flat', 0.05, 0.8, 0.05, x, h + 1.5, z, 1, 0x8c7a4c);
    }
    return { gate: gate, roof: roof, car: car, sandbags: sandbags, sign: sign, groundText: groundText, site: site, trims: trims, palm: palm, house: house, minaret: minaret, box: box, finish: finish };
  };
})();
