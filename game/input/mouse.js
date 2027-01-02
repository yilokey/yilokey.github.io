/* BASIC-STRIKE · Fare
   İmleç kilidi, bakış, ani sıçrama süzgeci, fare düğmeleri, tekerlek ve sürükleme modu.
   Düğmelerin ne yaptığı: game/input/bindings.js ve actions.js */
'use strict';

/* ---------- imleç kilidi ----------
   Tarayıcının kuralları: oyunda Esc'e basınca kilidi kendisi çözer (tuş oyuna gelmez, menüyü kilidin çözülmesi açar).
   Esc basılıyken alınan kilit tuş bırakılınca geri gider. Esc ile çözülen kilit 1,25 saniye geri verilmez, sonra da
   son saniyelerde bir tuşa ya da fareye basılmış olması istenir. Bu yüzden istek uygun ana kadar bekler (lockWait):
   oyun o sırada durmaz, fare kilitsizken de etrafa bakar, ilk tuş ya da tıklama kilidi tamamlar. */
var LOCK_COOL = 1300;   // Esc ile çözülen kilit bu kadar ms sonra yeniden istenir
var lockWait = false, lockTimer = 0, lockLost = -1e9, lockFreed = -1e9, lockEver = false, escHeld = false;
var lockSoft = false;   // kilit reddedilirse sürükleme moduna geçme, oyuncunun bir tuşa basmasını ya da tıklamasını bekle
var lockPromise = false, rawMissing = false;      // tarayıcı söz (promise) veriyor mu, ham girişi hiç desteklemiyor mu
var lockBusy = false, lockAgain = false;          // yanıt beklenen istek var mı, bu sırada yenisi istendi mi
function lockWanted() { return startedOnce && !matchEnded && !paused && !menuOpen && !buyOpen && !sideOpen && !consoleOpen && !chatOpen && !loadThenBuy; }
function setLockWait(on) {
  clearTimeout(lockTimer);
  lockTimer = 0;
  lockWait = on;
  renderer.domElement.style.cursor = on ? 'none' : '';
}
function requestLock(soft) {
  lockSoft = !!soft || lockEver;                  // bir kez kilitlenebildiyse ret geçicidir
  if (dragFallback) return;
  if (lockBusy) { lockAgain = true; return; }     // iki istek çakışırsa tarayıcı kilidi bırakıldı sayar, oyun duraklar
  var rest = lockLost + LOCK_COOL - performance.now();
  if (escHeld || rest > 0) {
    setLockWait(true);
    if (!escHeld) lockTimer = setTimeout(lockTry, rest);
    return;
  }
  askLock(rawMouse && !rawMissing);
}
// kilidi oyunun kendisi bırakır (menü, konsol, sohbet açılınca). Çözülme haberi gecikebilir; o arada oyuna dönülmüşse
// oyuncunun Esc'i sanılmasın diye zamanı yazılır. Haber gelmeden ikinci kez bırakılmaz: fazladan haber Esc sanılır
var LOCK_FREE = 2000;   // haber en çok bu kadar ms beklenir
function lockFreeing() { return performance.now() - lockFreed < LOCK_FREE; }
function freeLock() {
  if (!document.pointerLockElement || !document.exitPointerLock || lockFreeing()) return;
  lockFreed = performance.now();
  try { document.exitPointerLock(); } catch (e) {}
}
function lockTry() {
  lockTimer = 0;
  if (!lockWait) return;
  if (lockWanted() && !dragFallback) requestLock();
  else setLockWait(false);
}
function lockTouch() { if (lockWait && !lockTimer && !escHeld && !lockBusy) lockTry(); }
function lockFailed() {
  if (!lockSoft) enableDragFallback();
  else if (lockWanted()) setLockWait(true);
}
window.addEventListener('keydown', function (e) {
  if (e.code === 'Escape') escHeld = true;
  else if (lockWait) setTimeout(lockTouch, 0);    // tuş önce kendi işini yapsın (konsol, sohbet, silah menüsü açabilir)
}, true);
window.addEventListener('keyup', function (e) {
  if (e.code !== 'Escape') return;
  escHeld = false;
  lockTry();
}, true);
window.addEventListener('mousedown', function () { if (lockWait) setTimeout(lockTouch, 0); }, true);
/* raw: ham fare girişi. Kilitliyken tarayıcı gizli imleci pencerenin ortasına geri çeker; bu çekişi bazen fare
   hareketi sanıp görüşü bir anda döndürür. Ham girişte hareket doğrudan fareden okunur, imlecin yeri karışmaz.
   Desteklemeyen tarayıcıda olağan kilide dönülür */
