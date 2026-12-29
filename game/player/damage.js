/* BASIC-STRIKE · Hasar alma ve ölüm
   Oyuncunun can/zırh kaybı ve ölmesi. */
'use strict';

// zırhın üstlendiği hasar; kask yoksa (helmet false) kafayı korumaz, AWP zırhı deler
function armorSoak(armor, helmet, dmg, head, weaponId) {
  if (armor <= 0 || weaponId === 'sniper' || (head && helmet === false)) return 0;
  return Math.min(armor, dmg * (head ? 0.25 : 0.5));
}
function hurtPlayer(dmg, head, weaponId, attackerKey, attackerName, attackerTeam) {
  if (player.hp <= 0 || godMode) return;
  if (!startedOnce) return;                                    // başlamadan ölümsüzlük
  if (buyShield()) return;                                     // maça girişte silah seçerken
  if (performance.now() / 1000 < player.protectUntil) return;  // doğuş koruması
  if (attackerKey && attackerTeam !== player.team) assistRecord('me', attackerKey, attackerName || 'BOT', Math.min(dmg, Math.max(0, player.hp)));
  spawnBlood({ x: player.x, y: player.y + 1.1, z: player.z }, head, false);
  var absorbed = armorSoak(player.armor, player.helmet, dmg, head, weaponId);
  player.armor -= absorbed;
  dmg -= absorbed;
  player.hp = Math.max(0, player.hp - dmg);
  dmgFlashT = 0.55;
  if (dmgFlashEl) dmgFlashEl.style.opacity = '0.5';
  playHurt();
  updateHudHealth();
  if (player.hp <= 0) {
    var aw = assistWinner('me', attackerKey || '');
    if (aw) giveAssist(aw.k);
    spawnBlood({ x: player.x, y: player.y + 1.2, z: player.z }, head, true);
    playerDie();
  }
}
function playerDie() {
  player.deathHit = packHit(player.lastHit);     // karşı ekranda ragdoll bu vuruşa göre düşer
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
