/* BASIC-STRIKE · Harita: Aim Redline
   build: yerleşim (oda, kasa, duvar) · spawns: doğuş noktaları · routes: bot devriye yolları */
(function () {
  var M = window.BS_MAPS = window.BS_MAPS || {};

  function buildRedline(K) {
    var addBarrel = K.addBarrel, addCrate = K.addCrate, addMetalCrate = K.addMetalCrate, addRoom = K.addRoom, warehouseCeiling = K.warehouseCeiling, D = window.BS_MAP_PARTS.depot(K), i;
    addRoom(-12, -17, 24, 34, txt('Depo Salonu'));

    // zemin: takım alanları ve sarı yol çizgileri
    D.area(-11.6, -6.6, 2.6, 13.2, 'blue'); D.area(9, -6.6, 2.6, 13.2, 'red');
    D.line(-3.4, -16.6, -3.28, 16.6, 0xb98f35); D.line(3.28, -16.6, 3.4, 16.6, 0xb98f35);

    // merkez çelik konteyner
    addMetalCrate(-1.5, -1.2, 3.0, 2.4, 2.3);

    // 180° dönel simetrik siper yerleşimi (her parça eşiyle aynı)
    addCrate(3.8, 8.0, 2.0, 2.0, 1.7);
    addCrate(-5.8, -10.0, 2.0, 2.0, 1.7);
    addCrate(3.6, 5.2, 1.4, 1.4, 0.85);
    addCrate(-5.0, -6.6, 1.4, 1.4, 0.85);
    addMetalCrate(-8.2, 8.4, 2.6, 2.6, 2.3);
    addMetalCrate(5.6, -11.0, 2.6, 2.6, 2.3);
    addCrate(7.2, 9.0, 1.7, 1.7, 0.9);
    addCrate(-8.9, -10.7, 1.7, 1.7, 0.9);
    addCrate(-4.8, 7.0, 1.7, 1.7, 0.9);
    addCrate(3.1, -8.7, 1.7, 1.7, 0.9);
    // istiflenmiş ahşap kasalar
    addCrate(-9.2, 6.0, 2.2, 2.2, 0.9);
    addCrate(-9.0, 6.2, 1.6, 1.6, 0.85, 0.9);
    addCrate(7.0, -8.2, 2.2, 2.2, 0.9);
    addCrate(7.4, -7.8, 1.6, 1.6, 0.85, 0.9);
    // konteyner üstü kasalar
    addCrate(-7.9, 8.7, 1.3, 1.3, 0.7, 2.3);
    addCrate(6.6, -10.0, 1.3, 1.3, 0.7, 2.3);
    // varil çiftleri
    addBarrel(-3.4, 2.6); addBarrel(3.4, -2.6);
    addBarrel(6.0, 6.6); addBarrel(-6.0, -6.6);
    // doğuş önü siper kasaları: mavi sağdan sola, kırmızı soldan sağa
    addCrate(-7.6, 2.6, 1.5, 1.5, 1.8);
    addCrate(-7.6, -2.2, 1.5, 1.5, 1.8);
    addCrate(-7.6, -7.0, 1.5, 1.5, 1.8);
    addCrate(6.1, -2.6, 1.5, 1.5, 1.8);
    addCrate(6.1, 2.2, 1.5, 1.5, 1.8);
    addCrate(6.1, 7.0, 1.5, 1.5, 1.8);

    // tavan + aydınlatma
    warehouseCeiling(-12, -17, 24, 34, 7.5);

    // duvarlar: iki ucunda kepenk, yukarıda pencereler, aralarda pano ve yangın dolabı
    D.shutter(-12, -2.833, 'w', 4.4, 3.6, 'blue'); D.shutter(12, 2.833, 'e', 4.4, 3.6, 'red');
    D.shutter(-9, -17, 'n', 3.6, 3.2, ''); D.shutter(9, 17, 's', 3.6, 3.2, '');
    for (i = 0; i < 6; i++) { D.pane(-12, -14.17 + i * 5.667, 'w', 3.3, 1.5, 5); D.pane(12, -14.17 + i * 5.667, 'e', 3.3, 1.5, 5); }
    [-9, -3, 3, 9].forEach(function (x) { D.pane(x, -17, 'n', 3.3, 1.5, 5); D.pane(x, 17, 's', 3.3, 1.5, 5); });
    D.panel(-12, 9.2, 'w'); D.panel(12, -9.2, 'e'); D.hose(4.2, -17, 'n'); D.hose(-4.2, 17, 's');
  }

  // duvarlar kurulduktan sonra: tuğla, çelik direkler, zemin
  function redlinePostBuild(K) { window.BS_MAP_PARTS.depot(K).hall(); }

  function redlineSpawnList(K) {
    var findClearSpot = K.findClearSpot;
    var blue = [], red = [], cols = [-11.2, -9.5, -7.8], rows = [5.0, 2.5, 0, -2.5, -5.0, -8.0], i, j, s;
    for (i = 0; i < cols.length; i++)
      for (j = 0; j < rows.length; j++) {
        s = findClearSpot(cols[i], rows[j], 0.55) || { x: cols[i], z: rows[j] };
        blue.push({ x: s.x, z: s.z, yaw: -Math.PI / 2 });
        s = findClearSpot(-cols[i], -rows[j], 0.55) || { x: -cols[i], z: -rows[j] };
        red.push({ x: s.x, z: s.z, yaw: Math.PI / 2 });
      }
    return { blue: blue, red: red };
  }

  M.redline = {
      name: 'Aim Redline', desc: txt('Depo salonu · kasa düelloları · hızlı tempo'), theme: 'warehouse',
      buy: { blue: ['rifle2', 'pistol'], red: ['rifle', 'pistol'] },
      casual: { bomb: false, money: false, freeze: 3 },      // turlu mod: karşı takımı bitiren kazanır, silah serbest; tur başında 3 sn beklenir
      wallH: 7.5, restricted: false, build: buildRedline, postBuild: redlinePostBuild, spawnsFn: redlineSpawnList,
      spawns: { blue: { x: -10.4, z: 0, yaw: -Math.PI / 2, name: txt('Mavi Spawn') }, red: { x: 10.4, z: 0, yaw: Math.PI / 2, name: txt('Kırmızı Spawn') } },
      miniLabels: [{ t: txt('MAVİ'), x: -4.2, z: 9.5 }, { t: txt('KIRMIZI'), x: 3.2, z: -9.5 }],
      routes: {
        blue: [
          [[-10, -1.5], [-7, -2.0], [-4.6, -2.6], [-1.8, -3.4], [1.5, -4.2], [4.6, -4.4], [7.5, -4.2], [10, -3.0]],
          [[-10, 1.8], [-7.2, 2.8], [-4.6, 3.9], [-1.2, 4.3], [1.8, 4.4], [4.4, 4.0], [7.4, 3.2], [10, 1.8]],
          [[-10.4, -3.5], [-9.2, -6.2], [-7.4, -7.8], [-4.2, -7.4], [-2.4, -6.2], [-1.6, -4.6], [0.4, -4.3], [3.0, -5.4], [5.4, -6.2], [8.6, -5.2], [10.2, -4.6]],
          [[-10.4, 3.5], [-10.6, 7.0], [-9.4, 10.8], [-6.0, 13.4], [-2.0, 13.6], [2.0, 13.4], [6.0, 12.8], [8.8, 11.6], [10.4, 9.0], [10.6, 5.0], [10.2, 2.0]],
          [[-9.6, 0], [-7.0, 0.2], [-4.5, 0.6], [-2.4, 2.2], [0, 2.3], [2.4, 1.8], [4.8, 1.2], [7.2, 1.0], [9.6, 0.2]]
        ],
        red: [
          [[10, 1.5], [7, 2.0], [4.6, 2.6], [1.8, 3.4], [-1.5, 4.2], [-4.6, 4.4], [-7.5, 4.2], [-10, 3.0]],
          [[10, -1.8], [7.2, -2.8], [4.6, -3.9], [1.2, -4.3], [-1.8, -4.4], [-4.4, -4.0], [-7.4, -3.2], [-10, -1.8]],
          [[10.4, 3.5], [9.2, 6.2], [7.4, 7.8], [4.2, 7.4], [2.4, 6.2], [1.6, 4.6], [-0.4, 4.3], [-3.0, 5.4], [-5.4, 6.2], [-8.6, 5.2], [-10.2, 4.6]],
          [[10.4, -3.5], [10.6, -7.0], [9.4, -10.8], [6.0, -13.4], [2.0, -13.6], [-2.0, -13.4], [-6.0, -12.8], [-8.8, -11.6], [-10.4, -9.0], [-10.6, -5.0], [-10.2, -2.0]],
          [[9.6, 0], [7.0, -0.2], [4.5, -0.6], [2.4, -2.2], [0, -2.3], [-2.4, -1.8], [-4.8, -1.2], [-7.2, -1.0], [-9.6, -0.2]]
        ]
      }
  };
})();
