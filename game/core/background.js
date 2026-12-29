/* BASIC-STRIKE · Arka planda çalışma
   Oda sahibi alt+tab yapınca tarayıcı oyunu durdurur. Maç diğer oyuncular için donmasın diye
   sekme gizliyken oyun buradan adımlanır; ekrana çizim yapılmaz. */
'use strict';

var bgWorker = null;

function bgNeeded() { return document.hidden && mpRole === 'host' && startedOnce && !matchEnded; }
function bgStop() {
  if (bgWorker) bgWorker.terminate();
  bgWorker = null;
}
function bgSync() {
  if (!bgNeeded()) { bgStop(); return; }
  if (bgWorker) return;
  try {
    // gizli sekmede sayfanın kendi zamanlayıcıları yavaşlatılır, ayrı iş parçacığınınki yavaşlatılmaz
    var url = URL.createObjectURL(new Blob(['setInterval(function () { postMessage(0); }, 33);'], { type: 'text/javascript' }));
    bgWorker = new Worker(url);
    bgWorker.onmessage = function () { if (bgNeeded()) gameStep(false); else bgStop(); };
  } catch (e) { bgWorker = null; }
}
document.addEventListener('visibilitychange', bgSync);
