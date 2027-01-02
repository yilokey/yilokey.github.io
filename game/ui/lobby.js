/* BASIC-STRIKE · Lobi
   Harita ve takım seçimi, maç özeti. */
'use strict';

var DIFF_TR = { easy: txt('Kolay'), normal: txt('Normal'), hard: txt('Zor') };

function mpLobbyPlayers() {
  var list = [];
  if (!mpRole) return list;
  if (mpRole === 'host') {
    list.push({ id: mpSelfId, name: userName || txt('SEN'), team: matchTeam, watch: watching, host: true, me: true, av: currentAvatarId() });
    for (var id in mpGuests) {
      var g = mpGuests[id];
      list.push({ id: id, name: g.name || txt('OYUNCU'), team: g.team || null, watch: !!g.watch, host: false, me: false, av: g.avatarId || '' });
    }
  } else if (mpRole === 'guest') {
    var cache = mpRosterCache || [];
    for (var i = 0; i < cache.length; i++) {
      var p = cache[i];
      list.push({ id: p.id, name: p.name || txt('OYUNCU'), team: p.team || null, watch: !!p.watch, host: !!p.host, me: p.id === mpSelfId, av: p.av || '' });
    }
    var mine = false;
    for (var j = 0; j < list.length; j++) {
      if (!list[j].me) continue;
      mine = true;
      if (mpAssignedTeam && !list[j].watch) list[j].team = mpAssignedTeam;
      if (!list[j].av) list[j].av = currentAvatarId();
    }
    if (!mine) list.push({ id: mpSelfId, name: userName || txt('SEN'), team: mpAssignedTeam || null, host: false, me: true, av: currentAvatarId() });
  }
  return list;
}
function mpLobbyTeamCounts() {
  var list = mpLobbyPlayers(), b = 0, r = 0;
  for (var i = 0; i < list.length; i++) {
    if (list[i].watch) continue;
    if (list[i].team === 'red') r++; else b++;
  }
  return { blue: b, red: r, any: list.length > 0 };
}
// iki takımda botlarla birlikte kaç kişi var
function teamTotals() {
  var mc = mpLobbyTeamCounts();
  return { blue: matchBots.blue + (mc.any ? mc.blue : (matchTeam === 'blue' ? 1 : 0)),
    red: matchBots.red + (mc.any ? mc.red : (matchTeam === 'red' ? 1 : 0)) };
}
function syncLobbyStage() {
  var def = currentMap || MAP_DEFS[selectedMapId];
  var mapId = selectedMapId;
  var heroSrc = 'previews/' + mapId + '_hero.jpg';
  var cardSrc = 'previews/' + mapId + '.jpg';
  if (bgArtEl && bgArtEl.getAttribute('src') !== heroSrc) bgArtEl.setAttribute('src', heroSrc);
  if (sideMapArtEl && sideMapArtEl.getAttribute('src') !== cardSrc) sideMapArtEl.setAttribute('src', cardSrc);
  if (lobbyMapNameEl) lobbyMapNameEl.textContent = def ? def.name.toUpperCase() : txt('HARİTA SEÇ');
  if (lobbyMapDescEl) lobbyMapDescEl.textContent = def ? def.desc : '';
  if (lobbyTeamFactEl) lobbyTeamFactEl.textContent = matchTeam === 'blue' ? txt('MAVİ') : txt('KIRMIZI');
  if (lobbyGoalFactEl) lobbyGoalFactEl.textContent = casualMode() ? txt('{0} TUR', roundGoal) : killLimit > 0 ? killLimit : txt('SINIRSIZ');
  if (lobbyTimeFactEl) lobbyTimeFactEl.textContent = timeLimit > 0 && !casualMode() ? txt('{0} DK', timeLimit) : txt('SINIRSIZ');
  var totals = teamTotals(), bTot = totals.blue, rTot = totals.red;
  // sayılar burada yazılır: odaya biri girip çıkınca da bu fonksiyon çağrılır
  var duelUI = !!(currentMap && currentMap.duel);
  if (teamTotalsEl) teamTotalsEl.textContent = bTot + 'v' + rTot;
  // odada değilken karşı takım boşsa uyarır
  var alone = !mpRole && !duelUI && !(matchTeam === 'blue' ? rTot : bTot);
  if (matchLineEl) matchLineEl.textContent = alone ? txt('Rakip yok') + ' · ' + goalText() : txt('{0} · {1} bot · {2}', (duelUI ? '1v1' : bTot + 'v' + rTot), (DIFF_TR[botDifficulty] || txt('Normal')), goalText());
  document.getElementById('aloneNote').classList.toggle('on', alone);
  renderCareerUI();
}
document.getElementById('addBots').addEventListener('click', function () {
  initAudio();
  setBotCounts(matchTeam, Math.max(4, matchBots[matchTeam]));
  setBotCounts(otherTeam(matchTeam), 5);
});
// casual'da bombalı haritaların kartındaki işaret
var BOMB_MARK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 5h12v9H2zM4 7v3h4V7zM10 7h2v2h-2zM10 10.5h2v2h-2zM4 11.5h4v1H4zM5 2h1.4v2.4H5zM9 1h1.4v3.4H9z" fill="currentColor" fill-rule="evenodd"/></svg>';
function markBomb(card, on) {
  var el = card.querySelector('.mbomb');
  if (on && !el) { el = document.createElement('span'); el.className = 'mbomb'; el.innerHTML = BOMB_MARK; el.appendChild(document.createTextNode(txt('Bomba'))); card.appendChild(el); }
  if (el) el.style.display = on ? '' : 'none';
}
function syncLobbyUI() {
  clampBotCounts();
  var duelUI = !!(currentMap && currentMap.duel);
  if (botsBlueEl) {
    botsBlueEl.max = matchTeam === 'blue' ? 14 : 15;
    botsBlueEl.value = matchBots.blue;
    botsBlueEl.disabled = duelUI;
    botsBlueEl.title = duelUI ? txt('Banana 1v1 her zaman bire bir oynanır') : '';
  }
  if (botsRedEl) {
    botsRedEl.max = matchTeam === 'red' ? 14 : 15;
    botsRedEl.value = matchBots.red;
    botsRedEl.disabled = duelUI;
    botsRedEl.title = duelUI ? txt('Banana 1v1 her zaman bire bir oynanır') : '';
  }
  if (botsBlueValEl) botsBlueValEl.textContent = matchBots.blue;
  if (botsRedValEl) botsRedValEl.textContent = matchBots.red;
  var totals = teamTotals(), bTot = totals.blue, rTot = totals.red;
  for (var i = 0; i < teamBtns.length; i++)
    teamBtns[i].classList.toggle('sel', teamBtns[i].getAttribute('data-team') === matchTeam);
  for (var m = 0; m < mapCards.length; m++) {
    var mcId = mapCards[m].getAttribute('data-map');
    mapCards[m].classList.toggle('sel', mcId === selectedMapId);
    markBomb(mapCards[m], !duelUI && matchMode === 'casual' && !!(casualMap(MAP_DEFS[mcId]) || {}).bomb);
    mapCards[m].style.display = !!MAP_DEFS[mcId].duel === duelUI ? '' : 'none';      // 1v1 modunda yalnız 1v1 haritaları, öbür modlarda kalanlar
  }
  var mapName = currentMap ? currentMap.name : 'Kervan';
  var mapDesc = currentMap ? currentMap.desc : '';
  if (mapNoteEl) mapNoteEl.textContent = mapDesc;
  if (mapBadgeEl) mapBadgeEl.textContent = duelUI ? txt('1v1 DÜELLO') : (mapRestricted() ? 'AWP + DEAGLE' : '');
  if (playChipEl) playChipEl.textContent = mapRestricted() ? txt('Yalnız AWP ve Deagle') : '';
  if (sumBlueEl) sumBlueEl.textContent = bTot;
  if (sumRedEl) sumRedEl.textContent = rTot;
  if (sumMapEl) sumMapEl.textContent = mapName;
  if (sumTeamEl) sumTeamEl.textContent = matchTeam === 'blue' ? txt('Mavi Takım') : txt('Kırmızı Takım');
  if (sumBotsEl) sumBotsEl.textContent = duelUI ? '1v1' : (bTot + 'v' + rTot);
  if (sumDiffEl) sumDiffEl.textContent = DIFF_TR[botDifficulty] || txt('Normal');
  if (sumGoalEl) sumGoalEl.textContent = casualMode() ? txt('{0} tur', roundGoal) : killLimit > 0 ? txt('{0} öldürme', killLimit) : txt('Sınırsız');
  if (sumTimeEl) sumTimeEl.textContent = timeLimit > 0 ? txt('{0} dakika', timeLimit) : txt('Sınırsız');
  if (briefMapEl) briefMapEl.textContent = mapName.toUpperCase();
  if (briefSubEl) briefSubEl.textContent = mapDesc;
  if (footHintEl) footHintEl.textContent = startedOnce && !matchEnded
    ? txt('Maç devam ediyor · {0} · {1}:{2}', mapName, matchScore.blue, matchScore.red)
    : (duelUI
      ? txt('Banana 1v1 · 2 oyuncu · turda doğuşlar yer değiştirir')
      : txt('Lobi hazır · {0} harita · LAN MP', Object.keys(MAP_DEFS).length));
  if (devChkEl) devChkEl.checked = devConsoleEnabled;
  if (godEl) godEl.checked = godMode;
  if (infEl) infEl.checked = infAmmo;
  syncRulesUI();
  syncSpawnPick();
  syncProfileUI();
  syncLobbyStage();
  mpSyncRoomView();
  updateTeamScoreHud();
}

