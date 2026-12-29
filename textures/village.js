/* BASIC-STRIKE · Dokular: köy
   Sıva, kaldırım, çim, kesme taş, kiremit, ahşap kapı, mazgal ve kum torbası (Köy ve Banana). */
'use strict';

function plasterTexture() {
  var o = canvas2d(512, 512), g = o.g, i, x, y, r, grd;
  g.fillStyle = '#ded3bb'; g.fillRect(0, 0, 512, 512);
  for (i = 0; i < 34; i++) {
    x = Math.random() * 512; y = Math.random() * 512; r = 20 + Math.random() * 90;
    grd = g.createRadialGradient(x, y, 2, x, y, r);
    grd.addColorStop(0, Math.random() < 0.5 ? 'rgba(170,150,118,0.18)' : 'rgba(246,240,226,0.22)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
  g.strokeStyle = 'rgba(120,102,80,0.28)'; g.lineWidth = 1.3;
  for (i = 0; i < 8; i++) {
    x = Math.random() * 512; y = Math.random() * 512;
    g.beginPath(); g.moveTo(x, y);
    for (var k = 0; k < 5; k++) { x += rnd(-36, 36); y += rnd(8, 36); g.lineTo(x, y); }
    g.stroke();
  }
  for (i = 0; i < 9000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(120,104,82,0.08)' : 'rgba(255,248,232,0.10)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6);
  }
  return tex(o.c);
}
function cobbleTexture() {
  var o = canvas2d(512, 512), g = o.g, i, x, y, w, h;
  g.fillStyle = '#615d55'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(42,40,36,0.55)'; g.lineWidth = 3;
  for (i = 0; i < 150; i++) {
    x = Math.random() * 512; y = Math.random() * 512;
    w = 18 + Math.random() * 34; h = 14 + Math.random() * 26;
    g.fillStyle = 'rgba(' + (120 + Math.random() * 40 | 0) + ',' + (112 + Math.random() * 34 | 0) + ',' + (98 + Math.random() * 30 | 0) + ',0.95)';
    g.beginPath();
    g.moveTo(x + w * 0.2, y); g.lineTo(x + w, y + h * 0.2);
    g.lineTo(x + w * 0.8, y + h); g.lineTo(x, y + h * 0.75);
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.09)';
    g.fillRect(x + 3, y + 3, w * 0.5, 3);
  }
  for (i = 0; i < 4000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(40,38,34,0.08)' : 'rgba(220,214,198,0.08)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6);
  }
  return tex(o.c);
}
function grassTexture() {
  var o = canvas2d(512, 512), g = o.g, i, x, y;
  g.fillStyle = '#6f8a4a'; g.fillRect(0, 0, 512, 512);
  for (i = 0; i < 26; i++) {
    g.fillStyle = 'rgba(' + (80 + Math.random() * 40 | 0) + ',' + (110 + Math.random() * 40 | 0) + ',' + (55 + Math.random() * 30 | 0) + ',0.28)';
    g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, 20 + Math.random() * 60, 0, 6.283); g.fill();
  }
  g.lineWidth = 1.2;
  for (i = 0; i < 3800; i++) {
    x = Math.random() * 512; y = Math.random() * 512;
    g.strokeStyle = Math.random() < 0.5 ? 'rgba(54,80,36,0.35)' : 'rgba(160,190,100,0.30)';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-2, 2), y - 2 - Math.random() * 5); g.stroke();
  }
  for (i = 0; i < 90; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(240,232,180,0.65)' : 'rgba(220,190,90,0.6)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  return tex(o.c);
}

