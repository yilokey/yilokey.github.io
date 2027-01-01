/* BASIC-STRIKE · Dokular: çöl kasabası
   Sıva cephe, taş örgü, kum zemin, taş döşeme, tahta, palmiye yaprağı, tabela ve bomba bölgesi boyası.
   Hepsi dikişsizdir ve sabit tohumla üretilir: her açılışta aynı görünür. Renkler açık tutulur, asıl rengi harita verir. */
'use strict';

function dsSeed(a) {
  return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// kenarları birleşen gürültü; layers: [yatay hücre, dikey hücre, güç]
function dsNoise(w, h, layers, R) {
  var out = new Float32Array(w * h);
  layers.forEach(function (l) {
    var nx = l[0], ny = l[1], L = new Float32Array(nx * ny), i, x, y;
    for (i = 0; i < L.length; i++) L[i] = R() * 2 - 1;
    for (y = 0; y < h; y++) {
      var fy = y / h * ny, y0 = Math.floor(fy), ty = fy - y0, r0 = (y0 % ny) * nx, r1 = ((y0 + 1) % ny) * nx;
      ty = ty * ty * (3 - 2 * ty);
      for (x = 0; x < w; x++) {
        var fx = x / w * nx, x0 = Math.floor(fx), tx = fx - x0, a = x0 % nx, b = (x0 + 1) % nx;
        tx = tx * tx * (3 - 2 * tx);
        var p = L[r0 + a] + (L[r0 + b] - L[r0 + a]) * tx, q = L[r1 + a] + (L[r1 + b] - L[r1 + a]) * tx;
        out[y * w + x] += (p + (q - p) * ty) * l[2];
      }
    }
  });
  return out;
}
// gürültüyü iki renk arasında boyar, istenen boya büyütür
function dsTone(w, h, k, lo, hi, layers, R) {
  var o = canvas2d(w / k, h / k), W = o.c.width, H = o.c.height, n = dsNoise(W, H, layers, R), im = o.g.createImageData(W, H), i, t, c;
  for (i = 0; i < n.length; i++) {
    t = Math.max(0, Math.min(1, 0.5 + n[i]));
    for (c = 0; c < 3; c++) im.data[i * 4 + c] = lo[c] + (hi[c] - lo[c]) * t;
    im.data[i * 4 + 3] = 255;
  }
  o.g.putImageData(im, 0, 0);
  var big = canvas2d(w, h);
  big.g.imageSmoothingEnabled = true; big.g.drawImage(o.c, 0, 0, w, h);
  return big;
}
// kenardan taşan çizim karşı kenardan devam eder
function dsWrap(w, h, x, y, r, draw) {
  for (var ox = -w; ox <= w; ox += w) for (var oy = -h; oy <= h; oy += h)
    if (x + ox + r > 0 && x + ox - r < w && y + oy + r > 0 && y + oy - r < h) draw(x + ox, y + oy);
}
function dsGrain(g, w, h, n, size, dark, light, R) {
  for (var i = 0; i < n; i++) { g.fillStyle = R() < 0.5 ? dark : light; g.fillRect(R() * w, R() * h, size, size); }
}
// düzensiz yuvarlak leke; a: şekli belirleyen açılar
function dsBlob(g, x, y, rx, ry, a) {
  g.beginPath();
  for (var i = 0; i <= 72; i++) {
    var t = i / 72 * 6.28318, r = 0.74 + 0.13 * Math.sin(2 * t + a[0]) + 0.08 * Math.sin(3 * t + a[1]) + 0.05 * Math.sin(7 * t + a[2]) + 0.025 * Math.sin(13 * t + a[3]);
    g.lineTo(x + Math.cos(t) * r * rx, y + Math.sin(t) * r * ry);
  }
  g.closePath();
}

/* sıva cephe: 9,2 m x 4,6 m. Altı duvarın dibi, üstü saçak altıdır; yalnız yatayda döşenir */
function facadeTexture() {
  var W = 2048, H = 1024, R = dsSeed(4117), i, x, y;
  var o = dsTone(W, H, 4, [206, 198, 182], [243, 238, 227], [[5, 3, 0.26], [13, 7, 0.17], [34, 18, 0.12], [90, 46, 0.09]], R), g = o.g;
  // mala izi
  g.lineCap = 'round';
  for (i = 0; i < 520; i++) {
    var len = 40 + R() * 150, tilt = (R() - 0.5) * 40; x = R() * W; y = R() * H;
    g.strokeStyle = (R() < 0.5 ? 'rgba(120,104,80,' : 'rgba(255,252,242,') + (0.025 + R() * 0.045).toFixed(3) + ')'; g.lineWidth = 3 + R() * 12;
    dsWrap(W, H * 4, x, y, len, function (a, b) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + len / 2, b + tilt, a + len, b + tilt * 0.3); g.stroke(); });
  }
  // saçaktan inen su izi
  for (i = 0; i < 64; i++) {
    x = R() * W; var dw = 3 + R() * 16, dh = 60 + R() * R() * 420, gr = g.createLinearGradient(0, 0, 0, dh), al = 0.05 + R() * 0.1;
    gr.addColorStop(0, 'rgba(92,78,56,' + al.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(92,78,56,0)');
    g.fillStyle = gr; g.fillRect(x, 0, dw, dh); if (x + dw > W) g.fillRect(x - W, 0, dw, dh);
  }
  // çatlak
  g.lineWidth = 1.3; g.lineCap = 'butt';
  for (i = 0; i < 6; i++) {
    x = 120 + R() * (W - 240); y = R() * H * 0.7; g.strokeStyle = 'rgba(88,72,50,0.42)'; g.beginPath(); g.moveTo(x, y);
    for (var k = 0; k < 9; k++) { x += (R() - 0.5) * 34; y += 8 + R() * 22; g.lineTo(x, y); }
    g.stroke();
  }
  // dipte sıçrayan toz ve nem
  var n = dsNoise(256, 1, [[9, 1, 0.5], [31, 1, 0.3], [80, 1, 0.2]], R);
  for (i = 0; i < 256; i++) {
    var hh = 96 + n[i] * 58, g2 = g.createLinearGradient(0, H, 0, H - hh);
    g2.addColorStop(0, 'rgba(112,88,56,0.5)'); g2.addColorStop(0.45, 'rgba(120,96,62,0.24)'); g2.addColorStop(1, 'rgba(120,96,62,0)');
    g.fillStyle = g2; g.fillRect(i * 8, H - hh, 8, hh);
  }
  dsGrain(g, W, H, 26000, 2, 'rgba(96,82,60,0.09)', 'rgba(255,252,244,0.13)', R);
  return tex(o.c);
}

