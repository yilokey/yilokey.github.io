/* BASIC-STRIKE · Su efekti
   Suya giren mermi iz bırakmaz: su fışkırır, damlalar saçılır, yüzeyde halka büyür. Havuzların yüzeyi de burada dalgalanır.
   Neyin su olduğunu malzemesi söyler (textures/water.js). Parçalar baştan hazırdır, atışta yeni nesne üretilmez. */
'use strict';

var DROP_N = 220, dropPos = new Float32Array(DROP_N * 3), dropVel = new Float32Array(DROP_N * 3), dropLife = new Float32Array(DROP_N), dropY = new Float32Array(DROP_N), dropHead = 0;
for (var wdi = 0; wdi < DROP_N; wdi++) dropPos[wdi * 3 + 1] = -50;
var dropGeo = new THREE.BufferGeometry();
dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
var dropPts = new THREE.Points(dropGeo, new THREE.PointsMaterial({ color: 0xe2f0f0, size: 0.06, map: dustPoints.material.map, transparent: true, opacity: 0.9, depthWrite: false }));
dropPts.frustumCulled = false; dropPts.visible = false;
scene.add(dropPts);

var SPLASH_N = 10, splashes = [], splashHead = 0, splashTex = splashTexture(), rippleTex = rippleTexture(), rippleGeo = new THREE.PlaneGeometry(1, 1);
rippleGeo.rotateX(-Math.PI / 2);
for (var wsi = 0; wsi < SPLASH_N; wsi++) {
  var wsJet = new THREE.Sprite(new THREE.SpriteMaterial({ map: splashTex, color: 0xdcebec, transparent: true, depthWrite: false }));
  var wsRing = new THREE.Mesh(rippleGeo, new THREE.MeshBasicMaterial({ map: rippleTex, color: 0xe6f3f2, transparent: true, depthWrite: false }));
  wsJet.center.set(0.5, 0.04); wsJet.visible = wsRing.visible = false; wsRing.userData.noHit = true; wsRing.renderOrder = 2; wsJet.renderOrder = 3;
  scene.add(wsJet); scene.add(wsRing);
  splashes.push({ jet: wsJet, ring: wsRing, t: 9, power: 1 });
}
var JET_TIME = 0.46, RING_TIME = 1.05;

// p: su yüzeyindeki nokta, power: 1 tüfek, büyüğü daha yükseğe fışkırtır
function splashAt(p, power) {
  var s = splashes[splashHead++ % SPLASH_N], i, k, n = Math.round(13 * power);
  s.t = 0; s.power = power * rnd(0.85, 1.15);
  s.jet.position.copy(p); s.jet.material.rotation = rnd(-0.14, 0.14); s.ring.position.set(p.x, p.y + 0.012, p.z); s.ring.rotation.y = Math.random() * 6.28;
  s.jet.visible = s.ring.visible = true;
  for (k = 0; k < n; k++) {
    i = dropHead++ % DROP_N; var a = Math.random() * 6.283, out = 0.25 + Math.random() * 1.1;
    dropPos[i * 3] = p.x; dropPos[i * 3 + 1] = p.y + 0.03; dropPos[i * 3 + 2] = p.z;
    dropVel[i * 3] = Math.cos(a) * out; dropVel[i * 3 + 1] = (1.7 + Math.random() * 2.5) * Math.sqrt(power); dropVel[i * 3 + 2] = Math.sin(a) * out;
    dropLife[i] = 1.2; dropY[i] = p.y;
  }
  dropPts.visible = true;
  var d = Math.sqrt(Math.pow(p.x - player.x, 2) + Math.pow(p.z - player.z, 2));
  soundFrom(p.x, p.z, function () { playSplash(Math.max(0, 1 - d / 32) * Math.min(1.2, power)); });
}

function updateWater(dt) {
  if (waterMat) {                                   // yüzey yavaşça kayar
    var t = performance.now() / 1000, o = waterMat.map.offset;
    o.set((t * 0.016) % 1 + Math.sin(t * 0.5) * 0.02, (t * 0.011) % 1 + Math.cos(t * 0.43) * 0.02); waterMat.normalMap.offset.copy(o);
  }
  var i, any = false;
  for (i = 0; i < SPLASH_N; i++) {
    var s = splashes[i]; if (s.t > RING_TIME) continue;
    s.t += dt;
    var j = s.t / JET_TIME, r = s.t / RING_TIME;
    s.jet.visible = j < 1; s.ring.visible = r < 1;
    if (j < 1) { var q = 0.16 + j * 0.84; s.jet.scale.set((0.26 + j * 0.3) * s.power, Math.max(0.02, 4 * q * (1 - q)) * 0.95 * s.power, 1); s.jet.material.opacity = 1 - j * j; }
    if (r < 1) { var w = (0.14 + 0.72 * Math.sqrt(r)) * Math.min(1.1, s.power); s.ring.scale.set(w, 1, w); s.ring.material.opacity = 0.8 * (1 - r); }
  }
  if (!dropPts.visible) return;
  for (i = 0; i < DROP_N; i++) {
    if (dropLife[i] <= 0) continue;
    dropLife[i] -= dt; dropVel[i * 3 + 1] -= 9.8 * dt;
    for (var a = 0; a < 3; a++) dropPos[i * 3 + a] += dropVel[i * 3 + a] * dt;
    if (dropLife[i] <= 0 || (dropPos[i * 3 + 1] < dropY[i] && dropVel[i * 3 + 1] < 0)) { dropLife[i] = 0; dropPos[i * 3 + 1] = -50; } else any = true;
  }
  dropGeo.attributes.position.needsUpdate = true;
  if (!any) dropPts.visible = false;
}
function clearWater() {
  splashes.forEach(function (s) { s.t = 9; s.jet.visible = s.ring.visible = false; });
  for (var i = 0; i < DROP_N; i++) { dropLife[i] = 0; dropPos[i * 3 + 1] = -50; }
  dropGeo.attributes.position.needsUpdate = true; dropPts.visible = false;
}
