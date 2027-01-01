/* BASIC-STRIKE · Dokular: kum ve kasa
   Çöl haritasının duvarı, zemini, ahşap kasa ve variller. */
'use strict';

function wallTexture() {
  var o = canvas2d(512, 512), g = o.g, i, y, h2, x, rr, grd, k;
  g.fillStyle = '#cdb78e'; g.fillRect(0, 0, 512, 512);
  for (i = 0; i < 26; i++) {
    y = Math.random() * 512; h2 = 8 + Math.random() * 46;
    g.fillStyle = 'rgba(' + (150 + Math.random() * 45 | 0) + ',' + (128 + Math.random() * 35 | 0) + ',' + (92 + Math.random() * 30 | 0) + ',' + (0.05 + Math.random() * 0.1).toFixed(3) + ')';
    g.fillRect(0, y, 512, h2); g.fillRect(0, y - 512, 512, h2);
  }
  for (i = 0; i < 30; i++) {
    x = Math.random() * 512; y = Math.random() * 512; rr = 20 + Math.random() * 80;
    grd = g.createRadialGradient(x, y, 2, x, y, rr);
    grd.addColorStop(0, Math.random() < 0.6 ? 'rgba(118,98,68,0.18)' : 'rgba(238,226,196,0.15)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.beginPath(); g.arc(x, y, rr, 0, 6.284); g.fill();
    g.beginPath(); g.arc(x - 512, y, rr, 0, 6.284); g.fill();
    g.beginPath(); g.arc(x, y - 512, rr, 0, 6.284); g.fill();
    g.beginPath(); g.arc(x - 512, y - 512, rr, 0, 6.284); g.fill();
  }
  for (i = 0; i < 16; i++) {
    g.fillStyle = 'rgba(96,80,58,' + (0.03 + Math.random() * 0.05).toFixed(3) + ')';
    g.fillRect(Math.random() * 512, 0, 2 + Math.random() * 12, 512);
  }
  g.strokeStyle = 'rgba(90,74,52,0.35)'; g.lineWidth = 1.2;
  for (i = 0; i < 7; i++) {
    x = Math.random() * 512; y = Math.random() * 512;
    g.beginPath(); g.moveTo(x, y);
    for (k = 0; k < 5; k++) { x += rnd(-40, 40); y += rnd(10, 40); g.lineTo(x, y); }
    g.stroke();
  }
  for (i = 0; i < 9000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(96,80,58,0.10)' : 'rgba(246,236,206,0.10)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6);
  }
  return tex(o.c);
}

function floorTexture() {
  var o = canvas2d(512, 512), g = o.g, i, x, y, rr, grd, px, py, r2;
  g.fillStyle = '#b7a074'; g.fillRect(0, 0, 512, 512);
  for (i = 0; i < 40; i++) {
    x = Math.random() * 512; y = Math.random() * 512; rr = 30 + Math.random() * 90;
    grd = g.createRadialGradient(x, y, 4, x, y, rr);
    grd.addColorStop(0, Math.random() < 0.5 ? 'rgba(150,128,92,0.25)' : 'rgba(214,200,164,0.22)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.beginPath(); g.arc(x, y, rr, 0, 6.284); g.fill();
    g.beginPath(); g.arc(x - 512, y - 512, rr, 0, 6.284); g.fill();
  }
  for (i = 0; i < 14000; i++) {
    g.fillStyle = Math.random() < 0.55 ? 'rgba(112,92,62,0.13)' : 'rgba(232,220,188,0.12)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.7, 1.7);
  }
  for (i = 0; i < 260; i++) {
    px = Math.random() * 512; py = Math.random() * 512; r2 = 1 + Math.random() * 2.2;
    g.fillStyle = 'rgba(120,102,74,0.5)';
    g.beginPath(); g.arc(px + 0.8, py + 1, r2, 0, 6.284); g.fill();
    g.fillStyle = 'rgba(214,200,170,0.75)';
    g.beginPath(); g.arc(px, py, r2, 0, 6.284); g.fill();
  }
  return tex(o.c);
}

function crateTexture() {
  var o = canvas2d(256, 256), g = o.g, i, k, x0;
  g.fillStyle = '#a8793f'; g.fillRect(0, 0, 256, 256);
  for (i = 0; i < 4; i++) {
    x0 = i * 64;
    g.fillStyle = 'rgba(' + (150 + Math.random() * 30 | 0) + ',' + (108 + Math.random() * 22 | 0) + ',' + (54 + Math.random() * 18 | 0) + ',0.85)';
    g.fillRect(x0 + 2, 0, 60, 256);
    g.fillStyle = 'rgba(70,48,24,0.55)'; g.fillRect(x0, 0, 3, 256);
    for (k = 0; k < 26; k++) {
      g.fillStyle = 'rgba(84,58,28,' + (0.05 + Math.random() * 0.12).toFixed(3) + ')';
      g.fillRect(x0 + 4 + Math.random() * 54, Math.random() * 256, 1.6, 8 + Math.random() * 40);
    }
  }
  g.strokeStyle = 'rgba(60,40,20,0.8)'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 246);
  g.fillStyle = 'rgba(130,134,140,0.9)';
  g.fillRect(2, 2, 26, 26); g.fillRect(228, 2, 26, 26); g.fillRect(2, 228, 26, 26); g.fillRect(228, 228, 26, 26);
  g.fillStyle = 'rgba(60,40,20,0.25)';
  for (i = 0; i < 500; i++) g.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
  return tex(o.c);
}

