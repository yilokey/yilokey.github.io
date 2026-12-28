/* BASIC-STRIKE · Kare hızı (FPS sınırı)
   Oyun döngüsünü (gameStep) ayarlardaki sınıra göre çalıştırır: lobide fpsMenu, maçta fpsGame.
   Tarayıcı sayfayı ekranın yenileme hızında çağırır (144 Hz ekranda saniyede 144). Sınır bundan
   düşükse bazı çağrılar atlanır; yüksekse aradaki kareler için oyun kendini ayrıca çağırır. */
'use strict';

var screenHz = 60;                 // ekranın ölçülen yenileme hızı
var frameDue = 0;                  // sıradaki karenin zamanı (ms)
var rafAt = 0, rafStamp = 0, rafGaps = [];
var pumpOn = false, pumpLine = new MessageChannel();
var glFences = [];                 // ekran kartına gönderilmiş, henüz bitmemiş kareler

function fpsCap() { return startedOnce && !matchEnded ? fpsGame : fpsMenu; }

function measureScreen(stamp) {
  var gap = stamp - rafStamp;
  rafStamp = stamp;
  if (gap < 1 || gap > 100) return;
  rafGaps.push(gap);
  if (rafGaps.length < 48) return;
  rafGaps.sort(function (a, b) { return a - b; });
  // kaçırılan kareler ölçümü bozmasın diye kısa aralıkların ortalaması alınır
  var sum = 0, n = 0;
  for (var i = 0; i < rafGaps.length && rafGaps[i] < rafGaps[12] * 1.3; i++) { sum += rafGaps[i]; n++; }
  screenHz = 1000 * n / sum;
  rafGaps.length = 0;
  if (fpsLooks > 0) fpsFromScreen();             // game/ui/settings.js
}

// zamanı geldiyse bir kare çalıştırır. early: ne kadar erken sayılabilir (ms)
function stepIfDue(now, early) {
  if (now < frameDue - early) return false;
  var gap = 1000 / fpsCap();
  if (now - frameDue > gap) frameDue = now;      // geride kalındıysa kaçan kareler telafi edilmez
  frameDue += gap;
  gameStep(true);
  return true;
}

// ekran kartı yetişemiyorsa üst üste kare yığma: gecikme olur
function gpuBehind() {
  var gl = renderer.getContext(), now = performance.now();
  while (glFences.length && (now - glFences[0].at > 100 ||
         gl.getSyncParameter(glFences[0].sync, gl.SYNC_STATUS) === gl.SIGNALED)) gl.deleteSync(glFences.shift().sync);
  return glFences.length > 1;
}
function fastStep() {
  var fences = renderer.capabilities.isWebGL2;
  if (fences && gpuBehind()) return;
  if (!stepIfDue(performance.now(), 0) || !fences) return;
  var gl = renderer.getContext(), sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (sync) glFences.push({ sync: sync, at: performance.now() });
  gl.flush();
}

function capAboveScreen() { return fpsCap() > screenHz * 1.03; }
function pump() {
  // sekme gizliyse ya da ekran artık yenilenmiyorsa dur; ekran çağrısı gelince yeniden başlar
  if (document.hidden || performance.now() - rafAt > 250 || !capAboveScreen()) { pumpOn = false; return; }
  fastStep();
  var left = frameDue - performance.now();
  if (left > 6) setTimeout(pump, left - 5);       // uzun aralıkta işlemciyi boşuna döndürme
  else pumpLine.port2.postMessage(0);
}
pumpLine.port1.onmessage = pump;

// ekranın her yenilenişinde tarayıcı çağırır
function animate(stamp) {
  requestAnimationFrame(animate);
  rafAt = performance.now();
  if (stamp === undefined) stamp = rafAt;
  measureScreen(stamp);
  if (capAboveScreen()) {
    fastStep();
    if (!pumpOn) { pumpOn = true; pumpLine.port2.postMessage(0); }
  } else if (fpsCap() > screenHz * 0.97) {        // sınır ekranla aynı: her yenilemede bir kare
    frameDue = stamp;
    gameStep(true);
  } else stepIfDue(stamp, 0.6);
}
