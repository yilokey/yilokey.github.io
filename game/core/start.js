/* BASIC-STRIKE · Başlatma
   Seçili haritayı yükler, arayüzü hazırlar ve döngüyü çalıştırır. */
'use strict';

loadMap(selectedMapId);
player.team = matchTeam;
menuWeapon = effectiveRifle();
syncWeaponCards();
syncProfileUI();
switchWeapon(effectiveRifle(), true, true);
applySettings();
applyCrosshair();
syncLobbyUI();
syncToggles();
updateHudHealth();
updateMapHud();
updateHudAmmo();
camera.position.set(player.x, EYE, player.z);
camera.rotation.set(0, 0, 0);
showOverlay('lobby');
if (!hasPlayerName()) showNameScreen();
animate();
bootReady(mpResumeRoom());        // oda sahibi oyunu az önce kapattıysa odasına ve maçına döner
var bootStarted = true;           // açılış ekranı (game/ui/boot-screen.js) buna bakarak hata olup olmadığını anlar
setTimeout(sndPrepare, 200);          // sesler açılış ekranında hazırlanır: sounds/synth.js
