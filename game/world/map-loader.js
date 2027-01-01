/* BASIC-STRIKE · Harita yükleyici
   maps/ klasöründeki tanımları toplar, seçilen haritayı kurar ve eskisini temizler. */
'use strict';

// harita tanımları maps/ klasöründeki dosyalardan gelir (index.html'de bu dosyadan önce yüklenir)
var MAP_DEFS = {};
(function () {
  var src = window.BS_MAPS || {};
  for (var id in src) {
    var m = src[id];
    MAP_DEFS[id] = {
      name: m.name, desc: m.desc, theme: m.theme, wallH: m.wallH,
      restricted: !!m.restricted, duel: !!m.duel, street: !!m.street,
      buy: m.buy || null,
      spawns: m.spawns, miniLabels: m.miniLabels, routes: m.routes,
      build: m.build, spawnsFn: m.spawnsFn, postBuild: m.postBuild,
      casual: m.casual || null, sites: m.sites || null, tactics: m.tactics || null, surface: m.surface || null      // casual modu, bomba bölgeleri, bot taktikleri, ayak sesi zemini
    };
  }
})();

function buildWallsAndFloor() {
  var wallGeos = [], i2, j2, j0, i0, len, gg;
  lineSegs.forEach(function (s) {                 // eğik sınır: yüzü tam çizgide, kalınlığı dışa doğru
    var h = s.h || WALL_H;
    gg = boxGeo(s.len, h, 0.3, 0.5);
    gg.rotateY(Math.atan2(s.nx, s.nz));
    gg.translate((s.ax + s.bx) / 2 - s.nx * 0.15, h / 2, (s.az + s.bz) / 2 - s.nz * 0.15);
    wallGeos.push(gg);
  });
  if (!mapLine) for (i2 = GX; i2 <= GX + GW; i2++) {
    j2 = GZ;
    while (j2 < GZ + GD) {
      if (walkable(i2 - 1, j2) !== walkable(i2, j2)) {
        j0 = j2;
        while (j2 < GZ + GD && walkable(i2 - 1, j2) !== walkable(i2, j2)) j2++;
        len = j2 - j0;
        gg = boxGeo(WALL_T, WALL_H, len, 0.5);
        gg.translate(i2, WALL_H / 2, j0 + len / 2);
        wallGeos.push(gg);
      } else j2++;
    }
  }
  if (!mapLine) for (j2 = GZ; j2 <= GZ + GD; j2++) {
    i2 = GX;
    while (i2 < GX + GW) {
      if (walkable(i2, j2 - 1) !== walkable(i2, j2)) {
        i0 = i2;
        while (i2 < GX + GW && walkable(i2, j2 - 1) !== walkable(i2, j2)) i2++;
        len = i2 - i0;
        gg = boxGeo(len, WALL_H, WALL_T, 0.5);
        gg.translate(i0 + len / 2, WALL_H / 2, j2);
        wallGeos.push(gg);
      } else i2++;
    }
  }
  wallMesh = new THREE.Mesh(mergeGeos(wallGeos), worldMats.wall);
  wallMesh.castShadow = true; wallMesh.receiveShadow = true;
  worldRoot.add(wallMesh);

  if (currentMap.theme === 'village') {
    var fw = GW + 70, fd = GD + 70;
    var padTex = currentMap.street ? texStreet : texCobble;
    texGrass.repeat.set(fw / 9, fd / 9);
    floor = new THREE.Mesh(new THREE.PlaneGeometry(fw, fd), worldMats.floor);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(GX + GW / 2, 0, GZ + GD / 2);
    floor.receiveShadow = true;
    worldRoot.add(floor);
    var padMat = new THREE.MeshLambertMaterial({ map: padTex });
    padMat.polygonOffset = true;
    padMat.polygonOffsetFactor = -1;
    padMat.polygonOffsetUnits = -4;
    // odalar birbirinin üstüne bindiği için derinlik yazımı kapalı; aksi halde
    // eş düzlemli döşeme kopyaları z-fighting ile titrer
    padMat.depthWrite = false;
    var padGeos = [];
    for (var r = 0; r < ROOMS.length; r++) {
      var room = ROOMS[r];
      var pg = new THREE.PlaneGeometry(room.w, room.d);
      var puv = pg.attributes.uv;
      for (var pu = 0; pu < puv.count; pu++)
        puv.setXY(pu, puv.getX(pu) * room.w / 2.4, puv.getY(pu) * room.d / 2.4);
      pg.rotateX(-Math.PI / 2);
      pg.translate(room.x + room.w / 2, 0.06, room.z + room.d / 2);
      padGeos.push(pg);
    }
    var pad = new THREE.Mesh(mergeGeos(padGeos), padMat);
    pad.renderOrder = 1;
    pad.receiveShadow = true; pad.userData.noHit = true; pad.userData.pad = true;
    worldRoot.add(pad);
  } else {
    var fw2 = GW + 50, fd2 = GD + 50;
    if (currentMap.theme === 'legofield') worldMats.floorMap.repeat.set(fw2 / 2, fd2 / 2);
    else { var fs = worldMats.floorSize || 6; worldMats.floorMap.repeat.set(fw2 / fs, fd2 / fs); }      // floorSize: zemin dokusunun kapladığı metre
    floor = new THREE.Mesh(new THREE.PlaneGeometry(fw2, fd2), worldMats.floor);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(GX + GW / 2, 0, GZ + GD / 2);
    floor.receiveShadow = true;
    worldRoot.add(floor);
  }
  if (currentMap.postBuild) currentMap.postBuild(MAP_KIT);
  flushBatches();
}

