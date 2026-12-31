/* BASIC-STRIKE · Tam ekran
   Tarayıcı tam ekrana yalnız bir tıklamayla geçirir: ayar açıksa sayfanın ilk tıklamasında, sonra da menüden
   oyuna her dönüşte geçilir. Tarayıcıda "pencereli tam ekran" ayrı bir şey değildir, alt+tab burada da rahat çalışır.
   Destekleyen tarayıcıda (Chrome, Edge; https ya da bu bilgisayar) tam ekrandayken Ctrl+W, Ctrl+T ve Ctrl+N oyuna gelir, sekmeyi
   kapatmaz; Esc de tam ekrandan çıkmadan menüyü açar (çıkmak için basılı tutulur). */
'use strict';

var FULL_KEYS = ['Escape', 'KeyW', 'KeyT', 'KeyN'];
var fullTried = false;             // sayfanın ilk tıklaması geçti mi

function fullCan() { return !!(document.fullscreenEnabled && document.documentElement.requestFullscreen); }
function fullEnter() {
  if (!fullCan() || document.fullscreenElement) return;
  try {
    var p = document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    if (p && p.catch) p.catch(function () {});
  } catch (e) {}
}
function fullLeave() {
  if (!document.fullscreenElement) return;
  try { var p = document.exitFullscreen(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
}
function fullSet(on) {
  videoCfg.full = !!on; videoSave();
  if (on) fullEnter(); else fullLeave();
}
document.addEventListener('fullscreenchange', function () {
  var kb = navigator.keyboard;
  if (!kb || !kb.lock) return;
  if (!document.fullscreenElement) { kb.unlock(); return; }
  var p = kb.lock(FULL_KEYS);
  if (p && p.catch) p.catch(function () {});
});
// en sonda çalışır: önce düğme kendi işini yapsın (imleç kilidi istensin)
window.addEventListener('click', function () {
  var first = !fullTried;
  fullTried = true;
  if (videoCfg.full && (first || (!locked && lockWanted()))) fullEnter();
});
