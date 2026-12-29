/* BASIC-STRIKE · Dokular: tuğla ve beton döşeme
   Kaldrix ve Aim Redline. Hepsi dikişsizdir ve sabit tohumla üretilir (yardımcılar: desert.js).
   Tuğla ölçüsü gerçek: 25 x 8,3 cm. Doku 2 m x 2 m'dir. */
'use strict';

// tones: [r, g, b, ağırlık] tuğla renkleri · mortar: harç rengi · chip: dökülen boyanın altından çıkan renk
function brickTexture(seed, tones, mortar, chip) {
  var S = 512, R = dsSeed(seed), o = canvas2d(S, S), g = o.g, cols = 8, rows = 24, bw = S / cols, bh = S / rows, r, c, i, k, t, q;
  g.fillStyle = 'rgb(' + mortar + ')'; g.fillRect(0, 0, S, S);
  dsGrain(g, S, S, 9000, 1.5, 'rgba(60,54,46,0.16)', 'rgba(255,250,240,0.14)', R);
  for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
    q = R(); for (i = 0; i < tones.length - 1 && q > tones[i][3]; i++) q -= tones[i][3];
    t = tones[i]; k = 0.93 + R() * 0.14;
    var x = c * bw + (r % 2) * bw / 2, y = r * bh, j = 1.6 + R() * 0.8, col = 'rgb(' + (t[0] * k | 0) + ',' + (t[1] * k | 0) + ',' + (t[2] * k | 0) + ')', cut = chip && R() < 0.035;
    [x, x - S].forEach(function (b) {
      if (b > S || b + bw < 0) return;
      g.fillStyle = col; g.fillRect(b + j, y + j, bw - j * 2, bh - j * 2);
      g.fillStyle = 'rgba(255,240,222,0.13)'; g.fillRect(b + j, y + j, bw - j * 2, 1.6);
      g.fillStyle = 'rgba(38,22,14,0.22)'; g.fillRect(b + j, y + bh - j - 2, bw - j * 2, 2);
      if (cut) { g.fillStyle = chip; g.beginPath(); g.ellipse(b + bw * 0.4, y + bh * 0.5, bw * 0.22, bh * 0.26, 0.2, 0, 6.283); g.fill(); }
    });
  }
  var tone = dsTone(S, S, 2, [150, 142, 132], [255, 255, 255], [[3, 3, 0.26], [9, 9, 0.2], [40, 40, 0.2]], R);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.4; g.drawImage(tone.c, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  dsGrain(g, S, S, 12000, 1.4, 'rgba(48,30,20,0.14)', 'rgba(255,238,222,0.10)', R);
  return tex(o.c);
}
function brickRedTexture() { return brickTexture(1207, [[158, 98, 78, 0.5], [142, 85, 68, 0.24], [174, 116, 94, 0.16], [108, 72, 63, 0.1]], '168,156,140'); }

/* beton zemin: 4 m x 4 m. Perdahlı, hafif lekeli; joint verilirse ortasından ve kenarından derz geçer */
function slabTexture(seed, lo, hi, joint) {
  var S = 1024, R = dsSeed(seed), o = dsTone(S, S, 2, lo, hi, [[3, 3, 0.2], [7, 7, 0.17], [19, 19, 0.13], [90, 90, 0.1]], R), g = o.g, i, k, x, y;
  g.lineCap = 'round';
  for (i = 0; i < 240; i++) {                       // perdah izi
    var len = 50 + R() * 160, a = R() * 6.283; x = R() * S; y = R() * S;
    g.strokeStyle = (R() < 0.5 ? 'rgba(70,68,62,' : 'rgba(255,252,244,') + (0.02 + R() * 0.03).toFixed(3) + ')'; g.lineWidth = 4 + R() * 16;
    dsWrap(S, S, x, y, len, function (p, q) { g.beginPath(); g.arc(p, q, len, a, a + 0.9); g.stroke(); });
  }
  for (i = 0; i < 700; i++) { x = R() * S; y = R() * S; g.fillStyle = 'rgba(58,54,48,' + (0.1 + R() * 0.22).toFixed(2) + ')'; g.fillRect(x, y, 1 + R() * 2, 1 + R() * 2); }      // gözenek
  g.lineCap = 'butt'; g.lineWidth = 1.2;
  for (i = 0; i < 3; i++) {                         // kılcal çatlak
    x = 160 + R() * 700; y = 100 + R() * 500; g.strokeStyle = 'rgba(62,58,52,0.4)'; g.beginPath(); g.moveTo(x, y);
    for (k = 0; k < 12; k++) { x += (R() - 0.5) * 36; y += 6 + R() * 22; g.lineTo(x, y); } g.stroke();
  }
  if (joint) for (i = 0; i < 2; i++) {
    k = i * S / 2; g.fillStyle = 'rgba(52,48,42,0.62)'; g.fillRect(k, 0, 4, S); g.fillRect(0, k, S, 4);
    g.fillStyle = 'rgba(255,252,240,0.16)'; g.fillRect(k + 4, 0, 2, S); g.fillRect(0, k + 4, S, 2);
  }
  dsGrain(g, S, S, 36000, 1.6, 'rgba(64,60,52,0.12)', 'rgba(255,253,246,0.11)', R);
  return tex(o.c);
}
function tileFloorTexture() { return slabTexture(5521, [158, 151, 138], [196, 189, 175], true); }
