/* BASIC-STRIKE · Pencere boyutu
   Ekran boyutu değişince görüntü ve menü ölçeği. */
'use strict';

// lobi/menü arayüzü ölçeği: 1640 x 923'ten büyük ekranda yazılar ve düzen büyür (1080p'de 1,17 kat), oyun içi HUD sabit kalır
function applyLobbyUiScale(w, h) {
  var vw = w || window.innerWidth, vh = h || window.innerHeight;
  var s = Math.min(vw / 1640, vh / 923);
  if (!isFinite(s) || s < 1) s = 1;
  if (s > 2.6) s = 2.6;
  document.documentElement.style.setProperty('--lobbyUi', s.toFixed(3));
  return s;
}

applyLobbyUiScale();

window.addEventListener('resize', function () {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(videoPixelRatio());        // tarayıcı yakınlaştırması ya da öbür ekran değiştirmiş olabilir
  renderer.setSize(window.innerWidth, window.innerHeight);
  syncResNow();
  applyLobbyUiScale();
});
