/* BASIC-STRIKE · Menü sahnesi
   Lobide menünün arkasındaki canlı görüntü: asker seçili haritada tüfeğiyle durur, harita onun
   etrafında yavaşça döner. Envanter açıkken elinde seçilen bıçak vardır.
   "Sabit arka plan" ayarı açıkken 3B çizilmez, haritanın resmi görünür. */
'use strict';

var MENU_DIST = 4.1;        // kameranın askere uzaklığı (m)
var MENU_EYE = 1.0;         // kameranın yerden yüksekliği (m)
var MENU_FOV = 40;
var MENU_TALL = 1.87;       // askerin ekranda kapladığı boy (m)
var MENU_TURN = 0.06;       // dönüş hızı (radyan / sn)
var MENU_ANGLES = 24;       // yer aranırken denenen kamera yönü sayısı
var MENU_SWING = 7;         // tam tur atılamayan yerde salınımın genişliği (yön sayısı)

var menuSceneOn = false;
var menuSoldier = null, menuSpot = null, menuSpotMap = null;
var menuBodyOpen = null, menuDrawnMap = null;
var menuPhase = 0, menuFade = 1, menuShiftX = 0, menuShiftY = 0, menuDist = MENU_DIST, menuFov = MENU_FOV, menuGunTurn = 0;
var menuFadeEl = document.getElementById('menuFade');
var menuStillEl = document.getElementById('menuStill');
var menuCalm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

// --- askerin duracağı yer: çevresi en açık olan bot yolu noktası ---
function menuCamClear(x, z, ang) {
  for (var d = 1.2; d <= MENU_DIST + 0.01; d += (MENU_DIST - 1.2) / 3) {
    var cx = x + Math.sin(ang) * d, cz = z + Math.cos(ang) * d;
    if (!openAt(cx, cz) || !npcClear(cx, cz, 0.45)) return false;
  }
  return true;
}
function menuViewDepth(x, z, ang) {      // askerin arkasında kaç metre açıklık var
  for (var d = 1; d < 30; d++) {
    var cx = x - Math.sin(ang) * d, cz = z - Math.cos(ang) * d;
    if (!openAt(cx, cz) || !npcClear(cx, cz, 0.3)) return d;
  }
  return 30;
}
function rateMenuSpot(x, z) {
  if (!openAt(x, z) || !npcClear(x, z, 0.6)) return null;
  var N = MENU_ANGLES, step = Math.PI * 2 / N, ok = [], depth = [], a, i, all = 0, sum = 0, best = null;
  for (a = 0; a < N; a++) {
    ok.push(menuCamClear(x, z, a * step));
    depth.push(ok[a] ? menuViewDepth(x, z, a * step) : 0);
    if (ok[a]) all++;
    sum += depth[a];
  }
  // çevresi tamamen açıksa kamera tam tur atar
  if (all === N) return { x: x, z: z, full: true, mid: 0, half: 0, score: sum / N + 10 };
  // değilse manzarası en açık yöne bakıp sağa sola salınır
  for (var len = MENU_SWING; len >= 3 && !best; len -= 2) {
    for (a = 0; a < N; a++) {
      var d = 0;
      for (i = 0; i < len && ok[(a + i) % N]; i++) d += depth[(a + i) % N];
      if (i === len && (!best || d / len > best.score))
        best = { x: x, z: z, full: false, mid: (a + (len - 1) / 2) * step, half: (len - 1) / 2 * step, score: d / len - (MENU_SWING - len) };
    }
  }
  return best;
}
function findMenuSpot() {
  var pts = [], best = null, i, j;
  var routes = currentMap.routes || {};
  for (var team in routes)
    for (i = 0; i < routes[team].length; i++)
      for (j = 0; j < routes[team][i].length; j++) pts.push(routes[team][i][j]);
  pts.push([currentMap.spawns.blue.x, currentMap.spawns.blue.z]);
  pts.push([currentMap.spawns.red.x, currentMap.spawns.red.z]);
  if (currentMap.menu) pts = [currentMap.menu];      // haritada elle yazılmışsa o kullanılır
  for (i = 0; i < pts.length; i++) {
    var r = rateMenuSpot(pts[i][0], pts[i][1]);
    if (r && (!best || r.score > best.score)) best = r;
  }
  return best || { x: pts[0][0], z: pts[0][1], full: false, mid: currentMap.spawns.blue.yaw || 0, half: 0 };
}

