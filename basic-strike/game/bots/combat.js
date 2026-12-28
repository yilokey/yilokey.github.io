/* BASIC-STRIKE · Botlar: savaş
   Hedef bulma, görüş hattı ve ateş. */
'use strict';

// merminin çıktığı nokta (sabit, dengeli); görünen alev ve iz gunMuzzleWorld'den gelir
function botMuzzle(t) {
  var ry = t.group.rotation.y, c = Math.cos(ry), s = Math.sin(ry);
  var lx = 0.06, lz = botAwpMode() ? -1.02 : -0.93;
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
  for (var i = 1; i < steps; i++) {
    var f = i / steps;
    var x = ax + dx * f, y = ay + dy * f, z = az + dz * f;
    if (y < WALL_H && !walkable(Math.floor(x), Math.floor(z))) return false;
    for (var k = 0; k < props.length; k++) {
      var p = props[k];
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
// ateşin görünen yanı: tepme, alev, mermi çizgisi, AWP'de sürgü
function botShotLook(t, end) {
  var mz = gunMuzzleWorld(t);
  t.recoil = 1; t.flashT = 0.06; t.shotEnd = end;
  t.shots = (t.shots || 0) + 1;                // ağda her atış bu sayıdan anlaşılır
  if (t.flash) { t.flash.position.copy(mz); t.flash.visible = true; }
  spawnTracer(mz, end);
  startSoldierBolt(t);
}
function botShoot(t, tgt) {
  if (!tgt) return;
  var tgtTeam = tgt.kind === 'player' ? player.team : (tgt.bot ? tgt.bot.team : null);
  if (tgtTeam === t.team) return;   // dost ateşi yok
  botSpend(t);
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
  var D = botTuning();
  var wid = botWeaponId();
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
  var dmg = D.dmgMin + Math.random() * (D.dmgMax - D.dmgMin);
  if (tgt.kind === 'bot') {
    if (solid && solid.object.__tgt) {
      var hitBot = solid.object.__tgt;
      if (hitBot.state === 'alive' && hitBot.team !== t.team) {
        var isHead = solid.object.userData.part === 'head', bHit = makeHit(solid.point, dir, wid, solid.object.userData.part);
        if (hitBot.isRemote && hitBot.netId) {
          // karşı oyuncu: ana makine otoriter uygular, konuğa da sonucu bildirir
          var remoteRec = mpGuests[hitBot.netId];
          if (remoteRec) {
            mpSendAuthPd(remoteRec, dmg * (isHead ? 2.5 : 1), isHead, wid, t.name, t.team, t.id, false, false, t.stunT > 0, bHit);
          } else {
            mpSendTo(hitBot.netId, { t: 'pd', to: hitBot.netId,
              dmg: dmg * (isHead ? 2.5 : 1), head: isHead, w: wid,
              kn: t.name, kt: t.team, kid: t.id, h: packHit(bHit) });
          }
        } else {
          damageTarget(hitBot, dmg * (isHead ? 3 : 1), isHead, false, t.team, t.name, wid, false, false, null, bHit);
        }
        end.copy(solid.point);
      }
    }
  } else {
    var toP = new THREE.Vector3(player.x - mz.x, 1.2 - mz.y, player.z - mz.z);
    var tAlong = toP.dot(dir);
    if (tAlong > 0 && tAlong < wallDist) {
      var closest = mz.clone().addScaledVector(dir, tAlong);
      var hm = Math.sqrt(Math.pow(closest.x - player.x, 2) + Math.pow(closest.z - player.z, 2));
      if (hm < 0.45 && Math.abs(closest.y - 1.2) < 0.95) {
        var headHit = closest.y > 1.45;
        var wasAlive = player.hp > 0;
        player.lastHit = makeHit(closest, dir, wid, headHit ? 'head' : closest.y < 0.85 ? 'leg' : 'body');
        hurtPlayer(dmg * (headHit ? 2.5 : 1), headHit, wid, 'b:' + t.name + '|' + t.team, t.name, t.team);
        if (wasAlive && player.hp <= 0) {
          t.kills = (t.kills || 0) + 1;
          addKillFeed(t.name, (userName || 'SEN'), t.team, player.team, headHit, true, wid, false, false, t.stunT > 0);
          if (mpRole === 'host' && mpConnected) {
            mpBroadcastKf(t.name, t.team, (userName || 'SEN'), player.team, headHit, null, mpSelfId, wid, false, false, t.stunT > 0);
          }
          addTeamScore(t.team, 1);
        }
        end.copy(closest);
      }
    }
  }
  var pdist = Math.sqrt(Math.pow(player.x - mz.x, 2) + Math.pow(player.z - mz.z, 2));
  playShot(wid, Math.max(0.04, Math.min(1, 1 - pdist / 55)));
  botShotLook(t, end);
}
