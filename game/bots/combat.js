/* BASIC-STRIKE · Botlar: savaş
   Ateş, isabet ve AWP dürbünü. Görme, duyma ve hedef seçme: senses.js */
'use strict';

// merminin çıktığı nokta (sabit, dengeli); görünen alev ve iz gunMuzzleWorld'den gelir
function botMuzzle(t) {
  var ry = t.group.rotation.y, c = Math.cos(ry), s = Math.sin(ry);
  var lx = 0.06, lz = botAwpMode(t) ? -1.02 : -0.93;
  var p = t.group.position, x = p.x + lx * c + lz * s, z = p.z - lx * s + lz * c, y = (p.y || 0) + BOT_EYE - 0.02 - (t.crouchAmt || 0) * 0.45;
  if (!losClear(p.x, y, p.z, x, y, z)) { x = p.x; z = p.z; }      // duvara yapışıkken namlu öbür yana geçmesin
  return new THREE.Vector3(x, y, z);
}
// AWP'li botun dürbünü (0 kapalı, 1 açık): hedefi varken durunca açar, koşarken, sürgü çekerken ve şarjör değiştirirken kapatır
function botZoom(t, tgt, nowS) {
  var v = t.velX * t.velX + t.velZ * t.velZ;
  if (tgt) t.zoomT = nowS + 0.8;                 // hedef bir an kaybolunca hemen kapanmasın
  if (t.curGunId !== 'sniper' || t.rl || t.boltQ >= 0 || t.busy || t.toss || t.stunT > 0 || nowS > (t.zoomT || 0)) return 0;
  return v < (t.zoom ? 4 : 1.2) ? 1 : 0;
}
// ateşin görünen yanı: tepme, alev, mermi çizgisi, AWP'de sürgü
// ends: pompalıda misketlerin bittiği yerler
function botShotLook(t, end, ends) {
  var mz = gunMuzzleWorld(t);
  t.recoil = 1; t.flashT = 0.06; t.shotEnd = end;
  t.shots = (t.shots || 0) + 1;                // ağda her atış bu sayıdan anlaşılır
  if (t.flash) { t.flash.position.copy(mz); t.flash.visible = true; }
  if (ends) ends.forEach(function (e) { spawnTracer(mz, e); }); else pelletTracers(mz, end, t.curGunId);
  startSoldierBolt(t);
}
// yalnız atışın ortası biliniyorsa: pompalının öbür misketleri göstermelik dağılır
function pelletTracers(mz, end, id) {
  var D = WEAPON_DEFS[id] && WEAPON_DEFS[id].def, d, len, i;
  spawnTracer(mz, end);
  if (!D || !D.pellets) return;
  d = end.clone().sub(mz); len = d.length() || 1; d.multiplyScalar(1 / len);
  for (i = 1; i < D.pellets; i++) spawnTracer(mz, mz.clone().addScaledVector(pelletDir(d, D.cone), len));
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
  if (player.hp <= 0) return false;            // pompalının önceki misketi öldürdü
  var py = player.y || 0, tAlong = new THREE.Vector3(player.x - mz.x, py + 1.2 - mz.y, player.z - mz.z).dot(dir);
  if (tAlong <= 0 || tAlong >= wallDist) return false;
  var closest = mz.clone().addScaledVector(dir, tAlong);
  var hm = Math.sqrt(Math.pow(closest.x - player.x, 2) + Math.pow(closest.z - player.z, 2));
  var hy = closest.y - py, low = (player.crouch || 0) * 0.45, headHit = hy > 1.5 - low;
  if (hm >= (headHit ? 0.2 : 0.34) || hy < 0.05 || hy > 1.84 - low) return false;            // gövden kadar yer: eğilince küçülür
  var wasAlive = player.hp > 0, own = t.team === player.team;
  player.lastHit = makeHit(closest, dir, wid, headHit ? 'head' : closest.y - py < 0.85 ? 'leg' : 'body');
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
  if (!tgt || !tgt.see) return;      // yalnız gördüğüne sıkar
  var tgtTeam = tgt.kind === 'player' ? player.team : (tgt.bot ? tgt.bot.team : null);
  if (tgtTeam === t.team) return;   // takım arkadaşını hedef almaz
  botSpend(t);
  t.shotAt = performance.now() / 1000;
  t.missN = (t.missN || 0) + 1;                // arka arkaya boşa giden mermi: casual botu yer değiştirir
  var mz = botMuzzle(t);
  var tx, ty, tz;
  if (tgt.kind === 'player') {
    ty = (player.y || 0) + tgt.see.y;
  } else ty = (tgt.bot.group.position.y || 0) + tgt.see.y;
  // nişan aldığı yere sıkar, rakibin gerçek yerine değil (aim.js)
  if (!t.aim || t.aim.key !== tgt.key) botAimNew(t, tgt);
  var err = botAimErr(t, performance.now() / 1000);
  tx = t.aim.x + tgt.see.x; tz = t.aim.z + tgt.see.z;
  var flat = Math.sqrt((tx - mz.x) * (tx - mz.x) + (tz - mz.z) * (tz - mz.z)), ya = Math.atan2(-(tx - mz.x), -(tz - mz.z)) + err.yaw;
  var dx = -Math.sin(ya) * flat, dy = ty - mz.y + err.pitch * flat, dz = -Math.cos(ya) * flat;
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
  botAimKick(t);
  var mid = dir, G = WEAPON_DEFS[wid].def, ends = [];
  for (var pi = 0; pi < (G.pellets || 1); pi++) {          // pompalıda her misket ayrı gider
    if (G.pellets) dir = pelletDir(mid, G.cone);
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
    ends.push(end);
  }
  var pdist = Math.sqrt(Math.pow(player.x - mz.x, 2) + Math.pow(player.z - mz.z, 2));
  playShot(wid, Math.max(0.04, Math.min(1, 1 - pdist / 55)), mz.x, mz.z);
  botShotLook(t, ends[0], ends);
  botHear(t.team, t.group.position.x, t.group.position.z, shotRange(wid), 'shot', t.id);
}
