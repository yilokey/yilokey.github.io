/* BASIC-STRIKE · Silah malzemeleri
   Metal, ahşap, polimer, çelik ve mercek malzemeleri ile model parça yardımcıları. */
'use strict';

var mTex = gunTex('#3a414b', '#20242a', 26, true);
var wTex = woodTex();
var bTex = gunTex('#23272c', '#14171a', 30, false);
var oTex = gunTex('#49512f', '#333a22', 18, true);
var kTex = gunTex('#2c3137', '#191d21', 16, false);
function gunColor(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }      // renk yazıldığı gibi görünsün
// parlak metal / lake ahşap: spekülar + yüzey kabartısı gerçekçi ışık kırılması verir
var mMat = new THREE.MeshPhongMaterial({ map: mTex, bumpMap: mTex, bumpScale: 0.0016, specular: 0x6d747d, shininess: 48 });
var wMat = new THREE.MeshPhongMaterial({ map: wTex, bumpMap: wTex, bumpScale: 0.0006, specular: 0x3a2d22, shininess: 40 });      // cilalı ahşap
var blueTex = blueSteelTex();
var blueMat = new THREE.MeshPhongMaterial({ map: blueTex, bumpMap: blueTex, bumpScale: 0.0005, specular: 0x474e56, shininess: 30 });      // kararmış çelik
blueMat.userData.strip = true;             // dokusunda aşınma şeridi var: loft, turn ve slab buna göre kaplar
var bMat = new THREE.MeshPhongMaterial({ map: bTex, bumpMap: bTex, bumpScale: 0.0014, specular: 0x4a5058, shininess: 64 });
var oMat = new THREE.MeshPhongMaterial({ map: oTex, bumpMap: oTex, bumpScale: 0.0012, specular: 0x2b3020, shininess: 20 });
var kMat = new THREE.MeshPhongMaterial({ map: kTex, bumpMap: kTex, bumpScale: 0.0012, specular: 0x353b42, shininess: 28 });
var steelMat = new THREE.MeshPhongMaterial({ color: gunColor(0x9aa1ab), specular: 0xe9f0f8, shininess: 130 });
var steelDarkMat = new THREE.MeshPhongMaterial({ color: gunColor(0x646c76), specular: 0xc9d3de, shininess: 96 });
var steelEnv = steelEnvTex();
var bladeMat = new THREE.MeshPhongMaterial({ color: gunColor(0x7d848c), specular: 0xb9c4cf, shininess: 90, envMap: steelEnv, combine: THREE.MixOperation, reflectivity: 0.34 });
var bladeEdgeMat = new THREE.MeshPhongMaterial({ color: gunColor(0xcfd8e0), specular: 0xffffff, shininess: 160, envMap: steelEnv, combine: THREE.MixOperation, reflectivity: 0.52 });
var satinTex = satinSteelTex();
var satinMat = new THREE.MeshPhongMaterial({ map: satinTex, bumpMap: satinTex, bumpScale: 0.0004, specular: 0x50565c, shininess: 40, envMap: steelEnv, combine: THREE.MixOperation, reflectivity: 0.18 });      // saten paslanmaz (Deagle)
satinMat.userData.strip = true;
var rubTex = rubberTex();
var rubberMat = new THREE.MeshPhongMaterial({ map: rubTex, bumpMap: rubTex, bumpScale: 0.0012, specular: 0x1c1f22, shininess: 16 });      // kabza kauçuğu
var polyTex = polymerTex();
var polyMat = new THREE.MeshPhongMaterial({ map: polyTex, bumpMap: polyTex, bumpScale: 0.0005, specular: 0x25292d, shininess: 22 });      // mat polimer gövde (USP-S)
var scopeMat = new THREE.MeshPhongMaterial({ map: blueTex, color: gunColor(0xb4b6ba), specular: 0x23272b, shininess: 22 });      // dürbünün mat siyahı
scopeMat.userData.strip = true;
var glassMat = new THREE.MeshPhongMaterial({ map: lensTex(), specular: 0xcfe6ff, shininess: 220, envMap: steelEnv, combine: THREE.AddOperation, reflectivity: 0.26 });      // dürbün camı: gökyüzünü yansıtır
var matteMat = new THREE.MeshPhongMaterial({ map: bTex, bumpMap: bTex, bumpScale: 0.0010, specular: 0x14171a, shininess: 18 });      // gez, arpacık: mat siyah, güneşte parlamaz
var sightMat = new THREE.MeshBasicMaterial({ color: 0xe6edf5 });
var holeMat = new THREE.MeshBasicMaterial({ color: 0x050607 });      // namlu deliği

