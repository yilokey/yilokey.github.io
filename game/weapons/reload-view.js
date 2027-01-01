/* BASIC-STRIKE · Şarjör değiştirme: elde görünüşü
   Silahın yatması, şarjörü tutan sol el, kurma kolu, tabanca sürgüsü ve AWP sürgüsü.
   Ne zaman ne olacağı: game/weapons/reload.js */
'use strict';

// silahın duruşu: [sağ, yukarı, geri (m), öne eğim, dönüş, yatış (radyan)]. mag: şarjör takılırken, cock: silah kurulurken
var RELOAD_VIEW = {
  rifle:  { mag: [-0.075, 0.035, 0.020, 0.34, 0.20, -0.42], cock: [-0.060, 0.010, 0.030, 0.16, 0.16, 0.62] },
  rifle2: { mag: [-0.075, 0.035, 0.020, 0.34, 0.20, -0.42], cock: [-0.050, 0.020, 0.030, 0.20, 0.10, -0.34] },
  sniper: { mag: [-0.085, 0.045, 0.030, 0.30, 0.18, -0.40], cock: [-0.030, -0.030, 0.045, 0.24, 0.04, -0.12] },
  smg:    { mag: [-0.060, 0.050, 0.020, 0.36, 0.18, -0.38], cock: [-0.065, 0.040, 0.020, 0.16, 0.14, -0.16] },
  smg2:   { mag: [-0.060, 0.055, 0.020, 0.36, 0.18, -0.38], cock: [-0.065, 0.025, 0.020, 0.12, 0.16, -0.20] },
  shotgun: { mag: [-0.070, 0.060, 0.030, 0.30, 0.22, -0.62], cock: [-0.020, 0.005, 0.035, 0.10, 0.05, -0.12] },
  pistol: { mag: [-0.070, 0.055, 0.015, 0.42, 0.12, -0.34], cock: [-0.020, 0.020, 0.020, 0.14, 0.04, -0.10] }
};
var AWP_BOLT = { x: 0.042, y: 0.045, lift: 0.80, back: 0.105 };        // sürgünün ekseni, kalkma açısı, geri gidişi
var VIEW_BELT = new THREE.Vector3(-0.06, -0.62, -0.34);                  // kemerdeki şarjörlük (kameraya göre)
var viewReload = newReloadPose(), viewReloadMove = [0, 0, 0, 0, 0, 0];
var _rvInv = new THREE.Matrix4(), _rvBelt = new THREE.Vector3(), _rvEl = new THREE.Vector3(), _rvUp = new THREE.Vector3(0, 1, 0);

// silahın o anki kayması ve yatması; silahın yeri hesaplanmadan önce çağrılır. boltQ: AWP'de ateş sonrası sürgü
function reloadViewMove(w, boltQ) {
  var V = RELOAD_VIEW[w.id] || RELOAD_VIEW.pistol, o = viewReload, m = viewReloadMove, i;
  if (!reloading) {
    var k = boltQ >= 0 ? 0.6 * smooth01(Math.min(1, boltQ / 0.22, (1 - boltQ) / 0.22)) : 0;
    if (cockT >= 0) { cockMove(); k = Math.max(k, cockLean * (w.id === 'sniper' ? 0.6 : 1)); }      // game/weapons/draw-cock.js
    for (i = 0; i < 6; i++) m[i] = V.cock[i] * k;
    if (cockT >= 0) { m[1] += cockJolt * 0.010; m[2] += cockJolt * 0.008; m[3] += cockJolt * 0.040; }
    return m;
  }
  reloadPose(playerReloadKit(), reloadTime(), reloadEmpty, _rvBelt, o);
  for (i = 0; i < 6; i++) m[i] = V.mag[i] * o.tilt + V.cock[i] * o.cock;
  m[1] += o.jolt * 0.012; m[2] += o.jolt * 0.010; m[3] += o.jolt * 0.045;
  return m;
}

// el silaha göre p noktasında q yönünde; ön kol kameraya göre sabit duran dirseğe uzanır
// shift: dirseğin kayması (yazılmayabilir)
function placeViewArm(gw, w, arm, part, shift) {
  var d = arm.userData;
  arm.position.copy(part.p);
  d.hand.quaternion.copy(part.q);
  setViewHandPose(d.hand, part.pose);
  _rvEl.copy(d.elbow);
  if (shift) _rvEl.add(shift);
  _rvEl.multiplyScalar(gw.scale.x);
  _rvEl.x += w.pos.x; _rvEl.y += w.pos.y; _rvEl.z += w.pos.z;
  _rvEl.applyMatrix4(_rvInv).sub(part.p).normalize();
  d.sleeve.quaternion.setFromUnitVectors(_rvUp, _rvEl);
  d.moved = true;
}
function restViewArm(arm) {
  if (!arm || !arm.userData.moved) return;
  var d = arm.userData;
  d.moved = false;
  arm.position.copy(d.base);
  d.hand.quaternion.copy(d.baseQ); d.sleeve.quaternion.copy(d.sleeveQ);
  setViewHandPose(d.hand, d.basePose);
}
function setViewHandPose(hand, pose) {
  if (hand.userData.pose === pose) return;
  hand.userData.pose = pose;
  dressViewPart(hand);
}

