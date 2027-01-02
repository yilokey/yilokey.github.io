/* BASIC-STRIKE · Doğuş
   Takıma göre doğuş noktası seçme ve yeniden doğma. */
'use strict';

function rebuildMapSpawns() {
  if (!currentMap) return;
  if (currentMap.duel) {
    var b = duelBaseDef('blue'), r = duelBaseDef('red');
    mapSpawns.blue = [{ x: b.x, z: b.z, yaw: b.yaw || 0 }];
    mapSpawns.red = [{ x: r.x, z: r.z, yaw: r.yaw || 0 }];
    return;
  }
  if (currentMap.spawnsFn) {
    var cs = currentMap.spawnsFn(MAP_KIT);
    mapSpawns.blue = cs.blue;
    mapSpawns.red = cs.red;
  } else {
    mapSpawns.blue = makeSpawnList(currentMap.spawns.blue, 15);
    mapSpawns.red = makeSpawnList(currentMap.spawns.red, 15);
  }
  fillSpawns(mapSpawns.blue);
  fillSpawns(mapSpawns.red);
}
/* Kalabalık takımda iki kişi aynı noktada doğup iç içe kalmasın: liste, var olan noktaların yanındaki boş yerlerle
   tamamlanır (sen ve en çok 15 bot) */
var SPAWN_MIN = 16;
function fillSpawns(list) {
  if (!list) return;
  for (var r = 1.7; r <= 9 && list.length < SPAWN_MIN; r += 0.9) for (var b = 0, n = list.length; b < n && list.length < SPAWN_MIN; b++) for (var a = 0; a < 12 && list.length < SPAWN_MIN; a++) {
    var s = list[b], x = s.x + Math.cos(a * Math.PI / 6) * r, z = s.z + Math.sin(a * Math.PI / 6) * r;
    if (!openAt(x, z) || !npcClear(x, z, 0.55) || !lineClearCells(s.x, s.z, x, z)) continue;
    if (!list.some(function (o) { return (o.x - x) * (o.x - x) + (o.z - z) * (o.z - z) < 1.5 * 1.5; })) list.push({ x: x, z: z, yaw: s.yaw });
  }
}

function teamSpawnDef(team) {
  if (currentMap && currentMap.duel) return duelBaseDef(team);
  if (currentMap && currentMap.spawns[team]) return currentMap.spawns[team];
  if (currentMap && currentMap.spawns.blue) return currentMap.spawns.blue;
  return { x: 0, z: 0, yaw: 0, name: 'Spawn' };
}

// takımın bölge ızgarasından sıralı doğuş noktası (0 = ilk sıra başı)
function teamSpawnSpot(team, idx) {
  var spots = mapSpawns[team];
  if (spots && spots.length) {
    var k = Math.abs(idx || 0) % spots.length;
    return spots[k];
  }
  return teamSpawnDef(team);
}

var lastSpawnIdx = { blue: -1, red: -1 };

// doğuş noktası canlı bir birimle çakışıyor mu? takım arkadaşı yakınsa engelle,
// rakip üsse kadar girmişse o noktayı mümkünse atla
function spawnSpotBlocked(team, sp, includePlayer) {
  if (includePlayer && player.hp > 0) {
    var pdx = player.x - sp.x, pdz = player.z - sp.z;
    if (pdx * pdx + pdz * pdz < 1.7 * 1.7) return true;
  }
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i];
    if (!t || t.state !== 'alive') continue;
    var dx = t.group.position.x - sp.x, dz = t.group.position.z - sp.z;
    var d2 = dx * dx + dz * dz;
    if (t.team === team ? d2 < 1.7 * 1.7 : d2 < 7 * 7) return true;
  }
  return false;
}

// kendi üs bölgesindeki noktalardan rastgele seç; oyuncu için son doğduğu noktayı tekrarlama
function pickSpawnSpot(team, forPlayer, includePlayer) {
  var spots = mapSpawns[team];
  if (duelMap() || !spots || spots.length < 2) return teamSpawnSpot(team, 0);
  var last = forPlayer ? lastSpawnIdx[team] : -1;
  var order = [], i;
  for (i = 0; i < spots.length; i++) if (i !== last) order.push(i);
  for (i = order.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1)), tmp = order[i];
    order[i] = order[j]; order[j] = tmp;
  }
  for (i = 0; i < order.length; i++) {
    if (!spawnSpotBlocked(team, spots[order[i]], includePlayer)) {
      if (forPlayer) lastSpawnIdx[team] = order[i];
      return spots[order[i]];
    }
  }
  var fallback = order.length ? order[0] : 0;
  if (forPlayer) lastSpawnIdx[team] = fallback;
  return spots[fallback];
}
function respawn() {
  if (watching) { watchSit(); return; }              // izleyici doğmaz: game/match/sides.js
  var sp = spawnForce || pickSpawnSpot(player.team, true, false), casual = casualOn() && round.on;
  player.x = sp.x; player.y = 0; player.z = sp.z; stepEase = 0;
  player.vx = player.vy = player.vz = 0;
  player.yaw = sp.yaw || 0; player.pitch = 0;
  clearRecoil();
  player.crouch = 0;
  player.hp = 100;
  if (casual) casualKit();                         // silah, zırh ve bombalar para sistemine göre: game/match/rounds.js
  else {
    player.armor = 100; player.helmet = true;
    nades.smoke = 1; nades.flash = 2; nades.he = 1;
    loadout.rifle = freePick.rifle; loadout.pistol = freePick.pistol;      // bıraktığın silah geri gelir
    // doğuşta tüm silahların şarjörü ve yedeği dolu
    for (var rwi = 0; rwi < WEAPONS.length; rwi++) {
      ammo[rwi] = WEAPONS[rwi].magSize;
      reserve[rwi] = WEAPONS[rwi].reserveMax;
    }
  }
  updateHudNades();
  reloading = false; uncocked = {};
  triggerHeavyQueued = false;
  player.protectUntil = duelMap() || casual ? 0 : performance.now() / 1000 + SPAWN_PROTECT;
  if (typeof deathT !== 'undefined') deathT = 0;
  if (typeof deathEl !== 'undefined' && deathEl) deathEl.style.display = 'none';
  if (typeof cancelSniperBolt === 'function') cancelSniperBolt();
  if (typeof scopeLevel !== 'undefined') {
    scopeLevel = 0;
    if (typeof applyScope === 'function') applyScope();
  }
  var pickW = casual ? bestGun() : spawnClass === 'pistol' ? effectivePistol() : effectiveRifle();
  if (typeof switchWeapon === 'function') switchWeapon(pickW, true, true);
  deathClear(); deathReady();                      // yerdeki gövden kalkar: death-view.js
  if (typeof updateHudHealth === 'function') updateHudHealth();
  if (typeof updateTeamHud === 'function') updateTeamHud();
}