function askLock(raw) {
  var el = renderer.domElement, p = null;
  lockPromise = false;
  if (!el.requestPointerLock) return;
  try {
    p = raw ? el.requestPointerLock({ unadjustedMovement: true }) : el.requestPointerLock();
  } catch (e2) { lockFailed(); return; }
  if (!p || !p.catch) return;
  lockPromise = lockBusy = true;
  p.then(function () { lockBusy = lockAgain = false; }, function (err) {
    var again = lockAgain && lockWanted();
    lockBusy = lockAgain = false;
    if (raw && err && err.name === 'NotSupportedError') { rawMissing = true; askLock(false); }
    else if (again) requestLock(lockSoft);
    else lockFailed();
  });
}
// kilit hiç alınamıyorsa (gömülü tarayıcı): etrafa sağ tuşla sürükleyerek bakılır
function enableDragFallback() {
  if (!lockWanted() || lockSoft || lockEver) return;
  setLockWait(false);
  dragFallback = true;
  overlayEl.style.display = 'none';
  overlayMode = 'playing';
}

renderer.domElement.addEventListener('click', function () {
  if (!locked && lockWanted()) { initAudio(); requestLock(); }
});
// söz veren tarayıcıda hatayı askLock karşılar
document.addEventListener('pointerlockerror', function () { if (!lockPromise && lockWanted()) lockFailed(); });
document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
renderer.domElement.addEventListener('mousedown', function (e) {
  if (consoleOpen) return;
  initAudio();
  if (e.button) e.preventDefault();
  if (inputBlocked()) return;
  // imleç kilidi yoksa sağ tuş etrafa bakmak içindir; sürüklemeden bırakınca kendi işini yapar
  if (e.button === 2 && !locked && !lockWait && !gadgetSel && !(currentWeapon().melee && dragFallback)) { dragging = true; dragMoved = 0; return; }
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
var wheelTimers = {}, wheelAt = 0, wheelSum = 0;
/* Silah değiştirirken tekerleğin bir dişi bir silahtır. Dokunmatik yüzey ve sessiz tekerlek tek harekette çok sayıda
   küçük adım yollar: onlar toplanır, WHEEL_NOTCH kadar birikince bir silah sayılır */
var WHEEL_NOTCH = 80, WHEEL_REST = 120;
function wheelNotch(e) {
  var now = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
  if (now - wheelAt > WHEEL_REST || d * wheelSum < 0) wheelSum = d < 0 ? -WHEEL_NOTCH : WHEEL_NOTCH;      // yeni hareket: ilk adım hemen sayılır
  else wheelSum += d;
  wheelAt = now;
  if (Math.abs(wheelSum) < WHEEL_NOTCH) return false;
  wheelSum = d < 0 ? -0.001 : 0.001;                   // yönü hatırlar
  return true;
}
window.addEventListener('wheel', function (e) {
  if (e.ctrlKey) e.preventDefault();
  if (!e.deltaY || inputBlocked()) return;
  var code = e.deltaY < 0 ? 'WheelUp' : 'WheelDown';
  if (!bindOf[code]) return;
  if ((bindOf[code] === 'next' || bindOf[code] === 'prev') && !wheelNotch(e)) return;
  if (bindOf[code] === 'jump') jumpLatch = false;  // her tekerlek adımı yeni bir basıştır
  inputDown(code);
  clearTimeout(wheelTimers[code]);
  wheelTimers[code] = setTimeout(function () { inputUp(code); }, bindOf[code] === 'jump' ? 120 : 60);      // zıplamada uzun: erken çevirilen adım da sonunda zıplatır
}, { passive: false });
window.addEventListener('blur', function () {
  cancelNade();                         // elde pimi çekilmiş bomba varsa atma, vazgeç
  triggerHeld = false; triggerHeavyQueued = false; heavyHeld = false; dragging = false; escHeld = false;
  hideScoreboard();
  for (var kb in keys) keys[kb] = false;
});

document.addEventListener('pointerlockchange', function () {
  var was = locked;
  locked = document.pointerLockElement === renderer.domElement;
  if (locked) {
    lockEver = true;
    lockSoft = false;
    setLockWait(false);
    lookSkip = true; lookHeld = null; lookVX = lookVY = 0;       // kilitten hemen sonraki ilk hareket imlecin eski yerinden gelir
    if (!lockWanted()) {                 // kilit gelene kadar menü, konsol ya da sohbet açıldı: imleç serbest kalmalı
      freeLock();
      return;
    }
    overlayEl.style.display = 'none';
    overlayMode = 'playing';
  } else if (was && !dragFallback) {
    var ours = lockFreeing();
    lockFreed = -1e9;
    if (!lockWanted()) return;
    if (ours) requestLock(true);
    else { lockLost = performance.now(); openMenu(); }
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
  swayInX += x * s; swayInY += y * s;      // silah bakışın gerisinde hafifçe kalır: stepSway (game/weapons/viewmodel-motion.js)
}
document.addEventListener('mousemove', function (e) {
  if (dragging) dragMoved += Math.abs(e.movementX) + Math.abs(e.movementY);
  if (paused || menuOpen || consoleOpen || chatOpen || buyOpen || sideOpen || loadOpen || mpFrozen()) return;
  if (!locked && !lockWait && !(dragFallback && dragging)) return;
  if (specEyes()) return;                // birinin gözünden izlerken bakış onundur
  lookMove(e.movementX, e.movementY, e.timeStamp);
});
