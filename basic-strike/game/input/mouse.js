/* BASIC-STRIKE · Fare
   İmleç kilidi, bakış, fare düğmeleri, tekerlek ve sürükleme modu.
   Düğmelerin ne yaptığı: game/input/bindings.js ve actions.js */
'use strict';

var lockSoft = false;   // imleç kilidi reddedilirse sürükleme moduna geçme, oyuncunun ekrana tıklamasını bekle
function requestLock(soft) {
  lockSoft = !!soft;
  if (dragFallback) return;
  try {
    var p = renderer.domElement.requestPointerLock ? renderer.domElement.requestPointerLock() : null;
    if (p && p.catch) p.catch(function () { enableDragFallback(); });
  } catch (e2) { enableDragFallback(); }
}
function enableDragFallback() {
  if (!startedOnce || buyOpen || lockSoft) return;
  dragFallback = true;
  menuOpen = false;
  paused = false;
  overlayEl.style.display = 'none';
  overlayMode = 'playing';
}

renderer.domElement.addEventListener('click', function () {
  if (!locked && !paused && !menuOpen && !consoleOpen && !chatOpen && !buyOpen) { initAudio(); requestLock(); }
});
document.addEventListener('pointerlockerror', function () { if (!paused && !menuOpen && !chatOpen) enableDragFallback(); });
document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
renderer.domElement.addEventListener('mousedown', function (e) {
  if (consoleOpen) return;
  initAudio();
  if (e.button) e.preventDefault();
  if (inputBlocked()) return;
  // imleç kilidi yoksa sağ tuş etrafa bakmak içindir; sürüklemeden bırakınca kendi işini yapar
  if (e.button === 2 && !locked && !gadgetSel && !(currentWeapon().melee && dragFallback)) { dragging = true; dragMoved = 0; return; }
  inputDown('Mouse' + e.button);
});
window.addEventListener('mouseup', function (e) {
  if (e.button > 2) e.preventDefault();          // yan düğmeler sayfayı geri / ileri götürmesin
  if (e.button === 2 && dragging) {
    dragging = false;
    if (!locked && dragMoved < 6 && !inputBlocked()) inputDown('Mouse2');
  }
  inputUp('Mouse' + e.button);
});
var wheelTimers = {};
window.addEventListener('wheel', function (e) {
  if (e.ctrlKey) e.preventDefault();
  if (!e.deltaY || inputBlocked()) return;
  var code = e.deltaY < 0 ? 'WheelUp' : 'WheelDown';
  if (!bindOf[code]) return;
  if (bindOf[code] === 'jump') jumpLatch = false;  // her tekerlek adımı yeni bir basıştır
  inputDown(code);
  clearTimeout(wheelTimers[code]);
  wheelTimers[code] = setTimeout(function () { inputUp(code); }, 60);
}, { passive: false });
window.addEventListener('blur', function () {
  cancelNade();                         // elde pimi çekilmiş bomba varsa atma, vazgeç
  triggerHeld = false; triggerHeavyQueued = false; heavyHeld = false; dragging = false;
  hideScoreboard();
  for (var kb in keys) keys[kb] = false;
});

document.addEventListener('pointerlockchange', function () {
  locked = document.pointerLockElement === renderer.domElement;
  if (locked) {
    lockSoft = false;
    if (buyOpen) {                       // satın alma menüsünde imleç serbest kalmalı
      try { document.exitPointerLock(); } catch (e6) {}
    }
    if (startedOnce) {
      menuOpen = false;
      paused = false;
      overlayEl.style.display = 'none';
      overlayMode = 'playing';
    }
  } else if (!dragFallback && !consoleOpen && !chatOpen && !buyOpen && overlayEl.style.display !== 'flex') {
    openMenu();
  }
});
document.addEventListener('mousemove', function (e) {
  if (dragging) dragMoved += Math.abs(e.movementX) + Math.abs(e.movementY);
  if (paused || menuOpen || consoleOpen || chatOpen || buyOpen || mpFrozen()) return;
  if (!locked && !(dragFallback && dragging)) return;
  var zoomFactor = camera.fov / baseFov;          // dürbün seviyesine göre hassasiyet
  var s = 0.0022 * sens * Math.max(0.12, zoomFactor);
  player.yaw -= e.movementX * s;
  player.pitch -= e.movementY * s;
  player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch));
  // silah sallanması (sway)
  swayX = Math.max(-0.03, Math.min(0.03, swayX + e.movementX * 0.00045));
  swayY = Math.max(-0.025, Math.min(0.025, swayY + e.movementY * 0.0004));
});
