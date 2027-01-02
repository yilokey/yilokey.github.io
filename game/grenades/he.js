/* BASIC-STRIKE · El bombası (HE)
   Patlama ve alan hasarı. */
'use strict';

var HE_DMG = 90;                   // dibinde candan giden hasar; zırh bunu azaltmaz
var HE_FULL = 1.2, HE_R = 7.8;     // bu uzaklığa kadar tam hasar, sonra HE_R'de sıfıra iner (m)
function heDamage(d) { return HE_DMG * Math.min(1, Math.max(0, (HE_R - d) / (HE_R - HE_FULL))); }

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
  if (player.hp > 0 && dp < HE_R && losClear(x, ey, z, player.x, player.y + 1.2, player.z)) {
    var heWasAlive = player.hp > 0, own = tt === player.team;
    if (mine || canHurt(tt, player.team)) {          // kendi bomban her zaman yakar
      player.lastHit = blastHit(x, z, player.x, player.y, player.z);
      hurtPlayer(heDamage(dp), false, 'he');
    }
    if (heWasAlive && player.hp <= 0 && mine) {        // kendi bombanla öldün: satırda bomba ve adın
      if (mpConnected && mpRole === 'guest') mpSendHost({ t: 'dth', kn: myName(), kt: player.team, kid: mpSelfId, head: false, w: 'he' });
      else {
        addKillFeed(myName(), myName(), player.team, player.team, false, true, 'he');
        mpBroadcastKf(myName(), player.team, myName(), player.team, false, null, mpSelfId, 'he');
      }
    } else if (heWasAlive && player.hp <= 0 && ownerBot && mpRole !== 'guest') {
      addKillFeed(ownerBot.name, myName(), tt, player.team, false, true, 'he');
      creditKill('', ownerBot.name, tt, own ? -1 : 1, 'he');
      mpBroadcastKf(ownerBot.name, tt, myName(), player.team, false, null, mpSelfId, 'he');
    } else if (heWasAlive && player.hp <= 0 && mpConnected && mpRole) {
      if (mpRole === 'host') {
        var thrower = ownerRec ? recName(ownerRec) : txtNet('EL BOMBASI');
        addKillFeed(thrower, myName(), tt, player.team, false, true, 'he');
        if (ownerRec) creditKill(recKey(ownerRec), recName(ownerRec), tt, own ? -1 : 1, 'he');
        if (!own) addTeamScore(tt, 1);
        mpBroadcastKf(thrower, tt, myName(), player.team, false, owner || null, mpSelfId, 'he');
      } else {                                       // konuk: satırı oda sahibinin 'kf' mesajı yazar
        mpSendHost({ t: 'dth', kn: ownerBot ? ownerBot.name : txtNet('EL BOMBASI'), kt: tt, kid: owner || null, head: false, w: 'he' });
      }
    }
    if (dp < 10) shakeT = Math.max(shakeT, 0.4 * (1 - dp / 10));
  }
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i];
    if (t.isRemote || t.isGhost) continue;
    if (t.state !== 'alive' || !canHurt(tt, t.team)) continue;
    var bd = blastDist(x, y, z, t.group.position.x, t.group.position.y, t.group.position.z);
    if (bd < HE_R && losClear(x, ey, z, t.group.position.x, t.group.position.y + 1.2, t.group.position.z)) {
      var heDmg = heDamage(bd), heHit = blastHit(x, z, t.group.position.x, t.group.position.y, t.group.position.z);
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
