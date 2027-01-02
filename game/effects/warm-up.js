/* BASIC-STRIKE · Efekt hazırlığı
   Silahlar, bombalar ve patlamalar maç açılırken görünmeden bir kez çizilir.
   Böylece ilk bıçak çekişinde ya da ilk bombada oyun takılmaz. */
'use strict';

var warmPending = false;                 // startMatch açar, ilk maç karesi (loop.js) hazırlığı yapar

function warmEffects() {
  warmPending = false;
  var g = new THREE.Group(), shown = [], id, k;
  function show(o) { shown.push([o, o.visible]); o.visible = true; }
  function put(o) { o.position.set((g.children.length % 5) * 0.3 - 0.6, 0, -3); g.add(o); }
  for (id in weaponGroups) show(weaponGroups[id]);
  show(knifeViews[1 - viewKnife]);          // elinde olmayan öbür bıçak
  show(gadgetGroup); show(gadgetLeft); show(knifeTrail);
  for (k in gadgetGroup.userData.parts) {
    show(gadgetGroup.userData.parts[k].all);
    var M = nadeFlyModel(k), body = new THREE.Mesh(M.body.geo, M.body.mats);
    body.castShadow = true;
    put(body); put(new THREE.Mesh(M.lever.geo, M.lever.mats));
  }
  WEAPONS.forEach(function (w) {                       // askerin elindeki silah, ayrı şarjörü
    var M = heldModel(w.id);
    if (M.mag) { put(new THREE.Mesh(M.body.geo, M.body.mats)); put(new THREE.Mesh(M.mag.geo, M.mag.mats)); }
  });
  var hands = [['can', true], ['open', true], ['hook', true], ['hook', false]];      // şarjör değiştiren eller
  for (k = 0; k <= CLAW_STEPS; k++) hands.push([clawPose(k), false]);                 // karambiti parmakta çeviren el
  hands.forEach(function (h) {
    var hg = handGeometry(viewArmsLook, h[0], h[1]);
    put(new THREE.Mesh(hg, soldierMats(hg, viewArmsLook, 'rigid')));
  });
  [[smokeTex, false], [fireTex, false], [glowTex, true], [flashMat.map, true]].forEach(function (s) {
    put(new THREE.Sprite(new THREE.SpriteMaterial({ map: s[0], transparent: true, depthWrite: false, blending: s[1] ? THREE.AdditiveBlending : THREE.NormalBlending })));
  });
  caseMesh.forEach(function (m) { show(m); m.count = 1; });          // boş kovanlar
  show(tracerPool[0].line);               // mermi izi
  show(splashes[0].jet); show(splashes[0].ring); show(dropPts);      // suya sıkınca çıkan su
  put(new THREE.Mesh(knifeMarkGeo, decalMat));
  for (k in HOLES) HOLES[k].mats.forEach(function (m) { var h = new THREE.Mesh(HOLES[k].geo, m); h.receiveShadow = true; put(h); });
  put(new THREE.Mesh(knifeMarkGeo, new THREE.MeshBasicMaterial({ map: scorchTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  put(new THREE.Mesh(knifeMarkGeo, new THREE.MeshBasicMaterial({ map: smokeBaseTex, transparent: true, depthWrite: false })));       // sisin tabanı ve içindeki perde
  put(new THREE.Mesh(knifeMarkGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false })));
  camera.add(g);
  renderer.render(scene, camera);        // hemen ardından gelen ilk gerçek kare bunun üstüne çizilir
  camera.remove(g);
  for (k = 0; k < shown.length; k++) shown[k][0].visible = shown[k][1];
  caseDirty = true;                      // kovan sayısı bir sonraki karede yerine gelir
  g.children.forEach(function (o) { if (o.isSprite) o.material.dispose(); });
}
