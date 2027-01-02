/* BASIC-STRIKE · Hasar alma ve ölüm
   Oyuncunun can/zırh kaybı ve ölmesi. */
'use strict';

// silahın def satırındaki dmg zırhlıya giden hasardır; zırhı kalmayan bunun BARE_MUL katını yer
var BARE_MUL = 1.5;
/* Vuruşun candan ve zırhtan götürdüğü. dmg: zırhsıza giden hasar · byBot: bot mermisi (hasarı difficulty.js'den gelir)
   Kask yoksa (helmet false) kafa korunmaz, AWP zırhı deler. Kasklı kafaya giden hasar silahın helmDmg değeridir;
   pompalıda bu değer tek misket içindir, dmg ise isabet eden misketlerin toplamıdır. */
function splitHit(armor, helmet, dmg, head, weaponId, byBot) {
  if (!(armor > 0) || weaponId === 'sniper' || (head && helmet === false)) return { hp: dmg, armor: 0 };
  if (weaponId === 'he') return { hp: dmg, armor: Math.min(armor, dmg * 0.5) };      // el bombası zırhı deler ama aşındırır
  var soak = Math.min(armor, dmg * (head ? 0.25 : 0.5)), gun = !byBot && window.BS_WEAPONS[weaponId], def = gun && gun.def;
  if (def && def.helmDmg) return { hp: !head ? dmg / BARE_MUL : def.pellets ? def.helmDmg * dmg / (def.dmg * BARE_MUL * def.headMul) : def.helmDmg, armor: soak };
  return { hp: dmg - soak, armor: soak };        // bıçak, bot mermisi
}
/* Vuruştan sonra kalan can. Yarımdan az kalan can 0 sayılır: ağda ve ekranda can yuvarlanır; 0,3 canı kalan oyuncu
   karşı tarafta ölü görünür ama kendi ekranında oynamayı sürdürürdü. Can düşüren her yer bunu kullanır */
function hpLeft(hp, dmg) { var left = hp - dmg; return left < 0.5 ? 0 : left; }
function hurtPlayer(dmg, head, weaponId, attackerKey, attackerName, attackerTeam, byBot) {
  if (player.hp <= 0 || godMode) return;
  if (!startedOnce) return;                                    // başlamadan ölümsüzlük
  if (buyShield()) return;                                     // maça girişte silah seçerken
  if (performance.now() / 1000 < player.protectUntil) return;  // doğuş koruması
  if (attackerKey && attackerTeam !== player.team) assistRecord('me', attackerKey, attackerName || 'BOT', Math.min(dmg, Math.max(0, player.hp)));
  var cut = splitHit(player.armor, player.helmet, dmg, head, weaponId, byBot);
  player.armor -= cut.armor;
  player.hp = hpLeft(player.hp, cut.hp);
  if (player.hp > 0) spawnBlood({ x: player.x, y: player.y + 1.1, z: player.z }, head, false);      // ölürken kan taneleri düşen gözün önünü kapatmasın
  dmgFlashT = 0.55;
  if (dmgFlashEl) dmgFlashEl.style.opacity = '0.5';
  playHurt();
  updateHudHealth();
  if (player.hp <= 0) {
    var aw = assistWinner('me', attackerKey || '');
    if (aw) giveAssist(aw.k);
    playerDie();
  }
}
function playerDie() {
  player.deathHit = packHit(player.lastHit);     // karşı ekranda ragdoll bu vuruşa göre düşer
  deathFall(player.lastHit);                     // senin ekranında da: death-view.js
  player.lastHit = null;
  var casual = casualOn() && round.on;              // tur bitene kadar doğulmaz, takım izlenir
  actStop();
  player.hp = 0; clearRecoil();
  deathT = casual ? 0 : duelMap() ? DUEL_ROUND_DELAY : RESPAWN_DELAY;
  triggerHeld = false; triggerQueued = false; triggerHeavyQueued = false;
  if (gadgetSel) { gadgetSel = null; resetNade(); }
  updateViewModelVisibility();
  if (deathEl) deathEl.style.display = casual ? 'none' : 'block';
  if (deathCountEl) deathCountEl.textContent = duelMap()
    ? duelCountdownText()
    : (txt('Yeniden doğuş: {0} sn · {1}', Math.ceil(deathT), teamSpawnDef(player.team).name));
  cancelSniperBolt();
  reloading = false;
  scopeLevel = 0; applyScope();
  if (typeof syncSpawnPick === 'function') syncSpawnPick();
  updateHudHealth();
  if (!ctrl.t) stats.deaths = (stats.deaths || 0) + 1;
  else if (mpRole !== 'guest') { ctrl.t.deaths = (ctrl.t.deaths || 0) + 1; ctrl.t.kit = null; }          // kontrol ettiğin botun ölümü
  if (duelMap()) duelNoteDeath();
  if (casual) { tacDeath(player.team, player.x, player.z); dropMineOnDeath(); specBegin(); }
}
