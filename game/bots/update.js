/* BASIC-STRIKE · Botlar: her karedeki davranış
   Ölüm maçı botu (haritada gezme, geri çekilme, köşe tutma), animasyon değerleri ve yeniden doğma.
   Casual botu: casual-bot.js */
'use strict';

function updateTargets(dt) {
  var nowS = performance.now() / 1000;
  botPaths = 2; botLooks = 1;                    // bu karede en çok iki bot yol, biri köşe hesaplar
  if (!paused && !loadOpen) botEars(nowS);       // game/bots/senses.js
  for (var i6 = 0; i6 < targets.length; i6++) {
    var t = targets[i6];
    if (t.bar && t.bar.sprite) {
      t.bar.sprite.visible = t.state === 'alive' && (watching || t.team === player.team);
      // yakındaki botların barları ekranı kaplamasın: mesafeye göre ölçekle
      var bdx = t.group.position.x - player.x, bdz = t.group.position.z - player.z;
      var bd = Math.sqrt(bdx * bdx + bdz * bdz);
      var bs = Math.max(0.26, Math.min(1.15, bd * 0.06));
      t.bar.sprite.scale.set(bs, bs * 0.313, 1);
      t.bar.sprite.position.y = 2.16 - (t.crouchAmt || 0) * 0.26;
    }
    drawBotBar(t);
    if (paused) continue;   // menü / konsol açıkken botlar donar
    var moving = false;
    var tgt = null;
    if (t.state === 'alive') {
      if (t.isRemote || t.isGhost) {
        netPlay(t, dt);                    // yeri ağdan gelir (game/multiplayer/smooth.js)
      } else if (casualOn()) {
        tgt = casualBot(t, dt, nowS);      // game/bots/casual-bot.js
        botGiveWay(t, dt);                 // game/player/bodies.js
      } else if (duelFrozen() || loadOpen) {
        t.target = null; t.nextShot = Math.max(t.nextShot, nowS + 0.3);        // 1v1 tur başı, harita yükleniyor: bot da bekler
      } else {
      if (t.stunT > 0) {
        t.stunT -= dt;
        t.group.rotation.y += (Math.random() - 0.5) * 0.6 * Math.sqrt(dt);   // sersemlemiş: hafif yön savrulması
      }
      tgt = botEyes(t, dt, nowS);
      if (t.retreatT > 0) t.retreatT -= dt;
      botAmmoTick(t, tgt, nowS);                   // game/bots/ammo.js
      if (tgt && t.stunT <= 0) {
        var tx = tgt.x, tz = tgt.z;              // gördüğü yer, gerçek yeri değil
        // canı azken ya da şarjör değiştirirken geri çekilir (kolay bot olduğu yerde değiştirir)
        var lowHp = t.hp < 38 || t.retreatT > 0 || (t.rl && botDifficulty !== 'easy');
        var wantYaw2 = Math.atan2(-(tx - t.group.position.x), -(tz - t.group.position.z));
        var dy2 = wantYaw2 - t.group.rotation.y;
        while (dy2 > Math.PI) dy2 -= Math.PI * 2;
        while (dy2 < -Math.PI) dy2 += Math.PI * 2;
        t.group.rotation.y += dy2 * Math.min(1, dt * (lowHp ? 6 : 7));
        if (lowHp) {
          // --- geri çekilme: hedeften uzaklaşırken, mermisi varsa ateş etmeye devam ---
          var ax2 = t.group.position.x - tx, az2 = t.group.position.z - tz;
          var al = Math.sqrt(ax2 * ax2 + az2 * az2) || 1;
          // kaçış noktası: hedeften uzağa, engelleri A* ile dolaş
          if (!t.fleeX || (t.fleeT || 0) <= 0) {
            t.fleeT = 1.1;
            var fx = t.group.position.x + (ax2 / al) * 9, fz = t.group.position.z + (az2 / al) * 9;
            if (openAt(fx, fz)) { t.fleeX = fx; t.fleeZ = fz; }
            else { t.fleeX = 0; t.fleeZ = 0; }
          }
          if (t.fleeX) {
            var dfx = t.fleeX - t.group.position.x, dfz = t.fleeZ - t.group.position.z;
            if (dfx * dfx + dfz * dfz < 1.44) { t.fleeX = 0; t.fleeZ = 0; }
            else if (botMoveTo(t, t.fleeX, t.fleeZ, t.speed * 0.75 * dt, dt)) moving = true;
          } else {
            var stepR = Math.min(al, t.speed * 0.75 * dt);
            var nxR = t.group.position.x + (ax2 / al) * stepR;
            var nzR = t.group.position.z + (az2 / al) * stepR;
            if (npcClear(nxR, t.group.position.z, 0.4) && !botBlocked(nxR, t.group.position.z, t)) { t.group.position.x = nxR; moving = true; }
            if (npcClear(t.group.position.x, nzR, 0.4) && !botBlocked(t.group.position.x, nzR, t)) { t.group.position.z = nzR; moving = true; }
          }
          if (t.fleeT > 0) t.fleeT -= dt;
          t.moveSpread = 0.045;
        } else {
          t.fleeX = 0; t.fleeZ = 0;
          t.moveSpread = 0;
          // uzaktan boşa sıkmaz, ateş ederek yaklaşır; zor botlar yakında yan adım atar (AWP modunda durup nişan alır)
          if (botDifficulty !== 'easy' && !botAwpMode() && tgt.d > 18) {
            if (t.side === undefined) t.side = Math.random() < 0.5 ? 1 : -1;
            botGo(t, tx, tz, ROAM_SPEED[botDifficulty] * 0.8, dt, nowS);
            t.moveSpread = 0.012;
          } else if (botDifficulty === 'hard' && !botAwpMode() && Math.abs(dy2) < 0.5) {
            if (!t.strafeT || t.strafeT <= 0) {
              t.strafeT = 0.25 + Math.random() * 0.5;
              t.strafeDir = Math.random() < 0.5 ? 1 : -1;
            }
            t.strafeT -= dt;
            var sx2 = -Math.cos(t.group.rotation.y) * t.strafeDir;
            var sz2 = Math.sin(t.group.rotation.y) * t.strafeDir;
            var stepS = t.speed * 0.45 * dt;
            var nxS = t.group.position.x + sx2 * stepS;
            var nzS = t.group.position.z + sz2 * stepS;
            if (npcClear(nxS, t.group.position.z, 0.4) && !botBlocked(nxS, t.group.position.z, t)) { t.group.position.x = nxS; moving = true; }
            if (npcClear(t.group.position.x, nzS, 0.4) && !botBlocked(t.group.position.x, nzS, t)) { t.group.position.z = nzS; moving = true; }
            t.moveSpread = 0.025;
          }
        }
        if (tgt.see && nowS >= t.reactAt && Math.abs(dy2) < 0.28 && botCanShoot(t) && !botFriendAhead(t, tgt)) {
          if (botAwpMode()) {
            // AWP: sürgü ritmiyle tek isabetli atış, tarama yok
            if (nowS >= t.nextShot) {
              var tAwp = botTuning();
              t.nextShot = nowS + tAwp.pause + Math.random() * tAwp.pauseJitter;
              botShoot(t, tgt);
            }
          } else if (t.burstLeft > 0) {
            if (nowS >= t.nextShot) {
              t.burstLeft--;
              var tune = botTuning();
              t.nextShot = t.burstLeft > 0 ? nowS + 0.1 : nowS + tune.pause + Math.random() * tune.pauseJitter;
              botShoot(t, tgt);
            }
          } else if (nowS >= t.nextShot) {
            t.burstLeft = 2 + botTuning().burst + (Math.random() * 2 | 0);
            t.nextShot = nowS + 0.05;
          }
        }
      } else {
        t.moveSpread = 0;
        var held = 0;
        // --- can düşükken doğuş noktasına çekil ---
        if (t.retreatT > 0 && (t.spawnPos || t.home)) {
          var home2 = t.spawnPos || t.home;
          var dxh0 = home2.x - t.group.position.x, dzh0 = home2.z - t.group.position.z;
          var dh0 = Math.sqrt(dxh0 * dxh0 + dzh0 * dzh0);
          if (dh0 > 1.2) {
            if (botMoveTo(t, home2.x, home2.z, t.speed * 0.9 * dt, dt)) moving = true;
            var wantYawH0 = Math.atan2(-dxh0, -dzh0);
            var dyh0 = wantYawH0 - t.group.rotation.y;
            while (dyh0 > Math.PI) dyh0 -= Math.PI * 2;
            while (dyh0 < -Math.PI) dyh0 += Math.PI * 2;
            t.group.rotation.y += dyh0 * Math.min(1, dt * 8);
            held = 1;
          }
        }
        // gözden kaybolanın çıkacağı köşeyi tutar ya da peşinden gider; ses duyunca o yana döner
        if (!held && t.stunT <= 0 && t.lastSeenT && nowS - t.lastSeenT < 5) {
          held = 1;
          if (nowS > t.peekUntil && botDifficulty !== 'easy' && distTo(t, t.lastSeenX, t.lastSeenZ) > 3) {
            if (botGo(t, t.lastSeenX, t.lastSeenZ, ROAM_SPEED[botDifficulty] * 0.85, dt, nowS)) t.lastSeenT = 0;
            if (!botWatch(t, t.lastSeenX, t.lastSeenZ, 7, dt, nowS)) botFaceWay(t, dt, nowS);
          } else botWatch(t, t.lastSeenX, t.lastSeenZ, 6, dt, nowS);
        }
        if (!held && t.stunT <= 0 && nowS - t.heardT < 2 && nowS >= t.hearAt && distTo(t, t.heardX, t.heardZ) < (t.heardKind === 'shot' ? 30 : 15)) {
          if (!t.roam || !t.roam.ear) t.roam = Math.random() < 0.6 ? { x: t.heardX, z: t.heardZ, pace: 0.95, end: nowS + 9, ear: true } : t.roam;
          if (t.roam && t.roam.ear && botGo(t, t.roam.x, t.roam.z, ROAM_SPEED[botDifficulty], dt, nowS)) t.roam = null;
          held = botWatch(t, t.heardX, t.heardZ, 6, dt, nowS);
        }
        if (!held && t.stunT <= 0) botRoam(t, dt, nowS);
      }
      }
      if (t.rag) endRagdoll(t);
      animateTarget(t, dt, nowS, tgt);
    }
    if (t.state === 'falling') {
      if (!t.rag) startRagdoll(t, t.deathHit);
      updateRagdoll(t, dt);
      t.fallT += dt;
      if (t.fallT >= 1) { t.state = 'down'; t.downUntil = nowS + (casualOn() ? 9 : 3.4); }
    } else if (t.state === 'down') {
      if (t.rag) updateRagdoll(t, dt);
      if (nowS >= t.downUntil) {
        if (t.isRemote || t.isGhost || casualOn()) {
          // ceset bir süre sonra tamamen kaldırılır; ağdan "canlı" gelince ya da yeni turda geri gelir
          t.state = 'gone';
          if (t.group.parent) scene.remove(t.group);
          if (t.bar && t.bar.sprite) t.bar.sprite.visible = false;
          rebuildHittables();
        } else {
          reviveBotAtSpawn(t, nowS);
        }
      }
    }
  }
}

