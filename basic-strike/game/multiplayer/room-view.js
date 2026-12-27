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
  var goal = (killLimit > 0 ? killLimit + ' öldürme' : 'hedefsiz') + ' · ' + (timeLimit > 0 ? timeLimit + ' dk' : 'süresiz');
  if (def && def.duel) return '1v1 düello, 2 kişilik · ' + goal;
  var bots = (currentMap && currentMap.duel && preDuelBots) || matchBots;
  var total = bots.blue + bots.red;
  return (total ? total + ' bot (' + (DIFF_TR[botDifficulty] || 'Normal') + ')' : 'botsuz') + ' · ' + goal;
}
function mpSyncRoomView() {
  if (!mpPaneEl) return;
  mpPaneEl.setAttribute('data-room', mpRoomState());
  var host = mpRole === 'host';
  mpBusyTextEl.textContent = mpRoomBusy === 'open' ? 'Oda açılıyor…' : (mpRoomCode ? mpRoomCode + ' odasına bağlanılıyor…' : 'Bağlanılıyor…');
  mpRoomTitleEl.textContent = (host ? mpRoomName : mpRoomNameView) || (host ? 'Odan açık' : 'Odadasın');
  mpCodeBoxEl.style.display = mpRoomCode ? '' : 'none';
  mpCodeBigEl.textContent = mpRoomCode;
  var pass = host ? mpRoomPass : (mpRoomLockedView ? 'var' : '');
  mpPassViewEl.textContent = pass || 'yok';
  mpMapViewEl.textContent = MAP_DEFS[selectedMapId] ? MAP_DEFS[selectedMapId].name : '';
  mpRulesViewEl.textContent = mpRulesLine(selectedMapId);
  var links = mpPaneEl.querySelectorAll('[data-goto]');
  for (var i = 0; i < links.length; i++) links[i].style.display = host ? '' : 'none';
  mpLeaveEl.textContent = host ? 'ODAYI KAPAT' : 'ODADAN AYRIL';
}

var mpCopyTimer = 0;
function mpCopyDone(ok) {
  if (!ok) { mpSetStatus('Kod kopyalanamadı. Kodu elle yazıp gönder: ' + mpRoomCode, true); return; }
  mpCopyCodeEl.textContent = 'KOPYALANDI ✓';
  clearTimeout(mpCopyTimer);
  mpCopyTimer = setTimeout(function () { mpCopyCodeEl.textContent = 'KODU KOPYALA'; }, 1600);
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
