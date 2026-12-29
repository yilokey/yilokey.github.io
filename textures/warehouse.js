/* BASIC-STRIKE · Dokular: depo
   Aim Redline: boyalı tuğla, perdahlı beton, sac levha (rengini harita verir), tehlike şeridi ve silah silüeti. Tuğla ve beton brick.js'teki ortak üreticilerden gelir. */
'use strict';

function brickWhiteTexture() { return brickTexture(4410, [[222, 217, 205, 0.5], [212, 207, 194, 0.3], [229, 225, 214, 0.2]], '196,190,176', 'rgba(164,104,82,0.75)'); }
function warehouseFloorTexture() { return slabTexture(9307, [150, 148, 141], [188, 185, 177], false); }

function metalCrateTexture() {
  var S = 512, R = dsSeed(3107), o = dsTone(S, S, 2, [206, 208, 204], [250, 250, 246], [[4, 3, 0.22], [11, 11, 0.18], [44, 44, 0.16]], R), g = o.g, i, x, y, h, gr;
  for (i = 0; i < 26; i++) {                        // yağmur ve pas akıntısı
    x = R() * S; y = R() * S; h = 40 + R() * 150; gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(118,74,44,' + (0.12 + R() * 0.16).toFixed(2) + ')'); gr.addColorStop(1, 'rgba(118,74,44,0)');
    g.fillStyle = gr; dsWrap(S, S, x, y, h, function (a, b) { g.save(); g.translate(0, b - y); g.fillRect(a, y, 2 + (i % 4) * 2, h); g.restore(); });
  }
  for (i = 0; i < 60; i++) { x = R() * S; y = R() * S; g.strokeStyle = 'rgba(60,58,52,0.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 70, y + (R() - 0.5) * 26); g.stroke(); }      // çizik
  dsGrain(g, S, S, 8000, 1.4, 'rgba(56,56,50,0.10)', 'rgba(255,255,255,0.12)', R);
  return tex(o.c);
}
function hazardTexture() {
  var o = canvas2d(128, 128), g = o.g, i;
  g.fillStyle = '#191b1d'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#e2b72c';
  g.save(); g.translate(64, 64); g.rotate(-0.785);
  for (i = -5; i <= 5; i++) g.fillRect(i * 32 - 8, -110, 16, 220);
  g.restore();
  for (i = 0; i < 380; i++) {
    g.fillStyle = 'rgba(120,120,116,' + (0.05 + Math.random() * 0.25).toFixed(2) + ')';
    g.fillRect(Math.random() * 128, Math.random() * 128, 1.5 + Math.random() * 3, 1.5 + Math.random() * 3);
  }
  return tex(o.c);
}
function weaponDecalTexture() {
  var o = canvas2d(256, 256), g = o.g, i;
  g.clearRect(0, 0, 256, 256);
  function rifle(cx, cy, s, rot) {
    g.save(); g.translate(cx, cy); g.rotate(rot);
    g.fillStyle = 'rgba(40,42,44,0.72)';
    g.fillRect(-s * 0.50, -s * 0.05, s * 0.62, s * 0.10);
    g.fillRect(-s * 0.50, -s * 0.17, s * 0.15, s * 0.15);
    g.fillRect(s * 0.10, -s * 0.025, s * 0.42, s * 0.05);
    g.fillRect(s * 0.00, s * 0.05, s * 0.09, s * 0.19);
    g.fillRect(s * 0.06, -s * 0.11, s * 0.16, s * 0.06);
    g.fillRect(s * 0.42, -s * 0.035, s * 0.14, s * 0.03);
    g.restore();
  }
  for (i = 0; i < 3; i++) rifle(64 + (i % 2) * 118, 74 + i * 54, 78, -0.12 + i * 0.1);
  rifle(78, 208, 70, 0.16);
  return tex(o.c);
}
