/* BASIC-STRIKE · Harita: Dust II Flat
   Süslerin çizimi: maps/parts/dust_parts.js
   build: yerleşim (oda, kasa, duvar) · spawns: doğuş noktaları · routes: bot devriye yolları */
(function () {
  var M = window.BS_MAPS = window.BS_MAPS || {};

  function buildDust2Flat(K) {
    var D = M.dust2_flat.decor = window.BS_MAP_PARTS.dust(K);
    var addBarrel = K.addBarrel, addBlock = K.addBlock, addCrate = K.addCrate, addRoom = K.addRoom, groundDecal = K.groundDecal, groundTint = K.groundTint, labelTexture = K.labelTexture, letterTexture = K.letterTexture, part = K.part, worldMats = K.worldMats;
    // güney: T tarafı
    addRoom(-22, 39, 21, 10, 'T Spawn');
    addRoom(-37, 27, 15, 22, 'T Plat');
    addRoom(-47, 19, 11, 22, 'T Ramp');
    addRoom(-44, 9, 20, 16, 'Outside Tunnels');
    addRoom(-39, 0, 8, 10, 'Tunnel Stairs');
    addRoom(-46, -9, 27, 10, 'Upper Tunnels');
    addRoom(-37, -14, 4, 7, 'B Tunnel Stairs');
    addRoom(-24, -11, 18, 4, 'Lower Tunnels');

    // orta hat
    addRoom(-10, 11, 5, 28, 'Suicide');
    addRoom(-8, 11, 18, 14, 'Top Mid');
    addRoom(-6, -15, 9, 28, 'Mid');
    addRoom(-8, -18, 11, 5, 'Mid Doors');
    addRoom(4, -15, 3, 28, 'Catwalk');
    addRoom(2, -15, 16, 8, 'A Short Lower');

    // CT tarafı
    addRoom(-23, -38, 17, 21, 'CT Mid');
    addRoom(-9, -38, 21, 14, 'CT Spawn');
    addRoom(-9, -24, 19, 8, 'CT Mid East');       // doğusu ve güneyi duvar: ortadan CT'ye yalnız Mid Doors'tan geçilir
    addRoom(11, -38, 7, 25, 'A Short');

    // A bölgesi
    addRoom(12, -41, 24, 10, 'A Plat');
    addRoom(29, -49, 15, 8, 'Goose');
    addRoom(36, -41, 8, 8, 'A Ramp');
    addRoom(29, -33, 15, 7, 'A Cross');
    addRoom(35, -26, 12, 29, 'Long A');
    addRoom(25, 0, 21, 8, 'Long Corner');
    addRoom(17, 6, 10, 12, 'Long Doors');
    addRoom(17, 18, 9, 16, 'Outside Long');
    addRoom(8, 17, 11, 8, 'Top Mid Link');
    addRoom(27, 6, 8, 16, 'Side Pit');
    addRoom(36, 6, 8, 16, 'Pit');
    addRoom(44, 7, 4, 15, 'Pit Plat');

    // B bölgesi
    addRoom(-46, -51, 11, 18, 'B Plat');
    addRoom(-35, -43, 9, 10, 'B Site');
    addRoom(-26, -41, 3, 4, 'Window');
    addRoom(-28, -34, 7, 9, 'B Doors');
    addRoom(-46, -33, 20, 19, 'B Lower');

    // T tarafı eşyaları
    addCrate(-21, 45.5, 1.6, 1.6, 0.9);
    addBarrel(-21, 40.5);
    addCrate(-35, 46, 2, 2, 1.7);
    addCrate(-33.4, 46.2, 1.2, 1.2, 0.85, 1.7);
    addBarrel(-24, 45);
    addBarrel(-46, 26);
    addCrate(-38, 36, 1.4, 1.4, 0.85);
    addCrate(-41, 12, 1.8, 1.8, 0.85);
    addBarrel(-27, 20);
    addCrate(-30, 22, 1.4, 1.4, 0.85);
    addCrate(-44, -6, 2, 2, 1.4);
    addBarrel(-30, -3);
    addCrate(-15, -10, 2, 2, 0.85);

    // orta hat eşyaları
    addCrate(-5, -10, 2, 2, 1.4);          // XBOX
    addBarrel(1.5, 2);
    addBarrel(7.5, 21); addBarrel(8.9, 21.4);
    addCrate(-7, 23, 1.4, 1.4, 0.85);
    addCrate(16, 23, 1.4, 1.4, 0.85);
    addCrate(16, -9, 1.2, 1.2, 0.85);
    addCrate(16, -30, 1.4, 1.4, 0.85);
    addBarrel(13, -22);

    // CT tarafı eşyaları
    addCrate(-2, -36, 1.6, 1.6, 0.85);
    addBarrel(-4, -28);
    addCrate(-21, -35, 2, 2, 1.7);
    addCrate(-12, -20, 1.6, 1.6, 0.85);
    addBarrel(-20, -24);
    D.sandbags(-13.5, -29.8, 2.8, 0.7);

    // A bölgesi eşyaları
    addCrate(29, -35, 1.6, 1.6, 1.5);      // default
    addCrate(16, -40, 1.4, 1.4, 0.85);     // ninja
    addCrate(26, -32, 1.4, 1.4, 0.85);
    addCrate(41, -39.5, 1.4, 1.4, 0.85);
    addBarrel(36, -46); addBarrel(37.4, -46.2);
    addCrate(40, -47, 1.6, 1.6, 0.85);
    addCrate(40, -30, 1.6, 1.6, 0.85);
    D.car(41, -23.2, 4.2, 1.9, 0x55788a);        // A Car
    addCrate(24.2, -36.6, 1.6, 1.6, 1.5);        // Short çıkışı
    addCrate(24.2, -38.1, 1.3, 1.3, 0.85);
    D.sandbags(19.6, -31.9, 2.6, 0.7);
    addCrate(37, -8, 1.6, 1.6, 0.85);
    addCrate(27, 2, 1.6, 1.6, 0.9);             // blue crate
    addCrate(18, 7, 1.2, 1.2, 0.85);
    addCrate(25.5, 16, 1.2, 1.2, 0.85);
    addCrate(19, 30, 1.8, 1.8, 0.9);
    addBarrel(25, 32);
    addCrate(28.5, 20, 1.4, 1.4, 0.85);
    addBarrel(38, 12);
    addCrate(42, 19, 1.4, 1.4, 0.85);
    addBlock(44, 8, 0.4, 10, 2.2, 0x8f8a7a);    // Pit / Pit Plat ayrımı

    // B bölgesi eşyaları
    addCrate(-29.5, -40.5, 1.6, 1.6, 1.5);      // default
    addCrate(-34, -42.6, 1.2, 1.2, 0.85);
    addCrate(-44, -48, 2, 2, 1.7);
    addBarrel(-37, -46);
    D.car(-30.4, -22.2, 4.1, 1.9, 0x9a4632);     // B Car
    addCrate(-43.6, -47.6, 1.2, 1.2, 0.85, 1.7);
    D.sandbags(-42.5, -27.5, 3, 0.7);
    addCrate(-43.5, -16, 2, 2, 0.9);
    addCrate(-38, -16.5, 1.6, 1.6, 0.85);
    addCrate(-38, -33, 2.2, 2.2, 1.7);          // Big Box

    // kapılar: açıklık 4,2 m, bir kanat kapalı bir kanat açık, arada 2 m kalır
    D.gate('x', -15.7, -8, 3, -4.7, -0.5, -1, 'shut');           // Mid Doors
    D.gate('x', 17.65, 17, 27, 19.6, 23.8, -1, 'shut');          // Long Doors
    D.gate('z', -25, -34, -25, -31.6, -27.4, 'shut', -1);        // B Doors

    // tünellerin tavanı
    D.roof(-46, -9, 27, 10, [[-42, -4], [-35, -4], [-28, -4], [-22, -6]]);
    D.roof(-39, 1, 8, 9, [[-35, 5]]);
    D.roof(-37, -14, 4, 5, [[-35, -11.5]]);
    D.roof(-19, -11, 13, 4, [[-15, -9], [-9.5, -9]]);

    // tabelalar
    D.sign('A', 21.7, 3.85, 18.0, 0, 1, 0, 1.3);
    D.sign('B', -24.65, 3.85, -29.5, 1, 0, 0, 1.3);
    D.sign('B', -35, 3.95, 10.12, 0, 1, 0, 1.2);
    D.sign('B', -3.6, 3.85, -15.35, 0, 1, -1, 1.2); D.sign('A', -1.4, 3.85, -15.35, 0, 1, 1, 1.2);
    D.sign('A', 17.7, 2.6, -10.8, -1, 0, -1, 1.5);

    // zemin işaretleri
    D.site(M.dust2_flat.sites.A, 'A');
    D.site(M.dust2_flat.sites.B, 'B');
    D.groundText('T SPAWN', 9, -12, 44.5);
    D.groundText('CT SPAWN', 8, 5.5, -30, Math.PI / 2);
    groundTint(17, 8, -12, 44, 0x3fbf5f, 0.16);
    groundTint(7, 12, 8.5, -30, 0x3fbf5f, 0.18);
  }

  // duvarlar kurulduktan sonra: duvar süsleri, arkadaki binalar, palmiyeler
  function dust2FlatPostBuild(K) {
    var D = M.dust2_flat.decor;
    // tavanın altındaki ve kapıların dibindeki duvarlara pencere konmaz
    function noWindow(x, z) {
      if (x < -18.5 && x > -47 && z > -14.5 && z < 10.5) return true;
      if (x < -5 && x >= -20 && z > -11.5 && z < -6.5) return true;
      return [[-2.6, -15.7], [21.7, 17.6], [-25, -29.5], [17.7, -10.8]].some(function (q) { return Math.abs(q[0] - x) < 6 && Math.abs(q[1] - z) < 3; });
    }
    D.trims(noWindow);
    [[-18, 4, 7, 10, 7.4, 'ochre'], [-20, 17, 9, 16, 8.2, 'cream', { dome: 3 }], [8.8, -5, 7, 14, 7.2, 'yellow'], [20, -24, 13, 10, 8.4, 'cream', { dome: 3.6 }], [20.5, -12, 12, 10, 7, 'ochre'],
     [-58, -44, 10, 16, 7.6, 'cream'], [-57.5, -24, 9, 14, 8.6, 'ochre'], [-57, -6, 9, 14, 7.2, 'yellow'], [-59, 12, 10, 14, 8.4, 'cream'], [-50, 34, 11, 14, 7.6, 'ochre'],
     [-33, -54, 12, 8, 8.4, 'yellow'], [-19, -49, 13, 9, 7.2, 'cream'], [-4, -52, 14, 12, 8.8, 'ochre'], [13, -52, 14, 9, 7.4, 'yellow'], [29, -61, 16, 10, 8.4, 'cream'],
     [49.5, -42, 9, 16, 8, 'ochre'], [49.5, -22, 9, 15, 7.2, 'cream'], [50, -3, 9, 14, 8.6, 'yellow'], [50, 15, 10, 14, 7.4, 'ochre'], [28, 25, 16, 11, 8, 'cream'],
     [-34, 51, 13, 9, 7.8, 'yellow'], [-17, 51, 15, 9, 8.6, 'cream'], [2, 34, 12, 15, 7.6, 'ochre']].forEach(function (h) { D.house(h[0], h[1], h[2], h[3], h[4], h[5], h[6]); });
    D.minaret(34, -13, 13);
    D.minaret(-9.5, 45 + 12, 14);
    [[13, 13.5, 7], [-13, 37, 7.5], [33.5, -2.5, 7], [-19.5, 1.8, 6.6], [9, 27, 7], [48.8, 5, 7.4], [-24.5, -48, 7], [10.4, -42, 6.8], [46.6, -48, 7.2], [-48.4, 30, 7.2], [0, 46, 7.4]].forEach(function (p, i) { D.palm(p[0], p[1], p[2], i * 1.7 + 1); });
    D.finish();
    delete M.dust2_flat.decor;
  }

  function dust2FlatSpawnList(K) {
    var addBarrel = K.addBarrel, addBlock = K.addBlock, addCrate = K.addCrate, addRoom = K.addRoom, groundDecal = K.groundDecal, groundTint = K.groundTint, labelTexture = K.labelTexture, letterTexture = K.letterTexture, part = K.part, worldMats = K.worldMats;
    var bx = [-17, -11, -5], bz = [40, 42, 44, 46, 48];
    var rx = [7, 9, 11], rz = [-35.5, -33, -30.5, -28, -25.5];
    var blue = [], red = [], i, j;
    for (i = 0; i < bz.length; i++)
      for (j = 0; j < bx.length; j++) blue.push({ x: bx[j], z: bz[i], yaw: 0 });
    for (i = 0; i < rz.length; i++)
      for (j = 0; j < rx.length; j++) red.push({ x: rx[j], z: rz[i], yaw: Math.PI });
    return { blue: blue, red: red };
  }

  /* Casual botlarının bildiği yerler (game/bots/tactics.js). [x, z] yer, [x, z, bakX, bakZ] yer ve baktığı nokta
     lanes: mavinin yolları, stage o yolda beklenen sıra · guard: kırmızının savunma yerleri · peek: erken bakılan yerler
     plant: bombayı kurma noktaları · post: kurulduktan sonra tutulan yerler · nades: girişte atılan bombalar · retake: imhaya giderken toplanma */
  function dust2FlatTactics() {
    return {
      lanes: {
        long: { site: 'A', stage: 4, way: [[-7.5, 28], [-2, 20], [12, 20.5], [21, 21], [21.5, 10], [29, 3.5], [40, -8], [39.5, -19], [36, -29], [32, -36.5]] },
        short: { site: 'A', stage: 4, way: [[-7.5, 28], [-2, 19], [5.5, 11], [5.5, -6], [8.5, -11], [14.5, -11.5], [14.5, -22], [14.5, -32], [20, -35.5], [27, -37]] },
        tunnel: { site: 'B', stage: 6, way: [[-20, 43], [-29.5, 38], [-39, 32], [-41, 22], [-35, 15], [-35, 4], [-35, -4], [-35, -11], [-34.5, -18], [-32.5, -28], [-32, -36.5]] },
        midb: { site: 'B', stage: 3, way: [[-7.5, 28], [-2, 18], [0, 2], [-2, -11.5], [-3.5, -18.5], [-10, -25], [-21, -28.7], [-27.5, -28.7], [-32, -36]] }
      },
      guard: {
        A: [[28, -36.5, 36, -29], [18.5, -39.5, 14.5, -30], [33, -43, 36, -30], [40.5, -36.5, 40, -20], [38.5, -30.5, 41, -10], [16.5, -26, 14.5, -12]],
        B: [[-40, -36, -35, -15], [-30.5, -41.3, -35, -17], [-27, -31, -35, -17], [-24.7, -39, -34, -25], [-44, -43, -36, -20], [-31.5, -24, -35, -14]],
        mid: [[-12, -22, -3.4, -15], [3, -20, -3.4, -15], [6, -24.5, -3.4, -15.5]]
      },
      peek: { A: [[40, -20, 40, 0], [14.5, -16, 8.5, -11]], B: [[-33, -17.5, -35, -8]], mid: [[-3.4, -17.6, -1, 8], [-3.5, -20.5, -2, 6]] },
      plant: { A: [[32, -36.5], [33.5, -34.5], [30.5, -38], [34.5, -37.5]], B: [[-32, -37], [-31, -40], [-33.2, -39.5], [-30.5, -36]] },
      post: {
        A: [[39, -27, 33, -35], [35, -44, 31, -35], [14.6, -28, 24, -35], [42, -37.5, 33, -36], [20, -38.5, 14.5, -33], [33, -29, 20, -35]],
        B: [[-35, -18, -31, -37], [-44, -42, -33, -38], [-42, -28, -30, -33], [-33, -33.5, -26, -30], [-31, -25, -26, -30], [-38.5, -45, -30, -38]]
      },
      nades: {
        A: [['smoke', 18, -34], ['flash', 31, -33], ['he', 28, -36.5], ['flash', 33, -37], ['smoke', 13.5, -34]],
        B: [['smoke', -26, -30], ['smoke', -25, -38.8], ['flash', -32, -32], ['he', -31, -40.8], ['flash', -39, -36]]
      },
      retake: { A: [[10.5, -34], [14.5, -24], [40, -16]], B: [[-21, -29.5], [-21.5, -36], [-35, -8]] }
    };
  }

  M.dust2_flat = {
      name: 'Dust II Flat', desc: txt('İki bomba bölgesi · Long, Mid ve Tünel hatları · düz zemin'), theme: 'sand',
      buy: { blue: ['rifle', 'pistol'], red: ['rifle2', 'pistol'] },
      casual: { bomb: true, money: true },                                 // turlu mod: bomba kur / imha et, silah parayla
      sites: { A: { x: 28, z: -39.5, w: 8, d: 8.5 }, B: { x: -34.5, z: -41.8, w: 7, d: 7 } },      // bombanın kurulabildiği yerler
      tactics: dust2FlatTactics(),
      restricted: false, build: buildDust2Flat, postBuild: dust2FlatPostBuild, spawnsFn: dust2FlatSpawnList,
      spawns: { blue: { x: -11, z: 44, yaw: 0, name: 'T Spawn' }, red: { x: 8.5, z: -30, yaw: Math.PI, name: 'CT Spawn' } },
      miniLabels: [{ t: 'A', x: 32, z: -35.2 }, { t: 'B', x: -31, z: -38.3 }],
      routes: {
        blue: [
          [[-12, 44], [-6, 30], [-6, 20], [-2, 20], [12, 20], [21, 26], [21, 14], [30, 2], [40, -12], [36, -28], [32, -34]],
          [[-12, 44], [-6, 30], [-6, 20], [-2, 14], [5.5, 10], [5.5, -4], [8, -11], [14, -12], [14, -22], [14, -32], [24, -34], [32, -34]],
          [[-12, 44], [-20, 42], [-30, 40], [-40, 30], [-40, 22], [-36, 14], [-36, 4], [-36, -5], [-35, -11], [-35, -20], [-31, -30], [-31, -38], [-31, -42]],
          [[-12, 44], [-6, 30], [-6, 20], [-2, 12], [0, 0], [0, -12], [-8, -9], [-16, -9], [-22, -9], [-25, -6], [-35, -5], [-35, -11], [-35, -20], [-40, -30], [-31, -38]],
          [[-12, 44], [-6, 30], [-6, 20], [-2, 12], [0, 4], [0, -12], [-3.5, -18], [2, -20], [4, -28], [8, -34]]
        ],
        red: [
          [[8, -30], [14, -30], [15, -24], [22, -34], [32, -34]],
          [[8, -30], [0, -30], [0, -22], [-3.5, -17], [0, -4], [2, 14], [-6, 30], [-12, 44]],
          [[8, -30], [0, -30], [-10, -30], [-20, -30], [-24, -30], [-30, -38], [-31, -41]],
          [[8, -30], [0, -32], [-10, -36], [-20, -36], [-25, -39], [-30, -40], [-40, -45]],
          [[8, -30], [14, -30], [22, -34], [30, -30], [38, -20], [40, -5], [32, 4], [21, 10], [21, 24], [12, 20], [2, 16]]
        ]
      }
  };
})();
