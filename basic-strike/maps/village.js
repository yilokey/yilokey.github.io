/* BASIC-STRIKE · Harita: Köy
   build: yerleşim (oda, kasa, duvar) · spawns: doğuş noktaları · routes: bot devriye yolları */
(function () {
  var M = window.BS_MAPS = window.BS_MAPS || {};

  function buildVillage(K) {
    var GD = K.GD, GW = K.GW, GX = K.GX, GZ = K.GZ, WALL_H = K.WALL_H, WALL_T = K.WALL_T, addBarrel = K.addBarrel, addCrate = K.addCrate, addRoom = K.addRoom, batchAdd = K.batchAdd, batchMat = K.batchMat, bloom = K.bloom, bmAshlarTint = K.bmAshlarTint, bmCrop = K.bmCrop, bmIron = K.bmIron, bmLampGlow = K.bmLampGlow, bmLeaf = K.bmLeaf, bmSoil = K.bmSoil, bmTrunk = K.bmTrunk, bmWood = K.bmWood, boxGeo = K.boxGeo, groundTint = K.groundTint, mergeGeos = K.mergeGeos, pi = K.pi, props = K.props, texAshlar = K.texAshlar, texDoorWood = K.texDoorWood, texPlaster = K.texPlaster, texPlasterGrey = K.texPlasterGrey, texPlasterOchre = K.texPlasterOchre, texPlasterRust = K.texPlasterRust, texPlasterYellow = K.texPlasterYellow, texRoofTile = K.texRoofTile, walkable = K.walkable, worldRoot = K.worldRoot;
    var __V = window.BS_MAP_PARTS.village(K);
    var house = __V.house, tree = __V.tree, stall = __V.stall, fountain = __V.fountain, villageWell = __V.villageWell, villageHaystack = __V.villageHaystack, villageCart = __V.villageCart, villageBench = __V.villageBench, villageFence = __V.villageFence, villageGarden = __V.villageGarden, villageLamp = __V.villageLamp, villagePlanter = __V.villagePlanter, bananaPlanter = __V.bananaPlanter, villageWindmill = __V.villageWindmill, gableRoof = __V.gableRoof, villageChapel = __V.villageChapel, villageBarn = __V.villageBarn, villageSightBlock = __V.villageSightBlock;
    // ana cadde + kuzey/güney doğuş alanları
    addRoom(-8, -96, 16, 192, txt('Ana Cadde'));
    addRoom(-26, 70, 52, 26, txt('Mavi Doğuş'));
    addRoom(-26, -96, 52, 26, txt('Kırmızı Doğuş'));
    // merkez: köy alanı ve iki çarşı sokağı
    addRoom(-22, -20, 44, 40, txt('Köy Alanı'));
    addRoom(-80, -8, 58, 16, txt('Batı Çarşı'));
    addRoom(22, -6, 56, 16, txt('Doğu Çarşı'));
    // kuzey/güney yan yollar
    addRoom(-78, -70, 156, 14, txt('Kuzey Yolu'));
    addRoom(-80, 56, 72, 14, txt('Batı Yaka'));
    addRoom(8, 56, 72, 14, txt('Doğu Yaka'));
    // dış bulvarlar
    addRoom(-80, -96, 14, 166, txt('Batı Bulvarı'));
    addRoom(66, -96, 14, 166, txt('Doğu Bulvarı'));
    // iç sokaklar (blokları bölüp kuşatma yolları açar)
    addRoom(-52, -70, 12, 62, txt('Değirmen Sokağı'));
    addRoom(40, -70, 12, 64, txt('Çeşme Sokağı'));
    addRoom(-52, 8, 12, 62, txt('Zeytin Sokağı'));
    addRoom(38, 10, 12, 60, txt('Bahçe Sokağı'));
    // kırmızı doğuş yan sokakları
    addRoom(-80, -84, 54, 14, txt('Batı Arka Sokak'));
    addRoom(26, -84, 54, 14, txt('Doğu Arka Sokak'));
    // avlular
    addRoom(28, -50, 34, 30, txt('Çan Avlusu'));
    addRoom(-62, -50, 30, 30, txt('Değirmen Avlusu'));
    addRoom(-62, 24, 22, 30, txt('Ahır Avlusu'));
    addRoom(36, 24, 24, 30, txt('Meyve Bahçesi'));

    // merkez alanı: çeşme, pazar, ağaçlar
    fountain(0, 0);
    stall(-15, 12, 0.15, 0xd0a03a);
    stall(15, -12, Math.PI + 0.15, 0x3d7fd4);
    stall(-15, -12, -0.15, 0xa33b30);
    stall(15, 12, Math.PI - 0.15, 0x4f7a3a);
    tree(-19, 17, 1.1);
    tree(19, -17, 1.05);
    villageBench(5, 4, Math.PI);
    villageBench(-5, -4, 0);
    addCrate(-19, -17, 2, 2, 0.9);
    addCrate(17, 17, 2.4, 1, 1.0);
    addBarrel(-20, 3); addBarrel(20, -3); addBarrel(19, 2); addBarrel(-19, -2);
    villageLamp(-10, 10);
    villageLamp(10, -10);
    villagePlanter(-21, 8, Math.PI / 2);
    villagePlanter(21, -8, -Math.PI / 2);

    // batı çarşısı
    stall(-75, 5.2, Math.PI, 0x8c5a2e);
    stall(-65, -5.2, 0, 0xd0a03a);
    stall(-55, 5.2, Math.PI, 0x4f7a3a);
    stall(-45, -5.2, 0, 0x3d7fd4);
    stall(-32, 5.2, Math.PI, 0xa33b30);
    villageWell(-68, -3.5);
    villageCart(-58, 1.5, 0.2);
    addCrate(-38, -6.2, 1.8, 1.2, 0.9);
    addBarrel(-36, 5.2); addBarrel(-62, 6.2); addBarrel(-27, -5.6);
    tree(-50, 6.4, 0.95);
    villageLamp(-72, -1);
    villageLamp(-42, 1);

    // doğu çarşısı
    stall(30, -2.5, 0, 0xa33b30);
    stall(40, 8, Math.PI, 0xd0a03a);
    stall(50, -2.5, 0, 0x4f7a3a);
    stall(60, 8, Math.PI, 0x3d7fd4);
    stall(72, -2.5, 0, 0x8c5a2e);
    villageCart(36, 4.2, 1.9);
    villageWell(66, 6.5);
    addCrate(46, -4.6, 1.8, 1.4, 0.9);
    addBarrel(56, 3.2); addBarrel(74, 7.2); addBarrel(26, 8.4);
    tree(54, 9.2, 1.0);
    villageLamp(26, 4);
    villageLamp(70, -1);

    // ana caddede siper ve dolgu (uzun nişan hatlarını kırar)
    addCrate(-6, 40, 2, 1, 0.9);
    addBarrel(6, 34); villageCart(-5, 26, 0.1);
    addCrate(6, -32, 2, 1, 1.0);
    addBarrel(-6, -40); villageCart(5, -52, Math.PI - 0.15);
    addBarrel(6, 60); addCrate(-6, 62, 1.6, 1.6, 0.9);
    addBarrel(-5, -62);
    villageLamp(6, 46);
    villageLamp(-6, 14);
    villageLamp(6, -20);
    villageLamp(-6, -54);
    villagePlanter(-7, 52, Math.PI / 2);
    villagePlanter(7, -8, -Math.PI / 2);

    // merkez: ana caddeyi S kıvrımına sokan iki ev — doğuşlar birbirini göremez
    villageSightBlock(-3.4, 16, 10, 8, 5.4);
    villageSightBlock(3.4, -16, 10, 8, 5.4);
    // cadde ortasına serpiştirilmiş yüksek saman yığınları (uzun görüş hattı kırıcı)
    villageHaystack(0, 40, 1.3);
    villageHaystack(0, -40, 1.3);
    villageHaystack(5, 54, 1.1);
    villageHaystack(-5, -54, 1.1);

    // mavi doğuş alanı
    villageHaystack(-22, 76);
    villageHaystack(-22, 88);
    villageHaystack(22, 90);
    villageCart(-20, 72, 0.5);
    villageWell(20, 86);
    tree(-24, 94, 1.05);
    tree(24, 94, 1.0);
    addCrate(-24, 82, 1.6, 1.6, 0.9);
    addCrate(24, 80, 1.6, 1.6, 0.9);
    addBarrel(-24, 86); addBarrel(24, 84);
    groundTint(36, 18, -14, 83, 0x3d7fd4, 0.10);

    // kırmızı doğuş alanı
    villageHaystack(-22, -76);
    villageHaystack(22, -88);
    villageHaystack(-22, -90);
    villageCart(20, -72, -0.5);
    villageWell(-20, -86);
    tree(24, -94, 1.05);
    tree(-24, -94, 1.0);
    addCrate(24, -82, 1.6, 1.6, 0.9);
    addCrate(-24, -80, 1.6, 1.6, 0.9);
    addBarrel(24, -86); addBarrel(-24, -84);
    groundTint(36, 18, 14, -83, 0xa33b30, 0.10);

    // kuzey yolu
    stall(-20, -58.5, 0, 0xd0a03a);
    stall(-60, -67.5, Math.PI, 0x4f7a3a);
    villageCart(14, -63, 1.4);
    addCrate(-40, -60, 1.8, 1.4, 0.9);
    addCrate(40, -66, 1.6, 1.6, 0.9);
    addBarrel(70, -62); addBarrel(-74, -64);
    tree(-76, -58, 0.95);
    tree(76, -68, 0.95);
    villageLamp(-50, -62);
    villageLamp(50, -62);
    villageGarden(-16, -69, 4, 1.6);
    villageGarden(12, -69, 4, 1.6);

    // batı/doğu yaka yolları
    stall(-60, 60, Math.PI, 0x3d7fd4);
    stall(60, 64, 0, 0xd0a03a);
    villageCart(-30, 64, 0.3);
    villageCart(30, 60, 2.8);
    addCrate(-70, 66, 1.6, 1.6, 0.9);
    addCrate(70, 60, 1.6, 1.6, 0.9);
    addBarrel(-50, 58); addBarrel(50, 66);
    tree(-78, 68, 0.95);
    tree(78, 68, 0.95);
    villageGarden(-40, 64, 5, 1.6);
    villageGarden(40, 64, 5, 1.6);

    // batı bulvarı
    villageLamp(-73, 20);
    villageLamp(-73, -20);
    villageLamp(-73, 44);
    villageLamp(-73, -44);
    addBarrel(-79, 10); addBarrel(-67, -30);
    addCrate(-79, 30, 1.6, 1.6, 0.9);
    addCrate(-67, -10, 1.6, 1.6, 1.0);
    tree(-79, 52, 0.95);
    tree(-67, -52, 0.95);
    villageCart(-73, 60, 0.2);
    villageCart(-73, -60, 0.3);
    villageFence(-80, 2, 6, false);
    villageFence(-66, -40, 5, false);

    // doğu bulvarı
    villageLamp(73, 20);
    villageLamp(73, -20);
    villageLamp(73, 44);
    villageLamp(73, -44);
    addBarrel(79, -10); addBarrel(67, 30);
    addCrate(79, -30, 1.6, 1.6, 0.9);
    addCrate(67, 10, 1.6, 1.6, 1.0);
    tree(79, -52, 0.95);
    tree(67, 52, 0.95);
    villageCart(73, -60, 0.2);
    villageCart(73, 60, 0.3);
    villageFence(80, -6, 6, false);
    villageFence(66, 40, 5, false);

    // iç sokaklar
    addCrate(-50, -55, 1.8, 1.4, 0.9);
    addBarrel(-42, -25);
    villageLamp(-46, -14);
    tree(-50, -62, 0.9);
    addCrate(50, -60, 1.6, 1.6, 0.9);
    addBarrel(41, -25);
    villageLamp(46, -14);
    tree(50, -63, 0.9);
    addCrate(-50, 20, 1.8, 1.8, 0.9);
    addBarrel(-41, 35);
    villageLamp(-46, 46);
    tree(-50, 64, 0.95);
    addCrate(49, 20, 1.8, 1.8, 0.9);
    addBarrel(39, 35);
    villageLamp(44, 50);
    tree(49, 64, 0.95);

    // kırmızı arka sokaklar
    villageHaystack(-70, -78);
    villageHaystack(-50, -74);
    villageCart(-40, -77, 0.2);
    addCrate(-76, -83, 1.8, 1.4, 0.9);
    addBarrel(-60, -81);
    villageHaystack(60, -78);
    villageHaystack(40, -74, 0.9);
    villageCart(70, -77, 0.5);
    addCrate(76, -83, 1.8, 1.4, 0.9);
    addBarrel(50, -81);

    // çan avlusu
    villageChapel(45, -33);
    villageBench(33, -28, 0);
    villageBench(57, -45, Math.PI);
    villageGarden(30, -46, 5, 1.6);
    villageGarden(54, -24, 5, 1.6);
    tree(33, -42, 0.95);
    tree(58, -28, 0.95);
    villagePlanter(30, -24, 0);
    villagePlanter(58, -48, Math.PI);
    addBarrel(36, -23); addBarrel(57, -24);

    // değirmen avlusu
    villageWindmill(-50, -38);
    villageHaystack(-36, -24);
    villageHaystack(-58, -24, 0.9);
    villageCart(-58, -44, 0.4);
    addCrate(-35, -46, 1.6, 1.6, 0.9);
    tree(-36, -46, 0.95);
    villageLamp(-60, -34);
    addBarrel(-40, -23);

    // ahır avlusu
    villageBarn(-51, 42);
    villageHaystack(-44, 28);
    villageHaystack(-58, 30, 0.9);
    villageCart(-44, 52, 1.2);
    villageWell(-58, 50);
    villageFence(-62, 28, 8, false);
    tree(-44, 34, 0.95);
    addBarrel(-40, 32);

    // meyve bahçesi
    tree(40, 30, 0.95); tree(48, 34, 1.0); tree(56, 28, 0.9);
    tree(42, 42, 1.0); tree(52, 46, 0.95); tree(58, 52, 1.0);
    tree(40, 52, 0.9);
    villageCart(50, 26, 2.2);
    villageGarden(44, 50, 4, 1.6);
    villageBench(46, 38, Math.PI / 2);
    villageFence(36, 24, 9, true);
    addBarrel(56, 24);

    // sokak arkası evler (yürünebilir alan dışında; çatıları silüet verir)
    house(0, 106, 12, 8, 6.4, '#d8cbb0', '#8a4b32');
    house(-30, 104, 10, 7, 6.0, '#cfc0a2', '#7c3f2a');
    house(30, 104, 10, 7, 6.0, '#d8cbb0', '#7c3f2a');
    house(0, -106, 12, 8, 6.4, '#cfc0a2', '#7c3f2a');
    house(-30, -104, 10, 7, 6.0, '#d8cbb0', '#8a4b32');
    house(30, -104, 10, 7, 6.0, '#cfc0a2', '#8a4b32');
    house(-92, -40, 9, 8, 6.6, '#d8cbb0', '#7c3f2a');
    house(-92, -10, 9, 8, 6.2, '#cfc0a2', '#8a4b32');
    house(-92, 20, 9, 8, 6.8, '#d8cbb0', '#7c3f2a');
    house(-92, 48, 9, 8, 6.2, '#cfc0a2', '#8a4b32');
    house(92, -40, 9, 8, 6.6, '#d8cbb0', '#8a4b32');
    house(92, -10, 9, 8, 6.2, '#cfc0a2', '#7c3f2a');
    house(92, 20, 9, 8, 6.8, '#d8cbb0', '#8a4b32');
    house(92, 48, 9, 8, 6.2, '#cfc0a2', '#7c3f2a');
    house(-33, -30, 7, 6, 6.0, '#d8cbb0', '#7c3f2a');
    house(-16, -44, 8, 6, 5.8, '#cfc0a2', '#8a4b32');
    house(-33, -50, 7, 6, 6.2, '#d8cbb0', '#8a4b32');
    house(14, -32, 7, 6, 6.0, '#cfc0a2', '#7c3f2a');
    house(16, -48, 8, 6, 5.6, '#d8cbb0', '#7c3f2a');
    house(-32, 28, 8, 6, 5.8, '#cfc0a2', '#8a4b32');
    house(-32, 44, 7, 6, 6.0, '#d8cbb0', '#7c3f2a');
    house(28, 30, 8, 6, 6.0, '#cfc0a2', '#8a4b32');
    house(30, 46, 7, 6, 5.6, '#d8cbb0', '#7c3f2a');
    house(-71, 12, 8, 6, 5.6, '#cfc0a2', '#7c3f2a');
    house(-71, 20, 7, 6, 5.8, '#d8cbb0', '#8a4b32');
    house(61, 12, 8, 6, 5.6, '#cfc0a2', '#8a4b32');
    house(61, 20, 7, 6, 5.8, '#d8cbb0', '#7c3f2a');
    house(-60, -90, 8, 6, 5.8, '#cfc0a2', '#8a4b32');
    house(60, -90, 8, 6, 5.8, '#d8cbb0', '#7c3f2a');
  }

  function villagePostBuild(K) { window.BS_MAP_PARTS.street(K).bananaStreetScene(); }

  M.village = {
      name: txt('Köy'), desc: txt('Büyük TDM köyü · ana cadde, iki bulvar, çarşılar, avlular, değirmen'), theme: 'village',
      buy: { blue: ['rifle2', 'pistol2'], red: ['rifle2', 'pistol2'] },   // uzun mesafe
      casual: { bomb: false, money: true, time: 150 },             // turlu mod: karşı takımı bitiren kazanır, silah parayla
      wallH: 6.8, restricted: false, build: buildVillage, postBuild: villagePostBuild,
      spawns: { blue: { x: -16, z: 84, yaw: 0, name: txt('Mavi Doğuş') }, red: { x: 16, z: -84, yaw: Math.PI, name: txt('Kırmızı Doğuş') } },
      miniLabels: [{ t: txt('MAVİ'), x: -16, z: 84 }, { t: txt('KIRMIZI'), x: 16, z: -84 }],
      routes: {
        blue: [
          [[-16, 74], [-4, 66], [-4, 40], [2, 24], [10, 8], [2, -6], [-6, -24], [-4, -56], [0, -72]],
          [[-16, 74], [22, 62], [46, 62], [46, 20], [46, 8], [46, -40], [46, -58], [14, -62], [0, -72]],
          [[-16, 74], [-22, 62], [-46, 62], [-46, 20], [-46, 8], [-46, -40], [-46, -58], [-14, -62], [0, -72]],
          [[-16, 74], [-73, 62], [-73, 0], [-73, -62], [-73, -80], [-46, -77], [-14, -62], [0, -72]]
        ],
        red: [
          [[16, -74], [4, -66], [4, -40], [-2, -24], [-10, -8], [-2, 6], [6, 24], [4, 56], [0, 72]],
          [[16, -74], [-22, -62], [-46, -62], [-46, -20], [-46, 8], [-46, 40], [-46, 62], [-14, 62], [0, 72]],
          [[16, -74], [22, -62], [46, -62], [46, -20], [46, 8], [46, 40], [46, 62], [14, 62], [0, 72]],
          [[16, -74], [-73, -62], [-73, 0], [-73, 62], [-46, 66], [-14, 62], [0, 72]]
        ]
      }
  };
})();
