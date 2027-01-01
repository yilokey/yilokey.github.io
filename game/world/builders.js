/* BASIC-STRIKE · Harita motoru: yapı parçaları
   Haritaların kullandığı oda, kasa, varil, blok, zemin çıkartması ve depo tavanı fonksiyonları. */
'use strict';

// --- harita inşa yardımcıları ---
function addRoom(x, z, w, d, name) { ROOMS.push({ x: x, z: z, w: w, d: d, name: name }); }

function addCrate(x, z, w, d, h, y0, mat) {
  y0 = y0 || 0;
  var g = boxGeo(w, h, d, 0.7);
  g.translate(x + w / 2, y0 + h / 2, z + d / 2);
  var m = mat || worldMats.crate;
  batchAdd('crate_' + m.uuid, m, g);
  if (m === worldMats.crate && worldMats.crateFrame) crateFrame(x, z, w, d, h, y0);
  props.push({ x0: x, x1: x + w, z0: z, z1: z + d, y0: y0, y1: y0 + h });
}
// kasanın kenar çıtaları ve yanlardaki çapraz; 2,5 cm taşar, çarpışmaya ve mermi hesabına girmez (mermiyi arkasındaki kutu tutar)
function crateFrame(x, z, w, d, h, y0) {
  var t = Math.min(0.13, h * 0.13), o = 0.025, m = worldMats.crateFrame, i, j;
  function bar(bw, bh, bd, bx, by, bz, rot, ax) {
    var g = grainAlong(boxGeo(bw, bh, bd, 1.4), bw, bh, bd);
    if (rot) { if (ax) g.rotateX(rot); else g.rotateZ(rot); }
    g.translate(bx, by, bz);
    batchAdd('crateframe_' + m.uuid, m, g, { noHit: true });
  }
  for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) {
    bar(t, h + o, t, x + (i ? w + o - t / 2 : t / 2 - o), y0 + h / 2 + o / 2, z + (j ? d + o - t / 2 : t / 2 - o));
    bar(w - t, t, t, x + w / 2, y0 + (i ? h + o - t / 2 : t / 2), z + (j ? d + o - t / 2 - 0.004 : t / 2 - o + 0.004));
    bar(t, t, d - t, x + (j ? w + o - t / 2 - 0.004 : t / 2 - o + 0.004), y0 + (i ? h + o - t / 2 : t / 2), z + d / 2);
  }
  var iw = w - 2 * t, ih = h - 2 * t, id = d - 2 * t, s = Math.abs(x * 7 + z * 13) % 2 < 1 ? 1 : -1;
  for (i = 0; i < 2; i++) {
    bar(Math.sqrt(iw * iw + ih * ih), t * 0.8, 0.03, x + w / 2, y0 + h / 2, z + (i ? d + 0.004 : -0.004), Math.atan2(ih, iw) * s);
    bar(0.03, t * 0.8, Math.sqrt(id * id + ih * ih), x + (i ? w + 0.004 : -0.004), y0 + h / 2, z + d / 2, Math.atan2(ih, id) * s, true);
  }
}
// boğumlu sac varil: [yarıçap, yükseklik]
var BARREL_RIM = [[0.48, 0], [0.49, 0.05], [0.46, 0.07], [0.46, 0.29], [0.485, 0.325], [0.46, 0.36], [0.46, 0.59], [0.485, 0.625], [0.46, 0.66], [0.46, 0.88], [0.49, 0.90], [0.49, 0.95], [0.46, 0.95], [0.455, 0.915], [0, 0.915]];
function addMetalCrate(x, z, w, d, h, y0) {
  addCrate(x, z, w, d, h, y0, worldMats.crateMetal || worldMats.crate);
  if (worldMats.crateRib) crateRibs(x, z, w, d, h, y0 || 0);
}
// konteynerin dikey olukları, köşe direkleri, alt-üst kuşağı, köşe dökümleri ve kapı kolları; 4 cm taşar, mermi hesabına girmez
function crateRibs(x, z, w, d, h, y0) {
  var B = worldBrush(), k = B.hash(x, z), c = B.mix(0x55736f, 0x6f8a86, k), dark = B.mul(c, 0.62), i, s, n;
  function put(bw, bh, bd, bx, by, bz, col, mat) { B.box('u', mat || 'sheet', bw, bh, bd, bx, y0 + by, bz, col); }
  for (s = 0; s < 2; s++) {
    var zz = s ? z + d + 0.012 : z - 0.012, xx = s ? x + w + 0.012 : x - 0.012;
    n = Math.round((w - 0.2) / 0.22); for (i = 0; i < n; i++) put(0.11, h - 0.24, 0.05, x + 0.1 + (i + 0.5) * (w - 0.2) / n, h / 2, zz, c);
    n = Math.round((d - 0.2) / 0.22); for (i = 0; i < n; i++) put(0.05, h - 0.24, 0.11, xx, h / 2, z + 0.1 + (i + 0.5) * (d - 0.2) / n, c);
    [0.06, h - 0.06].forEach(function (y) { put(w + 0.06, 0.13, 0.09, x + w / 2, y, s ? z + d : z, dark); put(0.09, 0.13, d + 0.06, s ? x + w : x, y, z + d / 2, dark); });
    for (i = 0; i < 2; i++) { put(0.13, h - 0.02, 0.13, i ? x + w - 0.03 : x + 0.03, h / 2, s ? z + d - 0.03 : z + 0.03, dark); [0.08, h - 0.07].forEach(function (y) { put(0.19, 0.17, 0.19, i ? x + w - 0.045 : x + 0.045, y, s ? z + d - 0.045 : z + 0.045, 0x3a3f3e, 'steel'); }); }
  }
  [-0.32, -0.12, 0.12, 0.32].forEach(function (q) { put(0.035, h - 0.2, 0.035, x + w / 2 + q * w, h / 2, z + d + 0.065, 0x8d948f, 'steel'); put(0.16, 0.04, 0.05, x + w / 2 + q * w + 0.06, h * 0.42, z + d + 0.075, 0x8d948f, 'steel'); });
}
function addBarrel(x, z) {
  var g;
  if (worldMats.barrelRim) {
    g = new THREE.LatheGeometry(BARREL_RIM.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 16);
    g.rotateY(x * 3 + z); g.translate(x, 0, z);
    // mermi boğumlu sac yerine sade silindire çarpar: ışın hesabı ucuz kalır
    var hit = new THREE.CylinderGeometry(0.48, 0.48, 0.95, 12); hit.translate(x, 0.475, z);
    batchAdd('barrelhit', worldMats.barrel, hit, { hidden: true });
  } else {
    g = new THREE.CylinderGeometry(0.5, 0.5, 0.95, 14);
    g.translate(x, 0.475, z);
  }
  batchAdd('barrel_' + worldMats.barrel.uuid, worldMats.barrel, g, worldMats.barrelRim ? { noHit: true } : null);
  props.push({ x0: x - 0.5, x1: x + 0.5, z0: z - 0.5, z1: z + 0.5, y0: 0, y1: 0.95 });
}
function addStuds(x, z, w, d, y, color) {
  var col = new THREE.Color(color); col.multiplyScalar(1.15);
  var mat = new THREE.MeshLambertMaterial({ color: col });
  var n = Math.max(1, Math.floor(w / 2)), m2 = Math.max(1, Math.floor(d / 2));
  for (var i = 0; i < n; i++) for (var j = 0; j < m2; j++) {
    var stud = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 10), mat);
    stud.position.set(x + (i + 0.5) * (w / n), y + 0.06, z + (j + 0.5) * (d / m2));
    stud.userData.noHit = true;
    worldRoot.add(stud);
  }
}
function addBlock(x, z, w, d, h, color, y0) {
  y0 = y0 || 0;
  var mat = new THREE.MeshLambertMaterial({ color: color });
  var m = new THREE.Mesh(boxGeo(w, h, d, 1), mat);
  m.position.set(x + w / 2, y0 + h / 2, z + d / 2);
  m.castShadow = true; m.receiveShadow = true;
  worldRoot.add(m);
  props.push({ x0: x, x1: x + w, z0: z, z1: z + d, y0: y0, y1: y0 + h });
  if (buildTheme === 'lego' && w >= 2 && d >= 2) addStuds(x, z, w, d, y0 + h, color);
}
function part(w, h, d, x, y, z, mat) {
  var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  worldRoot.add(m);
  return m;
}
function groundDecal(texture, size, x, z, rotZ, lit) {
  var mat = lit
    ? new THREE.MeshLambertMaterial({ map: texture, transparent: true, depthWrite: false })
    : new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
  var m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  m.rotation.x = -Math.PI / 2;
  if (rotZ) m.rotation.z = rotZ;
  m.position.set(x, 0.02, z);
  m.userData.noHit = true;
  worldRoot.add(m);
  return m;
}
function groundTint(w, d, x, z, color, opacity) {
  var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({
    color: color, transparent: true, opacity: opacity, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8
  }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.05, z);
  m.userData.noHit = true;
  worldRoot.add(m);
}
function hazardStrip(x, z, w, d) {
  var t = texHazard.clone();
  t.needsUpdate = true;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(Math.max(1, w / 1.4), Math.max(1, d / 1.4));
  var mat = new THREE.MeshLambertMaterial({ map: t });
  mat.userData.ownMap = true;
  var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x + w / 2, 0.028, z + d / 2);
  m.receiveShadow = true;
  m.userData.noHit = true;
  worldRoot.add(m);
}