// silah yerine konduktan sonra: eller, şarjör, kurma kolu, sürgü. boltQ: AWP'de ateş sonrası sürgü (0..1, yoksa -1)
function updateReloadView(gw, w, boltQ) {
  var U = gw.userData, K = playerReloadKit(), o = viewReload, t = reloading ? reloadTime() : 0;
  if (!K) return;
  gw.updateMatrix();
  _rvInv.copy(gw.matrix).invert();
  if (reloading) {
    _rvBelt.copy(VIEW_BELT).applyMatrix4(_rvInv);
    reloadPose(K, t, reloadEmpty, _rvBelt, o);
    placeViewArm(gw, w, U.leftArm, o.left);
  } else {
    o.magOn = true; o.mag.p.set(0, 0, 0); o.mag.q.set(0, 0, 0, 1); o.pull = o.lift = o.back = o.rack = 0;
    if (cockT >= 0) cockPose(o);         // game/weapons/draw-cock.js
    var pumpOn = K.pump && boltQ >= 0;
    if (pumpOn) pumpPose(K, boltQ, o);   // game/weapons/shell-reload.js
    if (pumpOn) placeViewArm(gw, w, U.leftArm, o.left);
    else if (cockT >= 0 && !K.bolt) placeViewArm(gw, w, U.leftArm, o.left, cockElbow); else restViewArm(U.leftArm);
    if (K.bolt && boltQ >= 0) boltPose(K, boltQ, o);
  }
  if (K.bolt && (boltQ >= 0 || cockT >= 0 || (reloading && reloadEmpty && t >= K.T.cock))) placeViewArm(gw, w, U.rightArm, o.right);
  else restViewArm(U.rightArm);
  var mag = U.mag;
  mag.visible = o.magOn;
  mag.position.copy(mag.userData.base).add(o.mag.p);
  mag.quaternion.multiplyQuaternions(o.mag.q, mag.userData.baseQ);
  if (U.charge) { U.charge.position.z = U.charge.userData.baseZ + Math.max(o.pull, o.rack) * U.charge.userData.travel; }          // AK kurma kolu
  if (U.handle) U.handle.position.z = U.handle.userData.baseZ + o.rack * U.handle.userData.travel;                              // M4 kurma kolu
  if (U.pump) U.pump.position.z = U.pump.userData.baseZ + o.rack * U.pump.userData.travel;                                      // pompa
  if (U.catch) U.catch.position.x = U.catch.userData.baseX + o.pull * 0.005;                 // M4 sürgü mandalı
  if (U.bolt) {
    U.bolt.position.z = U.bolt.userData.baseZ + o.back * AWP_BOLT.back;
    U.bolt.rotation.z = o.lift * AWP_BOLT.lift;
  }
  // tabanca sürgüsü: ateşte geri tepip öne döner; son mermiden sonra geride kalır, şarjör girince öne kapanır
  if (U.slide) {
    var lock = reloading ? (reloadEmpty ? 1 - clamp01((t - K.T.slam) / 0.05) : 0) : !spec.on && ammo[curW] <= 0 ? 1 : 0;
    var kick = Math.sin(Math.PI * (1 - slideT));
    if (lock && slideT < 0.5) kick = 0;
    U.slide.position.z = U.slide.userData.baseZ + Math.max(kick, o.rack, lock && (slideT < 0.5 || reloading) ? lock : 0) * U.slide.userData.travel;
  }
}

// boş şarjör elden düşer: yerdeki şarjör gerçek boyundadır, düşerken o boya gelir
function dropViewMag(K) {
  var gw = weaponGroups[K.id], mag = gw.userData.mag, f = _rvEl;
  camera.updateMatrixWorld(true);
  reloadMagAt(viewReload.mag, K, 1);
  mag.position.copy(mag.userData.base).add(viewReload.mag.p);
  mag.quaternion.multiplyQuaternions(viewReload.mag.q, mag.userData.baseQ);
  mag.updateMatrixWorld(true);
  camera.getWorldDirection(f);
  dropMag(K.id, mag, gw.scale.x / WEAPON_DEFS[K.id].hold.k, mag.userData.baseQ, player.vx * 0.8 + f.z * 0.35, -0.9, player.vz * 0.8 - f.x * 0.35);
}