function barrelTexture() {
  var o = canvas2d(256, 256), g = o.g, i, x, y, rr, grd;
  g.fillStyle = '#7e8867'; g.fillRect(0, 0, 256, 256);
  for (i = 0; i < 16; i++) {
    g.fillStyle = 'rgba(60,70,48,' + (0.06 + Math.random() * 0.1).toFixed(3) + ')';
    g.fillRect(Math.random() * 256, 0, 4 + Math.random() * 18, 256);
  }
  g.fillStyle = 'rgba(50,56,40,0.55)'; g.fillRect(0, 0, 256, 10); g.fillRect(0, 246, 256, 10);
  g.fillStyle = 'rgba(120,130,96,0.25)'; g.fillRect(0, 26, 256, 14);
  for (i = 0; i < 34; i++) {
    x = Math.random() * 256; y = Math.random() * 256; rr = 6 + Math.random() * 26;
    grd = g.createRadialGradient(x, y, 1, x, y, rr);
    grd.addColorStop(0, 'rgba(138,74,38,0.5)'); grd.addColorStop(1, 'rgba(138,74,38,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, rr, 0, 6.284); g.fill();
  }
  for (i = 0; i < 700; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(40,46,32,0.12)' : 'rgba(190,196,170,0.08)';
    g.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
  }
  return tex(o.c);
}

function woodBarrelTexture() {
  var o = canvas2d(256, 256), g = o.g, i, k, x, y, v;
  g.fillStyle = '#4f3319'; g.fillRect(0, 0, 256, 256);
  for (i = 0; i < 10; i++) {
    x = i * 26;
    v = 92 + Math.random() * 34 | 0;
    g.fillStyle = 'rgb(' + v + ',' + (v * 0.66 | 0) + ',' + (v * 0.42 | 0) + ')';
    g.fillRect(x + 1, 0, 24, 256);
    g.fillStyle = 'rgba(30,18,8,0.8)'; g.fillRect(x, 0, 2, 256);
    for (k = 0; k < 30; k++) {
      g.fillStyle = 'rgba(30,18,7,' + (0.05 + Math.random() * 0.1).toFixed(3) + ')';
      g.fillRect(x + 3 + Math.random() * 19, Math.random() * 256, 1.4, 8 + Math.random() * 38);
    }
  }
  var bands = [0.08, 0.3, 0.7, 0.92];
  for (i = 0; i < bands.length; i++) {
    y = bands[i] * 256;
    g.fillStyle = '#33322e'; g.fillRect(0, y - 7, 256, 14);
    g.fillStyle = 'rgba(150,146,136,0.35)'; g.fillRect(0, y - 7, 256, 3);
    g.fillStyle = 'rgba(18,17,15,0.85)'; g.fillRect(0, y + 4, 256, 3);
  }
  for (i = 0; i < 900; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(30,18,8,0.10)' : 'rgba(214,176,128,0.07)';
    g.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 3);
  }
  return tex(o.c);
}
