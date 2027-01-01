/* BASIC-STRIKE · Harita: Kervan
   Vahanın çevresine kurulmuş çöl kervan kasabası, 96 x 76 m, bomba imha. Batıda kırmızı (saldıran), doğuda mavi (savunan) doğar.

      Kervan Yolu ------------------ Han Kapısı --- A HAN ---- Han Arkası
          |            |                              |             |
      Kuzey Kapısı  Halıcılar                     Boyacılar         |
          |            |                              |             |
      KIRMIZI - Dar Sokak - Bakırcılar - VAHA -- Çarşı  - Kule - Bey Sokağı - MAVİ
          |                               |  \--- Hamam  - Meydanı              |
      Güney Kapısı                  Çömlekçiler       |                         |
          |                               |       Hamam Arası                   |
      Kuyular ---- Su Yolu (kapalı) - Kemer Altı - B SARNIÇ ------------ Sarnıç Arkası

   Çizimler: maps/parts/dust_parts.js. Zemin düzdür (botlar düz zemine göre yürür). */
(function () {
  var M = window.BS_MAPS = window.BS_MAPS || {};
  var A = { x: 16, z: -30, w: 9, d: 9 }, B = { x: 14, z: 21, w: 8, d: 8 };

  function build(K) {
    var D = M.kervan.decor = window.BS_MAP_PARTS.dust(K), room = K.addRoom, crate = K.addCrate, barrel = K.addBarrel;
    // batı: kırmızı taraf
    room(-48, -8, 12, 18, txt('Kırmızı Doğuş'));
    room(-46, -24, 7, 16, txt('Kuzey Kapısı'));
    room(-46, 10, 7, 14, txt('Güney Kapısı'));
    room(-36, -4, 10, 8, txt('Dar Sokak'));
    // kuzey hattı: uzun mesafe
    room(-46, -36, 30, 12, txt('Kervan Yolu'));
    room(-16, -34, 22, 8, txt('Kervan Yolu'));
    room(6, -33, 4, 6, txt('Han Kapısı'));
    // orta
    room(-26, -1, 8, 10, txt('Bakırcılar'));
    room(-18, -10, 26, 20, txt('Vaha'));
    room(-14, -26, 6, 16, txt('Halıcılar'));
    room(-10, 10, 6, 12, txt('Çömlekçiler'));
    room(8, -8, 10, 6, txt('Çarşı'));
    room(8, 5, 10, 5, txt('Hamam Sokağı'));
    room(18, -8, 8, 18, txt('Kule Meydanı'));
    // güney hattı: kapalı, yakın mesafe
    room(-46, 24, 18, 11, txt('Kuyular'));
    room(-28, 27, 20, 5, txt('Su Yolu'));
    room(-8, 22, 10, 12, txt('Kemer Altı'));
    room(2, 25, 4, 5, txt('Sarnıç Kapısı'));
    // bomba bölgeleri
    room(10, -38, 24, 24, txt('Han'));
    room(12, -14, 5, 6, txt('Boyacılar'));
    room(6, 14, 24, 22, txt('Sarnıç'));
    room(9, 10, 5, 4, txt('Hamam Arası'));
    // doğu: mavi taraf
    room(26, -3, 12, 7, txt('Bey Sokağı'));
    room(38, -6, 10, 18, txt('Mavi Doğuş'));
    room(38, -34, 8, 28, txt('Han Arkası'));
    room(34, -33, 4, 4, txt('Han Arkası'));
    room(34, -21, 4, 5, txt('Han Arkası'));
    room(38, 12, 8, 20, txt('Sarnıç Arkası'));
    room(30, 20, 8, 5, txt('Sarnıç Arkası'));

    // duvar rengi yeri söyler: a kiremit (Han), b petrol (Sarnıç), t aşı (kırmızı taraf), m kireç (orta), u çıplak taş · son değer: taş döşeme
    D.zone(-48, -36, 54, 12, 'a'); D.zone(6, -38, 40, 24, 'a', 1); D.zone(12, -14, 5, 6, 'a', 1); D.zone(38, -34, 8, 28, 'a');
    D.zone(-28, 27, 20, 5, 'u', 1); D.zone(-8, 22, 14, 12, 'b'); D.zone(6, 10, 24, 26, 'b', 1); D.zone(30, 12, 16, 20, 'b');
    D.zone(-48, -24, 22, 48, 't'); D.zone(-46, 24, 18, 11, 't');
    D.zone(-14, -26, 6, 16, 'm', 1); D.zone(8, -8, 18, 18, 'm', 1); D.zone(26, -3, 12, 7, 'm', 1);

    // üstü kapalı yerler; son sayı tavanın yüksekliği
    D.roof(-28, 27, 20, 5, [[-24, 29.5], [-17.5, 29.5], [-11, 29.5]]);
    D.roof(-14, -25, 6, 14, [[-11, -21.5], [-11, -14.5]]);
    D.roof(10, -38, 24, 4, [[14, -36], [22, -36], [30, -36]]);
    D.roof(30, -34, 4, 20, [[32, -25], [32, -17]]);
    // Sarnıç'ın tavanı ortada açıktır: güneş bomba bölgesine düşer
    D.roof(6, 14, 24, 7, [[9, 17.5], [18, 16.6], [27, 17.5]], 4.1); D.roof(6, 29, 24, 7, [[9.5, 32.5], [18, 33.6], [26, 31.5]], 4.1);
    D.roof(6, 21, 8, 8, [[8.5, 25]], 4.1); D.roof(22, 21, 8, 8, [[27, 24]], 4.1);

    // kemerli geçitler
    D.gate('z', 8, -33, -27, -32.1, -27.9, 'shut', -1);          // Han Kapısı
    D.gate('z', 36, -33, -29, -32.5, -29.5, 0, 0);
    D.gate('z', 36, -21, -16, -20.4, -16.6, 0, 1);
    D.gate('x', -11, 12, 17, 12.7, 16.3, 0, 0);                  // Boyacılar
    D.gate('z', 4, 25, 30, 25.6, 29.4, 0, 0);                    // Sarnıç Kapısı
    D.gate('x', 12, 9, 14, 9.7, 13.3, 0, 0);                     // Hamam Arası
    D.gate('z', 33, 20, 25, 20.6, 24.4, 1, 0);
    D.gate('z', -32, -4, 4, -2.1, 2.1, 0, 1);                    // Dar Sokak
    D.gate('x', -25.6, -14, -8, -13.1, -8.9, 0, 0);              // Halıcılar
    D.gate('x', -10.4, -14, -8, -13.1, -8.9, 0, 0);

    // A: Han avlusu, iki yanı revaklı
    D.arcade('x', -34, 10, 30, 5); D.arcade('z', 30, -34, -14, 5);
    D.pool(19.2, -26.8, 2.6, 2.6, []);                           // hayvan yalağı
    crate(11, -25.4, 1.7, 1.7, 1.7); crate(11.2, -23.5, 1.2, 1.2, 0.85); crate(26.4, -33, 1.6, 1.6, 1.5); crate(25.9, -19, 1.8, 1.8, 1.7); crate(24.5, -18.6, 1.2, 1.2, 0.85);
    D.jars(10.3, -37.7, 2.2, 0.8); D.cart(17.4, -17.6, 3.2, 1.7); D.sandbags(22.6, -31.9, 2.8, 0.7); crate(32.3, -24.2, 1.5, 1.5, 1.5); barrel(31.2, -37.2);
    // B: Sarnıç, kalın sütunlar ve küçük bir havuz
    [[14, 21], [22, 21], [14, 29], [22, 29], [10, 25], [26.4, 27], [18, 17.6], [18, 32.6]].forEach(function (p) { D.column(p[0], p[1], 4.1, 0.46); });
    D.pool(24.6, 30.8, 4.6, 4.4, []);
    crate(16.4, 22, 1.6, 1.6, 1.5); crate(18.1, 22.2, 1.2, 1.2, 0.85); crate(6.6, 20.2, 1.8, 1.8, 1.7); crate(24.6, 14.5, 1.7, 1.7, 1.6); crate(7, 32.8, 1.5, 1.5, 0.9); D.jars(13, 34.9, 3, 0.8); D.sandbags(25.4, 20.4, 0.7, 2.8); barrel(8.9, 21.2);
    // orta: vaha
    D.pool(-9.5, -3.6, 9, 7.2, [[-1.1, 0.5, 6.6, 3], [0.9, -0.7, 5.6, 7], [0.4, 0.9, 7.4, 11]]);
    D.stall(-16.9, -9.4, 2.8, 1.2, 0xa14a33); D.stall(3.2, 8.3, 3, 1.2, 0xb58a48); crate(5.6, -3.6, 1.6, 1.6, 1.5); crate(6, -1.9, 1.1, 1.1, 0.85); crate(-16.8, 6.6, 1.6, 1.6, 1.5); D.jars(-15, 7.2, 1.6, 0.8); barrel(0.6, -9.3);
    crate(-13.7, -19.4, 1.3, 1.6, 0.9); crate(-9.4, -16.6, 1.2, 1.6, 0.85); D.jars(-9.8, 15.2, 0.8, 2.4); crate(-5.7, 18, 1.5, 1.5, 1.5);
    D.stall(12.4, -3.3, 2.8, 1.1, 0x3d6e72); crate(8.5, -7.6, 1.3, 1.3, 0.9); crate(15.2, 8.4, 1.4, 1.4, 1.4);
    crate(18.4, 1, 1.5, 1.5, 1.5); D.well(22.6, 6.6, 0.95); crate(24.1, -7.6, 1.5, 1.5, 0.9); crate(32, 2.2, 1.6, 1.6, 1.5); D.jars(28.4, -2.7, 2.2, 0.8);
    // kuzey hattı
    D.cart(-31, -33.9, 3.4, 1.8); D.stall(-41.6, -35.6, 3.4, 1.2, 0xb58a48); crate(-25.4, -26.4, 1.8, 1.8, 1.7); crate(-23.4, -26, 1.2, 1.2, 0.85); D.sandbags(-37.4, -32.2, 0.7, 2.8);
    crate(-18, -35.6, 1.6, 1.6, 1.5); D.jars(-6.6, -33.7, 2.3, 0.8); crate(-4.6, -28.2, 1.7, 1.7, 1.6); crate(2.2, -33.6, 1.5, 1.5, 1.5); barrel(-45.3, -25); crate(-45.6, -14, 1.5, 1.5, 0.9);
    // güney hattı
    D.well(-37, 29.6, 1.1); D.cart(-44.8, 32.4, 3.2, 1.7); crate(-30, 24.5, 1.5, 1.5, 1.5); D.jars(-31.2, 34, 2.4, 0.8); crate(-45.6, 17, 1.6, 1.6, 0.9); barrel(-40, 24.7);
    crate(-21.4, 27.3, 1.4, 1.4, 1.5); crate(-15, 30.2, 1.4, 1.4, 0.9); crate(-7.6, 31.9, 1.7, 1.7, 1.6); crate(-0.1, 22.5, 1.6, 1.6, 1.5); D.sandbags(-3.4, 28.6, 0.7, 2.8);
    // doğuşların çevresi
    D.stall(-47.4, 8.3, 3, 1.1, 0x8c4634); D.cart(-40.2, -7.6, 3.2, 1.7); crate(-25.6, 7, 1.5, 1.5, 1.5); D.jars(-20.6, -0.6, 2.2, 0.8);
    crate(46, -5.6, 1.6, 1.6, 1.5); barrel(47.2, 11); crate(38.4, 10, 1.5, 1.5, 0.9); crate(44, -14, 1.6, 1.6, 1.5); crate(38.5, -26, 1.5, 1.5, 0.9); D.sandbags(40.6, -22.4, 2.6, 0.7); D.jars(43, -33.6, 2.3, 0.8);
    crate(44, 17, 1.6, 1.6, 1.5); D.cart(39, 29.6, 3.2, 1.7); barrel(38.9, 15);

    // gölgelikler, tabelalar, bomba bölgeleri
    D.sail(8.6, -7.4, 3.2, 4.8, 4.2, 0xc9a25e); D.sail(13.6, -7.4, 3.8, 4.8, 4.0, 0xa65a42); D.sail(-9.4, 11.6, 4.8, 3.8, 4.1, 0xd8cfba); D.sail(27.5, -2.4, 3.8, 5.8, 4.2, 0x54787a); D.sail(-25.3, -0.3, 3.6, 8.6, 4.2, 0xb58a48);
    D.sign('A', 7.68, 4.02, -30, -1, 0, 0, 1.3); D.sign('B', 3.68, 4.02, 27.5, -1, 0, 0, 1.3);
    D.sign('A', 14.5, 4.0, -10.68, 0, 1, 0, 1.1); D.sign('B', 11.5, 4.0, 11.68, 0, -1, 0, 1.1);
    D.sign('A', 36.32, 4.0, -18.5, 1, 0, 0, 1.1); D.sign('B', 33.32, 4.0, 22.5, 1, 0, 0, 1.1);
    D.sign('A', -37.5, 2.9, -7.775, 0, 1, -1, 1.3); D.sign('B', -37.5, 2.9, 9.775, 0, -1, 1, 1.3);      // kırmızı doğuşta, çıkışların yanındaki duvarda
    D.carpet(-14, 1.9, -22.6, 1, 0, 1.5, 2.3, 1); D.carpet(-14, 1.9, -17, 1, 0, 1.3, 2.1, 2); D.carpet(-8, 1.9, -20, -1, 0, 1.6, 2.3, 3); D.carpet(-8, 1.9, -13.4, -1, 0, 1.3, 2.1, 4); D.carpet(-14, 1.9, -13, 1, 0, 1.5, 2.2, 5); D.carpet(-8, 1.9, -23.4, -1, 0, 1.3, 2, 6);
    // bölge işaretleri: revakın üstünde tabela, duvarlarda bayrak
    D.sign('A', 20, 3.95, -33.74, 0, 1, 0, 1.7); D.sign('A', 29.74, 3.95, -24, -1, 0, 0, 1.7);
    D.banner('A', 10, 2.7, -19.5, 1, 0, 1.6, 2.8); D.banner('A', 23.4, 2.7, -14, 0, -1, 1.6, 2.8);
    D.banner('B', 6, 2.5, 17.4, 1, 0, 1.6, 2.7); D.banner('B', 30, 2.5, 28, -1, 0, 1.6, 2.7); D.banner('B', 18, 2.5, 14, 0, 1, 1.6, 2.7); D.banner('B', 20.6, 2.5, 36, 0, -1, 1.6, 2.7);
    D.site(A, 'A'); D.site(B, 'B');
    D.beam(14, 21, 8, 8, 4.1);                                    // Sarnıç'ın açık tavanından inen güneş
    // sarmaşıklar: düz kalan duvarlara renk
    [[8, 2.6, -1, 0, 3, 3.9], [-3.4, -10, 0, 1, 3, 4.2], [-15.4, 10, 0, -1, 2.4, 3.6], [10, -15.8, 1, 0, 2.2, 3.7], [28, -14, 0, -1, 3, 4.1], [-34.4, -36, 0, 1, 3.4, 4.2], [-11.4, -34, 0, 1, 3, 4], [26, 7.6, -1, 0, 2.8, 4],
     [34.8, 4, 0, -1, 2.4, 3.6], [48, 4.4, -1, 0, 3.4, 4.2], [-48, -3.2, 1, 0, 3.2, 4.1], [46, -18, -1, 0, 3, 4], [46, 23.6, -1, 0, 3.2, 4], [-35.4, 35, 0, -1, 3.4, 4]].forEach(function (v, i) { D.vine(v[0], v[1], v[2], v[3], v[4], v[5], i + 1); });
  }

  // duvarlar kurulduktan sonra: duvar süsleri, arkadaki binalar, kuleler, palmiyeler
  function postBuild(K) {
    var D = M.kervan.decor;
    // kapıların dibine ve halı asılı duvara pencere konmaz
    D.trims(function (x, z) {
      return [[-15, -27, -7, -9], [5, -34, 11, -26], [33, -34, 39, -28], [33, -22, 39, -15], [11, -15, 18, -7], [1, 24, 7, 31], [8, 9, 15, 15], [29, 19, 39, 26], [-34, -5, -30, 5], [-39.5, -9, -35.5, -7], [-39.5, 9, -35.5, 11]].some(function (r) { return x > r[0] && x < r[2] && z > r[1] && z < r[3]; });
    });
    D.tower(13, 1.5, 14);                                         // rüzgâr kulesi: her yerden görünür, ortayı gösterir
    [[-36, -22, 17, 16, 7.6, 'ochre'], [-36, 6, 9, 15, 8.2, 'cream'], [-25, 12, 13, 12, 7.4, 'yellow'], [-5, -23, 14, 11, 8, 'cream', { dome: 3.2 }], [-2, 12, 7, 8, 7.2, 'ochre'],
     [19, -12.4, 17, 3.4, 7, 'yellow'], [17, 11, 10, 2, 6.6, 'cream'], [28, 6, 8, 7, 7.6, 'ochre'],
     [-60, -38, 11, 18, 8, 'cream'], [-61, -16, 11, 16, 7.4, 'yellow'], [-60, 4, 10, 15, 8.4, 'ochre'], [-60, 23, 11, 16, 7.4, 'cream'],
     [-46, -49, 16, 10, 7.6, 'yellow'], [-26, -49, 15, 11, 8.6, 'cream'], [-8, -48, 15, 11, 7.2, 'ochre'], [10, -52, 16, 11, 8.4, 'yellow', { dome: 4 }], [30, -50, 15, 12, 7.6, 'cream'],
     [50, -36, 11, 16, 8, 'ochre'], [51, -16, 10, 15, 7.4, 'cream'], [51, 3, 11, 14, 8.6, 'yellow'], [50, 20, 10, 16, 7.4, 'ochre'],
     [-44, 39, 16, 10, 8, 'cream'], [-24, 37, 14, 11, 7.2, 'ochre'], [-7, 39, 13, 10, 8.4, 'yellow'], [9, 40, 18, 11, 7.6, 'cream', { dome: 4.2 }], [31, 37, 15, 11, 7.8, 'ochre']].forEach(function (h) { D.house(h[0], h[1], h[2], h[3], h[4], h[5], h[6]); });
    D.minaret(33, 14, 15);
    [[-37.5, -14, 7], [-37.6, 14, 7.4], [-20, -13, 6.8], [-16, 24, 7], [9.5, -17, 7.2], [36, -11, 7], [34, 9, 6.8], [34, 30, 7.2], [-29, 37, 7], [8, -41, 7.2], [-50, -26, 7], [49, -4, 7.2], [49.6, 16, 6.8], [4, 37, 7]].forEach(function (p, i) { D.palm(p[0], p[1], p[2], i * 1.7 + 1); });
    D.finish();
    delete M.kervan.decor;
  }

  function spawnList() {
    var blue = [], red = [];
    [-6, -2.6, 0.8, 4.2, 7.4].forEach(function (z) { [-38.2, -41.4, -44.6].forEach(function (x) { red.push({ x: x, z: z < -5 ? -5 : z, yaw: -Math.PI / 2 }); }); });
    [-3, 0, 3, 6, 9].forEach(function (z) { [39.8, 42.6, 45.4].forEach(function (x) { blue.push({ x: x, z: z, yaw: Math.PI / 2 }); }); });
    return { blue: blue, red: red };
  }

  /* Casual botlarının bildiği yerler (game/bots/tactics.js). [x, z] yer, [x, z, bakX, bakZ] yer ve baktığı nokta
     lanes: saldıranın (kırmızı) yolları, stage o yolda beklenen sıra · guard: savunanın (mavi) yerleri · peek: erken bakılan yerler
     plant: bombayı kurma noktaları · post: kurulduktan sonra tutulan yerler · nades: girişte atılan bombalar · retake: imhaya giderken toplanma */
  var tactics = {
    lanes: {
      caravan: { site: 'A', stage: 4, way: [[-42.5, -12], [-42.5, -22], [-34, -28.5], [-20, -30.5], [0, -30.5], [5, -29], [11.5, -29], [15, -28.4], [18, -29]] },
      carpet: { site: 'A', stage: 5, way: [[-34, 0], [-23, 3.5], [-15, 1], [-12.5, -7.6], [-11, -12], [-11, -24], [-9.5, -29.6], [0, -30.5], [5, -29], [11.5, -29], [18, -29]] },
      dyer: { site: 'A', stage: 5, way: [[-34, 0], [-23, 3.5], [-15, 1], [-12, -6.8], [2, -6.6], [10.6, -5.4], [14.5, -9], [14.5, -14.5], [15.4, -20], [18.4, -23]] },
      water: { site: 'B', stage: 4, way: [[-42.5, 14], [-42, 25.6], [-34, 26.4], [-26, 30.3], [-10.5, 28.6], [-5.5, 27.4], [3, 27.5], [7.6, 27], [12.4, 26.6], [16, 26]] },
      potter: { site: 'B', stage: 5, way: [[-34, 0], [-23, 3.5], [-15, 5], [-7.4, 6.4], [-7.4, 14], [-6.6, 23.4], [-1.6, 27], [3, 27.5], [7.6, 27], [12.4, 26.6], [16, 26]] },
      bath: { site: 'B', stage: 4, way: [[-34, 0], [-23, 3.5], [-15, 5], [1, 6.6], [10.4, 7.2], [11.5, 11], [11.5, 15], [12, 22.6], [16, 25]] }
    },
    guard: {
      A: [[28, -22, 14.5, -14], [28.8, -30.4, 10, -29.5], [32, -27, 14, -25], [21, -36, 10, -30], [28.4, -16.2, 14.5, -14.6]],
      B: [[23.6, 25, 6, 27.5], [28.4, 18.4, 11.5, 14.4], [20, 31, 6, 27.5], [28.6, 27.8, 12, 20], [16, 18.4, 11.5, 14]],
      mid: [[20.4, 3.6, 8, 7.5], [20.6, -6.6, 8, -5], [27.4, 0.6, 18, -4]]
    },
    peek: { A: [[11.6, -30.4, -10, -30.4], [14.5, -13, 14.5, -6]], B: [[7.4, 28, -6, 28.5], [11.5, 13.6, 11, 6]], mid: [[17, -5.6, 2, -6.4], [17.2, 6.8, 2, 6.6]] },
    plant: { A: [[17.6, -28.4], [23.4, -27.6], [22.6, -23], [18, -22.6]], B: [[16, 25], [20, 25.6], [18, 27.6], [15.6, 27.4]] },
    post: {
      A: [[12, -27, 20, -26], [28, -20.6, 20, -26], [21, -36, 22, -26], [32, -28.6, 20, -26], [14.5, -16, 20, -24], [28.8, -30.4, 20, -26]],
      B: [[8, 24, 18, 25], [20, 31.4, 18, 25], [28, 18.4, 18, 25], [11.5, 15.4, 18, 25], [23.8, 24, 32, 22.5], [12, 31, 18, 25]]
    },
    nades: {
      A: [['smoke', 29, -18.6], ['flash', 20, -29], ['he', 28, -31], ['smoke', 32, -31], ['flash', 21, -20]],
      B: [['smoke', 29, 22.5], ['flash', 18, 25], ['he', 20.4, 31], ['smoke', 23.6, 24], ['flash', 12, 18]]
    },
    retake: { A: [[40, -18.5], [40, -30.6], [20.4, -5]], B: [[36, 22.5], [20.4, 8], [40, 20]] }
  };

  function routes() {
    var L = tactics.lanes;
    return { red: [L.caravan.way, L.carpet.way, L.dyer.way, L.water.way, L.bath.way], blue: [
      [[42, 2], [41.8, -10], [40, -18.6], [33, -18.6], [27.6, -23], [18, -23], [14.5, -14.5], [14.5, -9], [10.6, -5.4], [2, -6.6]],
      [[42, 2], [42, -16], [42.6, -27], [39.4, -30.8], [33, -31], [21, -36], [11.5, -29], [5, -29], [0, -30.5], [-20, -30.5], [-34, -28.5]],
      [[42, 2], [30, 0.4], [21, -5.4], [10.6, -5.4], [2, -6.6], [-12, -6.8], [-15, 1], [-23, 3.5], [-34, 0]],
      [[42, 2], [41.6, 14], [41, 22.4], [31.4, 22.5], [23.8, 24], [12, 26.6], [7.6, 27], [3, 27.5], [-5.5, 27.4], [-10.5, 28.6], [-26, 30.3]],
      [[42, 2], [30, 0.4], [20.4, 4], [10.4, 7.2], [11.5, 11], [11.5, 15], [12, 22.6], [16, 25]]
    ] };
  }

  M.kervan = {
    name: 'Kervan', desc: txt('Çöl kervan kasabası · iki bomba bölgesi · han avlusu, sarnıç ve vaha'), theme: 'sand',
    buy: { blue: ['rifle2', 'pistol'], red: ['rifle', 'pistol'] },
    casual: { bomb: true, money: true }, sites: { A: A, B: B }, tactics: tactics,      // turlu mod: bomba kur / imha et, silah parayla
    restricted: false, build: build, postBuild: postBuild, spawnsFn: spawnList,
    spawns: { blue: { x: 42.6, z: 3, yaw: Math.PI / 2, name: txt('Mavi Doğuş') }, red: { x: -41.4, z: 0.8, yaw: -Math.PI / 2, name: txt('Kırmızı Doğuş') } },
    miniLabels: [{ t: 'A', x: A.x + A.w / 2, z: A.z + A.d / 2 }, { t: 'B', x: B.x + B.w / 2, z: B.z + B.d / 2 }],
    routes: routes()
  };
})();
