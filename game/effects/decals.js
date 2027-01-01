/* BASIC-STRIKE · Mermi izleri */
'use strict';

// yüzeye göre delik: size izin boyu (metre), draw çizimi (textures/effects.js). Hangi yüzey olduğuna surfaces.js bakar
var HOLES = {
  plaster: { size: 0.29, draw: plasterHole },
  wood: { size: 0.17, draw: woodHole },
  metal: { size: 0.13, draw: metalHole }
};
var HOLE_KINDS = 5;                    // her yüzeyde kaç ayrı biçim olduğu
for (var holeId in HOLES) {
  HOLES[holeId].geo = new THREE.PlaneGeometry(HOLES[holeId].size, HOLES[holeId].size);
  HOLES[holeId].mats = [];             // duvar gibi ışık ve gölge alır: karanlıkta parlamaz
  for (var holeN = 0; holeN < HOLE_KINDS; holeN++) HOLES[holeId].mats.push(new THREE.MeshLambertMaterial({ map: bulletHoleTexture(HOLES[holeId].draw), transparent: true, depthWrite: false }));
}
// bıçak izinin rengi
var decalMat = new THREE.MeshBasicMaterial({ color: 0x241c12, transparent: true, opacity: 0.85, depthWrite: false });
var decals = [], DECAL_MAX = 96;       // öteki oyuncuların mermi izleri de buna dahil

function keepDecal(m) {
  scene.add(m);
  decals.push(m);
  if (decals.length > DECAL_MAX) scene.remove(decals.shift());
}

// merminin değdiği yer: suda fışkırma, başka her yerde iz ve toz. wid: silah
function bulletImpact(point, normal, wid) {
  var on = surfaceAt(point, normal);
  if (on.hole === 'water') { splashAt(point.clone().addScaledVector(normal, on.lift), wid === 'sniper' ? 1.5 : wid === 'shotgun' ? 0.5 : 1); return; }
  addDecal(point, normal, on, wid === 'shotgun' ? 0.55 : 1);      // misketin izi küçüktür
  spawnPuff(point, normal, wid === 'shotgun' ? 3 : 8);
}
// on: surfaceAt sonucu
function addDecal(point, normal, on, k) {
  var H = HOLES[on.hole], m = new THREE.Mesh(H.geo, H.mats[Math.floor(Math.random() * HOLE_KINDS)]), s = rnd(0.85, 1.1) * (k || 1);
  m.receiveShadow = true;
  m.scale.set(s, s, 1);
  m.userData.noHit = true;
  m.position.copy(point).addScaledVector(normal, on.lift + 0.012);
  m.lookAt(m.position.clone().add(normal));
  m.rotateZ(rnd(-0.5, 0.5));            // az döner: kopuğun gölgesi hep üstte kalsın
  keepDecal(m);
}

// bıçak izi: savurmada uzun çizik, saplamada kısa yarık
var knifeMarkGeo = new THREE.PlaneGeometry(1, 1);
function addKnifeMark(point, normal, heavy) {
  var m = new THREE.Mesh(knifeMarkGeo, decalMat);
  m.userData.noHit = true;
  m.scale.set(heavy ? 0.09 : 0.42, heavy ? 0.022 : 0.012, 1);
  m.position.copy(point).addScaledVector(normal, 0.012);
  m.lookAt(m.position.clone().add(normal));
  m.rotateZ(heavy ? 1.4 : 0.35 + Math.random() * 0.4);
  keepDecal(m);
}
