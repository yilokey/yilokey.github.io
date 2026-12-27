/* BASIC-STRIKE · Botlar: her karedeki davranış
   Devriye, geri çekilme, köşe tutma, animasyon değerleri ve yeniden doğma. */
'use strict';

function updateTargets(dt) {
  var nowS = performance.now() / 1000;
  for (var i6 = 0; i6 < targets.length; i6++) {
    var t = targets[i6];
    if (t.bar && t.bar.sprite) {
      t.bar.sprite.visible = t.state === 'alive' && t.team === player.team;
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
        // ağdan gelen hedefe yumuşak interpolasyon (yapay zeka yok)
        if (t.nx !== undefined) {
          var ddx = t.nx - t.group.position.x, ddz = t.nz - t.group.position.z;
          var dd = Math.sqrt(ddx * ddx + ddz * ddz);
          if (dd > 0.02) {
            var stepN = Math.min(dd, Math.max(dd * 0.4, 5 * dt));
            t.group.position.x += (ddx / dd) * stepN;
            t.group.position.z += (ddz / dd) * stepN;
            // ağ paketleri ~33 ms'de bir geldiği için dd çoğu karede eşiğin altında kalıyor;
            // yürüme animasyonu kısa bir süre "hareket ediyor" sayılsın ki bacaklar donsun diye beklemesin
            t.netMoveT = 0.24;
          }
          if (t.netMoveT > 0) {
            t.netMoveT -= dt;
            if (t.netMoveT > 0) moving = true;
          }
          var dyy = t.nyaw - t.group.rotation.y;
          while (dyy > Math.PI) dyy -= Math.PI * 2;
          while (dyy < -Math.PI) dyy += Math.PI * 2;
          t.group.rotation.y += dyy * Math.min(1, dt * 14);
        }
        var wantY = (t.netY || 0);
        if (Math.abs(wantY - t.group.position.y) > 0.002) {
          t.group.position.y += (wantY - t.group.position.y) * Math.min(1, dt * 18);
        } else t.group.position.y = wantY;
      } else {
      if (t.stunT > 0) {
        t.stunT -= dt;
        t.group.rotation.y += (Math.random() - 0.5) * 0.6 * Math.sqrt(dt);   // sersemlemiş: hafif yön savrulması
      }
      if (t.nextThink <= nowS) {
        t.nextThink = nowS + botTuning().think + Math.random() * 0.35;
        t.target = botFindTarget(t);
      }
      tgt = t.target;
      if (tgt && tgt.kind === 'bot' && tgt.bot.state !== 'alive') { tgt = null; t.target = null; }
      if (tgt && tgt.kind === 'player' && player.hp <= 0) { tgt = null; t.target = null; }
      if (t.retreatT > 0) t.retreatT -= dt;
      botAmmoTick(t, tgt, nowS);                   // game/bots/ammo.js
      if (tgt && t.stunT <= 0) {
        var tx, tz;
        if (tgt.kind === 'player') { tx = player.x; tz = player.z; }
        else { tx = tgt.bot.group.position.x; tz = tgt.bot.group.position.z; }
        // son görülen konumu hatırla (köşe tutma / baskı için)
        t.lastSeenX = tx; t.lastSeenZ = tz; t.lastSeenT = nowS;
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
            if (walkable(Math.floor(fx), Math.floor(fz))) { t.fleeX = fx; t.fleeZ = fz; }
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
          // zor botlar çatışma sırasında yan adım atar (AWP modunda durup nişan alır)
          if (botDifficulty === 'hard' && !botAwpMode() && Math.abs(dy2) < 0.5) {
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
        if (Math.abs(dy2) < 0.28 && botCanShoot(t)) {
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
        // --- köşe tutma / baskı: son görülen düşman konumu ---
        if (!held && t.lastSeenT && nowS - t.lastSeenT < 5) {
          var hx = t.lastSeenX, hz = t.lastSeenZ;
          var dxh = hx - t.group.position.x, dzh = hz - t.group.position.z;
          var dh = Math.sqrt(dxh * dxh + dzh * dzh);
          var hard = botDifficulty === 'hard';
          if (dh > 4 && botDifficulty !== 'easy') {
            // baskı: son görülen noktaya temkinli ilerle (engelleri dolaş)
            if (botMoveTo(t, hx, hz, t.speed * (hard ? 0.8 : 0.55) * dt, dt)) moving = true;
            var wantYawH = Math.atan2(-dxh, -dzh);
            var dyh = wantYawH - t.group.rotation.y;
            while (dyh > Math.PI) dyh -= Math.PI * 2;
            while (dyh < -Math.PI) dyh += Math.PI * 2;
            t.group.rotation.y += dyh * Math.min(1, dt * 8);
            if (hard && !botAwpMode() && botCanShoot(t) && nowS >= t.nextShot) {
              // bastırma ateşi: ilerlerken geniş saçılmalı atış
              t.nextShot = nowS + 0.7 + Math.random() * 0.8;
              botSpend(t);
              t.recoil = 1; t.flashT = 0.06;
              var mzs2 = botMuzzle(t);
              if (t.flash) { t.flash.position.copy(gunMuzzleWorld(t)); t.flash.visible = true; }
              var dirS = new THREE.Vector3(dxh, 0.15, dzh).normalize();
              dirS.x += (Math.random() - 0.5) * 0.28; dirS.z += (Math.random() - 0.5) * 0.28;
              var endS = mzs2.clone().addScaledVector(dirS, 60);
              spawnTracer(gunMuzzleWorld(t), endS);
              playShot('rifle', Math.max(0.04, Math.min(1, 1 - dh / 55)));
            }
          } else {
            // köşe tutma: nişanı köşede tut, hafifçe tara
            t.scanA = (t.scanA || 0) + dt * 0.35;
            var wantYawH2 = Math.atan2(-dxh, -dzh) + Math.sin(t.scanA) * 0.22;
            var dyh2 = wantYawH2 - t.group.rotation.y;
            while (dyh2 > Math.PI) dyh2 -= Math.PI * 2;
            while (dyh2 < -Math.PI) dyh2 += Math.PI * 2;
            t.group.rotation.y += dyh2 * Math.min(1, dt * 3.2);
            if (botCanShoot(t) && nowS >= t.nextShot && Math.random() < (botAwpMode() ? 0.22 : 0.58) * dt) {
              // uyarı atışı: köşeye doğru tek el
              t.nextShot = nowS + (botAwpMode() ? 3 : 2) + Math.random() * 3;
              botSpend(t);
              t.recoil = 1; t.flashT = 0.06;
              var mzs3 = botMuzzle(t);
              if (t.flash) { t.flash.position.copy(gunMuzzleWorld(t)); t.flash.visible = true; }
              var dirW = new THREE.Vector3(dxh, 0.2, dzh).normalize();
              var endW = mzs3.clone().addScaledVector(dirW, 60);
              spawnTracer(gunMuzzleWorld(t), endW);
              playShot(botWeaponId(), Math.max(0.04, Math.min(1, 1 - dh / 55)));
            }
          }
          held = 1;
        }
        // --- serbest dolaşma: arada devriyeyi bırakıp rakip bölgesine sark ---
        if (!held && t.huntX != null) {
          var hdx = t.huntX - t.group.position.x, hdz = t.huntZ - t.group.position.z;
          var hdist = Math.sqrt(hdx * hdx + hdz * hdz);
          t.huntT = (t.huntT || 0) + dt;
          if (hdist < 0.7 || t.huntT > 12) {
            t.huntX = null; t.huntT = 0; t.dwell = 0.2 + Math.random() * 0.6; t.stuckT = 0;
          } else if (botMoveTo(t, t.huntX, t.huntZ, t.speed * 0.9 * dt, dt)) {
            moving = true;
            var wantYawHn = Math.atan2(-hdx, -hdz);
            var dyHn = wantYawHn - t.group.rotation.y;
            while (dyHn > Math.PI) dyHn -= Math.PI * 2;
            while (dyHn < -Math.PI) dyHn += Math.PI * 2;
            t.group.rotation.y += dyHn * Math.min(1, dt * 8);
          } else if (t.stuckT > 2.5) { t.huntX = null; t.huntT = 0; t.route = null; }
        }
        // --- devriye hareketi ---
        if (!held && t.huntX == null && t.stunT <= 0 && t.path && t.path.length > 1) {
          if (t.dwell > 0) t.dwell -= dt;
          else {
            var wp = t.path[t.wp % t.path.length];
            var dx = wp[0] - t.group.position.x, dz = wp[1] - t.group.position.z;
            var dist = Math.sqrt(dx * dx + dz * dz);
            if (dist < 0.25) {
              t.wp = (t.wp + 1) % t.path.length;
              t.dwell = 0.2 + Math.random() * t.dwellTime;
              t.stuckT = 0;
              t.route = null; t.routeI = 0;
              // ara sıra rotayı bırakıp rakibin bölgesine doğru serbest dolaş
              if (Math.random() < 0.35) {
                var foe = t.team === 'blue' ? 'red' : 'blue';
                var fb = (currentMap && currentMap.spawns[foe]) || { x: 0, z: 0 };
                for (var ha = 0; ha < 6; ha++) {
                  var hx2 = fb.x + (Math.random() - 0.5) * 14;
                  var hz2 = fb.z + (Math.random() - 0.5) * 14;
                  if (walkable(Math.floor(hx2), Math.floor(hz2))) {
                    t.huntX = hx2; t.huntZ = hz2; t.huntT = 0; t.dwell = 0;
                    break;
                  }
                }
              }
            } else {
              var step = Math.min(dist, t.speed * dt);
              var ox = t.group.position.x, oz = t.group.position.z;
              if (botMoveTo(t, wp[0], wp[1], step, dt)) {
                moving = true;
                var mx = t.group.position.x - ox, mz = t.group.position.z - oz;
                var wantYaw = Math.atan2(-mx, -mz);
                var dyaw = wantYaw - t.group.rotation.y;
                while (dyaw > Math.PI) dyaw -= Math.PI * 2;
                while (dyaw < -Math.PI) dyaw += Math.PI * 2;
                t.group.rotation.y += dyaw * Math.min(1, dt * 8);
              }
              // hiçbir rota bulunamadıysa bu noktayı atla
              if (t.stuckT > 2.5) { t.wp = (t.wp + 1) % t.path.length; t.stuckT = 0; t.dwell = 0; t.route = null; }
            }
          }
        }
      }
      }
      if (t.rag) endRagdoll(t);
      animateTarget(t, dt, nowS, tgt);
    }
    if (t.state === 'falling') {
      if (!t.rag) startRagdoll(t, t.deathHit);
      updateRagdoll(t, dt);
      t.fallT += dt;
      if (t.fallT >= 1) { t.state = 'down'; t.downUntil = nowS + 3.4; }
    } else if (t.state === 'down') {
      if (t.rag) updateRagdoll(t, dt);
      if (nowS >= t.downUntil) {
        if (t.isRemote || t.isGhost) {
          // ceset 4 sn sonra tamamen kaldırılır; ağdan "canlı" gelince doğuşta geri gelir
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
  var crouchT = (t.isRemote && (t.netCrouch || 0) > 0.5) ? 1 : 0;
  t.crouchAmt += (crouchT - t.crouchAmt) * Math.min(1, dt * 9);
  // nişan yüksekliği: uzak oyuncuda onun baktığı açı, botta hedefe doğru
  var desiredPitch = t.netPitch || 0;
  if (tgt) {
    var o = tgt.kind === 'player' ? player : tgt.bot.group.position;
    desiredPitch = Math.atan2(-0.15, Math.max(0.8, Math.sqrt((o.x - g.x) * (o.x - g.x) + (o.z - g.z) * (o.z - g.z))));
  }
  t.aimPitch += (Math.max(-1.1, Math.min(1.1, desiredPitch)) - t.aimPitch) * Math.min(1, dt * 10);
  stepSoldierReload(t, dt);                        // game/character/soldier-reload.js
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
  P.rl = null; P.reload = P.cock = 0;              // menüdeki asker aynı kaydı kullanır
}
