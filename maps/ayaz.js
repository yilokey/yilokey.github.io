/* BASIC-STRIKE · Harita: Ayaz
   Kar altındaki istasyon kasabası, 84 x 88 m, bomba imha. Kuzey -Z: mavi (savunan) kuzeyde, kırmızı (saldıran) güneyde doğar.
                        MAVİ
            Depo Arkası   |    Ambar Arkası
          B DEPO ---- Bağlantı ---- A PERON
          |     |        |          |     |
        Tünel  Fırın   MEYDAN  Bekleme    Raylar
          |    Sokağı    |     Salonu     |
        Kömürlük --- Alt Sokak            Makas
            Arka Sokak -- KIRMIZI -- İstasyon Caddesi
   Çizimler: maps/parts/snow_parts.js. Zemin düzdür (botlar düz zemine göre yürür). */
(function () {
  var M = window.BS_MAPS = window.BS_MAPS || {};
  var A = { x: 21.5, z: -27, w: 8, d: 9 }, B = { x: -38, z: -27, w: 8, d: 8 };

  function build(K) {
    var S = window.BS_MAP_PARTS.snow(K), room = K.addRoom, crate = K.addCrate, barrel = K.addBarrel;
    // güney: kırmızı taraf
    room(-10, 32, 20, 12, txt('Kırmızı Doğuş'));
    room(-34, 36, 24, 6, txt('Arka Sokak'));
    room(10, 36, 16, 6, txt('İstasyon Caddesi'));
    room(26, 24, 16, 18, txt('Makas'));
    room(2, 22, 6, 10, txt('Dar Geçit'));
    room(-10, 16, 18, 6, txt('Alt Sokak'));
    room(-26, 18, 16, 4, txt('Kömür Yolu'));
    room(-42, 12, 16, 14, txt('Kömürlük'));
    room(-34, 26, 8, 10, txt('Kömürlük'));
    // orta
    room(-8, 12, 6, 4, txt('Meydan'));
    room(-10, -8, 20, 20, txt('Meydan'));
    room(2, -20, 6, 12, txt('Saat Kulesi'));
    room(10, 0, 10, 6, txt('Bekleme Salonu'));
    room(20, -6, 8, 14, txt('Bekleme Salonu'));
    room(-20, 2, 10, 6, txt('Fırın Sokağı'));
    room(-26, -8, 6, 16, txt('Fırın Sokağı'));
    // A bölgesi: peron ve raylar
    room(32, -6, 10, 30, txt('Raylar'));
    room(20, -32, 22, 26, txt('Peron'));
    // B bölgesi: depo ve tünel
    room(-38, -8, 6, 20, txt('Tünel'));
    room(-42, -30, 22, 22, txt('Depo'));
    // kuzey: mavi taraf
    room(-20, -20, 18, 6, txt('Bağlantı'));
    room(-8, -26, 28, 6, txt('Bağlantı'));
    room(-8, -34, 6, 14, txt('Bağlantı'));
    room(-10, -44, 20, 10, txt('Mavi Doğuş'));
    room(10, -42, 20, 6, txt('Ambar Arkası'));
    room(22, -36, 8, 4, txt('Ambar Arkası'));
    room(-30, -42, 20, 6, txt('Depo Arkası'));
    room(-30, -36, 6, 6, txt('Depo Arkası'));

    // duvar ve zemin türleri: bulunduğun yeri renginden anlarsın
    S.zone(-42, 12, 16, 24, 'stone', 'snow'); S.zone(-26, 18, 16, 4, 'timber', 'snow');
    S.zone(-10, -8, 20, 20, 'town', 'setts');
    S.zone(-26, -8, 16, 16, 'timber', 'snow');
    S.zone(26, 24, 16, 18, 'station', 'snow'); S.zone(32, -32, 10, 56, 'station', 'snow'); S.zone(20, -36, 12, 30, 'station', 'slab');
    S.zone(-42, -30, 22, 22, 'depot', 'wood'); S.zone(-38, -8, 6, 20, 'stone', 'stone');
    S.zone(10, -6, 18, 14, 'hall', 'slab');
    S.zone(-30, -42, 20, 12, 'timber', 'snow');
    // üstü kapalı yerler
    S.roof(-42, -30, 22, 22, 4.9, [[-35, -14], [-27, -14], [-34, -25]]);
    S.roof(-38, -8, 6, 20, 3.3, [[-35, 3]]);
    S.roof(20, -6, 8, 14, 3.9, [[24, 1]]); S.roof(10, 0, 10, 6, 3.4);

    // raylar ve vagonlar: iki hat arasındaki koridor uzun görüş verir, kasalar onu böler
    S.track(34, -31.5, 72); S.track(39, -31.5, 72);
    S.wagon(34, -28, 10, 'box', 0x77806f);
    S.wagon(39, -17, 9, 'tank', 0x66727a);
    S.wagon(34, 7, 11, 'box', 0x7c6552);
    S.wagon(39, 20, 9.5, 'flat');
    S.canopy(25.6, -30.6, 5, 22);

    // A bölgesi
    crate(21.7, -23.2, 1.6, 1.6, 1.5); crate(21.9, -21.5, 1.2, 1.2, 0.85);
    crate(20.3, -16.6, 1.6, 2.2, 1.7); crate(29.8, -13.6, 1.6, 1.6, 0.9); crate(29.9, -31.6, 1.5, 1.5, 1.5);
    crate(36, -21.4, 1.4, 1.4, 1.5); barrel(41, -31.9); barrel(21.2, -29.4); S.bench(23.4, -31.5, true);
    crate(26.4, -9.4, 1.3, 1.3, 0.85);
    // raylar ve makas
    crate(36, 2.2, 1.3, 1.3, 0.9); S.mound(40.2, 4.4, 1.7, 3.4, 1.3, 'snow'); crate(35.2, 25.4, 2.2, 1.8, 1.9); crate(40.4, 13.6, 1.5, 1.5, 1.9); crate(32.1, 20.2, 1.5, 1.5, 1.9);
    crate(27, 25, 1.7, 1.7, 1.6); crate(28.8, 25.2, 1.1, 1.1, 0.85); S.mound(29.6, 31.4, 3, 2.4, 1.25, 'snow'); barrel(41, 32.4);
    // bekleme salonu
    crate(12.2, 0.4, 1.4, 1.2, 0.85); crate(20.4, 5.8, 1.6, 1.6, 1.5); crate(26, -4.4, 1.4, 1.4, 0.9); S.bench(27.5, 3, false); S.bench(17, 5.5, true);
    // meydan
    S.fountain(0, 2.6); S.kiosk(6.4, 7.6); S.mound(-9.4, -7.4, 3.6, 2.6, 1.35, 'snow'); S.pine(-7.2, 9.4, 0.85);
    crate(7.9, -5, 1.5, 1.5, 1.5); crate(8.1, -3.3, 1.1, 1.1, 0.8); S.bench(-4.6, -7.2, true); S.lamp(4.6, -3.4); S.lamp(-5.2, 6.4); barrel(-9.1, 0.4);
    crate(-9.6, 16.4, 1.4, 1.4, 0.9); crate(6.2, 16.5, 1.5, 1.5, 1.5); barrel(7.2, 28);
    // kömür yolu ve kömürlük
    crate(-19.2, 18.3, 1.6, 1.6, 1.6); S.mound(-41.4, 18.6, 5.4, 6.4, 2.3, 'coal'); crate(-35, 21.6, 2.4, 2, 2.1); crate(-32.5, 22.1, 1.2, 1.2, 1.9); crate(-28.2, 12.4, 1.7, 1.7, 1.5); barrel(-30.4, 13); crate(-33.6, 29.6, 1.6, 1.6, 0.9); barrel(-26.9, 33);
    // tünel ve fırın sokağı
    crate(-37.8, 3.4, 1.7, 1.7, 1.9); crate(-34, -2.8, 1.8, 1.6, 1.9); crate(-34, -6.8, 1.3, 1.3, 0.9);
    crate(-25.6, 5.8, 1.6, 1.6, 1.5); crate(-21.8, -4.6, 1.4, 1.4, 0.9); crate(-14.4, 2.4, 1.4, 1.3, 0.9); barrel(-19.3, 7.2);
    // B bölgesi
    S.boiler(-22.4, -28.6, 5); crate(-37.8, -22.6, 1.7, 1.7, 1.5); crate(-37.6, -20.8, 1.2, 1.2, 0.85);
    crate(-41.6, -29.6, 2, 2, 1.7); crate(-41.4, -27.5, 1.3, 1.3, 0.85); crate(-41.6, -15.4, 1.8, 1.8, 1.6); crate(-39.7, -15, 1.2, 1.2, 0.85);
    crate(-30.2, -14.4, 2, 2, 1.7); crate(-28.1, -14, 1.3, 1.3, 0.85); crate(-22, -13.6, 1.6, 1.6, 0.9); barrel(-29.3, -28.9);
    S.post(-35.5, -17.6, 4.9); S.post(-27, -19.4, 4.9); S.post(-29.4, -22.4, 4.9);
    // bağlantı
    crate(-14.6, -19.7, 1.5, 1.5, 1.5); barrel(-13.6, -14.7); S.bus(10, -24.2, 'van'); crate(14.4, -25.7, 1.5, 1.5, 0.9); crate(-7.7, -15.7, 1.4, 1.4, 0.9); crate(2.3, -14, 1.4, 1.4, 0.9);
    // doğuşların çevresi
    S.bus(-9.4, 32.6, 'fire'); S.mound(-17.4, 39.4, 3.2, 2.3, 1.2, 'snow'); crate(-24, 36.4, 1.5, 1.5, 0.9); crate(17, 36.05, 1.6, 1.4, 1.5); S.lamp(14, 41.4); S.lamp(-29, 41.4);
    S.bus(2.4, -36.6, 'bus'); crate(17.4, -41.7, 1.5, 1.5, 0.9); crate(-20.6, -37.8, 1.5, 1.5, 0.9); S.mound(24.4, -41.6, 3.4, 2, 1.1, 'snow'); S.lamp(-14, -41.4); S.lamp(13, -36.6);

    S.gate(0, 44, 's', 'red'); S.gate(0, -44, 'n', 'blue');
    S.site(A.x, A.z, A.w, A.d, 'A', '#c8432b'); S.site(B.x, B.z, B.w, B.d, 'B', '#7fd0cb');
  }

  function postBuild(K) {
    var S = window.BS_MAP_PARTS.snow(K);
    S.tower(-4.2, -11.2, 15);
    S.sign('A', 9.74, 4.35, 3, -Math.PI / 2, 0, 1.0); S.sign('B', -9.9, 4.2, 5, Math.PI / 2, 0, 1.0); S.wire(-9.9, 1.8, 8.2, 4.85);
    S.sign('A', 39, 4.3, -31.74, 0, 0, 1.2); S.sign('B', -19.74, 5.1, -17, Math.PI / 2, 0, 0.8); S.sign('B', -35, 4.3, 12.26, 0, 0, 1.0);
    S.beacon('A', 23.4, 4.35, -19.2, 1.4, 5.35, [20.1, 25.9]); S.beacon('B', -34, 3.75, -23, 1.2, 4.9);
    S.sign('B', -1, 4.65, 32.26, 0, -1, 0.85); S.sign('A', -1, 3.65, 32.26, 0, 1, 0.85);
    S.sign('A', 41.74, 3.7, 38.5, -Math.PI / 2, -1, 1.1); S.sign('B', -33.74, 3.7, 39, Math.PI / 2, 1, 1.1);
    S.town();
  }

  function spawnList() {
    var blue = [], red = [], xs = [-7.4, -3.7, 0, 3.7, 7.4];
    [38, 40.2, 42.4].forEach(function (z) { xs.forEach(function (x) { red.push({ x: x, z: z, yaw: 0 }); blue.push({ x: x, z: -z - 0.2, yaw: Math.PI }); }); });
    return { blue: blue, red: red };
  }

  // Casual botlarının bildiği yerler; alanların anlamı: maps/dust2_flat.js
  var tactics = {
    lanes: {
      rails: { site: 'A', stage: 3, way: [[13, 39], [25, 39], [33, 36.5], [36.6, 29.5], [35, 24.4], [36.7, 9], [36.7, -2], [34, -9], [31.2, -16], [27.5, -23.5]] },
      hall: { site: 'A', stage: 5, way: [[5, 30], [5, 20], [-4.8, 18.6], [-5, 13.5], [3, 6.6], [8.6, 3.2], [16, 3], [23.5, 2], [23.5, -8], [23.5, -17], [23, -24.5]] },
      clock: { site: 'A', stage: 5, way: [[5, 30], [5, 20], [-4.8, 18.6], [-5, 13.5], [-4.2, 0], [3, -5.6], [5.4, -15], [5.4, -22.6], [17, -23.4], [23, -25]] },
      tunnel: { site: 'B', stage: 4, way: [[-13, 38], [-22, 39.4], [-30, 38], [-30, 28], [-33.6, 15.4], [-35, 8], [-35, -2], [-36, -9.6], [-37, -16.5], [-35, -21.4]] },
      coal: { site: 'B', stage: 4, way: [[5, 30], [5, 20], [-5, 20], [-22, 20.8], [-31.6, 16.6], [-35, 8], [-35, -2], [-36, -9.6], [-33, -18.6], [-32, -22]] },
      bakery: { site: 'B', stage: 5, way: [[5, 30], [5, 20], [-4.8, 18.6], [-5, 13.5], [-7.4, 5.2], [-12, 5.4], [-22.4, 4.6], [-24, -6], [-25, -11], [-31.4, -17.4], [-33, -20.8]] }
    },
    guard: {
      A: [[31.2, -29.6, 23, -16], [21.4, -31, 24.5, -8], [36.8, -30, 36.7, 8], [29.2, -27.5, 20.5, -17], [37.4, -19, 36.7, 10]],
      B: [[-39, -28.4, -30, -12], [-31.2, -28.6, -26.6, -10], [-40.6, -21, -30, -11], [-21, -22.6, -27, -9]],
      mid: [[5, -17.6, 3, -2], [6.6, -21.4, 5, -6], [-5, -22, 5.4, -20.6]]
    },
    peek: { A: [[36.7, -4, 36.7, 22], [22, 1.4, 11, 3]], B: [[-35, -6, -34.6, 14], [-23.4, -5.6, -20, 5]], mid: [[1.2, -6.6, -5, 12.5], [2.8, -8.8, -4.6, 12]] },
    plant: { A: [[24.4, -25.4], [27, -24.6], [27, -19.4], [24.4, -19.2]], B: [[-34, -20.6], [-31, -21], [-35.2, -25.6], [-31, -25.6]] },
    post: {
      A: [[21.4, -30.8, 24.6, -20], [31.2, -14.8, 25, -26], [36.8, -16.4, 29, -17.5], [18, -23.4, 26, -22], [24, -4, 24, -20], [37, -8, 28, -24]],
      B: [[-40.4, -21, -32, -20], [-31, -28.4, -24, -17], [-28, -16.8, -35, -24], [-35, -6, -35, -20], [-23, -10, -33, -22], [-39, -11, -33, -21]]
    },
    nades: {
      A: [['smoke', 18.6, -23], ['flash', 28, -20], ['he', 23, -29.5], ['flash', 35.8, -26], ['smoke', 26, -33.4]],
      B: [['smoke', -19, -17], ['smoke', -27, -30.6], ['flash', -33, -19], ['he', -38.6, -27.6], ['flash', -27, -23.6]]
    },
    retake: { A: [[16.4, -22.6], [26, -34.4], [36.8, -29]], B: [[-17, -16.6], [-27, -32.6], [-24, -6]] }
  };

  function routes() {
    var L = tactics.lanes, attack = [L.rails.way, L.hall.way, L.clock.way, L.tunnel.way, L.bakery.way];
    return { red: attack, blue: [
      [[0, -38], [14, -39.6], [26, -38], [26, -31], [23, -17], [23.5, 2], [8.6, 3.2]],
      [[0, -38], [-5, -30], [5, -23], [18, -23], [31, -16], [36.7, -2], [36.7, 21], [33, 36]],
      [[0, -38], [-5, -30], [-5, -22], [5.4, -22], [5.4, -14], [3, -5.6], [-5, 13.5], [5, 20], [5, 30]],
      [[0, -38], [-14, -39], [-27, -38.6], [-27, -31], [-31, -17], [-36, -9.6], [-35, 8], [-31.6, 16.6]],
      [[0, -38], [-5, -30], [-5, -18], [-18, -17], [-25, -11], [-24, -6], [-22.4, 4.6], [-7.4, 5.2]]
    ] };
  }

  M.ayaz = {
    name: 'Ayaz', desc: txt('Karlı istasyon kasabası · iki bomba bölgesi · peron, depo ve meydan'), theme: 'snow', wallH: 5.6,
    buy: { blue: ['rifle2', 'pistol'], red: ['rifle', 'pistol'] },
    casual: { bomb: true, money: true }, sites: { A: A, B: B }, tactics: tactics,
    restricted: false, build: build, postBuild: postBuild, spawnsFn: spawnList,
    // ayak sesi: karda gıcırtı, içeride tahta
    surface: function (x, z) { if (x < -20 && z < -8 && z > -30) return 'wood'; if (x > 20 && x < 32 && z < -6) return 'stone'; if (x > 10 && x < 28 && z > -6 && z < 8) return 'stone'; if (x < -32 && z > -8 && z < 12) return 'stone'; return 'snow'; },
    spawns: { blue: { x: 0, z: -40.4, yaw: Math.PI, name: txt('Mavi Doğuş') }, red: { x: 0, z: 40.2, yaw: 0, name: txt('Kırmızı Doğuş') } },
    miniLabels: [{ t: 'A', x: A.x + A.w / 2, z: A.z + A.d / 2 }, { t: 'B', x: B.x + B.w / 2, z: B.z + B.d / 2 }],
    routes: routes()
  };
})();
