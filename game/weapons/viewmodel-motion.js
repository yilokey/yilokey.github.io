/* BASIC-STRIKE · Silah hareketi
   Geri tepme, sallanma ve otomatik ateş döngüsü. Şarjör değiştirirken görünüş: reload-view.js */
'use strict';

var swayX = 0, swayY = 0, slideT = 0;

/* Bakış dönünce silah azıcık geride kalır. Kayma dönüş hızına bağlıdır, yavaş nişan alırken silah yerinde durur.
   Fare hareketi doğrudan eklenmez, yumuşatılır; yoksa silah ve kol ekranda sıçrar */
var SWAY_MAX = 0.007;             // en hızlı dönüşte kayma (m); büyütürsen silah daha çok oynar
var SWAY_SPEED = 6;               // bu dönüş hızında (radyan / sn) kayma en büyüğe yaklaşır
var SWAY_RATE = 9;                // büyütürsen silah daha çabuk yetişir
var swayInX = 0, swayInY = 0;     // son kareden beri bakışın dönüşü (radyan)
function stepSway(dt) {
  if (!(dt > 0)) return;
  var k = 1 - Math.exp(-SWAY_RATE * dt);
  swayX += (-SWAY_MAX * Math.tanh(swayInX / dt / SWAY_SPEED) - swayX) * k;
  swayY += (SWAY_MAX * 0.8 * Math.tanh(swayInY / dt / SWAY_SPEED) - swayY) * k;
  swayInX = swayInY = 0;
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
    boltQ = 1 - awpBoltT / boltTime(w.id);
    if (!paused) { boltSounds(awpBoltSnd, boltQ, function (kind) { if (kind === 'eject') (w.pellets ? ejectViewHull : ejectViewCasing)(w.id); else playReloadStage(kind, w.id, 1); }, w.id); awpBoltSnd = boltQ; }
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
      if (reloadWant) { reloadWant = false; startReload(); }
    }
  }
  stepReload();                            // game/weapons/reload.js
  if (!reloading && !gadgetSel && player.hp > 0 && awpBoltT <= 0 &&
      ammo[curW] <= 0 && reserve[curW] > 0) startReload();
  var active = !paused && !menuOpen && !chatOpen && !buyOpen && !sideOpen && player.hp > 0;
  if (active && (triggerQueued || w.auto && triggerHeld)) {
    fireShot(false);
  }
  triggerQueued = active && triggerQueued && (awpBoltT > 0 && awpBoltT < AWP_EARLY || cockNearEnd() || shellCut && reloading);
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
    stepSway(dt);
    var base = w.pos;
    gw.position.set(
      base.x + Math.sin(bobT * 0.5) * 0.01 * bobAmt + swayX * sw - sprint * 0.05 + rv[0],
      base.y + Math.cos(bobT) * 0.012 * bobAmt - (1 - raiseT) * 0.3 - player.crouch * 0.02 + breath + swayY * sw + rv[1] + gunRise * 0.06,
      base.z + gunKick * 0.07 + gunRise * 0.10 + sprint * 0.05 + rv[2]
    );
    gw.rotation.x = gunKick * 0.09 + gunRise + sprint * 0.1 + rv[3];
    gw.rotation.y = rv[4];
    gw.rotation.z = sprint * 0.09 + swayX * sw * 2.5 + rv[5];
    if (gunRise && flashT > 0) {           // namlu alevi şahlanan namluyla birlikte kalkar
      gw.updateMatrix();
      flashGroup.position.copy(gw.userData.muzzle.position).applyMatrix4(gw.matrix);
    }
    if (!paused) slideT = Math.max(0, slideT - dt / 0.09);
    updateReloadView(gw, w, boltQ);        // eller, şarjör, kurma kolu, sürgü
  }
}
