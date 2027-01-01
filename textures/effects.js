/* BASIC-STRIKE · Dokular: efektler
   Duman, parlama ve namlu alevi. */
'use strict';

// iç içe yumuşak kümelerden oluşan bulut. tones: [kenar, orta] renkleri
function cloudTexture(tones, blobs) {
  var N = 128, c = document.createElement('canvas'); c.width = c.height = N;
  var x = c.getContext('2d'), i;
  for (i = 0; i < blobs; i++) {
    var a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * 40, r = 12 + Math.random() * 19, px = 64 + Math.cos(a) * d, py = 64 + Math.sin(a) * d;
    var g = x.createRadialGradient(px - r * 0.25, py - r * 0.3, 1, px, py, r), t = tones[d > 24 ? 0 : 1];
    g.addColorStop(0, 'rgba(' + t + ',0.42)'); g.addColorStop(0.6, 'rgba(' + t + ',0.20)'); g.addColorStop(1, 'rgba(' + t + ',0)');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
  }
  // kenarlar yumuşakça bitsin
  x.globalCompositeOperation = 'destination-in';
  var m = x.createRadialGradient(64, 64, 18, 64, 64, 63);
  m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.62, 'rgba(0,0,0,0.80)'); m.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = m; x.fillRect(0, 0, N, N);
  return new THREE.CanvasTexture(c);
}
function smokeTexture() { return cloudTexture(['222,224,226', '255,255,255'], 58); }
// sisin yere yayılan tabanı: ortası dolu, kenarı dağınık biter
function smokeBaseTexture() {
  var N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  var x = c.getContext('2d'), i, H = N / 2;
  function dab(px, py, r, k) {
    var g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, 'rgba(238,239,241,' + k + ')'); g.addColorStop(0.5, 'rgba(238,239,241,' + k * 0.75 + ')'); g.addColorStop(1, 'rgba(238,239,241,0)');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
  }
  dab(H, H, H * 0.92, 1); dab(H, H, H * 0.86, 1);
  for (i = 0; i < 40; i++) { var a = i * 2.39996, d = H * (0.50 + Math.random() * 0.20); dab(H + Math.cos(a) * d, H + Math.sin(a) * d, H * (0.18 + Math.random() * 0.12), 0.7); }
  return new THREE.CanvasTexture(c);
}
function fireTexture() { return cloudTexture(['255,122,30', '255,226,140'], 46); }
// yerdeki yanık: ortası koyu, kenarı dağınık is
function scorchTexture() {
  var N = 128, c = document.createElement('canvas'); c.width = c.height = N;
  var x = c.getContext('2d'), i;
  var g = x.createRadialGradient(64, 64, 4, 64, 64, 46);
  g.addColorStop(0, 'rgba(12,10,8,0.95)'); g.addColorStop(0.45, 'rgba(18,15,12,0.72)'); g.addColorStop(1, 'rgba(24,20,16,0)');
  x.fillStyle = g; x.fillRect(0, 0, N, N);
  for (i = 0; i < 46; i++) {
    var a = Math.random() * 6.28, r0 = 14 + Math.random() * 16, r1 = r0 + 12 + Math.random() * 26;
    x.strokeStyle = 'rgba(16,13,10,' + (0.10 + Math.random() * 0.26).toFixed(2) + ')'; x.lineWidth = 1 + Math.random() * 4;
    x.beginPath(); x.moveTo(64 + Math.cos(a) * r0, 64 + Math.sin(a) * r0); x.lineTo(64 + Math.cos(a) * r1, 64 + Math.sin(a) * r1); x.stroke();
  }
  return new THREE.CanvasTexture(c);
}

