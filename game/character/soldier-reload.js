/* BASIC-STRIKE · Karakter: şarjör değiştirme
   Botların ve diğer oyuncuların şarjör değiştirmesi: şarjör yerinden çıkar, eskisi düşer, yenisi takılır,
   silah boşsa kurulur. AWP'de her atıştan sonra da sürgü çekilir. Yakındaysan sesi
   duyulur. Zamanlaması senin elindekiyle aynıdır (game/weapons/reload.js). */
'use strict';

var RELOAD_HEAR = 15;              // şarjör sesinin duyulduğu uzaklık (m)
var _srPose = newReloadPose(), _srBelt = new THREE.Vector3(), _srQ = new THREE.Quaternion();

// at: hareketin kaçıncı saniyesinden başlayacağı (ağdan geç gelen oyuncu için)
function startSoldierReload(t, empty, at) {
  var K = reloadKit(t.curGunId);
  if (!K || t.state !== 'alive') return;
  endSoldierReload(t);
  var M = heldModel(K.id), gm = t.gunModels[K.id];
  gm.geometry = M.body.geo; gm.material = M.body.mats;            // silahın şarjörsüz hâli
  if (!t.magMesh) {
    t.magMesh = new THREE.Mesh(M.mag.geo, M.mag.mats);
    t.magMesh.userData.noHit = true; t.magMesh.castShadow = true;
    t.gunG.add(t.magMesh);
  }
  t.magMesh.geometry = M.mag.geo; t.magMesh.material = M.mag.mats;
  t.magMesh.position.copy(M.mag.pivot); t.magMesh.quaternion.set(0, 0, 0, 1);
  t.magMesh.visible = true;
  t.rl = { K: K, empty: !!empty, t: at || 0, step: reloadSteps(K, !!empty, 0, at || 0, null) };
}
function endSoldierReload(t) {
  t.boltQ = -1;
  if (!t.rl) return;
  var M = heldModel(t.rl.K.id), gm = t.gunModels[t.rl.K.id];
  t.rl = null;
  if (gm) { gm.geometry = M.geo; gm.material = M.mats; }
  if (t.magMesh) t.magMesh.visible = false;
  if (!t.rag) { setHandPose(t, -1, t.gripL ? t.gripL.pose : 'open'); setHandPose(t, 1, t.gripR.pose); }
}
// ateşten sonra sürgü çekme (AWP). t.boltQ: hareketin neresinde (0..1), yoksa -1
function startSoldierBolt(t) {
  var K = reloadKit(t.curGunId);
  if (K && K.bolt && !t.rl && t.state === 'alive') t.boltQ = 0;
}
function stepSoldierBolt(t, dt) {
  var a = t.boltQ, b = a + dt / AWP_BOLT_TIME;
  boltSounds(a, b, function (kind) { soldierSound(t, kind, t.curGunId); });
  t.boltQ = b < 1 ? b : -1;
  if (b >= 1 && t.gripR) setHandPose(t, 1, t.gripR.pose);
}
function soldierSound(t, kind, id) {
  var v = 1 - soldierDist(t) / RELOAD_HEAR, g = t.group.position;
  if (v > 0) soundFrom(g.x, g.z, function () { playReloadStage(kind, id, v); });
}
function soldierDist(t) {
  var g = t.group.position;
  return Math.sqrt((g.x - player.x) * (g.x - player.x) + (g.z - player.z) * (g.z - player.z));
}
function stepSoldierReload(t, dt) {
  var R = t.rl;
  if (t.boltQ >= 0) stepSoldierBolt(t, dt);
  if (!R) return;
  R.t += dt;
  R.step = reloadSteps(R.K, R.empty, R.step, R.t, function (kind) {
    var d = soldierDist(t);
    if (kind === 'seat' && !t.isRemote && !t.isGhost) t.clip = botMagSize(t);
    if (kind === 'drop') { if (d < 45) dropSoldierMag(t); }
    else soldierSound(t, kind, R.K.id);
    if (kind === 'out' || kind === 'seat') botHear(t.team, t.group.position.x, t.group.position.z, BOT_RELOAD_HEAR, 'reload', t.id);
  });
  if (R.t >= reloadLength(R.K, R.empty)) { endSoldierReload(t); t.rlDone = true; }
}
function dropSoldierMag(t) {
  var c = Math.cos(t.group.rotation.y), s = Math.sin(t.group.rotation.y);
  t.magMesh.updateMatrixWorld(true);
  dropMag(t.rl.K.id, t.magMesh, 1, null, t.velX * 0.8 - c * 0.25, -0.6, t.velZ * 0.8 + s * 0.25);
}
// ağdan gelen bilgi: mode 0 yok, 1 yalnız şarjör, 2 silah boş; at: geçen süre (eski sürümde yazmaz)
function netSoldierReload(t, mode, at) {
  mode = mode | 0; at = +at || 0;
  if (!mode || t.state !== 'alive') { if (t.rl) endSoldierReload(t); t.rlDone = false; return; }
  if (t.rl) {
    if ((mode === 2) !== t.rl.empty || at && at < t.rl.t - 0.5) startSoldierReload(t, mode === 2, at);
    else if (at > t.rl.t + 0.3) t.rl.t = at;
  } else if (!t.rlDone || at && at < 0.4) { t.rlDone = false; startSoldierReload(t, mode === 2, at); }
}

// --- duruş (pose.js çağırır) ---
// silahın yatması: P.reload şarjör takılırken, P.cock silah kurulurken 0..1
function soldierReloadTilt(t, P) {
  P.rl = t.rl || null; P.bolt = t.boltQ >= 0 ? t.boltQ : -1; P.reload = P.cock = 0;
  if (!t.rl) return;
  reloadPose(t.rl.K, t.rl.t, t.rl.empty, _srBelt.set(0, 0, 0), _srPose);
  P.reload = _srPose.tilt; P.cock = _srPose.cock;
}
// ateşten sonra: sağ el sürgü kolunda, sol el yerinde
function soldierBoltPose(t, P) {
  var K = reloadKit(t.curGunId), o = _srPose;
  if (!K || !K.bolt) return null;
  o.left.p.copy(K.base.p); o.left.q.copy(K.base.q); o.left.pose = K.base.pose;
  boltPose(K, P.bolt, o);
  if (t.handR.userData.pose !== o.right.pose) setHandPose(t, 1, o.right.pose);
  return o;
}
// silah yerine konduktan sonra: eller ve şarjör silaha göre
function soldierReloadPose(t, P, H) {
  var g = t.gunG, k = H.k, o = _srPose, m = t.magMesh, pv = heldModel(P.rl.K.id).mag.pivot;
  // şarjörlük: yeleğin sol altı
  _srBelt.set(-0.15, 0.10, -0.17).applyQuaternion(_mq[BN.hips]).add(_mp[BN.hips]).sub(g.position)
    .applyQuaternion(_srQ.copy(g.quaternion).invert()).multiplyScalar(1 / k);
  reloadPose(P.rl.K, P.rl.t, P.rl.empty, _srBelt, o);
  m.visible = o.magOn;
  m.position.copy(o.mag.p).multiplyScalar(k).add(pv);
  m.quaternion.copy(o.mag.q);
  if (t.handL.userData.pose !== o.left.pose) setHandPose(t, -1, o.left.pose);
  if (t.handR.userData.pose !== o.right.pose) setHandPose(t, 1, o.right.pose);
  return o;
}
