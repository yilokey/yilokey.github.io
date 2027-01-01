/* BASIC-STRIKE · Hazır dokular
   Yukarıdaki dosyalardaki dokuları bir kez üretip isimlendirir. Yeni bir harita dokusu eklersen buraya da yaz. */
'use strict';

var texWall = wallTexture(), texFloor = floorTexture(), texCrate = crateTexture(), texBarrel = barrelTexture();
var texFacade = facadeTexture(), texBlocks = blocksTexture(), texPlainPlaster = plainPlasterTexture(), texSandFloor = sandFloorTexture();
var texPaving = pavingTexture(), texPlanks = planksTexture(), texGrain = grainTexture(), texFrond = frondTexture(), texPatch = patchTexture(), texDirt = dirtTexture(), texVine = vineTexture(), texHalo = haloTexture();
var texConcrete = concreteTexture(), texAsphalt = asphaltTexture();
var texConcreteClean = concreteCleanTexture();
var texBrickRed = brickRedTexture(), texTileFloor = tileFloorTexture();
var texSnow = snowTexture();
var texBrickWhite = brickWhiteTexture(), texWarehouseFloor = warehouseFloorTexture();
var texMetalCrate = metalCrateTexture(), texHazard = hazardTexture(), texWeaponDecal = weaponDecalTexture();
var texLegoWall = legoWallTexture(), texLegoFloor = legoFloorTexture(), texLegoCrate = legoCrateTexture();
var texLegoPlate = legoPlateTexture(), texLegoGold = legoGoldTexture(), texWhiteBrickBig = whiteBrickBigTexture();
var texPlaster = plasterTexture(), texCobble = cobbleTexture(), texGrass = grassTexture();
var texAshlar = ashlarTexture(), texRoofTile = roofTileTexture(), texDoorWood = doorWoodTexture();
var texStreet = streetCobbleTexture(), texGrate = grateTexture(), texSandbag = sandbagTexture();
var texWoodBarrel = woodBarrelTexture(), texStraw = strawTexture(), texFoliage = foliageTexture();
var texPlasterYellow = plasterTintTexture('#dcb066', 'rgba(166,118,44,0.20)', 'rgba(246,228,174,0.26)');
var texPlasterOchre = plasterTintTexture('#cc9a65', 'rgba(146,92,44,0.22)', 'rgba(240,212,168,0.24)');
var texPlasterRust = plasterTintTexture('#b46c54', 'rgba(118,58,38,0.22)', 'rgba(226,176,142,0.22)');
var texPlasterGrey = plasterTintTexture('#b8b3a7', 'rgba(126,120,110,0.20)', 'rgba(228,223,212,0.26)');