// ölüm maçında ortada düşman yokken: haritada bir yer seçer, yolunu bulup yürür, kısa bir an durup yenisini seçer
var ROAM_SPEED = { easy: 2.4, normal: 2.9, hard: 3.3 };
function botRoam(t, dt, nowS) {
  if (t.side === undefined) t.side = Math.random() < 0.5 ? 1 : -1;
  if (t.dwell > 0) { t.dwell -= dt; return; }
  if (!t.roam || nowS > t.roam.end) t.roam = roamSpot(t, nowS);
  if (botGo(t, t.roam.x, t.roam.z, ROAM_SPEED[botDifficulty] * t.roam.pace, dt, nowS)) { t.roam = null; t.dwell = 0.2 + Math.random() * t.dwellTime; return; }
  if (t.nav && t.nav.path) botFaceWay(t, dt, nowS);
}
// arada bir rakibin doğduğu yerin çevresi, yoksa haritadaki yollardan rastgele bir durak
function roamSpot(t, nowS) {
  var foe = currentMap.spawns[otherTeam(t.team)], x = t.group.position.x, z = t.group.position.z;
  for (var i = 0; i < 12; i++) {
    var px, pz;
    if (Math.random() < 0.35) { px = foe.x + (Math.random() - 0.5) * 14; pz = foe.z + (Math.random() - 0.5) * 14; }
    else {
      var all = currentMap.routes[Math.random() < 0.5 ? 'blue' : 'red'], r = all[Math.floor(Math.random() * all.length)], p = r[Math.floor(Math.random() * r.length)];
      px = p[0] + (Math.random() - 0.5) * 3; pz = p[1] + (Math.random() - 0.5) * 3;
    }
    if (distTo(t, px, pz) > 8 && openAt(px, pz) && npcClear(px, pz, 0.45)) { x = px; z = pz; break; }
  }
  return { x: x, z: z, pace: 0.88 + Math.random() * 0.24, end: nowS + 50 };
}

