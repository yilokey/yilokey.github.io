/* BASIC-STRIKE · Menü
   Sekmeler, maç başlatma, duraklatma ve lobiye dönme. */
'use strict';

// --- sekmeler ---
function setMenuTab(name) {
  if (name === 'controls' || name === 'dev') { setSettingsPart(name); name = 'settings'; }      // Ayarlar'ın bölümleri
  var found = false;
  for (var i = 0; i < tabPanes.length; i++) {
    var on = tabPanes[i].getAttribute('data-pane') === name;
    tabPanes[i].classList.toggle('active', on);
    if (on) { found = true; tabPanes[i].scrollTop = 0; }
  }
  if (!found) return;
  selectedMenuTab = name;
  document.getElementById('card').setAttribute('data-view', name);        // css: OYNA'da maç özeti gizli, ayarlar zaten ekranda
  for (var j = 0; j < navBtns.length; j++)
    navBtns[j].classList.toggle('active', navBtns[j].getAttribute('data-tab') === name);
}

for (var nbI = 0; nbI < navBtns.length; nbI++) {
  (function (btn) {
    btn.addEventListener('click', function () {
      initAudio();
      setMenuTab(btn.getAttribute('data-tab'));
    });
  })(navBtns[nbI]);
}
if (matchLineEl) matchLineEl.addEventListener('click', function () { setMenuTab('play'); });
setMenuTab('play');

// --- oyun başlat / devam / lobi ---
function startMatch() {
  // Konuk, ana makinenin başlattığı maça her koşulda girebilsin (yerel yükleme kapısı atlanır)
  var guestBoot = mpRole === 'guest' && (mpAllowGuestStart || mpStarted);
  if (!guestBoot && !requireProfile()) return false;
  if (mpRole === 'guest' && !mpAllowGuestStart) {
    if (!mpStarted) {
      mpSendHost({ t: 'play' });
      mpSetStatus(txt('Lobi sahibi maçı başlatınca otomatik olarak gireceksin.'), true);
      return false;
    }
    mpSendHost({ t: 'play' });        // ana makineden taze başlatma durumu iste
  }
  initAudio(); applySettings();
  hideScoreboard();
  if (round.on) casualStop();
  clearGuns();
  if (!currentMap || (mpRole && currentMapId !== selectedMapId)) loadMap(selectedMapId);
  chatNewMatch();
  if (currentMap && currentMap.duel) {
    duelSwap = 0; duelRound = 1; duelRoundOver = false; duelEndT = 0;
    rebuildMapSpawns();
    duelHoldStart();
  }
  if (casualMode() && (mpRole === 'guest' ? warmNet : !warmSkip)) warmBegin();      // game/match/warmup.js
  startedOnce = true;
  matchEnded = false;
  matchScore = { blue: 0, red: 0 };
  matchClock = 0;
  matchTimeLeft = timeLimit * 60;
  clearKillFeed();
  if (!mpRole) clearBots();
  if (typeof clearEffects === 'function') clearEffects();
  warmPending = true;
  stats.kills = 0; stats.headshots = 0; stats.deaths = 0; stats.assists = 0; stats.mvp = stats.k0 = 0; mvpNet = {};
  assistLedger = {};
  clampBotCounts();
  player.team = matchTeam;
  var given = recommendedLoadout(player.team);   // haritaya ve takıma göre hazır silahlar
  freePick.rifle = given.rifle; freePick.pistol = given.pistol;
  spawnClass = 'rifle';
  if (mpRole) mpSpawnNetEntities(); else spawnBotsForMatch();
  respawn();
  updateHudHealth(); updateMapHud(); updateHudAmmo();
  updateTeamScoreHud();
  updateMatchHudVisibility();
  // ana makine maçı her durumda "başladı" işaretler: henüz hello göndermemiş / sonradan
  // kodla katılan konuklar da otomatik takım + start paketi alsın
  if (mpRole === 'host') mpHostStartAll();
  if (casualOn() && mpRole !== 'guest') casualBegin();      // game/match/rounds.js
  if (mpRole === 'guest') mpMatchEntered = true;
  resumeGame();
  showMatchLoad(!warm.on);              // kapanınca silah seçme menüsü açılır; ısınma varsa ilk turda açılacak
  return true;
}
function resumeGame() {
  if (!startedOnce) { startMatch(); return; }
  if (matchEnded) return;
  dcClose(true);
  initAudio(); applySettings();
  lobbyChatInputEl.blur();                // lobide yazarken maç başladıysa tuşlar oyuna geçsin
  overlayEl.style.display = 'none';
  overlayMode = 'playing';
  menuOpen = false;
  paused = false;
  dragging = false;
  dragFallback = false;
  updateMatchHudVisibility();
  syncLobbyUI();
  requestLock();
  setTimeout(function () {
    if (!locked && !dragFallback) enableDragFallback();
  }, 900);
}
function toLobby() {
  sureClose();
  if (round.on) casualStop();
  clearGuns();
  startedOnce = false;
  chatNewMatch();
  matchEnded = false;
  matchScore = { blue: 0, red: 0 };
  matchClock = 0;
  matchTimeLeft = timeLimit * 60;
  clearKillFeed();
  dragFallback = false;
  clearBots();
  if (typeof clearEffects === 'function') clearEffects();
  if (mpRole) {
    mpAvatars = {}; mpRemote = null; mpBotGhosts = {};
    for (var gidL in mpGuests) mpGuests[gidL].avatar = null;
    if (mpRole === 'host') mpHostLobbyAll();
    mpStarted = false;
  }
  watchOver();
  mpMatchEntered = false;
  paused = true;
  menuOpen = false;
  triggerHeld = false; triggerQueued = false;
  for (var kk in keys) keys[kk] = false;
  respawn();
  updateMapHud();
  showOverlay('lobby');
  persistSettings();
}
function showOverlay(mode) {
  dcClose(true);
  closeChat(false, true);
  closeBuyMenu(true); closeSideMenu(true);
  setLockWait(false);
  overlayMode = mode;
  menuOpen = mode === 'pause' && startedOnce && !matchEnded;
  paused = !menuOpen;
  hideScoreboard();
  triggerHeld = false; triggerQueued = false;
  for (var kk2 in keys) keys[kk2] = false;
  overlayEl.className = 'mode-' + mode;
  overlayEl.style.display = 'flex';
  freeLock();
  if (mode === 'lobby' || mode === 'pause') setMenuTab('play');
  syncLobbyUI();
  syncSettingLabels();
  updateMatchHudVisibility();
  var pmEl = document.getElementById('pausemap');
  if (pmEl) pmEl.textContent = currentMap ? currentMap.name : '';
  applySettings();
}

