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

// temiz dökme beton: yatay kalıp izleri + bağlantı noktaları (KALDRIX)
function concreteCleanTexture() {
  var o = canvas2d(512, 512), g = o.g, i, x, y, r, grd;
  g.fillStyle = '#b9bab7'; g.fillRect(0, 0, 512, 512);
  for (i = 0; i < 24; i++) {
    g.fillStyle = 'rgba(' + (150 + Math.random() * 40 | 0) + ',' + (152 + Math.random() * 40 | 0) + ',' + (150 + Math.random() * 40 | 0) + ',' + (0.05 + Math.random() * 0.06).toFixed(3) + ')';
    g.fillRect(0, Math.random() * 512, 512, 8 + Math.random() * 40);
  }
  g.strokeStyle = 'rgba(112,114,112,0.32)'; g.lineWidth = 2;
  for (i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
  g.strokeStyle = 'rgba(112,114,112,0.16)';
  for (i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); }
  g.fillStyle = 'rgba(96,98,96,0.5)';
  for (x = 0; x < 4; x++) for (y = 0; y < 4; y++) {
    g.beginPath(); g.arc(x * 128 + 20, y * 128 + 20, 3.4, 0, 6.283); g.fill();
    g.beginPath(); g.arc(x * 128 + 108, y * 128 + 20, 3.4, 0, 6.283); g.fill();
  }
  for (i = 0; i < 7000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(90,92,90,0.06)' : 'rgba(226,228,226,0.07)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5);
  }
  for (i = 0; i < 16; i++) {
    x = Math.random() * 512; y = Math.random() * 512; r = 24 + Math.random() * 60;
    grd = g.createRadialGradient(x, y, 2, x, y, r);
    grd.addColorStop(0, 'rgba(84,86,84,0.10)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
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
