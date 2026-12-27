/* BASIC-STRIKE · Nişanın tepmesi ve silahın ısınması
   Her atış nişanı yukarı ve biraz yana iter. Ateş kesilince nişan eski yerine yumuşakça iner; basılı tutup
   tararken inmez. Tepmeyi fareyle kendin indirdiysen o kadarı düşülür, nişan iki kez inmez.
   Tepmenin gücü silahın kendi dosyasında: kickUp, kickSide (derece).
   Isınma: atıştan hemen sonra 1, silah dinlenince 0. Dinlenmiş silahın ilk mermisi nişana gider, seri ateş saçılır;
   saçılma hesabı computeSpread içindedir (game/weapons/handling.js) */
'use strict';

var RECOIL_WAIT = 0.25;            // son atıştan sonra en çok bu kadar (sn) beklenir; seri silahta daha kısadır
var RECOIL_BACK = 10;              // inme hızı: büyüdükçe daha çabuk iner
var HEAT_COOL = 0.3;               // beklemeden sonra silahın dinlenme süresi (sn)
var shotHeat = 0;
var recoilP = 0, recoilY = 0, recoilWait = 0;      // henüz geri inmemiş tepme (radyan)

function kickView(w, interval) {
  var p = player.pitch, side = (Math.random() - 0.5) * 2 * w.kickSide * DEG;
  player.pitch = Math.min(p + w.kickUp * DEG, 1.45);
  player.yaw += side;
  recoilP += player.pitch - p; recoilY += side;
  recoilWait = Math.min(RECOIL_WAIT, interval + 0.03);
}
function stepRecoil(dt) {
  if (!recoilP && !recoilY && !shotHeat || paused) return;
  if (!gadgetSel && !reloading && triggerHeld && currentWeapon().auto && ammo[curW] > 0) return;     // tarama sürüyor
  if (recoilWait > 0) { recoilWait -= dt; return; }
  shotHeat = Math.max(0, shotHeat - dt / HEAT_COOL);
  var k = Math.abs(recoilP) + Math.abs(recoilY) < 0.0004 ? 1 : 1 - Math.exp(-RECOIL_BACK * dt);
  player.pitch -= recoilP * k; player.yaw -= recoilY * k;
  recoilP *= 1 - k; recoilY *= 1 - k;
}
// oyuncunun fareyle çevirdiği açı: tepmenin tersine giden kısmı tepmeden düşülür
function recoilPulled(dYaw, dPitch) {
  if (recoilP > 0 && dPitch < 0) recoilP = Math.max(0, recoilP + dPitch);
  if (recoilY * dYaw < 0) recoilY = Math.abs(dYaw) >= Math.abs(recoilY) ? 0 : recoilY + dYaw;
}
function clearRecoil() { recoilP = recoilY = recoilWait = shotHeat = 0; }