// depo tavanı: oluklu sac çatı, ışık bantları, çapraz çelik makaslar, askılı lambalar
function warehouseCeiling(x, z, w, d, h) {
  var B = worldBrush(), cx = x + w / 2, cz = z + d / 2, steel = 0x4b5654, dark = 0x353d3c, i, k, n = Math.max(2, Math.round(d / 5.6)), step = d / n, top = h - 0.42, low = h - 1.25, zz, xx;
  B.quad('d', 'sheet', [[x, h - 0.05, z], [x + w, h - 0.05, z], [x + w, h - 0.05, z + d], [x, h - 0.05, z + d]], [0, -1, 0], null, 0x8d9692);
  for (i = 0; i < Math.round(w / 0.8); i++) B.box('d', 'steel', 0.1, 0.05, d, x + (i + 0.5) * w / Math.round(w / 0.8), h - 0.08, cz, 0x77807c, [2]);
  [-0.27, 0.27].forEach(function (q) {              // çatıdaki saydam bantlar: ışığın geldiği yer
    for (i = 0; i < n; i++) { zz = z + (i + 0.5) * step; B.quad('d', 'glow', [[cx + q * w - 0.75, h - 0.115, zz - step * 0.36], [cx + q * w + 0.75, h - 0.115, zz - step * 0.36], [cx + q * w + 0.75, h - 0.115, zz + step * 0.36], [cx + q * w - 0.75, h - 0.115, zz + step * 0.36]], [0, -1, 0], null, 0xdfe6e2);
      for (k = -1; k <= 1; k++) B.box('d', 'steel', 1.6, 0.05, 0.05, cx + q * w, h - 0.13, zz + k * step * 0.24, 0x77807c); }
  });
  for (i = 0; i <= n; i++) {
    zz = Math.max(z + 0.32, Math.min(z + d - 0.32, z + i * step));
    B.box('d', 'steel', w - 0.4, 0.16, 0.14, cx, top, zz, steel); B.box('d', 'steel', w - 0.4, 0.14, 0.12, cx, low, zz, steel);
    var m = Math.round(w / 1.7), a, b; for (k = 0; k < m; k++) { a = x + 0.3 + k * (w - 0.6) / m; b = a + (w - 0.6) / m; B.rod('d', 'steel', [a, k % 2 ? low : top, zz], [b, k % 2 ? top : low, zz], 0.035, dark, 4); }
  }
  [-0.36, 0, 0.36].forEach(function (q) { B.box('d', 'steel', 0.1, 0.18, d - 0.4, cx + q * w, h - 0.22, cz, dark); });
  for (i = 0; i < 2; i++) for (k = 0; k < 3; k++) {
    xx = cx + (i ? 1 : -1) * w * 0.27; zz = cz + (k - 1) * d * 0.3;
    B.cyl('d', 'steel', 0.02, 0.02, 0.75, xx, h - 1.62, zz, dark, 5);
    B.lathe('d', 'cloth', [[0.46, h - 2.33], [0.44, h - 2.29], [0.30, h - 2.14], [0.13, h - 2.02], [0.1, h - 1.9], [0, h - 1.88]], 16, xx, zz, function (px, y, pz, ny) { return ny > 0 ? 0x3f5652 : 0xb9bdb4; });
    B.cyl('d', 'glow', 0.13, 0.1, 0.16, xx, h - 2.26, zz, 0xffedc8, 10);
    var pl = new THREE.PointLight(0xffe6bd, 0.42, 26, 2); pl.position.set(xx, h - 2.5, zz); worldRoot.add(pl);
  }
}
