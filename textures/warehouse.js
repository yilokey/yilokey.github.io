/* BASIC-STRIKE · Dokular: depo
   Aim Redline: beyaz tuğla, depo zemini, metal kasa, tehlike şeridi ve silah silüeti. */
'use strict';

function brickWhiteTexture() {
  var o = canvas2d(512, 512), g = o.g, i, row, col, x, y, bw = 128, bh = 64;
  g.fillStyle = '#c9c2b2'; g.fillRect(0, 0, 512, 512);
  for (row = 0; row < 8; row++) {
    var off = (row % 2) * (bw / 2);
    for (col = -1; col < 5; col++) {
      x = col * bw + off; y = row * bh;
      var sh = 0.93 + Math.random() * 0.07;
      g.fillStyle = 'rgb(' + Math.round(228 * sh) + ',' + Math.round(221 * sh) + ',' + Math.round(204 * sh) + ')';
      g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x + 2, y + 2, bw - 4, 3);
      g.fillStyle = 'rgba(120,112,96,0.22)'; g.fillRect(x + 2, y + bh - 6, bw - 4, 4);
      if (Math.random() < 0.2) {
        g.fillStyle = 'rgba(120,112,96,0.14)';
        g.beginPath(); g.arc(x + 12 + Math.random() * (bw - 24), y + 10 + Math.random() * (bh - 20), 3 + Math.random() * 6, 0, 6.283); g.fill();
      }
    }
  }
  for (i = 0; i < 24; i++) {
    var rx = Math.random() * 512, ry = Math.random() * 512, rr = 24 + Math.random() * 70;
    var grd = g.createRadialGradient(rx, ry, 2, rx, ry, rr);
    grd.addColorStop(0, 'rgba(108,102,90,0.10)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(rx, ry, rr, 0, 6.283); g.fill();
  }
  for (i = 0; i < 9000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(92,88,78,0.05)' : 'rgba(255,255,255,0.06)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6);
  }
  return tex(o.c);
}
function warehouseFloorTexture() {
  var o = canvas2d(512, 512), g = o.g, i, k, x, y, r, grd;
  g.fillStyle = '#b3b0a8'; g.fillRect(0, 0, 512, 512);
  for (i = 0; i < 26; i++) {
    x = Math.random() * 512; y = Math.random() * 512; r = 30 + Math.random() * 90;
    grd = g.createRadialGradient(x, y, 4, x, y, r);
    grd.addColorStop(0, Math.random() < 0.55 ? 'rgba(140,138,132,0.18)' : 'rgba(214,212,206,0.20)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
  g.strokeStyle = 'rgba(96,94,88,0.5)'; g.lineWidth = 3;
  for (i = 0; i <= 2; i++) {
    g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 256); g.lineTo(512, i * 256); g.stroke();
  }
  for (i = 0; i < 14; i++) {
    x = Math.random() * 512; y = Math.random() * 512; r = 8 + Math.random() * 26;
    grd = g.createRadialGradient(x, y, 1, x, y, r);
    grd.addColorStop(0, 'rgba(48,46,42,0.20)'); grd.addColorStop(1, 'rgba(48,46,42,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
  g.strokeStyle = 'rgba(60,58,54,0.22)'; g.lineWidth = 4;
  for (i = 0; i < 6; i++) {
    x = Math.random() * 512; y = Math.random() * 512;
    g.beginPath(); g.moveTo(x, y);
    for (k = 0; k < 3; k++) { x += rnd(-30, 30); y += rnd(20, 60); g.lineTo(x, y); }
    g.stroke();
  }
  for (i = 0; i < 12000; i++) {
    g.fillStyle = Math.random() < 0.55 ? 'rgba(80,78,72,0.10)' : 'rgba(232,230,224,0.09)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6);
  }
  return tex(o.c);
}

function metalCrateTexture() {
  var o = canvas2d(256, 256), g = o.g, i, y, x, yy, rr, grd;
  g.fillStyle = '#6f7a72'; g.fillRect(0, 0, 256, 256);
  for (y = 0; y < 256; y += 32) {
    g.fillStyle = 'rgba(38,44,40,0.35)'; g.fillRect(0, y, 256, 6);
    g.fillStyle = 'rgba(190,198,190,0.18)'; g.fillRect(0, y + 6, 256, 4);
  }
  g.fillStyle = 'rgba(42,46,44,0.85)';
  g.fillRect(0, 0, 14, 256); g.fillRect(242, 0, 14, 256);
  g.fillRect(0, 0, 256, 12); g.fillRect(0, 244, 256, 12);
  g.fillStyle = 'rgba(24,26,25,0.9)';
  for (i = 0; i < 16; i++) {
    g.beginPath(); g.arc(7, 12 + i * 16, 2.4, 0, 6.283); g.fill();
    g.beginPath(); g.arc(249, 12 + i * 16, 2.4, 0, 6.283); g.fill();
  }
  g.fillStyle = 'rgba(220,220,208,0.26)';
  g.font = 'bold 22px Arial'; g.textAlign = 'center';
  g.fillText('MIL-07', 128, 74);
  for (i = 0; i < 26; i++) {
    x = Math.random() * 256; yy = Math.random() * 256; rr = 4 + Math.random() * 20;
    grd = g.createRadialGradient(x, yy, 1, x, yy, rr);
    grd.addColorStop(0, 'rgba(126,74,40,0.32)'); grd.addColorStop(1, 'rgba(126,74,40,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, yy, rr, 0, 6.283); g.fill();
  }
  for (i = 0; i < 1200; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(30,34,32,0.10)' : 'rgba(210,214,206,0.08)';
    g.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
  }
  return tex(o.c);
}
function hazardTexture() {
  var o = canvas2d(128, 128), g = o.g, i;
  g.fillStyle = '#191b1d'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#e2b72c';
  g.save(); g.translate(64, 64); g.rotate(-0.785);
  for (i = -5; i <= 5; i++) g.fillRect(i * 32 - 8, -110, 16, 220);
  g.restore();
  for (i = 0; i < 380; i++) {
    g.fillStyle = 'rgba(120,120,116,' + (0.05 + Math.random() * 0.25).toFixed(2) + ')';
    g.fillRect(Math.random() * 128, Math.random() * 128, 1.5 + Math.random() * 3, 1.5 + Math.random() * 3);
  }
  return tex(o.c);
}
function weaponDecalTexture() {
  var o = canvas2d(256, 256), g = o.g, i;
  g.clearRect(0, 0, 256, 256);
  function rifle(cx, cy, s, rot) {
    g.save(); g.translate(cx, cy); g.rotate(rot);
    g.fillStyle = 'rgba(40,42,44,0.72)';
    g.fillRect(-s * 0.50, -s * 0.05, s * 0.62, s * 0.10);
    g.fillRect(-s * 0.50, -s * 0.17, s * 0.15, s * 0.15);
    g.fillRect(s * 0.10, -s * 0.025, s * 0.42, s * 0.05);
    g.fillRect(s * 0.00, s * 0.05, s * 0.09, s * 0.19);
    g.fillRect(s * 0.06, -s * 0.11, s * 0.16, s * 0.06);
    g.fillRect(s * 0.42, -s * 0.035, s * 0.14, s * 0.03);
    g.restore();
  }
  for (i = 0; i < 3; i++) rifle(64 + (i % 2) * 118, 74 + i * 54, 78, -0.12 + i * 0.1);
  rifle(78, 208, 70, 0.16);
  return tex(o.c);
}
