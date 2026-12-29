/* BASIC-STRIKE · Dokular: kırmızı tuğla ve karo
   Kaldrix haritası. */
'use strict';

function brickRedTexture() {
  var o = canvas2d(512, 512), g = o.g, i, row, col, x, y, bw = 128, bh = 64;
  g.fillStyle = '#b8b1a4'; g.fillRect(0, 0, 512, 512);
  for (row = 0; row < 8; row++) {
    var off = (row % 2) * (bw / 2);
    for (col = -1; col < 5; col++) {
      x = col * bw + off; y = row * bh;
      var sh = 0.86 + Math.random() * 0.26;
      var rr = Math.round(150 * sh), gg = Math.round(66 * sh), bb = Math.round(50 * sh);
      if (Math.random() < 0.18) { rr = Math.round(120 * sh); gg = Math.round(58 * sh); bb = Math.round(46 * sh); }
      g.fillStyle = 'rgb(' + rr + ',' + gg + ',' + bb + ')';
      g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      g.fillStyle = 'rgba(255,220,200,0.16)'; g.fillRect(x + 3, y + 3, bw - 6, 3);
      g.fillStyle = 'rgba(60,26,18,0.28)'; g.fillRect(x + 3, y + bh - 7, bw - 6, 4);
      if (Math.random() < 0.25) {
        g.fillStyle = 'rgba(70,34,24,0.16)';
        g.beginPath(); g.arc(x + 14 + Math.random() * (bw - 28), y + 10 + Math.random() * (bh - 20), 3 + Math.random() * 6, 0, 6.283); g.fill();
      }
    }
  }
  for (i = 0; i < 7000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(60,30,22,0.06)' : 'rgba(255,235,220,0.05)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6);
  }
  return tex(o.c);
}
function tileFloorTexture() {
  var o = canvas2d(512, 512), g = o.g, i, row, col, x, y, cs = 64;
  g.fillStyle = '#7c7d79'; g.fillRect(0, 0, 512, 512);
  for (row = 0; row < 8; row++) {
    for (col = 0; col < 8; col++) {
      x = col * cs; y = row * cs;
      var sh = 0.94 + Math.random() * 0.08;
      g.fillStyle = 'rgb(' + Math.round(168 * sh) + ',' + Math.round(169 * sh) + ',' + Math.round(165 * sh) + ')';
      g.fillRect(x + 2, y + 2, cs - 4, cs - 4);
      g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + 2, y + 2, cs - 4, 2);
      g.fillStyle = 'rgba(52,54,52,0.18)'; g.fillRect(x + 2, y + cs - 4, cs - 4, 2);
    }
  }
  for (i = 0; i < 22; i++) {
    var rx = Math.random() * 512, ry = Math.random() * 512, rr = 26 + Math.random() * 80;
    var grd = g.createRadialGradient(rx, ry, 2, rx, ry, rr);
    grd.addColorStop(0, Math.random() < 0.55 ? 'rgba(120,122,118,0.14)' : 'rgba(220,220,214,0.15)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(rx, ry, rr, 0, 6.283); g.fill();
  }
  for (i = 0; i < 9000; i++) {
    g.fillStyle = Math.random() < 0.55 ? 'rgba(80,82,78,0.07)' : 'rgba(240,240,234,0.07)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6);
  }
  return tex(o.c);
}
