/* BASIC-STRIKE · Düello (1v1) turları
   1v1 haritaları: tur başı beklemesi, tur sonu ve doğuşların yer değiştirmesi. */
'use strict';

var DUEL_WAIT = 2;                 // her turun başında yerinde bekleme (sn)
var DUEL_ROUND_DELAY = 2.6;
var duelSwap = 0, duelRound = 1, duelRoundOver = false, duelEndT = 0, preDuelBots = null;
var duelHold = 0, duelTock = 0;    // tur başı beklemesinden kalan süre, son çalınan saniye sesi

function duelMap() { return !!(currentMap && currentMap.duel); }
// tur başı beklemesi: yürünmez, ateş edilmez, etrafa bakılır
function duelFrozen() { return duelHold > 0 && duelMap() && startedOnce && !matchEnded; }
function duelHoldStart() {
  duelHold = DUEL_WAIT; duelTock = 0;
  roundBanner(txt('TUR {0}', duelRound), txt('Hazırlan'), '', DUEL_WAIT);
}
function duelTick(dt) {
  if (!duelMap() || !startedOnce || matchEnded || paused) return;
  if (duelHold > 0 && !loadOpen) {
    duelHold = Math.max(0, duelHold - dt);
    if (!duelHold) playRoundGo();
    else if (Math.ceil(duelHold) !== duelTock) { duelTock = Math.ceil(duelHold); playRoundTock(); }
  }
  if (duelRoundOver && mpRole !== 'guest') {
    duelEndT -= dt;
    if (duelEndT <= 0) duelRestartRound();
  }
}
function duelBaseDef(team) {
  if (!currentMap) return { x: 0, z: 0, yaw: 0, name: 'Spawn' };
  var base = team;
  if (duelMap() && duelSwap) base = (team === 'blue' ? 'red' : 'blue');
  return currentMap.spawns[base] || currentMap.spawns[team];
}

// tur değişirken yolda olan mesaj: bomba bir önceki turda atılmış
function mpRoundNo() { return casualMode() ? round.id : duelRound; }
function mpOldRound(m) { return (duelMap() || casualMode()) && typeof m.rd === 'number' && m.rd !== mpRoundNo(); }

function duelNoteDeath() {
  if (!duelMap() || !startedOnce || matchEnded) return;
  if (duelRoundOver) return;
  duelRoundOver = true;
  duelEndT = DUEL_ROUND_DELAY;
}
function duelCountdownText() {
  return txt('Tur {0} bitti · yeni tur {1} sn · doğuşlar değişecek', duelRound, Math.max(1, Math.ceil(duelEndT)));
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
  duelHoldStart();
  updateHudHealth();
  syncLobbyUI();
  chatAddSystem(txt('Tur {0} · doğuşlar yer değiştirdi', duelRound));
}
