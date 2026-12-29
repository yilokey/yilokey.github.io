/* BASIC-STRIKE · El bombası (HE)
   Patlama ve alan hasarı. */
'use strict';

// owner: bombayı atan bağlı oyuncunun kimliği (boşsa bombayı sen attın)
function blastHit(x, z, px, py, pz) { return { x: px, y: py + 0.7, z: pz, dx: px - x, dy: 0.5, dz: pz - z, w: 'he', part: 'body' }; }
// uzaklık: bir insan boyundan fazla yükseklik farkı da sayılır (kasa üstü, havada patlama)
function blastDist(x, y, z, px, py, pz) {
  var dx = px - x, dz = pz - z, dy = Math.max(0, Math.abs(py + 0.9 - y - 0.3) - 1.1);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
// y: bombanın durduğu zemin
function startHE(x, y, z, throwerTeam, owner) {
  var tt = throwerTeam || player.team;
  var mine = !owner || owner === mpSelfId;
  var ownerRec = mine ? null : mpGuests[owner], ownerBot = mine || owner.indexOf('b:') ? null : unitSoldier(owner);      // casual'da botlar da bomba atar
  var dp = blastDist(x, y, z, player.x, player.y, player.z);
  soundFrom(x, z, function () { playBoom(Math.max(0.12, 1 - dp / 40)); });
  heBlast(x, y, z);
  var ey = Math.max(1.0, y + 0.3);              // patlamanın görüş hattı buradan bakılır
  var R = 6.5, maxDmg = 88;
  if (player.hp > 0 && dp < R + 0.6 && losClear(x, ey, z, player.x, player.y + 1.2, player.z)) {
    var heWasAlive = player.hp > 0, own = tt === player.team;
    if (mine || canHurt(tt, player.team)) {          // kendi bomban her zaman yakar
      player.lastHit = blastHit(x, z, player.x, player.y, player.z);
      hurtPlayer(maxDmg * Math.max(0, 1 - dp / R), false);
    }
    if (heWasAlive && player.hp <= 0 && ownerBot && mpRole !== 'guest') {
      addKillFeed(ownerBot.name, myName(), tt, player.team, false, true, 'he');
      creditKill('', ownerBot.name, tt, own ? -1 : 1, 'he');
      mpBroadcastKf(ownerBot.name, tt, myName(), player.team, false, null, mpSelfId, 'he');
    } else if (heWasAlive && player.hp <= 0 && mpConnected && mpRole && !(own && mine)) {
      addKillFeed(ownerBot ? ownerBot.name : txt('EL BOMBASI'), myName(), tt, player.team, false, true, 'he');
      if (mpRole === 'host') {
        if (ownerRec) creditKill(recKey(ownerRec), recName(ownerRec), tt, own ? -1 : 1, 'he');
        if (!own) addTeamScore(tt, 1);
        mpBroadcastKf(txt('EL BOMBASI'), tt, myName(), player.team, false, owner || null, mpSelfId, 'he');
      } else {
        mpSendHost({ t: 'dth', kn: ownerBot ? ownerBot.name : txt('EL BOMBASI'), kt: tt, kid: owner || null, head: false, w: 'he' });
      }
    }
    if (dp < 10) shakeT = Math.max(shakeT, 0.4 * (1 - dp / 10));
  }
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i];
    if (t.isRemote || t.isGhost) continue;
    if (t.state !== 'alive' || !canHurt(tt, t.team)) continue;
    var bd = blastDist(x, y, z, t.group.position.x, t.group.position.y, t.group.position.z);
    if (bd < R + 0.6 && losClear(x, ey, z, t.group.position.x, t.group.position.y + 1.2, t.group.position.z)) {
      var heDmg = maxDmg * Math.max(0, 1 - bd / R), heHit = blastHit(x, z, t.group.position.x, t.group.position.y, t.group.position.z);
      if (mine) damageTarget(t, heDmg, false, true, null, null, 'he', false, false, null, heHit);
      else if (ownerBot) damageTarget(t, heDmg, false, false, tt, ownerBot.name, 'he', false, false, null, heHit);
      else {
        var heName = ownerRec ? recName(ownerRec) : txt('OYUNCU');
        damageTarget(t, heDmg, false, false, tt, heName, 'he', false, false, 'p:' + owner, heHit);
        if (t.state !== 'alive') mpBroadcastKf(heName, tt, t.name, t.team, false, owner, null, 'he');
      }
    }
  }
}
