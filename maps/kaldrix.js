/* BASIC-STRIKE · Harita: Kaldrix
   Terk edilmiş tuğla fabrikasının avlusu, 44 x 58 m.
   build: yerleşim (oda, kasa, duvar) · spawns: doğuş noktaları · routes: bot devriye yolları */
(function () {
  var M = window.BS_MAPS = window.BS_MAPS || {};

  function buildKaldrix(K) {
    var addRoom = K.addRoom, addCrate = K.addCrate, addBarrel = K.addBarrel, A = window.BS_MAP_PARTS.arena(K);
    addRoom(-22, -29, 44, 58, 'KALDRIX Arena');

    // takım kapıları ve yere boyalı doğuş alanları
    A.door(0, 29, 7, -1, 'blue'); A.door(0, -29, 7, 1, 'red');
    A.zone(-16.5, 22.4, 33, 3.6, 'blue'); A.zone(-16.5, -26, 33, 3.6, 'red');

    // merkez: iki tünelli kemerli köprü, iki yanda merdiven
    A.bridge(-7, -7, 14, 10, 2.8,
      [[0, 1.6, 0, 1.8], [12.4, 14, 0, 1.8], [0, 1.6, 8.2, 10], [12.4, 14, 8.2, 10], [5.8, 8.2, 0, 10], [0, 0.5, 1.8, 5.8], [13.5, 14, 1.8, 5.8]],
      [['x', 10, 1.6, 5.8, 1], ['x', 10, 8.2, 12.4, 1], ['x', 0, 1.6, 5.8, -1], ['x', 0, 8.2, 12.4, -1], ['z', 0, 5.8, 8.2, -1], ['z', 14, 5.8, 8.2, 1]]);
    A.steps(-11.9, -5.2, 4.9, 4, 2.8, 7, 1); A.steps(7, -5.2, 4.9, 4, 2.8, 7, -1);

    // dekovil hattı ve vagonlar
    A.track(3.3, -28.7, 57.4, false);
    A.wagon(3.3, -12.4); A.wagon(3.3, 10.2);

    // beton bariyerler
    A.barrier(-20, -21.1, 11.5, true); A.barrier(8, -21.1, 11.5, true);
    A.barrier(-20, 19.3, 11.5, true); A.barrier(8, 19.3, 11.5, true);
    A.barrier(6.4, -18.9, 6.1, false);
    A.barrier(-18.2, -9.7, 3.4, false); A.barrier(-17.4, -7, 2.8, true);
    A.barrier(14.6, -0.7, 5.2, false);
    A.barrier(16.4, 5.8, 3.4, false); A.barrier(17.2, 8.5, 2.8, true);
    A.barrier(-7.4, 13.4, 5.4, false);

    // beton bloklar ve üç kademeli alçak platformlar
    A.block(-10.3, -9.6, 1.2, 1.2, 1.2); A.block(9.4, -9.5, 1.2, 1.2, 1.2);
    A.block(14.6, -5.6, 5.6, 0.9, 0.9); A.block(14.6, -4.7, 5.6, 0.9, 0.6); A.block(14.6, -3.8, 5.6, 1.2, 0.3);
    A.block(-19.6, -1, 5.7, 0.9, 0.9); A.block(-19.6, -0.1, 5.7, 1, 0.6); A.block(-19.6, 0.9, 5.7, 1, 0.3);

    // tuğla istifleri: yan koridorların uzun görüşünü keser
    A.bricks(-19.35, -18.1, 2.3, 4.6, 2.1); A.bricks(12.8, -10.7, 4.6, 1.15, 2.1); A.bricks(-7.4, -13.4, 3.45, 1.15, 2.1);
    A.bricks(17.1, 11, 2.3, 4.6, 2.1); A.bricks(-17.5, 7.9, 4.6, 1.15, 2.1); A.bricks(-7.4, 9.5, 3.45, 1.15, 2.1);

    // tahta kasalar ve variller
    addCrate(-14.6, -15.4, 1.5, 1.5, 1.5); addCrate(-14.4, -15.2, 1.1, 1.1, 1.1, 1.5); addCrate(-12.9, -15.3, 0.9, 0.9, 0.9);
    addCrate(-0.6, -17.9, 1.7, 1.7, 1.6); addCrate(-0.4, -17.7, 1.25, 1.25, 1.1, 1.6); addCrate(1.3, -17.4, 0.9, 0.9, 0.9);
    addCrate(8.1, 11.9, 1.7, 1.7, 1.6); addCrate(8.3, 12.1, 1.25, 1.25, 1.1, 1.6); addCrate(10.1, 12.4, 0.9, 0.9, 0.9);
    addCrate(0.6, 14.6, 1.5, 1.5, 1.5); addCrate(-0.7, 14.8, 1.2, 1.2, 1.2); addCrate(0.8, 14.8, 1.1, 1.1, 1, 1.5);
    addCrate(-9.6, 6.4, 1.4, 1.4, 1.4); addCrate(-9.4, 6.6, 1, 1, 0.9, 1.4);
    addCrate(-18.6, 22.8, 0.9, 0.9, 0.9); addCrate(17.7, -25.4, 0.9, 0.9, 0.9);
    addBarrel(10.4, -15.6); addBarrel(20.9, -12.8); addBarrel(-10.6, 15.6); addBarrel(-20.9, 11.6);
  }

  // duvarlar kurulduktan sonra: tuğla cepheler, zemin ve dışarıdaki fabrika
  function kaldrixPostBuild(K) { window.BS_MAP_PARTS.arena(K).yard(); }

  function kaldrixSpawns(K) {
    var xs = [-13.5, -6.75, 0, 6.75, 13.5];
    var blue = [], red = [];
    for (var i = 0; i < xs.length; i++) {
      blue.push({ x: xs[i], z: 24.2, yaw: 0 });
      red.push({ x: xs[i], z: -24.2, yaw: Math.PI });
    }
    return { blue: blue, red: red };
  }

  function kaldrixRoutes() {
    return {
      blue: [
        [[-15, 13], [-20.7, 5], [-20.7, -4], [-15, -12], [-11, -19]],
        [[5, 15], [3.2, 5.5], [3.2, -2], [1, -10], [3.6, -20]],
        [[11, 16], [13.2, 6], [13.2, -7], [10.5, -13], [12, -18.5]],
        [[-3.5, 12], [-3.2, 5], [-3.2, -9], [-3, -16], [-3, -22]]
      ],
      red: [
        [[15.5, -14], [13.2, -7], [13.2, 6], [12.5, 12], [11.5, 17]],
        [[3.6, -20], [1, -10], [3.2, -2], [3.2, 5.5], [5, 15], [3, 22]],
        [[-11, -18], [-15, -12], [-12.9, -7], [-12.9, 4], [-12, 13], [-11, 17.5]],
        [[-3, -18], [-3.2, -9], [-3.2, 5], [-4, 12], [-4, 20]]
      ]
    };
  }

  M.kaldrix = {
    name: 'Kaldrix',
    desc: txt('Tuğla fabrikası avlusu · kemerli köprü · iki merdiven · yakın mesafe'),
    buy: { blue: ['rifle2', 'pistol'], red: ['rifle', 'pistol'] },
    casual: { bomb: false, money: false },
    theme: 'kaldrix', wallH: 6.2,
    restricted: false, duel: false, street: false,
    spawns: { blue: { x: 0, z: 24.2, yaw: 0, name: txt('Mavi Doğuş') },
      red: { x: 0, z: -24.2, yaw: Math.PI, name: txt('Kırmızı Doğuş') } },
    miniLabels: [{ t: txt('MAVİ'), x: 0, z: 26.5 }, { t: txt('KIRMIZI'), x: 0, z: -26.5 }],
    routes: kaldrixRoutes(),
    build: buildKaldrix, postBuild: kaldrixPostBuild,
    spawnsFn: kaldrixSpawns
  };
})();