// --- asker ---
var menuShadow = (function () {
  var c = document.createElement('canvas'); c.width = c.height = 64;
  var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31);
  g.addColorStop(0, 'rgba(0,0,0,0.62)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  var m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 2;
  m.userData.noHit = true;
  return m;
})();
function buildMenuSoldier(team) {
  // bot modeli kullanılır ama bot listesine girmez, ad ve numara sırasını da bozmaz
  var idSeq = botIdSeq, nameSeq = botNameSeq;
  var t = makeNPC([[0, 0], [0, -1]], 0, team);
  targets.splice(targets.indexOf(t), 1);
  botIdSeq = idSeq; botNameSeq = nameSeq;
  scene.remove(t.flash);
  t.group.remove(t.bar.sprite);
  // maç başlarken mermi ışınlarının listesine girmesin
  t.group.traverse(function (o) { if (o.isMesh) o.userData.noHit = true; });
  return t;
}
function removeMenuSoldier() {
  if (!menuSoldier) return;
  disposeSoldier(menuSoldier);
  menuSoldier = null;
}
function menuSoldierWeapon(team) {
  if (invShow.knife) return 'knife';
  return WEAPONS[recommendedLoadout(team).rifle].id;      // o takımın bu haritadaki tüfeği
}

/* duruşlar: silah göğüs önünde çapraz (tüfek), iki elle aşağıda (tabanca).
   body: gövdenin kameraya göre dönüklüğü, g: silahın göğse göre yeri, r: silahın dönüşü (sağ/sol, yukarı/aşağı, yatış) */
var MENU_POSE = {
  long:   { body: 0.42, g: [0.085, -0.225, -0.300], r: [0.72, -0.34, 0.16] },
  pistol: { body: 0.42, g: [0.020, -0.360, -0.330], r: [0.22, -0.95, 0.00] },
  knife:  { body: 0.42, g: [0.150, -0.130, -0.360], r: [0.75, 0.95, 0.10] },
  claw:   { body: 0.42, g: [0.060, -0.110, -0.380], r: [1.15, -0.10, 3.00] }      // ters tutuş
};
function poseMenuSoldier(dt, now, ang) {
  var t = menuSoldier, p = MENU_POSE[t.hold.claw ? 'claw' : t.hold.cls] || MENU_POSE.long, lift = floorLift();
  var breath = menuCalm ? 0 : Math.sin(now * 1.5), look = menuCalm ? 0 : Math.sin(now * 0.37) * 0.10;
  if (t.switchT < 1) t.switchT = Math.min(1, t.switchT + dt / 0.4);
  var sw = smooth01(1 - t.switchT), i;
  t.group.position.set(menuSpot.x, 0, menuSpot.z);
  t.group.rotation.y = ang + Math.PI + p.body;
  // ağırlık sağ bacakta, sol diz gevşek
  t.bones[BN.hips].position.set(0.022, 0.950 + breath * 0.002 + lift, 0);
  boneTo(t, BN.hips, eulerQ(_pQ, -0.10, 0.01, 0.045));
  boneTo(t, BN.spine, eulerQ(_pQ, -0.06, -0.02, -0.005));
  boneTo(t, BN.chest, eulerQ(_pQ, -0.04, -0.03 + breath * 0.008, -0.025));
  boneTo(t, BN.neck, eulerQ(_pQ, -p.body * 0.35, -0.12, -0.01));
  boneTo(t, BN.head, eulerQ(_pQ, -p.body * 0.75 + look, -0.03, 0));
  // bölüm açıkken yer dar: namluyu biraz öne çevir ki silah ekrandan taşmasın
  menuGunTurn += ((selectedMenuTab === 'play' ? 0 : -0.3) - menuGunTurn) * Math.min(1, dt * 5);
  _pV.set(0, 0.20, 0).applyQuaternion(_mq[BN.chest]).add(_mp[BN.chest]);
  t.gunG.position.set(_pV.x + p.g[0], _pV.y + p.g[1] + breath * 0.004 - sw * 0.16, _pV.z + p.g[2]);
  eulerQ(t.gunG.quaternion, p.r[0] + (t.hold.cls === 'long' ? menuGunTurn : 0), p.r[1] - sw * 0.5, p.r[2]);
  poseArms(t, _poseP, t.hold, now, 0, 0, 0, 0);
  for (i = 0; i < 2; i++) {
    var sx = i ? 1 : -1, TH = i ? BN.thighR : BN.thighL, fy = i ? -0.22 : 0.30;
    _pS.copy(t.bones[TH].position).applyQuaternion(_mq[BN.hips]).add(_mp[BN.hips]);
    _pT.set(sx * (i ? 0.105 : 0.165), ANKLE_H + lift, i ? 0.045 : -0.085);
    _pW.set(-Math.sin(fy), 0.05, -Math.cos(fy));
    solveJoint(_pS, _pT, LEG_THIGH, LEG_SHIN, _pW, _pEl);
    limbTo(t, TH, _pS.clone(), _pEl, _pT, -1, _pW.set(Math.cos(fy), 0, -Math.sin(fy)));
    boneTo(t, TH + 2, eulerQ(_pQ, fy, 0, 0));
  }
}

