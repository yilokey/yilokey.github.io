/* BASIC-STRIKE · Dokular: bombalar
   Bomba gövdelerinin boyası, yazısı ve şeritleri. Soldan sağa gövdeyi dolanır, yukarısı bombanın üstüdür. */
'use strict';

var NADE_PAINT = {
  he:    { base: '#596238', dark: '#3f4727', text: '#e3c640', label: 'FRAG', sub: 'EXPLOSIVE', band: '#d9b72f' },
  flash: { base: '#8f999f', dark: '#5d666c', text: '#eef4f8', label: 'FLASHBANG', sub: 'STUN', band: '#4f9fd8' },
  smoke: { base: '#4b535a', dark: '#30363b', text: '#e9edef', label: 'SMOKE', sub: 'SCREENING', band: '#c4cbd0' }
};
function nadeTexture(id) {
  var P = NADE_PAINT[id], c = document.createElement('canvas'), W = 512, H = 256, i, k; c.width = W; c.height = H;
  var x = c.getContext('2d');
  x.fillStyle = P.base; x.fillRect(0, 0, W, H);
  // boya dokusu: ince benekler ve dikine aşınma
  for (i = 0; i < 900; i++) {
    x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.07)';
    x.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
  for (i = 0; i < 16; i++) { x.fillStyle = 'rgba(220,226,230,0.16)'; x.fillRect(Math.random() * W, Math.random() * H, 1.2, 6 + Math.random() * 22); }
  if (id === 'flash') {
    // delikli çelik gömlek
    for (k = 0; k < 3; k++) for (i = 0; i < 8; i++) {
      var hx = (i + (k % 2) * 0.5) * 64 + 16, hy = 92 + k * 46;
      x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.ellipse(hx, hy + 1.6, 16, 14.5, 0, 0, 7); x.fill();
      x.fillStyle = '#15181a'; x.beginPath(); x.ellipse(hx, hy, 15, 13.5, 0, 0, 7); x.fill();
    }
    x.fillStyle = P.band; x.fillRect(0, 34, W, 26);
    x.fillStyle = P.text; x.font = '700 21px Arial, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center';
    for (i = 0; i < 3; i++) x.fillText(P.label, i * 170 + 86, 48);
  } else {
    x.fillStyle = P.band;
    if (id === 'smoke') { x.fillRect(0, 26, W, 30); x.fillRect(0, 206, W, 8); } else { x.fillRect(0, 62, W, 7); }
    x.textBaseline = 'middle'; x.textAlign = 'center';
    for (i = 0; i < 2; i++) {
      x.fillStyle = P.text; x.font = '700 ' + (id === 'smoke' ? 44 : 46) + 'px Arial, sans-serif'; x.fillText(P.label, 128 + i * 256, 118);
      x.font = '700 19px Arial, sans-serif'; x.fillText(P.sub, 128 + i * 256, 158);
    }
  }
  // kenarlarda birikmiş gölge
  var g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0.38)'); g.addColorStop(0.10, 'rgba(0,0,0,0)'); g.addColorStop(0.88, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.42)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; t.encoding = THREE.sRGBEncoding;
  return t;
}
