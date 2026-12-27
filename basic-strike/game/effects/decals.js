/* BASIC-STRIKE · Mermi izleri */
'use strict';

var decalGeo = new THREE.PlaneGeometry(0.13, 0.13);
var decalMat = new THREE.MeshBasicMaterial({ color: 0x241c12, transparent: true, opacity: 0.85, depthWrite: false });
var decals = [];

function addDecal(point, normal) {
  var m = new THREE.Mesh(decalGeo, decalMat);
  m.userData.noHit = true;
  m.position.copy(point).addScaledVector(normal, 0.012);
  m.lookAt(m.position.clone().add(normal));
  m.rotateZ(Math.random() * Math.PI * 2);
  scene.add(m);
  decals.push(m);
  if (decals.length > 64) scene.remove(decals.shift());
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
  scene.add(m);
  decals.push(m);
  if (decals.length > 64) scene.remove(decals.shift());
}
