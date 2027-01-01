/* BASIC-STRIKE · Toz parçacıkları
   Merminin duvara çarpınca çıkardığı toz. */
'use strict';

var PUFF_N = 260;
var puffPos = new Float32Array(PUFF_N * 3), puffVel = new Float32Array(PUFF_N * 3), puffLife = new Float32Array(PUFF_N);
for (var pk = 0; pk < PUFF_N; pk++) puffPos[pk * 3 + 1] = -50;
var puffGeo = new THREE.BufferGeometry();
puffGeo.setAttribute('position', new THREE.BufferAttribute(puffPos, 3));
var puffPts = new THREE.Points(puffGeo, new THREE.PointsMaterial({ color: 0xd6c7a4, size: 0.07, transparent: true, opacity: 0.8, depthWrite: false }));
puffPts.frustumCulled = false;
scene.add(puffPts);
var puffHead = 0;

function spawnPuff(point, normal, n) {
  for (var k = 0; k < (n || 8); k++) {
    var i3 = puffHead % PUFF_N; puffHead++;
    puffPos[i3 * 3] = point.x; puffPos[i3 * 3 + 1] = point.y; puffPos[i3 * 3 + 2] = point.z;
    var sp = 0.7 + Math.random() * 1.6;
    puffVel[i3 * 3] = normal.x * sp + (Math.random() - 0.5) * 1.2;
    puffVel[i3 * 3 + 1] = normal.y * sp + Math.random() * 0.9;
    puffVel[i3 * 3 + 2] = normal.z * sp + (Math.random() - 0.5) * 1.2;
    puffLife[i3] = 0.25 + Math.random() * 0.25;
  }
  puffGeo.attributes.position.needsUpdate = true;
}
function updatePuffs(dt) {
  var dirty = false;
  for (var i4 = 0; i4 < PUFF_N; i4++) {
    if (puffLife[i4] > 0) {
      puffLife[i4] -= dt; dirty = true;
      if (puffLife[i4] <= 0) { puffPos[i4 * 3 + 1] = -50; continue; }
      puffPos[i4 * 3] += puffVel[i4 * 3] * dt;
      puffPos[i4 * 3 + 1] += puffVel[i4 * 3 + 1] * dt;
      puffPos[i4 * 3 + 2] += puffVel[i4 * 3 + 2] * dt;
      puffVel[i4 * 3 + 1] -= 3.2 * dt;
      puffVel[i4 * 3] *= (1 - 1.6 * dt);
      puffVel[i4 * 3 + 2] *= (1 - 1.6 * dt);
    }
  }
  if (dirty) puffGeo.attributes.position.needsUpdate = true;
}
