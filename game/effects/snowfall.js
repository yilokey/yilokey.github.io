/* BASIC-STRIKE · Kar yağışı
   Teması karlı haritada kameranın çevresine ince kar yağdırır; çatı altına yağmaz. Ayarlardan kapatılır (snowFall). */
'use strict';

var SNOW_N = 1300, SNOW_W = 46, SNOW_H = 15;      // tane sayısı, yağdığı kutunun eni ve yüksekliği (m)
var snowSeed = new Float32Array(SNOW_N * 4), snowPos = new Float32Array(SNOW_N * 3), snowRoofs = null, snowRoofKey = '';
for (var sni = 0; sni < SNOW_N; sni++) {
  snowSeed[sni * 4] = Math.random() * SNOW_W; snowSeed[sni * 4 + 1] = Math.random() * SNOW_H;
  snowSeed[sni * 4 + 2] = Math.random() * SNOW_W; snowSeed[sni * 4 + 3] = 0.75 + Math.random() * 0.6;
}
var snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
var snowPoints = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xf4f8fc, size: 0.062, map: dustPoints.material.map, transparent: true, opacity: 0.85, depthWrite: false }));
snowPoints.frustumCulled = false; snowPoints.visible = false;
scene.add(snowPoints);

var snowT = 0;
function updateSnowfall(dt) {
  var on = !!(currentMap && THEMES[currentMap.theme] && THEMES[currentMap.theme].snow);
  dustPoints.visible = !on;
  snowPoints.visible = on && snowFall;
  if (!snowPoints.visible) return;
  var key = currentMapId + props.length;
  if (key !== snowRoofKey) { snowRoofKey = key; snowRoofs = props.filter(function (p) { return p.roof && p.x1 - p.x0 > 1 && p.z1 - p.z0 > 1; }); }
  snowT += dt;
  var cx = camera.position.x, cz = camera.position.z, n = snowRoofs.length, half = SNOW_W / 2;
  for (var i = 0; i < SNOW_N; i++) {
    var a = i * 4, v = snowSeed[a + 3], x = snowSeed[a] + snowT * 0.55 * v + Math.sin(snowT * 0.9 * v + i) * 0.35, z = snowSeed[a + 2] + snowT * 0.25 + Math.cos(snowT * 0.7 * v + i) * 0.3, y = snowSeed[a + 1] - snowT * 1.25 * v;
    // kutu kamerayla kayar ama taneler dünyada yerinde kalır
    x = cx - half + mod1(x - cx + half, SNOW_W); z = cz - half + mod1(z - cz + half, SNOW_W); y = mod1(y, SNOW_H);
    for (var k = 0; k < n; k++) { var r = snowRoofs[k]; if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && y < r.y1 + 0.4) { y = -40; break; } }
    snowPos[i * 3] = x; snowPos[i * 3 + 1] = y; snowPos[i * 3 + 2] = z;
  }
  snowGeo.attributes.position.needsUpdate = true;
}
function mod1(v, m) { v %= m; return v < 0 ? v + m : v; }
