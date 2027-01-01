/* BASIC-STRIKE · İz mermisi */
'use strict';

var tracerPool = [], TRACER_N = 40;      // pompalı bir atışta 8 tane çizer
for (var tkk = 0; tkk < TRACER_N; tkk++) {
  var tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  var tline = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 0, depthWrite: false }));
  tline.frustumCulled = false; tline.visible = false; tline.userData.noHit = true;
  scene.add(tline);
  tracerPool.push({ line: tline, life: 0 });
}
var tracerHead = 0;

function spawnTracer(from, to) {
  var tr = tracerPool[tracerHead % TRACER_N]; tracerHead++;
  var pa = tr.line.geometry.attributes.position;
  pa.setXYZ(0, from.x, from.y, from.z);
  pa.setXYZ(1, to.x, to.y, to.z);
  pa.needsUpdate = true;
  tr.life = 0.055;
  tr.line.visible = true;
  tr.line.material.opacity = 0.9;
}
function updateTracers(dt) {
  for (var i5 = 0; i5 < TRACER_N; i5++) {
    var tr2 = tracerPool[i5];
    if (tr2.life > 0) {
      tr2.life -= dt;
      tr2.line.material.opacity = Math.max(0, tr2.life / 0.055) * 0.9;
      if (tr2.life <= 0) tr2.line.visible = false;
    }
  }
}
