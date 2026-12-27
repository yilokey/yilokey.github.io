/* BASIC-STRIKE · Fare
   İmleç kilidi, bakış, ani sıçrama süzgeci, fare düğmeleri, tekerlek ve sürükleme modu.
   Düğmelerin ne yaptığı: game/input/bindings.js ve actions.js */
'use strict';

var lockSoft = false;   // imleç kilidi reddedilirse sürükleme moduna geçme, oyuncunun ekrana tıklamasını bekle
var lockPromise = false, rawMissing = false;      // tarayıcı söz (promise) veriyor mu, ham girişi hiç desteklemiyor mu
var lockBusy = false, lockAgain = false;          // yanıt beklenen istek var mı, bu sırada yenisi istendi mi
function requestLock(soft) {
  lockSoft = !!soft;
  if (dragFallback) return;
  if (lockBusy) { lockAgain = true; return; }     // iki istek çakışırsa tarayıcı kilidi bırakıldı sayar, oyun duraklar
  askLock(rawMouse && !rawMissing);
}
/* raw: ham fare girişi. Kilitliyken tarayıcı gizli imleci pencerenin ortasına geri çeker; bu çekişi bazen fare
   hareketi sanıp görüşü bir anda döndürür. Ham girişte hareket doğrudan fareden okunur, imlecin yeri karışmaz.
   Desteklemeyen tarayıcıda olağan kilide dönülür */
function askLock(raw) {
  var el = renderer.domElement, p = null;
  lockPromise = false;
  if (!el.requestPointerLock) return;
  try {
    p = raw ? el.requestPointerLock({ unadjustedMovement: true }) : el.requestPointerLock();
  } catch (e2) { enableDragFallback(); return; }
  if (!p || !p.catch) return;
  lockPromise = lockBusy = true;
  p.then(function () { lockBusy = lockAgain = false; }, function (err) {
    var again = lockAgain && !paused && !menuOpen && !buyOpen;
    lockBusy = lockAgain = false;
    if (raw && err && err.name === 'NotSupportedError') { rawMissing = true; askLock(false); }
    else if (again) askLock(raw);
    else enableDragFallback();
  });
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
// söz veren tarayıcıda hatayı askLock karşılar
document.addEventListener('pointerlockerror', function () { if (!lockPromise && !paused && !menuOpen && !chatOpen) enableDragFallback(); });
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
  var was = locked;
  locked = document.pointerLockElement === renderer.domElement;
  if (locked) {
    lockSoft = false;
    lookSkip = true; lookHeld = null; lookVX = lookVY = 0;       // kilitten hemen sonraki ilk hareket imlecin eski yerinden gelir
    if (buyOpen) {                       // satın alma menüsünde imleç serbest kalmalı
      try { document.exitPointerLock(); } catch (e6) {}
    }
    if (startedOnce) {
      menuOpen = false;
      paused = false;
      overlayEl.style.display = 'none';
      overlayMode = 'playing';
    }
  } else if (was && !dragFallback && !consoleOpen && !chatOpen && !buyOpen && overlayEl.style.display !== 'flex') {
    openMenu();
  }
});

/* ---------- ani sıçrama süzgeci ----------
   Ham giriş olmayan tarayıcı ve fareler için ikinci güvence. Hızı bir anda çok değiştiren hareket bir sonrakine
   kadar bekletilir. Önceki ve sonraki hareketin arasına uyuyorsa gerçek savurmadır, olduğu gibi uygulanır;
   uymuyorsa sıçramadır, yerine ikisinin ortası konur. El hızı bir karede fırlayıp geri düşemez. */
var LOOK_JUMP = 0.2;          // hareket, pencerenin kısa kenarının bu kadarından az değiştiyse hiç bakılmaz
var LOOK_KICK = 0.8;          // hızın ne kadar değişmesi şüphelidir (önceki hıza oranla)
var LOOK_FIT = 1.1;           // komşu hareketlere bundan az uyan atılır; büyütürsen süzgeç gevşer
var LOOK_REST = 100;          // bu kadar ms hareketsizlik durma sayılır
var LOOK_LAG = 34;            // iki hareketin arası bundan uzunsa oyun takılmıştır: biriken gerçek hareket büyük olur, dokunulmaz
var lookAt = 0, lookVX = 0, lookVY = 0, lookSkip = false, lookHeld = null;      // hız: piksel / ms
function lookMove(x, y, now) {
  var gap = now - lookAt, ms = Math.max(1, Math.min(LOOK_REST, gap)), vx = x / ms, vy = y / ms, h = lookHeld;
  if (!x && !y) return;
  lookAt = now;
  if (lookSkip) { lookSkip = false; return; }
  if (gap > LOOK_REST) lookVX = lookVY = 0;
  if (h) {
    lookHeld = null;
    if (gap > LOOK_LAG) {
      if (gap <= LOOK_REST) turnView(h.x, h.y);        // fare durduysa geç kalmıştır: şimdi uygulanırsa kendisi sıçrama olur
    } else {
      var mx = (h.px + vx) / 2, my = (h.py + vy) / 2;
      var fits = Math.hypot(h.vx - mx, h.vy - my) <= LOOK_FIT * (Math.hypot(h.px, h.py) + Math.hypot(vx, vy));
      var back = h.vx * h.px + h.vy * h.py < 0 && h.vx * vx + h.vy * vy < 0;     // tek karede ters yöne gidip dönmüş
      if (fits && !back) { turnView(h.x, h.y); lookVX = h.vx; lookVY = h.vy; }
      else turnView(mx * h.ms, my * h.ms);
    }
  }
  var kick = Math.hypot(vx - lookVX, vy - lookVY);
  if (gap <= LOOK_LAG && kick * ms > Math.max(150, Math.min(innerWidth, innerHeight) * LOOK_JUMP) && kick > LOOK_KICK * Math.max(1, Math.hypot(lookVX, lookVY))) {
    lookHeld = { x: x, y: y, vx: vx, vy: vy, px: lookVX, py: lookVY, ms: ms };
    return;
  }
  lookVX = vx; lookVY = vy;
  turnView(x, y);
}
function turnView(x, y) {
  var zoomFactor = camera.fov / baseFov;          // dürbün seviyesine göre hassasiyet
  var s = 0.0022 * sens * Math.max(0.12, zoomFactor);
  recoilPulled(-x * s, -y * s);            // tepmeyi elle indirdiysen nişan bir daha inmesin
  player.yaw -= x * s;
  player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch - y * s));
  // silah sallanması (sway)
  swayX = Math.max(-0.03, Math.min(0.03, swayX + x * 0.00045));
  swayY = Math.max(-0.025, Math.min(0.025, swayY + y * 0.0004));
}
document.addEventListener('mousemove', function (e) {
  if (dragging) dragMoved += Math.abs(e.movementX) + Math.abs(e.movementY);
  if (paused || menuOpen || consoleOpen || chatOpen || buyOpen || mpFrozen()) return;
  if (!locked && !(dragFallback && dragging)) return;
  lookMove(e.movementX, e.movementY, e.timeStamp);
});
