/* BASIC-STRIKE · Pencere boyutu
   Ekran boyutu değişince görüntü ve menü ölçeği. */
'use strict';

// lobi/menü arayüzü ölçeği: 1080p üstünde metin ve düzen büyür, oyun içi HUD sabit kalır
function applyLobbyUiScale(w, h) {
  var vw = w || window.innerWidth, vh = h || window.innerHeight;
  var s = Math.min(vw / 1920, vh / 1080);
  if (!isFinite(s) || s < 1) s = 1;
  if (s > 2.2) s = 2.2;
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
