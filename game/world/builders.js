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

// depo tavanı: çatı paneli, çelik makaslar, askılı koni lambalar
function warehouseCeiling(x, z, w, d, h) {
  var cx = x + w / 2, cz = z + d / 2;
  var rt = texWarehouseFloor.clone();
  rt.needsUpdate = true;
  rt.wrapS = rt.wrapT = THREE.RepeatWrapping;
  rt.repeat.set(w / 4, d / 4);
  var rmat = new THREE.MeshLambertMaterial({ map: rt, color: 0xb6bcc2 });
  rmat.userData.ownMap = true;
  var roof = new THREE.Mesh(new THREE.PlaneGeometry(w, d), rmat);
  roof.rotation.x = Math.PI / 2;
  roof.position.set(cx, h - 0.06, cz);
  worldRoot.add(roof);
  var steel = new THREE.MeshLambertMaterial({ color: 0x24282b });
  var steel2 = new THREE.MeshLambertMaterial({ color: 0x3a4045 });
  var shadeMat = new THREE.MeshLambertMaterial({ color: 0x2f3538 });
  var bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe9c0 });
  var main = [], thin = [], shades = [], bulbs = [];
  function beam(arr, bw, bh, bd, bx, by, bz) {
    var bg = new THREE.BoxGeometry(bw, bh, bd);
    bg.translate(bx, by, bz);
    arr.push(bg);
  }
  var zz, xx, side;
  for (zz = z + 2; zz < z + d; zz += 4.25) {
    beam(main, w - 0.4, 0.2, 0.16, cx, h - 0.42, zz);
    beam(thin, w - 0.4, 0.14, 0.12, cx, h - 1.15, zz);
    for (xx = x + 1.2; xx < x + w - 0.5; xx += 2.4)
      beam(thin, 0.08, 0.75, 0.08, xx, h - 0.79, zz);
  }
  for (side = -1; side <= 1; side += 2)
    beam(main, 0.14, 0.16, d - 0.4, cx + side * w * 0.3, h - 0.62, cz);
  var lampX = [cx - w * 0.27, cx + w * 0.27];
  var lampZ = [cz - d * 0.3, cz, cz + d * 0.3];
  var a, b, lx, lz, cg, sg, bg2;
  for (a = 0; a < 2; a++) for (b = 0; b < 3; b++) {
    lx = lampX[a]; lz = lampZ[b];
    cg = new THREE.CylinderGeometry(0.025, 0.025, 0.5, 5);
    cg.translate(lx, h - 1.6, lz);
    main.push(cg);
    sg = new THREE.CylinderGeometry(0.12, 0.55, 0.5, 12);
    sg.translate(lx, h - 1.85, lz);
    shades.push(sg);
    bg2 = new THREE.SphereGeometry(0.14, 10, 8);
    bg2.translate(lx, h - 2.18, lz);
    bulbs.push(bg2);
    var pl = new THREE.PointLight(0xffe6bd, 0.45, 28, 2);
    pl.position.set(lx, h - 2.35, lz);
    worldRoot.add(pl);
  }
  var mMain = new THREE.Mesh(mergeGeos(main), steel);
  var mThin = new THREE.Mesh(mergeGeos(thin), steel2);
  var mShade = new THREE.Mesh(mergeGeos(shades), shadeMat);
  var mBulb = new THREE.Mesh(mergeGeos(bulbs), bulbMat);
  mMain.userData.noHit = true; mThin.userData.noHit = true;
  mShade.userData.noHit = true; mBulb.userData.noHit = true;
  worldRoot.add(mMain); worldRoot.add(mThin); worldRoot.add(mShade); worldRoot.add(mBulb);
}
