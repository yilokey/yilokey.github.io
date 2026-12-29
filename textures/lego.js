/* BASIC-STRIKE · Dokular: Lego
   AWP Lego 2 haritasının tuğla, plaka ve altın yüzeyleri. */
'use strict';

function legoWallTexture() {
  var o = canvas2d(512, 512), g = o.g, r, c, i;
  var cols = ['#d23c3c', '#3c6fd2', '#e0b12f', '#4fae4f', '#e07b2a', '#6a4fd2', '#2f9ea8', '#d24f86'];
  g.fillStyle = '#1d2026'; g.fillRect(0, 0, 512, 512);
  for (r = 0; r < 4; r++) {
    for (c = 0; c < 4; c++) {
      var x = c * 128, y = r * 128, col = cols[(r * 4 + c + (Math.random() * 2 | 0)) % cols.length];
      g.fillStyle = col; g.fillRect(x + 3, y + 3, 122, 122);
      g.fillStyle = 'rgba(255,255,255,0.24)'; g.fillRect(x + 3, y + 3, 122, 9);
      g.fillStyle = 'rgba(0,0,0,0.20)'; g.fillRect(x + 3, y + 114, 122, 11);
      g.fillStyle = 'rgba(255,255,255,0.20)';
      g.beginPath(); g.arc(x + 64, y + 64, 26, 0, 6.283); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.beginPath(); g.arc(x + 64, y + 69, 26, 0.2, 3.0); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.14)';
      for (i = 0; i < 40; i++) g.fillRect(x + 3 + Math.random() * 116, y + 3 + Math.random() * 116, 1.6, 1.6);
    }
  }
  return tex(o.c);
}
function legoFloorTexture() {
  var o = canvas2d(512, 512), g = o.g, i;
  g.fillStyle = '#c3c9d6'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(120,128,145,0.55)'; g.lineWidth = 2;
  for (i = 0; i <= 4; i++) {
    g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke();
  }
  for (i = 0; i < 16; i++) {
    var x = (i % 4) * 128 + 64, y = (Math.floor(i / 4)) * 128 + 64;
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(x, y, 20, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(130,140,158,0.25)'; g.beginPath(); g.arc(x, y + 3, 20, 0.2, 3.0); g.fill();
  }
  for (i = 0; i < 5000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(90,98,115,0.06)' : 'rgba(255,255,255,0.08)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  return tex(o.c);
}
function legoCrateTexture() {
  var o = canvas2d(256, 256), g = o.g, i;
  g.fillStyle = '#3c6fd2'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, 0, 256, 14);
  g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, 236, 256, 20);
  g.fillStyle = 'rgba(255,255,255,0.2)';
  for (i = 0; i < 4; i++) { g.beginPath(); g.arc(42 + i * 57, 128, 17, 0, 6.283); g.fill(); }
  g.fillStyle = 'rgba(0,0,0,0.12)';
  for (i = 0; i < 4; i++) { g.beginPath(); g.arc(42 + i * 57, 133, 17, 0.2, 3.0); g.fill(); }
  return tex(o.c);
}

// lego baseplate: 2 m'lik karo başına 8x8 sık stud
function legoPlateTexture() {
  var o = canvas2d(512, 512), g = o.g, i, j, cx, cy, grd;
  g.fillStyle = '#dededa'; g.fillRect(0, 0, 512, 512);
  for (i = 0; i < 8; i++) for (j = 0; j < 8; j++) {
    cx = i * 64 + 32; cy = j * 64 + 32;
    g.fillStyle = 'rgba(96,98,100,0.30)';
    g.beginPath(); g.arc(cx + 2, cy + 3, 21, 0, 6.283); g.fill();
    grd = g.createRadialGradient(cx - 6, cy - 7, 2, cx, cy, 21);
    grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.55, '#ececea'); grd.addColorStop(1, '#b4b4b0');
    g.fillStyle = grd;
    g.beginPath(); g.arc(cx, cy, 20, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(92,94,96,0.22)'; g.lineWidth = 1.2;
    g.beginPath(); g.arc(cx, cy, 20, 0, 6.283); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.beginPath(); g.arc(cx - 6, cy - 7, 5, 0, 6.283); g.fill();
  }
  g.strokeStyle = 'rgba(90,92,94,0.18)'; g.lineWidth = 1.4;
  for (i = 0; i <= 8; i++) {
    g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke();
  }
  for (i = 0; i < 4200; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(70,72,74,0.05)' : 'rgba(255,255,255,0.07)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6);
  }
  return tex(o.c);
}

