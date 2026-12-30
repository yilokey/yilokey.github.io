/* BASIC-STRIKE · Mini harita
   Harita seninle kayar, önün daha geniş görünür; harita sabittir, okun döner (ayarlardan baktığın yöne döndürülebilir: radarTurn). Üstünde yazı yoktur; doğuş bölgeleri
   takım renginde hafif boyalıdır, bomba bölgelerinin harfi görünür.
   Takım arkadaşları baktıkları yönle görünür, uzaktakiler kenara yapışır. Rakip yalnız sen ya da bir arkadaşın onu
   görüyorken görünür, gözden kaybolunca son görüldüğü yerde solar. İzleyici herkesi görür.
   Haritanın resmi yüklenirken bir kez çizilir (buildMinimap), her karede yalnız kaydırılıp döndürülür. */
'use strict';

var RADAR = 176;                   // ekrandaki kenarı (piksel)
var RADAR_STEP = 1000 / 60;        // en çok bu kadar ms'de bir çizilir: 400 FPS'te boşuna yormasın
var RADAR_BLUE = '#58a9ff', RADAR_RED = '#ff6a58', RADAR_BOMB = '#ffb23e';
var mapCanvas = document.getElementById('minimap');
var mctx = mapCanvas.getContext('2d');
var mapBase = document.createElement('canvas');
var radarAt = 0, radarDpr = 0;
var radar = { x: 0, z: 0, k: 1, turn: 0, sin: 0, cos: 1, cy: RADAR / 2 };      // o karede: yerin, ölçek (piksel/metre), dönüş, okunun yüksekliği

// ---------- haritanın resmi ----------
function buildMinimap() {
  var t = THEMES[currentMap.theme] || THEMES.sand, k = Math.min(8, 2000 / Math.max(GW, GD)), g, i, j, p, list;
  mapBase.width = Math.ceil(GW * k); mapBase.height = Math.ceil(GD * k);
  g = mapBase.getContext('2d');
  g.setTransform(k, 0, 0, k, -GX * k, -GZ * k);        // bundan sonra her şey metreyle çizilir
  g.fillStyle = t.miniFloor;
  if (mapLine) { g.beginPath(); mapLine.forEach(function (q) { g.lineTo(q[0], q[1]); }); g.closePath(); g.fill(); g.save(); g.clip(); }
  else for (i = 0; i < GW; i++)
    for (j = 0; j < GD; j++)
      if (walkable(GX + i, GZ + j)) g.fillRect(GX + i - 0.02, GZ + j - 0.02, 1.04, 1.04);
  // eşyalar: üstüne çıkılan alçaklar açık, siper olan yüksekler koyu; tavan ve kapı üstü çizilmez, altından geçilir
  list = props.filter(function (b) { return !b.roof && b.y0 < 1.7 && b.y1 > 0.12; });
  list.sort(function (a, b) { return a.y1 - b.y1; });
  for (i = 0; i < list.length; i++) {
    p = list[i];
    g.globalAlpha = p.y1 < 0.6 ? 0.25 : p.y1 < 1.45 ? 0.6 : 1;
    g.fillStyle = t.miniProp;
    if (p.ob) { g.save(); g.translate(p.ob.x, p.ob.z); g.rotate(-p.ob.rot); g.fillRect(-p.ob.hx, -p.ob.hz, p.ob.hx * 2, p.ob.hz * 2); g.restore(); }
    else g.fillRect(p.x0, p.z0, p.x1 - p.x0, p.z1 - p.z0);
  }
  if (mapLine) g.restore();
  g.globalAlpha = 1;
  // duvar kenarı
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 0.3; g.lineCap = 'square';
  g.beginPath();
  if (mapLine) { mapLine.forEach(function (q) { g.lineTo(q[0], q[1]); }); g.closePath(); }
  else for (i = 0; i < GW; i++)
    for (j = 0; j < GD; j++) {
      var x = GX + i, z = GZ + j;
      if (!walkable(x, z)) continue;
      if (!walkable(x - 1, z)) { g.moveTo(x, z); g.lineTo(x, z + 1); }
      if (!walkable(x + 1, z)) { g.moveTo(x + 1, z); g.lineTo(x + 1, z + 1); }
      if (!walkable(x, z - 1)) { g.moveTo(x, z); g.lineTo(x + 1, z); }
      if (!walkable(x, z + 1)) { g.moveTo(x, z + 1); g.lineTo(x + 1, z + 1); }
    }
  g.stroke();
  radarSeen = {}; radarDead = []; radarAt = 0;
}

