/* BASIC-STRIKE · Dokular: köy
   Sıva, taş döşeme, çim, kesme taş, kiremit, koyu tahta, saman, yaprak, mazgal ve kum torbası (Köy ve Banana). */
'use strict';

function plasterTexture() {
  var o = canvas2d(512, 512), g = o.g, i, x, y, r, grd;
  g.fillStyle = '#ded3bb'; g.fillRect(0, 0, 512, 512);
  for (i = 0; i < 34; i++) {
    x = Math.random() * 512; y = Math.random() * 512; r = 20 + Math.random() * 90;
    grd = g.createRadialGradient(x, y, 2, x, y, r);
    grd.addColorStop(0, Math.random() < 0.5 ? 'rgba(170,150,118,0.18)' : 'rgba(246,240,226,0.22)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
  g.strokeStyle = 'rgba(120,102,80,0.28)'; g.lineWidth = 1.3;
  for (i = 0; i < 8; i++) {
    x = Math.random() * 512; y = Math.random() * 512;
    g.beginPath(); g.moveTo(x, y);
    for (var k = 0; k < 5; k++) { x += rnd(-36, 36); y += rnd(8, 36); g.lineTo(x, y); }
    g.stroke();
  }
  for (i = 0; i < 9000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(120,104,82,0.08)' : 'rgba(255,248,232,0.10)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6);
  }
  return tex(o.c);
}
function cobbleTexture() { return settsTexture(2204, 18, [150, 143, 129], [186, 178, 162], '#6f675a'); }
/* taş döşeme: 2,4 m x 2,4 m. rows sıra; her sırada boyu değişen, köşesi yuvarlak taşlar. Hepsi aynı taştan, yalnız koyuluğu oynar */
function settsTexture(seed, rows, lo, hi, joint) {
  var S = 512, R = dsSeed(seed), o = canvas2d(S, S), g = o.g, rh = S / rows, r, i;
  g.fillStyle = joint; g.fillRect(0, 0, S, S); dsGrain(g, S, S, 12000, 1.5, 'rgba(40,34,26,0.3)', 'rgba(190,176,150,0.22)', R);
  for (r = 0; r < rows; r++) {
    var cuts = [], sum = 0, w; while (sum < S - rh * 0.8) { w = rh * (0.95 + R() * 0.75); cuts.push(w); sum += w; }
    var x = R() * rh * 2;
    cuts.forEach(function (q) {
      var bw = q * S / sum, t = R(), k = 0.94 + R() * 0.1, c = lo.map(function (v, n) { return (v + (hi[n] - v) * t) * k | 0; }), y = r * rh + (R() - 0.5) * 1.6, j = 1.4 + R() * 1.1, cr = rh * 0.24;
      [x, x - S].forEach(function (b) {
        if (b > S || b + bw < 0) return;
        function stone(dx, dy, s) { var X = b + j + dx, Y = y + j + dy, W = bw - j * 2 - s, H = rh - j * 2 - s; g.beginPath(); g.moveTo(X + cr, Y); g.lineTo(X + W - cr, Y); g.quadraticCurveTo(X + W, Y, X + W, Y + cr); g.lineTo(X + W, Y + H - cr); g.quadraticCurveTo(X + W, Y + H, X + W - cr, Y + H); g.lineTo(X + cr, Y + H); g.quadraticCurveTo(X, Y + H, X, Y + H - cr); g.lineTo(X, Y + cr); g.quadraticCurveTo(X, Y, X + cr, Y); g.closePath(); g.fill(); }
        g.fillStyle = 'rgba(36,30,22,0.42)'; stone(0.8, 1.4, 0);
        g.fillStyle = 'rgb(' + c + ')'; stone(0, 0, 0);
        g.fillStyle = 'rgba(255,248,230,0.10)'; stone(1.6, 1.4, rh * 0.32);
      });
      x += bw;
    });
  }
  var tone = dsTone(S, S, 2, [160, 150, 132], [255, 255, 255], [[3, 3, 0.26], [9, 9, 0.22], [40, 40, 0.2]], R);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.45; g.drawImage(tone.c, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  dsGrain(g, S, S, 12000, 1.4, 'rgba(60,52,40,0.16)', 'rgba(255,248,232,0.12)', R);
  return tex(o.c);
}
function grassTexture() {
  var S = 512, R = dsSeed(731), o = dsTone(S, S, 2, [104, 112, 70], [142, 144, 94], [[3, 3, 0.26], [8, 8, 0.2], [30, 30, 0.16]], R), g = o.g, i, x, y;
  g.lineWidth = 1.2;
  for (i = 0; i < 5200; i++) { x = R() * S; y = R() * S; g.strokeStyle = R() < 0.5 ? 'rgba(66,76,40,0.32)' : 'rgba(178,176,118,0.28)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 5, y - 2 - R() * 6); g.stroke(); }
  return tex(o.c);
}

function ashlarTexture() {
  var S = 512, R = dsSeed(1450), o = canvas2d(S, S), g = o.g, y = 0, row = 0, hs = [96, 74, 110, 88, 144], i;
  g.fillStyle = '#847863'; g.fillRect(0, 0, S, S);
  for (; row < hs.length; y += hs[row++]) {
    var cuts = [], sum = 0, w, x = R() * 120; while (sum < S - 90) { w = 90 + R() * 110; cuts.push(w); sum += w; }
    cuts.forEach(function (q) {
      var bw = q * S / sum, v = 158 + R() * 34 | 0, h = hs[row], j = 2 + R() * 1.5;
      [x, x - S].forEach(function (b) {
        if (b > S || b + bw < 0) return;
        g.fillStyle = 'rgb(' + v + ',' + (v * 0.95 | 0) + ',' + (v * 0.85 | 0) + ')'; g.beginPath(); g.moveTo(b + j + 5, y + j); g.lineTo(b + bw - j - 6, y + j + 1); g.lineTo(b + bw - j, y + 9); g.lineTo(b + bw - j - 1, y + h - 8); g.lineTo(b + bw - 9, y + h - j); g.lineTo(b + 8, y + h - j - 1); g.lineTo(b + j, y + h - 10); g.lineTo(b + j + 1, y + 8); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,250,236,0.18)'; g.fillRect(b + 9, y + j + 1, bw - 18, 3); g.fillStyle = 'rgba(56,46,32,0.24)'; g.fillRect(b + 9, y + h - j - 5, bw - 18, 4);
      });
      x += bw;
    });
  }
  var tone = dsTone(S, S, 2, [136, 126, 108], [255, 255, 255], [[3, 3, 0.28], [11, 11, 0.24], [48, 48, 0.22]], R);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.45; g.drawImage(tone.c, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  dsGrain(g, S, S, 10000, 1.6, 'rgba(64,54,40,0.14)', 'rgba(255,250,238,0.12)', R);
  return tex(o.c);
}
function roofTileTexture() {
  var S = 512, R = dsSeed(664), o = canvas2d(S, S), g = o.g, cols = 10, rows = 6, w = S / cols, h = S / rows, r, c, gr;
  for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
    var k = 0.86 + R() * 0.24, t = R() < 0.14 ? [150, 104, 84] : R() < 0.2 ? [196, 146, 114] : [178, 116, 88], x = c * w, y = r * h, f = function (m) { return 'rgb(' + t.map(function (v) { return Math.min(255, v * k * m) | 0; }) + ')'; };
    gr = g.createLinearGradient(x, 0, x + w, 0);    // yuvarlak kiremit: ortası aydınlık, oluğu koyu
    gr.addColorStop(0, f(0.42)); gr.addColorStop(0.2, f(0.86)); gr.addColorStop(0.46, f(1.12)); gr.addColorStop(0.76, f(0.84)); gr.addColorStop(1, f(0.4));
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    gr = g.createLinearGradient(0, y, 0, y + h * 0.3); gr.addColorStop(0, 'rgba(34,18,10,0.62)'); gr.addColorStop(1, 'rgba(34,18,10,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h * 0.3);
    g.fillStyle = 'rgba(255,226,196,0.16)'; g.fillRect(x + w * 0.2, y + h - 4, w * 0.6, 3);
  }
  var tone = dsTone(S, S, 2, [140, 128, 112], [255, 255, 255], [[4, 4, 0.28], [13, 13, 0.24], [50, 50, 0.2]], R);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.4; g.drawImage(tone.c, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  dsGrain(g, S, S, 9000, 1.6, 'rgba(60,40,26,0.16)', 'rgba(220,214,180,0.12)', R);
  return tex(o.c);
}
function doorWoodTexture() {                        // ortak tahta, koyu ceviz boyalı
  var o = canvas2d(512, 512), g = o.g; g.drawImage(planksTexture().image, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = '#8f6a48'; g.fillRect(0, 0, 512, 512);
  return tex(o.c);
}
function streetCobbleTexture() { return settsTexture(3911, 13, [134, 127, 114], [168, 160, 145], '#5f574a'); }
function plasterTintTexture(base, lo, hi) {
  var o = canvas2d(512, 512), g = o.g, i, x, y, r, grd;
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  g.globalAlpha = 0.32;
  for (i = 0; i < 90; i++) {
    x = Math.random() * 512; y = Math.random() * 512; r = 6 + Math.random() * 24;
    grd = g.createRadialGradient(x, y, 2, x, y, r);
    grd.addColorStop(0, Math.random() < 0.55 ? lo : hi);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
  g.globalAlpha = 1;
  for (i = 0; i < 3400; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(120,104,82,0.07)' : 'rgba(255,250,238,0.08)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.7, 1.7);
  }
  return tex(o.c);
}
function grateTexture() {
  var o = canvas2d(128, 128), g = o.g, i;
  g.fillStyle = '#2b2c2c'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#0c0d0d';
  for (i = 0; i < 7; i++) g.fillRect(12 + i * 16, 10, 7, 108);
  g.fillStyle = 'rgba(150,150,144,0.45)';
  g.fillRect(4, 4, 120, 3); g.fillRect(4, 121, 120, 3);
  g.fillRect(4, 4, 3, 120); g.fillRect(121, 4, 3, 120);
  return tex(o.c);
}
function sandbagTexture() {
  var o = canvas2d(256, 256), g = o.g, i, x, y, r, grd;
  g.fillStyle = '#6f6244'; g.fillRect(0, 0, 256, 256);
  for (i = 0; i < 8; i++) {
    g.fillStyle = 'rgba(70,60,38,0.22)'; g.fillRect(0, i * 32 + 5, 256, 3);
    g.fillStyle = 'rgba(176,158,116,0.14)'; g.fillRect(0, i * 32 + 9, 256, 4);
    g.fillStyle = 'rgba(46,38,24,0.6)'; g.fillRect(0, i * 32, 256, 2);
  }
  for (i = 0; i < 2400; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(58,48,30,0.12)' : 'rgba(178,162,120,0.10)';
    g.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 3);
  }
  for (i = 0; i < 12; i++) {
    x = Math.random() * 256; y = Math.random() * 256; r = 8 + Math.random() * 28;
    grd = g.createRadialGradient(x, y, 1, x, y, r);
    grd.addColorStop(0, 'rgba(52,42,26,0.18)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
  return tex(o.c);
}

// saman: 1,5 m x 1,5 m
function strawTexture() {
  var S = 512, R = dsSeed(219), o = dsTone(S, S, 2, [176, 146, 88], [214, 186, 124], [[5, 5, 0.24], [18, 18, 0.2], [60, 60, 0.16]], R), g = o.g, i;
  for (i = 0; i < 5200; i++) {
    var x = R() * S, y = R() * S, l = 10 + R() * 34, a = 1.57 + (R() - 0.5) * 1.5; g.lineWidth = 0.8 + R() * 1.5; g.strokeStyle = R() < 0.45 ? 'rgba(104,76,34,0.36)' : 'rgba(244,222,164,0.34)';
    dsWrap(S, S, x, y, l, function (p, q) { g.beginPath(); g.moveTo(p, q); g.lineTo(p + Math.cos(a) * l, q + Math.sin(a) * l); g.stroke(); });
  }
  return tex(o.c);
}
// yaprak kümesi: ortası sık, kenarı seyrek; rengini harita verir
function foliageTexture() {
  var S = 256, o = canvas2d(S, S), g = o.g, R = dsSeed(5150), i;
  for (i = 0; i < 330; i++) {
    var a = R() * 6.283, d = Math.pow(R(), 0.62) * 108, x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d, v = 0.62 + R() * 0.5, l = 7 + R() * 8;
    g.save(); g.translate(x, y); g.rotate(a + (R() - 0.5) * 2); g.fillStyle = 'rgb(' + (190 * v | 0) + ',' + (204 * v | 0) + ',' + (142 * v | 0) + ')';
    g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * 0.55, l, 0); g.quadraticCurveTo(0, l * 0.55, -l, 0); g.fill(); g.restore();
  }
  var t = tex(o.c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
