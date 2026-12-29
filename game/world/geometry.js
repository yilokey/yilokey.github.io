/* BASIC-STRIKE · Harita motoru: geometri
   Kutu üretme ve parçaları tek çizimde birleştirme (hız için). */
'use strict';

// --- doku yoğunluğu tutarlı kutu geometrisi ---
function boxGeo(w, h, d, uvScale) {
  var g = new THREE.BoxGeometry(w, h, d);
  var uv = g.attributes.uv;
  var dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (var f = 0; f < 6; f++) {
    var su = dims[f][0] * uvScale, sv = dims[f][1] * uvScale;
    for (var k = 0; k < 4; k++) {
      var vi = f * 4 + k;
      uv.setXY(vi, uv.getX(vi) * su, uv.getY(vi) * sv);
    }
  }
  return g;
}

// tahta dokusunun damarı dikeydir: boxGeo kutusunun her yüzünde damarı uzun kenar boyunca çevirir
function grainAlong(g, w, h, d) {
  var uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], f, k, u;
  for (f = 0; f < 6; f++) if (dims[f][0] > dims[f][1]) for (k = f * 4; k < f * 4 + 4; k++) { u = uv.getX(k); uv.setXY(k, uv.getY(k), u); }
  return g;
}

function mergeGeos(list) {
  var vCount = 0, iCount = 0, k, m;
  for (k = 0; k < list.length; k++) { vCount += list[k].attributes.position.count; iCount += list[k].index.count; }
  var pos = new Float32Array(vCount * 3), nor = new Float32Array(vCount * 3), uvs = new Float32Array(vCount * 2);
  var idx = vCount > 65000 ? new Uint32Array(iCount) : new Uint16Array(iCount);
  var vo = 0, io = 0;
  for (k = 0; k < list.length; k++) {
    var g = list[k], ga = g.attributes, gi2 = g.index.array;
    pos.set(ga.position.array, vo * 3);
    nor.set(ga.normal.array, vo * 3);
    uvs.set(ga.uv.array, vo * 2);
    for (m = 0; m < gi2.length; m++) idx[io + m] = gi2[m] + vo;
    vo += ga.position.count; io += gi2.length;
  }
  var out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

var batchGroups = null, batchMatCache = {};

// noShadow: { cast, recv: false } gölgeyi kapatır · { noHit } mermi ve bot görüşü içinden geçer · { hidden } çizilmez, yalnız mermiyi tutar
function batchAdd(key, mat, geo, noShadow) {
  if (!batchGroups) batchGroups = {};
  var b = batchGroups[key];
  if (!b) b = batchGroups[key] = { mat: mat, geos: [], cast: !(noShadow && noShadow.cast === false), recv: !(noShadow && noShadow.recv === false), noHit: !!(noShadow && noShadow.noHit), hidden: !!(noShadow && noShadow.hidden) };
  b.geos.push(geo);
}
function batchMat(color) {
  var k = 'c' + color;
  var m = batchMatCache[k];
  if (!m) m = batchMatCache[k] = new THREE.MeshLambertMaterial({ color: color });
  return m;
}
function flushBatches() {
  if (brush) brush.flush();                         // brush.js ile çizilenler
  if (!batchGroups) return;
  for (var k in batchGroups) {
    var b = batchGroups[k];
    var m = new THREE.Mesh(mergeGeos(b.geos), b.mat);
    m.castShadow = b.cast; m.receiveShadow = b.recv;
    if (b.noHit) m.userData.noHit = true;
    if (b.hidden) m.visible = false;
    worldRoot.add(m);
  }
  batchGroups = null;
}
