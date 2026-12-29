/* BASIC-STRIKE · Klavye
   Basılan tuşu oyuna iletir ve tarayıcı kısayollarını engeller.
   Hangi tuşun ne yaptığı: game/input/bindings.js ve actions.js */
'use strict';

// --- oyun sırasında tarayıcı kısayollarını/scroll'u engelle ---
window.addEventListener('keydown', function (e) {
  if (consoleOpen) return;
  var tag = (e.target && e.target.tagName) ? e.target.tagName : '';
  var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  var code = keyCode(e), act = bindOf[code];
  if (loadOpen) {                       // yükleme ekranı: yalnız basılı yürüme tuşları hatırlanır
    if (code !== 'F12') e.preventDefault();
    if (BUY_WALK.indexOf(act) >= 0) keys[code] = true;
    return;
  }
  if (devConsoleEnabled && act === 'console' && !typing) {
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) dcOpen();
    return;
  }
  initAudio();
  if (typing) { if (code === 'Escape' && !e.repeat) closeMenu(); return; }
  if (chatOpen) {
    if (code === 'Enter') { e.preventDefault(); closeChat(true); }
    else if (code === 'Escape') { e.preventDefault(); closeChat(false); }
    return;
  }
  if (buyOpen) {                        // menü açıkken yalnız seçim ve yürüme tuşları çalışır
    if (code !== 'F12') e.preventDefault();
    if (!e.repeat && buyMenuKey(code)) return;
    if (BUY_WALK.indexOf(act) >= 0) keys[code] = true;
    return;
  }
  if (sideOpen) {                       // taraf seçme ekranı: oyun sürer, yürünür
    if (code !== 'F12') e.preventDefault();
    if (!e.repeat && sideMenuKey(code)) return;
    if (BUY_WALK.indexOf(act) >= 0) keys[code] = true;
    return;
  }
  if (code === 'Tab') e.preventDefault();
  if (paused || menuOpen) {
    if (code === 'Space' || code === 'Escape') e.preventDefault();
    if (code === 'Escape' && !e.repeat) closeMenu();
    return;
  }
  if (act === 'score') {                // oda sahibi beklenirken de bakılabilir
    e.preventDefault();
    if (!e.repeat) showScoreboard();
    return;
  }
  if (mpFrozen()) {                     // oda sahibi bekleniyor: basılı tuşlar maç sürünce işler
    e.preventDefault();
    if (code === 'Escape') openMenu(); else keys[code] = true;
    return;
  }
  var combo = e.ctrlKey || e.metaKey || e.altKey;
  var devKey = code === 'F12' || (combo && e.shiftKey && (code === 'KeyI' || code === 'KeyJ' || code === 'KeyC'));
  if (!devKey) e.preventDefault();
  if (code === 'Escape') { if (!e.repeat) openMenu(); return; }
  inputDown(code, e.repeat);
});
var BUY_WALK = ['forward', 'back', 'left', 'right', 'walk'];

window.addEventListener('keyup', function (e) { inputUp(keyCode(e)); });
window.addEventListener('beforeunload', function (e) {
  // Ctrl+W, F5 vb.: tarayıcı "ayrılmak istiyor musun" diye sorar. Henüz kapanmadı; oyuncular yalnız beklemeye geçer
  if (leaveGuard && !leaveForGood && ((startedOnce && !paused) || (mpRole === 'host' && mpConnected))) {
    mpBroadcast({ t: 'away' });
    e.preventDefault();
    e.returnValue = txt('Maç devam ediyor. Sayfadan ayrılmak istediğine emin misin?');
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

window.addEventListener('dragstart', function (e) { e.preventDefault(); });
window.addEventListener('selectstart', function (e) {
  var t = e.target && e.target.nodeType === 3 ? e.target.parentNode : e.target;
  if (t && t.closest && t.closest('input, textarea, #dcOut')) return;     // yazı kutuları ve konsol çıktısı seçilebilir
  e.preventDefault();
});
window.addEventListener('auxclick', function (e) { e.preventDefault(); });