// mermi deliği: draw plasterHole, woodHole ya da metalHole. Her çağrı başka biçim verir
function bulletHoleTexture(draw) {
  var N = 128, o = canvas2d(N, N);
  draw(o.g);
  var t = new THREE.CanvasTexture(o.c);
  t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  return t;
}
// kenarı kırık yuvarlak: n köşe, rough ne kadar pürüzlü
function holeChip(x, px, py, r, n, rough, col) {
  x.beginPath();
  for (var i = 0; i < n; i++) {
    var a = i / n * Math.PI * 2, d = r * rnd(1 - rough, 1 + rough);
    x.lineTo(px + Math.cos(a) * d, py + Math.sin(a) * d);
  }
  x.closePath(); x.fillStyle = col; x.fill();
}
// duvar: kopan sıvanın açık kenarı, üstünde gölgesi, ortada koyu delik
function plasterHole(x) {
  holeChip(x, 63, 62, 50, 13, 0.20, '#a58d62');
  holeChip(x, 65, 66, 43, 13, 0.20, '#eadbb8');
  holeChip(x, 64, 64, 24, 10, 0.18, '#6b5636');
  holeChip(x, 64, 64, 16, 10, 0.12, '#140e08');
}
// tahta: damar boyunca yukarı aşağı kalkan açık renk kıymıklar, ortada dar delik
function woodHole(x) {
  function splinters(n, len, w, col) {
    x.fillStyle = col;
    for (var i = 0; i < n; i++) {
      var px = 64 + (i / (n - 1) - 0.5) * 42 + rnd(-2, 2), k = 1 - Math.abs(px - 64) / 36, up = len * k * rnd(0.6, 1.1), dn = len * k * rnd(0.6, 1.1);
      x.beginPath(); x.moveTo(px - w, 64); x.lineTo(px + rnd(-2, 2), 64 - up); x.lineTo(px + w, 64); x.lineTo(px + rnd(-2, 2), 64 + dn); x.closePath(); x.fill();
    }
  }
  splinters(9, 56, 6, '#5d3f22');
  splinters(8, 46, 5, '#e2bf8a');
  splinters(5, 32, 3, '#b98a52');
  holeChip(x, 64, 64, 20, 11, 0.16, '#4a2f18');
  holeChip(x, 64, 64, 14, 10, 0.14, '#120b06');
}
// metal: içe göçmüş koyu halka, boyası kalkmış parlak kenar, ortada yuvarlak delik
function metalHole(x) {
  var g = x.createRadialGradient(64, 64, 20, 64, 64, 60);
  g.addColorStop(0, 'rgba(20,22,24,0.75)'); g.addColorStop(0.55, 'rgba(20,22,24,0.35)'); g.addColorStop(1, 'rgba(20,22,24,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  holeChip(x, 64, 64, 38, 22, 0.09, '#6f767a');
  holeChip(x, 65, 66, 34, 20, 0.07, '#d5dadc');
  holeChip(x, 64, 64, 25, 24, 0.03, '#565c60');
  holeChip(x, 64, 63, 20, 24, 0.03, '#08090a');
}
function radialTex(r, g, b) {
  var c = document.createElement('canvas'); c.width = 64; c.height = 64;
  var x = c.getContext('2d');
  var gr = x.createRadialGradient(32, 32, 2, 32, 32, 31);
  gr.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',1)');
  gr.addColorStop(0.45, 'rgba(' + r + ',' + g + ',' + b + ',0.78)');
  gr.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
  x.fillStyle = gr; x.beginPath(); x.arc(32, 32, 31, 0, Math.PI * 2); x.fill();
  return new THREE.CanvasTexture(c);
}

// --- namlu alevi: prosedürel alev dokusu + iki katmanlı parlama ---
function flameTexture() {
  var c = document.createElement('canvas'); c.width = c.height = 64;
  var x = c.getContext('2d');
  // yıldız biçimli çekirdek: ince merkez, uzun alev kolları
  var g = x.createRadialGradient(32, 32, 1, 32, 32, 20);
  g.addColorStop(0, 'rgba(255,252,225,1)');
  g.addColorStop(0.3, 'rgba(255,224,130,0.9)');
  g.addColorStop(0.65, 'rgba(255,158,45,0.55)');
  g.addColorStop(1, 'rgba(255,90,10,0)');
  x.fillStyle = g; x.beginPath(); x.arc(32, 32, 20, 0, Math.PI * 2); x.fill();
  x.globalCompositeOperation = 'lighter';
  for (var i = 0; i < 7; i++) {
    var a = i / 7 * Math.PI * 2 + 0.35;
    var len = 26 + (i % 3) * 5;
    var lg = x.createLinearGradient(32, 32, 32 + Math.cos(a) * len, 32 + Math.sin(a) * len);
    lg.addColorStop(0, 'rgba(255,242,190,0.95)');
    lg.addColorStop(0.55, 'rgba(255,190,70,0.5)');
    lg.addColorStop(1, 'rgba(255,110,10,0)');
    x.strokeStyle = lg; x.lineWidth = 2.5 + (i % 2) * 1.5;
    x.beginPath();
    x.moveTo(32 + Math.cos(a) * 3, 32 + Math.sin(a) * 3);
    x.lineTo(32 + Math.cos(a) * len, 32 + Math.sin(a) * len);
    x.stroke();
  }
  return new THREE.CanvasTexture(c);
}