// güneşin gölge alanını haritaya sığdırır; alan küçüldükçe gölge netleşir
function fitSunShadow() {
  var half = Math.min(110, Math.sqrt(GW * GW + GD * GD) / 2 + 8), c = sun.shadow.camera;
  sun.target.position.set(GX + GW / 2, 0, GZ + GD / 2);
  sun.position.add(sun.target.position);
  c.left = c.bottom = -half; c.right = c.top = half;
  c.updateProjectionMatrix();
}

function clearWorld() {
  for (var i = worldRoot.children.length - 1; i >= 0; i--) {
    var o = worldRoot.children[i];
    worldRoot.remove(o);
    o.traverse(function (m) {
      if (m.isMesh || m.isPoints) {
        if (m.geometry) m.geometry.dispose();
        if (m.material && m.material.userData && m.material.userData.ownMap && m.material.map) m.material.map.dispose();
      }
    });
  }
  props.length = 0;
  climbZones.length = 0;
  ramps.length = 0;
  ledgeRamps.length = 0;
  rails.length = 0;
  ROOMS.length = 0;
  grid = null; brush = null; clearMapLine();
  wallMesh = null; floor = null;
  if (typeof clearBots === 'function') clearBots();
  if (typeof clearEffects === 'function') clearEffects();
  clearGuns(); bombReset();
}

function loadMap(id) {
  var def = MAP_DEFS[id] || MAP_DEFS.kervan;
  currentMap = def;
  currentMapId = MAP_DEFS[id] ? id : 'kervan';
  if (def.duel) { duelSwap = 0; duelRound = 1; duelRoundOver = false; duelEndT = duelHold = 0; }
  WALL_H = def.wallH || 4.6;
  clearWorld();
  worldMats = makeWorldMaterials(def.theme);
  buildTheme = def.theme;
  applyTheme(def.theme);
  syncMapKit();
  def.build(MAP_KIT);
  buildGrid();
  fitSunShadow();
  syncMapKit();
  buildWallsAndFloor();
  shadowDirty = true;
  buildMinimap();
  rebuildMapSpawns();
  if (typeof respawn === 'function') respawn();
  rebuildHittables();
  if (typeof buildSurfaces === 'function') buildSurfaces();      // mermi izinin yüzey türü: game/effects/surfaces.js
  if (typeof updateMapHud === 'function') updateMapHud();
}
