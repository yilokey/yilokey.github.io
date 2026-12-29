/* BASIC-STRIKE · Harita parçaları: Köy
   Ev, ağaç, tezgâh, çeşme, kuyu, saman, araba, bank, çit, değirmen, şapel ve ahır. Köy ve Banana kullanır. */
(function () {
  var P = window.BS_MAP_PARTS = window.BS_MAP_PARTS || {};

  function helpers(K) {
    var batchAdd = K.batchAdd, batchMat = K.batchMat, bloom = K.bloom, bmAshlarTint = K.bmAshlarTint, bmCrop = K.bmCrop, bmIron = K.bmIron, bmLampGlow = K.bmLampGlow, bmLeaf = K.bmLeaf, bmSoil = K.bmSoil, bmTrunk = K.bmTrunk, bmWood = K.bmWood, boxGeo = K.boxGeo, props = K.props, texAshlar = K.texAshlar, texDoorWood = K.texDoorWood, texPlaster = K.texPlaster, texRoofTile = K.texRoofTile, worldRoot = K.worldRoot;

  function house(x, z, w, d, h, wallColor, roofColor) {
    var body = new THREE.BoxGeometry(w, h, d);
    body.translate(x, h / 2, z);
    batchAdd('houseBody_' + wallColor, batchMat(wallColor), body);
    var roofH = Math.max(1.3, h * 0.42);
    var roof = new THREE.ConeGeometry(Math.sqrt(w * w + d * d) / 2 * 1.1, roofH, 4);
    roof.rotateY(Math.PI / 4);
    roof.translate(x, h + roofH / 2, z);
    batchAdd('houseRoof_' + roofColor, batchMat(roofColor), roof);
    var detMat = batchMat(0x4a3524);
    var winW = Math.min(1.0, w * 0.18), winH = Math.min(1.2, h * 0.28);
    for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) {
      var win = new THREE.BoxGeometry(winW, winH, 0.12);
      win.translate(x + sx * w * 0.25, h * 0.58, z + sz * (d / 2 + 0.02));
      batchAdd('houseDetail', detMat, win, { cast: false });
    }
    var dw = Math.min(1.9, h * 0.42);
    var door = new THREE.BoxGeometry(0.9, dw, 0.14);
    door.translate(x, dw / 2, z + d / 2 + 0.02);
    batchAdd('houseDetail', detMat, door, { cast: false });
  }
  function tree(x, z, s) {
    s = s || 1;
    var tg = new THREE.CylinderGeometry(0.17 * s, 0.28 * s, 2.3 * s, 8);
    tg.translate(x, 1.15 * s, z);
    batchAdd('treeTrunk', bmTrunk, tg);
    var fol = [[0, 2.7, 0, 1.25], [0.7, 2.2, 0.35, 0.85], [-0.6, 2.3, -0.3, 0.9], [0.1, 3.3, 0.15, 0.75]];
    for (var i = 0; i < fol.length; i++) {
      var f = fol[i];
      var leaf = new THREE.SphereGeometry(f[3] * s, 10, 8);
      leaf.translate(x + f[0] * s, f[1] * s, z + f[2] * s);
      batchAdd('treeLeaf', bmLeaf, leaf);
    }
    props.push({ x0: x - 0.32 * s, x1: x + 0.32 * s, z0: z - 0.32 * s, z1: z + 0.32 * s, y0: 0, y1: 2.3 * s });
  }
  function stall(x, z, rot, color) {
    rot = rot || 0;
    var postGeo = new THREE.BoxGeometry(0.14, 2.1, 0.14);
    var pts = [[-1.25, -0.85], [1.25, -0.85], [-1.25, 0.85], [1.25, 0.85]];
    var woodMat = batchMat(0x7a5a34);
    for (var i = 0; i < pts.length; i++) {
      var pgeo = postGeo.clone();
      pgeo.translate(pts[i][0], 1.05, pts[i][1]);
      pgeo.rotateY(rot);
      pgeo.translate(x, 0, z);
      batchAdd('stallWood', woodMat, pgeo);
    }
    var canopy = new THREE.BoxGeometry(3.05, 0.09, 2.25);
    canopy.rotateZ(0.07);
    canopy.translate(0, 2.12, 0);
    canopy.rotateY(rot);
    canopy.translate(x, 0, z);
    batchAdd('stallTop_' + color, batchMat(color), canopy);
    var table = new THREE.BoxGeometry(2.3, 0.7, 1.05);
    table.translate(0, 0.35, 0.12);
    table.rotateY(rot);
    table.translate(x, 0, z);
    batchAdd('stallWood', woodMat, table);
    var fruit = new THREE.BoxGeometry(0.62, 0.34, 0.52);
    fruit.translate(-0.55, 0.87, 0.12);
    fruit.rotateY(rot);
    fruit.translate(x, 0, z);
    batchAdd('stallFruit', batchMat(0xcf9f3a), fruit, { cast: false });
    props.push({ x0: x - 1.2, x1: x + 1.2, z0: z - 0.55, z1: z + 0.65, y0: 0, y1: 0.7 });
  }
  function fountain(x, z) {
    var stone = new THREE.MeshLambertMaterial({ color: 0x9a9484 });
    var base = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.75, 22), stone);
    base.position.set(x, 0.375, z); base.castShadow = true; base.receiveShadow = true; worldRoot.add(base);
    var water = new THREE.Mesh(new THREE.CircleGeometry(2.04, 22),
      new THREE.MeshLambertMaterial({ color: 0x3c7d9a, transparent: true, opacity: 0.85 }));
    water.rotation.x = -Math.PI / 2; water.position.set(x, 0.78, z); worldRoot.add(water);
    var col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.0, 10), stone);
    col.position.set(x, 1.75, z); col.castShadow = true; worldRoot.add(col);
    var bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.68, 0.22, 14), stone);
    bowl.position.set(x, 2.55, z); bowl.castShadow = true; worldRoot.add(bowl);
    props.push({ x0: x - 2.3, x1: x + 2.3, z0: z - 2.3, z1: z + 2.3, y0: 0, y1: 0.75 });
  }
  function villageWell(x, z) {
    var stone = new THREE.MeshLambertMaterial({ map: texAshlar });
    var wood = new THREE.MeshLambertMaterial({ map: texDoorWood });
    var body = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.95, 14), stone);
    body.position.set(x, 0.475, z); body.castShadow = true; body.receiveShadow = true;
    worldRoot.add(body);
    var water = new THREE.Mesh(new THREE.CircleGeometry(0.92, 14),
      new THREE.MeshLambertMaterial({ color: 0x2e5d73 }));
    water.rotation.x = -Math.PI / 2; water.position.set(x, 0.96, z);
    worldRoot.add(water);
    for (var s = -1; s <= 1; s += 2) {
      var post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 0.14), wood);
      post.position.set(x + s * 1.15, 1.15, z);
      post.castShadow = true; worldRoot.add(post);
    }
    var beam = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.14, 0.14), wood);
    beam.position.set(x, 2.3, z); worldRoot.add(beam);
    var rMat = new THREE.MeshLambertMaterial({ map: texRoofTile });
    var roofL = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.09, 0.8), rMat);
    roofL.position.set(x, 2.44, z - 0.33); roofL.rotation.x = -0.52; roofL.castShadow = true; worldRoot.add(roofL);
    var roofR = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.09, 0.8), rMat);
    roofR.position.set(x, 2.44, z + 0.33); roofR.rotation.x = 0.52; roofR.castShadow = true; worldRoot.add(roofR);
    props.push({ x0: x - 1.15, x1: x + 1.15, z0: z - 1.15, z1: z + 1.15, y0: 0, y1: 0.95 });
  }
  function villageHaystack(x, z, s) {
    s = s || 1;
    var base = new THREE.CylinderGeometry(1.15 * s, 1.3 * s, 1.5 * s, 12);
    base.translate(x, 0.75 * s, z);
    batchAdd('hayBase', batchMat(0xc6a75a), base);
    var top = new THREE.ConeGeometry(1.18 * s, 0.95 * s, 12);
    top.translate(x, 1.95 * s, z);
    batchAdd('hayTop', batchMat(0xa98f47), top);
    props.push({ x0: x - 1.25 * s, x1: x + 1.25 * s, z0: z - 1.25 * s, z1: z + 1.25 * s, y0: 0, y1: 1.6 * s });
  }
  function villageCart(x, z, rot) {
    rot = rot || 0;
    var bed = new THREE.BoxGeometry(2.5, 0.16, 1.25);
    bed.translate(0, 0.78, 0); bed.rotateY(rot); bed.translate(x, 0, z);
    batchAdd('cartWood', bmWood, bed);
    for (var s = -1; s <= 1; s += 2) {
      var side = new THREE.BoxGeometry(2.5, 0.42, 0.08);
      side.translate(0, 0.99, s * 0.62); side.rotateY(rot); side.translate(x, 0, z);
      batchAdd('cartWood', bmWood, side);
      var wheel = new THREE.CylinderGeometry(0.6, 0.6, 0.14, 12);
      wheel.rotateZ(Math.PI / 2);
      wheel.translate(s * 0.92, 0.6, 0.68); wheel.rotateY(rot); wheel.translate(x, 0, z);
      batchAdd('cartDark', batchMat(0x4a3220), wheel);
      var shaft = new THREE.BoxGeometry(0.09, 0.09, 1.5);
      shaft.rotateX(-0.22);
      shaft.translate(s * 0.55, 0.6, -1.25); shaft.rotateY(rot); shaft.translate(x, 0, z);
      batchAdd('cartWood', bmWood, shaft);
    }
    var c = Math.abs(Math.cos(rot)), s2 = Math.abs(Math.sin(rot));
    props.push({ x0: x - (c * 1.35 + s2 * 0.75), x1: x + (c * 1.35 + s2 * 0.75),
      z0: z - (s2 * 1.35 + c * 0.75), z1: z + (s2 * 1.35 + c * 0.75), y0: 0, y1: 1.05 });
  }
  function villageBench(x, z, rot) {
    rot = rot || 0;
    var wood = new THREE.MeshLambertMaterial({ map: texDoorWood });
    var g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
    var seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.52), wood);
    seat.position.set(0, 0.46, 0); seat.castShadow = true; g.add(seat);
    var back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, 0.08), wood);
    back.position.set(0, 0.72, -0.24); back.castShadow = true; g.add(back);
    for (var s = -1; s <= 1; s += 2) {
      var leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.46, 0.46), wood);
      leg.position.set(s * 0.78, 0.23, 0); g.add(leg);
    }
    worldRoot.add(g);
    var c = Math.abs(Math.cos(rot)), s2 = Math.abs(Math.sin(rot));
    props.push({ x0: x - (c * 1.0 + s2 * 0.3), x1: x + (c * 1.0 + s2 * 0.3),
      z0: z - (s2 * 1.0 + c * 0.3), z1: z + (s2 * 1.0 + c * 0.3), y0: 0, y1: 0.5 });
  }
  function villageFence(x, z, len, alongX) {
    var posts = Math.max(2, Math.round(len / 1.6) + 1);
    for (var i = 0; i < posts; i++) {
      var t = i / (posts - 1);
      var post = new THREE.BoxGeometry(0.12, 1.0, 0.12);
      post.translate(alongX ? t * len : 0, 0.5, alongX ? 0 : t * len);
      post.translate(x, 0, z);
      batchAdd('fenceWood', bmWood, post);
    }
    for (var r = 0; r < 2; r++) {
      var rail = new THREE.BoxGeometry(alongX ? len : 0.07, 0.08, alongX ? 0.07 : len);
      rail.translate(alongX ? len / 2 : 0, 0.38 + r * 0.42, alongX ? 0 : len / 2);
      rail.translate(x, 0, z);
      batchAdd('fenceWood', bmWood, rail);
    }
    props.push(alongX
      ? { x0: x, x1: x + len, z0: z - 0.14, z1: z + 0.14, y0: 0, y1: 1.0 }
      : { x0: x - 0.14, x1: x + 0.14, z0: z, z1: z + len, y0: 0, y1: 1.0 });
  }
  function villageGarden(x, z, w, d) {
    var border = boxGeo(w, 0.62, d, 0.6);
    border.translate(x + w / 2, 0.31, z + d / 2);
    batchAdd('gardenStone', bmAshlarTint, border);
    var inner = new THREE.BoxGeometry(Math.max(0.4, w - 0.5), 0.1, Math.max(0.4, d - 0.5));
    inner.translate(x + w / 2, 0.63, z + d / 2);
    batchAdd('gardenSoil', bmSoil, inner, { cast: false, recv: false });
    var nx = Math.max(1, Math.floor((w - 0.6) / 0.8)), nz = Math.max(1, Math.floor((d - 0.6) / 0.8));
    for (var i = 0; i < nx; i++) for (var j = 0; j < nz; j++) {
      var b = new THREE.SphereGeometry(0.15, 6, 5);
      b.scale(1, 0.7, 1);
      b.translate(x + 0.35 + (i + 0.5) * (w - 0.7) / nx, 0.7, z + 0.35 + (j + 0.5) * (d - 0.7) / nz);
      batchAdd('cropLeaf', bmCrop, b, { cast: false, recv: false });
    }
    props.push({ x0: x, x1: x + w, z0: z, z1: z + d, y0: 0, y1: 0.62 });
  }
  function villageLamp(x, z) {
    var post = new THREE.CylinderGeometry(0.06, 0.09, 3.2, 6);
    post.translate(x, 1.6, z);
    batchAdd('lampIron', bmIron, post);
    var arm = new THREE.BoxGeometry(0.5, 0.06, 0.06);
    arm.translate(x + 0.22, 3.18, z);
    batchAdd('lampIron', bmIron, arm);
    var lamp = new THREE.BoxGeometry(0.18, 0.26, 0.18);
    lamp.translate(x + 0.42, 3.0, z);
    batchAdd('lampGlow', bmLampGlow, lamp, { cast: false, recv: false });
    var cap = new THREE.BoxGeometry(0.26, 0.06, 0.26);
    cap.translate(x + 0.42, 3.16, z);
    batchAdd('lampIron', bmIron, cap);
    props.push({ x0: x - 0.15, x1: x + 0.15, z0: z - 0.15, z1: z + 0.15, y0: 0, y1: 3.2 });
  }
  function villagePlanter(x, z, rot) {
    bananaPlanter(x, z, rot);
    props.push({ x0: x - 0.56, x1: x + 0.56, z0: z - 0.26, z1: z + 0.26, y0: 0, y1: 0.45 });
  }
  function bananaPlanter(x, z, rotY) {
    var wood = new THREE.MeshLambertMaterial({ color: 0x6f4a2c });
    var leaf = new THREE.MeshLambertMaterial({ color: 0x1b3a12 });
    var bloom = new THREE.MeshLambertMaterial({ color: 0x4d100a });
    var g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY || 0;
    var box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.46), wood);
    box.position.set(0, 0.21, 0); box.castShadow = true; box.receiveShadow = true; g.add(box);
    for (var i = 0; i < 5; i++) {
      var s = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), (i % 3 === 0 ? bloom : leaf));
      s.position.set(-0.42 + i * 0.21, 0.5 + (i % 2) * 0.05, (i % 2 ? 0.1 : -0.09));
      s.castShadow = true; g.add(s);
    }
    g.traverse(function (o) { if (o.isMesh) o.userData.noHit = true; });
    worldRoot.add(g);
  }
  function villageWindmill(x, z) {
    var stone = new THREE.MeshLambertMaterial({ map: texAshlar });
    var wood = new THREE.MeshLambertMaterial({ map: texDoorWood });
    var tower = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.5, 7.2, 14), stone);
    tower.position.set(x, 3.6, z); tower.castShadow = true; tower.receiveShadow = true; worldRoot.add(tower);
    var cap = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.8, 14), new THREE.MeshLambertMaterial({ map: texRoofTile }));
    cap.position.set(x, 8.1, z); cap.castShadow = true; worldRoot.add(cap);
    var hub = new THREE.Group(); hub.position.set(x, 7.0, z + 2.4);
    for (var i = 0; i < 4; i++) {
      var arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2;
      var blade = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.4, 0.07), wood);
      blade.position.set(0, 1.85, 0); blade.castShadow = true; arm.add(blade);
      var rib = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.05), wood);
      rib.position.set(0, 0.6, 0.03); arm.add(rib);
      hub.add(arm);
    }
    worldRoot.add(hub);
    props.push({ x0: x - 2.5, x1: x + 2.5, z0: z - 2.5, z1: z + 2.5, y0: 0, y1: 7.2 });
  }
  function gableRoof(x, z, w, d, h, roofMat, endMat) {
    var rh = Math.max(1.2, Math.min(w, d) * 0.32);
    var ang = Math.atan2(rh, d / 2);
    var len = Math.sqrt((d / 2) * (d / 2) + rh * rh) + 0.5;
    for (var s = -1; s <= 1; s += 2) {
      var slab = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.2, len), roofMat);
      slab.position.set(x, h + rh / 2, z + s * d / 4);
      slab.rotation.x = s * ang;
      slab.castShadow = true; slab.receiveShadow = true; worldRoot.add(slab);
    }
    var shp = new THREE.Shape();
    shp.moveTo(-d / 2, 0); shp.lineTo(d / 2, 0); shp.lineTo(0, rh); shp.closePath();
    var gableMat = endMat.clone(); gableMat.side = THREE.DoubleSide;
    for (var e = -1; e <= 1; e += 2) {
      var tg = new THREE.ShapeGeometry(shp);
      tg.rotateY(e * Math.PI / 2);
      tg.translate(x + e * w / 2, h, z);
      var gm = new THREE.Mesh(tg, gableMat);
      gm.castShadow = true; worldRoot.add(gm);
    }
  }
  function villageChapel(x, z) {
    var stone = new THREE.MeshLambertMaterial({ map: texAshlar });
    var roof = new THREE.MeshLambertMaterial({ map: texRoofTile });
    var dark = new THREE.MeshLambertMaterial({ color: 0x2a2016 });
    var body = new THREE.Mesh(boxGeo(12, 6, 8, 0.7), stone);
    body.position.set(x, 3, z); body.castShadow = true; body.receiveShadow = true; worldRoot.add(body);
    gableRoof(x, z, 12, 8, 6, roof, stone);
    var tx = x + 7.0, tz = z + 2.6;
    var tower = new THREE.Mesh(boxGeo(2.6, 10.5, 2.6, 0.6), stone);
    tower.position.set(tx, 5.25, tz); tower.castShadow = true; tower.receiveShadow = true; worldRoot.add(tower);
    var spire = new THREE.Mesh(new THREE.ConeGeometry(2.0, 2.4, 4), roof);
    spire.position.set(tx, 11.7, tz); spire.rotation.y = Math.PI / 4; spire.castShadow = true; worldRoot.add(spire);
    var bellHole = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 0.1), dark);
    bellHole.position.set(tx, 8.4, tz + 1.33); worldRoot.add(bellHole);
    var door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.4, 0.12), dark);
    door.position.set(x, 1.7, z + 4.06); worldRoot.add(door);
    for (var wx = -1; wx <= 1; wx += 2) {
      var win = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.1), dark);
      win.position.set(x + wx * 3.4, 3.4, z + 4.06); worldRoot.add(win);
    }
    props.push({ x0: x - 6, x1: x + 6, z0: z - 4, z1: z + 4, y0: 0, y1: 7.2 });
    props.push({ x0: tx - 1.3, x1: tx + 1.3, z0: tz - 1.3, z1: tz + 1.3, y0: 0, y1: 10.5 });
  }
  function villageBarn(x, z) {
    var wood = new THREE.MeshLambertMaterial({ map: texDoorWood });
    var roof = new THREE.MeshLambertMaterial({ map: texRoofTile });
    var body = new THREE.Mesh(boxGeo(14, 5.6, 9, 0.8), wood);
    body.position.set(x, 2.8, z); body.castShadow = true; body.receiveShadow = true; worldRoot.add(body);
    gableRoof(x, z, 14, 9, 5.6, roof, wood);
    var door = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 0.12), new THREE.MeshLambertMaterial({ color: 0x35240f }));
    door.position.set(x, 1.8, z + 4.56); worldRoot.add(door);
    props.push({ x0: x - 7, x1: x + 7, z0: z - 4.5, z1: z + 4.5, y0: 0, y1: 5.8 });
  }
  function villageSightBlock(x, z, w, d, h) {
    var plaster = new THREE.MeshLambertMaterial({ map: texPlaster, color: 0xd8c9a8 });
    var stone = new THREE.MeshLambertMaterial({ map: texAshlar });
    var roof = new THREE.MeshLambertMaterial({ map: texRoofTile });
    var dark = new THREE.MeshLambertMaterial({ color: 0x2a2016 });
    var base = new THREE.Mesh(boxGeo(w, 1.6, d, 0.6), stone);
    base.position.set(x, 0.8, z); base.castShadow = true; base.receiveShadow = true; worldRoot.add(base);
    var body = new THREE.Mesh(boxGeo(w, h - 1.6, d - 0.2, 0.8), plaster);
    body.position.set(x, 1.6 + (h - 1.6) / 2, z); body.castShadow = true; body.receiveShadow = true; worldRoot.add(body);
    gableRoof(x, z, w - 0.2, d - 0.2, h, roof, plaster);
    var door = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.7, 0.12), dark);
    door.position.set(x, 1.35, z + d / 2 + 0.07); worldRoot.add(door);
    for (var ws = -1; ws <= 1; ws += 2) {
      var win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 0.1), dark);
      win.position.set(x + ws * w * 0.26, h - 1.9, z + d / 2 + 0.07); worldRoot.add(win);
      var win2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.35, 1.15), dark);
      win2.position.set(x + w / 2 + 0.07, h - 1.9, z + ws * d * 0.22); worldRoot.add(win2);
    }
    props.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: 0, y1: h });
  }
    return { house: house, tree: tree, stall: stall, fountain: fountain, villageWell: villageWell, villageHaystack: villageHaystack, villageCart: villageCart, villageBench: villageBench, villageFence: villageFence, villageGarden: villageGarden, villageLamp: villageLamp, villagePlanter: villagePlanter, bananaPlanter: bananaPlanter, villageWindmill: villageWindmill, gableRoof: gableRoof, villageChapel: villageChapel, villageBarn: villageBarn, villageSightBlock: villageSightBlock };
  }

  P.village = helpers;
})();