function updateDevState() {
  if (!devStateEl) return;
  var aliveB = 0, aliveR = 0;
  for (var di = 0; di < targets.length; di++) {
    if (targets[di].state === 'alive') {
      if (targets[di].team === 'blue') aliveB++; else aliveR++;
    }
  }
  var state = overlayMode === 'end' ? txt('Maç sonu') : (startedOnce ? (paused ? txt('Duraklatıldı') : txt('Maçta')) : txt('Lobi'));
  devStateEl.textContent = txt('Harita: {0}\nTakım: {1}\nSilah: {2}\nDurum: {3}\nSkor: {4} : {5} · {6}\nMod: {7}\nCanlı bot: {8} mavi / {9} kırmızı\nKonsol: {10} · FPS: {11}', (currentMap ? currentMap.name : '-'), (player.team === 'blue' ? txt('Mavi') : txt('Kırmızı')), currentWeapon().name, state, matchScore.blue, matchScore.red, goalText(), modeName(), aliveB, aliveR, (devConsoleEnabled ? txt('etkin') : txt('kapalı')), (typeof fpsVal === 'number' ? fpsVal.toFixed(0) : '-'));
  if (devStateLabelEl) devStateLabelEl.textContent = state.toUpperCase();
}
function beginPlay() { if (!startedOnce) startMatch(); else resumeGame(); }
function openMenu() {
  if (consoleOpen) return;
  if (overlayEl.style.display === 'flex') return;
  showOverlay(startedOnce ? 'pause' : 'lobby');
}
// Esc ile açılan menü yine Esc ile kapanır, oyuna dönülür. Lobide ve maç sonunda kapatacak bir şey yoktur
function closeMenu() {
  if (overlayMode !== 'pause' || overlayEl.style.display !== 'flex' || !startedOnce || matchEnded) return;
  if (nameScreenEl.classList.contains('on')) return;
  if (performance.now() - lockLost < 150) return;        // menüyü açan basışın kendisi: bazı tarayıcılar tuşu sayfaya da verir
  if (document.activeElement) document.activeElement.blur();      // kutuya yazılmış ayar kaydedilsin
  initAudio();
  resumeGame();
}

if (playEl) playEl.addEventListener('click', function () { initAudio(); startMatch(); });
if (resumeEl) resumeEl.addEventListener('click', function () { initAudio(); resumeGame(); });
if (toLobbyEl) toLobbyEl.addEventListener('click', function () { initAudio(); askLobby(); });
if (rematchEl) rematchEl.addEventListener('click', function () { initAudio(); startMatch(); });
if (endLobbyEl) endLobbyEl.addEventListener('click', function () { initAudio(); toLobby(); });
if (openConsoleEl) openConsoleEl.addEventListener('click', function () {
  initAudio();
  if (!devConsoleEnabled) { syncToggles(); return; }
  setMenuTab('dev');
  dcOpen();
});
