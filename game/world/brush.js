/* BASIC-STRIKE · Harita motoru: çizim aracı
   Harita parçaları (maps/parts/) görüntüyü K.brush() ile çizer. Ortak görsel kurallar burada uygulanır (README: "Haritaların görsel kuralları"):
   doku ölçüsü metreye bağlıdır, her cismin dibi koyulaşır, yere değen her şeyin altında yumuşak gölge olur, renkler köşe rengiyle verilir.
   Aynı malzemeden parçalar tek çizimde birleşir; büyük haritada 72 metrelik bölgelere ayrılır ki görünmeyen kısım çizilmesin.
   boyalı metal parça 'steel' ile çizilir: görünüşü 'flat' ile aynıdır, mermi orada metal izi bırakır (game/effects/surfaces.js).
   tür (kind): s mermiyi tutan parça · u gölge düşüren süs · d ince süs · f uzak bina. Ayrıntılı parçayı 'u' ile çiz, mermiyi hitBox tutsun. */
'use strict';

var brush = null, brushMats = null, leafDepth = null, brushWatch = null;      // brushWatch: harita editörü parçaların kapladığı yeri buradan ölçer
function worldBrush() { return brush || (brush = makeBrush()); }

// bir dokunun kapladığı metre
var BRUSH_TILE = { facade: 9.2, blocks: 9.2, plaster: 2, flat: 1, steel: 1, wood: 1, wall: 1, brick: 2, white: 2, conc: 2, slab: 4, floor: 4, tile: 2, stone: 2, setts: 2.4, straw: 1.5, sheet: 2, cloth: 1, bag: 1, grass: 6, snow: 5 };
function brushMaterials() {
  if (brushMats) return brushMats;
  function lam(o) { var m = new THREE.MeshLambertMaterial(o); m.vertexColors = true; m.shadowSide = THREE.DoubleSide; return m; }
  function decal(o, n) { o.transparent = true; o.depthWrite = false; o.polygonOffset = true; o.polygonOffsetFactor = -n; o.polygonOffsetUnits = -4 * n; return o; }
  var shade = new THREE.MeshBasicMaterial(decal({ color: 0xffffff }, 1)); shade.vertexColors = true;
  brushMats = {
    facade: lam({ map: texFacade }), blocks: lam({ map: texBlocks }), plaster: lam({ map: texPlainPlaster }), flat: lam({ map: texGrain }), steel: lam({ map: texGrain, userData: { hole: 'metal' } }), wood: lam({ map: texPlanks }),
    brick: lam({ map: texBrickRed }), white: lam({ map: texBrickWhite }), conc: lam({ map: texConcreteClean }), slab: lam({ map: texTileFloor }), floor: lam({ map: texWarehouseFloor }),
    tile: lam({ map: texRoofTile, side: THREE.DoubleSide }), stone: lam({ map: texAshlar }), setts: lam({ map: texCobble }), straw: lam({ map: texStraw }), sheet: lam({ map: texMetalCrate }), grass: lam({ map: texGrass }), snow: lam({ map: texSnow }),
    cloth: lam({ map: texGrain, side: THREE.DoubleSide }), leaf: lam({ map: texFoliage, side: THREE.DoubleSide, alphaTest: 0.45 }), bag: lam({ map: texSandbag }),
    water: waterMaterial(), paint: lam(decal({ map: texGrain }, 2)), shade: shade, glow: new THREE.MeshBasicMaterial({ vertexColors: true }), hit: new THREE.MeshBasicMaterial()
  };
  return brushMats;
}