// --- sahneye giriş / çıkış ---
function menuVisible() { return overlayEl.style.display === 'flex'; }
// menü ekranı tamamen örttüğünde oyun dünyasını çizmeye gerek yok
function menuCoversWorld() {
  if (!menuVisible() || !(menuStill || overlayMode === 'end')) return false;
  if (menuDrawnMap === currentMap) return true;
  menuDrawnMap = currentMap;       // yeni harita bir kez çizilsin ki maç başlarken takılma olmasın
  return false;
}

function leaveMenuScene() {
  menuSceneOn = false;
  removeMenuSoldier();
  scene.remove(menuShadow);
  menuSpotMap = null;
  camera.visible = true;
  camera.clearViewOffset();
  if (!scoped) camera.fov = baseFov;
  camera.updateProjectionMatrix();
}
// askere kalan boşluğun sağ kenarı: odadayken bölümlerde lobi sohbetine kadar
function menuFreeRight() {
  var r = selectedMenuTab === 'play' ? null : lobbyChatEl.getBoundingClientRect();
  return r && r.width ? r.left : window.innerWidth;
}
// askerin ekranda duracağı yatay yer: açık panelin sağında kalan boşluğun ortası
function menuFreeCenter(right) {
  var left = 0;
  var el = document.querySelector(selectedMenuTab === 'play' ? '.rail' : '.tabpane.active');
  if (el) left = el.getBoundingClientRect().right;
  if (right - left < 220) left = 0;                  // dar ekran: boş yer yok, ortada dursun
  return (left + right) / 2;
}
// OYNA'da asker haritaların arkasında kalmasın: ayaklarının basacağı ekran yüksekliği; gerekmiyorsa 0
function menuFloorLine(h) {
  var el = selectedMenuTab === 'play' && window.innerWidth > 820 ? document.querySelector('.maps') : null, r = el && el.getBoundingClientRect();
  return r && r.height && r.top > h * 0.4 ? r.top - h * 0.012 : 0;
}
function updateMenuScene(dt) {
  if (menuVisible() !== menuBodyOpen) {
    menuBodyOpen = !menuBodyOpen;
    document.body.classList.toggle('menu-open', menuBodyOpen);   // oyun içi göstergeleri gizler
  }
  var on = !menuStill && !startedOnce && overlayMode === 'lobby' && menuVisible() && !!currentMap;
  if (!on) { if (menuSceneOn) leaveMenuScene(); return; }
  if (!menuSceneOn) { menuSceneOn = true; menuFade = 1; menuShiftX = 0; }
  if (menuSpotMap !== currentMap) {
    menuSpotMap = currentMap;
    menuSpot = findMenuSpot();
    menuPhase = 0;
    menuFade = 1;
    menuShadow.position.set(menuSpot.x, floorLift() + 0.03, menuSpot.z);      // ayakkabının üstüne binmesin
    scene.add(menuShadow);
  }
  if (selectedMenuTab !== 'inventory') { invShow.team = ''; invShow.knife = false; }
  var team = invShow.team || matchTeam, id = menuSoldierWeapon(team);       // envanterde öbür takımın ajanına da bakılır
  if (!menuSoldier) menuSoldier = buildMenuSoldier(team);
  setAvatarTeam(menuSoldier, team);
  setAvatarAgent(menuSoldier, agentCode());
  setAvatarKnife(menuSoldier, knifeLook);
  if (menuSoldier.curGunId !== id) setAvatarWeapon(menuSoldier, id, true);

  if (!menuCalm) menuPhase += dt * MENU_TURN;
  var ang = menuSpot.full ? menuSpot.mid + menuPhase
    : menuSpot.mid + Math.sin(menuPhase / Math.max(0.35, menuSpot.half)) * menuSpot.half;
  poseMenuSoldier(dt, performance.now() / 1000, ang);

  // bölüm açıkken asker sağdaki boşluğa kayar; bıçak seçerken kamera yaklaşır ve bıçağı ortalar
  var ease = Math.min(1, dt * 5), w = window.innerWidth, h = window.innerHeight;
  var gun = invShow.knife, awp = id === 'sniper';                    // AWP uzun: daha çok yer ister
  var wantDist = gun ? 2.5 : MENU_DIST;
  var pxPerM = h / (2 * wantDist * Math.tan(MENU_FOV * Math.PI / 360));
  var right = menuFreeRight(), mid = menuFreeCenter(right), side = Math.max(0, Math.min(awp ? 0.36 : 0.3, (right - mid) / pxPerM - 0.49));      // namluya yer açar, dirsek panelin arkasında kalmaz
  var wantX = w / 2 - mid + (selectedMenuTab === 'play' ? 0 : side * pxPerM), wantY = gun ? -h * 0.16 : 0;
  var floor = menuFloorLine(h), wantFov = MENU_FOV;
  if (floor) {                                       // sığmıyorsa biraz küçülür, sonra yukarı kayar
    var k = Math.max(0.7, Math.min(1, (floor - h * 0.05) / (MENU_TALL * pxPerM)));
    wantFov = Math.atan(Math.tan(MENU_FOV * Math.PI / 360) / k) * 360 / Math.PI;
    wantY = Math.max(0, h / 2 + (MENU_EYE + 0.035) * pxPerM * k - floor);
  }
  if (!menuShiftX) { menuShiftX = wantX; menuShiftY = wantY; menuDist = wantDist; menuFov = wantFov; }
  menuFov += (wantFov - menuFov) * ease;
  menuShiftX += (wantX - menuShiftX) * ease;
  menuShiftY += (wantY - menuShiftY) * ease;
  menuDist += (wantDist - menuDist) * ease;
  camera.visible = false;                            // eldeki silah görünmesin
  camera.position.set(menuSpot.x + Math.sin(ang) * menuDist, MENU_EYE, menuSpot.z + Math.cos(ang) * menuDist);
  camera.rotation.set(0, ang, 0);
  camera.fov = menuFov;
  camera.setViewOffset(w, h, menuShiftX, menuShiftY, w, h);   // askeri eğmeden yana kaydırır

  if (menuFade > 0) menuFade = Math.max(0, menuFade - dt * 2.2);
  if (menuFadeEl) menuFadeEl.style.opacity = menuFade.toFixed(3);
}

// --- ayar: sabit arka plan ---
function syncMenuStill() {
  document.body.classList.toggle('menu-still', menuStill);
  if (menuStillEl) menuStillEl.checked = menuStill;
}
function setMenuStill(on) {
  menuStill = !!on;
  syncMenuStill();
  persistSettings();
}
if (menuStillEl) menuStillEl.addEventListener('change', function () { setMenuStill(menuStillEl.checked); });
syncMenuStill();
