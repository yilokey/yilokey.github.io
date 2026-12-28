/* BASIC-STRIKE · Maç kuralları seçimi
   Oyun modu, zorluk, hedef, süre ve bot sayısı düğmeleri. */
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
  goalBtns.forEach(function (b) { b.classList.toggle('active', +b.getAttribute('data-goal') === roundGoal); });
  var crowd = mpRole === 'host' && Object.keys(mpGuests).length > 1;        // 1v1 iki kişilik
  modeBtns.forEach(function (b) {
    var id = b.getAttribute('data-mode');
    b.classList.toggle('sel', id === (duelMap() ? 'duel' : matchMode));
    b.disabled = (startedOnce && !matchEnded) || (id === 'duel' && crowd);     // mod maç sürerken değişmez
  });
  casualNoteEl.textContent = casualText();
  duelNoteEl.textContent = crowd ? txt('Odada en çok 2 kişi olmalı') : txt('Bire bir, her tur doğuşlar değişir');
  goalHintEl.textContent = txt('En çok {0} tur. {1} tur sonra taraflar değişir.', (roundGoal * 2 - 1), (roundGoal - 1));
  document.getElementById('dmRules').style.display = casualOn() ? 'none' : '';
  document.getElementById('casualRules').style.display = casualOn() ? '' : 'none';
}
// bu haritada casual ne demek
function casualText() {
  var c = casualMap(duelMap() ? MAP_DEFS[lastFreeMap] : currentMap);
  return !c ? '' : c.bomb ? txt('Turlu: bombayı kur ya da imha et') : txt('Turlu: karşı takımı bitiren kazanır');
}
function modeName() { return duelMap() ? txt('1v1 düello') : !casualOn() ? txt('Ölüm maçı') : bombOn() ? txt('Casual, bomba imha') : 'Casual'; }
// maçın hedefi tek satırda: 30 öldürme · 10 dk ya da ilk 8 tur
function goalText() {
  if (casualOn()) return txt('{0} tur kazanan', roundGoal);
  return (killLimit > 0 ? txt('{0} öldürme', killLimit) : txt('hedefsiz')) + ' · ' + (timeLimit > 0 ? txt('{0} dk', timeLimit) : txt('süresiz'));
}

// --- maç kuralları ---
var goalBtns = Array.prototype.slice.call(document.querySelectorAll('#goalSeg .segbtn')), modeBtns = Array.prototype.slice.call(document.querySelectorAll('.modebtn'));
var casualNoteEl = document.getElementById('casualNote'), duelNoteEl = document.getElementById('duelNote'), goalHintEl = document.getElementById('goalHint');
// 1v1 ayrı bir ayar değil: 1v1 haritası seçiliyse oyun 1v1'dir. Mod düğmesi uygun haritaya geçer
function duelMaps() { return Object.keys(MAP_DEFS).filter(function (id) { return MAP_DEFS[id].duel; }); }
function setMatchMode(v) {
  if (mpRole === 'guest' || (v !== 'dm' && v !== 'casual' && v !== 'duel') || (startedOnce && !matchEnded)) return false;
  if (v === 'duel') return duelMap() || selectMap(duelMaps()[0]);
  matchMode = v;
  if (duelMap()) return selectMap(lastFreeMap);
  syncLobbyUI();
  persistSettings();
  mpBroadcastCfg();
  return true;
}
function setRoundGoal(v) {
  v = parseInt(v, 10);
  if (mpRole === 'guest' || ROUND_GOALS.indexOf(v) < 0 || (startedOnce && !matchEnded && casualOn())) return false;
  roundGoal = v;
  syncLobbyUI();
  persistSettings();
  mpBroadcastCfg();
  return true;
}
modeBtns.forEach(function (b) { b.addEventListener('click', function () { initAudio(); setMatchMode(b.getAttribute('data-mode')); playTick(660, 0.03, 0.02); }); });
goalBtns.forEach(function (b) { b.addEventListener('click', function () { initAudio(); setRoundGoal(b.getAttribute('data-goal')); playTick(640, 0.03, 0.02); }); });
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
  if (startedOnce && !matchEnded && !casualOn()) { matchScore.blue = 0; matchScore.red = 0; }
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
  if (startedOnce && casualOn()) round.rebots = true;               // casual: yeni turda uygulanır
  else if (startedOnce) { spawnBotsForMatch(); mpRefreshAvatars(); updateMapHud(); }
  mpBroadcastCfg();
  return true;
}

if (botsBlueEl) botsBlueEl.addEventListener('input', function () { setBotCounts('blue', parseInt(botsBlueEl.value, 10)); });
if (botsRedEl) botsRedEl.addEventListener('input', function () { setBotCounts('red', parseInt(botsRedEl.value, 10)); });
