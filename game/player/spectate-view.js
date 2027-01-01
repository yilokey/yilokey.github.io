/* BASIC-STRIKE · Casual: izlenenin gözünden bakış
   Ölünce izlediğin arkadaşın kamerası ve elindeki silah: ateşi, dürbünü, şarjör değiştirmesi, bıçağı, bombası.
   Bakış onundur: fare kamerayı oynatmaz (game/input/mouse.js).
   Kimin izlendiği ve dışarıdan bakış: spectate.js. Kendi ölü elin boşta olduğu için onun silahı senin elinle çizilir. */
'use strict';

var specFps = true;                // göz bakışı mı, dışarıdan mı; oyun kapanana kadar son seçilen kalır
var specHid = null;                // gövdesi gizlenen asker (kamera kafasının içinde)
var specView = { who: null, gun: '', recoil: 0, melee: 0, thr: 0, snap: false, hold: 0 };

// göz bakışındaysak izlenen asker
function specEyes() { return spec.on && specFps && spec.t >= SPEC_WAIT ? specTarget() : null; }
function specToggle() {
  if (!spec.on || spec.t < SPEC_WAIT) return;
  specFps = !specFps;
  specView.snap = true;
  if (!specFps) specFace(specTarget());
  uiSound('tap');
}
function specHide(t) {
  if (specHid && specHid !== t) specHid.group.visible = true;
  specHid = t;
  if (t) t.group.visible = false;
}
// kamera onun gözünde
function specEyeCamera(t, dt) {
  var g = t.group, k = specView.snap ? 1 : 1 - Math.exp(-18 * dt);
  var pitch = t.isRemote || t.isGhost ? t.netPitch || 0 : t.aimPitch || 0, turn = g.rotation.y - player.yaw;
  specView.snap = false;
  turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
  player.yaw += turn * k;
  player.pitch += (pitch - player.pitch) * k;
  player.x = g.position.x; player.y = g.position.y; player.z = g.position.z;
  player.vx = player.vy = player.vz = 0;
  player.crouch = t.crouchAmt || 0; player.grounded = true;
  var pace = Math.min(1, Math.sqrt((t.velX || 0) * (t.velX || 0) + (t.velZ || 0) * (t.velZ || 0)) / RUN);
  specView.bob = (specView.bob || 0) + (pace - (specView.bob || 0)) * Math.min(1, dt * 8);
  bobAmt = moveAmt = specView.bob;
  camera.position.set(player.x, player.y + EYE - player.crouch * (EYE - 1.02) + Math.sin(bobT) * 0.038 * bobAmt * (1 - player.crouch * 0.55), player.z);
  camera.rotation.set(player.pitch, player.yaw, 0);
}

// izlenenin dürbünü (AWP): t.zoom botta botZoom'dan, oyuncuda ağdan gelir
function specScope(t, id, same) {
  var level = t && id === 'sniper' && t.state === 'alive' ? t.zoom || 0 : 0;
  if (level === scopeLevel) return;
  scopeLevel = level;
  applyScope();
  if (same && !(t.boltQ >= 0)) playScope();
}

// elindeki silah; updateWeapon ölüyken buraya gelir
function specWeapon(dt) {
  var t = specEyes(), V = specView, id = !t ? '' : t.busy === 'plant' ? 'c4' : t.busy ? '' : t.curGunId, i, w, gw, boltQ, same;
  if (!id) { if (V.who) specHandsOff(); return; }
  same = V.who === t && V.gun === id;
  var swapped = V.who === t;       // aynı askerin silahı değişti: o da kurar
  if (!same) {
    V.who = t; V.gun = id; V.recoil = t.recoil || 0; V.melee = t.meleeT || 0; V.thr = 0;
    gadgetSel = nades[id] !== undefined || id === 'c4' ? id : null;
    i = WEAPON_ORDER.indexOf(id);
    if (i >= 0) curW = i;
    resetNade();
    raiseT = 0; meleeSwingT = 0; slideT = gunKick = gunRise = gunRiseV = 0;
    updateViewTeam(t.look);
    applyScope();                    // nişangah da onun silahına göre
    if (swapped) startCock(id, true); else killCock();
  }
  specScope(t, id, same);
  if (!paused && raiseT < 1) raiseT = Math.min(1, raiseT + dt / 0.28);
  if (gadgetSel === 'c4') { V.typing = t.busy ? (V.typing || 0) + dt : 0; drawC4View(dt, t.busy ? V.typing : -1); return; }
  if (gadgetSel) { specNade(t, dt); return; }
  setViewKnife(t.knife);
  w = currentWeapon(); gw = weaponGroups[w.id];
  if (w.melee) {
    if ((t.meleeT || 0) > V.melee + 0.2) startKnifeSwing(!!t.meleeHeavy);
    V.melee = t.meleeT || 0;
    updateKnifeView(dt, gw);
    return;
  }
  gunKick = Math.max(0, gunKick - dt * 7);
  stepRise(dt);
  if ((t.recoil || 0) > V.recoil + 0.05) {           // ateş etti
    stopCock();
    gunKick = 1;
    if (w.cls === 'pistol') slideT = 1;
    gunRiseV += Math.E * (WEAPON_DEFS[w.id].hold.rise || 0);
    if (!w.silenced && gw.userData.muzzle) { camera.updateMatrixWorld(true); showFlash(camera.worldToLocal(gw.userData.muzzle.getWorldPosition(new THREE.Vector3()))); }
  }
  V.recoil = t.recoil || 0;
  reloading = !!(t.rl && t.rl.K.id === reloadKit(w.id).id);
  if (reloading) { reloadAt = performance.now() / 1000 - t.rl.t; reloadEmpty = t.rl.empty; reloadN = t.rl.K.n | 0; }
  boltQ = !reloading && t.boltQ >= 0 ? t.boltQ : -1;
  stepCock(dt);
  drawGunView(dt, w, boltQ);
}
// pimi çeker, tutar, atar
function specNade(t, dt) {
  var A = nadeAct, V = specView, parts = gadgetGroup.userData.parts[gadgetSel], thr = t.throwT || 0;
  A.t += dt; A.all += dt;
  if (thr > V.thr + 0.2) { A.phase = 'throw'; A.t = 0; A.mode = 'far'; A.out = false; parts.pin.visible = false; }
  else if (A.phase === 'idle' && t.netPrime && thr <= 0) { A.phase = 'pull'; A.mode = 'far'; A.t = A.all = 0; }
  else if (A.phase === 'pull') {
    if (A.t >= 0.135) parts.pin.visible = false;
    if (A.t >= NADE_PULL) { A.phase = 'hold'; A.t = 0; }
  } else if (A.phase === 'throw') {
    if (!A.out && A.t >= NADE_LET.far) { A.out = true; parts.all.visible = false; setNadeHand('open'); }
    if (A.t >= clipLength(NADE_CLIPS.far)) { raiseT = 0; resetNade(); }
  }
  V.thr = thr;
  drawNadeView(dt);
}
// kimse izlenmiyor ya da izlenen bomba kuruyor: eller boş
function specHandsOff() {
  specView.who = null; specView.gun = '';
  gadgetSel = null; reloading = false;
  resetNade();
  scopeLevel = 0;
  applyScope();
}
// izleme bitti: ellerin yeniden senin
function specViewStop() {
  specHide(null);
  specHandsOff();
  setViewKnife(knifeLook);
  curW = bestGun(); raiseT = 1; meleeSwingT = 0; gunKick = slideT = gunRise = gunRiseV = 0;
  player.crouch = bobAmt = moveAmt = 0;
  updateViewTeam(myLook());
  applyScope();
}
