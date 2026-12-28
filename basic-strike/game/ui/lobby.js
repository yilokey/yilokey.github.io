/* BASIC-STRIKE · Lobi
   Takım yuvaları, harita ve takım seçimi, maç özeti. */
'use strict';

var DIFF_TR = { easy: txt('Kolay'), normal: txt('Normal'), hard: txt('Zor') };

function mpLobbyPlayers() {
  var list = [];
  if (!mpRole) return list;
  if (mpRole === 'host') {
    list.push({ id: mpSelfId, name: userName || txt('SEN'), team: matchTeam, host: true, me: true, av: currentAvatarId() });
    for (var id in mpGuests) {
      var g = mpGuests[id];
      list.push({ id: id, name: g.name || txt('OYUNCU'), team: g.team || null, host: false, me: false, av: g.avatarId || '' });
    }
  } else if (mpRole === 'guest') {
    var cache = mpRosterCache || [];
    for (var i = 0; i < cache.length; i++) {
      var p = cache[i];
      list.push({ id: p.id, name: p.name || txt('OYUNCU'), team: p.team || null, host: !!p.host, me: p.id === mpSelfId, av: p.av || '' });
    }
    var mine = false;
    for (var j = 0; j < list.length; j++) {
      if (!list[j].me) continue;
      mine = true;
      if (mpAssignedTeam) list[j].team = mpAssignedTeam;
      if (!list[j].av) list[j].av = currentAvatarId();
    }
    if (!mine) list.push({ id: mpSelfId, name: userName || txt('SEN'), team: mpAssignedTeam || null, host: false, me: true, av: currentAvatarId() });
  }
  return list;
}
function lobbySlotRow(name, tag, sub, kind, avId) {
  var row = document.createElement('div');
  row.className = 'lslot' + (kind ? ' ' + kind : '');
  var av = document.createElement('div');
  av.className = 'slotav';
  var avDef = avatarById(avId);
  av.textContent = avDef ? avDef.glyph : name.charAt(0).toUpperCase();
  if (avDef) av.style.background = 'linear-gradient(150deg,' + avDef.color + ',#0d1319)';
  var body = document.createElement('div');
  var nm = document.createElement('div');
  nm.className = 'slotname';
  nm.textContent = name;
  var sb = document.createElement('div');
  sb.className = 'slotsub';
  sb.textContent = sub;
  body.appendChild(nm);
  body.appendChild(sb);
  var tg = document.createElement('span');
  tg.className = 'slottag';
  tg.textContent = tag;
  row.appendChild(av);
  row.appendChild(body);
  row.appendChild(tg);
  return row;
}
function renderLobbySlots(el, team, count, includeMe) {
  if (!el) return;
  while (el.firstChild) el.removeChild(el.firstChild);
  var rows = 0, MAX = 5;
  var mpList = mpLobbyPlayers();
  var teamPlayers = [];
  for (var p = 0; p < mpList.length; p++) {
    var pl = mpList[p];
    if (pl.team === team || (!pl.team && team === 'blue')) teamPlayers.push(pl);
  }
  for (var q = 0; q < teamPlayers.length && rows < MAX; q++) {
    var pp = teamPlayers[q];
    var isMe = !!pp.me;
    var tag = isMe ? txt('SEN') : (pp.host ? txt('ANA MAKİNE') : txt('OYUNCU'));
    var sub = pp.team
      ? ((pp.team === 'blue' ? txt('Mavi Takım') : txt('Kırmızı Takım')) + (isMe ? '' : txt(' · lobide')))
      : txt('Takım seçiyor');
    el.appendChild(lobbySlotRow(pp.name, tag, sub, isMe ? 'me' : 'player', pp.av));
    rows++;
  }
  if (includeMe && mpList.length === 0) {
    el.appendChild(lobbySlotRow(userName || txt('SEN'), txt('SEN'),
      team === 'blue' ? txt('Mavi Takım') : txt('Kırmızı Takım'), 'me', currentAvatarId()));
    rows++;
  }
  var off = team === 'blue' ? 0 : 10;
  var botRows = Math.max(0, Math.min(count, MAX - rows));
  for (var i = 0; i < botRows; i++) {
    el.appendChild(lobbySlotRow(BOT_NAMES[(off + i) % BOT_NAMES.length], 'BOT',
      txt('Yapay zekâ · {0}', (DIFF_TR[botDifficulty] || txt('Normal'))), 'bot'));
    rows++;
  }
  if (!rows) {
    var empty = lobbySlotRow(txt('BOŞ SLOT'), '—', txt('Davet bekleniyor'), 'empty');
    empty.querySelector('.slotav').textContent = '+';
    el.appendChild(empty);
    rows++;
  }
  var total = teamPlayers.length + count;
  if (total > rows) {
    var more = document.createElement('div');
    more.className = 'slotmore';
    more.textContent = txt('+{0} oyuncu daha', (total - rows));
    el.appendChild(more);
  }
}
function mpLobbyTeamCounts() {
  var list = mpLobbyPlayers(), b = 0, r = 0;
  for (var i = 0; i < list.length; i++) {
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
  if (lobbyGoalFactEl) lobbyGoalFactEl.textContent = casualOn() ? txt('{0} TUR', roundGoal) : killLimit > 0 ? killLimit : txt('SINIRSIZ');
  if (lobbyTimeFactEl) lobbyTimeFactEl.textContent = timeLimit > 0 && !casualOn() ? txt('{0} DK', timeLimit) : txt('SINIRSIZ');
  var totals = teamTotals(), bTot = totals.blue, rTot = totals.red;
  // sayılar burada yazılır: odaya biri girip çıkınca da bu fonksiyon çağrılır
  var duelUI = !!(currentMap && currentMap.duel);
  if (teamTotalsEl) {
    teamTotalsEl.textContent = duelUI
      ? txt('1v1 düello · {0}v{1} · sen {2} · doğuşlar turda değişir', bTot, rTot, (matchTeam === 'blue' ? txt('mavi') : txt('kırmızı')))
      : txt('Mavi {0}/15 · Kırmızı {1}/15 · sen {2}', bTot, rTot, (matchTeam === 'blue' ? txt('mavi') : txt('kırmızı')));
  }
  if (matchLineEl) matchLineEl.textContent = txt('{0} · {1} bot · {2}', (duelUI ? '1v1' : bTot + 'v' + rTot), (DIFF_TR[botDifficulty] || txt('Normal')), goalText());
  if (lobbyBlueCountEl) lobbyBlueCountEl.textContent = bTot + '/15';
  if (lobbyRedCountEl) lobbyRedCountEl.textContent = rTot + '/15';
  renderLobbySlots(lobbyBlueSlotsEl, 'blue', matchBots.blue, matchTeam === 'blue');
  renderLobbySlots(lobbyRedSlotsEl, 'red', matchBots.red, matchTeam === 'red');
  renderCareerUI();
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
    mapCards[m].style.display = !!MAP_DEFS[mcId].duel === duelUI ? '' : 'none';      // 1v1 modunda yalnız 1v1 haritaları, öbür modlarda kalanlar
  }
  var mapName = currentMap ? currentMap.name : 'Dust II Flat';
  var mapDesc = currentMap ? currentMap.desc : '';
  if (mapNoteEl) mapNoteEl.textContent = mapDesc;
  if (mapBadgeEl) mapBadgeEl.textContent = duelUI ? txt('1v1 DÜELLO') : (mapRestricted() ? 'AWP + DEAGLE' : '');
  if (playChipEl) playChipEl.textContent = duelUI ? txt('1v1 düello') : [casualOn() ? modeName() : '', mapRestricted() ? txt('Yalnız AWP ve Deagle') : ''].filter(Boolean).join(' · ');
  if (sumBlueEl) sumBlueEl.textContent = bTot;
  if (sumRedEl) sumRedEl.textContent = rTot;
  if (sumMapEl) sumMapEl.textContent = mapName;
  if (sumTeamEl) sumTeamEl.textContent = matchTeam === 'blue' ? txt('Mavi Takım') : txt('Kırmızı Takım');
  if (sumBotsEl) sumBotsEl.textContent = duelUI ? '1v1' : (bTot + 'v' + rTot);
  if (sumDiffEl) sumDiffEl.textContent = DIFF_TR[botDifficulty] || txt('Normal');
  if (sumGoalEl) sumGoalEl.textContent = casualOn() ? txt('{0} tur', roundGoal) : killLimit > 0 ? txt('{0} öldürme', killLimit) : txt('Sınırsız');
  if (sumTimeEl) sumTimeEl.textContent = timeLimit > 0 ? txt('{0} dakika', timeLimit) : txt('Sınırsız');
  if (briefMapEl) briefMapEl.textContent = mapName.toUpperCase();
  if (briefSubEl) briefSubEl.textContent = mapDesc;
  if (profileMetaEl) profileMetaEl.textContent = matchTeam === 'blue' ? txt('Mavi Takım') : txt('Kırmızı Takım');
  if (footHintEl) footHintEl.textContent = startedOnce && !matchEnded
    ? txt('Maç devam ediyor · {0} · {1}:{2}', mapName, matchScore.blue, matchScore.red)
    : (duelUI
      ? txt('Banana 1v1 · 2 oyuncu · turda doğuşlar yer değiştirir')
      : txt('Lobi hazır · {0} harita · LAN MP', Object.keys(MAP_DEFS).length));
  if (devChkEl) devChkEl.checked = devConsoleEnabled;
  if (godEl) godEl.checked = godMode;
  if (infEl) infEl.checked = infAmmo;
  syncRulesUI();
  syncWeaponCards();
  syncSpawnPick();
  syncProfileUI();
  syncLobbyStage();
  updateTeamScoreHud();
}