function wp(g, w, h, d, x, y, z, mat) {
  var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.userData.noHit = true;
  g.add(m);
  return m;
}
function wpr(g, w, h, d, x, y, z, rx, ry, rz, mat) {
  var m = wp(g, w, h, d, x, y, z, mat);
  m.rotation.set(rx || 0, ry || 0, rz || 0);
  return m;
}
function cylZ(g, r1, r2, len, x, y, z, mat, seg) {
  var m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, seg || 10), mat);
  m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  m.userData.noHit = true;
  g.add(m);
  return m;
}
function cylX(g, r, len, x, y, z, mat, seg) {
  var m = cylZ(g, r, r, len, x, y, z, mat, seg);
  m.rotation.set(0, 0, Math.PI / 2);
  return m;
}
function cylY(g, r1, r2, len, x, y, z, mat, seg) {       // r1 üst, r2 alt yarıçap
  var m = cylZ(g, r1, r2, len, x, y, z, mat, seg);
  m.rotation.set(0, 0, 0);
  return m;
}

/* köşeleri verilen düz biçimi kalınlaştırır (gez çentiği, arpacık kulesi gibi kutuyla olmayan parçalar).
   plateZ: arkadan görünen biçim, köşeler [x, y] · plateX: yandan görünen biçim, köşeler [z, y]
   holes: delikler; yuvarlaksa [a, b, yarıçap], değilse köşe listesi */
function plateGeo(pts, depth, holes) {
  function draw(P, list) {
    for (var i = 0; i < list.length; i++) { if (i) P.lineTo(list[i][0], list[i][1]); else P.moveTo(list[i][0], list[i][1]); }
    return P;
  }
  var s = draw(new THREE.Shape(), pts);
  (holes || []).forEach(function (h) {
    if (typeof h[0] !== 'number') s.holes.push(draw(new THREE.Path(), h));
    else { var p = new THREE.Path(); p.absarc(h[0], h[1], h[2], 0, Math.PI * 2, true); s.holes.push(p); }
  });
  var geo = new THREE.ExtrudeGeometry(s, { depth: depth, bevelEnabled: false, curveSegments: 10 });
  geo.translate(0, 0, -depth / 2);
  return geo;
}
function plateMesh(g, geo, x, y, z, mat) {
  // doku her yüze bir kez yayılsın (kutulardaki gibi)
  geo.computeBoundingBox();
  var b = geo.boundingBox, P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
  function at(v, k) { return (v - b.min[k]) / (b.max[k] - b.min[k]); }
  for (var i = 0; i < P.count; i++) {
    var nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i));
    if (nz > nx && nz > ny) U.setXY(i, at(P.getX(i), 'x'), at(P.getY(i), 'y'));
    else U.setXY(i, at(P.getZ(i), 'z'), nx > ny ? at(P.getY(i), 'y') : at(P.getX(i), 'x'));
  }
  var m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.userData.noHit = true;
  g.add(m);
  return m;
}
function plateZ(g, pts, depth, x, y, z, mat, holes) { return plateMesh(g, plateGeo(pts, depth, holes), x, y, z, mat); }
function plateX(g, pts, width, x, mat, holes) { return plateMesh(g, plateGeo(pts, width, holes).rotateY(-Math.PI / 2), x, 0, 0, mat); }
/* Yuvarlak hatlı parçalar (dipçik, kabza, kundak, şarjör, boru): kesitler arasına yüzey gerer.
   secs: { c: kesitin ortası [y, z], r: [yarım en, yarım boy], a: kesitin boyunun yönü (derece, 0 yukarı, 90 geriye),
   e: köşelilik (2 elips, büyüdükçe kutuya yaklaşır), x: yana kayma }.
   o.seg: çevredeki nokta sayısı, o.su / o.sv: dokunun boyuna ve çevreye sıklığı */