/* taş örgü: ölçüsü cepheyle aynı, sıra yüksekliği 42 cm */
function blocksTexture() {
  var W = 2048, H = 1024, R = dsSeed(902), o = canvas2d(W, H), g = o.g, rows = 11, rh = H / rows, r, x, w, i;
  g.fillStyle = '#8d8069'; g.fillRect(0, 0, W, H);
  for (r = 0; r < rows; r++) {
    var cuts = [], sum = 0; while (sum < W - 90) { w = 105 + R() * 130; cuts.push(w); sum += w; }
    var fit = W / sum, off = R() * 200; x = off;
    cuts.forEach(function (q) {
      var bw = q * fit, v = 196 + R() * 38 | 0, warm = 0.90 + R() * 0.05, y = r * rh, j = 1.5 + R() * 1.5, a, b;
      [x, x - W].forEach(function (bx) {
        if (bx > W || bx + bw < 0) return;
        g.fillStyle = 'rgb(' + v + ',' + (v * (warm + 0.03) | 0) + ',' + (v * (warm - 0.06) | 0) + ')';
        g.beginPath(); g.moveTo(bx + j + 3, y + j); g.lineTo(bx + bw - j - 4, y + j + 1); g.lineTo(bx + bw - j, y + 7); g.lineTo(bx + bw - j - 1, y + rh - 6); g.lineTo(bx + bw - 7, y + rh - j); g.lineTo(bx + 6, y + rh - j - 1); g.lineTo(bx + j, y + rh - 8); g.lineTo(bx + j + 1, y + 6); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,250,236,0.22)'; g.fillRect(bx + 6, y + j + 1, bw - 13, 3);
        g.fillStyle = 'rgba(74,60,40,0.22)'; g.fillRect(bx + 6, y + rh - j - 5, bw - 13, 4);
      });
      x += bw;
    });
  }
  var tone = dsTone(W, H, 4, [128, 118, 100], [255, 255, 255], [[7, 4, 0.3], [21, 11, 0.24], [70, 36, 0.2]], R);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.42; g.drawImage(tone.c, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  for (i = 0; i < 260; i++) { x = R() * W; w = R() * H; g.fillStyle = 'rgba(82,68,48,' + (0.1 + R() * 0.2).toFixed(2) + ')'; g.beginPath(); g.ellipse(x, w, 1.5 + R() * 5, 1 + R() * 3, R() * 3, 0, 6.283); g.fill(); }
  dsGrain(g, W, H, 24000, 2, 'rgba(80,68,48,0.12)', 'rgba(255,250,238,0.12)', R);
  return tex(o.c);
}

