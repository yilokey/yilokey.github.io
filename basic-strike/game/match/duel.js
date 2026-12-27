/* BASIC-STRIKE · Düello (1v1) turları
   Banana 1v1: tur sonu ve doğuşların yer değiştirmesi. */
'use strict';

var DUEL_ROUND_DELAY = 2.6;
var duelSwap = 0, duelRound = 1, duelRoundOver = false, duelEndT = 0, preDuelBots = null;

function duelMap() { return !!(currentMap && currentMap.duel); }
function duelBaseDef(team) {
  if (!currentMap) return { x: 0, z: 0, yaw: 0, name: 'Spawn' };
  var base = team;
  if (duelMap() && duelSwap) base = (team === 'blue' ? 'red' : 'blue');
  return currentMap.spawns[base] || currentMap.spawns[team];
}

// tur değişirken yolda olan mesaj: bomba bir önceki turda atılmış
function mpOldRound(m) { return duelMap() && typeof m.rd === 'number' && m.rd !== duelRound; }

function duelNoteDeath() {
  if (!duelMap() || !startedOnce || matchEnded) return;
  if (duelRoundOver) return;
  duelRoundOver = true;
  duelEndT = DUEL_ROUND_DELAY;
}
function duelCountdownText() {
  return 'Tur ' + duelRound + ' bitti · yeni tur ' + Math.max(1, Math.ceil(duelEndT)) + ' sn · doğuşlar değişecek';
}
function duelRestartRound() {
  if (!duelMap() || matchEnded || duelRoundOver === false) return;
  duelRound++;
  duelSwap = duelSwap ? 0 : 1;
  duelRoundOver = false;
  duelEndT = 0;
  clearEffects();                         // önceki turdan kalan bomba, sis, iz kalmasın
  rebuildMapSpawns();
  if (!mpRole) {
    var prev = targets.map(function (t) { return { team: t.team, name: t.name, k: t.kills, d: t.deaths, a: t.assists }; });
    spawnBotsForMatch();
    for (var ti = 0; ti < targets.length; ti++) {
      var old = prev[ti];
      if (!old || old.team !== targets[ti].team) continue;
      targets[ti].name = old.name;
      targets[ti].kills = old.k; targets[ti].deaths = old.d; targets[ti].assists = old.a;
    }
  }
  if (mpRole === 'host' && mpConnected) {
    var now = performance.now();
    for (var id in mpGuests) {
      var g = mpGuests[id];
      g.hp = 100; g.ar = 100; g.dead = false; g.deadAt = 0; g.hpAt = 0;
      g.duelGraceUntil = now + 900;
      if (g.last) { g.last.hp = 100; g.last.ar = 100; }
    }
    mpRefreshAvatars();
    mpBroadcast({ t: 'duel', swap: duelSwap, round: duelRound });
  }
  respawn();
  updateHudHealth();
  syncLobbyUI();
  chatAddSystem('Tur ' + duelRound + ' · doğuşlar yer değiştirdi');
}
