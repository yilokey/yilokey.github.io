/* BASIC-STRIKE · Dokular: beton ve asfalt */
'use strict';

function concreteTexture() {
  var o = canvas2d(512, 512), g = o.g, i, x, y, r, grd, px2, py2;
  g.fillStyle = '#8d9094'; g.fillRect(0, 0, 512, 512);
  for (i = 0; i < 28; i++) {
    g.fillStyle = 'rgba(' + (120 + Math.random() * 30 | 0) + ',' + (122 + Math.random() * 30 | 0) + ',' + (126 + Math.random() * 30 | 0) + ',' + (0.05 + Math.random() * 0.08).toFixed(3) + ')';
    g.fillRect(0, Math.random() * 512, 512, 10 + Math.random() * 50);
  }
  g.strokeStyle = 'rgba(60,63,66,0.55)'; g.lineWidth = 3;
  for (i = 0; i <= 4; i++) {
    g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke();
  }
  g.fillStyle = 'rgba(50,53,56,0.6)';
  for (px2 = 0; px2 < 4; px2++) for (py2 = 0; py2 < 4; py2++) {
    g.beginPath(); g.arc(px2 * 128 + 14, py2 * 128 + 14, 4, 0, 6.283); g.fill();
    g.beginPath(); g.arc(px2 * 128 + 114, py2 * 128 + 114, 4, 0, 6.283); g.fill();
  }
  // kırmızı sanayi şeridi (redline teması)
  g.fillStyle = 'rgba(178,52,44,0.85)'; g.fillRect(0, 404, 512, 26);
  g.fillStyle = 'rgba(30,32,34,0.5)'; g.fillRect(0, 430, 512, 4);
  for (i = 0; i < 9000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(60,62,64,0.07)' : 'rgba(220,224,228,0.06)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6);
  }
  for (i = 0; i < 20; i++) {
    x = Math.random() * 512; y = Math.random() * 512; r = 20 + Math.random() * 70;
    grd = g.createRadialGradient(x, y, 2, x, y, r);
    grd.addColorStop(0, 'rgba(70,72,75,0.12)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
  return tex(o.c);
}

// temiz dökme beton, 2 m x 2 m: kalıp tahtası izi ve hava kabarcıkları (sabit tohumlu)
function concreteCleanTexture() {
  var S = 512, R = dsSeed(808), o = dsTone(S, S, 2, [172, 166, 154], [205, 199, 187], [[2, 5, 0.22], [6, 8, 0.18], [24, 24, 0.14], [80, 80, 0.12]], R), g = o.g, i;
  for (i = 0; i < 4; i++) { g.fillStyle = 'rgba(74,68,58,0.20)'; g.fillRect(0, i * 128, S, 2); g.fillStyle = 'rgba(255,252,242,0.12)'; g.fillRect(0, i * 128 + 2, S, 2); }      // kalıp tahtası izi
  for (i = 0; i < 260; i++) { g.fillStyle = 'rgba(62,56,48,' + (0.12 + R() * 0.25).toFixed(2) + ')'; g.beginPath(); g.ellipse(R() * S, R() * S, 0.8 + R() * 2.2, 0.8 + R() * 1.6, 0, 0, 6.283); g.fill(); }
  dsGrain(g, S, S, 11000, 1.5, 'rgba(66,60,50,0.12)', 'rgba(255,252,244,0.12)', R);
  return tex(o.c);
}
function asphaltTexture() {    var o = canvas2d(512, 512), g = o.g, i, x, y;
  g.fillStyle = '#414449'; g.fillRect(0, 0, 512, 512);
  for (i = 0; i < 15000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(20,22,24,0.18)' : 'rgba(190,194,198,0.09)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.8, 1.8);
  }
  g.strokeStyle = 'rgba(24,26,28,0.5)'; g.lineWidth = 1.4;
  for (i = 0; i < 10; i++) {
    x = Math.random() * 512; y = Math.random() * 512;
    g.beginPath(); g.moveTo(x, y);
    for (var k = 0; k < 4; k++) { x += rnd(-46, 46); y += rnd(8, 40); g.lineTo(x, y); }
    g.stroke();
  }
  g.fillStyle = 'rgba(225,228,232,0.10)';
  for (i = 0; i < 8; i++) g.fillRect(250, i * 64 + 8, 12, 34);
  return tex(o.c);
}
