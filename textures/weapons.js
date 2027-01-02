/* BASIC-STRIKE · Dokular: silah kaplamaları
   Metal, polimer ve ahşap silah yüzeyleri. */
'use strict';

// --- prosedürel silah kaplamaları (metal / ahşap / polimer) ---
function gunCanvasTex(c) {
  var t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;      // renkler yazıldığı gibi görünsün, solmasın
  return t;
}
function gunTex(base, streak, streakN, dots) {
  var c = document.createElement('canvas'); c.width = 64; c.height = 64;
  var x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 64, 64);
  x.globalAlpha = 0.4; x.strokeStyle = streak; x.lineWidth = 1;
  for (var i = 0; i < streakN; i++) {
    x.beginPath();
    var py = Math.random() * 64;
    x.moveTo(0, py); x.lineTo(64, py);
    x.stroke();
  }
  if (dots) {
    x.globalAlpha = 0.16; x.fillStyle = streak;
    for (var j = 0; j < 180; j++) x.fillRect(Math.random() * 64, Math.random() * 64, 1, 1);
  }
  x.globalAlpha = 1;
  return gunCanvasTex(c);
}
// cilalı koyu ceviz: damarlar u boyunca uzanır, v yönünde kesintisiz döner
function woodTex() {
  var c = document.createElement('canvas'), W = 512, H = 128; c.width = W; c.height = H;
  var x = c.getContext('2d'), i, k, y0, a;
  x.fillStyle = '#68371a'; x.fillRect(0, 0, W, H);
  function grain(col, al, lw, wave) {
    x.strokeStyle = col; x.globalAlpha = al; x.lineWidth = lw;
    y0 = Math.random() * H; a = Math.random() * 6.28;
    for (k = -1; k < 2; k++) {                                   // üstten taşan alttan devam eder
      x.beginPath();
      for (var p = 0; p <= W; p += 16) { var yy = y0 + k * H + Math.sin(p / W * 6.2832 + a) * wave + Math.sin(p / W * 12.566 + a * 2) * wave * 0.4; if (p) x.lineTo(p, yy); else x.moveTo(p, yy); }
      x.stroke();
    }
  }
  for (i = 0; i < 16; i++) grain(i % 2 ? '#7b4422' : '#542711', 0.30, 5 + Math.random() * 9, 5);       // geniş ton farkı
  for (i = 0; i < 70; i++) grain(i % 4 ? '#3d1a0a' : '#8c5230', 0.16 + Math.random() * 0.24, 0.6 + Math.random() * 1.1, 3 + Math.random() * 4);
  x.globalAlpha = 0.16; x.fillStyle = '#2c1106';
  for (i = 0; i < 260; i++) x.fillRect(Math.random() * W, Math.random() * H, 10 + Math.random() * 26, 0.6);      // gözenekler
  x.globalAlpha = 1;
  var t = gunCanvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// kararmış çelik. En üstteki şerit (v > 0.92) boyası aşınmış açık çeliktir: parçaların pahlı kenarları oradan boyanır (slabX)
function blueSteelTex() {
  var c = document.createElement('canvas'), W = 512, H = 256; c.width = W; c.height = H;
  var x = c.getContext('2d'), i;
  x.fillStyle = '#2e3135'; x.fillRect(0, 0, W, H);
  for (i = 0; i < 60; i++) {                                     // hafif ton lekeleri
    var px = Math.random() * W, py = 20 + Math.random() * H, r = 20 + Math.random() * 50, g = x.createRadialGradient(px, py, 0, px, py, r), l = i % 2;
    g.addColorStop(0, l ? 'rgba(66,70,76,0.20)' : 'rgba(18,19,22,0.22)'); g.addColorStop(1, 'rgba(30,32,36,0)');
    x.fillStyle = g;
    for (var k = -1; k < 2; k++) { x.setTransform(1, 0, 0, 1, k * W, 0); x.fillRect(px - r, py - r, r * 2, r * 2); }      // yandan taşan öbür yandan sürer
    x.setTransform(1, 0, 0, 1, 0, 0);
  }
  for (i = 0; i < 2600; i++) { x.fillStyle = i % 2 ? 'rgba(90,95,102,0.10)' : 'rgba(8,9,10,0.14)'; x.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 2, 1); }
  x.lineWidth = 0.7;
  for (i = 0; i < 26; i++) {                                     // ince çizikler
    x.strokeStyle = 'rgba(150,157,165,' + (0.10 + Math.random() * 0.16).toFixed(2) + ')';
    var sx = Math.random() * W, sy = 24 + Math.random() * (H - 24); x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + 8 + Math.random() * 34, sy + (Math.random() - 0.5) * 9); x.stroke();
  }
  x.fillStyle = '#474c52'; x.fillRect(0, 0, W, 20);
  for (i = 0; i < 150; i++) { x.fillStyle = i % 3 ? 'rgba(48,51,56,0.55)' : 'rgba(104,110,118,0.5)'; x.fillRect(Math.random() * W, 0, 3 + Math.random() * 14, 20); }
  var t = gunCanvasTex(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

// saten paslanmaz çelik: boyuna ince fırça izleri. En üstteki şerit pahlı kenarlar için (blueSteelTex gibi)
function satinSteelTex() {
  var c = document.createElement('canvas'), W = 512, H = 256; c.width = W; c.height = H;
  var x = c.getContext('2d'), i;
  x.fillStyle = '#767b81'; x.fillRect(0, 0, W, H);
  for (i = 0; i < 900; i++) {
    x.fillStyle = i % 2 ? 'rgba(176,182,188,0.10)' : 'rgba(70,75,82,0.10)';
    var w = 60 + Math.random() * 200, px = Math.random() * W, py = Math.random() * H, h = Math.random() < 0.2 ? 2 : 1;
    x.fillRect(px, py, w, h); x.fillRect(px - W, py, w, h);
  }
  x.fillStyle = '#a2a7ad'; x.fillRect(0, 0, W, 20);
  for (i = 0; i < 60; i++) { x.fillStyle = i % 2 ? 'rgba(140,146,153,0.35)' : 'rgba(226,230,234,0.35)'; x.fillRect(Math.random() * W, 0, 6 + Math.random() * 24, 20); }
  var t = gunCanvasTex(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// baklava desenli siyah kauçuk (kabza)
function rubberTex() {
  var c = document.createElement('canvas'), n = 128, k = 8, q = n / k; c.width = c.height = n;
  var x = c.getContext('2d'), i;
  x.fillStyle = '#24262a'; x.fillRect(0, 0, n, n);
  x.strokeStyle = '#0c0d0f'; x.lineWidth = 3;
  x.beginPath();
  for (i = -k; i <= k * 2; i++) { x.moveTo(i * q, 0); x.lineTo(i * q + n, n); x.moveTo(i * q, n); x.lineTo(i * q + n, 0); }
  x.stroke();
  var t = gunCanvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// mat siyah polimer: ince kumlama, çizgisiz (USP-S'in gövdesi)
function polymerTex() {
  var c = document.createElement('canvas'), n = 512; c.width = c.height = n;
  var x = c.getContext('2d'), im, d, i;
  x.fillStyle = '#2b2e32'; x.fillRect(0, 0, n, n);
  im = x.getImageData(0, 0, n, n); d = im.data;
  for (i = 0; i < d.length; i += 4) { var v = (Math.random() - 0.5) * 17; d[i] += v; d[i + 1] += v; d[i + 2] += v; }
  x.putImageData(im, 0, 0);
  var t = gunCanvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// kaplamalı mercek: ortası derin koyu, kenara doğru yeşil-mavi, en dışta ince mor halka
function lensTex() {
  var c = document.createElement('canvas'), n = 256, r = n / 2; c.width = c.height = n;
  var x = c.getContext('2d'), g = x.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, '#04080b'); g.addColorStop(0.45, '#081a22'); g.addColorStop(0.72, '#0f3d48'); g.addColorStop(0.86, '#2b4f7c'); g.addColorStop(0.94, '#5a3b86'); g.addColorStop(1, '#0b0a12');
  x.fillStyle = g; x.fillRect(0, 0, n, n);
  // içteki ikinci camın yansıması: üstte hilal, karşısında küçük benek
  g = x.createRadialGradient(r, r * 0.92, r * 0.30, r, r * 1.02, r * 0.66);
  g.addColorStop(0, 'rgba(120,200,220,0)'); g.addColorStop(0.75, 'rgba(120,200,220,0)'); g.addColorStop(0.93, 'rgba(150,215,235,0.42)'); g.addColorStop(1, 'rgba(150,215,235,0)');
  x.save(); x.beginPath(); x.rect(0, 0, n, r * 0.95); x.clip(); x.fillStyle = g; x.fillRect(0, 0, n, n); x.restore();
  g = x.createRadialGradient(r * 1.32, r * 1.38, 0, r * 1.32, r * 1.38, r * 0.16);
  g.addColorStop(0, 'rgba(190,150,235,0.55)'); g.addColorStop(1, 'rgba(190,150,235,0)');
  x.fillStyle = g; x.fillRect(0, 0, n, n);
  return gunCanvasTex(c);
}

// parlak çelikte görünen çevre: açık gökyüzü, parlak ufuk, koyu yer (bıçak ağzı)
function steelEnvTex() {
  var c = document.createElement('canvas'); c.width = 256; c.height = 128;
  var x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128), i;
  g.addColorStop(0, '#dfe8f0'); g.addColorStop(0.36, '#aebccb'); g.addColorStop(0.49, '#f6f8fa');
  g.addColorStop(0.53, '#6d6a64'); g.addColorStop(0.72, '#3c3a37'); g.addColorStop(1, '#24231f');
  x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  for (i = 0; i < 9; i++) {              // binalar ve pencereler: dönerken ağızda kayan parıltı
    x.fillStyle = i % 3 ? 'rgba(20,26,32,0.42)' : 'rgba(255,255,255,0.75)';
    x.fillRect(i * 28 + (i * 37) % 13, 18 + (i * 23) % 26, 7 + (i * 11) % 12, 46);
  }
  var t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.encoding = THREE.sRGBEncoding;
  return t;
}
