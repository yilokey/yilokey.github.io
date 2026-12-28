/* BASIC-STRIKE · Açılış ekranı
   Oyunun ilk çalışan dosyasıdır: öteki dosyalar yüklendikçe çizgiyi ilerletir, menü hazır olunca kapanır.
   Dosya eksikse ya da oyun açılamazsa boş ekran yerine nedenini yazar. */
'use strict';

var BOOT_MIN = 800;                // en az bu kadar ms görünür; yavaş bilgisayarda iş bitene kadar kalır
var BOOT_STEPS = [['libs/', txt('Oyun motoru')], ['maps/', txt('Haritalar')], ['weapons/', txt('Silahlar')], ['sounds/', txt('Sesler')], ['textures/', txt('Kaplamalar')],
  ['game/character/', txt('Askerler')], ['game/ui/', txt('Menü')], ['game/multiplayer/', txt('Çok oyunculu')]];
var bootEl = document.getElementById('boot'), bootBarEl = document.getElementById('bootBar'), bootTextEl = document.getElementById('bootText');
var bootAt = performance.now(), bootStep = -1, bootOver = false, bootMissing = [], bootError = '', bootBroken = false;

function bootShow(part, text) {
  bootBarEl.style.transform = 'scaleX(' + part + ')';
  bootTextEl.textContent = text;
}
// dosyanın oyun klasöründeki yolu
function bootPath(src) {
  var base = location.href.replace(/[?#].*$/, '').replace(/[^\/]*$/, '');
  src = String(src).replace(/[?#].*$/, '');
  return decodeURIComponent(src.indexOf(base) === 0 ? src.slice(base.length) : src);
}
function bootFail() {
  if (bootOver) return;
  bootOver = true;
  bootEl.classList.add('fail');
  var head = document.createElement('b');
  head.textContent = txt('Oyun açılamadı');
  bootTextEl.textContent = bootMissing.length
    ? txt('Eksik dosya: {0}{1}. Oyun klasörünün tamamını yeniden kopyala, sonra sayfayı yenile.', bootMissing.slice(0, 3).join(', '), (bootMissing.length > 3 ? txt(' ve {0} dosya daha', (bootMissing.length - 3)) : ''))
    : txt('Sayfayı yenile. Yine olursa bu yazıyı oyunu gönderen kişiye ilet: {0}', (bootError || txt('bilinmeyen hata')));
  bootTextEl.insertBefore(head, bootTextEl.firstChild);
}
// menü çalışmaya başladı (start.js). quick: beklemeden kapan
function bootReady(quick) {
  if (bootOver) return;
  // buraya gelindiyse oyun motoru çalışıyor: yerel dosyası yoksa internetten gelmiştir
  bootMissing = bootMissing.filter(function (f) { return f.indexOf('libs/') !== 0; });
  if (bootMissing.length) { bootFail(); return; }
  bootShow(0.94, txt('Harita hazırlanıyor'));
  var frames = 0;
  requestAnimationFrame(function next() {
    if (++frames < 4) { requestAnimationFrame(next); return; }      // ilk kareler en ağırıdır, ekranın arkasında geçsin
    if (bootOver) return;
    bootOver = true;
    bootShow(1, txt('Hazır'));
    setTimeout(function () {
      bootEl.classList.add('off');
      setTimeout(function () { bootEl.remove(); }, quick ? 0 : 480);
    }, quick ? 0 : Math.max(180, BOOT_MIN - (performance.now() - bootAt)));
  });
}

document.addEventListener('load', function (e) {
  if (bootOver || !e.target || e.target.tagName !== 'SCRIPT') return;
  var file = bootPath(e.target.src);
  if (bootBroken) { bootBroken = false; bootError = txt('{0} dosyasında hata var', file); }
  for (var i = bootStep + 1; i < BOOT_STEPS.length; i++) {
    if (file.indexOf(BOOT_STEPS[i][0]) !== 0) continue;
    bootStep = i;
    bootShow((i + 1) / (BOOT_STEPS.length + 1), txt('{0} yükleniyor', BOOT_STEPS[i][1]));
  }
}, true);
window.addEventListener('error', function (e) {
  if (bootOver) return;
  if (e.target && e.target.tagName === 'SCRIPT') {
    var file = bootPath(e.target.src);
    if (/^https?:/.test(file)) return;              // three.js'in internetteki yedeği; asıl eksik zaten yazıldı
    bootMissing.push(file);
    if (file.indexOf('libs/') !== 0) setTimeout(bootFail, 60);
  } else if (e.message && !bootError) {
    if (e.filename) bootError = e.message + ' (' + bootPath(e.filename) + ':' + e.lineno + ')';
    else bootBroken = true;      // klasörden açılan oyunda tarayıcı ayrıntı vermez; hatalı dosya, yüklendi haberi ilk gelendir
  }
}, true);
// her şey yüklendi ama menü çalışmadı: yolda bir hata oldu
window.addEventListener('load', function () { setTimeout(function () { if (!window.bootStarted) bootFail(); }, 300); });
