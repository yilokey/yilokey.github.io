/* BASIC-STRIKE · Küçük yardımcılar
   Rastgele sayı, tuval, doku sarma gibi her yerde kullanılan kısa fonksiyonlar. */
'use strict';

function rnd(a, b) { return a + Math.random() * (b - a); }
function canvas2d(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return { c: c, g: c.getContext('2d') }; }
function tex(canvas, rx, ry) {
  var t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 16;
  t.encoding = THREE.sRGBEncoding;
  if (rx) t.repeat.set(rx, ry || rx);
  return t;
}

var DEG = Math.PI / 180;

function clamp01(v) { return Math.max(0, Math.min(1, v)); }
