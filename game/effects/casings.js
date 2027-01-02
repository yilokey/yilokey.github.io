/* BASIC-STRIKE · Boş kovanlar
   Ateş edince kovan silahın sağından fırlar, yerde seker, yan yatar ve bir süre kalır. AWP'de sürgü çekilince çıkar.
   Kovanın boyu, çıktığı yer ve fırlama hızı silahın kendi dosyasındadır: "casing" satırı. Nova'nın fişeği ayrıdır: dropped-mags.js
   Bütün kovanlar en çok iki çizimde toplanır, kalabalıkta da FPS'i yormaz. */
'use strict';

var CASE_LIFE = 10;                // yerde kalma süresi (sn)
var CASE_MAX = 120;                // aynı anda en çok kaç kovan (grafik Düşük'te üçte biri); dolunca en eskisi kalkar
var CASE_FAR = 24;                 // başkalarının kovanı bu uzaklıktan sonra seçilmez, çizilmez (m)
var CASE_SHOW = 1.25;              // gerçek boyuna göre büyütme: seçilebilsin
var CASE_TICK = 0.17;              // seri ateşte iki kovan sesi arası en az (sn)
var casings = [], caseDirty = false, caseSndAt = 0;
var _csP = new THREE.Vector3(), _csQ = new THREE.Quaternion(), _csS = new THREE.Vector3(), _csA = new THREE.Vector3(), _csB = new THREE.Vector3(), _csM = new THREE.Matrix4();

/* kovanın biçimi: boyu 1, çapı 1; her silah kendi ölçüsüne göre büyütür. Ekseni Y: dibi aşağıda, ağzı yukarıda.
   her satır: [yarıçap, y, yarıçap, y, renk] */
function caseGeometry(rows) {
  var P = [], N = [], C = [], I = [], seg = 9;
  rows.forEach(function (r) {
    var base = P.length / 3, nr = r[3] - r[1], ny = r[0] - r[2], l = Math.sqrt(nr * nr + ny * ny) || 1, c = new THREE.Color(r[4]).convertSRGBToLinear(), i, a, k;
    for (i = 0; i <= seg; i++) {
      a = i / seg * Math.PI * 2;
      for (k = 0; k < 2; k++) {
        P.push(Math.cos(a) * r[k * 2], r[k * 2 + 1], Math.sin(a) * r[k * 2]);
        N.push(Math.cos(a) * nr / l, ny / l, Math.sin(a) * nr / l);
        C.push(c.r, c.g, c.b);
      }
      if (i < seg) { k = base + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
  });
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  return g;
}
var CASE_BRASS = 0xd6a24a, CASE_DARK = 0x5a3f1c, CASE_IN = 0x17110a;
var CASE_BASE = [[0, -0.494, 0.19, -0.494, 0xb9a98a], [0.19, -0.5, 0.5, -0.5, CASE_BRASS], [0.5, -0.5, 0.5, -0.455, CASE_BRASS], [0.43, -0.45, 0.43, -0.405, CASE_DARK]];      // kapsül, dip, tırnak, oluk
var caseMat = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xffdf9a, shininess: 46 });
// 0: düz kovan (tabanca, hafif makineli), 1: boğazlı kovan (tüfek)
var caseMesh = [
  CASE_BASE.concat([[0.49, -0.395, 0.48, 0.5, CASE_BRASS], [0.48, 0.5, 0.41, 0.5, CASE_BRASS], [0.41, 0.5, 0.40, -0.1, CASE_IN], [0.40, -0.1, 0, -0.1, CASE_IN]]),
  CASE_BASE.concat([[0.49, -0.395, 0.46, 0.20, CASE_BRASS], [0.46, 0.20, 0.33, 0.31, CASE_BRASS], [0.33, 0.31, 0.325, 0.5, CASE_BRASS], [0.325, 0.5, 0.265, 0.5, CASE_BRASS], [0.265, 0.5, 0.26, 0.1, CASE_IN], [0.26, 0.1, 0, 0.1, CASE_IN]])
].map(function (rows) {
  var m = new THREE.InstancedMesh(caseGeometry(rows), caseMat, CASE_MAX);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.count = 0; m.visible = false; m.frustumCulled = false; m.receiveShadow = true;
  m.userData.noHit = true;
  scene.add(m);
  return m;
});

/* gun: silah, k: modelin gun içindeki ölçeği, scale: gerçek boya göre büyüklüğü, vx vz: silahı tutanın hızı, x z: silahı tutanın yeri,
   snd: yere düşünce çalacak ses düzeyi (0 sessiz) */