function makeBrush() {
  var bins = {}, X = null, colors = {}, T = WALL_T, CH = 72;

  // ---------- renk ve rastgelelik ----------
  function C(hex) { if (typeof hex !== 'number') return hex || [1, 1, 1]; var c = colors[hex]; if (!c) { c = new THREE.Color(hex).convertSRGBToLinear(); c = colors[hex] = [c.r, c.g, c.b]; } return c; }
  function mul(c, k) { c = C(c); return [c[0] * k, c[1] * k, c[2] * k]; }
  function mix(a, b, t) { a = C(a); b = C(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function hash(a, b) { var h = Math.imul(Math.round(a * 16) | 0, 374761393) + Math.imul(Math.round((b || 0) * 16) | 0, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function dice(seed) { var n = 0; return function () { return hash(seed * 1.37 + 5.1, ++n * 3.19 + seed); }; }
  function smooth(x, z, s) {                        // yumuşak gürültü 0..1, s metre
    var fx = x / s, fz = z / s, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  // ---------- kovalar ----------
  function bin(kind, mat, x, z) {
    var k = kind + '|' + mat + (kind === 'f' ? '' : '|' + Math.round(x / CH) + ',' + Math.round(z / CH));
    return bins[k] || (bins[k] = { kind: kind, mat: mat, pos: [], nor: [], uv: [], col: [], idx: [], n: mat === 'shade' || mat === 'paint' ? 4 : 3 });
  }
  // yerel çizim: fn içindeki her şey (x, z) noktasına taşınır ve rot kadar döner
  function at(x, z, rot, fn, y) { var old = X; X = { x: x, y: y || 0, z: z, c: Math.cos(rot || 0), s: Math.sin(rot || 0) }; try { fn(); } finally { X = old; } }
  function P(x, y, z) { return X ? [X.x + x * X.c + z * X.s, y + X.y, X.z - x * X.s + z * X.c] : [x, y, z]; }
  function N(x, y, z) { return X ? [x * X.c + z * X.s, y, -x * X.s + z * X.c] : [x, y, z]; }
  function quad(kind, mat, p, n, uv, c) {           // p: sırayla dört köşe · c: tek renk ya da köşe başına renk
    p = p.map(function (q) { return P(q[0], q[1], q[2]); }); n = N(n[0], n[1], n[2]);
    if (typeof c === 'number') c = C(c);
    var b = bin(kind, mat, p[0][0], p[0][2]), o = b.pos.length / 3, i, k, one = typeof c[0] === 'number' && !(c.length === 4 && c[0] > 9), u = BRUSH_TILE[mat] || 1;
    if (!uv) uv = Math.abs(n[1]) > 0.7 ? p.map(function (q) { return [q[0], -q[2]]; }) : Math.abs(n[0]) > Math.abs(n[2]) ? p.map(function (q) { return [q[2], q[1]]; }) : p.map(function (q) { return [q[0], q[1]]; });
    for (i = 0; i < 4; i++) { if (brushWatch) brushWatch(p[i]); b.pos.push(p[i][0], p[i][1], p[i][2]); b.nor.push(n[0], n[1], n[2]); b.uv.push(uv[i][0] / u, uv[i][1] / u); k = one ? c : C(c[i]); b.col.push(k[0], k[1], k[2]); if (b.n === 4) b.col.push(k[3] === undefined ? 1 : k[3]); }
    var ax = p[1][0] - p[0][0], ay = p[1][1] - p[0][1], az = p[1][2] - p[0][2], bx = p[2][0] - p[0][0], by = p[2][1] - p[0][1], bz = p[2][2] - p[0][2];
    if ((ay * bz - az * by) * n[0] + (az * bx - ax * bz) * n[1] + (ax * by - ay * bx) * n[2] >= 0) b.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    else b.idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
  }
  /* c: renk ya da (x, y, z) alan fonksiyon (yerel ölçüyle). Zemine yakın köşeler kendiliğinden koyulaşır
     skip: çizilmeyecek kutu yüzleri (0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z) */
  function geo(kind, mat, g, c, skip) {
    var A = g.attributes, i, k, n = A.position.count, fn = typeof c === 'function', q = fn ? null : C(c), p0 = P(A.position.getX(0), 0, A.position.getZ(0)), b = bin(kind, mat, p0[0], p0[2]), o = b.pos.length / 3, ao = mat !== 'glow' && mat !== 'hit' && mat !== 'leaf' && kind !== 'f';
    for (i = 0; i < n; i++) {
      var x = A.position.getX(i), y = A.position.getY(i), z = A.position.getZ(i), p = P(x, y, z), m = N(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)), d = ao && p[1] < 0.45 ? 0.74 + 0.26 * Math.max(0, p[1]) / 0.45 : 1;
      k = fn ? C(c(x, y, z, A.normal.getY(i))) : q; if (brushWatch) brushWatch(p);
      b.pos.push(p[0], p[1], p[2]); b.nor.push(m[0], m[1], m[2]); b.uv.push(A.uv ? A.uv.getX(i) : 0, A.uv ? A.uv.getY(i) : 0); b.col.push(k[0] * d, k[1] * d, k[2] * d); if (b.n === 4) b.col.push(k[3] === undefined ? 1 : k[3]);
    }
    if (g.index) for (i = 0; i < g.index.count; i++) { if (skip && skip.indexOf(Math.floor(i / 6)) >= 0) continue; b.idx.push(g.index.getX(i) + o); } else for (i = 0; i < n; i++) b.idx.push(i + o);
    g.dispose();
  }
  // düz yüzlü şekillerde doku ölçüsünü konumdan verir (Extrude, Lathe dışı): her üçgenin yönüne göre
  function metric(g, mat) {
    var h = g.index ? g.toNonIndexed() : g, A = h.attributes, u = BRUSH_TILE[mat] || 1, uv = new Float32Array(A.position.count * 2), i;
    if (h !== g) g.dispose();
    for (i = 0; i < A.position.count; i++) {
      var nx = Math.abs(A.normal.getX(i)), ny = Math.abs(A.normal.getY(i)), nz = Math.abs(A.normal.getZ(i)), x = A.position.getX(i), y = A.position.getY(i), z = A.position.getZ(i);
      uv[i * 2] = (ny > nx && ny > nz ? x : nx > nz ? z : x) / u; uv[i * 2 + 1] = (ny > nx && ny > nz ? z : y) / u;
    }
    h.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return h;
  }
  // kutu; x, y, z ortası · rx: önce x ekseninde eğim
  function box(kind, mat, w, h, d, x, y, z, c, skip, rx, rz) {
    var g = boxGeo(w, h, d, 1 / (BRUSH_TILE[mat] || 1)); if (mat === 'wood') grainAlong(g, w, h, d);
    if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); geo(kind, mat, g, c, skip);
  }
  function cyl(kind, mat, r0, r1, h, x, y, z, c, seg, open) {      // r0 alt, r1 üst yarıçap; y ortası
    var g = new THREE.CylinderGeometry(r1, r0, h, seg || 12, 1, !!open), uv = g.attributes.uv, u = BRUSH_TILE[mat] || 1, i, per = Math.max(1, Math.round(6.283 * r0 / u)); for (i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * per, uv.getY(i) * h / u);
    g.translate(x, y, z); geo(kind, mat, g, c);
  }
  function lathe(kind, mat, prof, seg, x, z, c) {   // prof: [yarıçap, yükseklik] listesi, alttan üste
    var g = new THREE.LatheGeometry(prof.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), seg), uv = g.attributes.uv, pos = g.attributes.position, u = BRUSH_TILE[mat] || 1, r = 0, i; prof.forEach(function (p) { r = Math.max(r, p[0]); });
    var per = Math.max(1, Math.round(6.283 * r / u)); for (i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * per, pos.getY(i) / u);
    g.translate(x, 0, z); geo(kind, mat, g, c);
  }
  function extrude(kind, mat, shape, depth, c, place, seg) { var g = metric(new THREE.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: false, curveSegments: seg || 8 }), mat); if (place) place(g); geo(kind, mat, g, c); }
  function rod(kind, mat, A, B, r, c, seg) {
    var a = new THREE.Vector3(A[0], A[1], A[2]), v = new THREE.Vector3(B[0], B[1], B[2]).sub(a), g = new THREE.CylinderGeometry(r, r, v.length(), seg || 5, 1, true);
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()))); a.addScaledVector(v, 0.5); g.translate(a.x, a.y, a.z); geo(kind, mat, g, c);
  }
  // görünmez mermi engeli
  function hitBox(x0, x1, y0, y1, z0, z1) { var g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); geo('s', 'hit', g, [1, 1, 1]); }
  function hitGeo(g) { geo('s', 'hit', g, [1, 1, 1]); }
  // oyuncunun çarptığı kutu; roof: altından geçilir, mini haritada çizilmez
  function solid(x0, x1, z0, z1, y0, y1, roof) { var p = { x0: x0, x1: x1, z0: z0, z1: z1, y0: y0, y1: y1 }; if (roof) p.roof = true; props.push(p); }

  // ---------- duvar kenarları (ızgara kurulduktan sonra) ----------
  // yürünen yerle duvarın birleştiği kenarlar: x,z başlangıç, d yönü, n içeri bakan yön
  function edges() {
    var out = [], i, j, s, j0, i0;
    function side(p, q) { return p === q ? 0 : p ? -1 : 1; }
    for (i = GX; i <= GX + GW; i++) for (j = GZ; j < GZ + GD; j++) {
      s = side(walkable(i - 1, j), walkable(i, j)); if (!s) continue;
      j0 = j; while (j + 1 < GZ + GD && side(walkable(i - 1, j + 1), walkable(i, j + 1)) === s) j++;
      out.push({ x: i, z: j0, len: j + 1 - j0, dx: 0, dz: 1, nx: s, nz: 0 });
    }
    for (j = GZ; j <= GZ + GD; j++) for (i = GX; i < GX + GW; i++) {
      s = side(walkable(i, j - 1), walkable(i, j)); if (!s) continue;
      i0 = i; while (i + 1 < GX + GW && side(walkable(i + 1, j - 1), walkable(i + 1, j)) === s) i++;
      out.push({ x: i0, z: j, len: i + 1 - i0, dx: 1, dz: 0, nx: 0, nz: s });
    }
    return out;
  }
  // kenarın u metresindeki hücre; in 0,1,2… yürünen tarafa, -1,-2… binanın içine doğru
  function walk(e, u, i) { return e.dx ? walkable(e.x + u, e.nz > 0 ? e.z + i : e.z - 1 - i) : walkable(e.nx > 0 ? e.x + i : e.x - 1 - i, e.z + u); }
  function corner(e, u) { return walk(e, u, 0) ? (walk(e, u, -1) ? 1 : 0) : -1; }          // 1 dışa dönen köşe, -1 içe dönen köşe
  function pt(e, u, out, y) { return [e.x + e.dx * u + e.nx * out, y, e.z + e.dz * u + e.nz * out]; }
  function eu(e, u) { return e.dx ? e.x + u : e.z + u; }
  // kenara dayalı kutu: u ortası, w genişlik, y ortası, t kalınlık, out duvar yüzünden uzaklık
  function on(kind, mat, e, u, w, y, h, t, out, c, skip) { var p = pt(e, u, T / 2 + out + t / 2, y), s = [e.nx > 0 ? 1 : e.nx < 0 ? 0 : e.nz > 0 ? 5 : 4]; box(kind, mat, e.dx ? w : t, h, e.dx ? t : w, p[0], p[1], p[2], c, skip ? s.concat(skip) : s); }
  // duvar yüzeyi: u0..u1, y0..y1; clo alt, chi üst rengi
  function face(kind, mat, e, u0, u1, y0, y1, out, clo, chi, uv) {
    var o = T / 2 + out; quad(kind, mat, [pt(e, u0, o, y0), pt(e, u1, o, y0), pt(e, u1, o, y1), pt(e, u0, o, y1)], [e.nx, 0, e.nz], uv || [[eu(e, u0), y0], [eu(e, u1), y0], [eu(e, u1), y1], [eu(e, u0), y1]], [C(clo), C(clo), C(chi), C(chi)]);
  }
  // kenara oturan şekil: x sağa, y yukarı, z dışarı
  function stick(kind, mat, g, e, u, y, out, c) { var p = pt(e, u, T / 2 + out, y); g.rotateY(Math.atan2(e.nx, e.nz)); g.translate(p[0], p[1], p[2]); geo(kind, mat, g, c); }

  /* bütün duvarları giydirir: 2 metrelik dilimler, dipte ve iç köşede koyulaşma, yumuşak ton farkı
     bands: [{ y0, y1, mat, color }] · color sabit ya da (e, u, y) alan fonksiyon */
  function skin(list, bands) {
    list.forEach(function (e) {
      var c0 = corner(e, -1), c1 = corner(e, e.len), a = c0 > 0 ? -T / 2 : 0, b = e.len + (c1 > 0 ? T / 2 : 0), us = [a], u;
      for (u = 0; u < e.len; u += 2) { if (u > a + 0.3) us.push(u); if (u === 0 && c0 < 0) us.push(0.9); }
      if (c1 < 0 && us[us.length - 1] > e.len - 1.1) us.pop(); if (c1 < 0) us.push(e.len - 0.9); us.push(b);
      function k(u, y) {
        var d = 1; if (c0 < 0) d *= 1 - 0.3 * Math.max(0, 1 - Math.max(0, u - T / 2) / 1.1); if (c1 < 0) d *= 1 - 0.3 * Math.max(0, 1 - Math.max(0, e.len - T / 2 - u) / 1.1);
        return d * (y < 0.05 ? 0.72 : 1) * (0.93 + smooth(eu(e, u) + e.x * 3 + 700, y * 1.5 + e.z + 700, 5) * 0.14);
      }
      for (var i = 0; i + 1 < us.length; i++) bands.forEach(function (q) {
        var p = us[i], r = us[i + 1], o = T / 2, f = function (u, y) { return mul(typeof q.color === 'function' ? q.color(e, u, y) : q.color, k(u, y)); }, ys = q.y0 < 0.05 && q.y1 > 0.6 ? [q.y0, 0.45, q.y1] : [q.y0, q.y1], j;
        for (j = 0; j + 1 < ys.length; j++) quad('u', q.mat, [pt(e, p, o, ys[j]), pt(e, r, o, ys[j]), pt(e, r, o, ys[j + 1]), pt(e, p, o, ys[j + 1])], [e.nx, 0, e.nz], [[eu(e, p), ys[j]], [eu(e, r), ys[j]], [eu(e, r), ys[j + 1]], [eu(e, p), ys[j + 1]]], [f(p, ys[j]), f(r, ys[j]), f(r, ys[j + 1]), f(p, ys[j + 1])]);
      });
    });
  }
  // motorun düz duvarı ve zemini mermi hesabı için kalır, yerine brush'ın çizdiği görünür
  function hideEngine() { worldMats.floorMap.repeat.set(1, 1); worldRoot.children.forEach(function (m) { if (m.isMesh && (m.material === worldMats.wall || m.material === worldMats.floor || m.userData.pad)) m.visible = false; }); }

  /* zemin: mat dokusu, tone(x, z) renk; büyük ve yumuşak ton farkıyla doku tekrarı gizlenir
     outer verilirse duvarların dışı da onunla döşenir */
  function ground(mat, tone, outer) {
    var st = ROOMS.every(function (r) { return !(r.x % 2 || r.z % 2 || r.w % 2 || r.d % 2); }) && GX % 2 === 0 && GZ % 2 === 0 ? 2 : 1, i, j, up = [0, 1, 0];
    function t(x, z) { return mul(tone(x, z), 0.88 + smooth(x + 900, z + 900, 9) * 0.17 + smooth(x + 300, z + 700, 3.3) * 0.07); }
    for (j = GZ; j < GZ + GD; j += st) for (i = GX; i < GX + GW; i += st) if (walkable(i, j)) quad('d', mat, [[i, 0, j], [i + st, 0, j], [i + st, 0, j + st], [i, 0, j + st]], up, null, [t(i, j), t(i + st, j), t(i + st, j + st), t(i, j + st)]);
    if (outer) quad('f', outer[0], [[GX - 90, -0.03, GZ - 90], [GX + GW + 90, -0.03, GZ - 90], [GX + GW + 90, -0.03, GZ + GD + 90], [GX - 90, -0.03, GZ + GD + 90]], up, null, C(outer[1]));
  }
  // yumuşak temas gölgesi: duvar dipleri ve yerde duran her engel
  function contact() {
    var up = [0, 1, 0], y = 0.012, uv = [[0, 0], [1, 0], [1, 1], [0, 1]], a = [0.02, 0.015, 0.01, 0.46], n = [0.02, 0.015, 0.01, 0], cs = [a, a, n, n];
    lineSegs.forEach(function (s) { var w = 0.6; quad('d', 'shade', [[s.ax, y, s.az], [s.bx, y, s.bz], [s.bx + s.nx * w, y, s.bz + s.nz * w], [s.ax + s.nx * w, y, s.az + s.nz * w]], up, uv, cs); });
    if (!mapLine) edges().forEach(function (e) {
      var w = 0.6, c0 = corner(e, -1) < 0 ? T / 2 : -T / 2, c1 = corner(e, e.len) < 0 ? e.len - T / 2 : e.len + T / 2, s, p, q;
      for (p = c0; p < c1; p = q) { q = Math.min(c1, p + 24); quad('d', 'shade', [pt(e, p, T / 2, y), pt(e, q, T / 2, y), pt(e, q, T / 2 + w, y), pt(e, p, T / 2 + w, y)], up, uv, cs); }
    });
    props.forEach(function (p) {
      if (p.y0 > 0.05 || p.roof || p.x1 - p.x0 < 0.2 || p.z1 - p.z0 < 0.2) return;
      if (p.y1 === 0.95 && p.x1 - p.x0 === 1 && p.z1 - p.z0 === 1) {      // varil: yuvarlak gölge
        for (var t = 0, cx = p.x0 + 0.5, cz = p.z0 + 0.5; t < 14; t++) { var s0 = t * 0.4488, s1 = s0 + 0.4488; quad('d', 'shade', [[cx + Math.cos(s0) * 0.4, y, cz + Math.sin(s0) * 0.4], [cx + Math.cos(s1) * 0.4, y, cz + Math.sin(s1) * 0.4], [cx + Math.cos(s1) * 0.85, y, cz + Math.sin(s1) * 0.85], [cx + Math.cos(s0) * 0.85, y, cz + Math.sin(s0) * 0.85]], up, uv, cs); }
        return;
      }
      if (p.spots) {                                  // yuvarlak cisimler: [x, z, yarıçap] listesi
        p.spots.forEach(function (q) { for (var t = 0; t < 14; t++) { var s0 = t * 0.4488, s1 = s0 + 0.4488, r0 = q[2] * 0.8, r1 = q[2] + 0.38; quad('d', 'shade', [[q[0] + Math.cos(s0) * r0, y, q[1] + Math.sin(s0) * r0], [q[0] + Math.cos(s1) * r0, y, q[1] + Math.sin(s1) * r0], [q[0] + Math.cos(s1) * r1, y, q[1] + Math.sin(s1) * r1], [q[0] + Math.cos(s0) * r1, y, q[1] + Math.sin(s0) * r1]], up, uv, cs); } });
        return;
      }
      if (p.ob) { at(p.ob.x, p.ob.z, p.ob.rot, function () { rim(-p.ob.hx, p.ob.hx, -p.ob.hz, p.ob.hz, p.y1 - p.y0); }); return; }
      rim(p.x0, p.x1, p.z0, p.z1, p.y1 - p.y0);
      if (p.under) { var i = 0.06; quad('d', 'shade', [[p.x0 + i, y, p.z0 + i], [p.x1 - i, y, p.z0 + i], [p.x1 - i, y, p.z1 - i], [p.x0 + i, y, p.z1 - i]], up, uv, [a, a, a, a]); }      // altı boş cisim (kağnı): gölge altında da sürer
    });
    function rim(a0, a1, b0, b1, h) {
      var o = Math.min(0.5, 0.2 + h * 0.22), i = Math.min(0.06, (a1 - a0) / 4, (b1 - b0) / 4), x0 = a0 + i, x1 = a1 - i, z0 = b0 + i, z1 = b1 - i, X0 = a0 - o, X1 = a1 + o, Z0 = b0 - o, Z1 = b1 + o;
      [[[x0, z0], [x1, z0], [X1, Z0], [X0, Z0]], [[x0, z1], [x1, z1], [X1, Z1], [X0, Z1]], [[x0, z0], [x0, z1], [X0, Z1], [X0, Z0]], [[x1, z0], [x1, z1], [X1, Z1], [X1, Z0]]].forEach(function (q) { quad('d', 'shade', q.map(function (v) { return [v[0], y, v[1]]; }), up, uv, cs); });
    }
  }
  // yere sürülmüş boya: yer yer aşınmış; c renk, a örtücülük
  function paint(x0, z0, x1, z1, c, a) {
    var w = x1 - x0, d = z1 - z0, nx = Math.max(1, Math.round(w / 0.8)), nz = Math.max(1, Math.round(d / 0.8)), i, j; c = C(c);
    function k(x, z) { return [c[0], c[1], c[2], Math.max(0.08, Math.min(1, a * (0.35 + smooth(x + 77, z + 33, 1.3) * 1.1)))]; }
    for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) { var a0 = x0 + w * i / nx, a1 = x0 + w * (i + 1) / nx, b0 = z0 + d * j / nz, b1 = z0 + d * (j + 1) / nz; quad('d', 'paint', [[a0, 0.016, b0], [a1, 0.016, b0], [a1, 0.016, b1], [a0, 0.016, b1]], [0, 1, 0], null, [k(a0, b0), k(a1, b0), k(a1, b1), k(a0, b1)]); }
  }

  // bütün kovaları sahneye koyar; flushBatches çağırır
  function flush() {
    var M = brushMaterials(), k;
    for (k in bins) {
      var b = bins[k]; if (!b.idx.length) continue;
      var g = new THREE.BufferGeometry(), n = b.pos.length / 3;
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, b.n));
      g.setIndex(n > 65000 ? new THREE.Uint32BufferAttribute(b.idx, 1) : new THREE.Uint16BufferAttribute(b.idx, 1));
      var m = new THREE.Mesh(g, M[b.mat]), flatMat = b.mat === 'glow' || b.mat === 'shade' || b.mat === 'hit';
      m.castShadow = (b.kind === 's' || b.kind === 'u') && !flatMat; m.receiveShadow = b.kind !== 'f' && !flatMat;
      if (b.mat === 'leaf' && b.kind === 'u') m.customDepthMaterial = leafDepth || (leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: texFoliage, alphaTest: 0.45, side: THREE.DoubleSide }));      // gölge de yaprak biçiminde
      if (b.kind !== 's') m.userData.noHit = true;
      if (b.mat === 'hit') m.visible = false;
      if (b.mat === 'paint') m.renderOrder = -2; if (b.mat === 'shade') m.renderOrder = -1;
      worldRoot.add(m);
    }
    bins = {}; brush = null;
  }
  return { C: C, mul: mul, mix: mix, hash: hash, dice: dice, smooth: smooth, at: at, quad: quad, geo: geo, metric: metric, box: box, cyl: cyl, lathe: lathe, extrude: extrude, rod: rod, hitBox: hitBox, hitGeo: hitGeo, solid: solid,
    edges: edges, walk: walk, corner: corner, pt: pt, eu: eu, on: on, face: face, stick: stick, skin: skin, hideEngine: hideEngine, ground: ground, contact: contact, paint: paint, flush: flush, T: T };
}