// duruşu besleyen değerler: yürüme hızı, çömelme, nişan açısı, geri tepme, şarjör, bıçak, bomba
function animateTarget(t, dt, nowS, tgt) {
  t.recoil = Math.max(0, t.recoil - dt * 6.5);
  if (t.flashT > 0) {
    t.flashT -= dt;
    if (t.flashT <= 0 && t.flash) t.flash.visible = false;
  }
  // gerçek yer değiştirmeden hız: ayaklar yerde kaymasın
  var g = t.group.position, wx = 0, wz = 0, sm = Math.min(1, dt * 9);
  if (t.prevX !== undefined && dt > 0) {
    wx = (g.x - t.prevX) / dt; wz = (g.z - t.prevZ) / dt;
    if (wx * wx + wz * wz > 196) { wx = 0; wz = 0; }       // ışınlanma (doğuş) yürüyüş sayılmaz
  }
  t.prevX = g.x; t.prevZ = g.z;
  t.velX += (wx - t.velX) * sm; t.velZ += (wz - t.velZ) * sm;
  var c = Math.cos(t.group.rotation.y), s = Math.sin(t.group.rotation.y);
  var crouchT = t.busy || (t.isRemote && (t.netCrouch || 0) > 0.5) ? 1 : 0;
  stepBusy(t, dt);                                 // bomba kuran, imha eden: game/match/bomb.js
  t.crouchAmt += (crouchT - t.crouchAmt) * Math.min(1, dt * 9);
  // nişan yüksekliği: uzak oyuncuda onun baktığı açı, botta hedefe doğru
  var desiredPitch = t.netPitch || 0;
  if (tgt) {
    desiredPitch = Math.atan2(-0.15, Math.max(0.8, tgt.d || 0.8));
  }
  t.aimPitch += (Math.max(-1.1, Math.min(1.1, desiredPitch)) - t.aimPitch) * Math.min(1, dt * 10);
  stepSoldierReload(t, dt);                        // game/character/soldier-reload.js
  if (!t.isRemote && !t.isGhost) t.zoom = botZoom(t, tgt, nowS);        // izleyen görür: game/player/spectate-view.js
  if (t.switchT < 1) t.switchT = Math.min(1, t.switchT + dt / 0.28);
  if (t.meleeT > 0) t.meleeT = Math.max(0, t.meleeT - dt * (t.meleeHeavy ? 2.0 : 3.2));
  if (t.throwT > 0) t.throwT = Math.max(0, t.throwT - dt / 0.5);
  t.primeAmt = (t.primeAmt || 0) + ((t.netPrime && t.throwT <= 0 ? 1 : 0) - (t.primeAmt || 0)) * Math.min(1, dt * (t.throwT > 0 ? 0 : 13));
  // atılan bomba elde görünmesin; yenisi kol inince gelir
  if (t.hold.cls === 'nade') t.gunModels[t.curGunId].visible = !(t.throwT > 0.15 && t.throwT < 0.94);
  var P = _poseP;
  P.pitch = t.aimPitch; P.crouch = t.crouchAmt; P.recoil = t.recoil;
  P.vx = t.velX * c - t.velZ * s; P.vz = t.velX * s + t.velZ * c;
  soldierReloadTilt(t, P); P.sw = 1 - t.switchT;
  P.melee = t.meleeT; P.heavy = !!t.meleeHeavy; P.thr = t.throwT; P.prime = t.primeAmt;
  poseSoldier(t, dt, P, nowS);
  P.rl = null; P.bolt = -1; P.reload = P.cock = 0;              // menüdeki asker aynı kaydı kullanır
}
