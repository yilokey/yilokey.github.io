/* BASIC-STRIKE · Harita motoru: temalar
   Gökyüzü, sis, güneş ve mini harita renkleri. Bir haritanın havasını buradan değiştirirsin. */
'use strict';

var THEMES = {
  sand: { skyTop: 0x4a80b2, skyMid: 0xd3d6cf, skyBot: 0xf0d8ac, fog: 0xead4a8, fogNear: 42, fogFar: 240,
    sunColor: 0xffd898, sunInt: 1.22, hemiSky: 0xc0d0ea, hemiGround: 0x9a7848, hemiInt: 0.64, dust: 0xe8dcbc, sun: [92, 100, 52],
    miniBg: '#20242b', miniFloor: '#c8b083', miniProp: '#463f36' },
  concrete: { skyTop: 0x5b7c9c, skyMid: 0xaebfcc, skyBot: 0xc9c3b6, fog: 0xb9b6ae, fogNear: 50, fogFar: 200,
    sunColor: 0xfff2dd, sunInt: 1.0, hemiSky: 0xc7d6e2, hemiGround: 0x6f6d66, hemiInt: 0.8, dust: 0xd8d4c8,
    miniBg: '#1d2024', miniFloor: '#7a7f84', miniProp: '#3a3d42' },
  lego: { skyTop: 0x3f7fd6, skyMid: 0x9dc9f0, skyBot: 0xeaf2fb, fog: 0xdbe9f7, fogNear: 70, fogFar: 260,
    sunColor: 0xffffff, sunInt: 1.15, hemiSky: 0xdceafb, hemiGround: 0x8c8f96, hemiInt: 0.9, dust: 0xf0f4f8,
    miniBg: '#252134', miniFloor: '#a9b3cf', miniProp: '#4b4660' },
  legofield: { skyTop: 0x4d87c7, skyMid: 0xa9cbe8, skyBot: 0xeaf0f6, fog: 0xdfe8f0, fogNear: 85, fogFar: 320,
    sunColor: 0xffffff, sunInt: 1.2, hemiSky: 0xdfeaf7, hemiGround: 0x8d9298, hemiInt: 0.95, dust: 0xf4f7fa,
    miniBg: '#1e2430', miniFloor: '#9aa6bb', miniProp: '#b08a2e' },
  village: { skyTop: 0x4f86b8, skyMid: 0xbcd2de, skyBot: 0xe8ddc6, fog: 0xd9d3c4, fogNear: 60, fogFar: 230,
    sunColor: 0xffe6bc, sunInt: 1.1, hemiSky: 0xc6d6e8, hemiGround: 0x8a7c60, hemiInt: 0.66, dust: 0xeee4ca, sun: [84, 96, 58],
    miniBg: '#1f2420', miniFloor: '#a59c86', miniProp: '#4b4a3c' },
  warehouse: { skyTop: 0x6f7c88, skyMid: 0xaeb8c0, skyBot: 0xd6d2c6, fog: 0xc4c6c0, fogNear: 34, fogFar: 170,
    sunColor: 0xfff2dc, sunInt: 0.62, hemiSky: 0xd3dcdc, hemiGround: 0x837a68, hemiInt: 0.6, dust: 0xe8e4da, sun: [16, 100, 24],      // ışık çatı bantlarından, neredeyse dik gelir
    miniBg: '#1a1d20', miniFloor: '#8f9498', miniProp: '#464c53' },
  kaldrix: { skyTop: 0x5c83a6, skyMid: 0xc4d0d6, skyBot: 0xeadcc4, fog: 0xdcd3c3, fogNear: 70, fogFar: 260,
    sunColor: 0xffe0b4, sunInt: 1.12, hemiSky: 0xc2d0e2, hemiGround: 0x86705c, hemiInt: 0.64, dust: 0xe6d3bc, sun: [76, 92, 60],
    miniBg: '#211d1b', miniFloor: '#a79f92', miniProp: '#5e4238' },
  snow: { skyTop: 0x587796, skyMid: 0xb7c6d4, skyBot: 0xe6d8cc, fog: 0xc3cfdb, fogNear: 70, fogFar: 420, snow: true,       // snow: kar yağar, sis bombası koyulaşır
    sunColor: 0xffdcb4, sunInt: 0.78, hemiSky: 0xbfd0e8, hemiGround: 0x8d99aa, hemiInt: 0.62, dust: 0xf4f7fa, sun: [78, 82, 60],
    miniBg: '#1c2229', miniFloor: '#aab4be', miniProp: '#4a4f55' }
};

function applyTheme(name) {
  var t = THEMES[name] || THEMES.sand;
  skyMat.uniforms.cTop.value.setHex(t.skyTop);
  skyMat.uniforms.cMid.value.setHex(t.skyMid);
  skyMat.uniforms.cBot.value.setHex(t.skyBot);
  scene.fog.color.setHex(t.fog); scene.fog.near = t.fogNear; scene.fog.far = t.fogFar;
  sun.color.setHex(t.sunColor); sun.intensity = t.sunInt;
  if (t.sun) sun.position.set(t.sun[0], t.sun[1], t.sun[2]); else sun.position.set(70, 110, 55);      // güneşin yönü; tema vermezse bu
  hemi.color.setHex(t.hemiSky); hemi.groundColor.setHex(t.hemiGround); hemi.intensity = t.hemiInt;
  dustPoints.material.color.setHex(t.dust);
}
