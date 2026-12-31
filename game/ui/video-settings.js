/* BASIC-STRIKE · Ayarlar → Görüntü: ekran ve grafik kalitesi
   Değerler ve uygulanması: game/core/video.js */
'use strict';

var scaleEl = document.getElementById('resScale'), scaleValEl = document.getElementById('resScaleVal'), scaleNowEl = document.getElementById('resNow');
var aaEl = document.getElementById('videoAa'), aaWaitEl = document.getElementById('aaWait');

function segShow(id, attr, val) {
  Array.prototype.forEach.call(document.querySelectorAll('#' + id + ' .segbtn'), function (b) {
    var on = b.getAttribute(attr) === val;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on);
  });
}
function segPick(id, attr, fn) {
  Array.prototype.forEach.call(document.querySelectorAll('#' + id + ' .segbtn'), function (b) {
    b.addEventListener('click', function () { fn(b.getAttribute(attr)); });
  });
}
function syncVideo() {
  segShow('screenSeg', 'data-screen', videoCfg.full ? 'full' : 'window');
  segShow('qualitySeg', 'data-q', videoLevel());
  segShow('shadowSeg', 'data-shadow', videoCfg.shadow);
  aaEl.checked = videoCfg.aa;
  aaWaitEl.hidden = videoCfg.aa === videoAa;
  scaleEl.min = SCALE_MIN; scaleEl.value = videoCfg.scale;
  scaleValEl.textContent = videoCfg.scale + '%';
  syncResNow();
}
// oyunun gerçekte çizildiği çözünürlük
function syncResNow() { scaleNowEl.textContent = txt('Oyun {0} çiziliyor', renderer.domElement.width + '×' + renderer.domElement.height); }

segPick('screenSeg', 'data-screen', function (id) { fullSet(id === 'full'); syncVideo(); });
segPick('qualitySeg', 'data-q', function (id) {
  var q = VIDEO_SETS[id];
  videoCfg.shadow = q.shadow; videoCfg.aa = q.aa;
  videoSave(); applyShadows(); syncVideo();
});
segPick('shadowSeg', 'data-shadow', function (id) { videoCfg.shadow = id; videoSave(); applyShadows(); syncVideo(); });
aaEl.addEventListener('change', function () { videoCfg.aa = aaEl.checked; videoSave(); syncVideo(); });
scaleEl.addEventListener('input', function () {
  videoCfg.scale = Math.max(SCALE_MIN, Math.min(100, +scaleEl.value || 100));
  videoSave();
  renderer.setPixelRatio(videoPixelRatio());
  syncVideo();
});
document.getElementById('aaReload').addEventListener('click', function () {
  function go() { leaveForGood = true; location.reload(); }
  if (!matchRunning() && !mpRole) { go(); return; }
  askSure({
    title: txt('Oyun yenilensin mi?'),
    text: mpRole ? txt('Oyun yeniden açılır ve odadan ayrılırsın.') : txt('Oyun yeniden açılır, devam eden maç biter.'),
    yes: txt('EVET, YENİLE'), any: true
  }, go);
});
if (!fullCan()) document.querySelector('#screenSeg [data-screen=full]').disabled = true;

renderer.setPixelRatio(videoPixelRatio());
applyShadows();
syncVideo();
