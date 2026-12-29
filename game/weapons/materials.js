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
var wMat = new THREE.MeshPhongMaterial({ map: wTex, bumpMap: wTex, bumpScale: 0.0012, specular: 0x2a1d10, shininess: 14 });
var bMat = new THREE.MeshPhongMaterial({ map: bTex, bumpMap: bTex, bumpScale: 0.0014, specular: 0x4a5058, shininess: 64 });
var oMat = new THREE.MeshPhongMaterial({ map: oTex, bumpMap: oTex, bumpScale: 0.0012, specular: 0x2b3020, shininess: 20 });
var kMat = new THREE.MeshPhongMaterial({ map: kTex, bumpMap: kTex, bumpScale: 0.0012, specular: 0x353b42, shininess: 28 });
var steelMat = new THREE.MeshPhongMaterial({ color: gunColor(0x9aa1ab), specular: 0xe9f0f8, shininess: 130 });
var steelDarkMat = new THREE.MeshPhongMaterial({ color: gunColor(0x646c76), specular: 0xc9d3de, shininess: 96 });
var lensMat = new THREE.MeshPhongMaterial({ color: 0x101b22, specular: 0x7fd4ff, shininess: 240 });
var steelEnv = steelEnvTex();
var bladeMat = new THREE.MeshPhongMaterial({ color: gunColor(0x7d848c), specular: 0xb9c4cf, shininess: 90, envMap: steelEnv, combine: THREE.MixOperation, reflectivity: 0.34 });
var bladeEdgeMat = new THREE.MeshPhongMaterial({ color: gunColor(0xcfd8e0), specular: 0xffffff, shininess: 160, envMap: steelEnv, combine: THREE.MixOperation, reflectivity: 0.52 });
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