/* düz sıva: 2 m x 2 m, iki yönde döşenir (alçak duvar ve editördeki düz duvarlar) */
function plainPlasterTexture() {
  var S = 512, R = dsSeed(77), o = dsTone(S, S, 2, [194, 172, 134], [222, 203, 166], [[3, 3, 0.26], [8, 8, 0.2], [26, 26, 0.16]], R), g = o.g, i;
  g.lineCap = 'round';
  for (i = 0; i < 90; i++) {
    var x = R() * S, y = R() * S, len = 30 + R() * 80, t = (R() - 0.5) * 30;
    g.strokeStyle = (R() < 0.5 ? 'rgba(120,98,66,' : 'rgba(250,238,208,') + '0.06)'; g.lineWidth = 3 + R() * 8;
    dsWrap(S, S, x, y, len, function (a, b) { g.beginPath(); g.moveTo(a, b); g.lineTo(a + len, b + t); g.stroke(); });
  }
  dsGrain(g, S, S, 9000, 1.6, 'rgba(96,78,50,0.11)', 'rgba(255,246,222,0.12)', R);
  return tex(o.c);
}

// kum zemin: 5 m x 5 m
function sandFloorTexture() {
  var S = 1024, R = dsSeed(3301), o = dsTone(S, S, 2, [178, 151, 108], [208, 184, 141], [[3, 4, 0.2], [7, 6, 0.16]], R), g = o.g, i, x, y, r;
  for (i = 0; i < 1500; i++) {                      // kum üstünde rastgele koyuluk
    x = R() * S; y = R() * S; r = 6 + R() * 26; var rot = R() * 3.14, dk = R() < 0.55;
    dsWrap(S, S, x, y, r, function (a, b) { g.fillStyle = dk ? 'rgba(128,100,62,0.045)' : 'rgba(244,226,188,0.05)'; g.beginPath(); g.ellipse(a, b, r, r * 0.45, rot, 0, 6.283); g.fill(); });
  }
  for (i = 0; i < 620; i++) {                       // ince çakıl
    x = R() * S; y = R() * S; r = 0.9 + R() * R() * 3.4; var v = 150 + R() * 66 | 0;
    dsWrap(S, S, x, y, r + 3, function (a, b) {
      g.fillStyle = 'rgba(86,66,40,0.38)'; g.beginPath(); g.ellipse(a + r * 0.4, b + r * 0.5, r * 1.1, r * 0.8, 0, 0, 6.283); g.fill();
      g.fillStyle = 'rgb(' + v + ',' + (v * 0.88 | 0) + ',' + (v * 0.69 | 0) + ')'; g.beginPath(); g.ellipse(a, b, r, r * 0.75, i, 0, 6.283); g.fill();
    });
  }
  dsGrain(g, S, S, 42000, 1.8, 'rgba(98,76,44,0.13)', 'rgba(250,234,198,0.13)', R);
  return tex(o.c);
}

