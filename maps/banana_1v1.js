/* BASIC-STRIKE · Harita: Banana 1v1
   build: yerleşim (oda, kasa, duvar) · spawns: doğuş noktaları · routes: bot devriye yolları */
(function () {
  var M = window.BS_MAPS = window.BS_MAPS || {};

  function buildBanana1v1(K) {
    var addBarrel = K.addBarrel, addCrate = K.addCrate, addRoom = K.addRoom, boxGeo = K.boxGeo, groundDecal = K.groundDecal, groundTint = K.groundTint, labelTexture = K.labelTexture, props = K.props, texAshlar = K.texAshlar, texDoorWood = K.texDoorWood, texGrate = K.texGrate, texSandbag = K.texSandbag, texWoodBarrel = K.texWoodBarrel, worldMats = K.worldMats, worldRoot = K.worldRoot;
    var __V = window.BS_MAP_PARTS.village(K);
    var house = __V.house, tree = __V.tree, bananaPlanter = __V.bananaPlanter;
    var __V = window.BS_MAP_PARTS.banana(K);
    var bananaPallet = __V.bananaPallet, bananaLowWall = __V.bananaLowWall, bananaPillar = __V.bananaPillar, bananaLeanPallet = __V.bananaLeanPallet, bananaLaundry = __V.bananaLaundry, bananaBigDoor = __V.bananaBigDoor, bananaGate = __V.bananaGate;
    worldMats.barrel = new THREE.MeshLambertMaterial({ map: texWoodBarrel });
    // dış hat: mavi geçit (kuzey-doğu), üst avlu, kavisli muz yolu, alt kavşak, kırmızı geçit (güney-batı)
    addRoom(7, -25, 8, 8, txt('Mavi Geçit'));
    addRoom(-4, -17, 21, 12, txt('Üst Avlu'));
    addRoom(17, -12, 3, 7, txt('Doğu Niş'));
    addRoom(-4, -5, 8, 4, txt('Muz Yolu 1'));
    addRoom(-6, -1, 8, 4, txt('Muz Yolu 2'));
    addRoom(-8, 3, 8, 4, txt('Muz Yolu 3'));
    addRoom(-13, 7, 7, 2, txt('Muz Yolu 4'));
    addRoom(-14, 9, 9, 5, txt('Alt Kavşak'));
    addRoom(-20, 10, 6, 4, txt('Sol Çıkmaz'));
    addRoom(-15, 14, 8, 10, txt('Kırmızı Geçit'));

    // zemin: takım alanları ve doğuş yazıları
    groundTint(6.4, 6.4, 10, -22, 0x3f6483, 0.22);
    groundTint(6.4, 6.4, -11, 20, 0x8c4634, 0.22);
    groundDecal(labelTexture(txt('MAVİ')), 3.4, 10, -22, 0, true);
    groundDecal(labelTexture(txt('KIRMIZI')), 3.8, -11, 20, 0, true);

    // ana siperler
    addCrate(5.0, -9.5, 2.2, 2.2, 1.6);
    addCrate(-7.2, 9.4, 1.6, 1.6, 1.1);
    bananaPallet(-3.0, -16.2);
    bananaPallet(-3.0, -3.5);
    bananaPallet(-12.0, 7.6);
    bananaPallet(-17.4, 10.75);
    bananaPallet(-13.6, 16.3);
    addBarrel(14.0, -18.1);
    addBarrel(18.6, -7.0);
    addBarrel(-16.4, 12.8);
    addBarrel(-8.2, 18.4);
    addBarrel(13.8, -11.8);
    addBarrel(-14.2, 15.1);
    addBarrel(-8.1, 22.5);

    // taş sütun ve alçak duvarlar (radardaki çıkıntılar)
    bananaPillar(1.2, -10.6, 2.5);
    bananaPillar(-3.6, 4.6, 2.4);
    bananaLowWall(-13.7, 9.4, 3.0, true, 0.95);
    bananaLowWall(16.1, -16.6, 2.6, false, 0.95);
    bananaLowWall(-13.7, 22.8, 4.6, true, 0.9);

    // cephe detayları: saksı, demir kapı, kemerli çift kapılar, yaslanmış paletler
    bananaPlanter(3.0, -16.4, 0);
    bananaPlanter(11.4, -16.4, 0);
    bananaPlanter(-3.55, -1.6, Math.PI / 2);
    bananaPlanter(-13.55, 13.2, -Math.PI / 2);
    bananaGate(-19.6, 11.6, Math.PI / 2);
    bananaBigDoor(-7.34, 21.6, -Math.PI / 2, true, true);
    bananaBigDoor(7.34, -21.6, Math.PI / 2, true, true);
    bananaLeanPallet(-3.62, -13.4, -Math.PI / 2);
    bananaLeanPallet(12.9, -16.45, Math.PI);
    bananaLeanPallet(-14.45, 17.3, -Math.PI / 2);
    bananaLeanPallet(-19.45, 13.3, -Math.PI / 2);

    // sokak detayları: çamaşır ipleri ve mazgallar
    bananaLaundry(-3.7, -3.2, 3.7, -3.2, 4.55);
    bananaLaundry(-5.7, 1.1, 1.7, 1.1, 4.4);
    groundDecal(texGrate, 0.95, 2.6, -6.4, 0.2, true);
    groundDecal(texGrate, 0.95, -8.4, 10.4, 0, true);
    groundDecal(texGrate, 1.15, 9.6, -19.8, 0, true);
    groundDecal(texGrate, 0.9, -11.8, 18.2, 0, true);
    groundDecal(texGrate, 2.0, -10.8, 12.6, 0.15, true);

    // çevredeki köy evleri ve ağaçlar (yürünebilir alanın dışında)
    house(10, -33, 12, 9, 7.6, '#d9ccb2', '#8a4b32');
    house(-12, -25, 9, 8, 7.4, '#d6c6a8', '#7c3f2a');
    house(27, -12, 10, 10, 7.2, '#cfc0a2', '#8a4b32');
    house(25, 3, 8, 9, 7.0, '#d9ccb2', '#7c3f2a');
    house(-27, -2, 8, 10, 7.4, '#c9b795', '#8a4b32');
    house(23, 24, 10, 9, 7.2, '#d6c6a8', '#7c3f2a');
    house(-29, 21, 9, 10, 7.4, '#d9ccb2', '#8a4b32');
    house(1, -42, 14, 9, 8.0, '#cfc0a2', '#8a4b32');
    tree(20.5, -1.5, 1.1);
    tree(-24, 17, 1.0);
    tree(6.5, -30.5, 1.05);
    tree(-25, 6, 0.95);
  }

  function bananaRoutes() {
    var blue = [
      [[10, -22], [10, -18], [6, -14], [1, -9], [-1, -3], [-4, 1], [-7, 5], [-9.5, 8], [-10, 11], [-11, 17], [-11, 20]],
      [[10, -22], [13, -19], [8, -13], [3, -7], [-2, -2], [-6, 2], [-9, 6], [-12, 8], [-12, 12], [-11, 18], [-11, 20]],
      [[10, -22], [8, -20], [5, -15], [0, -8], [-3, -2], [-5, 1], [-8, 4], [-12, 7], [-17, 11], [-14, 13], [-11, 19]]
    ];
    var red = [], i, j, r;
    for (i = 0; i < blue.length; i++) {
      r = [];
      for (j = blue[i].length - 1; j >= 0; j--) r.push(blue[i][j]);
      red.push(r);
    }
    return { blue: blue, red: red };
  }

  function bananaPostBuild(K) { window.BS_MAP_PARTS.street(K).bananaStreetScene(); }

  M.banana_1v1 = {
      name: 'Banana 1v1', desc: txt('2 kişilik muz sokak düellosu · turlu · her turda doğuşlar yer değiştirir'), theme: 'village',
      buy: { blue: ['rifle', 'pistol2'], red: ['rifle', 'pistol2'] },     // düello: iki taraf eşit
      wallH: 6.8, restricted: false, build: buildBanana1v1, duel: true, street: true, postBuild: bananaPostBuild,
      spawns: {
        blue: { x: 10, z: -22, yaw: Math.PI, name: txt('Mavi Doğuş') },
        red: { x: -11, z: 20, yaw: 0, name: txt('Kırmızı Doğuş') }
      },
      miniLabels: [{ t: txt('MAVİ'), x: 10, z: -23.4 }, { t: txt('KIRMIZI'), x: -11, z: 21.4 }, { t: txt('ORTA'), x: -7, z: 6 }],
      routes: bananaRoutes()
  };
})();
