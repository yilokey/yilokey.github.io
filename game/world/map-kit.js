/* BASIC-STRIKE · Harita kiti
   maps/ klasöründeki dosyalar oyunun çizim yardımcılarına bu nesne üzerinden erişir. */
'use strict';

// maps/*.js dosyaları bu nesne üzerinden oyunun çizim yardımcılarına erişir.
var MAP_KIT = {
  MAPS: window.BS_MAPS || {},
  addRoom: addRoom, setMapLine: setMapLine, addSlant: addSlant, addCrate: addCrate, addMetalCrate: addMetalCrate, addBarrel: addBarrel,
  addBlock: addBlock, part: part, groundDecal: groundDecal, groundTint: groundTint,
  hazardStrip: hazardStrip, warehouseCeiling: warehouseCeiling, boxGeo: boxGeo, grainAlong: grainAlong,
  mergeGeos: mergeGeos, batchAdd: batchAdd, batchMat: batchMat, brush: worldBrush,
  findClearSpot: findClearSpot, walkable: walkable, makeSpawnList: makeSpawnList,
  labelTexture: labelTexture, letterTexture: letterTexture, signTexture: signTexture, sitePaintTexture: sitePaintTexture, siteMarkTexture: siteMarkTexture, bannerTexture: bannerTexture, waterMaterial: waterMaterial, sun: sun,
  texFacade: texFacade, texBlocks: texBlocks, texPlainPlaster: texPlainPlaster, texSandFloor: texSandFloor,
  texPaving: texPaving, texPlanks: texPlanks, texGrain: texGrain, texFrond: texFrond, texPatch: texPatch, texDirt: texDirt, texVine: texVine, texHalo: texHalo,
  texAshlar: texAshlar, texPlaster: texPlaster, texPlasterGrey: texPlasterGrey,
  texConcrete: texConcrete, texBrickRed: texBrickRed, texTileFloor: texTileFloor, texConcreteClean: texConcreteClean,
  texPlasterOchre: texPlasterOchre, texPlasterRust: texPlasterRust, texPlasterYellow: texPlasterYellow,
  texRoofTile: texRoofTile, texDoorWood: texDoorWood, texStraw: texStraw, texLegoPlate: texLegoPlate,
  texWeaponDecal: texWeaponDecal, texGrate: texGrate, texSandbag: texSandbag, texWoodBarrel: texWoodBarrel,
  bmWood: bmWood, bmAshlarTint: bmAshlarTint, bmIron: bmIron, bmLampGlow: bmLampGlow,
  bmTrunk: bmTrunk, bmLeaf: bmLeaf, bmSoil: bmSoil, bmCrop: bmCrop,
  props: props, climbZones: climbZones, ramps: ramps, ledgeRamps: ledgeRamps, rails: rails, ROOMS: ROOMS,
  worldRoot: worldRoot, worldMats: null, floor: null,
  WALL_H: 0, WALL_T: WALL_T, PH: 0, STEP: STEP, GX: 0, GZ: 0, GW: 0, GD: 0,
  bloom: 0, pi: 0
};

// harita yüklenirken değişen durumları kite taşı
function syncMapKit() {
  MAP_KIT.worldMats = worldMats;
  MAP_KIT.worldRoot = worldRoot;
  MAP_KIT.floor = floor;
  MAP_KIT.WALL_H = WALL_H; MAP_KIT.WALL_T = WALL_T;
  MAP_KIT.PH = PH; MAP_KIT.STEP = STEP;
  MAP_KIT.GX = GX; MAP_KIT.GZ = GZ; MAP_KIT.GW = GW; MAP_KIT.GD = GD;
}