// altın lego duvarı: büyük yuvarlak hatlı tuğla plakalar
function legoGoldTexture() {
  var o = canvas2d(512, 512), g = o.g, r, c, i, x, y, grd, sh, off, w = 256, h = 128;
  g.fillStyle = '#8f6c14'; g.fillRect(0, 0, 512, 512);
  for (r = 0; r < 4; r++) {
    off = (r % 2) ? -w / 2 : 0;
    for (c = -1; c < 3; c++) {
      x = c * w + off; y = r * h;
      g.save();
      g.beginPath();
      if (g.roundRect) g.roundRect(x + 3, y + 3, w - 6, h - 6, 14);
      else g.rect(x + 3, y + 3, w - 6, h - 6);
      g.clip();
      grd = g.createLinearGradient(x, y, x + w * 0.85, y + h);
      grd.addColorStop(0, '#f2ca55'); grd.addColorStop(0.45, '#dbaa2d'); grd.addColorStop(1, '#b8891d');
      g.fillStyle = grd; g.fillRect(x + 3, y + 3, w - 6, h - 6);
      sh = g.createLinearGradient(x + w * 0.05, y + h * 0.05, x + w * 0.72, y + h);
      sh.addColorStop(0, 'rgba(255,255,235,0.45)');
      sh.addColorStop(0.34, 'rgba(255,255,235,0.10)');
      sh.addColorStop(0.55, 'rgba(255,255,235,0)');
      g.fillStyle = sh; g.fillRect(x, y, w, h);
      g.restore();
      g.strokeStyle = 'rgba(92,64,8,0.55)'; g.lineWidth = 2;
      if (g.roundRect) { g.beginPath(); g.roundRect(x + 3, y + 3, w - 6, h - 6, 14); g.stroke(); }
      else g.strokeRect(x + 3, y + 3, w - 6, h - 6);
      g.fillStyle = 'rgba(255,246,196,0.32)'; g.fillRect(x + 5, y + 4, w - 10, 3);
      g.fillStyle = 'rgba(70,46,4,0.30)'; g.fillRect(x + 5, y + h - 9, w - 10, 5);
    }
  }
  for (i = 0; i < 1600; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(110,74,8,0.05)' : 'rgba(255,238,170,0.07)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.8, 1.8);
  }
  return tex(o.c);
}

// arena çevre duvarı: büyük beyaz kiremitler (2m'de 2x4)
function whiteBrickBigTexture() {
  var o = canvas2d(512, 512), g = o.g, row, col, x, y, i, sh;
  g.fillStyle = '#b9b4a6'; g.fillRect(0, 0, 512, 512);
  for (row = 0; row < 8; row++) {
    var off = (row % 2) * 128;
    for (col = -1; col < 3; col++) {
      x = col * 256 + off; y = row * 64;
      sh = 0.94 + Math.random() * 0.06;
      g.fillStyle = 'rgb(' + Math.round(234 * sh) + ',' + Math.round(230 * sh) + ',' + Math.round(219 * sh) + ')';
      g.fillRect(x + 3, y + 3, 250, 58);
      g.fillStyle = 'rgba(255,255,255,0.30)'; g.fillRect(x + 3, y + 3, 250, 5);
      g.fillStyle = 'rgba(122,116,102,0.26)'; g.fillRect(x + 3, y + 53, 250, 8);
      g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + 6, y + 12, 244, 30);
    }
  }
  for (i = 0; i < 14; i++) {
    var rx = Math.random() * 512, ry = Math.random() * 512, rr = 30 + Math.random() * 70;
    var grd = g.createRadialGradient(rx, ry, 2, rx, ry, rr);
    grd.addColorStop(0, 'rgba(120,114,100,0.10)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(rx, ry, rr, 0, 6.283); g.fill();
  }
  for (i = 0; i < 7000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(96,92,82,0.05)' : 'rgba(255,255,255,0.06)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5);
  }
  return tex(o.c);
}
