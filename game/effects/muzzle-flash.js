/* BASIC-STRIKE · Namlu alevi */
'use strict';

var flashMat = new THREE.MeshBasicMaterial({ map: flameTexture(), transparent: true, opacity: 0.95,
  blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
var flashGroup = new THREE.Group();
var flashPlaneA = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), flashMat);
var flashPlaneB = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), flashMat);
flashPlaneA.userData.noHit = true; flashPlaneB.userData.noHit = true;
flashPlaneB.rotation.z = Math.PI / 4;
flashPlaneB.position.z = -0.01;
flashGroup.add(flashPlaneA); flashGroup.add(flashPlaneB);
flashGroup.visible = false;
camera.add(flashGroup);
var flashLight = new THREE.PointLight(0xffb060, 0, 9);
scene.add(flashLight);
var flashT = 0;

function showFlash(camLocalMuzzle) {
  flashT = 0.06;
  flashGroup.position.copy(camLocalMuzzle);
  flashGroup.rotation.z = Math.random() * Math.PI * 2;
  flashPlaneA.scale.setScalar(0.85 + Math.random() * 0.45);
  flashPlaneB.scale.setScalar(0.7 + Math.random() * 0.3);
  flashMat.opacity = 0.95;
  flashGroup.visible = true;
  var worldPos = camera.localToWorld(camLocalMuzzle.clone());
  if (blastT > 0) return;               // patlama ışığı sürüyor
  flashLight.position.copy(worldPos);
  flashLight.intensity = 2.2;
}
function updateFlash(dt) {
  if (flashT > 0) {
    flashT -= dt;
    var p = Math.max(0, flashT / 0.06);
    flashMat.opacity = p * 0.95;
    flashGroup.scale.setScalar(0.95 + (1 - p) * 0.45);
    if (blastT <= 0) flashLight.intensity = Math.max(0, p * 2.2);
    if (flashT <= 0) flashGroup.visible = false;
  }
}
