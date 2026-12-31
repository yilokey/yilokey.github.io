/* BASIC-STRIKE · Silah hareketi
   Geri tepme, sallanma ve otomatik ateş döngüsü. Şarjör değiştirirken görünüş: reload-view.js */
'use strict';

var swayX = 0, swayY = 0, slideT = 0;

// birinci şahıs modeli duvara/kutuya girmesin: kameranın önünde kısa bir ışın
var _viewRay = new THREE.Raycaster();
var _viewFwd = new THREE.Vector3();

function viewWallPush() {
  camera.updateMatrixWorld(true);
  camera.getWorldDirection(_viewFwd);
  _viewRay.set(camera.position, _viewFwd);
  _viewRay.far = 1.35;
  var hh = _viewRay.intersectObjects(hittables, false);
  for (var i = 0; i < hh.length; i++) {
    var o = hh[i].object;
    if (o && o.__tgt) continue;           // canlı/ölü gövde silahı geri itmesin
    return Math.max(0, 1.35 - hh[i].distance);
  }
  return 0;
}
function updateWeapon(dt) {
  if (spec.on) { specWeapon(dt); return; }      // ölüyken izlenen arkadaşın silahı: game/player/spectate-view.js
  if (raiseT < 1) raiseT = Math.min(1, raiseT + dt / 0.28);
  gunKick = Math.max(0, gunKick - dt * 7);
  stepRecoil(dt);                          // ateş kesildiyse nişan eski yerine iner
  stepRise(dt);                            // silahın elde şahlanması
  // tabancalarda nişan bloom'u daha çabuk toparlanır (tekli/seri atışta isabet hissi)
  bloom = Math.max(0, bloom - dt * (currentWeapon().cls === 'pistol' ? 0.2 : 0.09));
  var w = currentWeapon();
  if (gadgetSel) {
    updateNadeView(dt);                 // game/grenades/grenade-view.js
    return;
  }
  if (w.melee) {
    if (!paused && !menuOpen && !chatOpen && !buyOpen && !sideOpen && player.hp > 0) {
      if (triggerHeavyQueued) fireShot(true);
      else if (triggerQueued) fireShot(false);
    }
    triggerQueued = false;
    triggerHeavyQueued = false;
    updateKnifeView(dt, weaponGroups[w.id]);
    return;
  }
  // --- AWP sürgü döngüsü + otomatik yeniden dürbünleme ---
  var boltQ = -1;                          // sürgü hareketinin neresinde (0..1), yoksa -1
  if (awpBoltT > 0) {
    if (!paused) awpBoltT = Math.max(0, awpBoltT - dt);
    boltQ = 1 - awpBoltT / AWP_BOLT_TIME;
    if (!paused) { boltSounds(awpBoltSnd, boltQ, function (kind) { playReloadStage(kind, w.id, 1); }); awpBoltSnd = boltQ; }
    if (awpBoltT <= 0) {
      boltQ = -1;
      nextShotTime = 0;                    // silah kuruldu: beklemeden ateş edilebilir
      if (awpRescopePending && player.hp > 0 && !reloading && currentWeapon().id === 'sniper') {
        scopeLevel = awpRescopeLevel;
        applyScope();
        playScope();
      }
      awpRescopePending = false;
      awpRescopeLevel = 0;
      awpBoltSnd = 0;
      updateHudAmmo();
    }
  }
  stepReload();                            // game/weapons/reload.js
  if (!reloading && !gadgetSel && player.hp > 0 && awpBoltT <= 0 &&
      ammo[curW] <= 0 && reserve[curW] > 0) startReload();
  var active = !paused && !menuOpen && !chatOpen && !buyOpen && !sideOpen && player.hp > 0;
  if (active && (triggerQueued || w.auto && triggerHeld)) {
    fireShot(false);
  }
  triggerQueued = active && triggerQueued && (awpBoltT > 0 && awpBoltT < AWP_EARLY || cockNearEnd());
  triggerHeavyQueued = false;
  stepCock(dt);                            // game/weapons/draw-cock.js
  drawGunView(dt, w, boltQ);
}
// tüfek ve tabancanın ekrandaki yeri: tepme, sallanma, şarjör değiştirme
function drawGunView(dt, w, boltQ) {
  var gw = weaponGroups[w.id];
  if (gw) {
    var nowS = performance.now() / 1000;
    var rv = reloadViewMove(w, boltQ);
    var sprint = stepRunPose(dt, !scoped && !reloading && cockT < 0);      // game/weapons/view-clips.js
    var breath = Math.sin(nowS * 1.7) * 0.0016;
    var sw = scoped ? 0.3 : 1;
    swayX *= Math.max(0, 1 - dt * 5);
    swayY *= Math.max(0, 1 - dt * 5);
    var base = w.pos;
    gw.position.set(
      base.x + Math.sin(bobT * 0.5) * 0.01 * bobAmt + swayX * sw - sprint * 0.05 + rv[0],
      base.y + Math.cos(bobT) * 0.012 * bobAmt - (1 - raiseT) * 0.3 - player.crouch * 0.02 + breath + swayY * sw + rv[1] + gunRise * 0.06,
      base.z + gunKick * 0.07 + gunRise * 0.10 + sprint * 0.05 + rv[2]
    );
    gw.rotation.x = gunKick * 0.09 + gunRise + sprint * 0.1 + rv[3];
    gw.rotation.y = rv[4];
    gw.rotation.z = sprint * 0.09 + swayX * sw * 2.5 + rv[5];
    // duvara/kutuya yaklaşınca silahı kameraya çek, namlu içeri girmesin
    if (!scoped) {
      var wPush = viewWallPush();
      if (wPush > 0) {
        // geri çekme sınırlı: silah asla kameranın gerisine/arkasına geçmesin
        var maxBack = Math.max(0.10, -0.16 - base.z);
        var wp2 = Math.max(0, Math.min(maxBack, wPush - 0.28));
        gw.position.z += wp2;
        gw.position.y += wp2 * 0.16;
        gw.rotation.x -= wp2 * 0.55;
        gw.rotation.z += wp2 * 0.22;
      }
    }
    if (gunRise && flashT > 0) {           // namlu alevi şahlanan namluyla birlikte kalkar
      gw.updateMatrix();
      flashGroup.position.copy(gw.userData.muzzle.position).applyMatrix4(gw.matrix);
    }
    if (!paused) slideT = Math.max(0, slideT - dt / 0.09);
    updateReloadView(gw, w, boltQ);        // eller, şarjör, kurma kolu, sürgü
  }
}
