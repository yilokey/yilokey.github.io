/* BASIC-STRIKE · Maç kuralları seçimi
   Zorluk, öldürme hedefi, süre ve bot sayısı düğmeleri. */
'use strict';

function clampBotCounts() {
  var mapDef = currentMap || MAP_DEFS[selectedMapId];
  if (mapDef && mapDef.duel) {
    if (mpRole === 'host' || mpRole === 'guest') { matchBots.blue = 0; matchBots.red = 0; }
    else {
      var oppD = matchTeam === 'blue' ? 'red' : 'blue';
      matchBots[matchTeam] = 0;
      matchBots[oppD] = 1;
    }
    return;
  }
  var mb = matchTeam === 'blue' ? 14 : 15;
  var mr = matchTeam === 'red' ? 14 : 15;
  matchBots.blue = Math.max(0, Math.min(mb, matchBots.blue | 0));
  matchBots.red = Math.max(0, Math.min(mr, matchBots.red | 0));
}

function syncRulesUI() {
  var diffBtns = document.querySelectorAll('#diffSeg .segbtn');
  for (var i = 0; i < diffBtns.length; i++)
    diffBtns[i].classList.toggle('active', diffBtns[i].getAttribute('data-diff') === botDifficulty);
  var limitBtns = document.querySelectorAll('#limitSeg .segbtn');
  for (var j = 0; j < limitBtns.length; j++)
    limitBtns[j].classList.toggle('active', parseInt(limitBtns[j].getAttribute('data-limit'), 10) === killLimit);
  var timeBtns = document.querySelectorAll('#timeSeg .segbtn');
  for (var k = 0; k < timeBtns.length; k++)
    timeBtns[k].classList.toggle('active', parseInt(timeBtns[k].getAttribute('data-time'), 10) === timeLimit);
}

// --- maç kuralları ---
function setDifficulty(v) {
  if (mpRole === 'guest') return false;
  if (!BOT_DIFF[v]) return false;
  botDifficulty = v;
  syncLobbyUI();
  persistSettings();
  mpBroadcastCfg();
  return true;
}
function setKillLimit(v) {
  if (mpRole === 'guest') return false;
  v = parseInt(v, 10);
  if (v !== 0 && v !== 15 && v !== 30 && v !== 50) return false;
  killLimit = v;
  if (startedOnce && !matchEnded) { matchScore.blue = 0; matchScore.red = 0; }
  syncLobbyUI();
  persistSettings();
  updateTeamScoreHud();
  mpBroadcastCfg();
  return true;
}
function setTimeLimit(v) {
  if (mpRole === 'guest') return false;
  v = parseInt(v, 10);
  if (v !== 0 && v !== 5 && v !== 10 && v !== 15) return false;
  timeLimit = v;
  if (startedOnce) matchTimeLeft = v * 60;
  syncLobbyUI();
  persistSettings();
  updateTeamScoreHud();
  mpBroadcastCfg();
  return true;
}

var diffBtns = document.querySelectorAll('#diffSeg .segbtn');
for (var dbI = 0; dbI < diffBtns.length; dbI++) {
  (function (btn) {
    btn.addEventListener('click', function () {
      initAudio();
      setDifficulty(btn.getAttribute('data-diff'));
      playTick(660, 0.03, 0.02);
    });
  })(diffBtns[dbI]);
}
var limitBtns = document.querySelectorAll('#limitSeg .segbtn');
for (var lbI = 0; lbI < limitBtns.length; lbI++) {
  (function (btn) {
    btn.addEventListener('click', function () {
      initAudio();
      setKillLimit(btn.getAttribute('data-limit'));
      playTick(640, 0.03, 0.02);
    });
  })(limitBtns[lbI]);
}
var timeBtns = document.querySelectorAll('#timeSeg .segbtn');
for (var tbI2 = 0; tbI2 < timeBtns.length; tbI2++) {
  (function (btn) {
    btn.addEventListener('click', function () {
      initAudio();
      setTimeLimit(btn.getAttribute('data-time'));
      playTick(640, 0.03, 0.02);
    });
  })(timeBtns[tbI2]);
}

// --- harita / takım / bot seçimi ---
function setBotCounts(team, n) {
  if (mpRole === 'guest') return false;
  if (team !== 'blue' && team !== 'red') return false;
  if ((currentMap && currentMap.duel) || (MAP_DEFS[selectedMapId] && MAP_DEFS[selectedMapId].duel)) {
    clampBotCounts();
    syncLobbyUI();
    return false;
  }
  n = Math.max(0, Math.min(team === matchTeam ? 14 : 15, n | 0));
  matchBots[team] = n;
  syncLobbyUI();
  persistSettings();
  if (startedOnce) { spawnBotsForMatch(); mpRefreshAvatars(); updateMapHud(); }
  mpBroadcastCfg();
  return true;
}

if (botsBlueEl) botsBlueEl.addEventListener('input', function () { setBotCounts('blue', parseInt(botsBlueEl.value, 10)); });
if (botsRedEl) botsRedEl.addEventListener('input', function () { setBotCounts('red', parseInt(botsRedEl.value, 10)); });
