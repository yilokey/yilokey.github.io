/* BASIC-STRIKE · Çok oyunculu: oda ekranı
   Çok oyunculu bölümünde hangi kutuların görüneceği, oda kodu ve kopyalama. */
'use strict';

// 'idle' = odada değil, 'busy' = açılıyor / bağlanıyor, 'room' = odada
function mpRoomState() {
  if (mpRoomBusy) return 'busy';
  if (mpRole === 'host') return 'room';
  if (mpRole === 'guest') return mpConnected ? 'room' : 'busy';
  return 'idle';
}
// kuralların tek satırlık özeti; oda kurma penceresi henüz seçilmemiş haritayı da sorar
function mpRulesLine(mapId) {
  var def = MAP_DEFS[mapId];
  var casual = matchMode === 'casual' && !(def && def.duel) && casualMap(def);
  var goal = casual ? txt('{0} · {1} tur kazanan', (casual.bomb ? txt('casual, bomba imha') : 'casual'), roundGoal) : (killLimit > 0 ? txt('{0} öldürme', killLimit) : txt('hedefsiz')) + ' · ' + (timeLimit > 0 ? txt('{0} dk', timeLimit) : txt('süresiz'));
  if (def && def.duel) return txt('1v1 düello, 2 kişilik · {0}', goal);
  var bots = (currentMap && currentMap.duel && preDuelBots) || matchBots;
  var total = bots.blue + bots.red;
  return (total ? txt('{0} bot ({1})', total, (DIFF_TR[botDifficulty] || txt('Normal'))) : txt('botsuz')) + ' · ' + goal;
}
function mpSyncRoomView() {
  if (!mpPaneEl) return;
  mpPaneEl.setAttribute('data-room', mpRoomState());
  document.getElementById('card').setAttribute('data-room', mpRoomState());      // css: odada değilken bu bölümde OYNA kutusu gizli
  syncLobbyChat();
  var host = mpRole === 'host';
  mpBusyTextEl.textContent = mpRoomBusy === 'open' ? txt('Oda açılıyor…') : (mpRoomCode ? txt('{0} odasına bağlanılıyor…', mpRoomCode) : txt('Bağlanılıyor…'));
  mpRoomTitleEl.textContent = (host ? mpRoomName : mpRoomNameView) || (host ? txt('Odan açık') : txt('Odadasın'));
  mpCodeBoxEl.style.display = mpRoomCode ? '' : 'none';
  mpCodeBigEl.textContent = mpRoomCode;
  var pass = host ? mpRoomPass : (mpRoomLockedView ? txt('var') : '');
  mpPassViewEl.textContent = pass || txt('yok');
  mpMapViewEl.textContent = MAP_DEFS[selectedMapId] ? MAP_DEFS[selectedMapId].name : '';
  mpRulesViewEl.textContent = mpRulesLine(selectedMapId);
  document.getElementById('mpIdleMap').textContent = mpMapViewEl.textContent;
  document.getElementById('mpIdleRules').textContent = mpRulesLine(selectedMapId);
  var art = document.getElementById('mpIdleArt'), src = 'previews/' + selectedMapId + '.jpg';
  if (art.getAttribute('src') !== src) art.setAttribute('src', src);
  var links = mpPaneEl.querySelectorAll('[data-goto]');
  for (var i = 0; i < links.length; i++) links[i].style.display = mpRole === 'guest' ? 'none' : '';
  mpLeaveEl.textContent = host ? txt('ODAYI KAPAT') : txt('ODADAN AYRIL');
}

var mpCopyTimer = 0;
function mpCopyDone(ok) {
  if (!ok) { mpSetStatus(txt('Kod kopyalanamadı. Kodu elle yazıp gönder: {0}', mpRoomCode), true); return; }
  mpCopyCodeEl.textContent = txt('KOPYALANDI ✓');
  clearTimeout(mpCopyTimer);
  mpCopyTimer = setTimeout(function () { mpCopyCodeEl.textContent = txt('KODU KOPYALA'); }, 1600);
}
// panoya doğrudan yazılamayan tarayıcılar için
function mpCopyOld(text) {
  var ta = document.createElement('textarea'), ok = false;
  ta.value = text;
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.appendChild(ta);
  ta.select();
  try { ok = document.execCommand('copy'); } catch (e) {}
  document.body.removeChild(ta);
  return ok;
}
function mpCopyCode() {
  var code = mpRoomCode;
  if (!code) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(code).then(function () { mpCopyDone(true); }, function () { mpCopyDone(mpCopyOld(code)); });
  } else mpCopyDone(mpCopyOld(code));
}
