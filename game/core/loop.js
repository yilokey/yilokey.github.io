/* BASIC-STRIKE · Oyun döngüsü
   Her karede yapılan işler. Saniyede kaç kez çalışacağı: game/core/frame-rate.js */
'use strict';

var clock = new THREE.Clock();

// draw false: sekme gizli, yalnız oyun ilerler (game/core/background.js)
function gameStep(draw) {
  var dt = Math.min(clock.getDelta(), 0.05);
  stepMatchLoad(draw);              // game/ui/match-loading.js
  if (mpFreezeStep(dt)) {           // oda sahibi bekleniyor: herkes olduğu yerde durur
    if (draw) drawFrame(dt);
    return;
  }
  var t = clock.elapsedTime;

  mpPingTick(dt);                   // en önce: donma olduysa oyun saatlerini düzeltir, botlar beklemede kalmaz
  var wasX = player.x, wasZ = player.z;
  updatePlayer(dt);
  tickMatchClock(dt);
  if (casualOn()) casualTick(dt); else { stepGuns(dt); warmTick(dt); }      // game/match/rounds.js, warmup.js, game/weapons/dropped-guns.js
  var movedDist = Math.sqrt((player.x - wasX) * (player.x - wasX) + (player.z - wasZ) * (player.z - wasZ));

  var eye = EYE - player.crouch * (EYE - 1.02);
  var bob = Math.sin(bobT) * 0.038 * bobAmt * (1 - player.crouch * 0.55);
  camera.position.set(player.x, player.y + eye + bob - stepEase, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0);
  if (shakeT > 0) {
    shakeT = Math.max(0, shakeT - dt);
    var sh = shakeT * 0.38;
    camera.position.x += (Math.random() - 0.5) * sh;
    camera.position.y += (Math.random() - 0.5) * sh * 0.6;
    camera.position.z += (Math.random() - 0.5) * sh;
  }
  deathCamera(dt);                  // öldüysen bakış yere düşer: game/player/death-view.js
  specCamera(dt);                   // öldüysen ve tur sürüyorsa: game/player/spectate.js

  if (player.grounded && movedDist > 0.0004) {
    stepAcc += movedDist;
    if (stepAcc >= (held('walk') ? 1.9 : 2.6)) { stepAcc = 0; stepFlip = !stepFlip; playStep(stepFlip, held('walk'), currentMap.surface && player.y < 0.1 ? currentMap.surface(player.x, player.z) : ''); }
  }
  updateWeapon(dt);
  updateTargets(dt);
  mpNetTick(dt);
  updatePuffs(dt);
  updateWater(dt);                  // game/effects/water.js
  updateBlood(dt);
  updateTracers(dt);
  updateFlash(dt);
  updateGrenades(dt);
  updateSmokes(dt);
  updateFlashBlind(dt);
  updateBlasts(dt);
  updateDroppedMags(dt);
  if (dmgFlashT > 0) {
    dmgFlashT -= dt;
    if (dmgFlashEl) dmgFlashEl.style.opacity = String(Math.max(0, dmgFlashT / 0.55) * 0.5);
  }
  if (deathT > 0) {
    if (!paused) deathT -= dt;
    if (duelMap()) {
      if (deathT <= 0) deathT = 0;
      if (deathCountEl) deathCountEl.textContent = duelCountdownText();
    } else if (deathT <= 0) {
      respawn();
      if (deathEl) deathEl.style.display = 'none';
      updateHudHealth();
    } else if (deathCountEl) {
      deathCountEl.textContent = txt('Yeniden doğuş: {0} sn · {1}', Math.ceil(deathT), teamSpawnDef(player.team).name);
    }
  }
  duelTick(dt);
  if (protectEl) {
    var protLeft = player.protectUntil - performance.now() / 1000;
    if (startedOnce && player.hp > 0 && protLeft > 0) {
      protectEl.style.display = 'block';
      protectEl.textContent = txt('DOĞUŞ KORUMASI {0} sn', protLeft.toFixed(1));
    } else protectEl.style.display = 'none';
  }
  updateCrosshair(computeSpread() * 780);

  dustPoints.position.x = Math.sin(t * 0.07) * 1.5;
  dustPoints.position.z = Math.cos(t * 0.05) * 1.5;

  specHud();                        // game/ui/casual-hud.js
  updateBuyMenu();
  drawMinimap();

  fpsAcc += dt; fpsFrames++;
  if (fpsAcc >= 0.5) { fpsVal = fpsFrames / fpsAcc; fpsAcc = 0; fpsFrames = 0; }
  hudAcc += dt;
  if (hudAcc >= 0.25) {
    hudAcc = 0;
    if (areaEl) areaEl.textContent = currentArea();
    updateHudStats();
    updateHudAmmo();
    updateTeamScoreHud();
    if (scoreboardVisible) renderScoreboard();
    if (menuVisible() && selectedMenuTab === 'settings' && settingsPart === 'dev') updateDevState();
    if (menuVisible() && selectedMenuTab === 'settings' && settingsPart === 'video') updateFpsNow();
  }

  if (draw) drawFrame(dt);
}
function drawFrame(dt) {
  updateSnowfall(dt);               // game/effects/snowfall.js
  updateMenuScene(dt);
  if (loadHoldsDraw() || (!loadOpen && menuCoversWorld())) return;
  stepFeetShadows();               // game/effects/feet-shadow.js
  shadowsBefore();                 // game/core/video.js
  if (warmPending && camera.visible) warmEffects();
  stepSmokeVeil();                 // game/grenades/smoke.js
  stepViewDepth();                 // game/weapons/viewmodels.js
  renderer.render(scene, camera);
  shadowsAfter();
}
