/* BASIC-STRIKE · C4 bombası: model ve elde duruş
   7 ile ele alınır, iki elle tutulur; kurarken sağ el tuşlara basar. Aynı model yerde, taşıyanın sırtında ve
   askerlerin elinde de kullanılır. Kuralları (kurma, imha, patlama): game/match/bomb.js. Ölçüler metre. */
'use strict';

var C4_CODE = '7355608';           // kurarken ekrana yazılan kod
var C4_MATS = null;
// ekran: bütün bombalar aynı yazıyı gösterir
var c4Screen = { c: document.createElement('canvas'), tex: null, text: null };
function c4Text(s) {
  if (c4Screen.text === s) return;
  c4Screen.text = s;
  var c = c4Screen.c, x;
  c.width = 256; c.height = 72;
  x = c.getContext('2d');
  x.fillStyle = '#1d2a1c'; x.fillRect(0, 0, 256, 72);
  x.fillStyle = '#93b06f'; x.fillRect(5, 5, 246, 62);
  x.font = '700 46px Consolas, monospace'; x.textAlign = 'right'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(20,34,14,.16)'; x.fillText('8888888', 244, 39);
  x.fillStyle = '#17240f'; x.fillText(s, 244, 39);
  if (c4Screen.tex) c4Screen.tex.needsUpdate = true;
}
function c4Canvas(w, h, draw) {
  var c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'));
  var t = new THREE.CanvasTexture(c);
  t.anisotropy = 8; t.encoding = THREE.sRGBEncoding;
  return t;
}
function c4DrawLabel(x) {
  x.clearRect(0, 0, 256, 160);
  x.fillStyle = '#e8d56a'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 27px Arial, sans-serif'; x.fillText('EXPLOSIVE', 128, 32);
  x.font = '700 58px Arial, sans-serif'; x.fillText('C-4', 128, 82);
  x.font = '700 21px Arial, sans-serif'; x.fillText('CHARGE M112', 128, 130);
}
function c4DrawPad(x) {
  var K = '123456789*0#', i, px, py;
  x.fillStyle = '#24292d'; x.fillRect(0, 0, 256, 256);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 38px Arial, sans-serif';
  for (i = 0; i < 12; i++) {
    px = 12 + (i % 3) * 80; py = 8 + Math.floor(i / 3) * 62;
    x.fillStyle = '#0d0f11'; x.fillRect(px, py, 72, 54);
    x.fillStyle = i === 9 ? '#a63c30' : i === 11 ? '#3f7d49' : '#c8cdd0'; x.fillRect(px + 3, py + 2, 66, 46);
    x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(px + 3, py + 2, 66, 5);
    x.fillStyle = i === 9 || i === 11 ? '#ffffff' : '#1b1e20'; x.fillText(K.charAt(i), px + 36, py + 27);
  }
}
function c4Mats() {
  if (C4_MATS) return C4_MATS;
  function mat(hex, spec, shine) { return new THREE.MeshPhongMaterial({ color: gunColor(hex), specular: spec, shininess: shine }); }
  c4Text('-------');
  c4Screen.tex = new THREE.CanvasTexture(c4Screen.c);
  c4Screen.tex.encoding = THREE.sRGBEncoding; c4Screen.tex.anisotropy = 8;
  C4_MATS = {
    wrap: mat(0x6f7350, 0x3c3f30, 34), end: mat(0x565a3e, 0x2a2c20, 14), tape: mat(0x24272a, 0x5a6066, 46),
    box: mat(0x2c3135, 0x6a727a, 52), rim: mat(0x15181a, 0x4a5056, 60), pin: mat(0xb8bec4, 0xffffff, 120),
    red: mat(0xb5382b, 0x7a4a44, 60), blue: mat(0x2f63a8, 0x4a6488, 60), yellow: mat(0xc9a63a, 0x8a7a44, 60),
    cloth: mat(0x33382f, 0x141612, 6), strap: mat(0x20231e, 0x1a1c18, 8),
    lcd: new THREE.MeshBasicMaterial({ map: c4Screen.tex }),
    label: new THREE.MeshPhongMaterial({ transparent: true, specular: 0x222222, shininess: 10, map: c4Canvas(256, 160, c4DrawLabel) }),
    pad: new THREE.MeshPhongMaterial({ specular: 0x333a40, shininess: 40, map: c4Canvas(256, 256, c4DrawPad) })
  };
  return C4_MATS;
}
function c4Put(g, geo, mat, x, y, z) {
  var m = new THREE.Mesh(geo, mat);
  m.position.set(x || 0, y || 0, z || 0);
  m.castShadow = true;
  g.add(m);
  return m;
}
// köşeleri yuvarlak kutu; r köşe yarıçapı
function c4Box(g, w, h, d, x, y, z, r, mat) {
  var s = new THREE.Shape(), a = w / 2 - r, c = h / 2 - r, b = Math.min(0.0022, r * 0.6), q = Math.PI / 2;
  s.absarc(a, c, r - b, 0, q, false); s.absarc(-a, c, r - b, q, q * 2, false);
  s.absarc(-a, -c, r - b, q * 2, q * 3, false); s.absarc(a, -c, r - b, q * 3, q * 4, false);
  var geo = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 4 });
  geo.translate(0, 0, -d / 2 + b);
  return c4Put(g, geo, mat, x, y, z);
}
// yatay duran yazılı yüzey
function c4Face(g, w, d, mat, x, y, z) {
  var m = c4Put(g, new THREE.PlaneGeometry(w, d), mat, x, y, z);
  m.rotation.x = -Math.PI / 2; m.castShadow = false;
}
function c4Wire(g, pts, mat) {
  var c = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
  c4Put(g, new THREE.TubeGeometry(c, 18, 0.0021, 6, false), mat);
}
/* üstü +y, yazıların altı +z (sana bakan yan). Üç kalıp patlayıcı, iki bant, üstünde kumanda.
   lamp: yanıp sönen ışık · rig: sırtta taşırken görünen askı */
