/* BASIC-STRIKE · Dokular: su
   Havuz, kuyu ve çeşme suyu ile suya giren merminin efekti. Su malzemesi tektir ve bütün haritalar onu kullanır;
   userData.hole = 'water' mermiye buranın su olduğunu söyler (game/effects/surfaces.js, water.js). */
'use strict';

// yüzeyin dalgası: kenarları birleşen yükseklik haritası
function waterHeights(S) { return dsNoise(S, S, [[5, 7, 0.5], [11, 13, 0.34], [23, 27, 0.16]], dsSeed(4711)); }
// ışıklı ince ağ: dalgaların tepesi parlar. 2 m x 2 m
function waterTexture() {
  var S = 256, o = canvas2d(S, S), im = o.g.createImageData(S, S), n = waterHeights(S), i, k;
  for (i = 0; i < n.length; i++) {
    k = Math.pow(1 - Math.min(1, Math.abs(n[i]) * 3.4), 3);
    im.data[i * 4] = 176 + k * 79; im.data[i * 4 + 1] = 190 + k * 65; im.data[i * 4 + 2] = 194 + k * 61; im.data[i * 4 + 3] = 255;
  }
  o.g.putImageData(im, 0, 0);
  return tex(o.c);
}
function waterNormalTexture() {
  var S = 256, o = canvas2d(S, S), im = o.g.createImageData(S, S), n = waterHeights(S), x, y, i;
  for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
    var dx = (n[y * S + (x + 1) % S] - n[y * S + (x + S - 1) % S]) * 9, dy = (n[((y + 1) % S) * S + x] - n[((y + S - 1) % S) * S + x]) * 9, l = Math.sqrt(dx * dx + dy * dy + 1);
    i = (y * S + x) * 4; im.data[i] = 127.5 - dx / l * 127; im.data[i + 1] = 127.5 + dy / l * 127; im.data[i + 2] = 127.5 + 127 / l; im.data[i + 3] = 255;
  }
  o.g.putImageData(im, 0, 0);
  var t = tex(o.c); t.encoding = THREE.LinearEncoding; return t;
}
var waterMat = null;
function waterMaterial() {
  if (waterMat) return waterMat;
  waterMat = new THREE.MeshPhongMaterial({ map: waterTexture(), normalMap: waterNormalTexture(), specular: 0x8f8469, shininess: 80, userData: { hole: 'water' } });
  waterMat.normalScale.set(0.55, 0.55); waterMat.vertexColors = true;
  return waterMat;
}

// fışkıran su: altta toplu, yukarıda dağılan ince kollar
function splashTexture() {
  var W = 128, H = 256, o = canvas2d(W, H), g = o.g, R = dsSeed(88), i, k;
  for (i = 0; i < 34; i++) {
    var a = (R() - 0.5) * 1.15, l = H * (0.35 + R() * 0.6) * (1 - Math.abs(a) * 0.55), x = W / 2 + (R() - 0.5) * 20, w = 1.6 + R() * 4;
    var gr = g.createLinearGradient(0, H, 0, H - l); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.strokeStyle = gr; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + a * 26, H - l * 0.6, x + a * 82, H - l); g.stroke();
    for (k = 0; k < 3; k++) { g.fillStyle = 'rgba(255,255,255,' + (0.3 + R() * 0.5).toFixed(2) + ')'; g.beginPath(); g.arc(x + a * (70 + R() * 26), H - l * (0.84 + R() * 0.2), 1 + R() * 2.4, 0, 6.283); g.fill(); }
  }
  var t = tex(o.c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
// yüzeyde büyüyen halka
function rippleTexture() {
  var S = 128, o = canvas2d(S, S), g = o.g;
  [[56, 5, 0.9], [44, 3, 0.45], [30, 3, 0.3]].forEach(function (q) { g.strokeStyle = 'rgba(255,255,255,' + q[2] + ')'; g.lineWidth = q[1]; g.shadowColor = '#fff'; g.shadowBlur = 5; g.beginPath(); g.arc(S / 2, S / 2, q[0], 0, 6.283); g.stroke(); });
  var t = tex(o.c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
