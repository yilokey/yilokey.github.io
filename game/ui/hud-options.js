/* BASIC-STRIKE · Oyun içi yazıları gizleme
   Ayarlar ekranındaki "Oyun içi yazılar" anahtarları. Can, mermi, skor ve harita her zaman görünür. */
'use strict';

var hudBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-hud]'));
var hudAllEl = document.getElementById('hudAll');

function hudAnyShown() {
  for (var k in hudShow) if (hudShow[k]) return true;
  return false;
}
// gizlenen her yazı için body'ye hide-... sınıfı konur (css/hud.css)
function syncHudTexts() {
  for (var k in hudShow) document.body.classList.toggle('hide-' + k, !hudShow[k]);
  hudBoxes.forEach(function (box) { box.checked = hudShow[box.getAttribute('data-hud')]; });
  if (hudAllEl) hudAllEl.textContent = hudAnyShown() ? txt('HEPSİNİ GİZLE') : txt('HEPSİNİ GÖSTER');
}

hudBoxes.forEach(function (box) {
  box.addEventListener('change', function () {
    hudShow[box.getAttribute('data-hud')] = box.checked;
    syncHudTexts(); persistSettings();
  });
});
if (hudAllEl) hudAllEl.addEventListener('click', function () {
  var on = !hudAnyShown();
  for (var k in hudShow) hudShow[k] = on;
  syncHudTexts(); persistSettings();
});
syncHudTexts();
