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
