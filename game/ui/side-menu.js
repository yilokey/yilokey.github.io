/* BASIC-STRIKE · Taraf seçme ekranı (M)
   Mavi, kırmızı ya da izleyici. Oyun arkada sürer. Seçince ne olduğu: game/match/sides.js · Görünüş: css/side-menu.css */
'use strict';

var sideOpen = false;
var sideMenuEl = document.getElementById('sideMenu');
var sideBtns = Array.prototype.slice.call(sideMenuEl.querySelectorAll('[data-side]'));

function openSideMenu() {
  if (sideOpen || buyOpen || !matchOn() || paused || menuOpen || consoleOpen || chatOpen || loadOpen) return false;
  sideOpen = true;
  triggerHeld = false; triggerQueued = false; triggerHeavyQueued = false; dragging = false;
  if (scopeLevel) setScoped(false);
  hideScoreboard();
  setLockWait(false);
  freeLock();
  renderSideMenu();
  sideMenuEl.classList.add('on');
  return true;
}
function closeSideMenu(noRelock) {
  if (!sideOpen) return;
  sideOpen = false;
  sideMenuEl.classList.remove('on');
  triggerHeld = false; triggerQueued = false; triggerHeavyQueued = false;
  if (!noRelock && lockWanted()) { dragFallback = false; requestLock(true); }
}
function sideRule() {
  if (duelMap()) return mpRole ? txt('1v1: karşı taraf boşsa geçebilirsin') : txt('1v1: rakip bot öbür tarafa geçer');
  if (casualOn()) return watching && round.phase === 'freeze' ? txt('Tur başlamadı: seçtiğin takımda hemen doğarsın') : txt('Takım değişikliği sıradaki turda olur');
  return txt('Seçtiğin takımın bölgesinde hemen doğarsın');
}
function renderSideMenu() {
  var now = watching ? 'spec' : player.team, wish = sidePending(), teams = scoreTeams(), seen = watcherList().length;
  document.getElementById('sideRule').textContent = sideRule();
  sideBtns.forEach(function (b) {
    var s = b.getAttribute('data-side'), full = s !== 'spec' && s !== now && sideTaken(s), tag = '';
    if (s === now) tag = s === 'spec' ? txt('İZLİYORSUN') : txt('BURADASIN');
    else if (s === wish) tag = txt('SIRADAKİ TURDA');
    else if (full) tag = txt('DOLU');
    b.classList.toggle('now', s === now); b.classList.toggle('wish', s === wish);
    b.disabled = full;
    b.querySelector('em').textContent = tag;
    b.querySelector('small').textContent = s === 'spec' ? (seen ? txt('{0} izleyici', seen) : txt('İki takımı da izlersin')) : txt('{0} oyuncu', teams[s].length);
  });
}
function pickSide(side) {
  if (!sideOpen) return;
  if (!chooseSide(side)) { uiSound('no'); renderSideMenu(); return; }
  closeSideMenu();
}
// true: tuş buradaydı
function sideMenuKey(code) {
  var n = { Digit1: 'blue', Digit2: 'red', Digit3: 'spec', Numpad1: 'blue', Numpad2: 'red', Numpad3: 'spec' }[code];
  if (n) { uiSound('tap'); pickSide(n); return true; }
  if (code === 'Escape' || bindOf[code] === 'side') { closeSideMenu(); return true; }
  return false;
}

sideBtns.forEach(function (b) { b.addEventListener('click', function () { initAudio(); pickSide(b.getAttribute('data-side')); }); });
sideMenuEl.addEventListener('mousedown', function (e) { e.preventDefault(); });      // odak düğmede kalmasın
document.getElementById('sideClose').addEventListener('click', function () { initAudio(); closeSideMenu(); });
