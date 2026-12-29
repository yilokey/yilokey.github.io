/* BASIC-STRIKE · Botlar: savaş
   Hedef bulma, görüş hattı ve ateş. */
'use strict';

// merminin çıktığı nokta (sabit, dengeli); görünen alev ve iz gunMuzzleWorld'den gelir
function botMuzzle(t) {
  var ry = t.group.rotation.y, c = Math.cos(ry), s = Math.sin(ry);
  var lx = 0.06, lz = botAwpMode(t) ? -1.02 : -0.93;
  return new THREE.Vector3(
    t.group.position.x + lx * c + lz * s,
    1.24,
    t.group.position.z - lx * s + lz * c
  );
}
function botLosClear(t, tx, ty, tz) {
  var g = t.group.position;
  var ax = g.x, ay = 1.2, az = g.z;
  var dx = tx - ax, dy = ty - ay, dz = tz - az;
  var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  var steps = Math.max(2, Math.ceil(dist / 0.9));
  if (mapLine && lineCrossed(ax, az, tx, tz)) return false;
  for (var i = 1; i < steps; i++) {
    var f = i / steps;
    var x = ax + dx * f, y = ay + dy * f, z = az + dz * f;
    if (y < WALL_H && !openAt(x, z)) return false;
    for (var k = 0; k < props.length; k++) {
      var p = props[k];
      if (p.ob) { if (i === 1 && propCuts(p, ax, ay, az, tx, ty, tz)) return false; continue; }
      if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && y > p.y0 && y < p.y1) return false;
    }
  }
  return !smokeBlocks(ax, ay, az, tx, ty, tz);
}
function botFindTarget(t) {
  var best = null, bestD = BOT_RANGE;
  var g = t.group.position;
  if (startedOnce && player.hp > 0 && player.team !== t.team) {
    var pd = Math.sqrt(Math.pow(player.x - g.x, 2) + Math.pow(player.z - g.z, 2));
    if (pd < bestD && botLosClear(t, player.x, 1.2, player.z)) { best = { kind: 'player', d: pd }; bestD = pd; }
  }
  for (var i = 0; i < targets.length; i++) {
    var o = targets[i];
    if (o === t || o.state !== 'alive' || o.team === t.team) continue;
    var d2 = Math.sqrt(Math.pow(o.group.position.x - g.x, 2) + Math.pow(o.group.position.z - g.z, 2));
    if (d2 < bestD && botLosClear(t, o.group.position.x, 1.2, o.group.position.z)) {
      best = { kind: 'bot', bot: o, d: d2 }; bestD = d2;
    }
  }
  return best;
}
// AWP'li botun dürbünü (0 kapalı, 1 açık): hedefi varken durunca açar, koşarken, sürgü çekerken ve şarjör değiştirirken kapatır
function botZoom(t, tgt, nowS) {
  var v = t.velX * t.velX + t.velZ * t.velZ;
  if (tgt) t.zoomT = nowS + 0.8;                 // hedef bir an kaybolunca hemen kapanmasın
  if (t.curGunId !== 'sniper' || t.rl || t.boltQ >= 0 || t.busy || t.toss || t.stunT > 0 || nowS > (t.zoomT || 0)) return 0;
  return v < (t.zoom ? 4 : 1.2) ? 1 : 0;
}
// ateşin görünen yanı: tepme, alev, mermi çizgisi, AWP'de sürgü
function botShotLook(t, end) {
  var mz = gunMuzzleWorld(t);
  t.recoil = 1; t.flashT = 0.06; t.shotEnd = end;
  t.shots = (t.shots || 0) + 1;                // ağda her atış bu sayıdan anlaşılır
  if (t.flash) { t.flash.position.copy(mz); t.flash.visible = true; }
  spawnTracer(mz, end);
  startSoldierBolt(t);
}
// dost ateşi açıkken: hedefe giden yolda takım arkadaşı varsa bot ateş etmez
function botFriendAhead(t, tgt) {
  if (!friendlyFire) return false;
  var g = t.group.position, o = tgt.kind === 'player' ? player : tgt.bot.group.position;
  var dx = o.x - g.x, dz = o.z - g.z, d = Math.sqrt(dx * dx + dz * dz) || 1;
  function inWay(x, z) {
    var along = ((x - g.x) * dx + (z - g.z) * dz) / d, side = Math.abs((x - g.x) * dz - (z - g.z) * dx) / d;
    return along > 0 && along < d && side < 0.55 + along * 0.02;
  }
  if (player.team === t.team && startedOnce && player.hp > 0 && inWay(player.x, player.z)) return true;
  for (var i = 0; i < targets.length; i++) {
    var f = targets[i];
    if (f !== t && f.state === 'alive' && f.team === t.team && inWay(f.group.position.x, f.group.position.z)) return true;
  }
  return false;
}
// bot mermisi oyuncuya değdiyse hasarı işler, end'i merminin durduğu yere taşır ve true döner
function botHitsPlayer(t, mz, dir, wallDist, dmg, wid, end) {
  var tAlong = new THREE.Vector3(player.x - mz.x, 1.2 - mz.y, player.z - mz.z).dot(dir);
  if (tAlong <= 0 || tAlong >= wallDist) return false;
  var closest = mz.clone().addScaledVector(dir, tAlong);
  var hm = Math.sqrt(Math.pow(closest.x - player.x, 2) + Math.pow(closest.z - player.z, 2));
  if (hm >= 0.45 || Math.abs(closest.y - 1.2) >= 0.95) return false;
  var headHit = closest.y > 1.45, wasAlive = player.hp > 0, own = t.team === player.team;
  player.lastHit = makeHit(closest, dir, wid, headHit ? 'head' : closest.y < 0.85 ? 'leg' : 'body');
  hurtPlayer(dmg * (headHit ? 2.5 : 1), headHit, wid, 'b:' + t.name + '|' + t.team, t.name, t.team, true);
  if (wasAlive && player.hp <= 0) {
    t.kills = (t.kills || 0) + (own ? -1 : 1);
    payKill(t, wid, own);
    addKillFeed(t.name, myName(), t.team, player.team, headHit, true, wid, false, false, t.stunT > 0);
    if (mpRole === 'host' && mpConnected) {
      mpBroadcastKf(t.name, t.team, myName(), player.team, headHit, null, mpSelfId, wid, false, false, t.stunT > 0);
    }
    if (!own) addTeamScore(t.team, 1);
  }
  end.copy(closest);
  t.missN = 0;
  return true;
}
function botShoot(t, tgt) {
  if (!tgt) return;
  var tgtTeam = tgt.kind === 'player' ? player.team : (tgt.bot ? tgt.bot.team : null);
  if (tgtTeam === t.team) return;   // takım arkadaşını hedef almaz
  botSpend(t);
  t.missN = (t.missN || 0) + 1;                // arka arkaya boşa giden mermi: casual botu yer değiştirir
  var mz = botMuzzle(t);
  var tx, ty, tz;
  if (tgt.kind === 'player') {
    tx = player.x; ty = 1.25; tz = player.z;
    // zor botlar koşan oyuncuyu önceden nişan alır
    if (botDifficulty === 'hard' && player.hp > 0 && player.grounded) {
      var dd0 = Math.sqrt((tx - mz.x) * (tx - mz.x) + (tz - mz.z) * (tz - mz.z));
      var lead = Math.min(0.6, dd0 / 280) * 0.85;
      tx += player.vx * lead; tz += player.vz * lead;
    }
  } else { tx = tgt.bot.group.position.x; ty = 1.2; tz = tgt.bot.group.position.z; }
  var dx = tx - mz.x, dy = ty - mz.y, dz = tz - mz.z;
  var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (dist < 0.1) return;
  var dir = new THREE.Vector3(dx / dist, dy / dist, dz / dist);
  var D = botTuning(t);
  var wid = botWeaponId(t);
  var sp = D.spread + dist * 0.00035 + (t.moveSpread || 0);
  dir.x += (Math.random() - 0.5) * 2 * sp;
  dir.y += (Math.random() - 0.5) * 2 * sp;
  dir.z += (Math.random() - 0.5) * 2 * sp;
  dir.normalize();
  raycaster.set(mz, dir);
  raycaster.far = 90;
  var hits = raycaster.intersectObjects(hittables, false);
  var solid = firstSolidHit(hits);
  var wallDist = solid ? solid.distance : 90;
  var end = mz.clone().addScaledVector(dir, wallDist);
  var dmg = (D.dmgMin + Math.random() * (D.dmgMax - D.dmgMin)) * (t.gunId && BOT_GUN[wid] ? BOT_GUN[wid].dmg : 1);
  var meToo = tgt.kind === 'player' || (friendlyFire && player.team === t.team && player.hp > 0);     // mermi sana da değebilir
  if (!(meToo && botHitsPlayer(t, mz, dir, wallDist, dmg, wid, end)) && (tgt.kind === 'bot' || friendlyFire)) {
    if (solid && solid.object.__tgt) {
      var hitBot = solid.object.__tgt;
      if (hitBot.state === 'alive' && canHurt(t.team, hitBot.team)) {
        t.missN = 0;
        var isHead = solid.object.userData.part === 'head', bHit = makeHit(solid.point, dir, wid, solid.object.userData.part);
        if (hitBot.isRemote && hitBot.netId) {
          // karşı oyuncu: ana makine otoriter uygular, konuğa da sonucu bildirir
          var remoteRec = mpGuests[hitBot.netId];
          if (remoteRec) {
            mpSendAuthPd(remoteRec, dmg * (isHead ? 2.5 : 1), isHead, wid, t.name, t.team, t.id, false, false, t.stunT > 0, bHit, true);
          } else {
            mpSendTo(hitBot.netId, { t: 'pd', to: hitBot.netId,
              dmg: dmg * (isHead ? 2.5 : 1), head: isHead, w: wid,
              kn: t.name, kt: t.team, kid: t.id, h: packHit(bHit) });
          }
        } else {
          if (casualOn()) dmg *= BOT_VS_BOT[botDifficulty] || 1;
          damageTarget(hitBot, dmg * (isHead ? 3 : 1), isHead, false, t.team, t.name, wid, false, false, null, bHit, true);
        }
        end.copy(solid.point);
      }
    }
  }
  var pdist = Math.sqrt(Math.pow(player.x - mz.x, 2) + Math.pow(player.z - mz.z, 2));
  playShot(wid, Math.max(0.04, Math.min(1, 1 - pdist / 55)), mz.x, mz.z);
  botShotLook(t, end);
  botHear(t.team, t.group.position.x, t.group.position.z, shotRange(wid), true);
}