function ejectCasing(id, gun, k, scale, vx, vz, x, z, snd) {
  var C = WEAPON_DEFS[id] && WEAPON_DEFS[id].casing;
  if (!C) return;
  function near(v) { return v * (0.80 + Math.random() * 0.40); }
  gun.updateWorldMatrix(true, false);
  gun.matrixWorld.decompose(_csP, _csQ, _csS);
  var p = gun.localToWorld(new THREE.Vector3().fromArray(C.port).multiplyScalar(k));
  if (nadeSolid(p.x, p.y, p.z)) { p.x = x; p.z = z; }            // silahın ucu duvarın içinde: kovan duvarda kalmasın
  var v = new THREE.Vector3(near(C.throw[0]), near(C.throw[1]), -near(C.throw[2])).applyQuaternion(_csQ);
  v.x += vx * 0.9; v.z += vz * 0.9;
  var max = videoCfg.shadow === 'simple' ? CASE_MAX / 3 | 0 : CASE_MAX;
  while (casings.length >= max) casings.shift();
  casings.push({ kind: C.neck ? 1 : 0, big: !!C.big, rate: C.rate || 1, p: p, v: v, scale: scale, snd: snd,
    d: C.dia / 1000 * CASE_SHOW, l: C.len / 1000 * CASE_SHOW,
    q: _csQ.clone().multiply(new THREE.Quaternion().setFromAxisAngle(_csA.set(1, 0, 0), -Math.PI / 2)),      // ağzı namluya bakar
    ax: new THREE.Vector3(Math.random() - 0.5, 1, Math.random() - 0.5).applyQuaternion(_csQ).normalize(), spin: (Math.random() < 0.2 ? 1 : -1) * (16 + Math.random() * 16),
    t: 0, hits: 0, lie: null, rest: 0 });
  caseDirty = true;
}
// ekrandaki silahtan: kendi ateşin ya da gözünden izlediğin arkadaşınki
function ejectViewCasing(id) {
  var gw = weaponGroups[id];
  camera.updateMatrixWorld(true);
  ejectCasing(id, gw, 1, gw.scale.x / WEAPON_DEFS[id].hold.k, player.vx, player.vz, player.x, player.z, 1);
}
// askerin elinden. AWP'nin büyük kovanı uzaktan da duyulur
function ejectSoldierCasing(t) {
  if (specEyes() === t) { ejectViewCasing(t.curGunId); return; }
  var d = soldierDist(t), g = t.group.position;
  if (d < CASE_FAR && t.gunG && t.hold) ejectCasing(t.curGunId, t.gunG, t.hold.k, 1, t.velX || 0, t.velZ || 0, g.x, g.z, t.curGunId === 'sniper' ? Math.max(0, 1 - d / RELOAD_HEAR) : 0);
}
function clearCasings() { casings.length = 0; caseDirty = true; }

// o anki dönüşünde yarı yüksekliği
function caseHeight(c) {
  var y = Math.abs(_csA.set(0, 1, 0).applyQuaternion(c.q).y);
  return (y * c.l + Math.sqrt(Math.max(0, 1 - y * y)) * c.d) * 0.5 * c.scale;
}
function caseSound(c) {
  var now = performance.now() / 1000;
  if (!c.snd || !c.big && now - caseSndAt < CASE_TICK) return;
  if (!c.big) caseSndAt = now;
  soundFrom(c.p.x, c.p.z, function () { playCasing(c.big, c.rate, c.snd); });
}
// yere ilk değdiği an ses çıkarır; her sekişte yavaşlar, sonunda yan yatar
function stepCasing(c, dt) {
  var p = c.p, v = c.v, y0 = p.y, fl;
  if (c.scale < 1) c.scale = Math.min(1, c.scale + dt * 1.6);
  if (c.lie) {                                                    // yatıyor: dönüşü oturur, azıcık kayar
    c.rest += dt;
    c.q.slerp(c.lie, Math.min(1, dt * 16));
    v.multiplyScalar(Math.exp(-7 * dt)); v.y = 0;
    if (!nadeSolid(p.x + v.x * dt, p.y, p.z + v.z * dt)) { p.x += v.x * dt; p.z += v.z * dt; }
    p.y += ((nadeFloor(p.x, p.y, p.z) || floorLift()) + caseHeight(c) - p.y) * Math.min(1, dt * 20);
    return;
  }
  v.y -= 9.8 * dt;
  if (nadeSolid(p.x + v.x * dt, p.y, p.z + v.z * dt)) { v.x *= -0.25; v.z *= -0.25; } else { p.x += v.x * dt; p.z += v.z * dt; }
  p.y += v.y * dt;
  c.q.premultiply(_csQ.setFromAxisAngle(c.ax, c.spin * dt));
  if (v.y > 0) return;
  fl = (nadeFloor(p.x, y0, p.z) || floorLift()) + caseHeight(c);      // önceki yüksekliğe bakılır: hızlı düşen kovan kasanın üstünü atlamasın
  if (p.y > fl) return;
  p.y = fl;
  if (!c.hits++) caseSound(c);
  v.y *= -(0.26 + Math.random() * 0.20); v.x *= 0.55; v.z *= 0.55;
  c.ax.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); c.spin *= 0.6;
  if (v.y > 0.45 && c.hits < 4) return;
  _csA.set(0, 1, 0).applyQuaternion(c.q); _csB.set(_csA.x, 0, _csA.z);
  if (_csB.lengthSq() < 0.01) _csB.set(Math.random() - 0.5, 0, Math.random() - 0.5);
  c.lie = new THREE.Quaternion().setFromUnitVectors(_csA, _csB.normalize()).multiply(c.q);
}
function updateCasings(dt) {
  var i, c, n = [0, 0], fade;
  for (i = casings.length - 1; i >= 0; i--) {
    c = casings[i]; c.t += dt;
    if (c.t > CASE_LIFE) { casings.splice(i, 1); caseDirty = true; continue; }
    if (c.rest < 0.6) { stepCasing(c, dt); caseDirty = true; }        // duran kovan hesap istemez
    else if (c.t > CASE_LIFE - 0.4) caseDirty = true;
  }
  if (!caseDirty) return;
  caseDirty = false;
  for (i = 0; i < casings.length; i++) {
    c = casings[i]; fade = Math.min(1, (CASE_LIFE - c.t) / 0.4) * c.scale;      // süresi dolan küçülüp kaybolur
    caseMesh[c.kind].setMatrixAt(n[c.kind]++, _csM.compose(c.p, c.q, _csS.set(c.d * fade, c.l * fade, c.d * fade)));
  }
  for (i = 0; i < 2; i++) { caseMesh[i].count = n[i]; caseMesh[i].visible = n[i] > 0; caseMesh[i].instanceMatrix.needsUpdate = true; }
}
