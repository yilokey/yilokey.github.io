/* BASIC-STRIKE · Ayak altı gölgesi
   Gölge ayarı "Basit" iken askerlerin altına konan yuvarlak gölge (öbür ayarlarda gerçek gölge vardır). */
'use strict';

var feetShadows = [], feetGeo = new THREE.PlaneGeometry(1.25, 1.25), feetMap = (function () {
  var o = canvas2d(64, 64), g = o.g.createRadialGradient(32, 32, 3, 32, 32, 31);
  g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(0.5, 'rgba(0,0,0,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  o.g.fillStyle = g; o.g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(o.c);
})();
function feetShadowAt(n) {
  if (feetShadows[n]) return feetShadows[n];
  var m = new THREE.Mesh(feetGeo, new THREE.MeshBasicMaterial({ map: feetMap, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = -0.5;            // sisten önce çizilir: gölge dumanın içinden görünmez
  m.userData.noHit = true;
  scene.add(m);
  return (feetShadows[n] = m);
}
// her çizimden önce (loop.js)
function stepFeetShadows() {
  var n = 0, i, t, p, x, y, z, f, m;
  if (videoCfg.shadow === 'simple' && startedOnce) for (i = 0; i <= targets.length; i++) {
    t = targets[i] || fallen.body;                  // sonuncu: yerdeki kendi gövden (death-view.js)
    if (!t || !t.body.visible || !t.group.parent || !t.group.visible) continue;
    p = t.group.position; x = p.x; y = p.y; z = p.z;
    if (t.rag) { var r = t.rag.p; x = (r[0] + r[3]) / 2; z = (r[2] + r[5]) / 2; }      // yere düşenin kalçası
    f = nadeFloor(x, y + 0.3, z);
    m = feetShadowAt(n++);
    m.visible = true;
    m.position.set(x, (f || floorLift()) + 0.03, z);
    m.material.opacity = Math.max(0.25, 1 - Math.max(0, y - f) * 0.5);      // zıplayınca açılır
  }
  for (; n < feetShadows.length; n++) feetShadows[n].visible = false;
}
