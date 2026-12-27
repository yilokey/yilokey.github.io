/* BASIC-STRIKE · Oyun döngüsü
   Her karede çalışan ana döngü. */
'use strict';

var clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  gameStep(true);
}
// draw false: sekme gizli, yalnız oyun ilerler (game/core/background.js)
function gameStep(draw) {
  var dt = Math.min(clock.getDelta(), 0.05);
  if (mpFreezeStep(dt)) {           // oda sahibi bekleniyor: herkes olduğu yerde durur
    if (draw) drawFrame(dt);
    return;
  }
  var t = clock.elapsedTime;

  var wasX = player.x, wasZ = player.z;
  updatePlayer(dt);
  tickMatchClock(dt);
  var movedDist = Math.sqrt((player.x - wasX) * (player.x - wasX) + (player.z - wasZ) * (player.z - wasZ));

  var eye = EYE - player.crouch * (EYE - 1.02);
  var bob = Math.sin(bobT) * 0.038 * bobAmt * (1 - player.crouch * 0.55);
  camera.position.set(player.x, player.y + eye + bob, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0);
  if (shakeT > 0) {
    shakeT = Math.max(0, shakeT - dt);
    var sh = shakeT * 0.38;
    camera.position.x += (Math.random() - 0.5) * sh;
    camera.position.y += (Math.random() - 0.5) * sh * 0.6;
    camera.position.z += (Math.random() - 0.5) * sh;
  }

  if (player.grounded && movedDist > 0.0004) {
    stepAcc += movedDist;
    if (stepAcc >= (keys['shift'] ? 1.9 : 2.6)) { stepAcc = 0; stepFlip = !stepFlip; playStep(stepFlip, !!keys['shift']); }
  }
  updateWeapon(dt);
  updateTargets(dt);
  mpNetTick(dt);
  mpPingTick(dt);
  updatePuffs(dt);
  updateBlood(dt);
  updateTracers(dt);
  updateFlash(dt);
  updateGrenades(dt);
  updateSmokes(dt);
  updateFlashBlind(dt);
  updateBlasts(dt);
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
      deathCountEl.textContent = 'Yeniden doğuş: ' + Math.ceil(deathT) + ' sn · ' + teamSpawnDef(player.team).name;
    }
  }
  if (duelMap() && startedOnce && !matchEnded && duelRoundOver && !paused && mpRole !== 'guest') {
    duelEndT -= dt;
    if (duelEndT <= 0) duelRestartRound();
  }
  if (protectEl) {
    var protLeft = player.protectUntil - performance.now() / 1000;
    if (startedOnce && player.hp > 0 && protLeft > 0) {
      protectEl.style.display = 'block';
      protectEl.textContent = '🛡 DOĞUŞ KORUMASI ' + protLeft.toFixed(1) + ' sn';
    } else protectEl.style.display = 'none';
  }
  updateCrosshair(computeSpread() * 780);

  dustPoints.position.x = Math.sin(t * 0.07) * 1.5;
  dustPoints.position.z = Math.cos(t * 0.05) * 1.5;

  updateBuyMenu();
  drawMinimap();

  fpsAcc += dt; fpsFrames++;
  if (fpsAcc >= 0.5) { fpsVal = fpsFrames / fpsAcc; fpsAcc = 0; fpsFrames = 0; }
  hudAcc += dt;
  if (hudAcc >= 0.25) {
    hudAcc = 0;
    if (areaEl) areaEl.textContent = currentArea();
    var mpPingText = '';
    if (mpConnected && mpRole) {
      var ownPing = mpRole === 'host' ? 0 : mpPingMs;
      mpPingText = ' · ' + (typeof ownPing === 'number' ? Math.round(ownPing) + ' MS' : '— MS');
    }
    if (statsEl) statsEl.textContent = fpsVal.toFixed(0) + ' FPS' + mpPingText + ' · X:' + player.x.toFixed(0) + ' Z:' + player.z.toFixed(0);
    updateHudAmmo();
    updateTeamScoreHud();
    if (scoreboardVisible) renderScoreboard();
    if (overlayEl.style.display === 'flex' && selectedMenuTab === 'dev') updateDevState();
  }

  if (draw) drawFrame(dt);
}
function drawFrame(dt) {
  updateMenuScene(dt);
  if (menuCoversWorld()) return;
  if (warmPending && camera.visible) warmEffects();
  renderer.render(scene, camera);
}
