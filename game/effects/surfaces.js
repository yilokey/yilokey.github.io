/* BASIC-STRIKE · Yüzey türü
   Merminin değdiği yerde görünen parça tahta mı, metal mi, duvar mı, su mu? Mermi izi buna göre seçilir (decals.js); suda iz olmaz, su fışkırır (water.js).
   Mermiyi görünmez sade kutular tuttuğu için görünen parçaya ayrıca bakılır. Harita açılırken bütün üçgenler 2 metrelik
   karelere dağıtılır; her mermi yalnız kendi karesine bakar, oyun yavaşlamaz. */
'use strict';

var SURF_CELL = 2, SURF_OUT = 0.14, SURF_IN = 0.16;      // kare boyu; yüzey, merminin durduğu yerin ne kadar önünde ve arkasında aranır (metre)
var SURF_WATER = 0.7;                                    // su daha derinde de aranır: kuyunun suyu taş ağzından aşağıdadır
var SURF_LIFT = 0.045, SURF_WIDE = 0.05;                 // bundan çok öne çıkan parçaya iz ancak parça genişse konur (ortadan dört yana SURF_WIDE): ince çubukta havada kalmasın
var surf = null;

// malzeme ya kendi söyler (userData.hole) ya da dokusundan anlaşılır
function surfaceOf(mat) {
  if (mat.userData.hole) return mat.userData.hole;
  var t = mat.map;
  if (t && (t === texPlanks || t === texDoorWood || t === texWoodBarrel)) return 'wood';
  if (t && (t === texBarrel || t === texMetalCrate || t === texGrate)) return 'metal';
  return mat === bmIron ? 'metal' : 'plaster';
}

function buildSurfaces() {
  var list = [], W = Math.ceil(GW / SURF_CELL) + 2, D = Math.ceil(GD / SURF_CELL) + 2, x0 = GX - SURF_CELL, z0 = GZ - SURF_CELL, start = new Int32Array(W * D + 1), items = null, fill = null;
  worldRoot.updateMatrixWorld(true);
  worldRoot.traverse(function (o) {
    if (!o.isMesh || !o.visible) return;
    var m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m.transparent || m.alphaTest) return;            // boya, gölge, yaprak: iz tutmaz
    var P = o.geometry.attributes.position, v = new THREE.Vector3(), pos = new Float32Array(P.count * 3), i;
    for (i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; }
    list.push({ pos: pos, idx: o.geometry.index ? o.geometry.index.array : null, n: o.geometry.index ? o.geometry.index.count : P.count, hole: surfaceOf(m) });
  });
  function cell(v, o, n) { return Math.max(0, Math.min(n - 1, Math.floor((v - o) / SURF_CELL))); }
  // ilk geçişte kareler sayılır, ikincisinde doldurulur
  function pass() {
    for (var k = 0; k < list.length; k++) {
      var L = list[k], p = L.pos, e = 0.2;
      for (var i = 0; i < L.n; i += 3) {
        var a = (L.idx ? L.idx[i] : i) * 3, b = (L.idx ? L.idx[i + 1] : i + 1) * 3, c = (L.idx ? L.idx[i + 2] : i + 2) * 3;
        var ax = Math.min(p[a], p[b], p[c]) - e, bx = Math.max(p[a], p[b], p[c]) + e, az = Math.min(p[a + 2], p[b + 2], p[c + 2]) - e, bz = Math.max(p[a + 2], p[b + 2], p[c + 2]) + e;
        if (bx < x0 || az > z0 + D * SURF_CELL || bz < z0 || ax > x0 + W * SURF_CELL) continue;
        var i1 = cell(bx, x0, W), j1 = cell(bz, z0, D);
        for (var j = cell(az, z0, D); j <= j1; j++) for (var q = cell(ax, x0, W); q <= i1; q++) {
          if (!items) start[j * W + q + 1]++;
          else { var s = fill[j * W + q]++; items[s * 2] = k; items[s * 2 + 1] = i; }
        }
      }
    }
  }
  pass();
  for (var s = 0; s < W * D; s++) start[s + 1] += start[s];
  fill = start.slice(); items = new Int32Array(start[W * D] * 2);
  pass();
  surf = { list: list, start: start, items: items, W: W, D: D, x0: x0, z0: z0 };
}

var _surfRay = new THREE.Ray(), _surfA = new THREE.Vector3(), _surfB = new THREE.Vector3(), _surfC = new THREE.Vector3(), _surfP = new THREE.Vector3();
// en öndeki parça; öne çıkması most'u aşanlar atlanır. Yoksa null
function surfaceFront(point, normal, most) {
  var q = Math.floor((point.x - surf.x0) / SURF_CELL), j = Math.floor((point.z - surf.z0) / SURF_CELL), best = Infinity, hole = '';
  if (q < 0 || j < 0 || q >= surf.W || j >= surf.D) return null;
  _surfRay.origin.copy(point).addScaledVector(normal, SURF_OUT); _surfRay.direction.copy(normal).negate();
  for (var s = surf.start[j * surf.W + q], end = surf.start[j * surf.W + q + 1]; s < end; s++) {
    var L = surf.list[surf.items[s * 2]], i = surf.items[s * 2 + 1];
    _surfA.fromArray(L.pos, (L.idx ? L.idx[i] : i) * 3); _surfB.fromArray(L.pos, (L.idx ? L.idx[i + 1] : i + 1) * 3); _surfC.fromArray(L.pos, (L.idx ? L.idx[i + 2] : i + 2) * 3);
    if (!_surfRay.intersectTriangle(_surfA, _surfB, _surfC, true, _surfP)) continue;
    var d = _surfP.distanceTo(_surfRay.origin);
    if (d > SURF_OUT + (L.hole === 'water' ? SURF_WATER : SURF_IN) || d >= best || SURF_OUT - d > most) continue;
    best = d; hole = L.hole;
  }
  return best === Infinity ? null : { hole: hole, lift: SURF_OUT - best };
}
// point: merminin durduğu yer, normal: yüzeyin baktığı yön. lift: izin konacağı yüzey o noktanın ne kadar önünde
function surfaceAt(point, normal) {
  var none = { hole: 'plaster', lift: 0 }, f = surf && surfaceFront(point, normal, SURF_OUT);
  if (!f) return none;
  if (f.lift <= SURF_LIFT) return f;
  var u = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), wide = true;
  if (Math.abs(normal.y) > 0.9) u.set(1, 0, 0);
  v.crossVectors(normal, u).normalize(); u.crossVectors(v, normal);
  for (var i = 0; i < 4 && wide; i++) {
    var g = surfaceFront(point.clone().addScaledVector(i < 2 ? u : v, i % 2 ? SURF_WIDE : -SURF_WIDE), normal, SURF_OUT);
    wide = !!g && Math.abs(g.lift - f.lift) < 0.015;
  }
  return wide ? f : surfaceFront(point, normal, SURF_LIFT) || { hole: f.hole, lift: 0 };
}