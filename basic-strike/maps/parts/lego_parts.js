/* BASIC-STRIKE · Harita parçaları: Lego
   Altın blok, renkli plaka, merdiven, tünel kemeri ve rampa. */
(function () {
  var P = window.BS_MAP_PARTS = window.BS_MAP_PARTS || {};

  function helpers(K) {
    var PH = K.PH, STEP = K.STEP, addBlock = K.addBlock, addRoom = K.addRoom, boxGeo = K.boxGeo, climbZones = K.climbZones, findClearSpot = K.findClearSpot, ledgeRamps = K.ledgeRamps, part = K.part, props = K.props, ramps = K.ramps, texLegoPlate = K.texLegoPlate, worldMats = K.worldMats, worldRoot = K.worldRoot;
    var LEGO_GOLD_COL = 0xd9a72a;

  function goldBox(x, z, w, d, y0, h) {
    var g = boxGeo(w, h, d, 0.5);
    g.translate(x + w / 2, y0 + h / 2, z + d / 2);
    var m = new THREE.Mesh(g, [worldMats.goldSide, worldMats.goldSide, worldMats.goldTop,
      worldMats.goldSide, worldMats.goldSide, worldMats.goldSide]);
    m.castShadow = true; m.receiveShadow = true;
    worldRoot.add(m);
    props.push({ x0: x, x1: x + w, z0: z, z1: z + d, y0: y0, y1: y0 + h });
  }
  function plateZone(x, z, w, d, color) {
    var t = texLegoPlate.clone();
    t.needsUpdate = true;
    t.repeat.set(w / 2, d / 2);
    var mat = new THREE.MeshLambertMaterial({ map: t, color: color });
    mat.userData.ownMap = true;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x + w / 2, 0.012, z + d / 2);
    m.receiveShadow = true; m.userData.noHit = true;
    worldRoot.add(m);
  }
  function ladderX(x, zc, y0, y1) {
    var mat = worldMats.ladder, i, m, y;
    for (i = -1; i <= 1; i += 2) {
      m = part(0.07, y1 - y0, 0.07, x, (y0 + y1) / 2, zc + i * 0.45, mat);
      m.userData.noHit = true; m.castShadow = false;
    }
    for (y = y0 + 0.2; y < y1 - 0.06; y += 0.3) {
      m = part(0.06, 0.06, 0.96, x, y, zc, mat);
      m.userData.noHit = true; m.castShadow = false;
    }
    K.rails.push({ x0: x - 0.04, x1: x + 0.04, zA: zc - 0.49, zB: zc + 0.49, yA: y0, yB: y0, h: y1 - y0 });      // içinden geçilmez
  }
  function ladderZ(z, xc, y0, y1) {
    var mat = worldMats.ladder, i, m, y;
    for (i = -1; i <= 1; i += 2) {
      m = part(0.07, y1 - y0, 0.07, xc + i * 0.45, (y0 + y1) / 2, z, mat);
      m.userData.noHit = true; m.castShadow = false;
    }
    for (y = y0 + 0.2; y < y1 - 0.06; y += 0.3) {
      m = part(0.96, 0.06, 0.06, xc, y, z, mat);
      m.userData.noHit = true; m.castShadow = false;
    }
    K.rails.push({ x0: xc - 0.49, x1: xc + 0.49, zA: z - 0.04, zB: z + 0.04, yA: y0, yB: y0, h: y1 - y0 });
  }
  // n: merdivenin baktığı yön (+1 ya da -1, x ekseni); tırmanma: game/player/climb.js
  function addClimb(x, z, y0, y1, hx, hz, n) {
    climbZones.push({ x: x, z: z, y0: y0, y1: y1, hx: hx, hz: hz, n: n });
  }
  function archTrimX(xf) {
    var mat = worldMats.trim, s, i, b, t, z, y, dz, dy, len, N = 20, dt = Math.PI / N;
    for (s = -1; s <= 1; s += 2) {
      b = part(0.13, 2.34, 0.22, xf, 1.17, s * 3.06, mat);
      b.userData.noHit = true;
    }
    for (i = 0; i <= N; i++) {
      t = i * dt;
      z = 3.0 * Math.cos(t);
      y = 2.3 + 0.55 * Math.sin(t);
      dz = -3.0 * Math.sin(t) * dt;
      dy = 0.55 * Math.cos(t) * dt;
      len = Math.sqrt(dz * dz + dy * dy) * 1.45 + 0.05;
      b = part(0.13, 0.18, len, xf, y, z, mat);
      b.rotation.x = Math.atan2(-dy, dz);
      b.userData.noHit = true;
    }
  }
  function darkCeil(x, z, w, d) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: 0x3a2f1d }));
    m.rotation.x = Math.PI / 2;
    m.position.set(x + w / 2, 2.585, z + d / 2);
    m.userData.noHit = true;
    worldRoot.add(m);
  }
  function addRamp(x0, x1, zA, zB, yA, yB) {
    ramps.push({ x0: x0, x1: x1, zA: zA, zB: zB, yA: yA, yB: yB });
  }
  function rampYAt(r, z) {
    var span = r.zB - r.zA;
    if (Math.abs(span) < 1e-6) return Math.max(r.yA, r.yB);
    var k = (z - r.zA) / span;
    k = Math.max(0, Math.min(1, k));
    return r.yA + (r.yB - r.yA) * k;
  }
  function rampBlocksAt(x, z, y) {
    for (var i = 0; i < ramps.length; i++) {
      var r = ramps[i];
      if (x <= r.x0 || x >= r.x1) continue;
      if (z <= Math.min(r.zA, r.zB) || z >= Math.max(r.zA, r.zB)) continue;
      var ry = rampYAt(r, z);
      if (ry > y + STEP + 0.01 && ry - 0.32 < y + PH) return true;   // gövdeler, alt boşluk açık kalır
    }
    return false;
  }
    return { goldBox: goldBox, plateZone: plateZone, ladderX: ladderX, ladderZ: ladderZ, addClimb: addClimb, archTrimX: archTrimX, darkCeil: darkCeil, addRamp: addRamp, rampYAt: rampYAt, rampBlocksAt: rampBlocksAt };
  }

  P.lego = helpers;
})();
