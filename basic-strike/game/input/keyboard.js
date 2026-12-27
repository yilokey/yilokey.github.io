/* BASIC-STRIKE · Klavye
   Oyun tuşları ve tarayıcı kısayollarını engelleme. */
'use strict';

// --- oyun sırasında tarayıcı kısayollarını/scroll'u engelle ---
window.addEventListener('keydown', function (e) {
  if (consoleOpen) return;
  var tag = (e.target && e.target.tagName) ? e.target.tagName : '';
  if (devConsoleEnabled && (e.key === '"' || e.key === "'" || e.code === 'Quote' || e.code === 'Backquote') &&
      tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
    e.preventDefault();
    e.stopPropagation();
    openDevConsole();
    return;
  }
  var k = e.key.toLowerCase();
  initAudio();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (chatOpen) {
    if (e.key === 'Enter') { e.preventDefault(); closeChat(true); }
    else if (e.key === 'Escape') { e.preventDefault(); closeChat(false); }
    return;
  }
  if (buyOpen) {                        // menü açıkken yalnız seçim ve yürüme tuşları çalışır
    if (k !== 'f12') e.preventDefault();
    if (!e.repeat && buyMenuKey(k)) return;
    if (k === 'w' || k === 'a' || k === 's' || k === 'd' || k === 'shift') keys[k] = true;
    return;
  }
  if (k === 'tab') {
    e.preventDefault();
    if (!paused && !menuOpen) showScoreboard();
    return;
  }
  if (paused || menuOpen) {
    if (k === ' ') e.preventDefault();
    return;
  }
  if (mpFrozen()) {                     // oda sahibi bekleniyor: basılı tuşlar maç sürünce işler
    e.preventDefault();
    if (k === 'escape') openMenu(); else keys[k] = true;
    return;
  }
  if ((k === 'u' || k === 'y') && !e.repeat) {
    if (openChat(k === 'y' ? 'all' : 'team')) { e.preventDefault(); return; }
  }
  var combo = e.ctrlKey || e.metaKey || e.altKey;
  var devKey = k === 'f12' || (combo && e.shiftKey && (k === 'i' || k === 'j' || k === 'c'));
  if (!devKey) e.preventDefault();
  keys[k] = true;
  if (k === '1') chooseSlot(1);
  if (k === '2') chooseSlot(2);
  if (k === '3') chooseSlot(3);
  if (k === '4') chooseSlot(4);
  if (k === '5') chooseSlot(5);
  if (k === '6') chooseSlot(6);
  if (k === 'r') startReload();
  if (k === 'b' && !e.repeat) toggleBuyMenu();
  if (k === 'escape') openMenu();
});

window.addEventListener('keyup', function (e) {
  keys[e.key.toLowerCase()] = false;
  if (e.key === 'Tab' || e.key.toLowerCase() === 'tab') hideScoreboard();
});
window.addEventListener('beforeunload', function (e) {
  // Ctrl+W, F5 vb.: tarayıcı "ayrılmak istiyor musun" diye sorar. Henüz kapanmadı; oyuncular yalnız beklemeye geçer
  if (leaveGuard && !leaveForGood && ((startedOnce && !paused) || (mpRole === 'host' && mpConnected))) {
    mpBroadcast({ t: 'away' });
    e.preventDefault();
    e.returnValue = 'Maç devam ediyor. Sayfadan ayrılmak istediğine emin misin?';
    return e.returnValue;
  }
});
// sekme gerçekten kapanıyor
window.addEventListener('pagehide', function () {
  if (mpRole === 'guest') mpSendHost({ t: 'bye' });
  else if (mpRole === 'host') {
    if (leaveForGood) mpBroadcast({ t: 'bye' });
    else { mpSaveRoom(); mpBroadcast({ t: 'gone' }); }
  }
});

window.addEventListener('wheel', function (e) { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
window.addEventListener('dragstart', function (e) { e.preventDefault(); });
window.addEventListener('selectstart', function (e) {
  if (e.target === chatInputEl) return;
  e.preventDefault();
});
window.addEventListener('auxclick', function (e) { e.preventDefault(); });