function ashlarTexture() {
  var o = canvas2d(512, 512), g = o.g, i, x, y = 0, bw, rh, v;
  g.fillStyle = '#615d53'; g.fillRect(0, 0, 512, 512);
  while (y < 512) {
    rh = 52 + Math.random() * 24;
    x = -Math.random() * 90;
    while (x < 512) {
      bw = 76 + Math.random() * 112;
      v = 106 + Math.random() * 34 | 0;
      g.fillStyle = 'rgb(' + v + ',' + (v - 5) + ',' + (v - 16) + ')';
      g.fillRect(x + 2, y + 2, bw - 4, rh - 4);
      g.fillStyle = 'rgba(255,255,248,0.15)'; g.fillRect(x + 2, y + 2, bw - 4, 3);
      g.fillStyle = 'rgba(58,54,46,0.20)'; g.fillRect(x + 2, y + rh - 5, bw - 4, 3);
      for (i = 0; i < 60; i++) {
        g.fillStyle = Math.random() < 0.5 ? 'rgba(66,62,54,0.10)' : 'rgba(232,228,216,0.10)';
        g.fillRect(x + Math.random() * bw, y + Math.random() * rh, 2, 2);
      }
      x += bw;
    }
    y += rh;
  }
  return tex(o.c);
}
function roofTileTexture() {
  var o = canvas2d(512, 512), g = o.g, x, y, tw = 34, th = 42, v;
  g.fillStyle = '#7c4229'; g.fillRect(0, 0, 512, 512);
  for (y = 0; y < 512; y += th) {
    for (x = ((y / th) % 2) * (tw / 2) - tw; x < 512; x += tw) {
      v = 138 + Math.random() * 46 | 0;
      g.fillStyle = 'rgb(' + v + ',' + (78 + Math.random() * 26 | 0) + ',' + (55 + Math.random() * 20 | 0) + ')';
      g.beginPath();
      g.moveTo(x + 1, y + 1); g.lineTo(x + tw - 1, y + 1);
      g.lineTo(x + tw - 5, y + th - 2); g.lineTo(x + 5, y + th - 2);
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(52,22,12,0.35)'; g.fillRect(x + 1, y + th - 5, tw - 2, 3);
      g.fillStyle = 'rgba(255,206,166,0.13)'; g.fillRect(x + 5, y + 2, tw - 11, 4);
    }
  }
  return tex(o.c);
}
function doorWoodTexture() {
  var o = canvas2d(256, 256), g = o.g, i, k, x;
  g.fillStyle = '#5f3d21'; g.fillRect(0, 0, 256, 256);
  for (i = 0; i < 5; i++) {
    x = i * 51;
    g.fillStyle = 'rgba(' + (92 + Math.random() * 30 | 0) + ',' + (58 + Math.random() * 20 | 0) + ',' + (30 + Math.random() * 14 | 0) + ',0.92)';
    g.fillRect(x + 2, 0, 47, 256);
    g.fillStyle = 'rgba(34,20,8,0.65)'; g.fillRect(x, 0, 2, 256);
    for (k = 0; k < 34; k++) {
      g.fillStyle = 'rgba(34,20,8,' + (0.05 + Math.random() * 0.12).toFixed(3) + ')';
      g.fillRect(x + 4 + Math.random() * 42, Math.random() * 256, 1.4, 6 + Math.random() * 42);
    }
  }
  return tex(o.c);
}
function streetCobbleTexture() {
  var o = canvas2d(512, 512), g = o.g, i, x, y, w, h, v;
  g.fillStyle = '#3c3a36'; g.fillRect(0, 0, 512, 512);
  for (i = 0; i < 120; i++) {
    x = Math.random() * 512; y = Math.random() * 512;
    w = 30 + Math.random() * 76; h = 24 + Math.random() * 48;
    v = 64 + Math.random() * 26 | 0;
    g.fillStyle = 'rgb(' + v + ',' + (v - 3) + ',' + (v - 9) + ')';
    g.beginPath();
    g.moveTo(x + w * 0.12, y); g.lineTo(x + w, y + h * 0.18);
    g.lineTo(x + w * 0.88, y + h); g.lineTo(x, y + h * 0.82);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(24,23,20,0.6)'; g.lineWidth = 3; g.stroke();
    g.fillStyle = 'rgba(255,255,248,0.05)'; g.fillRect(x + w * 0.16, y + 2, w * 0.58, 3);
  }
  for (i = 0; i < 8000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(36,34,31,0.11)' : 'rgba(212,206,192,0.07)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6);
  }
  return tex(o.c);
}
function plasterTintTexture(base, lo, hi) {
  var o = canvas2d(512, 512), g = o.g, i, x, y, r, grd;
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  g.globalAlpha = 0.32;
  for (i = 0; i < 90; i++) {
    x = Math.random() * 512; y = Math.random() * 512; r = 6 + Math.random() * 24;
    grd = g.createRadialGradient(x, y, 2, x, y, r);
    grd.addColorStop(0, Math.random() < 0.55 ? lo : hi);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
  g.globalAlpha = 1;
  for (i = 0; i < 3400; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(120,104,82,0.07)' : 'rgba(255,250,238,0.08)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.7, 1.7);
  }
  return tex(o.c);
}
function grateTexture() {
  var o = canvas2d(128, 128), g = o.g, i;
  g.fillStyle = '#2b2c2c'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#0c0d0d';
  for (i = 0; i < 7; i++) g.fillRect(12 + i * 16, 10, 7, 108);
  g.fillStyle = 'rgba(150,150,144,0.45)';
  g.fillRect(4, 4, 120, 3); g.fillRect(4, 121, 120, 3);
  g.fillRect(4, 4, 3, 120); g.fillRect(121, 4, 3, 120);
  return tex(o.c);
}
function sandbagTexture() {
  var o = canvas2d(256, 256), g = o.g, i, x, y, r, grd;
  g.fillStyle = '#6f6244'; g.fillRect(0, 0, 256, 256);
  for (i = 0; i < 8; i++) {
    g.fillStyle = 'rgba(70,60,38,0.22)'; g.fillRect(0, i * 32 + 5, 256, 3);
    g.fillStyle = 'rgba(176,158,116,0.14)'; g.fillRect(0, i * 32 + 9, 256, 4);
    g.fillStyle = 'rgba(46,38,24,0.6)'; g.fillRect(0, i * 32, 256, 2);
  }
  for (i = 0; i < 2400; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(58,48,30,0.12)' : 'rgba(178,162,120,0.10)';
    g.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 3);
  }
  for (i = 0; i < 12; i++) {
    x = Math.random() * 256; y = Math.random() * 256; r = 8 + Math.random() * 28;
    grd = g.createRadialGradient(x, y, 1, x, y, r);
    grd.addColorStop(0, 'rgba(52,42,26,0.18)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
  return tex(o.c);
}
