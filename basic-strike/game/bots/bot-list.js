/* BASIC-STRIKE · Botlar: liste ve doğuş
   Bot isimleri, botları oluşturma, temizleme ve yeniden doğurma. */
'use strict';

var targets = [];
var botIdSeq = 1;

var BOT_NAMES = ['ATLAS', 'BORA', 'CENGİZ', 'DEMİR', 'EFE', 'FIRTINA', 'GÖKÇE', 'HAN', 'KARTAL', 'MERT',
  'POYRAZ', 'SAVAŞ', 'TUNÇ', 'UĞUR', 'VOLKAN', 'YİĞİT', 'ZEYNEP', 'ŞAHİN', 'DENİZ', 'ALP'];
var botNameSeq = 0;

function clearBots() {
  for (var i = 0; i < targets.length; i++) disposeSoldier(targets[i]);
  targets.length = 0;
}

function routeJitter(base, idx, n) {
  var jx = 0, jz = 0;
  if (idx >= n) { jx = (Math.random() * 2 - 1) * 2.2; jz = (Math.random() * 2 - 1) * 2.2; }
  var out = [];
  for (var i = 0; i < base.length; i++) {
    var x = base[i][0], z = base[i][1];
    if (jx || jz) {
      var nx = x + jx, nz = z + jz;
      if (walkable(Math.floor(nx), Math.floor(nz)) && npcClear(nx, nz, 0.4)) { x = nx; z = nz; }
    }
    out.push([x, z]);
  }
  return out;
}

function spawnBotsForMatch() {
  clearBots();
  if (!currentMap) return;
  var teams = ['blue', 'red'];
  for (var ti = 0; ti < 2; ti++) {
    var team = teams[ti];
    var count = team === 'blue' ? matchBots.blue : matchBots.red;
    var spots = mapSpawns[team];
    if (!spots || !spots.length) { mapSpawns[team] = makeSpawnList(currentMap.spawns[team], 15); spots = mapSpawns[team]; }
    var startIdx = team === player.team ? 1 : 0;
    var routes = currentMap.routes[team];
    for (var i = 0; i < count; i++) {
      var spot = spots[Math.min(spots.length - 1, startIdx + i)] || spots[0];
      var route = routeJitter(routes[i % routes.length], i, routes.length);
      var path = [[spot.x, spot.z]].concat(route);
      var bot = makeNPC(path, 1.35 + Math.random() * 0.55, team);
      bot.spawnPos = { x: spot.x, z: spot.z };
      bot.spawnYaw = spot.yaw;
      bot.protectUntil = duelMap() ? 0 : performance.now() / 1000 + SPAWN_PROTECT;
      bot.wp = 1;
    }
  }
  rebuildHittables();
}

function reviveBotAtSpawn(t, nowS) {
  var sp = t.spawnPos || t.home || { x: 0, z: 0 };
  t.state = 'alive'; t.dead = false; t.fallT = 0;
  t.hp = t.maxHp; t.armor = t.maxArmor;
  t.group.visible = true;
  t.group.position.set(sp.x, 0, sp.z);
  t.group.rotation.set(0, t.spawnYaw !== undefined ? t.spawnYaw : 0, 0);
  if (t.rag) endRagdoll(t);
  setAvatarGunVisible(t, true);
  t.crouchAmt = 0; t.reloadAmt = 0; t.netReload = 0;
  t.switchT = 1; t.meleeT = 0; t.meleeHeavy = false; t.throwT = 0;
  t.protectUntil = duelMap() ? 0 : nowS + SPAWN_PROTECT;
  t.target = null; t.burstLeft = 0; t.nextShot = nowS + 1.2;
  t.recoil = 0; t.flashT = 0; t.aimPitch = 0; t.stuckT = 0;
  t.lastSeenT = 0; t.retreatT = 0; t.stunT = 0; t.scanA = 0; t.moveSpread = 0; t.strafeT = 0;
  t.huntX = null; t.huntZ = null; t.huntT = 0;
  if (t.flash) t.flash.visible = false;
  t.wp = 1; t.dwell = 0.4 + Math.random() * t.dwellTime;
  drawBotBar(t);
}