function loft(g, secs, mat, o) {
  var n = (o && o.seg) || 18, m = secs.length, pos = [], uv = [], ix = [], len = 0, metal = mat.userData.strip, su = (o && o.su) || 2.4, sv = (o && o.sv) || 1, i, j, k;
  function vOf(q) { return metal ? 0.04 + 0.80 * Math.abs(1 - 2 * q) : q * sv; }       // çelikte aşınma şeridine taşmaz, dikişi belli olmaz
  function ring(S) {
    var a = (S.a || 0) * Math.PI / 180, p = 2 / (S.e || 2), P = [];
    for (var q = 0; q <= n; q++) {
      var t = (q % n) / n * Math.PI * 2 - Math.PI / 2, c = Math.cos(t), s = Math.sin(t);
      if (Math.abs(c) < 1e-9) c = 0; if (Math.abs(s) < 1e-9) s = 0;
      var h = Math.sign(s) * Math.pow(Math.abs(s), p) * S.r[1];
      P.push([(S.x || 0) + Math.sign(c) * Math.pow(Math.abs(c), p) * S.r[0], S.c[0] + h * Math.cos(a), S.c[1] + h * Math.sin(a)]);
    }
    return P;
  }
  var R = secs.map(ring);
  for (i = 0; i < m; i++) {
    if (i) len += Math.hypot(secs[i].c[0] - secs[i - 1].c[0], secs[i].c[1] - secs[i - 1].c[1]);
    for (j = 0; j <= n; j++) { pos.push(R[i][j][0], R[i][j][1], R[i][j][2]); uv.push(len * su, vOf(j / n)); }
  }
  for (i = 0; i < m - 1; i++) for (j = 0; j < n; j++) { k = i * (n + 1) + j; ix.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); }
  // yön: ilk kesitten sonuncuya; yüzeyler dışa baksın
  var A = secs[0], B = secs[m - 1], ay = B.c[0] - A.c[0], az = B.c[1] - A.c[1], a0 = (A.a || 0) * Math.PI / 180;
  var flip = az * Math.cos(a0) - ay * Math.sin(a0) < 0;
  [0, m - 1].forEach(function (e) {
    var S = secs[e], b = pos.length / 3;
    pos.push(S.x || 0, S.c[0], S.c[1]); uv.push(0.5, 0.4);
    for (j = 0; j <= n; j++) { pos.push(R[e][j][0], R[e][j][1], R[e][j][2]); uv.push(0.5 + (R[e][j][0] - (S.x || 0)) * 2.4, 0.4 + (R[e][j][1] - S.c[0]) * 2); }
    for (j = 0; j < n; j++) if (e) ix.push(b, b + 2 + j, b + 1 + j); else ix.push(b, b + 1 + j, b + 2 + j);
  });
  if (!flip) for (i = 0; i < ix.length; i += 3) { k = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = k; }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  var N = geo.attributes.normal, v = new THREE.Vector3();
  for (i = 0; i < m; i++) {                                       // çevrenin başı ile sonu aynı yer: dikiş görünmesin
    j = i * (n + 1); k = j + n;
    v.set(N.getX(j) + N.getX(k), N.getY(j) + N.getY(k), N.getZ(j) + N.getZ(k)).normalize();
    N.setXYZ(j, v.x, v.y, v.z); N.setXYZ(k, v.x, v.y, v.z);
  }
  var me = new THREE.Mesh(geo, mat);
  me.userData.noHit = true;
  g.add(me);
  return me;
}
// plateX / plateZ gibi, ama kenarları b kadar pahlı; çelikte pahlar aşınmış görünür
function slabGeo(pts, depth, b, holes) {
  function draw(P, list) { for (var i = 0; i < list.length; i++) { if (i) P.lineTo(list[i][0], list[i][1]); else P.moveTo(list[i][0], list[i][1]); } return P; }
  var s = draw(new THREE.Shape(), pts);
  (holes || []).forEach(function (h) { s.holes.push(draw(new THREE.Path(), h)); });
  return new THREE.ExtrudeGeometry(s, { depth: depth - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, b);
}
function slabMesh(g, geo, x, mat, along) {               // along: 0 kalınlığı x yönünde, 2 z yönünde
  var P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
  for (var i = 0; i < P.count; i++) {
    var n = [Math.abs(N.getX(i)), Math.abs(N.getY(i)), Math.abs(N.getZ(i))], a = n[along], y = 0.04 + 0.80 * (P.getY(i) + 0.36) / 0.52, z = P.getZ(i) * 2;
    if (a > 0.25 && a < 0.95) U.setXY(i, (P.getZ(i) + P.getY(i) + (along ? P.getX(i) : 0)) * 2, mat.userData.strip ? 0.965 : y);
    else if (n[0] > n[1] && n[0] > n[2]) U.setXY(i, z, y);
    else if (n[1] > n[2]) U.setXY(i, z, 0.4 + P.getX(i) * 1.5);
    else U.setXY(i, P.getX(i) * 2, y);
  }
  var m = new THREE.Mesh(geo, mat);
  m.position.x = x;
  m.userData.noHit = true;
  g.add(m);
  return m;
}
// yandan görünen biçim, köşeler [z, y]; width: kalınlık, x: ortasının yeri
function slabX(g, pts, width, x, mat, b, holes) { return slabMesh(g, slabGeo(pts, width, b, holes).translate(0, 0, -width / 2).rotateY(-Math.PI / 2), x, mat, 0); }
// arkadan görünen biçim, köşeler [x, y]; z0 önü, z1 arkası
function slabZ(g, pts, z0, z1, mat, b, holes) { return slabMesh(g, slabGeo(pts, z1 - z0, b, holes).translate(0, 0, z0), 0, mat, 2); }
/* Tornadan çıkmış parça: pts [yarıçap, z] köşeleri arkadan öne sıralanır, z ekseni çevresinde döner. İçeri dönen köşeler oyuk yapar.
   o.seg: çevredeki nokta sayısı, o.knurl: tırtıl derinliği */
function turn(g, pts, y, mat, o) {
  var n = (o && o.seg) || 24, kn = (o && o.knurl) || 0, pos = [], nor = [], uv = [], ix = [], m = pts.length - 1, B = [], len = 0, i, j, e, k;
  for (i = 0; i < m; i++) { var dr = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1], L = Math.hypot(dr, dz) || 1; B.push([-dz / L, dr / L, L]); }
  function norm(i, q) {                                        // yumuşak dönen komşu yüzeylerin normali ortaktır, keskin köşe keskin kalır
    var a = B[i], b = B[q]; if (!b || a[0] * b[0] + a[1] * b[1] < 0.8) return a;
    var x = a[0] + b[0], z = a[1] + b[1], l = Math.hypot(x, z); return [x / l, z / l];
  }
  for (i = 0; i < m; i++) {
    var N = [norm(i, i - 1), norm(i, i + 1)];
    for (e = 0; e < 2; e++) for (j = 0; j <= n; j++) {
      var t = (j % n) / n * Math.PI * 2 - Math.PI / 2, r = pts[i + e][0] - (j % 2 ? kn : 0), c = Math.cos(t), s = Math.sin(t);
      pos.push(c * r, s * r, pts[i + e][1]); nor.push(c * N[e][0], s * N[e][0], N[e][1]);
      uv.push((len + e * B[i][2]) * 2.4, 0.04 + 0.80 * Math.abs(1 - 2 * j / n));
    }
    len += B[i][2];
    k = i * 2 * (n + 1);
    for (j = 0; j < n; j++) ix.push(k + j, k + j + n + 1, k + j + 1, k + j + 1, k + j + n + 1, k + j + n + 2);
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(ix);
  if (kn) {                                                    // tırtılın her yüzü ayrı ışık alır
    geo = geo.toNonIndexed(); geo.computeVertexNormals();
    for (ix = [], i = 0; i < geo.attributes.position.count; i++) ix.push(i);
    geo.setIndex(ix);
  }
  var me = new THREE.Mesh(geo, mat);
  me.position.y = y;
  me.userData.noHit = true;
  g.add(me);
  return me;
}
// bombeli mercek. R yarıçapı, h bombesi, dir: 1 arkaya, -1 öne bakar
function lens(g, R, h, y, z, dir, mat) {
  var q = (R * R + h * h) / (2 * h), geo = new THREE.SphereGeometry(q, 32, 8, 0, Math.PI * 2, 0, Math.asin(R / q));
  geo.rotateX(dir * Math.PI / 2).translate(0, 0, -dir * (q - h));
  var P = geo.attributes.position, U = geo.attributes.uv;
  for (var i = 0; i < P.count; i++) U.setXY(i, 0.5 + P.getX(i) / (2 * R), 0.5 + P.getY(i) / (2 * R));
  var m = new THREE.Mesh(geo, mat);
  m.position.set(0, y, z);
  m.userData.noHit = true;
  g.add(m);
  return m;
}
// kıpırdamayan parçaları malzeme başına tek parçada birleştirir (ekran kartına az iş). userData.live olanlara dokunmaz
function fuse(g) {
  var mats = [], geos = [];
  g.children.slice().forEach(function (o) {
    if (!o.isMesh || o.userData.live) return;
    o.updateMatrix();
    var q = o.geometry, i = mats.indexOf(o.material);
    q.applyMatrix4(o.matrix);
    if (!q.index) { var ix = []; for (var n = 0; n < q.attributes.position.count; n++) ix.push(n); q.setIndex(ix); }
    if (i < 0) { i = mats.length; mats.push(o.material); geos.push([]); }
    geos[i].push(q);
    g.remove(o);
  });
  mats.forEach(function (mt, i) {
    var m = new THREE.Mesh(mergeGeos(geos[i]), mt);
    m.userData.noHit = true;
    g.add(m);
  });
}
// yay üzerindeki noktalar (açılar derece)
function arcPts(cx, cy, r, a0, a1, n) {
  var out = [];
  for (var i = 0; i <= n; i++) { var a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return out;
}
// tabanca gezi: ortası çentikli, üst köşeleri pahlı. w en, y0-y1 alt-üst, nw çentik eni, nd çentik derinliği
function notchPts(w, y0, y1, nw, nd, cut) {
  var h = w / 2, n = nw / 2;
  return [[-h, y0], [h, y0], [h, y1 - cut], [h - cut, y1], [n, y1], [n, y1 - nd], [-n, y1 - nd], [-n, y1], [-h + cut, y1], [-h, y1 - cut]];
}
