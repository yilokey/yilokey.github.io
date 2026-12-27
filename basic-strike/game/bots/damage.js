/* BASIC-STRIKE · Botlar: hasar ve düşme
   Hedefe hasar verme ve öldürme kaydı. Ölünce yığılma: game/character/ragdoll.js */
'use strict';

// hit: merminin girdiği nokta ve yönü (makeHit); gövde ona göre düşer
function damageTarget(t, dmg, head, byPlayer, attackerTeam, attackerName, weaponId, noScope, throughSmoke, attackerKey, hit) {
  if (!t || t.state !== 'alive') return;
  var nowS = performance.now() / 1000;
  if (t.protectUntil > nowS) return;             // doğuş koruması
  if (byPlayer && t.team === player.team) return; // dost ateşi kapalı
  var vKey = t.id || ('t:' + (t.name || 'bot'));
  var aKey = attackerKey || (byPlayer ? 'me' : ('b:' + (attackerName || '?') + '|' + (attackerTeam || '?')));
  assistRecord(vKey, aKey, byPlayer ? 'SEN' : (attackerName || 'BOT'), Math.min(dmg, Math.max(0, t.hp)));
  var bp = hit || { x: t.group.position.x, y: t.group.position.y + (head ? 1.55 : 1.05), z: t.group.position.z };
  spawnBlood(bp, head, false);
  if (t.armor > 0 && weaponId !== 'sniper') {
    var absorbed = Math.min(t.armor, dmg * (head ? 0.25 : 0.5));
    t.armor -= absorbed;
    dmg -= absorbed;
  }
  t.hp -= dmg;
  if (byPlayer && t.hp > 0) {           // vurulan bot atışın geldiği yeri hatırlar
    t.lastSeenX = player.x; t.lastSeenZ = player.z; t.lastSeenT = nowS;
    if (t.hp < 40) t.retreatT = Math.max(t.retreatT || 0, 2.5);
  }
  if (t.hp <= 0) {
    t.hp = 0;
    t.dead = true; t.state = 'falling'; t.fallT = 0;
    t.deaths = (t.deaths || 0) + 1;
    t.protectUntil = 0;
    t.flashT = 0;
    if (t.flash) t.flash.visible = false;
    t.deathHit = hit || attackerHit(t, byPlayer, attackerName, attackerTeam, weaponId, head);
    spawnBlood(bp, head, true);
    if (byPlayer) { stats.kills++; if (head) stats.headshots++; playKill(); updateHudScore(); }
    if (!byPlayer) creditKill(aKey, attackerName, attackerTeam);
    var kTeam = byPlayer ? player.team : attackerTeam;
    var blindKill = byPlayer ? (flashBlindT > 0) : false;
    if (!byPlayer && attackerKey && attackerKey.indexOf('p:') === 0) {
      var krec = mpGuests && mpGuests[attackerKey.slice(2)];
      blindKill = !!(krec && krec.blind);
    } else if (!byPlayer && attackerName) {
      for (var bk2 = 0; bk2 < targets.length; bk2++) {
        var kb = targets[bk2];
        if (kb !== t && kb.name === attackerName && kb.team === attackerTeam) { blindKill = kb.stunT > 0; break; }
      }
    }
    var aw = assistWinner(vKey, aKey);
    if (aw) giveAssist(aw.k);
    if (kTeam && kTeam !== t.team) {
      var killerName = byPlayer ? (userName || 'SEN') : (attackerName || 'BOT');
      addKillFeed(killerName, t.name || 'BOT', kTeam, t.team, head, byPlayer, weaponId, noScope, throughSmoke, blindKill);
      if (byPlayer && mpRole === 'host' && mpConnected) {
        mpBroadcastKf(killerName, kTeam, t.name || 'BOT', t.team, head, mpSelfId, null, weaponId, noScope, throughSmoke, blindKill);
      }
      addTeamScore(kTeam, 1);
    }
    drawBotBar(t);
    if (duelMap()) duelNoteDeath();
    return;
  }
  if (byPlayer) {
    playDink(head);
    if (head && mpConnected && mpRole) {
      var hsp = hit || t.group.position;
      if (mpRole === 'host') mpBroadcast({ t: 'hs', x: hsp.x, y: hsp.y + 1.4, z: hsp.z }, mpSelfId);
      else mpSendHost({ t: 'hs', x: hsp.x, y: hsp.y + 1.4, z: hsp.z });
    }
  }
  drawBotBar(t);
}
// vuruş noktası bilinmiyorsa: saldıranın durduğu yerden gövdenin ortasına (ya da başa)
function attackerHit(t, byPlayer, name, team, weaponId, head) {
  var g = t.group.position, a = byPlayer ? player : null;
  for (var i = 0; !a && i < targets.length; i++) {
    if (targets[i] !== t && targets[i].name === name && targets[i].team === team) a = targets[i].group.position;
  }
  if (!a) return null;
  return makeHit({ x: g.x, y: g.y + (head ? 1.62 : 1.25), z: g.z }, { x: g.x - a.x, y: 0, z: g.z - a.z }, weaponId, head ? 'head' : 'body');
}
