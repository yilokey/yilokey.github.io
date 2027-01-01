/* BASIC-STRIKE · Ateş etme
   Oyuncunun ateşi, isabet, kafa vuruşu ve bıçakta arkadan vurma. */
'use strict';

function isBehindTarget(t) {
  if (!t || !t.group) return false;
  var dx = player.x - t.group.position.x, dz = player.z - t.group.position.z;
  var d = Math.sqrt(dx * dx + dz * dz);
  if (d < 0.001) return false;
  var fx = -Math.sin(t.group.rotation.y), fz = -Math.cos(t.group.rotation.y);
  return (dx * fx + dz * fz) / d < -0.3;
}
// vuruşun zırhsıza giden hasarı. part: 'head' | 'body' | 'leg'; oda sahibi de konuğun hasarını bununla hesaplar (hit-check.js)
function shotDamage(w, part, heavy, behind) {
  if (w.melee) return heavy ? (behind ? w.heavyBackstab : w.heavyDmg) : (behind ? w.backstabDmg : w.dmg);
  if (w.id === 'sniper') return part === 'leg' ? (w.legDmg || 85) : w.dmg;      // AWP: gövde/kafa tek atış, bacak/ayak sabit 85
  return w.dmg * BARE_MUL * (part === 'head' ? w.headMul : 1);      // zırhın payını splitHit düşer
}
// konuğun vuruşunu oda sahibi denetlesin: ne zaman, nereden ateş etti, hedefi hangi anda görüyordu (hit-check.js)
function shotProof(msg, tgt, heavy, behind) {
  msg.ts = shotAt; msg.e = packVec(camera.position);
  if (tgt.net && tgt.net.seen) msg.vt = +tgt.net.seen.toFixed(1);
  if (heavy) msg.hv = 1;
  if (behind) msg.bk = 1;
  return msg;
}
var shotAt = 0;                    // son atışın anı (ms)
function fireShot(heavy) {
  var w = currentWeapon();
  if (player.hp <= 0 || gadgetSel || roundNoFire()) return;
  if (reloading || raiseT < 0.9 || cockT >= 0) return;      // önce silah kurulur: draw-cock.js
  if (w.id === 'sniper' && awpBoltT > 0) return;
  var wasScoped = scopeLevel;
  var nowS = performance.now() / 1000;
  if (nowS < nextShotTime) return;
  if (!w.melee && ammo[curW] <= 0) {
    nextShotTime = nowS + 0.35;
    if (reserve[curW] > 0) startReload();
    else playDry();
    return;
  }
  if (!w.melee) heavy = false;
  shotAt = +(nowS * 1000).toFixed(1);
  // otomatik silahta kare aralığından doğan gecikme sonraki mermiden düşülür: atış hızı FPS'e göre değişmez
  var late = nowS - nextShotTime, interval = 60 / (w.melee && heavy ? (w.heavyRpm || w.rpm * 0.5) : w.rpm);
  nextShotTime = (w.auto && late < 0.05 ? nextShotTime : nowS) + interval;
  if (w.melee) {
    playSwing(!!heavy);
    startKnifeSwing(!!heavy);
  } else {
    if (infAmmo) ammo[curW] = w.magSize; else ammo[curW]--;
    boughtUsed(bought, w.id);                // ateş edilen silah iade edilmez
    updateHudAmmo();
    playShot(w.id);
    botHear(player.team, player.x, player.z, shotRange(w.id), 'shot', 'me');
  }
  kickView(w, interval);                   // game/weapons/recoil.js; bu mermi tepmeden önceki nişana gider
  gunKick = 1;
  if (w.cls === 'pistol') slideT = 1;
  camera.updateMatrixWorld(true);
  var spread = w.melee ? 0 : computeSpread();
  if (!w.melee) { bloom = Math.min(bloom + w.bloom, w.bloomMax); shotHeat = 1; }      // hesaptan sonra: ilk mermiyi değil sonrakileri saçar
  var fwd = new THREE.Vector3();
  camera.getWorldDirection(fwd);
  var rgt = new THREE.Vector3().crossVectors(fwd, camera.up).normalize();
  var upv = new THREE.Vector3().crossVectors(rgt, fwd).normalize();
  var ang = Math.random() * Math.PI * 2, rad = Math.random() * spread;
  var dir = fwd.clone().addScaledVector(rgt, Math.cos(ang) * rad).addScaledVector(upv, Math.sin(ang) * rad).normalize();
  var gw3 = weaponGroups[w.id];
  var muzzleWorld;
  if (gw3.userData.muzzle) {
    muzzleWorld = gw3.userData.muzzle.getWorldPosition(new THREE.Vector3());
  } else {
    muzzleWorld = new THREE.Vector3(w.muzzle.x, w.muzzle.y, w.muzzle.z).applyMatrix4(gw3.matrixWorld);
  }
  if (!w.melee && !w.silenced) showFlash(camera.worldToLocal(muzzleWorld.clone()));
  raycaster.set(camera.position, dir);
  raycaster.far = w.melee ? 2.0 : 220;
  var hits = raycaster.intersectObjects(hittables, false);
  var end = camera.position.clone().addScaledVector(dir, w.melee ? 2.0 : 90);
  var hit = firstSolidHit(hits), holeN = null;
  if (hit) {
    end.copy(hit.point);
    var nrm = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize() : dir.clone().negate();
    var tgt = hit.object.__tgt;
    if (tgt) {
      if (canHurt(player.team, tgt.team)) {
        var noScope = w.id === 'sniper' && !wasScoped;
        var throughSmoke = smokeBlocks(camera.position.x, camera.position.y, camera.position.z, hit.point.x, hit.point.y, hit.point.z);
        var hitPart = hit.object.userData.part;
        var bodyHit = makeHit(hit.point, dir, w.id, hitPart), behind = !!w.melee && isBehindTarget(tgt);
        var dmg = shotDamage(w, hitPart, heavy, behind), headHit = hitPart === 'head' && !w.melee;
        if (tgt.isRemote) {
          if (mpRole === 'host') {
            mpSendAuthPd(mpGuests[tgt.netId], dmg, headHit, w.id, myName(), player.team, mpSelfId, noScope, throughSmoke, flashBlindT > 0, bodyHit);
            if (headHit) mpBroadcast({ t: 'hs', x: hit.point.x, y: hit.point.y, z: hit.point.z }, mpSelfId);
          } else {
            mpSendHost(shotProof({ t: 'pd', to: tgt.netId, dmg: dmg, head: headHit, w: w.id,
              kn: myName(), kt: player.team, kid: mpSelfId, ns: noScope, sm: throughSmoke, bl: flashBlindT > 0 ? 1 : 0, h: packHit(bodyHit) }, tgt, heavy, behind));
            if (headHit) mpSendHost({ t: 'hs', x: hit.point.x, y: hit.point.y, z: hit.point.z });
          }
          spawnBlood(hit.point, headHit, false);
          playDink(headHit);
        } else if (tgt.isGhost) {
          mpSendHost(shotProof({ t: 'bd', id: tgt.id, dmg: dmg, head: headHit, w: w.id, kid: mpSelfId, ns: noScope, sm: throughSmoke, bl: flashBlindT > 0 ? 1 : 0, h: packHit(bodyHit) }, tgt, heavy, behind));
          spawnBlood(hit.point, headHit, false);
          if (headHit) mpSendHost({ t: 'hs', x: hit.point.x, y: hit.point.y, z: hit.point.z });
          playDink(headHit);
        } else {
          damageTarget(tgt, dmg, headHit, true, null, null, w.id, noScope, throughSmoke, null, bodyHit);
        }
      }
    } else if (w.melee) {
      meleeImpact = { p: hit.point.clone(), n: nrm, heavy: !!heavy };
    } else {
      holeN = nrm;
      addDecal(hit.point, nrm);
      spawnPuff(hit.point, nrm);
    }
  }
  if (!w.melee) spawnTracer(muzzleWorld, end);
  if (mpConnected && mpRole) {
    if (w.melee) {
      var meMsg = { t: 'me', frm: mpSelfId, hv: heavy ? 1 : 0 };
      if (mpRole === 'host') mpBroadcast(meMsg);
      else mpSendHost(meMsg);
    } else {
      var pfMsg = { t: 'pf', frm: mpSelfId, x: muzzleWorld.x, y: muzzleWorld.y, z: muzzleWorld.z,
        dx: dir.x, dy: dir.y, dz: dir.z, w: w.id, e: packVec(end), ts: shotAt };       // e: merminin bittiği yer, n: duvarın yönü
      if (holeN) pfMsg.n = packVec(holeN);
      if (mpRole === 'host') mpBroadcast(pfMsg);
      else mpSendHost(pfMsg);
    }
  }
  if (w.id === 'sniper' && !matchEnded) beginSniperBolt(wasScoped);
}
