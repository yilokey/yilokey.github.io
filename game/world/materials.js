/* BASIC-STRIKE · Harita motoru: malzemeler
   Her temanın duvar, zemin, kasa ve kapı malzemeleri. */
'use strict';

var bmWood = new THREE.MeshLambertMaterial({ map: texDoorWood });      // koyu ortak tahta
var bmAshlar = new THREE.MeshLambertMaterial({ map: texAshlar });
var bmAshlarTint = new THREE.MeshLambertMaterial({ map: texAshlar, color: 0x8d8878 });
var bmIron = new THREE.MeshLambertMaterial({ color: 0x2c3032 });
var bmLampGlow = new THREE.MeshBasicMaterial({ color: 0xffd58a });
var bmTrunk = new THREE.MeshLambertMaterial({ color: 0x6b4a2a });
var bmLeaf = new THREE.MeshLambertMaterial({ color: 0x4d7a35 });
var bmSoil = new THREE.MeshLambertMaterial({ color: 0x54402a });
var bmCrop = new THREE.MeshLambertMaterial({ color: 0x3f6b2b });

// ortak kasa ve varil ailesi: Lego dışındaki bütün haritalarda aynı tahta kasa ve aynı boğumlu sac varil durur
function commonProps() {
  return {
    crate: new THREE.MeshLambertMaterial({ map: texPlanks, color: 0xc0925a }),
    crateFrame: new THREE.MeshLambertMaterial({ map: texPlanks, color: 0x966b41 }),      // varsa kasaya gerçek çerçeve çakılır (builders.js)
    barrel: new THREE.MeshLambertMaterial({ map: texBarrel }), barrelRim: true           // varilin boğumları modellenir
  };
}
// malzemeler yeni harita için üretilir
function makeWorldMaterials(theme) {
  if (theme === 'concrete') return Object.assign(commonProps(), {
    wall: new THREE.MeshLambertMaterial({ map: texConcrete }),
    floor: new THREE.MeshLambertMaterial({ map: texAsphalt }), floorMap: texAsphalt,
    door: new THREE.MeshLambertMaterial({ color: 0x8f2f28 }),
    frame: new THREE.MeshLambertMaterial({ color: 0x33383d })
  });
  if (theme === 'lego') return {
    wall: new THREE.MeshLambertMaterial({ map: texLegoWall }),
    floor: new THREE.MeshLambertMaterial({ map: texLegoFloor }), floorMap: texLegoFloor,
    crate: new THREE.MeshLambertMaterial({ map: texLegoCrate }),
    barrel: new THREE.MeshLambertMaterial({ map: texBarrel, color: 0x9ec8ff }),
    door: new THREE.MeshLambertMaterial({ color: 0xd23c3c }),
    frame: new THREE.MeshLambertMaterial({ color: 0x2b4b8f })
  };
  if (theme === 'legofield') {
    var fp = texLegoPlate.clone();
    fp.needsUpdate = true;
    return {
      wall: new THREE.MeshLambertMaterial({ map: texWhiteBrickBig }),
      floor: new THREE.MeshLambertMaterial({ map: fp, color: 0xd2d6db }), floorMap: fp,
      crate: new THREE.MeshLambertMaterial({ map: texLegoCrate }),
      barrel: new THREE.MeshLambertMaterial({ map: texBarrel, color: 0x9ec8ff }),
      door: new THREE.MeshLambertMaterial({ color: 0xd23c3c }),
      frame: new THREE.MeshLambertMaterial({ color: 0x2b4b8f }),
      goldSide: new THREE.MeshLambertMaterial({ map: texLegoGold }),
      goldTop: new THREE.MeshLambertMaterial({ map: texLegoPlate, color: 0xe3b32e }),
      gold: new THREE.MeshLambertMaterial({ color: 0xd9a72a }),
      trim: new THREE.MeshLambertMaterial({ color: 0xdcae33 }),
      ladder: new THREE.MeshLambertMaterial({ color: 0x7c1d1d })
    };
  }
  if (theme === 'village') return Object.assign(commonProps(), {
    wall: new THREE.MeshLambertMaterial({ map: texPlainPlaster }),
    floor: new THREE.MeshLambertMaterial({ map: texGrass }), floorMap: texGrass,
    door: new THREE.MeshLambertMaterial({ color: 0x6b4a2a }),
    frame: new THREE.MeshLambertMaterial({ color: 0x8c7a5b })
  });
  if (theme === 'warehouse') return Object.assign(commonProps(), {
    wall: new THREE.MeshLambertMaterial({ map: texBrickWhite }),
    floor: new THREE.MeshLambertMaterial({ map: texWarehouseFloor }), floorMap: texWarehouseFloor, floorSize: 4,
    crateMetal: new THREE.MeshLambertMaterial({ map: texMetalCrate, color: new THREE.Color(0x5f7a75).convertSRGBToLinear() }), crateRib: true,      // konteynere gerçek oluk ve köşe demiri takılır
    door: new THREE.MeshLambertMaterial({ color: 0x3d4442 }),
    frame: new THREE.MeshLambertMaterial({ color: 0x2c3033 })
  });
  if (theme === 'snow') return Object.assign(commonProps(), {
    wall: new THREE.MeshLambertMaterial({ map: texAshlar }),
    floor: new THREE.MeshLambertMaterial({ map: texSnow }), floorMap: texSnow, floorSize: 5,
    door: new THREE.MeshLambertMaterial({ color: 0x4f6b5c }),
    frame: new THREE.MeshLambertMaterial({ color: 0x4a3a2c })
  });
  if (theme === 'kaldrix') return Object.assign(commonProps(), {
    wall: new THREE.MeshLambertMaterial({ map: texBrickRed }),
    floor: new THREE.MeshLambertMaterial({ map: texTileFloor }), floorMap: texTileFloor, floorSize: 4,
    door: new THREE.MeshLambertMaterial({ color: 0x8f2f28 }),
    frame: new THREE.MeshLambertMaterial({ color: 0xb9b7b0 })
  });
  return Object.assign(commonProps(), {
    wall: new THREE.MeshLambertMaterial({ map: texPlainPlaster }),
    floor: new THREE.MeshLambertMaterial({ map: texSandFloor }), floorMap: texSandFloor,
    door: new THREE.MeshLambertMaterial({ color: 0x44604a }),
    frame: new THREE.MeshLambertMaterial({ color: 0x6b5a42 })
  });
}
