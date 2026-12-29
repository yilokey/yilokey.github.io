/* BASIC-STRIKE · Dokular: yazılar
   Zemine basılan harf ve etiketler (A, B, MAVİ, KIRMIZI). */
'use strict';

function letterTexture(ch) {
  var o = canvas2d(256, 256), g = o.g;
  g.clearRect(0, 0, 256, 256);
  g.font = 'bold 200px Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 16; g.strokeStyle = 'rgba(245,240,228,0.9)'; g.strokeText(ch, 128, 136);
  g.fillStyle = '#c0392b'; g.fillText(ch, 128, 136);
  var t = new THREE.CanvasTexture(o.c); t.anisotropy = 4; t.encoding = THREE.sRGBEncoding;
  return t;
}

function labelTexture(txt) {
  var o = canvas2d(512, 128), g = o.g;
  g.font = 'bold 74px Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(52,42,28,0.62)';
  g.fillText(txt, 256, 68);
  var t = new THREE.CanvasTexture(o.c); t.anisotropy = 4; t.encoding = THREE.sRGBEncoding;
  return t;
}
