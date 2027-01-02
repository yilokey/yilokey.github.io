/* BASIC-STRIKE · Botlar: hasar ve düşme
   Hedefe hasar verme ve öldürme kaydı. Ölünce yığılma: game/character/ragdoll.js */
'use strict';

// hit: merminin girdiği nokta ve yönü (makeHit); gövde ona göre düşer
function damageTarget(t, dmg, head, byPlayer, attackerTeam, attackerName, weaponId, noScope, throughSmoke, attackerKey, hit, byBot) {
  if (!t || t.state !== 'alive') return;
  var nowS = performance.now() / 1000;
  if (t.protectUntil > nowS) return;             // doğuş koruması
  var kTeam = byPlayer ? player.team : attackerTeam, own = kTeam === t.team;       // own: takım arkadaşı vurdu
  if (byPlayer && !canHurt(kTeam, t.team)) return;
  var vKey = t.id || ('t:' + (t.name || 'bot'));
  var aKey = killKey(attackerKey) || (byPlayer ? meKey() : ('b:' + (attackerName || '?') + '|' + (attackerTeam || '?')));
  if (!own) assistRecord(vKey, aKey, byPlayer ? txt('SEN') : (attackerName || 'BOT'), Math.min(dmg, Math.max(0, t.hp)));
  var bp = hit || { x: t.group.position.x, y: t.group.position.y + (head ? 1.55 : 1.05), z: t.group.position.z };
  spawnBlood(bp, head, false);
  var cut = splitHit(t.armor, t.helmet, dmg, head, weaponId, byBot);
  t.armor -= cut.armor;
  t.hp = hpLeft(t.hp, cut.hp);
  if (!own && t.hp > 0) {                       // vurulan bot atışın geldiği yönü anlar: game/bots/senses.js
    var from = byPlayer ? player : attackerPos(t, attackerName, attackerTeam);
    if (from) botHurtFrom(t, from.x, from.z, nowS);
    if (byPlayer && t.hp < 40) t.retreatT = Math.max(t.retreatT || 0, 2.5);
  }
  t.hurtT = nowS;
  if (t.hp <= 0) {
    t.hp = 0;
    t.dead = true; t.state = 'falling'; t.fallT = 0;
    t.deaths = (t.deaths || 0) + 1;
    t.protectUntil = 0;
    t.flashT = 0;
    if (t.flash) t.flash.visible = false;
    t.deathHit = hit || attackerHit(t, byPlayer, attackerName, attackerTeam, weaponId, head);
    spawnBlood(bp, head, true);
    if (byPlayer) countMyKill(head, own, weaponId);
    else creditKill(aKey, attackerName, attackerTeam, own ? -1 : 1, weaponId);
    if (casualOn() && !t.isGhost) { tacDeath(t.team, t.group.position.x, t.group.position.z); botDropOnDeath(t); }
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
    if (kTeam) {
      var killerName = byPlayer ? myName() : (attackerName || 'BOT');
      var feedId = killWeapon(weaponId, byPlayer ? 'me' : (attackerKey || '').indexOf('p:') === 0 ? attackerKey.slice(2) : '');
      addKillFeed(killerName, t.name || 'BOT', kTeam, t.team, head, byPlayer, feedId, noScope, throughSmoke, blindKill);
      if (byPlayer && mpRole === 'host' && mpConnected) {
        mpBroadcastKf(killerName, kTeam, t.name || 'BOT', t.team, head, mpSelfId, null, feedId, noScope, throughSmoke, blindKill);
      }
      else if (mpRole === 'host' && casualOn() && (attackerKey || '').indexOf('p:')) mpBroadcastKf(killerName, kTeam, t.name || 'BOT', t.team, head, null, null, feedId, noScope, throughSmoke, blindKill);
      if (!own) addTeamScore(kTeam, 1);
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
function attackerPos(t, name, team) {
  for (var i = 0; i < targets.length; i++) if (targets[i] !== t && targets[i].name === name && targets[i].team === team) return targets[i].group.position;
  return null;
}
// vuruş noktası bilinmiyorsa: saldıranın durduğu yerden gövdenin ortasına (ya da başa)
function attackerHit(t, byPlayer, name, team, weaponId, head) {
  var g = t.group.position, a = byPlayer ? player : attackerPos(t, name, team);
  if (!a) return null;
  return makeHit({ x: g.x, y: g.y + (head ? 1.62 : 1.25), z: g.z }, { x: g.x - a.x, y: 0, z: g.z - a.z }, weaponId, head ? 'head' : 'body');
}