function buildC4() {
  var g = new THREE.Group(), M = c4Mats(), i, k;
  for (i = -1; i <= 1; i++) {
    c4Box(g, 0.0725, 0.042, 0.150, i * 0.0745, 0.021, 0, 0.007, M.wrap);
    c4Box(g, 0.0640, 0.034, 0.154, i * 0.0745, 0.021, 0, 0.006, M.end);
  }
  for (i = -1; i <= 1; i += 2) {
    c4Box(g, 0.2275, 0.0455, 0.017, 0, 0.0212, i * 0.0565, 0.0085, M.tape);
    c4Face(g, 0.060, 0.0375, M.label, i * 0.0745, 0.0425, 0.021);
  }
  // kumanda: gövde, ekran, tuşlar
  c4Box(g, 0.082, 0.017, 0.108, 0, 0.0505, 0, 0.0045, M.box);
  c4Box(g, 0.070, 0.004, 0.024, 0, 0.0600, -0.036, 0.0018, M.rim);
  c4Face(g, 0.063, 0.0178, M.lcd, 0, 0.0624, -0.036);
  c4Face(g, 0.060, 0.062, M.pad, 0, 0.0594, 0.0145);
  // fünyeler ve kablolar
  [[-0.0745, M.red, -1, -0.030], [0.0745, M.blue, 1, -0.030], [0.0880, M.yellow, 1, -0.018]].forEach(function (w) {
    var x = w[0], s = w[2], z = w[3];
    c4Put(g, new THREE.CylinderGeometry(0.0032, 0.0032, 0.016, 10), M.pin, x, 0.048, z);
    c4Wire(g, [[x, 0.055, z], [x - s * 0.004, 0.067, z - 0.004], [x - s * 0.022, 0.0665, z + 0.004], [s * 0.044, 0.056, z + 0.008], [s * 0.036, 0.051, z + 0.008]], w[1]);
  });
  // ışık
  var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 12, 8), new THREE.MeshBasicMaterial({ color: 0x3a0906 }));
  lamp.position.set(0.0345, 0.0595, -0.0495);
  g.add(lamp);
  // askı: arkada kumaş levha, üstünden geçen iki kayış ve tokaları
  var rig = new THREE.Group();
  c4Box(rig, 0.258, 0.010, 0.182, 0, -0.004, 0, 0.0045, M.cloth);
  for (i = -1; i <= 1; i += 2) {
    c4Box(rig, 0.016, 0.0035, 0.176, i * 0.0555, 0.0452, 0, 0.0016, M.strap);
    for (k = -1; k <= 1; k += 2) c4Box(rig, 0.016, 0.047, 0.0035, i * 0.0555, 0.021, k * 0.0785, 0.0016, M.strap);
    c4Box(rig, 0.022, 0.0065, 0.013, i * 0.0555, 0.0470, 0.0715, 0.0022, M.rim);
  }
  rig.visible = false;
  g.add(rig);
  g.userData.lamp = lamp; g.userData.rig = rig;
  g.traverse(function (o) { o.userData.noHit = true; });
  return g;
}
// askerlerin elindeki tek parça model (held-weapons.js)
function buildC4Held() {
  var g = buildC4();
  g.remove(g.userData.rig);
  return g;
}
// iki elle, yanlardan tutuş; C4_TYPE: kurarken tuşlara basan sağ el
var C4_HOLD = {
  k: 1,
  right: { at: [0.112, 0.012, 0.018], f: [-0.30, -0.10, -0.95], p: [-0.95, 0.20, 0.25], pose: 'fore' },
  left: { at: [-0.112, 0.012, 0.018], f: [0.30, -0.10, -0.95], p: [0.95, 0.20, 0.25], pose: 'fore' }
};
var C4_TYPE = { at: [0.004, 0.064, 0.016], f: [-0.42, -0.62, -0.66], p: [-0.55, -0.45, 0.70], pose: 'point' };