// ---------- görülen rakipler ----------
var radarSeen = {};                // asker → { x, z, at } son görüldüğü yer ve an
var radarDead = [];                // düşenlerin yeri: { x, z, team, at }
var radarTurnNo = 0;               // sıradaki bakan-bakılan çifti
var RADAR_LOOKS = 3;               // çizim başına bakış denemesi: kalabalık maçta da hafif kalır
var RADAR_FOV = 0.55, RADAR_FAR = 60;      // görüş açısının yarısı (kosinüs) ve uzaklığı (m)
var RADAR_FRESH = 350, RADAR_FADE = 1600;  // görüldükten sonra canlı izlenme ve silinme süresi (ms)

function radarMate(t) { return watching || t.team === player.team; }
function radarKey(t) { return t.isRemote ? 'p' + t.netId : 'b' + t.id; }
function radarSees(g, yaw, t) {
  var e = t.group.position, dx = e.x - g.x, dz = e.z - g.z, d = Math.sqrt(dx * dx + dz * dz);
  if (d > RADAR_FAR || (d > 2 && (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / d < RADAR_FOV)) return false;
  return botLosClear({ group: { position: g } }, e.x, (e.y || 0) + 1.3, e.z);
}
function radarLook(now) {
  var eyes = [], foes = [], i, n, a, b;
  if (watching) return;
  if (player.hp > 0) eyes.push({ g: player, yaw: player.yaw });
  for (i = 0; i < targets.length; i++) {
    if (targets[i].state !== 'alive') continue;
    if (targets[i].team === player.team) eyes.push({ g: targets[i].group.position, yaw: targets[i].group.rotation.y });
    else foes.push(targets[i]);
  }
  n = eyes.length * foes.length;
  for (i = 0; i < Math.min(n, RADAR_LOOKS); i++) {
    radarTurnNo = (radarTurnNo + 1) % n;
    a = eyes[Math.floor(radarTurnNo / foes.length)]; b = foes[radarTurnNo % foes.length];
    if (radarSees(a.g, a.yaw, b)) radarSeen[radarKey(b)] = { x: b.group.position.x, z: b.group.position.z, at: now };
  }
}

// ---------- çizim ----------
function radarPoint(x, z) {
  var dx = (x - radar.x) * radar.k, dz = (z - radar.z) * radar.k;
  return { x: RADAR / 2 + dx * radar.cos - dz * radar.sin, y: radar.cy + dx * radar.sin + dz * radar.cos };
}
// kutunun dışında kalan işaret kenara yapışır; out: dışarıda mı
function radarClamp(p, pad) {
  var cx = RADAR / 2, dx = p.x - cx, dy = p.y - radar.cy, f = Math.min(1, (cx - pad) / Math.max(0.01, Math.abs(dx)),
    (dy < 0 ? radar.cy - pad : RADAR - radar.cy - pad) / Math.max(0.01, Math.abs(dy)));
  return { x: cx + dx * f, y: radar.cy + dy * f, out: f < 1 };
}
// yön gösteren damla: yuvarlak gövde, baktığı yöne sivri uç
function radarArrow(x, y, turn, r, fill) {
  mctx.save();
  mctx.translate(x, y); mctx.rotate(turn);
  mctx.beginPath();
  mctx.arc(0, 0, r, -Math.PI * 0.2, Math.PI * 1.2);
  mctx.lineTo(0, -r * 2.05);
  mctx.closePath();
  mctx.fillStyle = fill; mctx.strokeStyle = 'rgba(6,8,11,0.9)'; mctx.lineWidth = 1.5;
  mctx.stroke(); mctx.fill();
  mctx.restore();
}
function radarCross(x, y, r, color) {
  mctx.strokeStyle = color; mctx.lineWidth = 2;
  mctx.beginPath();
  mctx.moveTo(x - r, y - r); mctx.lineTo(x + r, y + r); mctx.moveTo(x + r, y - r); mctx.lineTo(x - r, y + r);
  mctx.stroke();
}
function radarSpawns() {
  ['blue', 'red'].forEach(function (team) {
    var s = mapSpawns[team], x = 0, z = 0, r = 0, i;
    if (!s || !s.length) return;
    for (i = 0; i < s.length; i++) { x += s[i].x / s.length; z += s[i].z / s.length; }
    for (i = 0; i < s.length; i++) r = Math.max(r, Math.sqrt((s[i].x - x) * (s[i].x - x) + (s[i].z - z) * (s[i].z - z)));
    var c = radarPoint(x, z), R = (Math.min(r, 9) + 3) * radar.k, g = mctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, R);
    g.addColorStop(0, team === 'blue' ? 'rgba(40,130,255,0.5)' : 'rgba(255,60,40,0.5)');
    g.addColorStop(1, team === 'blue' ? 'rgba(40,130,255,0)' : 'rgba(255,60,40,0)');
    mctx.fillStyle = g;
    mctx.fillRect(c.x - R, c.y - R, R * 2, R * 2);
  });
}
function radarSites() {
  var k, s, c, on = bomb.st === 'planted';
  mctx.textAlign = 'center'; mctx.textBaseline = 'middle'; mctx.font = '700 13px Arial, sans-serif';
  for (k in currentMap.sites) {
    s = currentMap.sites[k];
    var hot = on && bomb.site === k;
    mctx.beginPath();
    [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(function (q, i) {
      var p = radarPoint(s.x + s.w * q[0], s.z + s.d * q[1]);
      if (i) mctx.lineTo(p.x, p.y); else mctx.moveTo(p.x, p.y);
    });
    mctx.closePath();
    mctx.fillStyle = hot ? 'rgba(255,60,40,0.35)' : 'rgba(255,190,70,0.22)'; mctx.fill();
    mctx.strokeStyle = hot ? '#ff4a36' : 'rgba(255,196,84,0.9)'; mctx.lineWidth = 1.2; mctx.stroke();
    c = radarPoint(s.x + s.w / 2, s.z + s.d / 2); c = radarClamp(c, 10);
    mctx.fillStyle = 'rgba(12,14,18,0.82)';
    mctx.beginPath(); mctx.arc(c.x, c.y, 8, 0, 6.283); mctx.fill();
    mctx.fillStyle = hot ? '#ff7a68' : '#ffd27a';
    mctx.fillText(k, c.x, c.y + 0.5);
  }
}
function radarBomb() {
  var on = bomb.st === 'planted', p, blink;
  if (!on && !(bomb.st === 'ground' && (watching || player.team === 'blue'))) return;
  p = radarClamp(radarPoint(bomb.x, bomb.z), 8);
  blink = on && bomb.beepAt - bomb.left < 0.2;
  if (blink) { mctx.strokeStyle = 'rgba(255,74,54,0.9)'; mctx.lineWidth = 2; mctx.beginPath(); mctx.arc(p.x, p.y, 9, 0, 6.283); mctx.stroke(); }
  mctx.fillStyle = blink ? '#fff' : on ? '#ff4a36' : RADAR_BOMB; mctx.strokeStyle = 'rgba(6,8,11,0.9)'; mctx.lineWidth = 1.5;
  mctx.beginPath(); mctx.rect(p.x - 4.5, p.y - 3.5, 9, 7); mctx.stroke(); mctx.fill();
}
function radarUnits(now) {
  var i, t, g, p, s, key, showCarrier = bomb.st === 'carried' && (watching || player.team === 'blue'), left, me = specTarget();
  for (i = radarDead.length - 1; i >= 0; i--) {
    s = radarDead[i]; left = 1 - (now - s.at) / 6000;
    if (left <= 0) { radarDead.splice(i, 1); continue; }
    p = radarPoint(s.x, s.z);
    mctx.globalAlpha = Math.min(1, left * 2);
    radarCross(p.x, p.y, 3.2, s.team === 'blue' ? RADAR_BLUE : RADAR_RED);
  }
  mctx.globalAlpha = 1;
  for (i = 0; i < targets.length; i++) {
    t = targets[i]; g = t.group.position; key = radarKey(t);
    var up = t.state === 'alive', mate = radarMate(t), color = t.team === 'blue' ? RADAR_BLUE : RADAR_RED;
    if (t.radarUp && t.state === 'falling' && (mate || (radarSeen[key] && now - radarSeen[key].at < RADAR_FADE))) radarDead.push({ x: g.x, z: g.z, team: t.team, at: now });
    t.radarUp = up;
    if (!up) { delete radarSeen[key]; continue; }
    if (mate) {
      if (t === me) continue;                          // izlenen kişi ortadaki oktur
      p = radarClamp(radarPoint(g.x, g.z), 6);
      mctx.globalAlpha = p.out ? 0.6 : 1;
      if (showCarrier && bomb.by === (t.isRemote ? 'p:' + t.netId : botKey(t))) {
        mctx.strokeStyle = RADAR_BOMB; mctx.lineWidth = 2;
        mctx.beginPath(); mctx.arc(p.x, p.y, 7.5, 0, 6.283); mctx.stroke();
      }
      radarArrow(p.x, p.y, radar.turn - t.group.rotation.y, p.out ? 3.2 : 4, color);
      mctx.globalAlpha = 1;
      continue;
    }
    s = radarSeen[key];
    if (!s) continue;
    if (now - s.at < RADAR_FRESH) { s.x = g.x; s.z = g.z; }
    else if (now - s.at > RADAR_FADE) { delete radarSeen[key]; continue; }
    p = radarClamp(radarPoint(s.x, s.z), 6);
    mctx.globalAlpha = now - s.at < RADAR_FRESH ? 1 : 1 - (now - s.at - RADAR_FRESH) / (RADAR_FADE - RADAR_FRESH);
    mctx.save();                                       // rakip: eşkenar dörtgen, yönü belli değil
    mctx.translate(p.x, p.y); mctx.rotate(Math.PI / 4);
    mctx.fillStyle = color; mctx.strokeStyle = '#fff'; mctx.lineWidth = 1.4;
    mctx.beginPath(); mctx.rect(-3.6, -3.6, 7.2, 7.2); mctx.stroke(); mctx.fill();
    mctx.restore();
    mctx.globalAlpha = 1;
  }
}
function radarSmokes() {
  for (var i = 0; i < smokes.length; i++) {
    var s = smokes[i], p = radarPoint(s.x, s.z), a = Math.min(1, s.age / 1.2, Math.max(0, (s.dur - s.age) / 2));
    mctx.fillStyle = 'rgba(186,191,198,' + (0.62 * a).toFixed(3) + ')';
    mctx.beginPath(); mctx.arc(p.x, p.y, SMOKE_R * radar.k, 0, 6.283); mctx.fill();
  }
}
// görüş açın: hafif aydınlık koni
function radarCone(turn) {
  var g = mctx.createRadialGradient(0, 0, 4, 0, 0, 62);
  g.addColorStop(0, 'rgba(255,255,255,0.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  mctx.save();
  mctx.translate(RADAR / 2, radar.cy); mctx.rotate(turn);
  mctx.fillStyle = g;
  mctx.beginPath(); mctx.moveTo(0, 0); mctx.arc(0, 0, 62, -Math.PI / 2 - 0.7, -Math.PI / 2 + 0.7); mctx.closePath(); mctx.fill();
  mctx.restore();
}
function drawMinimap() {
  var now = performance.now(), dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1)), turn, me;
  if (!currentMap || !startedOnce || now - radarAt < RADAR_STEP - 1) return;
  radarAt = now;
  if (dpr !== radarDpr) { radarDpr = dpr; mapCanvas.width = mapCanvas.height = Math.round(RADAR * dpr); }
  radarLook(now);
  radar.x = player.x; radar.z = player.z;              // izlerken izlenenin yeri
  radar.k = RADAR / (2 * Math.max(17, Math.min(34, Math.max(GW, GD) * 0.36)));      // küçük haritada yakın, büyükte geniş
  radar.turn = radarTurn ? player.yaw : 0;
  radar.cy = RADAR * (radarTurn ? 0.62 : 0.5);
  radar.sin = Math.sin(radar.turn); radar.cos = Math.cos(radar.turn);
  mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  mctx.clearRect(0, 0, RADAR, RADAR);
  mctx.save();
  mctx.translate(RADAR / 2, radar.cy); mctx.rotate(radar.turn); mctx.scale(radar.k, radar.k); mctx.translate(-radar.x, -radar.z);
  mctx.globalAlpha = 0.82;
  mctx.drawImage(mapBase, GX, GZ, GW, GD);
  mctx.restore();
  radarSpawns();
  if (bombOn()) radarSites();
  radarSmokes();
  turn = radar.turn - player.yaw;
  radarCone(turn);
  radarUnits(now);
  if (bombOn()) radarBomb();
  me = specTarget();
  radarArrow(RADAR / 2, radar.cy, turn, 5, player.hp > 0 || !me ? '#fff' : me.team === 'blue' ? '#bfe0ff' : '#ffc7bf');
}

// ---------- bölge adı ----------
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
