/* BASIC-STRIKE · Silah hareketi
   Geri tepme, sallanma, şarjör animasyonu ve otomatik ateş döngüsü. */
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
  if (raiseT < 1) raiseT = Math.min(1, raiseT + dt / 0.28);
  gunKick = Math.max(0, gunKick - dt * 7);
  // tabancalarda nişan bloom'u daha çabuk toparlanır (tekli/seri atışta isabet hissi)
  bloom = Math.max(0, bloom - dt * (currentWeapon().cls === 'pistol' ? 0.2 : 0.09));
  var w = currentWeapon();
  if (gadgetSel) {
    updateNadeView(dt);                 // game/grenades/grenade-view.js
    return;
  }
  if (w.melee) {
    if (!paused && !menuOpen && !chatOpen && !buyOpen && player.hp > 0) {
      if (triggerHeavyQueued) fireShot(true);
      else if (triggerQueued) fireShot(false);
    }
    triggerQueued = false;
    triggerHeavyQueued = false;
    updateKnifeView(dt, weaponGroups[w.id]);
    return;
  }
  // --- AWP sürgü döngüsü + otomatik yeniden dürbünleme ---
  var boltAnim = 0;
  if (awpBoltT > 0) {
    if (!paused) awpBoltT = Math.max(0, awpBoltT - dt);
    var q = 1 - awpBoltT / AWP_BOLT_TIME;
    var pull = q < 0.46 ? (q / 0.46) : (1 - (q - 0.46) / 0.54);
    pull = Math.max(0, Math.min(1, pull));
    var bolt = weaponGroups.sniper.userData.bolt;
    if (bolt) {
      bolt.position.z = bolt.userData.baseZ + pull * 0.105;
      bolt.rotation.z = bolt.userData.baseRotZ - pull * 0.72;
    }
    boltAnim = Math.sin(Math.PI * Math.max(0, Math.min(1, q)));
    if (!paused && awpBoltSnd === 0 && q > 0.18) { awpBoltSnd = 1; playBoltPull(); }
    if (!paused && awpBoltSnd === 1 && q > 0.64) { awpBoltSnd = 2; playBoltSlam(true); }
    if (awpBoltT <= 0) {
      resetBoltHandle();
      if (awpRescopePending && player.hp > 0 && !reloading && currentWeapon().id === 'sniper') {
        scopeLevel = awpRescopeLevel;
        applyScope();
        playClack(1300, 0.028, 0.02);
      }
      awpRescopePending = false;
      awpRescopeLevel = 0;
      awpBoltSnd = 0;
      updateHudAmmo();
    }
  }
  if (reloading && performance.now() / 1000 >= reloadEnd) {
    reloading = false;
    var need = w.magSize - ammo[curW];
    var take = infAmmo ? need : Math.min(need, reserve[curW]);
    ammo[curW] += take;
    if (!infAmmo) reserve[curW] -= take;
    updateHudAmmo();
  }
  if (!reloading && !gadgetSel && player.hp > 0 && awpBoltT <= 0 &&
      ammo[curW] <= 0 && reserve[curW] > 0) startReload();
  var active = !paused && !menuOpen && !chatOpen && !buyOpen && player.hp > 0;
  if (active && (w.auto ? triggerHeld : triggerQueued)) {
    fireShot(false);
  }
  triggerQueued = false;
  triggerHeavyQueued = false;
  var gw = weaponGroups[w.id];
  if (gw) {
    var nowS = performance.now() / 1000;
    var rl = reloading ? Math.max(0, Math.min(1, 1 - (reloadEnd - nowS) / w.reloadTime)) : 0;
    if (reloading && !paused) {
      var stg = RELOAD_SFX[w.id];
      while (stg && reloadSfxIdx < stg.length && rl >= stg[reloadSfxIdx][0]) {
        playReloadStage(stg[reloadSfxIdx][1], w.id);
        reloadSfxIdx++;
      }
    }
    var dip = Math.sin(Math.PI * rl);
    var sprint = (!scoped && !reloading && player.grounded && !paused)
      ? Math.min(1, moveAmt) * (keys['shift'] ? 0.35 : 0.75) : 0;
    var breath = Math.sin(nowS * 1.7) * 0.0016;
    var sw = scoped ? 0.3 : 1;
    swayX *= Math.max(0, 1 - dt * 5);
    swayY *= Math.max(0, 1 - dt * 5);
    var base = w.pos;
    gw.position.set(
      base.x + Math.sin(bobT * 0.5) * 0.01 * bobAmt + swayX * sw - sprint * 0.05,
      base.y + Math.cos(bobT) * 0.012 * bobAmt - (1 - raiseT) * 0.3 - player.crouch * 0.02 + breath + swayY * sw - dip * 0.15 - boltAnim * 0.07,
      base.z + gunKick * 0.07 + sprint * 0.05 + boltAnim * 0.045
    );
    gw.rotation.x = gunKick * 0.09 + dip * 0.55 + sprint * 0.1 + boltAnim * 0.33;
    gw.rotation.y = 0;
    gw.rotation.z = -0.4 * dip + sprint * 0.09 + swayX * sw * 2.5 - boltAnim * 0.2;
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
    if (gw.userData.mag) {
      var mg = gw.userData.mag;
      if (mg.userData.baseZ === undefined) mg.userData.baseZ = mg.position.z;
      if (mg.userData.drop === undefined) mg.userData.drop = w.cls === 'pistol' ? 0.115 : 0.16;
      // önce şarjör yuvasından aşağı kayar, sonra yeni şarjör yukarı itilir
      var mOut = 0;
      if (reloading) {
        if (rl < 0.36) mOut = rl / 0.36;
        else if (rl < 0.62) mOut = 1;
        else if (rl < 0.84) mOut = 1 - (rl - 0.62) / 0.22;
        if (mOut > 0) mOut = mOut * mOut * (3 - 2 * mOut);
      }
      mg.position.y = mg.userData.baseY - mOut * mg.userData.drop;
      mg.position.z = mg.userData.baseZ - mOut * 0.02;
      mg.rotation.x = -mOut * 0.30;
      moveReloadHand(gw, rl, mOut, mg.userData.drop);
    }
    // tabanca sürgüsü: ateşte geri tepip öne döner, reload'da geride kilitli kalır
    if (gw.userData.slide) {
      var sl = gw.userData.slide;
      if (!paused) slideT = Math.max(0, slideT - dt / 0.09);
      var sBack = Math.sin(Math.PI * (1 - slideT));
      var sLock = (reloading && rl < 0.62) ? 1 : 0;
      sl.position.z = sl.userData.baseZ + Math.max(sBack, sLock) * sl.userData.travel;
    }
    // tüfek sürgü kolu: reload ortasında geri çekilir
    if (gw.userData.charge) {
      var ch = gw.userData.charge;
      var chPull = reloading ? Math.sin(Math.PI * Math.max(0, Math.min(1, (rl - 0.15) / 0.50))) : 0;
      ch.position.z = ch.userData.baseZ + chPull * 0.055;
      ch.position.x = ch.userData.baseX + chPull * 0.008;
    }
  }
}