// ---------- senin elinde ----------
// kameraya göre yeri ve eğimi: taşırken, kurarken
var C4_REST = { p: [0.004, -0.205, -0.375], rx: 0.80, rz: -0.035 }, C4_WORK = { p: [-0.012, -0.185, -0.350], rx: 0.92 };
function buildC4View() {
  var g = new THREE.Group(), t = solveGrip(C4_TYPE, false, 1);
  g.add(buildC4Held());
  g.userData.right = addViewArm(g, C4_HOLD.right, false, 1, [0.26, -0.30, 0.34]);
  g.userData.left = addViewArm(g, C4_HOLD.left, true, 1, [-0.26, -0.30, 0.34]);
  g.userData.typeP = t.pos; g.userData.typeQ = t.quat;
  g.scale.setScalar(0.80);
  g.visible = false;
  return g;
}
var c4View = buildC4View();
camera.add(c4View);
var c4Work = 0, c4Tap = 0, c4Typed = 0, _c4El = new THREE.Vector3(), _c4E = new THREE.Euler();

// kaç tuşa basıldı (0-7); kurma süresine yayılır
function c4Digits(t) { return Math.max(0, Math.min(C4_CODE.length, Math.floor(t / PLANT_TIME * (C4_CODE.length + 0.6)))); }
// typing: kurma başlayalı kaç saniye oldu, kurulmuyorsa -1
function drawC4View(dt, typing) {
  var U = c4View.userData, d = viewDrift(dt), now = performance.now() / 1000, on = typing >= 0, n = on ? c4Digits(typing) : 0;
  c4Work += ((on ? 1 : 0) - c4Work) * (1 - Math.exp(-11 * dt));
  if (n > c4Typed) c4Tap = 1;
  c4Typed = n;
  c4Tap = Math.max(0, c4Tap - dt / 0.17);
  c4Text(('-------' + C4_CODE.slice(0, n)).slice(-C4_CODE.length));
  var w = smooth01(c4Work), low = Math.pow(1 - raiseT, 3), press = Math.sin(Math.PI * c4Tap);
  c4View.position.set(C4_REST.p[0] + (C4_WORK.p[0] - C4_REST.p[0]) * w + d.x * 0.8,
    C4_REST.p[1] + (C4_WORK.p[1] - C4_REST.p[1]) * w + d.y * 0.9 - low * 0.34 - d.run * 0.03 - press * 0.0012,
    C4_REST.p[2] + (C4_WORK.p[2] - C4_REST.p[2]) * w + d.z);
  _c4E.set(C4_REST.rx + (C4_WORK.rx - C4_REST.rx) * w - low * 0.7 - swayY * 1.2 + Math.sin(now * 1.3) * 0.008, swayX * 1.8,
    C4_REST.rz * (1 - w) + swayX * 1.2 + Math.sin(now * 0.9) * 0.007 - d.run * 0.04);
  c4View.quaternion.setFromEuler(_c4E);
  // sağ el: tutuştan tuşların üstüne geçer, her tuşta parmak iner
  var R = U.right, D = R.userData, hand = D.hand, pose = c4Work > 0.45 ? 'point' : 'fore', col = (n * 5) % 3 - 1, row = (n * 7) % 4 - 1.5;
  R.position.lerpVectors(D.base, U.typeP, w);
  R.position.x += w * col * 0.017; R.position.z += w * row * 0.013;
  R.position.y += Math.sin(Math.PI * w) * 0.035 + w * (0.012 - press * 0.0125);
  hand.quaternion.slerpQuaternions(D.baseQ, U.typeQ, w);
  if (hand.userData.pose !== pose) { hand.userData.pose = pose; dressViewPart(hand); }
  c4View.updateMatrixWorld(true);
  pointSleeve(R, _c4El.set(0.40 - w * 0.04, -0.46, -0.06), d);
  pointSleeve(U.left, _c4El.set(-0.40, -0.46, -0.06), d);
}
// elindeyken her karede (grenade-view.js buraya gönderir)
function updateC4View(dt) {
  if (!bombMine()) { switchWeapon(curW, false, true); return; }                   // kuruldu, bırakıldı ya da öldün
  if (triggerQueued && !act.kind && !inputBlocked() && roundLive() && !siteAt(player.x, player.z)) showBuyNote(txt('Bomba yalnız A ya da B bölgesinde kurulur'));
  triggerQueued = triggerHeavyQueued = false;
  drawC4View(dt, act.kind === 'plant' ? act.t : -1);
}
