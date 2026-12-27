/* BASIC-STRIKE · Kan parçacıkları */
'use strict';

// kan sıçraması: gövde normal, kafa daha yoğun, ölümde her yöne fışkırır
var BLOOD_N = 620;
var bloodPos = new Float32Array(BLOOD_N * 3), bloodVel = new Float32Array(BLOOD_N * 3), bloodLife = new Float32Array(BLOOD_N);
for (var bk = 0; bk < BLOOD_N; bk++) bloodPos[bk * 3 + 1] = -50;
var bloodGeo = new THREE.BufferGeometry();
bloodGeo.setAttribute('position', new THREE.BufferAttribute(bloodPos, 3));
var bloodPts = new THREE.Points(bloodGeo, new THREE.PointsMaterial({ color: 0xa3121a, size: 0.075, transparent: true, opacity: 0.95, depthWrite: false }));
bloodPts.frustumCulled = false;
scene.add(bloodPts);
var bloodHead = 0;

function bloodBurst(i3, x, y, z, sp, up) {
  bloodPos[i3 * 3] = x; bloodPos[i3 * 3 + 1] = y; bloodPos[i3 * 3 + 2] = z;
  var th = Math.random() * Math.PI * 2;
  var hor = sp * (0.35 + Math.random() * 0.65);
  bloodVel[i3 * 3] = Math.cos(th) * hor;
  bloodVel[i3 * 3 + 1] = up * (0.3 + Math.random() * 0.9) + Math.random() * sp * 0.25;
  bloodVel[i3 * 3 + 2] = Math.sin(th) * hor;
  bloodLife[i3] = 0.55 + Math.random() * 0.5;
}
function spawnBlood(point, head, death) {
  if (!point) return;
  var n = death ? 60 : (head ? 26 : 12);
  var sp = death ? 6.0 : (head ? 3.8 : 2.1);
  for (var k = 0; k < n; k++) {
    var i3 = bloodHead % BLOOD_N; bloodHead++;
    bloodBurst(i3, point.x + (Math.random() - 0.5) * 0.14, point.y + (Math.random() - 0.5) * 0.14, point.z + (Math.random() - 0.5) * 0.14, sp, death ? 1.4 : (head ? 1 : 0.45));
  }
  bloodGeo.attributes.position.needsUpdate = true;
}
function updateBlood(dt) {
  var dirty = false;
  for (var i6 = 0; i6 < BLOOD_N; i6++) {
    if (bloodLife[i6] > 0) {
      bloodLife[i6] -= dt; dirty = true;
      if (bloodLife[i6] <= 0) { bloodPos[i6 * 3 + 1] = -50; continue; }
      bloodPos[i6 * 3] += bloodVel[i6 * 3] * dt;
      bloodPos[i6 * 3 + 1] += bloodVel[i6 * 3 + 1] * dt;
      bloodPos[i6 * 3 + 2] += bloodVel[i6 * 3 + 2] * dt;
      bloodVel[i6 * 3 + 1] -= 9.0 * dt;
      bloodVel[i6 * 3] *= (1 - 0.9 * dt);
      bloodVel[i6 * 3 + 2] *= (1 - 0.9 * dt);
      if (bloodPos[i6 * 3 + 1] < 0.04) { bloodPos[i6 * 3 + 1] = 0.04; bloodVel[i6 * 3 + 1] = 0; bloodVel[i6 * 3] *= 0.5; bloodVel[i6 * 3 + 2] *= 0.5; }
    }
  }
  if (dirty) bloodGeo.attributes.position.needsUpdate = true;
}
