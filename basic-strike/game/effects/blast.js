/* BASIC-STRIKE · Patlama efektleri
   Ateş topu, duman, yerden kalkan toz, kıvılcım, yerdeki yanık izi ve patlamanın ışığı. */
'use strict';

var fireTex = fireTexture(), scorchTex = scorchTexture(), glowTex = radialTex(255, 244, 222);
var fxParts = [], scorches = [];

/* tek bulut: x,y,z yer; vx,vy,vz hız; drag sürtünme; s0,s1 baştaki ve sondaki boy; dur süre;
   op görünürlük; c0,c1 baştaki ve sondaki renk; wait gecikme; glow parlak (ışık gibi) */
function fxPuff(o) {
  var m = new THREE.Sprite(new THREE.SpriteMaterial({ map: o.map, transparent: true, opacity: 0, depthWrite: false,
    blending: o.glow ? THREE.AdditiveBlending : THREE.NormalBlending }));
  m.userData.noHit = true;
  m.position.set(o.x, o.y, o.z);
  m.material.rotation = Math.random() * 6.28;
  o.m = m; o.age = -(o.wait || 0); o.turn = (Math.random() - 0.5) * 1.6;
  m.visible = false;
  scene.add(m);
  fxParts.push(o);
  if (fxParts.length > 180) removeFx(0);
}
function removeFx(i) { scene.remove(fxParts[i].m); fxParts[i].m.material.dispose(); fxParts.splice(i, 1); }

function addScorch(x, y, z, size) {
  var m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: scorchTex, transparent: true, opacity: 0.8, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.userData.noHit = true;
  m.rotation.set(-Math.PI / 2, 0, Math.random() * 6.28);
  m.position.set(x, y + 0.015, z);
  scene.add(m);
  scorches.push({ m: m, age: 0 });
  if (scorches.length > 8) removeScorch(0);
}
function removeScorch(i) { scene.remove(scorches[i].m); scorches[i].m.material.dispose(); scorches[i].m.geometry.dispose(); scorches.splice(i, 1); }

// ---------- kıvılcım ----------
var SPARK_N = 160, spPos = new Float32Array(SPARK_N * 3), spCol = new Float32Array(SPARK_N * 3), spVel = new Float32Array(SPARK_N * 3), spLife = new Float32Array(SPARK_N), spHead = 0;
for (var spi = 0; spi < SPARK_N; spi++) spPos[spi * 3 + 1] = -50;
var sparkGeo = new THREE.BufferGeometry();
sparkGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
sparkGeo.setAttribute('color', new THREE.BufferAttribute(spCol, 3));
var sparkPts = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ size: 0.055, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
sparkPts.frustumCulled = false;
scene.add(sparkPts);
// n: yön (boşsa her yana), speed hız, life süre
function spawnSparks(p, n, count, speed, life) {
  for (var k = 0; k < count; k++) {
    var i = (spHead++ % SPARK_N), a = Math.random() * 6.28, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u), s = speed * (0.35 + Math.random() * 0.65);
    spPos[i * 3] = p.x; spPos[i * 3 + 1] = p.y; spPos[i * 3 + 2] = p.z;
    spVel[i * 3] = (Math.cos(a) * r * (n ? 0.6 : 1) + (n ? n.x : 0)) * s;
    spVel[i * 3 + 1] = (Math.abs(u) * 0.9 + (n ? n.y : 0)) * s;
    spVel[i * 3 + 2] = (Math.sin(a) * r * (n ? 0.6 : 1) + (n ? n.z : 0)) * s;
    spLife[i] = life * (0.5 + Math.random() * 0.5);
  }
}
function updateSparks(dt) {
  var dirty = false;
  for (var i = 0; i < SPARK_N; i++) {
    if (spLife[i] <= 0) continue;
    dirty = true;
    spLife[i] -= dt;
    if (spLife[i] <= 0) { spPos[i * 3 + 1] = -50; continue; }
    spVel[i * 3 + 1] -= 11 * dt;
    for (var a = 0; a < 3; a++) spPos[i * 3 + a] += spVel[i * 3 + a] * dt;
    if (spPos[i * 3 + 1] < 0.03 && spVel[i * 3 + 1] < 0) { spPos[i * 3 + 1] = 0.03; spVel[i * 3 + 1] *= -0.35; spVel[i * 3] *= 0.6; spVel[i * 3 + 2] *= 0.6; }
    var c = Math.min(1, spLife[i] * 3.2);
    spCol[i * 3] = c; spCol[i * 3 + 1] = c * (0.45 + c * 0.4); spCol[i * 3 + 2] = c * c * 0.35;
  }
  if (dirty) { sparkGeo.attributes.position.needsUpdate = true; sparkGeo.attributes.color.needsUpdate = true; }
}

// ---------- ışık: namlu alevinin ışığı ödünç alınır (yeni ışık eklemek oyunu takıltır) ----------
var blastT = 0, blastDur = 1, blastPower = 0;
function blastLight(x, y, z, power, range, dur, color) {
  blastT = blastDur = dur; blastPower = power;
  flashLight.position.set(x, y, z);
  flashLight.distance = range;
  flashLight.color.setHex(color);
}
function endBlastLight() { blastT = 0; flashLight.intensity = 0; flashLight.distance = 9; flashLight.color.setHex(0xffb060); }

