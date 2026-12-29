/* BASIC-STRIKE · Kar dokusu
   Hafif dalgalı, yer yer basılmış kar. 5 m x 5 m. */
'use strict';

function snowTexture() {
  var S = 1024, R = dsSeed(8807), o = dsTone(S, S, 2, [204, 214, 226], [232, 238, 245], [[3, 4, 0.2], [8, 7, 0.14]], R), g = o.g, i, x, y, r, a;
  for (i = 0; i < 420; i++) {                       // rüzgârın bıraktığı yumuşak dalga
    x = R() * S; y = R() * S; r = 14 + R() * 46; a = 0.25 + (R() - 0.5) * 0.5;
    (function (dk, r, a) { dsWrap(S, S, x, y, r, function (p, q) { g.fillStyle = dk ? 'rgba(150,170,196,0.05)' : 'rgba(255,255,255,0.07)'; g.beginPath(); g.ellipse(p, q, r, r * 0.3, a, 0, 6.283); g.fill(); }); })(R() < 0.5, r, a);
  }
  for (i = 0; i < 260; i++) {                       // küçük topak ve gölgesi
    x = R() * S; y = R() * S; r = 1.5 + R() * R() * 6;
    dsWrap(S, S, x, y, r + 4, function (p, q) { g.fillStyle = 'rgba(128,150,180,0.20)'; g.beginPath(); g.ellipse(p + r * 0.4, q + r * 0.5, r * 1.1, r * 0.8, 0, 0, 6.283); g.fill(); g.fillStyle = 'rgba(250,252,255,0.55)'; g.beginPath(); g.ellipse(p, q, r, r * 0.75, 0, 0, 6.283); g.fill(); });
  }
  dsGrain(g, S, S, 30000, 1.6, 'rgba(120,142,172,0.10)', 'rgba(255,255,255,0.22)', R);
  return tex(o.c);
}