function setTeam(team) {
  if (team !== 'blue' && team !== 'red') return;
  if (mpRole === 'guest') {
    mpGuestChooseTeam(team);
    mpSetStatus(txt('Takım değişikliği ana makineye gönderildi…'));
    return;
  }
  if (startedOnce && !matchEnded && casualOn()) {       // casual: tur bitince geçersin
    round.nextTeam = team === player.team ? '' : team;
    chatAddSystem(round.nextTeam ? txt('Sonraki turda {0} takıma geçeceksin', (team === 'blue' ? txt('mavi') : txt('kırmızı'))) : txt('Takımında kalıyorsun'));
    return;
  }
  matchTeam = team;
  player.team = team;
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
  if (changed) loadMap(id);
  if (mpRole) { mpAvatars = {}; mpRemote = null; mpBotGhosts = {}; }
  clampBotCounts();
  syncLobbyUI();
  syncWeaponCards();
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
      playTick(600, 0.035, 0.03);
    });
  })(mapCards[mcI]);
}
for (var tbI = 0; tbI < teamBtns.length; tbI++) {
  (function (btn) {
    btn.addEventListener('click', function () {
      initAudio();
      setTeam(btn.getAttribute('data-team'));
      playTick(720, 0.04, 0.03);
    });
  })(teamBtns[tbI]);
}