// ---------- patlamalar (y: zemin) ----------
function heBlast(x, y, z) {
  var i, a, s, c = y + 0.55;
  fxPuff({ map: glowTex, glow: true, x: x, y: c, z: z, s0: 2.5, s1: 8.5, dur: 0.16, op: 1, c0: [1, 0.95, 0.82], c1: [1, 0.55, 0.2] });
  for (i = 0; i < 11; i++) {
    a = i * 2.39996; s = 2.5 + Math.random() * 3.5;
    fxPuff({ map: fireTex, x: x + Math.cos(a) * 0.3, y: c + Math.random() * 0.4, z: z + Math.sin(a) * 0.3, vx: Math.cos(a) * s, vy: 1.2 + Math.random() * 3.4, vz: Math.sin(a) * s, drag: 5,
      s0: 1.1, s1: 2.7 + Math.random(), dur: 0.34 + Math.random() * 0.24, op: 1, c0: [1, 0.96, 0.85], c1: [0.55, 0.22, 0.10] });
  }
  for (i = 0; i < 12; i++) {
    a = i * 2.39996 + 1; s = 1 + Math.random() * 2.2; var g = 0.035 + Math.random() * 0.045;
    fxPuff({ map: smokeTex, wait: 0.05 + Math.random() * 0.10, x: x + Math.cos(a) * 0.4, y: c + Math.random() * 0.7, z: z + Math.sin(a) * 0.4, vx: Math.cos(a) * s, vy: 1.4 + Math.random() * 2.2, vz: Math.sin(a) * s, drag: 1.9, rise: 0.5,
      s0: 1.2, s1: 3.6 + Math.random() * 1.6, dur: 1.5 + Math.random() * 1.1, op: 0.62, c0: [g, g * 0.95, g * 0.9], c1: [g + 0.17, g + 0.165, g + 0.16] });
  }
  for (i = 0; i < 14; i++) {
    a = i / 14 * 6.28 + Math.random() * 0.3; s = 8 + Math.random() * 3;
    fxPuff({ map: smokeTex, x: x + Math.cos(a) * 0.5, y: y + 0.22, z: z + Math.sin(a) * 0.5, vx: Math.cos(a) * s, vy: 0.4, vz: Math.sin(a) * s, drag: 4.4,
      s0: 0.7, s1: 2.3, dur: 0.7 + Math.random() * 0.4, op: 0.42, c0: [0.62, 0.56, 0.46], c1: [0.70, 0.66, 0.58] });
  }
  spawnSparks({ x: x, y: c, z: z }, null, 60, 11, 0.9);
  if (y < 0.05 || nadeFloor(x, y, z) > 0) addScorch(x, y, z, 3.8);
  blastLight(x, y + 1.4, z, 7, 26, 0.38, 0xffa552);
}
function flashBlast(x, y, z) {
  var i, a, c = y + 0.35;
  fxPuff({ map: glowTex, glow: true, x: x, y: c, z: z, s0: 4, s1: 13, dur: 0.20, op: 1, c0: [1, 1, 1], c1: [0.8, 0.9, 1] });
  fxPuff({ map: flashMat.map, glow: true, x: x, y: c, z: z, s0: 5, s1: 8, dur: 0.13, op: 1, c0: [1, 1, 1], c1: [0.8, 0.9, 1] });
  for (i = 0; i < 7; i++) {
    a = i * 2.39996;
    fxPuff({ map: smokeTex, wait: 0.03, x: x, y: c, z: z, vx: Math.cos(a) * 2.2, vy: 0.8 + Math.random() * 1.2, vz: Math.sin(a) * 2.2, drag: 2.6, rise: 0.25,
      s0: 0.5, s1: 1.9, dur: 1.1 + Math.random() * 0.5, op: 0.5, c0: [0.95, 0.95, 0.96], c1: [0.80, 0.80, 0.82] });
  }
  spawnSparks({ x: x, y: c, z: z }, null, 26, 7, 0.5);
  addScorch(x, y, z, 1.3);
  blastLight(x, y + 1.2, z, 12, 42, 0.22, 0xf2f6ff);
}
function updateBlasts(dt) {
  var i;
  for (i = fxParts.length - 1; i >= 0; i--) {
    var o = fxParts[i], m = o.m;
    o.age += dt;
    if (o.age < 0) continue;
    if (o.age >= o.dur) { removeFx(i); continue; }
    var q = o.age / o.dur, e = 1 - (1 - q) * (1 - q), f = Math.exp(-(o.drag || 0) * dt);
    m.visible = true;
    if (o.vx !== undefined) {
      m.position.x += o.vx * dt; m.position.y += o.vy * dt; m.position.z += o.vz * dt;
      o.vx *= f; o.vz *= f; o.vy = o.vy * f + (o.rise || 0) * dt;
    }
    m.scale.setScalar(o.s0 + (o.s1 - o.s0) * e);
    m.material.opacity = o.op * (o.glow ? 1 - q : 1 - q * q);
    m.material.rotation += o.turn * dt * (1 - q);
    m.material.color.setRGB(mix(o.c0[0], o.c1[0], q), mix(o.c0[1], o.c1[1], q), mix(o.c0[2], o.c1[2], q));
  }
  for (i = scorches.length - 1; i >= 0; i--) {
    var s = scorches[i];
    s.age += dt;
    s.m.material.opacity = 0.8 * clamp01((20 - s.age) / 4);
    if (s.age >= 20) removeScorch(i);
  }
  updateSparks(dt);
  if (blastT > 0) {
    blastT -= dt;
    if (blastT <= 0) endBlastLight(); else flashLight.intensity = blastPower * Math.pow(blastT / blastDur, 1.6);
  }
}
function clearBlasts() {
  while (fxParts.length) removeFx(0);
  while (scorches.length) removeScorch(0);
  for (var i = 0; i < SPARK_N; i++) { spLife[i] = 0; spPos[i * 3 + 1] = -50; }
  sparkGeo.attributes.position.needsUpdate = true;
  if (blastT > 0) endBlastLight();
}
