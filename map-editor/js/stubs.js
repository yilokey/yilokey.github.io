/* HARİTA EDİTÖRÜ · Oyun bağlantısı
   Editör, oyunun kendi dosyalarını (dokular, temalar, çarpışma, yürüme) yükler. O dosyaların beklediği ama editörde
   olmayan parçalar (silah, tur, ses…) burada boş olarak tanımlanır. */
'use strict';

var MapEd = {};                                  // editörün ortak nesnesi

// harita dosyalarındaki yazılar editörde hep Türkçe kalır; çeviriyi oyun yapar
function txt(key) {
  var a = arguments;
  return a.length < 2 ? key : key.replace(/\{(\d+)\}/g, function (m, n) { return a[+n + 1]; });
}

// yürüme denemesi: game/player/movement.js ve climb.js bunları sorar
var walkKeys = {};
function held(name) { return !!walkKeys[name]; }
function inputBlocked() { return false; }
function roundNoFire() { return false; }
function currentWeapon() { return { speedMul: 1 }; }
function playLadder() {}
var act = { kind: '' }, scoped = false, loadOpen = false, targets = [];

// game/world/map-loader.js dünyayı temizlerken bunları çağırır
function clearGuns() {}
function bombReset() {}