function setTeam(team) {
  if (team !== 'blue' && team !== 'red') return;
  if (mpRole === 'guest') {
    mpGuestChooseTeam(team);
    mpSetStatus(txt('Takım değişikliği lobi sahibine gönderildi…'));
    return;
  }
  if (matchOn()) { chooseSide(team); return; }          // maç sürerken: game/match/sides.js
  var n = teamTotals();
  if (team !== matchTeam && !startedOnce && !mpRole && n.blue === n.red) matchBots = { blue: matchBots.red, red: matchBots.blue };      // takımlar eşitti, eşit kalsın
  matchTeam = team;
  player.team = team;
  invShow.team = '';                                   // envanter açıksa seçtiğin takımın ajanı görünsün
  clampBotCounts();
  if (startedOnce) {
    spawnBotsForMatch();
    mpRefreshAvatars();
    respawn();
  } else {
    var sp = teamSpawnSpot(team, 0);
    player.x = sp.x; player.y = 0; player.z = sp.z;
    player.yaw = sp.yaw || 0; player.pitch = 0;
  }
  syncLobbyUI();
  updateTeamHud();
  updateMapHud();
  persistSettings();
  mpBroadcastCfg();
  mpBroadcastRoster();
}
function selectMap(id, restart) {
  if (mpRole === 'guest') return false;
  if (!MAP_DEFS[id]) return false;
  var wasDuel = !!(currentMap && currentMap.duel);
  var willDuel = !!MAP_DEFS[id].duel;
  if (willDuel && mpRole === 'host' && Object.keys(mpGuests).length > 1) {
    mpSetStatus(txt('Banana 1v1 iki kişilik: önce fazla oyuncuları lobiden çıkar.'), true);
    return false;
  }
  if (!willDuel) lastFreeMap = id;
  if (willDuel && !wasDuel) preDuelBots = { blue: matchBots.blue, red: matchBots.red };
  if (!willDuel && wasDuel && preDuelBots) {
    matchBots.blue = preDuelBots.blue; matchBots.red = preDuelBots.red; preDuelBots = null;
  }
  var changed = id !== currentMapId || !currentMap;
  if (round.on) casualStop();
  selectedMapId = id;
  if (changed) { loadMap(id); if (startedOnce) chatNewMatch(); }
  if (startedOnce && !matchEnded && casualMode() && !warmSkip) warmBegin();
  if (mpRole) { mpAvatars = {}; mpRemote = null; mpBotGhosts = {}; }
  clampBotCounts();
  syncLobbyUI();
  if (startedOnce) {
    clearBots();
    if (typeof clearEffects === 'function') clearEffects();
    spawnBotsForMatch();
    mpRefreshAvatars();
    respawn();
    updateMapHud();
    if (changed && !matchEnded) {
      mpHostNewMap();
      showMatchLoad(false);
      if (willDuel) duelHoldStart();
    }
    if (casualOn() && !matchEnded) { mpBroadcastCfg(); casualBegin(); }          // konuk önce haritayı, sonra turu alsın
  }
  persistSettings();
  updateHudAmmo();
  mpBroadcastCfg();
  return true;
}

for (var mcI = 0; mcI < mapCards.length; mcI++) {
  (function (btn) {
    btn.addEventListener('click', function () {
      initAudio();
      askMap(btn.getAttribute('data-map'));              // maç sürüyorsa önce sorar: sure-dialog.js
    });
  })(mapCards[mcI]);
}
for (var tbI = 0; tbI < teamBtns.length; tbI++) {
  (function (btn) {
    btn.addEventListener('click', function () {
      initAudio();
      setTeam(btn.getAttribute('data-team'));
    });
  })(teamBtns[tbI]);
}