// taş döşeme: 4 m x 4 m, derzleri kumla dolu
function pavingTexture() {
  var S = 1024, R = dsSeed(615), o = canvas2d(S, S), g = o.g, rows = 7, rh = S / rows, r, x;
  g.fillStyle = '#b89d70'; g.fillRect(0, 0, S, S);
  for (r = 0; r < rows; r++) {
    var cuts = [], sum = 0, w; while (sum < S - 100) { w = 120 + R() * 150; cuts.push(w); sum += w; }
    x = R() * 160;
    cuts.forEach(function (q) {
      var bw = q * S / sum, v = 172 + R() * 34 | 0, c = [4 + R() * 9, 4 + R() * 9, 4 + R() * 9, 4 + R() * 9], y = r * rh;
      [x, x - S].forEach(function (b) {
        g.fillStyle = 'rgb(' + v + ',' + (v * 0.92 | 0) + ',' + (v * 0.78 | 0) + ')';
        g.beginPath(); g.moveTo(b + 4 + c[0], y + 4); g.lineTo(b + bw - 4 - c[1], y + 4); g.lineTo(b + bw - 4, y + 4 + c[1]); g.lineTo(b + bw - 4, y + rh - 4 - c[2]); g.lineTo(b + bw - 4 - c[2], y + rh - 4); g.lineTo(b + 4 + c[3], y + rh - 4); g.lineTo(b + 4, y + rh - 4 - c[3]); g.lineTo(b + 4, y + 4 + c[0]); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(86,68,42,0.35)'; g.lineWidth = 2; g.stroke();
      });
      x += bw;
    });
  }
  var tone = dsTone(S, S, 2, [150, 136, 110], [255, 255, 255], [[5, 5, 0.3], [17, 17, 0.26], [60, 60, 0.2]], R);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.5; g.drawImage(tone.c, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  dsGrain(g, S, S, 26000, 1.8, 'rgba(84,68,42,0.13)', 'rgba(250,238,210,0.13)', R);
  return tex(o.c);
}

// tahta: 1 m x 1 m, damarı dikey
function planksTexture() {
  var S = 512, R = dsSeed(58), o = canvas2d(S, S), g = o.g, n = 6, pw = S / n, i, k, y;
  for (i = 0; i < n; i++) {
    var v = 190 + R() * 40 | 0; g.fillStyle = 'rgb(' + v + ',' + (v * 0.94 | 0) + ',' + (v * 0.84 | 0) + ')'; g.fillRect(i * pw, 0, pw, S);
    for (k = 0; k < 15; k++) {
      var x = i * pw + 5 + R() * (pw - 10), amp = 1 + R() * 3, ph = R() * 6.28, fr = 1 + (R() * 2 | 0);
      g.strokeStyle = (R() < 0.7 ? 'rgba(82,64,44,' : 'rgba(255,246,226,') + (0.1 + R() * 0.17).toFixed(2) + ')'; g.lineWidth = 0.8 + R() * 1.8;
      g.beginPath(); for (y = 0; y <= S; y += 32) g.lineTo(x + Math.sin(y / S * 6.2832 * fr + ph) * amp, y); g.stroke();
    }
    if (R() < 0.6) { g.fillStyle = 'rgba(78,50,26,0.6)'; g.beginPath(); g.ellipse(i * pw + pw / 2, 60 + R() * 390, 5, 9, 0, 0, 6.283); g.fill(); }
    g.fillStyle = 'rgba(40,25,12,0.82)'; g.fillRect(i * pw, 0, 3, S); g.fillStyle = 'rgba(255,240,212,0.2)'; g.fillRect(i * pw + 3, 0, 2, S);
  }
  dsGrain(g, S, S, 6000, 1.6, 'rgba(70,46,22,0.12)', 'rgba(255,242,216,0.1)', R);
  return tex(o.c);
}
// boyalı düz yüzeylere hafif kir: 1 m x 1 m
function grainTexture() {
  var S = 256, R = dsSeed(21), o = dsTone(S, S, 1, [214, 210, 202], [255, 254, 250], [[4, 4, 0.24], [13, 13, 0.2], [50, 50, 0.2]], R);
  dsGrain(o.g, S, S, 2600, 1.4, 'rgba(70,60,44,0.12)', 'rgba(255,255,255,0.14)', R);
  return tex(o.c);
}
/* sıvası dökülmüş yer: altından kerpiç görünür. İki ayrı şekil yan yana, her biri 1,5 m x 0,75 m */
function patchTexture() {
  var o = canvas2d(1024, 256), g = o.g, R = dsSeed(640), k, bx, by, row, v, a;
  for (k = 0; k < 2; k++) {
    var cx = 256 + k * 512, cy = 128; a = [R() * 6, R() * 6, R() * 6, R() * 6];
    g.save(); dsBlob(g, cx, cy, 246, 122, a); g.fillStyle = 'rgb(188,174,148)'; g.fill();             // kırık sıva kenarı
    dsBlob(g, cx, cy + 1, 240, 118, a); g.clip();
    g.fillStyle = '#93826a'; g.fillRect(cx - 256, 0, 512, 256);
    for (by = 0, row = 0; by < 256; by += 34, row++) for (bx = cx - 290 + (row % 2) * 41; bx < cx + 256; bx += 82) {
      v = 150 + R() * 40 | 0; g.fillStyle = 'rgb(' + v + ',' + (v * 0.84 | 0) + ',' + (v * 0.65 | 0) + ')'; g.fillRect(bx + R() * 3, by + R() * 3, 75, 28);
      g.fillStyle = 'rgba(255,240,210,0.14)'; g.fillRect(bx + 3, by + 3, 70, 3); g.fillStyle = 'rgba(60,44,26,0.28)'; g.fillRect(bx + 2, by + 25, 73, 4);
    }
    g.shadowColor = 'rgba(40,28,14,0.9)'; g.shadowBlur = 14; g.shadowOffsetY = 8; g.lineWidth = 8; g.strokeStyle = 'rgba(96,78,54,0.9)'; dsBlob(g, cx, cy, 242, 118, a); g.stroke();
    g.restore();
  }
  var t = tex(o.c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
/* zemin lekesi: kenarı eriyen toprak ve çakıl. Solda koyu toprak, sağda çakıl */
function dirtTexture() {
  var o = canvas2d(1024, 512), g = o.g, R = dsSeed(77123), i, k, x, y, r, a, d;
  for (k = 0; k < 2; k++) {
    for (i = 0; i < 46; i++) {
      a = R() * 6.283; d = Math.sqrt(R()) * 150 * (0.7 + 0.3 * Math.sin(a * 2 + k * 2)); x = 256 + k * 512 + Math.cos(a) * d; y = 256 + Math.sin(a) * d; r = 40 + R() * 55;
      var gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, k ? 'rgba(150,126,88,0.13)' : 'rgba(140,115,78,0.17)'); gr.addColorStop(1, k ? 'rgba(150,126,88,0)' : 'rgba(140,115,78,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (i = 0; i < (k ? 520 : 90); i++) {
      a = R() * 6.283; d = Math.pow(R(), 1.15) * 215; x = 256 + k * 512 + Math.cos(a) * d; y = 256 + Math.sin(a) * d; r = 1.2 + R() * R() * 6.5; var v = 138 + R() * 70 | 0;
      g.fillStyle = 'rgba(70,52,30,0.5)'; g.beginPath(); g.ellipse(x + r * 0.45, y + r * 0.55, r * 1.1, r * 0.85, 0, 0, 6.283); g.fill();
      g.fillStyle = 'rgb(' + v + ',' + (v * 0.89 | 0) + ',' + (v * 0.72 | 0) + ')'; g.beginPath(); g.ellipse(x, y, r, r * (0.6 + R() * 0.35), R() * 3, 0, 6.283); g.fill();
    }
  }
  var t = tex(o.c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
// palmiye yaprağı: solda sap, sağda uç
function frondTexture() {
  var o = canvas2d(512, 128), g = o.g, R = dsSeed(9), i, s;
  for (i = 0; i < 64; i++) for (s = -1; s <= 1; s += 2) {
    var t = i / 63, x = 16 + t * 470, l = 60 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.16)), v = 0.8 + R() * 0.35;
    g.strokeStyle = 'rgb(' + (128 * v | 0) + ',' + (152 * v | 0) + ',' + (78 * v | 0) + ')'; g.lineWidth = 5.5;
    g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + 12, 64 + s * l * 0.5, x + 24 + R() * 8, 64 + s * l); g.stroke();
  }
  g.strokeStyle = '#a9a064'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 64); g.lineTo(500, 64); g.stroke();
  var t2 = tex(o.c); t2.wrapS = t2.wrapT = THREE.ClampToEdgeWrapping; return t2;
}

// emaye tabela: harf ve ok. dir -1 sol, 1 sağ, 0 oksuz
function signTexture(ch, dir) {
  var W = dir ? 512 : 256, H = 256, o = canvas2d(W, H), g = o.g, R = dsSeed(ch.charCodeAt(0) * 31 + dir + 5), i, x, y, r, gr;
  g.fillStyle = ch === 'B' ? '#2c5a5e' : '#8f3a28'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#e9dfc6'; g.lineWidth = 7; g.strokeRect(15, 15, W - 30, H - 30);
  g.fillStyle = '#efe6cf'; g.font = 'bold 184px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(ch, dir ? (dir > 0 ? 140 : W - 140) : W / 2, H / 2 + 10);
  if (dir) { g.save(); g.translate(dir > 0 ? 350 : W - 350, H / 2); g.scale(dir, 1); g.beginPath(); g.moveTo(-86, -17); g.lineTo(22, -17); g.lineTo(22, -54); g.lineTo(92, 0); g.lineTo(22, 54); g.lineTo(22, 17); g.lineTo(-86, 17); g.closePath(); g.fill(); g.restore(); }
  for (i = 0; i < 26; i++) {                        // kenardan paslanma
    x = R() < 0.5 ? R() * W : (R() < 0.5 ? 0 : W); y = x > 0 && x < W ? (R() < 0.5 ? 0 : H) : R() * H; r = 5 + R() * 20;
    gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, 'rgba(84,46,22,0.9)'); gr.addColorStop(0.6, 'rgba(116,64,30,0.5)'); gr.addColorStop(1, 'rgba(116,64,30,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  [[28, 28], [W - 28, 28], [28, H - 28], [W - 28, H - 28]].forEach(function (p) { g.fillStyle = '#3a2c1e'; g.beginPath(); g.arc(p[0], p[1], 6, 0, 6.283); g.fill(); });
  dsGrain(g, W, H, 1400, 2, 'rgba(30,20,12,0.14)', 'rgba(255,248,230,0.09)', R);
  var t = tex(o.c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

// bomba bölgesinin yere sürülmüş boyası: çerçeve, köşe taraması ve harf; yer yer aşınmış
function sitePaintTexture(ch, w, d, color) {
  var P = 1024 / w, W = 1024, H = Math.round(d * P), o = canvas2d(W, H), g = o.g, R = dsSeed(ch.charCodeAt(0) * 7), c = color || (ch === 'B' ? '#2f6468' : '#a5402b'), t = 0.15 * P, i, x, y;
  g.strokeStyle = c; g.lineWidth = t; g.strokeRect(t / 2 + 4, t / 2 + 4, W - t - 8, H - t - 8);
  [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]].forEach(function (q) {
    g.save(); g.translate(q[0], q[1]); g.scale(q[2], q[3]); g.lineWidth = 0.13 * P;
    for (i = 1; i < 4; i++) { g.beginPath(); g.moveTo(t, t + i * 0.36 * P); g.lineTo(t + i * 0.36 * P, t); g.stroke(); }
    g.restore();
  });
  g.lineWidth = 0.13 * P; g.beginPath(); g.arc(W / 2, H / 2, 1.55 * P, 0, 6.283); g.stroke();
  g.fillStyle = c; g.font = 'bold ' + Math.round(2.35 * P) + 'px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, W / 2, H / 2 + 0.12 * P);
  g.globalCompositeOperation = 'destination-out';
  for (i = 0; i < 5200; i++) { g.fillStyle = 'rgba(0,0,0,' + (0.2 + R() * 0.7).toFixed(2) + ')'; x = R() * W; y = R() * H; g.beginPath(); g.ellipse(x, y, 1 + R() * R() * 9, 1 + R() * R() * 6, R() * 3, 0, 6.283); g.fill(); }
  for (i = 0; i < 46; i++) { x = R() * W; y = R() * H; g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 2 + R() * 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 300, y + (R() - 0.5) * 300); g.stroke(); }
  var tx = tex(o.c); tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping; return tx;
}
// Kervan'ın bomba bölgesi: çizgili geniş kenar, hafif renkli zemin, içi dolu yuvarlakta harf. marks: harflerin yeri [dx, dz, çap] metre, bölgenin ortasına göre
function siteMarkTexture(ch, w, d, marks) {
  var P = 1024 / w, W = 1024, H = Math.round(d * P), o = canvas2d(W, H), g = o.g, R = dsSeed(ch.charCodeAt(0) * 7), c = ch === 'B' ? '#0f7390' : '#c93a1d', e = '#f6ead0', b = 0.46 * P, l = 0.07 * P, i, x, y;
  g.globalAlpha = 0.2; g.fillStyle = c; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(W - b, b, -(W - 2 * b), H - 2 * b); g.clip();
  g.fillStyle = c; g.fillRect(0, 0, W, H); g.fillStyle = e;
  for (i = -H; i < W; i += 0.9 * P) { g.beginPath(); g.moveTo(i, H); g.lineTo(i + 0.36 * P, H); g.lineTo(i + 0.36 * P + H, 0); g.lineTo(i + H, 0); g.closePath(); g.fill(); }
  g.restore();
  g.strokeStyle = e; g.lineWidth = l; g.strokeRect(l / 2, l / 2, W - l, H - l); g.strokeRect(b, b, W - 2 * b, H - 2 * b);
  marks.forEach(function (m) {
    var cx = W / 2 + m[0] * P, cy = H / 2 + m[1] * P, r = m[2] * P / 2;
    g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.fill();
    g.strokeStyle = e; g.lineWidth = r * 0.09; g.beginPath(); g.arc(cx, cy, r * 0.88, 0, 6.283); g.stroke();
    g.fillStyle = e; g.font = 'bold ' + Math.round(r * 1.42) + 'px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, cx, cy + r * 0.08);
  });
  g.globalCompositeOperation = 'destination-out';
  for (i = 0; i < 3000; i++) { g.fillStyle = 'rgba(0,0,0,' + (0.1 + R() * 0.45).toFixed(2) + ')'; x = R() * W; y = R() * H; g.beginPath(); g.ellipse(x, y, 1 + R() * R() * 7, 1 + R() * R() * 5, R() * 3, 0, 6.283); g.fill(); }
  for (i = 0; i < 20; i++) { x = R() * W; y = R() * H; g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2 + R() * 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 260, y + (R() - 0.5) * 260); g.stroke(); }
  var tx = tex(o.c); tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping; return tx;
}
// duvara asılan bölge bayrağı: açık yuvarlakta büyük harf, altı çatal kesim
function bannerTexture(ch) {
  var W = 256, H = 448, o = canvas2d(W, H), g = o.g, R = dsSeed(ch.charCodeAt(0) * 53), c = ch === 'B' ? '#17647c' : '#b5371f', e = '#f3e7cc', i, x;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(W / 2, H - 62); g.lineTo(0, H); g.closePath(); g.save(); g.clip();
  g.fillStyle = c; g.fillRect(0, 0, W, H);
  g.fillStyle = e; g.fillRect(14, 0, 7, H); g.fillRect(W - 21, 0, 7, H); g.fillRect(0, 22, W, 8); g.fillRect(0, 38, W, 4);
  g.beginPath(); g.arc(W / 2, 166, 92, 0, 6.283); g.fill();
  g.fillStyle = c; g.font = 'bold 160px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, W / 2, 176);
  g.fillStyle = e; for (i = 0; i < 5; i++) { x = 48 + i * 40; g.beginPath(); g.moveTo(x, 286); g.lineTo(x + 15, 308); g.lineTo(x, 330); g.lineTo(x - 15, 308); g.closePath(); g.fill(); }
  for (i = 0; i < 7; i++) { x = R() * W; var gr = g.createLinearGradient(x - 26, 0, x + 26, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, i % 2 ? 'rgba(20,10,5,0.20)' : 'rgba(255,245,220,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - 26, 0, 52, H); }
  dsGrain(g, W, H, 2600, 1.6, 'rgba(30,18,10,0.13)', 'rgba(255,246,226,0.10)', R);
  g.restore();
  var t = tex(o.c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
// duvar sarmaşığı: solda yalnız yaprak, sağda çiçekli öbek
function vineTexture() {
  var S = 512, o = canvas2d(S * 2, S), g = o.g, R = dsSeed(2024), k, i, j;
  g.fillStyle = 'rgba(96,126,60,0.03)'; g.fillRect(0, 0, S * 2, S);      // yaprak kenarı uzaktan kararmasın
  for (k = 0; k < 2; k++) {
    for (i = 0; i < 300; i++) {
      var a = R() * 6.283, d = Math.sqrt(R()) * 205 * (0.8 + 0.2 * Math.sin(a * 3 + k)), x = k * S + S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d, l = 17 + R() * 15, v = 0.45 + i / 300 * 0.55 + R() * 0.12;
      g.save(); g.translate(x, y); g.rotate(R() * 6.283);
      g.fillStyle = 'rgb(' + (118 * v | 0) + ',' + (152 * v | 0) + ',' + (74 * v | 0) + ')'; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.2, -l * 0.62, l, 0); g.quadraticCurveTo(-l * 0.2, l * 0.62, -l, 0); g.fill();
      g.strokeStyle = 'rgba(210,222,160,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore();
    }
    if (k) for (i = 0; i < 62; i++) {
      a = R() * 6.283; d = Math.sqrt(R()) * 195; x = S + S / 2 + Math.cos(a) * d; y = S / 2 + Math.sin(a) * d; v = 0.75 + R() * 0.35;
      for (j = 0; j < 3; j++) { g.save(); g.translate(x, y); g.rotate(i + j * 2.09); g.fillStyle = 'rgb(' + Math.min(255, 222 * v | 0) + ',' + (72 * v + j * 8 | 0) + ',' + (128 * v | 0) + ')'; g.beginPath(); g.ellipse(10, 0, 12, 8, 0, 0, 6.283); g.fill(); g.restore(); }
      g.fillStyle = '#f6e6a8'; g.beginPath(); g.arc(x, y, 3, 0, 6.283); g.fill();
    }
  }
  var t = tex(o.c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
// lambanın çevresindeki yumuşak ışık
function haloTexture() {
  var o = canvas2d(64, 64), g = o.g, r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.18, 'rgba(255,255,255,0.42)'); r.addColorStop(0.5, 'rgba(255,255,255,0.10)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return tex(o.c);
}
