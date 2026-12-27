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
function woodTex() {
  var c = document.createElement('canvas'); c.width = 64; c.height = 64;
  var x = c.getContext('2d');
  x.fillStyle = '#6f4b25'; x.fillRect(0, 0, 64, 64);
  for (var i = 0; i < 26; i++) {
    x.globalAlpha = 0.22 + Math.random() * 0.3;
    x.strokeStyle = i % 3 ? '#4a3116' : '#84603a';
    x.lineWidth = 1 + Math.random();
    var y0 = Math.random() * 64;
    x.beginPath(); x.moveTo(0, y0);
    x.bezierCurveTo(21, y0 + 5, 42, y0 - 5, 64, y0 + (Math.random() - 0.5) * 7);
    x.stroke();
  }
  x.globalAlpha = 1;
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
