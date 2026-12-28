/* BASIC-STRIKE · Mini harita
   Radar çizimi ve bulunduğun bölgenin adı. */
'use strict';

var mmScale = 2;
var mapCanvas = document.getElementById('minimap');
var mctx = mapCanvas.getContext('2d');
var mapBase = document.createElement('canvas');

function buildMinimap() {
  var t = THEMES[currentMap.theme] || THEMES.sand;
  mmScale = Math.min(150 / GW, 150 / GD);
  mapCanvas.width = Math.max(30, Math.round(GW * mmScale));
  mapCanvas.height = Math.max(30, Math.round(GD * mmScale));
  mapBase.width = mapCanvas.width; mapBase.height = mapCanvas.height;
  var bg = mapBase.getContext('2d'), mi, mj, i, p;
  bg.fillStyle = t.miniBg; bg.fillRect(0, 0, mapBase.width, mapBase.height);
  bg.fillStyle = t.miniFloor;
  for (mi = 0; mi < GW; mi++)
    for (mj = 0; mj < GD; mj++)
      if (walkable(GX + mi, GZ + mj))
        bg.fillRect(mi * mmScale, mj * mmScale, Math.ceil(mmScale), Math.ceil(mmScale));
  bg.fillStyle = t.miniProp;
  for (i = 0; i < props.length; i++) {
    p = props[i];
    if (p.roof) continue;                  // tavan ve kapı üstü: altından geçilir
    bg.fillRect((p.x0 - GX) * mmScale, (p.z0 - GZ) * mmScale,
      Math.max(1, (p.x1 - p.x0) * mmScale), Math.max(1, (p.z1 - p.z0) * mmScale));
  }
  bg.textAlign = 'center'; bg.textBaseline = 'middle';
  bg.font = 'bold ' + Math.max(8, Math.min(16, Math.round(10 * mmScale))) + 'px Arial, sans-serif';
  if (currentMap.miniLabels) {
    for (i = 0; i < currentMap.miniLabels.length; i++) {
      var lb = currentMap.miniLabels[i];
      bg.fillStyle = 'rgba(20,22,26,0.55)';
      var tw = bg.measureText(lb.t).width;
      bg.fillRect((lb.x - GX) * mmScale - tw / 2 - 2, (lb.z - GZ) * mmScale - 7, tw + 4, 14);
      bg.fillStyle = '#e8eef5';
      bg.fillText(lb.t, (lb.x - GX) * mmScale, (lb.z - GZ) * mmScale);
    }
  }
  // spawn renkleri
  var spb = currentMap.spawns.blue, spr = currentMap.spawns.red;
  bg.fillStyle = '#4a9eff';
  bg.beginPath(); bg.arc((spb.x - GX) * mmScale, (spb.z - GZ) * mmScale, Math.max(2.5, mmScale * 1.4), 0, 6.283); bg.fill();
  bg.fillStyle = '#ff5a4a';
  bg.beginPath(); bg.arc((spr.x - GX) * mmScale, (spr.z - GZ) * mmScale, Math.max(2.5, mmScale * 1.4), 0, 6.283); bg.fill();
}

// casual: kurma bölgeleri; bombanın yerini mavi hep görür, kırmızı kurulunca
function drawBombSites() {
  var k, s, on = bomb.st === 'planted';
  mctx.lineWidth = 1;
  for (k in currentMap.sites) {
    s = currentMap.sites[k];
    mctx.strokeStyle = on && bomb.site === k ? '#ff4a36' : 'rgba(255,196,84,0.75)';
    mctx.strokeRect((s.x - GX) * mmScale, (s.z - GZ) * mmScale, s.w * mmScale, s.d * mmScale);
  }
  if (!on && (player.team !== 'blue' || (bomb.st !== 'ground' && bomb.st !== 'carried'))) return;
  mctx.fillStyle = on && bomb.beepAt - bomb.left < 0.2 ? '#fff' : '#ff4a36';
  mctx.fillRect((bomb.x - GX) * mmScale - 2.5, (bomb.z - GZ) * mmScale - 2.5, 5, 5);
}

function currentArea() {
  var best = null, bestA = Infinity;
  for (var k = 0; k < ROOMS.length; k++) {
    var r = ROOMS[k];
    if (player.x >= r.x && player.x < r.x + r.w && player.z >= r.z && player.z < r.z + r.d) {
      var a = r.w * r.d;
      if (a < bestA) { bestA = a; best = r; }
    }
  }
  if (best) return best.name;
  if (currentMap) return currentMap.name;
  return 'Dust II Flat';
}

function drawMinimap() {
  mctx.drawImage(mapBase, 0, 0);
  if (bombOn()) drawBombSites();
  for (var d = 0; d < targets.length; d++) {
    var nt = targets[d];
    if (nt.state !== 'alive' || nt.team !== player.team) continue;
    mctx.fillStyle = nt.team === 'blue' ? '#4a9eff' : '#ff5a4a';
    mctx.beginPath();
    mctx.arc((nt.group.position.x - GX) * mmScale, (nt.group.position.z - GZ) * mmScale, 2.2, 0, Math.PI * 2);
    mctx.fill();
  }
  var px = (player.x - GX) * mmScale, py = (player.z - GZ) * mmScale;
  mctx.save();
  mctx.translate(px, py);
  mctx.rotate(-player.yaw);
  mctx.fillStyle = player.team === 'blue' ? '#9fd1ff' : '#ff9a8e';
  mctx.strokeStyle = 'rgba(10,12,14,0.8)';
  mctx.lineWidth = 1;
  mctx.beginPath();
  mctx.moveTo(0, -6); mctx.lineTo(4.5, 5); mctx.lineTo(-4.5, 5);
  mctx.closePath(); mctx.fill(); mctx.stroke();
  mctx.restore();
}
