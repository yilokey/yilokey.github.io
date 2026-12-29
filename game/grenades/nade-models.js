/* BASIC-STRIKE · Bomba modelleri
   Sis, flaş ve el bombası (HE). Aynı model senin elinde, askerlerin elinde ve havada kullanılır.
   Üç parçadır: gövde, emniyet maşası (atınca fırlar) ve pim (atmadan önce çekilir). Ölçüler metre. */
'use strict';

var NADE_MATS = {};
['smoke', 'flash', 'he'].forEach(function (id) {
  NADE_MATS[id] = new THREE.MeshPhongMaterial({ map: nadeTexture(id), specular: id === 'flash' ? 0x9aa6b0 : 0x3a3f42, shininess: id === 'flash' ? 80 : 26 });
});
var nadeCapMat = new THREE.MeshPhongMaterial({ color: gunColor(0x3d444a), specular: 0x7c868e, shininess: 60 });
var nadeLeverMat = new THREE.MeshPhongMaterial({ color: gunColor(0x7e868c), specular: 0xc9d3de, shininess: 90, side: THREE.DoubleSide });
var nadePinMat = new THREE.MeshPhongMaterial({ color: gunColor(0xc9b26a), specular: 0xfff0c0, shininess: 120 });
// elde tutuş (game/character/hands.js): bomba dik durur, avuç sağdan sarar
var NADE_HOLD = { k: 1, right: { at: [0, 0, 0], f: [-0.06, -0.10, -0.99], p: [-1, 0, 0.12], pose: 'can' }, left: null };
var NADE_RADIUS = { smoke: 0.030, flash: 0.028, he: 0.034 };

function nadeMesh(g, geo, mat, x, y, z) {
  var m = new THREE.Mesh(geo, mat);
  m.position.set(x || 0, y || 0, z || 0);
  m.userData.noHit = true; m.castShadow = true;
  g.add(m);
  return m;
}
// [yarıçap, yükseklik] noktalarından dönel gövde; doku yüksekliğe göre oturur
function nadeLathe(pts, mat, g) {
  var geo = new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 28);
  var P = geo.attributes.position, U = geo.attributes.uv, y0 = pts[0][1], y1 = pts[pts.length - 1][1];
  for (var i = 0; i < P.count; i++) U.setY(i, (P.getY(i) - y0) / (y1 - y0));
  return nadeMesh(g, geo, mat);
}
// kıvrılan metal şerit (maşa): path [dışa uzaklık, yükseklik]
function nadeStrip(g, path, width, turn) {
  var th = 0.0016, up = [], down = [], i;
  for (i = 0; i < path.length; i++) {
    var a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy);
    up.push(new THREE.Vector2(path[i][0] - dy / l * th, path[i][1] + dx / l * th));
    down.unshift(new THREE.Vector2(path[i][0], path[i][1]));
  }
  var geo = new THREE.ExtrudeGeometry(new THREE.Shape(up.concat(down)), { depth: width, bevelEnabled: false, steps: 1 });
  geo.translate(0, 0, -width / 2);
  nadeMesh(g, geo, nadeLeverMat).rotation.y = turn;
}

function buildNadeParts(id) {
  var body = new THREE.Group(), lever = new THREE.Group(), pin = new THREE.Group(), mat = NADE_MATS[id], i, top;
  if (id === 'he') {
    var pts = [];
    for (i = 0; i <= 16; i++) { var a = -Math.PI / 2 + i / 16 * Math.PI; pts.push([Math.max(0.0005, Math.cos(a) * 0.034), Math.sin(a) * 0.0365]); }
    nadeLathe(pts, mat, body);
    nadeMesh(body, new THREE.TorusGeometry(0.0338, 0.0011, 6, 30), nadeCapMat).rotation.x = Math.PI / 2;
    top = 0.034;
  } else if (id === 'flash') {
    nadeLathe([[0.0010, -0.046], [0.0255, -0.046], [0.0262, -0.044], [0.0262, 0.044], [0.0255, 0.046], [0.0010, 0.046]], mat, body);
    for (i = -1; i <= 1; i += 2) {
      nadeMesh(body, new THREE.CylinderGeometry(0.0315, 0.0315, 0.0110, 6), nadeCapMat, 0, i * 0.0490, 0);
      nadeMesh(body, new THREE.CylinderGeometry(0.0285, 0.0285, 0.0050, 6), nadeLeverMat, 0, i * 0.0562, 0);
    }
    top = 0.057;
  } else {
    nadeLathe([[0.0010, -0.054], [0.0285, -0.054], [0.0300, -0.052], [0.0300, 0.050], [0.0285, 0.054], [0.0010, 0.055]], mat, body);
    for (i = -1; i <= 1; i += 2) nadeMesh(body, new THREE.TorusGeometry(0.0300, 0.0015, 7, 30), nadeCapMat, 0, i * 0.0515, 0).rotation.x = Math.PI / 2;
    for (i = 0; i < 6; i++) nadeMesh(body, new THREE.CylinderGeometry(0.0036, 0.0036, 0.0020, 10), nadeCapMat, Math.cos(i * 1.047) * 0.018, 0.0552, Math.sin(i * 1.047) * 0.018);
    top = 0.054;
  }
  // tapa: boyun, başlık, maşayı tutan kulak
  nadeMesh(body, new THREE.CylinderGeometry(0.0115, 0.0135, 0.014, 16), nadeCapMat, 0, top + 0.006, 0);
  nadeMesh(body, new THREE.CylinderGeometry(0.0095, 0.0115, 0.010, 16), nadeLeverMat, 0, top + 0.018, 0);
  nadeMesh(body, new THREE.BoxGeometry(0.009, 0.009, 0.015), nadeCapMat, -0.008, top + 0.017, 0);
  // maşa: tapanın üstünden çıkar, gövde boyunca iner
  var r = id === 'he' ? 0.0355 : id === 'flash' ? 0.0335 : 0.0325, t = top + 0.0235;
  nadeStrip(lever, [[-0.010, t], [0.008, t + 0.0005], [0.019, t - 0.003], [0.027, t - 0.013], id === 'he' ? [0.0325, 0.030] : [r, top - 0.012], id === 'he' ? [0.0375, 0.006] : [r + 0.001, 0.004], id === 'he' ? [0.0370, -0.012] : [r, -0.020], [r + 0.0045, id === 'he' ? -0.021 : -0.029]], 0.0125, -0.62);
  // pim ve halkası
  nadeMesh(pin, new THREE.CylinderGeometry(0.0013, 0.0013, 0.030, 8), nadePinMat, -0.010, top + 0.0175, 0).rotation.z = Math.PI / 2;
  var ring = nadeMesh(pin, new THREE.TorusGeometry(0.0125, 0.0014, 8, 26), nadePinMat, -0.0375, top + 0.0135, 0.001);
  ring.rotation.set(0.35, 0.25, 0);
  return { body: body, lever: lever, pin: pin, ring: new THREE.Vector3(-0.044, top + 0.010, 0.002) };
}
function buildNade3P(id) {
  var P = buildNadeParts(id), g = new THREE.Group();
  g.add(P.body); g.add(P.lever); g.add(P.pin);
  return g;
}
// havadaki bomba (pimsiz, maşasız) ve fırlayan maşa
var NADE_FLY = {};
function nadeFlyModel(id) {
  if (!NADE_FLY[id]) { var P = buildNadeParts(id); NADE_FLY[id] = { body: mergeModel(P.body), lever: mergeModel(P.lever) }; }
  return NADE_FLY[id];
}
