/* BASIC-STRIKE · Başlangıç denetimi
   three.js yüklenmemişse uyarı gösterir ve oyunu başlatmaz. */
'use strict';
langPage();                        // buraya kadarki sayfa seçilen dile çevrilir (game/ui/language.js)

var THREE = window.THREE;
if (!THREE) {
  (function () {
    var card = document.getElementById('card');
    if (card) card.style.display = 'none';
    var eb = document.getElementById('error');
    if (eb) { eb.style.display = 'block'; eb.innerHTML = txt('three.js yüklenemedi. Çevrimdışıysanız <b>libs/three.min.js</b> dosyasının klasörde olduğundan emin olun.'); }
  })();
  bootFail();
  window.stop();   // kalan oyun dosyaları yüklenmesin
  throw new Error(txt('three.js yüklenemedi'));
}
