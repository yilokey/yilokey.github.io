/* BASIC-STRIKE · Mermi isabet testi
   Merminin çarpabileceği nesnelerin listesi ve ışın yardımcıları. */
'use strict';

function rebuildHittables() {
  hittables = [];
  if (wallMesh) hittables.push(wallMesh);
  if (floor) hittables.push(floor);
  scene.traverse(function (o) {
    if (!o.isMesh) return;
    if (o === wallMesh || o === floor || o === sky) return;
    if (o.userData.noHit) return;
    if (o.userData.part === 'nohit') return;
    for (var hp = o; hp; hp = hp.parent) if (hp === camera) return;   // birinci şahıs viewmodel hiçbir ışına takılmasın
    hittables.push(o);
  });
}

// ölü gövdeler mermiyi durdurmaz, tepki vermez: ilk "sağlam" (duvar/zemin/canlı) isabeti bul
function firstSolidHit(hits) {
  for (var i = 0; i < hits.length; i++) {
    var o = hits[i].object;
    if (o && o.__tgt && o.__tgt.state !== 'alive') continue;
    return hits[i];
  }
  return null;
}

var hittables = [];
var raycaster = new THREE.Raycaster();
