/* BASIC-STRIKE · Botlar: mermi
   Botun şarjörü oyuncununki kadardır. Boşalınca şarjör değiştirir ve silahı kurar; çatışma bitince
   yarım kalan şarjörü de yeniler. Bu sırada ateş edemez. Yedek mermileri bitmez. */
'use strict';

var BOT_TOPUP = 0.5;               // şarjörün bu kadarı ya da azı kaldıysa, ortalık sakinleşince değiştirir
var BOT_CALM = 1.2;                // son düşmanı gördükten sonra beklenen süre (sn)
var BOT_SHELLS = 3;                // pompalıda bu kadar fişek girdiyse düşman görününce doldurmayı bırakıp ateş eder

function botMagSize(t) { return WEAPON_DEFS[botWeaponId(t)].def.magSize || 1; }
function botFillMag(t) { endSoldierReload(t); t.rlDone = false; t.clip = botMagSize(t); }
function botReload(t) {
  if (t.rl) return;
  t.burstLeft = 0;
  startSoldierReload(t, t.clip <= 0, 0);
}
function botSpend(t) {
  t.clip--;
  if (t.clip <= 0) botReload(t);
}
function botCanShoot(t) { return !t.rl && t.clip > 0; }
// her karede: boşsa hemen, sakinken yarım şarjörü değiştirir
function botAmmoTick(t, tgt, nowS) {
  if (t.rl && t.rl.K.shell && tgt && tgt.see && t.clip >= BOT_SHELLS) cutSoldierShells(t);      // pompalı: düşman görününce doldurmayı keser
  if (t.rl) { t.nextShot = Math.max(t.nextShot, nowS + 0.15); return; }
  if (t.clip <= 0 || (!tgt && t.stunT <= 0 && t.clip <= botMagSize(t) * BOT_TOPUP && nowS - (t.lastSeenT || 0) > BOT_CALM)) botReload(t);
}
