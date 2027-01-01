/* BASIC-STRIKE · Harita parçaları: Çöl kasabası
   Kapı, tavan, revak, sütun, havuz, rüzgâr kulesi, tezgâh, kağnı, kuyu, küp, halı, gölgelik, kum torbası, tabela, bölge bayrağı,
   sarmaşık, ışık huzmesi, palmiye, uzak evler;
   trims() ise bütün duvarları bina cephesine çevirir ve zemini döşer.
   Kervan kullanır. Oyuncunun çarptığı parçalar K.props'a eklenir; süsler yalnız görünür.
   Duvarların rengi zone() ile verilir (aşağıda ZONES): a kiremit, b petrol mavisi, t aşı boyası, m kireç, u çıplak taş. */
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
  var frondDepth = null;
  P.dust = function (K) {
    var walkable = K.walkable, bins = {}, zones = [], lamps = [], roofs = [], masses = [], later = [], keep = [], air = [], banners = {}, H = K.WALL_H, T = K.WALL_T, FW = 9.2, ARCH = 3.05;
    function lam(o) { var m = new THREE.MeshLambertMaterial(o); m.vertexColors = true; m.shadowSide = THREE.DoubleSide; return m; }
    var M = {
      facade: lam({ map: K.texFacade }), blocks: lam({ map: K.texBlocks }), flat: lam({ map: K.texGrain }), steel: lam({ map: K.texGrain, userData: { hole: 'metal' } }), wood: lam({ map: K.texPlanks }), bag: lam({ map: K.texSandbag }),
      cloth: lam({ map: K.texGrain, side: THREE.DoubleSide }), leaf: lam({ map: K.texFrond, side: THREE.DoubleSide, alphaTest: 0.4 }),
      sand: lam({ map: K.texSandFloor }), pave: lam({ map: K.texPaving, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }),
      patch: lam({ map: K.texPatch, alphaTest: 0.5 }), dirt: lam({ map: K.texDirt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }),
      water: K.waterMaterial(), vine: lam({ map: K.texVine, side: THREE.DoubleSide, alphaTest: 0.4 }), lily: lam({ map: K.texGrain, alphaTest: 0.01 }),      // alphaTest: mermi izi yaprağa değil suya bakar
      beam: new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }),
      glow: new THREE.MeshBasicMaterial({ color: 0xffdf9e }), hit: new THREE.MeshBasicMaterial()
    };
    M.beam.vertexColors = true;
    // later: duvarlar belli olunca çizilenler · keep: duvarda pencere konmayacak yer [x, z, yarıçap] · air: tel gerilmeyecek yer [x, z, yarıçap]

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
    function roofed(x, z) { for (var i = 0; i < roofs.length; i++) { var r = roofs[i]; if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) return r[4]; } return 0; }      // tavanın yüksekliği, açıkta 0
    function lampLight(x, y, z) {
      var s = 0, i, l, d;
      for (i = 0; i < lamps.length; i++) { l = lamps[i]; d = (x - l[0]) * (x - l[0]) + (z - l[1]) * (z - l[1]) + (y - l[2]) * (y - l[2]); if (d < 110) s += 1 / (1 + d / 6.5) - 0.056; }
      s = Math.min(1.25, s);
      return [0.52 + s * 2.25, 0.53 + s * 1.62, 0.60 + s * 0.80];
    }
    function build(b, lit) {
      var i, v, n = b.pos.length / 3, w = b.n;
      if (lit && roofs.length) for (i = 0; i < n; i++) {
        if (b.pos[i * 3 + 1] > roofed(b.pos[i * 3] + b.nor[i * 3] * 0.35, b.pos[i * 3 + 2] + b.nor[i * 3 + 2] * 0.35) + 0.05) continue;
        v = lampLight(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]);
        b.col[i * w] *= v[0]; b.col[i * w + 1] *= v[1]; b.col[i * w + 2] *= v[2];
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, w));
      g.setIndex(n > 65000 ? new THREE.Uint32BufferAttribute(b.idx, 1) : new THREE.Uint16BufferAttribute(b.idx, 1));
      return g;
    }
    // en yakın duvarın yüzündeki nokta; most metreden uzaksa null
    function wallNear(x, z, most) {
      var best = most, out = null, a, d;
      for (a = 0; a < 48; a++) { var c = Math.cos(a * 0.1309), s = Math.sin(a * 0.1309); for (d = 0; d < best; d += 0.05) if (!walkable(Math.floor(x + c * d), Math.floor(z + s * d))) { best = d; out = [x + c * (d - T / 2 + 0.02), z + s * (d - T / 2 + 0.02)]; } }
      return out;
    }
    // lambaların yumuşak ışığı: hepsi tek çizim
    function halos() {
      if (!lamps.length) return;
      var g = new THREE.BufferGeometry(), p = []; lamps.forEach(function (l) { p.push(l[0], l[2] - 0.05, l[1]); }); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      var m = new THREE.Points(g, new THREE.PointsMaterial({ map: K.texHalo, color: 0xffb765, size: 2.1, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.userData.noHit = true; m.renderOrder = 3; K.worldRoot.add(m);
    }
    function finish() {
      later.forEach(function (fn) { fn(); }); halos();
      for (var k in bins) {
        var b = bins[k]; if (!b.idx.length) continue;
        var m = new THREE.Mesh(build(b, b.kind !== 'f' && b.mat !== 'glow' && b.mat !== 'hit' && b.mat !== 'beam'), M[b.mat]);
        m.castShadow = b.kind === 's' || b.kind === 'u'; m.receiveShadow = b.kind !== 'f' && b.mat !== 'glow' && b.mat !== 'beam';
        if (b.kind !== 's') m.userData.noHit = true;
        if (b.mat === 'hit') m.visible = false;
        if (b.mat === 'leaf' && b.kind === 'u') m.customDepthMaterial = frondDepth || (frondDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: K.texFrond, alphaTest: 0.4, side: THREE.DoubleSide }));      // gölge de yaprak biçiminde
        if (b.mat === 'pave') m.renderOrder = -3; if (b.mat === 'dirt') m.renderOrder = -2; if (b.mat === 'beam') m.renderOrder = 2;
        K.worldRoot.add(m);
      }
      bins = {}; zones = []; lamps = []; roofs = []; masses = []; later = []; keep = []; air = [];
    }

    // ---------- odalar ----------
    // dikdörtgenin içindeki duvarların rengi (ZONES anahtarı) ve zemini (paved: taş döşeli, yoksa kum); üst üste binerse küçük olan geçer
    function zone(x, z, w, d, key, paved) { zones.push({ x: x, z: z, w: w, d: d, key: ZONES[key] ? key : 'm', paved: !!paved }); }
    function zoneRect(x, z) {
      var best = null, a = Infinity, i, r;
      for (i = 0; i < zones.length; i++) { r = zones[i]; if (x >= r.x && x < r.x + r.w && z >= r.z && z < r.z + r.d && r.w * r.d < a) { a = r.w * r.d; best = r; } }
      return best;
    }
    function zoneAt(x, z) { var r = zoneRect(x, z); return r ? r.key : 'm'; }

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
      air.push(X ? [mid, at, (o2 - o1) / 2 + 1.6] : [at, mid, (o2 - o1) / 2 + 1.6]);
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
    function roof(x, z, w, d, L, y) {
      y = y || 3.25; var t = 0.3, along = w >= d, n = Math.max(2, Math.floor((along ? w : d) / 2.7)), i, j, b = bin('d', 'wood'), nx = Math.ceil(w / 1.3), nz = Math.ceil(d / 1.3), dark = C(0xa08868);
      roofs.push([x, x + w, z, z + d, y]);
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
        lamps.push([l[0], l[1], y - 0.35]);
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
      mat.userData.ownMap = true; keep.push([x, z, w / 2 + 0.75]); air.push([x, z, 2]);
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
    // bomba bölgesi: yere sürülmüş boya, tam kurulabilen yer kadar. Ortada siper varsa harf onun dört yanına yazılır
    function site(s, ch) {
      var cx = s.x + s.w / 2, cz = s.z + s.d / 2, hx = 0, hz = 0, marks = [[0, 0, Math.min(3.4, Math.min(s.w, s.d) * 0.45)]];
      K.props.forEach(function (p) { if (p.y0 < 0.5 && p.x0 < cx && p.x1 > cx && p.z0 < cz && p.z1 > cz) { hx = Math.max(hx, (p.x1 - p.x0) / 2); hz = Math.max(hz, (p.z1 - p.z0) / 2); } });
      if (hx) { var ex = s.w / 2 - 0.5, ez = s.d / 2 - 0.5, px = (ex + hx) / 2, pz = (ez + hz) / 2, q = Math.min(ex - hx, ez - hz) - 0.25; marks = [[px, 0, q], [-px, 0, q], [0, pz, q], [0, -pz, q]]; }
      var mat = new THREE.MeshLambertMaterial({ map: K.siteMarkTexture(ch, s.w, s.d, marks), transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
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
      function free(u) { var p = pt(e, u, 0.6, 0); return !noWindow(e.x + e.dx * u, e.z + e.dz * u) && !roofed(p[0], p[2]) && !keep.some(function (k) { return Math.hypot(e.x + e.dx * u - k[0], e.z + e.dz * u - k[1]) < k[2]; }); }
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
        if (walkable(i, j)) { var r = zoneRect(i + 0.5, j + 0.5); if (r && r.paved) isPaved[i + ',' + j] = 1; }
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
        for (c = 0; c <= k; c += 0.5) { var at0 = pt(e, u + 0.5, c, 0); if (air.some(function (q) { return Math.hypot(at0[0] - q[0], at0[2] - q[1]) < q[2]; })) return; }      // kapının, tabelanın, gölgeliğin önünden tel geçmez
        if (k < 4 || k > 15 || hash(l.id + 3, 11) > 0.42) return;
        c = pt(e, u, k / 2, 0); if (mids.some(function (m) { return Math.abs(m[0] - c[0]) + Math.abs(m[2] - c[2]) < 10; })) return;
        mids.push(c); made++;
        var y = H - 0.14, sag = 0.18 + k * 0.035, A = pt(e, u + 0.5, T / 2, y), B = pt(e, u + 0.5 + (hash(l.id, 5) - 0.5), k - T / 2, y - 0.1), g, cloth = k < 11 && hash(l.id, 21) < 0.5;
        function at(t) { return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - sag * 4 * t * (1 - t), A[2] + (B[2] - A[2]) * t]; }
        for (g = 0; g < 9; g++) rod(at(g / 9), at((g + 1) / 9), cloth ? 0.016 : 0.014, cloth ? 0xb9a47c : 0x2f2a24, 'd');
        [A, B].forEach(function (q) { box('d', 'flat', 0.13, 0.13, 0.13, q[0], q[1], q[2], 1, 0x4a4036); });
        if (!cloth) return;
        var b = bin('u', 'cloth'), t = 0.2, tones = [0xe9e2d0, 0xd9d3c4, 0xc6d0d2, 0xe2d5b8, 0xbfc8bd, 0xd6c9b0];
        while (t < 0.8) {
          var w = 0.5 + hash(l.id, t * 40) * 0.45, h = 0.55 + hash(l.id + 9, t * 40) * 0.4, t2 = t + w / k, p = at(t), q = at(t2), cl = C(tones[Math.floor(hash(l.id + 2, t * 77) * 6)]);
          quad(b, [[p[0] + e.dx * 0.05, p[1] - h, p[2] + e.dz * 0.05], [q[0] + e.dx * 0.05, q[1] - h * 0.96, q[2] + e.dz * 0.05], q, p], [e.dx, 0, e.dz], [[0, 0], [w, 0], [w, h], [0, h]], [mul(cl, 0.86), mul(cl, 0.86), cl, cl]); [p, q].forEach(function (v) { box('d', 'wood', 0.035, 0.1, 0.035, v[0], v[1], v[2], 1, 0x9a7a50); }); t = t2 + 0.18 / k;
        }
      });
    }
    // noWindow(x, z): kapı ya da pencere konmayacak yerler
    function trims(noWindow) {
      noWindow = noWindow || function () { return false; };
      // motorun düz duvarı ve zemini mermi hesabı için kalır, yerine bunlar görünür
      K.worldRoot.children.forEach(function (m) { if (m.isMesh && (m.material === K.worldMats.wall || m.material === K.worldMats.floor)) m.visible = false; });
      var L = makeLots();
      K.brush().contact();
      ground(); L.forEach(function (l) { wallFace(l); crown(l); groundFloor(l, noWindow); patches(l); wallFoot(l); }); dirt(); lines(L);
    }

    function mass(A, B, top) { masses.push([Math.min(A[0], B[0]), Math.max(A[0], B[0]), Math.min(A[2], B[2]), Math.max(A[2], B[2]), top]); }
    function buried(x, z, h) { return walkable(Math.floor(x), Math.floor(z)) || masses.some(function (m) { return m[4] > h - 2.5 && x > m[0] - 0.5 && x < m[1] + 0.5 && z > m[2] - 0.5 && z < m[3] + 0.5; }); }
    // live: oyun alanının içinde, gövdesine çarpılır ve gölgesi düşer
    function palm(x, z, h, seed, live) {
      if (live) { hitBox(x - 0.17, x + 0.17, 0, h * 0.7, z - 0.17, z + 0.17); solid(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, h * 0.7, true); }
      else if (buried(x, z, h)) {
        for (var rr = 0.75, spot = null; rr < 7 && !spot; rr += 0.75) for (var an = 0; an < 16 && !spot; an++) { var px = x + Math.cos(an * 0.3927) * rr, pz = z + Math.sin(an * 0.3927) * rr; if (!buried(px, pz, h)) spot = [px, pz]; }
        if (!spot) return; x = spot[0]; z = spot[1];
      }
      var i, k, lean = (seed % 5 - 2) * 0.05, n = 9, tx = x + lean * 8.75, R = dice(seed * 7 + x), g;
      for (i = 0; i < n; i++) { var t = i / n, r = 0.21 - t * 0.075; g = new THREE.CylinderGeometry(r * 1.16, r * 0.92, h / n + 0.03, 9, 1, true); g.translate(x + lean * 8.75 * t * t, h * (t + 0.5 / n), z); geo(live ? 'u' : 'f', 'flat', g, mul(0x9a7d57, i % 2 ? 0.86 : 1.02)); }
      for (i = 0; i < 24; i++) {                    // dış halka sarkar, iç halka dik durur, en alttakiler kurudur
        var dry = i >= 18, up = dry ? -0.1 : i % 2 ? 0.95 : 0.42, len = (dry ? 1.7 : 2.5) + R() * 0.7, a = i * 2.399 + seed, v; g = new THREE.PlaneGeometry(len, 1, 7, 2); v = g.attributes.position;
        for (k = 0; k < v.count; k++) { var q = v.getX(k) / len + 0.5, w = v.getY(k); v.setXYZ(k, q * len * (dry ? 0.7 : 0.94), up * Math.sin(q * 2.2) * 1.35 - q * q * (dry ? 2.0 : 2.05 - up * 0.5) - Math.abs(w) * 0.42, w * 0.86); }
        g.computeVertexNormals(); g.rotateY(a); g.translate(tx, h, z); geo(live ? 'u' : 'f', 'leaf', g, mul(dry ? 0xc9a56a : 0xc3cf8e, 0.82 + R() * 0.36));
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

    // ================= kervan kasabasının parçaları =================
    function scaled(g, u, v) { var a = g.attributes.uv, i; for (i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); return g; }
    function tube(kind, mat, r0, r1, h, x, y, z, c, seg) { var g = scaled(new THREE.CylinderGeometry(r1, r0, h, seg || 12), 6.28 * r0, h); g.translate(x, y, z); geo(kind, mat, g, c); }
    function turned(kind, mat, prof, seg, x, z, c) { var g = new THREE.LatheGeometry(prof.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), seg); g.translate(x, 0, z); geo(kind, mat, g, c); }
    function drum(r, y0, y1, x, z) { var g = new THREE.CylinderGeometry(r, r, y1 - y0, 8); g.translate(x, (y0 + y1) / 2, z); hit(g); }
    var STONE = 0xd6c29a;
    // yerdeki cismin dibi koyulaşır
    function foot(c, h) { c = C(c); return function (x, y) { var k = 0.72 + 0.28 * Math.min(1, y / (h || 0.5)); return [c[0] * k, c[1] * k, c[2] * k]; }; }

    // sütun: kare kaide, sekizgen gövde, başlık; r gövde yarıçapı
    function column(x, z, top, r) {
      r = r || 0.34; var k = 0.95 + hash(x, z) * 0.1, c = mul(STONE, k);
      box('u', 'flat', r * 2.5, 0.28, r * 2.5, x, 0.14, z, 1, foot(mul(c, 0.94)));
      tube('u', 'flat', r * 1.16, r * 1.02, 0.14, x, 0.35, z, mul(c, 0.96), 8);
      for (var n = Math.max(2, Math.round((top - 1.1) / 0.75)), i = 0, h = (top - 0.94) / n; i < n; i++) tube('u', 'flat', r, r * 0.985, h - 0.014, x, 0.42 + h * (i + 0.5), z, mul(c, 0.94 + hash(x + i, z) * 0.1), 8);
      tube('u', 'flat', r * 0.96, r * 1.34, 0.32, x, top - 0.36, z, mul(c, 1.02), 8);
      box('u', 'flat', r * 2.8, 0.2, r * 2.8, x, top - 0.1, z, 1, c);
      drum(r * 1.06, 0, top, x, z); solid(x - r * 1.05, x + r * 1.05, z - r * 1.05, z + r * 1.05, 0, top);
    }
    // revak: sütunların taşıdığı sivri kemerler. axis 'x' sıra x boyunca (z = at), 'z' ise z boyunca; n göz sayısı
    function arcade(axis, at, a, b, n) {
      var X = axis === 'x', s = (b - a) / n, SP = 2.25, TOP = 3.12, TH = 0.5, j = 0.36, i, Z = ZONES[zoneAt(X ? (a + b) / 2 : at, X ? at : (a + b) / 2)], wall = Z.wall[1];
      for (i = 0; i < n; i++) {
        var q = new THREE.Shape(), m = s / 2, g; q.moveTo(0, H); q.lineTo(0, SP); q.lineTo(j, SP); q.quadraticCurveTo(j + 0.12, TOP - 0.22, m, TOP); q.quadraticCurveTo(s - j - 0.12, TOP - 0.22, s - j, SP); q.lineTo(s, SP); q.lineTo(s, H); q.lineTo(0, H);
        g = scaled(new THREE.ExtrudeGeometry(q, { depth: TH, bevelEnabled: false, curveSegments: 8 }), 1 / FW, 1 / H); g.translate(0, 0, -TH / 2);
        var o = new THREE.Shape(), w = 0.17, t; o.moveTo(j, SP); o.quadraticCurveTo(j + 0.12, TOP - 0.22, m, TOP); o.quadraticCurveTo(s - j - 0.12, TOP - 0.22, s - j, SP); o.lineTo(s - j + w, SP); o.quadraticCurveTo(s - j + 0.02, TOP - 0.1, m, TOP + w * 1.25); o.quadraticCurveTo(j - 0.02, TOP - 0.1, j - w, SP); o.lineTo(j, SP);
        t = new THREE.ExtrudeGeometry(o, { depth: TH + 0.1, bevelEnabled: false, curveSegments: 8 }); t.translate(0, 0, -TH / 2 - 0.05);
        [g, t].forEach(function (v) { if (X) v.translate(a + i * s, 0, at); else { v.rotateY(-Math.PI / 2); v.translate(at, 0, a + i * s); } });
        geo('u', 'facade', g, wall); geo('u', 'flat', t, mul(Z.trim, 0.97));
        if (i) column(X ? a + i * s : at, X ? at : a + i * s, SP, 0.3);
      }
      if (X) { hitBox(a, b, TOP, H, at - TH / 2, at + TH / 2); solid(a, b, at - TH / 2, at + TH / 2, TOP, H, true); } else { hitBox(at - TH / 2, at + TH / 2, TOP, H, a, b); solid(at - TH / 2, at + TH / 2, a, b, TOP, H, true); }
      box('d', 'flat', X ? b - a : TH + 0.2, 0.13, X ? TH + 0.2 : b - a, X ? (a + b) / 2 : at, H + 0.05, X ? at : (a + b) / 2, 1, Z.trim);
      // duvara yaslanan uçlar
      [a + 0.16, b - 0.16].forEach(function (p) { box('u', 'flat', X ? 0.32 : 0.56, SP, X ? 0.56 : 0.32, X ? p : at, SP / 2, X ? at : p, 1, foot(mul(STONE, 0.95))); });
    }
    // taş havuz; palms: ortadaki toprak adada [dx, dz, boy, şekil no]
    function pool(x, z, w, d, palms) {
      var R = 0.72, t = 0.42, cx = x + w / 2, cz = z + d / 2, i, b = bin('d', 'water'), deep = C(0x2f6d70), pale = C(0x6fa6a0), up = [0, 1, 0];
      [[cx, z + t / 2, w, t], [cx, z + d - t / 2, w, t], [x + t / 2, cz, t, d - 2 * t], [x + w - t / 2, cz, t, d - 2 * t]].forEach(function (q) { box('u', 'blocks', q[2], R - 0.1, q[3], q[0], (R - 0.1) / 2, q[1], 1 / FW, foot(0xd9c7a2)); });
      [[cx, z + t / 2, w + 0.12, t + 0.14, 0], [cx, z + d - t / 2, w + 0.12, t + 0.14, 0], [x + t / 2, cz, t + 0.14, d - 2 * t - 0.14, 1], [x + w - t / 2, cz, t + 0.14, d - 2 * t - 0.14, 1]].forEach(function (q) {
        var len = q[4] ? q[3] : q[2], n = Math.max(1, Math.round(len / 0.9)), k, p; for (k = 0; k < n; k++) { p = -len / 2 + (k + 0.5) * len / n; box('u', 'flat', q[4] ? q[2] : len / n - 0.015, 0.11, q[4] ? len / n - 0.015 : q[3], q[0] + (q[4] ? 0 : p), R - 0.05, q[1] + (q[4] ? p : 0), 1, mul(STONE, 0.95 + hash(q[0] + p, q[1]) * 0.12)); }
      });
      // su: kenarda açık, ortada koyu
      var x0 = x + t, x1 = x + w - t, z0 = z + t, z1 = z + d - t, y = R - 0.2, e = Math.min(0.8, (x1 - x0) / 3, (z1 - z0) / 3), I = [[x0 + e, z0 + e], [x1 - e, z0 + e], [x1 - e, z1 - e], [x0 + e, z1 - e]], O = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      function wet(q, c) { quad(b, q.map(function (v) { return [v[0], y, v[1]]; }), up, q.map(function (v) { return [v[0] * 0.5, v[1] * 0.5]; }), c); }
      wet(I, [deep, deep, deep, deep]); for (i = 0; i < 4; i++) wet([O[i], O[(i + 1) % 4], I[(i + 1) % 4], I[i]], [pale, pale, deep, deep]);
      hitBox(x, x + w, 0, R - 0.08, z, z + d); solid(x, x + w, z, z + d, 0, R);
      if (palms && palms.length) {
        var s = Math.min(w, d) * 0.27, Q = dice(x * 7 + z); tube('u', 'blocks', s * 1.05, s, 1.0, cx, 0.5, cz, 0xcdb78e, 10); tube('d', 'sand', s * 0.9, s * 0.86, 0.06, cx, 1.02, cz, 0xb89a6c, 10);
        drum(s, 0, 1, cx, cz); solid(cx - s * 0.9, cx + s * 0.9, cz - s * 0.9, cz + s * 0.9, 0, 1.02);
        for (i = 0; i < 9; i++) { var an = Q() * 6.28; tuftAt(cx + Math.cos(an) * s * 0.75, 1.04, cz + Math.sin(an) * s * 0.75, Q); }
        for (i = 0; i < 16; i++) {                  // nilüfer yaprakları ve çiçekleri
          var lx = x0 + 0.45 + Q() * (x1 - x0 - 0.9), lz = z0 + 0.45 + Q() * (z1 - z0 - 0.9), lr = 0.13 + Q() * 0.13, g; if (Math.hypot(lx - cx, lz - cz) < s + 0.35) continue;
          g = new THREE.CircleGeometry(lr, 12, Q() * 6, 5.7); g.rotateX(-Math.PI / 2); g.translate(lx, y + 0.012 + i * 0.0004, lz); geo('d', 'lily', g, mix(0x4f7a3e, 0x86a254, Q()));
          if (Q() < 0.4) for (var f = 0; f < 6; f++) { g = new THREE.ConeGeometry(0.03, 0.12, 4); g.translate(0, 0.05, 0); g.rotateZ(-0.75); g.rotateY(f * 1.047); g.translate(lx, y + 0.02, lz); geo('d', 'lily', g, f % 2 ? 0xf1c9d4 : 0xfaf0ea); }
        }
        [[x0 + 0.3, z0 + 0.3], [x1 - 0.35, z1 - 0.3], [x1 - 0.3, z0 + 0.4]].forEach(function (p) { for (i = 0; i < 15; i++) reed(p[0] + (Q() - 0.5) * 0.6, y - 0.02, p[1] + (Q() - 0.5) * 0.6, Q); });
        palms.forEach(function (p) { palm(cx + p[0], cz + p[1], p[2], p[3], true); });
      }
    }
    function reed(x, y, z, r) {                     // su kıyısındaki saz
      var b = bin('d', 'cloth'), a = r() * 6.283, h = 0.55 + r() * 0.65, l = 0.05 + r() * 0.18, c = Math.cos(a), s = Math.sin(a), w = 0.018, q = mix(0x57713a, 0x9aa75c, r());
      quad(b, [[x - s * w, y, z + c * w], [x + s * w, y, z - c * w], [x + c * l + s * 0.004, y + h, z + s * l], [x + c * l - s * 0.004, y + h, z + s * l]], [0, 1, 0], [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]], [mul(q, 0.55), mul(q, 0.55), q, q]);
      if (r() < 0.22) { var g = new THREE.CylinderGeometry(0.022, 0.022, 0.16, 6); g.translate(x + c * l, y + h, z + s * l); geo('d', 'flat', g, 0x6b4a2c); }
    }
    function tuftAt(x, y, z, r) {
      var b = bin('d', 'cloth'), i; for (i = 0; i < 9; i++) { var a = r() * 6.283, h = 0.2 + r() * 0.3, l = 0.06 + r() * 0.2, c = Math.cos(a), s = Math.sin(a), w = 0.016, q = mix(0x5f7a3c, 0x93a257, r());
        quad(b, [[x - s * w, y, z + c * w], [x + s * w, y, z - c * w], [x + c * l + s * 0.003, y + h, z + s * l], [x + c * l - s * 0.003, y + h, z + s * l]], [0, 1, 0], [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]], [mul(q, 0.6), mul(q, 0.6), q, q]); }
    }
    // rüzgâr kulesi: çatının üstünde yükselen, tepesi yarıklı baca; x, z ortası
    function tower(x, z, h) {
      var s = 3.7, y1 = h - 3.4, c = C(0xddc59a), i, k;
      function shell(w, y0, y2, col) { var g = scaled(new THREE.BoxGeometry(w, y2 - y0, w), w / FW, (y2 - y0) / H); g.translate(x, (y0 + y2) / 2, z); geo('u', 'facade', g, col, [3]); }
      shell(s, H - 0.5, y1, c); shell(s + 0.16, y1, h, mul(c, 1.03));
      [[H + 1.3, 0.1], [y1, 0.24], [h, 0.34]].forEach(function (q) { box('u', 'flat', s + q[1], 0.18, s + q[1], x, q[0], z, 1, 0xcdb284); });
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (n) {
        for (i = 0; i < 5; i++) {
          var p = (i - 2) * 0.66, o = s / 2 + 0.085, cx = x + n[0] * o + (n[0] ? 0 : p), cz = z + n[1] * o + (n[0] ? p : 0);
          box('d', 'flat', n[0] ? 0.02 : 0.38, 2.3, n[0] ? 0.38 : 0.02, cx, h - 1.6, cz, 1, function (a, y) { return mul(0x3a2f22, 0.7 + (h - y) * 0.16); });
          box('d', 'flat', n[0] ? 0.05 : 0.5, 0.1, n[0] ? 0.5 : 0.05, cx, h - 0.4, cz, 1, 0xd8c093);
        }
        // iskele kirişleri
        for (k = 0; k < 2; k++) for (i = -1; i < 2; i += 2) { var q = s / 2 + 0.34; box('u', 'wood', n[0] ? 0.7 : 0.11, 0.11, n[0] ? 0.11 : 0.7, x + n[0] * q + (n[0] ? 0 : i * 1.1), H + 2.3 + k * 2, z + n[1] * q + (n[0] ? i * 1.1 : 0), 1, 0x7a5c3c); }
        windowSlot(n, H + 3.4);
      });
      function windowSlot(n, y) { if (y > y1 - 1) return; var o = s / 2 + 0.015; box('d', 'flat', n[0] ? 0.03 : 0.42, 0.95, n[0] ? 0.42 : 0.03, x + n[0] * o, y, z + n[1] * o, 1, 0x2c241b); box('d', 'flat', n[0] ? 0.1 : 0.62, 0.1, n[0] ? 0.62 : 0.1, x + n[0] * o, y - 0.54, z + n[1] * o, 1, 0xcdb284); }
    }
    // pazar tezgâhı: çizgili tente, baharat çuvalları; x,z,w,d tezgâhın kutusu
    function stall(x, z, w, d, tone) {
      var along = w >= d, L = along ? w : d, W = along ? d : w, cx = x + w / 2, cz = z + d / 2, R = dice(x * 5 + z * 3), i, n, b = bin('u', 'cloth'), spice = [0xb5542c, 0xc9952f, 0x7d8a45, 0x8c4a3a, 0xd9c9a0, 0x6a4a35];
      function put(kind, mat, l, h, t, p, y, q, c, uv) { box(kind, mat, along ? l : t, h, along ? t : l, cx + (along ? p : q), y, cz + (along ? q : p), uv, c); }
      function at(p, y, q) { return [cx + (along ? p : q), y, cz + (along ? q : p)]; }
      put('u', 'wood', L, 0.07, W, 0, 0.84, 0, 0x9c7a50, 1.4); put('u', 'wood', L - 0.08, 0.76, 0.05, 0, 0.42, W / 2 - 0.06, foot(0x86663f), 1.4); put('u', 'wood', L - 0.08, 0.76, 0.05, 0, 0.42, -W / 2 + 0.06, foot(0x86663f), 1.4);
      [-1, 1].forEach(function (k) { put('u', 'wood', 0.05, 0.76, W - 0.1, k * (L / 2 - 0.06), 0.42, 0, foot(0x86663f), 1.4); [-1, 1].forEach(function (m) { put('u', 'wood', 0.08, 2.5 + (m > 0 ? 0 : 0.25), 0.08, k * (L / 2 - 0.05), 1.25 + (m > 0 ? 0 : 0.125), m * (W / 2 + 0.06), 0x77593a, 1.4); }); });
      n = Math.round((L + 0.5) / 0.44);
      for (i = 0; i < n; i++) {
        var p0 = -(L + 0.5) / 2 + i * (L + 0.5) / n, p1 = p0 + (L + 0.5) / n, c = C(i % 2 ? 0xe0d4b8 : tone), o = W / 2 + 0.38, uv = [[0, 0], [0.4, 0], [0.4, 1], [0, 1]], nn = along ? [0, 0.97, 0.24] : [0.24, 0.97, 0];
        quad(b, [at(p0, 2.42, o), at(p1, 2.42, o), at(p1, 2.84, -o), at(p0, 2.84, -o)], nn, uv, c);
        quad(b, [at(p0, 2.22, o), at(p1, 2.22, o), at(p1, 2.42, o), at(p0, 2.42, o)], along ? [0, 0, 1] : [1, 0, 0], uv, mul(c, 0.9));
      }
      n = Math.floor(L / 0.62);
      for (i = 0; i < n; i++) {
        var p = -L / 2 + (i + 0.5) * L / n, q = (R() - 0.5) * 0.12, v = at(p, 0, q), sp = spice[Math.floor(R() * 6)];
        turned('d', 'bag', [[0.2, 0.87], [0.26, 0.95], [0.25, 1.1], [0.22, 1.13]], 10, v[0], v[2], mul([2, 1.9, 1.75], 0.9)); var g = new THREE.ConeGeometry(0.23, 0.2, 10); g.translate(v[0], 1.2, v[2]); geo('d', 'flat', g, mul(sp, 0.9 + R() * 0.25));
      }
      hitBox(x, x + w, 0, 0.9, z, z + d); solid(x, x + w, z, z + d, 0, 0.95);
    }
    // kağnı: iki büyük tahta teker, üstünde çuval ve rulo halı; x,z,w,d taban kutusu, oku batıya bakar
    function cart(x, z, w, d) {
      var cx = x + w / 2, cz = z + d / 2, i, k, g, wd = 0x8a6a44, R = dice(x + z * 9), bx = x + w * 0.24, bw = w * 0.76, mx = bx + bw / 2;
      box('u', 'wood', bw, 0.1, d - 0.5, mx, 0.78, cz, 1.3, wd);
      [-1, 1].forEach(function (s) {
        box('u', 'wood', bw, 0.34, 0.06, mx, 1.0, cz + s * (d / 2 - 0.27), 1.3, mul(wd, 0.94)); box('u', 'wood', w * 0.62, 0.09, 0.09, x + w * 0.31, 0.72, cz + s * (d / 2 - 0.42), 1.4, mul(wd, 0.8));
        var zz = cz + s * (d / 2 - 0.09), r = 0.62; g = new THREE.TorusGeometry(r - 0.06, 0.065, 6, 22); g.translate(mx, r, zz); geo('u', 'wood', g, foot(mul(wd, 0.72)));
        for (k = 0; k < 4; k++) { g = scaled(new THREE.BoxGeometry(0.07, r * 1.84, 0.05), 0.1, 1); g.rotateZ(k * 0.7854 + 0.2); g.translate(mx, r, zz); geo('u', 'wood', g, mul(wd, 0.82)); }
        g = new THREE.CylinderGeometry(0.12, 0.12, 0.17, 10); g.rotateX(Math.PI / 2); g.translate(mx, r, zz); geo('d', 'flat', g, 0x5a4630); g = new THREE.CylinderGeometry(r, r, 0.12, 8); g.rotateX(Math.PI / 2); g.translate(mx, r, zz); hit(g);
      });
      box('u', 'wood', 0.1, 0.1, d - 0.2, mx, 0.62, cz, 1.4, mul(wd, 0.7)); box('u', 'wood', 0.08, 0.72, 0.08, x + w * 0.1, 0.36, cz, 1.4, foot(mul(wd, 0.8)));
      var tones = [0xa65a42, 0x54787a, 0xc9a25e, 0x7b4a3a];
      for (i = 0; i < 3; i++) { g = scaled(new THREE.CylinderGeometry(0.15, 0.15, bw * 0.92, 10), 1, 2); g.rotateZ(Math.PI / 2); g.translate(mx, 0.98 + (i === 2 ? 0.25 : 0), cz + (i === 2 ? -0.1 : i * 0.32 - 0.3)); geo('u', 'flat', g, tones[Math.floor(R() * 4)]); [-1, 1].forEach(function (e) { g = new THREE.CylinderGeometry(0.155, 0.155, 0.05, 10); g.rotateZ(Math.PI / 2); g.translate(mx + e * bw * 0.36, 0.98 + (i === 2 ? 0.25 : 0), cz + (i === 2 ? -0.1 : i * 0.32 - 0.3)); geo('d', 'flat', g, 0xe0d4b8); }); }
      for (i = 0; i < 2; i++) { g = new THREE.SphereGeometry(0.3, 10, 7); g.scale(1, 0.72, 0.85); g.translate(bx + 0.4 + i * (bw - 0.9), 1.06 + i * 0.03, cz + d * 0.19); geo('u', 'bag', g, mul([2.1, 2, 1.85], 0.85 + R() * 0.2)); }
      hitBox(bx, x + w, 0.7, 1.3, z + 0.2, z + d - 0.2); solid(bx, x + w, z, z + d, 0, 1.3); K.props[K.props.length - 1].under = true;
    }
    // kuyu: taş bilezik, çıkrık, kova; x, z ortası
    function well(x, z, r) {
      turned('u', 'blocks', [[r * 1.06, 0], [r, 0.1], [r * 0.97, 0.74], [r * 1.05, 0.76], [r * 1.05, 0.9], [r * 0.7, 0.9], [r * 0.7, 0.3]], 18, x, z, foot(0xe0d0ac));
      tube('d', 'water', r * 0.7, r * 0.7, 0.02, x, 0.42, z, 0x2f5a5a, 18);
      [-1, 1].forEach(function (k) { box('u', 'wood', 0.13, 2.3, 0.13, x + k * r * 0.98, 1.15, z, 1.4, foot(0x77593a)); hitBox(x + k * r * 0.98 - 0.07, x + k * r * 0.98 + 0.07, 0.9, 2.3, z - 0.07, z + 0.07); });
      box('u', 'wood', r * 2.4, 0.13, 0.15, x, 2.34, z, 1.4, 0x6f5234); rod([x - r, 1.72, z], [x + r, 1.72, z], 0.06, 0x8a6a44, 'u'); rod([x, 1.72, z], [x, 1.12, z], 0.014, 0xbfa97c, 'd'); turned('d', 'flat', [[0.1, 0.92], [0.14, 1.14], [0.12, 1.14]], 10, x, z, 0x6a5138);
      drum(r, 0, 0.9, x, z); solid(x - r * 0.93, x + r * 0.93, z - r * 0.93, z + r * 0.93, 0, 0.9); K.props[K.props.length - 1].spots = [[x, z, r]];
    }
    // toprak küpler: x,z,w,d alanını doldurur
    function jars(x, z, w, d) {
      var nx = Math.max(1, Math.round(w / 0.75)), nz = Math.max(1, Math.round(d / 0.75)), i, j, spots = [];
      for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) {
        var px = x + (i + 0.5) * w / nx, pz = z + (j + 0.5) * d / nz, k = hash(px * 3, pz * 5), s = 0.86 + k * 0.26, c = mix(0xb06a43, 0xc79a6a, hash(pz, px)); spots.push([px, pz, 0.24]);
        turned('u', 'flat', [[0.15, 0], [0.2, 0.05], [0.34, 0.38], [0.355, 0.56], [0.27, 0.8], [0.14, 0.92], [0.13, 0.99], [0.19, 1.05], [0.19, 1.08], [0.12, 1.08], [0.1, 0.9]].map(function (p) { return [p[0], p[1] * s]; }), 14, px, pz, foot(c, 0.6));
        turned('d', 'flat', [[0.353, 0.5 * s], [0.362, 0.53 * s], [0.353, 0.56 * s]], 14, px, pz, mul(c, 0.66));
      }
      hitBox(x + 0.04, x + w - 0.04, 0, 0.9, z + 0.04, z + d - 0.04); solid(x, x + w, z, z + d, 0, 0.95); K.props[K.props.length - 1].spots = spots;
    }
    // duvarda asılı halı: x, z duvar çizgisinin üstünde, y ortası, nx,nz duvarın baktığı yön
    function carpet(x, y, z, nx, nz, w, h, seed) {
      var P = [[0x8c3b2e, 0xd9b36a, 0x2f4a54], [0x2f4f58, 0xd8c196, 0x9a4632], [0xa06a35, 0x4a2b26, 0xdccba4], [0x6d3630, 0xcfa760, 0x456a66]][seed % 4], b = bin('d', 'cloth'), i; keep.push([x, z, w / 2 + 0.7]); x += nx * T / 2; z += nz * T / 2;
      box('d', 'flat', nx ? 0.027 : w, h, nx ? w : 0.027, x + nx * 0.0135, y, z + nz * 0.0135, 1, mul(P[2], 0.6)); [-1, 1].forEach(function (k) { box('d', 'flat', nx ? 0.07 : 0.045, 0.045, nx ? 0.045 : 0.07, x + nx * 0.035 + (nx ? 0 : k * w * 0.46), y + h / 2 + 0.1, z + nz * 0.035 + (nx ? k * w * 0.46 : 0), 1, 0x3a322a); });
      function put(pts, c, o) { quad(b, pts.map(function (p) { return [x + nx * o + (nx ? 0 : p[0] * nz), y + p[1], z + nz * o + (nx ? -p[0] * nx : 0)]; }), [nx, 0, nz], pts.map(function (p) { return [p[0] * 2, p[1] * 2]; }), C(c)); }
      function rect(a, c, o) { put([[-w / 2 + a, -h / 2 + a], [w / 2 - a, -h / 2 + a], [w / 2 - a, h / 2 - a], [-w / 2 + a, h / 2 - a]], c, o); }
      rect(0, P[2], 0.03); rect(0.07, P[1], 0.034); rect(0.13, P[0], 0.038); rect(0.27, P[2], 0.042); rect(0.31, mul(P[0], 0.86), 0.046);
      for (i = -1; i < 2; i++) [[0.3, P[1]], [0.2, P[2]], [0.09, P[1]]].forEach(function (q, k) { var a = q[0] * w * 0.72, e = q[0] * h * 0.46, cy = i * h * 0.24; put([[0, cy - e], [a, cy], [0, cy + e], [-a, cy]], q[1], 0.05 + k * 0.004); });
      for (i = 0; i < 12; i++) { var p = -w / 2 + (i + 0.5) * w / 12; [-1, 1].forEach(function (k) { put([[p - 0.02, k * h / 2], [p + 0.02, k * h / 2], [p + 0.02, k * (h / 2 + 0.09)], [p - 0.02, k * (h / 2 + 0.09)]], 0xdccfae, 0.03); }); }
      var t = [x + nx * 0.05, y + h / 2 + 0.1, z + nz * 0.05]; rod([t[0] - nz * w * 0.55, t[1], t[2] - nx * w * 0.55], [t[0] + nz * w * 0.55, t[1], t[2] + nx * w * 0.55], 0.022, 0x5a4630, 'd');
    }
    /* gölgelik bezi: her köşesi en yakın duvara halatla bağlanır, 4,5 m içinde duvar yoksa altına direk dikilir.
       Duvardan yarım metre içeride bırak ki halatı görünsün. Gölge düşürür, mermiyi tutmaz */
    function sail(x, z, w, d, y, tone) {
      air.push([x + w / 2, z + d / 2, Math.hypot(w, d) / 2 + 0.8]);
      later.push(function () { stretch(x, z, w, d, y, tone); });
    }
    function stretch(x, z, w, d, y, tone) {
      var b = bin('u', 'cloth'), n = 6, i, j, c = C(tone), pale = mix(tone, 0xe6dcc4, 0.35);
      function Y(u, v) { return y - 0.62 * (1 - Math.pow(2 * u - 1, 2)) * (0.55 + 0.45 * (1 - Math.pow(2 * v - 1, 2))) - 0.16 * v; }
      for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
        var u0 = i / n, u1 = (i + 1) / n, v0 = j / n, v1 = (j + 1) / n, q = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], sl = (Y(u1, v0) - Y(u0, v0)) / (w / n), l = Math.sqrt(1 + sl * sl);
        quad(b, q.map(function (p) { return [x + p[0] * w, Y(p[0], p[1]), z + p[1] * d]; }), [-sl / l, 1 / l, 0], q.map(function (p) { return [p[0] * w, p[1] * d]; }), (w > d ? i : j) % 2 ? c : pale);
      }
      [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(function (p) { var a = [x + p[0] * w, Y(p[0], p[1]), z + p[1] * d], q = wallNear(a[0], a[2], 4.5), e;
        box('d', 'flat', 0.09, 0.05, 0.09, a[0], a[1], a[2], 1, 0x3f3830);
        if (q) { e = [q[0], Math.min(H - 0.12, a[1] + 0.1 + Math.hypot(q[0] - a[0], q[1] - a[2]) * 0.14), q[1]]; rod(a, e, 0.02, 0xb9a47c, 'u'); box('d', 'flat', 0.14, 0.14, 0.14, e[0], e[1], e[2], 1, 0x3f3830); }
        else { box('u', 'wood', 0.12, a[1] + 0.12, 0.12, a[0], (a[1] + 0.12) / 2, a[2], 1.4, foot(0x77593a)); hitBox(a[0] - 0.06, a[0] + 0.06, 0, a[1], a[2] - 0.06, a[2] + 0.06); solid(a[0] - 0.08, a[0] + 0.08, a[2] - 0.08, a[2] + 0.08, 0, a[1]); }
      });
    }
    // bölge bayrağı: duvarda asılı, uzaktan okunan büyük harf. x, z duvar çizgisinin üstünde, y ortası
    function banner(ch, x, y, z, nx, nz, w, h) {
      keep.push([x, z, w / 2 + 0.85]); air.push([x, z, 2.2]);
      later.push(function () {
        var px = x + nx * T / 2, pz = z + nz * T / 2, dark = roofed(x + nx, z + nz), key = ch + (dark ? 1 : 0), m = banners[key], g, top = y + h / 2;
        if (!m) { m = banners[key] = new THREE.MeshLambertMaterial({ map: K.bannerTexture(ch), alphaTest: 0.5, side: THREE.DoubleSide, emissive: dark ? 0x6a6258 : 0x2c2a26 }); m.emissiveMap = m.map; m.userData.ownMap = true; }
        g = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); g.position.set(px + nx * 0.09, y, pz + nz * 0.09); g.rotation.y = Math.atan2(nx, nz); g.receiveShadow = true; g.userData.noHit = true; K.worldRoot.add(g);
        rod([px + nx * 0.1 - nz * (w / 2 + 0.12), top, pz + nz * 0.1 - nx * (w / 2 + 0.12)], [px + nx * 0.1 + nz * (w / 2 + 0.12), top, pz + nz * 0.1 + nx * (w / 2 + 0.12)], 0.032, 0x6b4f33, 'u');
        [-1, 1].forEach(function (k) { box('d', 'flat', nx ? 0.13 : 0.05, 0.05, nx ? 0.05 : 0.13, px + nx * 0.065 + (nx ? 0 : k * w * 0.42), top, pz + nz * 0.065 + (nx ? k * w * 0.42 : 0), 1, 0x3a322a); });
      });
    }
    // duvara tırmanan çiçekli sarmaşık: x, z duvar çizgisinde ortası; w en, h boy; yerden başlar
    function vine(x, z, nx, nz, w, h, seed) {
      keep.push([x, z, w / 2 + 0.5]);
      var R = dice((seed || 1) * 11 + x), b = bin('d', 'vine'), px = x + nx * T / 2, pz = z + nz * T / 2, n = Math.round(w * h * 3.6), i, k;
      function at(u, y, o) { return [px + nx * o + nz * u, y, pz + nz * o + nx * u]; }
      for (i = 0; i < 3; i++) {                     // gövdeler
        var u0 = (i - 1) * w * 0.13, u1 = (i - 1) * w * 0.3 + (R() - 0.5) * 0.3, prev = at(u0, 0, 0.1);
        for (k = 1; k <= 5; k++) { var t = k / 5, q = at(u0 + (u1 - u0) * t + Math.sin(t * 5 + i * 2) * 0.1, h * 0.85 * t, 0.06); rod(prev, q, 0.035 - t * 0.02, 0x6f5638, 'd'); prev = q; }
      }
      for (i = 0; i < n; i++) {                     // yukarıda geniş, aşağıda seyrek
        var v = Math.pow((i + R()) / n, 0.72), y = 0.25 + v * (h - 0.25), half = w / 2 * (0.5 + 0.55 * v) * (0.72 + 0.28 * Math.sin(v * 9 + (seed || 1))), u = (R() * 2 - 1) * half, s = 0.3 + R() * 0.2, a = R() * 6.283, o = 0.05 + R() * 0.2, cell = R() < 0.5 ? 0.5 : 0, c = mul([1, 1, 1], 0.74 + v * 0.22 + R() * 0.16), cs = Math.cos(a) * s, sn = Math.sin(a) * s;
        quad(b, [[-cs + sn, -sn - cs], [cs + sn, sn - cs], [cs - sn, sn + cs], [-cs - sn, -sn + cs]].map(function (p) { return at(u + p[0], Math.max(0.05, y + p[1]), Math.max(0.02, o - p[1] * 0.16)); }), [nx * 0.86, 0.5, nz * 0.86], [[cell, 0], [cell + 0.5, 0], [cell + 0.5, 1], [cell, 1]], c);
      }
    }
    // tavandaki açıklıktan inen güneş huzmesi: x, z, w, d açıklık, y tavanın altı; güneşin yönünü izler
    function beam(x, z, w, d, y) {
      later.push(function () {
        var s = K.sun.position.clone().sub(K.sun.target.position), kx = -s.x / s.y, kz = -s.z / s.y, b = bin('d', 'beam'), along, i, j, r;
        function P(u, v, h) { var t = y - h; return [x + u * w + kx * t, h, z + v * d + kz * t]; }
        function glow(e, h, k) { var f = Math.sin(Math.PI * Math.max(0, Math.min(1, e))) * (0.16 + 0.84 * h / y) * k; return [f, f * 0.84, f * 0.58]; }
        for (along = 0; along < 2; along++) {
          var n = Math.max(3, Math.round((along ? w : d) / 1.1));
          for (i = 0; i < n; i++) {
            var c = (i + 0.5) / n, k = 0.0028 * (0.45 + 0.55 * Math.sin(Math.PI * c)) * (0.7 + hash(i * 3 + x, along + z) * 0.6);
            for (j = 0; j < 6; j++) for (r = 0; r < 3; r++) {
              var e0 = j / 6, e1 = (j + 1) / 6, h0 = y * r / 3 + 0.02, h1 = y * (r + 1) / 3;
              quad(b, along ? [P(c, e0, h0), P(c, e1, h0), P(c, e1, h1), P(c, e0, h1)] : [P(e0, c, h0), P(e1, c, h0), P(e1, c, h1), P(e0, c, h1)], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [glow(e0, h0, k), glow(e1, h0, k), glow(e1, h1, k), glow(e0, h1, k)]);
            }
          }
        }
      });
    }

    return { zone: zone, column: column, arcade: arcade, pool: pool, tower: tower, stall: stall, cart: cart, well: well, jars: jars, carpet: carpet, sail: sail, banner: banner, vine: vine, beam: beam, gate: gate, roof: roof, car: car, sandbags: sandbags, sign: sign, groundText: groundText, site: site, trims: trims, palm: palm, house: house, minaret: minaret, box: box, finish: finish };
  };
})();
