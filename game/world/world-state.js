/* BASIC-STRIKE · Harita motoru: durum
   Yüklü haritanın odaları, engelleri, rampaları ve ızgarası.
   Koordinatlar metre. Kuzey = -Z, Güney = +Z. Bomba haritalarında kırmızı (saldıran) güneyde, mavi kuzeyde doğar. */
'use strict';

var WALL_H = 4.6, WALL_T = 0.45, STEP = 0.55;
var ROOMS = [], props = [], climbZones = [], ramps = [], ledgeRamps = [], rails = [], grid = null;
var GX = -60, GZ = -60, GW = 120, GD = 120;
var wallMesh = null, floor = null;
var worldRoot = new THREE.Group(); scene.add(worldRoot);
var worldMats = {}, buildTheme = 'sand';
var currentMap = null, currentMapId = 'dust2_flat';
var mapSpawns = { blue: [], red: [] };
