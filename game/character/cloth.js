/* BASIC-STRIKE · Karakter: kumaş ve renkler
   Takımların üniforma renkleri, kamuflaj dokusu ve malzemeler. Renk değiştirmek için
   SOLDIER_LOOK tablosuna bak. Ajanların renkleri agents.js dosyasındadır. */
'use strict';

var SOLDIER_LOOK = {
  blue: { camo: ['#4a5361', '#353d49', '#626c7b', '#262c35'], cloth: 0xffffff,
    vest: 0x2b5488, vestDark: 0x1c3455, helmet: 0x2f5c94, bright: 0x4f9be8,
    strap: 0x23272d, pad: 0x1b1e22, boot: 0x1c1b1a, glove: 0x4a5059, hood: 0x4a5361, skin: 0xb98663, lens: 0x6fa3b8 },
  red:  { camo: ['#75654c', '#5a4b35', '#8f7e61', '#3d3324'], cloth: 0xffffff,
    vest: 0x8a3327, vestDark: 0x54221b, helmet: 0x93372a, bright: 0xec6450,
    strap: 0x3a3126, pad: 0x2a241d, boot: 0x3b2e20, glove: 0x564a3b, hood: 0x5d2d25, skin: 0xb98663, lens: 0x8f7a4a }
};

function clothCanvas(size) {
  var c = document.createElement('canvas'); c.width = c.height = size;
  return c;
}
// kenarları birbirine uyan kamuflaj lekeleri + dokuma ipliği
function camoTexture(cols) {
  var N = 256, c = clothCanvas(N), x = c.getContext('2d'), i, k;
  x.fillStyle = cols[0]; x.fillRect(0, 0, N, N);
  for (i = 0; i < 46; i++) {
    x.fillStyle = cols[1 + i % 3];
    var cx = Math.random() * N, cy = Math.random() * N, r = (i % 3 === 2 ? 9 : 17) + Math.random() * 20, pts = [];
    for (k = 0; k < 9; k++) {
      var a = k / 9 * Math.PI * 2, rr = r * (0.55 + Math.random() * 0.75);
      pts.push([Math.cos(a) * rr * 1.5, Math.sin(a) * rr * 0.75]);
    }
    for (var ox = -N; ox <= N; ox += N) for (var oy = -N; oy <= N; oy += N) {
      x.beginPath();
      for (k = 0; k <= 9; k++) {
        var p = pts[k % 9], q = pts[(k + 1) % 9];
        var mx = cx + ox + (p[0] + q[0]) / 2, my = cy + oy + (p[1] + q[1]) / 2;
        if (!k) x.moveTo(mx, my); else x.quadraticCurveTo(cx + ox + p[0], cy + oy + p[1], mx, my);
      }
      x.fill();
    }
  }
  clothNoise(x, N, 16, 9);
  return clothTex(c);
}
// iplik dokusu: rastgele parlaklık + çapraz dokuma
function clothNoise(x, N, amp, weave) {
  var im = x.getImageData(0, 0, N, N), d = im.data;
  for (var i = 0; i < N * N; i++) {
    var px = i % N, py = i / N | 0, n = (Math.random() - 0.5) * amp + (((px + py) & 3) < 2 ? weave : -weave) * 0.5;
    d[i * 4] += n; d[i * 4 + 1] += n; d[i * 4 + 2] += n;
  }
  x.putImageData(im, 0, 0);
}
function clothTex(c) {
  var t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 4;
  return t;
}
// teçhizat dokuması: ince kare örgü, arada dikiş şeritleri
function webbingTexture() {
  var N = 128, c = clothCanvas(N), x = c.getContext('2d');
  x.fillStyle = '#d6d6d6'; x.fillRect(0, 0, N, N);
  for (var i = 0; i < N; i += 4) {
    x.fillStyle = 'rgba(0,0,0,0.13)'; x.fillRect(0, i, N, 1);
    x.fillStyle = 'rgba(0,0,0,0.09)'; x.fillRect(i, 0, 1, N);
  }
  for (var s = 0; s < N; s += 32) {
    x.fillStyle = 'rgba(0,0,0,0.30)'; x.fillRect(0, s, N, 2);
    x.fillStyle = 'rgba(255,255,255,0.22)'; x.fillRect(0, s + 2, N, 2);
  }
  clothNoise(x, N, 22, 0);
  return clothTex(c);
}
// kumaş kıvrımları (kabartma): yatay, yumuşak dalgalar
function wrinkleTexture() {
  var N = 256, c = clothCanvas(N), x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, N, N);
  for (var i = 0; i < 70; i++) {
    var y = Math.random() * N, x0 = Math.random() * N, w = 30 + Math.random() * 90, h = 4 + Math.random() * 10, up = Math.random() < 0.5;
    for (var ox = -N; ox <= N; ox += N) for (var oy = -N; oy <= N; oy += N) {
      x.save(); x.translate(x0 + ox, y + oy); x.rotate((Math.random() - 0.5) * 0.01 + (i % 7 - 3) * 0.12); x.scale(w, h);
      var g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, up ? 'rgba(255,255,255,0.42)' : 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(128,128,128,0)');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, Math.PI * 2); x.fill(); x.restore();
    }
  }
  var t = clothTex(c); t.encoding = THREE.LinearEncoding;
  return t;
}

var texWebbing = webbingTexture(), texWrinkle = wrinkleTexture();
// takım başına malzemeler; "skin" iskelete bağlı gövde, "rigid" eller ve kollar içindir
function makeSoldierMats(look, skinning) {
  function m(o) { o.vertexColors = true; o.skinning = skinning; return new THREE.MeshPhongMaterial(o); }
  return [
    m({ map: look.camoTex, bumpMap: texWrinkle, bumpScale: 0.010, specular: 0x0a0a0a, shininess: 6 }),
    m({ map: texWebbing, bumpMap: texWebbing, bumpScale: 0.0012, specular: 0x121212, shininess: 10 }),
    m(skinning ? { specular: 0x1c1c1c, shininess: 22 } : { specular: 0x0e0e0e, shininess: 12 }),      // eldivenin derisi gövdedeki plastikten mattır
    m({ specular: 0xcfe6f2, shininess: 120 })
  ];
}
var SOLDIER_MATS = {};
function lookMats(id) {                       // ajanın kumaşı ilk giyildiğinde boyanır
  if (!SOLDIER_MATS[id]) {
    var L = SOLDIER_LOOK[id];
    L.camoTex = camoTexture(L.camo);
    SOLDIER_MATS[id] = { skin: makeSoldierMats(L, true), rigid: makeSoldierMats(L, false) };
  }
  return SOLDIER_MATS[id];
}
lookMats('blue'); lookMats('red');
function soldierMats(geo, look, kind) {       // modelin kullandığı malzemeler, modelin sırasıyla
  var out = [], src = lookMats(look)[kind];
  for (var i = 0; i < geo.userData.mats.length; i++) out.push(src[geo.userData.mats[i]]);
  return out;
}
