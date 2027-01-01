/* BASIC-STRIKE · Çok oyunculu: uzak oyuncular
   Diğer oyuncuların ve hayalet botların modeli, silahı, ateşi ve bombası. */
'use strict';

function mpNotifyWeaponSwitch(instant) {
  if (!startedOnce || !mpConnected || !mpRole || player.hp <= 0) return;
  var msg = { t: 'sw', frm: mpSelfId, w: heldItemId(), inst: instant ? 1 : 0 };
  if (mpRole === 'host') mpBroadcast(msg);
  else mpSendHost(msg);
}

function mpRemoveEntity(e) {
  if (!e) return;
  disposeSoldier(e);
  var idx = targets.indexOf(e);
  if (idx >= 0) targets.splice(idx, 1);
}
function mpClearAvatars() {
  for (var i = targets.length - 1; i >= 0; i--) {
    if (targets[i] && targets[i].isRemote) mpRemoveEntity(targets[i]);
  }
  mpAvatars = {};
  mpRemote = null;
}
function mpRemoveAvatar(id) {
  var av = mpAvatars[id];
  if (!av) return;
  mpRemoveEntity(av);
  delete mpAvatars[id];
  var first = null;
  for (var k in mpAvatars) { first = mpAvatars[k]; break; }
  mpRemote = first;
}

function mpMakePlayerAvatar(id, name, team) {
  var sp = teamSpawnDef(team);
  var n = 0;
  for (var k in mpAvatars) n++;
  var ax = sp.x, az = sp.z, ayaw = sp.yaw || 0;
  var spots = mapSpawns[team];
  if (spots && spots.length) {
    // konuklar da üs bölgesinde boş/rastgele bir noktaya doğar (yerel oyuncuyla çakışmasın)
    var sp2 = pickSpawnSpot(team, false, true);
    ax = sp2.x; az = sp2.z; ayaw = sp2.yaw || 0;
  } else {
    var ang = n * 1.9;
    ax = sp.x + Math.cos(ang) * 1.15; az = sp.z + Math.sin(ang) * 1.15;
  }
  if (typeof npcClear === 'function' && !npcClear(ax, az, 0.4)) { ax = sp.x; az = sp.z; }
  var av = makeNPC([[ax, az]], 1.6, team);
  av.isRemote = true;
  av.netId = id;
  av.id = 'p_' + id;
  av.name = name || txt('OYUNCU');
  av.spawnPos = { x: ax, z: az };
  av.spawnYaw = ayaw;
  av.netCrouch = 0; av.netPitch = 0;
  av.fresh = true;                      // ilk konum paketinde kaymadan yerine konur
  av.hp = 100; av.armor = 100; av.kills = 0; av.deaths = 0; av.assists = 0;
  av.protectUntil = duelMap() ? 0 : performance.now() / 1000 + SPAWN_PROTECT;
  var gRec = mpGuests && mpGuests[id];
  if (gRec && gRec.last && gRec.last.w !== undefined) {
    av.hasNetW = true;
    setAvatarWeapon(av, gRec.last.w, false);
  } else if (gRec && gRec.pendingW) {
    av.hasNetW = true;
    setAvatarWeapon(av, gRec.pendingW, false);
  }
  drawBotBar(av);
  mpAvatars[id] = av;
  if (!mpRemote) mpRemote = av;
  return av;
}
function mpSpawnGuestAvatars() {
  for (var id in mpGuests) {
    var g = mpGuests[id];
    if (!g.team) continue;
    var av = mpMakePlayerAvatar(id, g.name, g.team);
    g.avatar = av;
    if (casualOn() && round.on && !mpGuestUp(g)) entityHide(av);
    else if (g.last) mpRemoteUpdate(av, g.last);
  }
}
function mpRefreshAvatars() {
  if (mpRole !== 'host') return;
  mpClearAvatars();
  mpSpawnGuestAvatars();
  rebuildHittables();
}
function mpSpawnNetEntities() {
  clearBots();
  mpAvatars = {}; mpRemote = null; mpBotGhosts = {};
  if (mpRole === 'host') {
    spawnBotsForMatch();
    mpSpawnGuestAvatars();
  }
  if (mpRole === 'guest' && mpAssignedTeam) {
    matchTeam = mpAssignedTeam;
    player.team = mpAssignedTeam;
  }
  rebuildHittables();
}

function mpMakeGhost(b) {
  var sp = teamSpawnDef(b.tm);
  var gh = makeNPC([[b.x, b.z]], 1.6, b.tm);
  gh.isGhost = true;
  gh.id = b.id;
  gh.name = b.nm || gh.name;
  gh.shotsSeen = b.sh;
  gh.spawnPos = { x: sp.x, z: sp.z };
  gh.spawnYaw = sp.yaw || 0;
  gh.hp = b.hp; gh.armor = b.ar;
  drawBotBar(gh);
  return gh;
}
function mpGhostApply(gh, b) {
  netPush(gh, b);
  gh.hp = b.hp; gh.armor = b.ar;
  gh.kills = b.k || 0; gh.deaths = b.d || 0; gh.assists = b.as || 0;
  if (b.tm && b.tm !== gh.team) setAvatarTeam(gh, b.tm);              // devre arası taraf değişimi
  gh.netPrime = b.pn; gh.zoom = b.zm;
  if (b.st !== gh.state) {
    var nowS = performance.now() / 1000;
    if (b.st === 'falling') { if (gh.state === 'alive') { gh.state = 'falling'; gh.fallT = 0; gh.deathHit = unpackHit(b.dh); } }
    else if (b.st === 'down') { if (gh.state !== 'gone') { gh.state = 'down'; gh.downUntil = nowS + (casualOn() ? 9 : 4); } }
    else if (b.st === 'rising') {
      gh.state = 'gone';
      if (gh.group.parent) scene.remove(gh.group);
    } else {
      var wasGone = gh.state === 'gone';
      gh.state = 'alive'; gh.fallT = 0; gh.dead = false;
      if (gh.rag) endRagdoll(gh);
      netReset(gh); netPush(gh, b);
      gh.group.rotation.x = 0;
      gh.group.position.set(b.x, 0, b.z);
      gh.group.rotation.y = b.ya || 0;
      setAvatarGunVisible(gh, true);
      if (wasGone) { scene.add(gh.group); rebuildHittables(); }
    }
  }
  if (b.w && gh.curGunId !== b.w) setAvatarWeapon(gh, b.w, gh.state === 'alive');
  var job = b.bz ? (gh.team === ATTACK ? 'plant' : 'defuse') : '';
  if ((gh.busy || '') !== job) { mpShowAct(gh, job); avatarWork(gh, job); }
  netSoldierReload(gh, b.rl, b.rt, b.rn);
  if (b.sh !== gh.shotsSeen) {                 // atış sayısı arttı: ateş etti
    gh.shotsSeen = b.sh;
    gh.recoil = 1; gh.flashT = 0.06;
    var mzg = gunMuzzleWorld(gh);
    if (gh.flash) { gh.flash.position.copy(mzg); gh.flash.visible = true; }
    var gEnd = unpackVec(b.se);
    if (gEnd) pelletTracers(mzg, gEnd, gh.curGunId);
    startSoldierBolt(gh);
    var pdg = Math.sqrt(Math.pow(mzg.x - player.x, 2) + Math.pow(mzg.z - player.z, 2));
    playShot(gh.curGunId, Math.max(isSilenced(gh.curGunId) ? 0 : 0.04, Math.min(1, 1 - pdg / shotRange(gh.curGunId))), mzg.x, mzg.z);
  }
  drawBotBar(gh);
}
function mpApplyRemoteWeapon(av, w, animate) {
  if (!av || w === undefined || w === null) return;
  var wid = resolveHeldItemId(w);
  av.hasNetW = true;
  if (av.curGunId !== wid) setAvatarWeapon(av, wid, !!animate);
}
// yalnız yer, bakış ve eğilme
function mpRemoteMove(av, p) {
  netPush(av, p);                        // game/multiplayer/smooth.js
  if (av.fresh) {
    av.fresh = false;
    av.group.position.set(p.x, p.y || 0, p.z);
    av.group.rotation.y = p.ya || 0;
    av.prevX = undefined;
  }
  av.netCrouch = p.c || 0;
}
function mpRemoteUpdate(av, p) {
  if (!av || !p) return;
  mpRemoteMove(av, p);
  av.zoom = p.zm | 0;                    // dürbünü: izleyen görür
  setAvatarKnife(av, p.kn);
  setAvatarAgent(av, p.ag);
  av.netPrime = p.pn ? 1 : 0;            // pimi çekti, kolu gergin bekliyor
  av.hp = p.hp; av.armor = p.ar;
  var alive = av.state === 'alive';
  var respawned = false;
  if (p.hp <= 0) {
    if (alive) { av.state = 'falling'; av.fallT = 0; av.dead = true; av.deathHit = unpackHit(p.dh); av.busy = ''; }
  } else if (!alive) {
    var wasGone = av.state === 'gone';
    av.state = 'alive'; av.fallT = 0; av.dead = false;
    respawned = true;
    if (av.rag) endRagdoll(av);
    av.group.rotation.x = 0;
    av.group.rotation.z = 0;
    netReset(av); netPush(av, p);
    av.group.position.set(p.x, p.y || 0, p.z);
    av.group.rotation.y = p.ya || 0;
    setAvatarGunVisible(av, true);
    if (wasGone) { scene.add(av.group); rebuildHittables(); }
  }
  if (p.w !== undefined && p.w !== null) {
    mpApplyRemoteWeapon(av, p.w, alive && !respawned && !!av.hasNetW);
  }
  netSoldierReload(av, p.rl, p.rt, p.rn);
  drawBotBar(av);
}
// ağda nokta ve yön: üç sayı
function packVec(v) { return [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)]; }
function unpackVec(a) {
  return a && a.length === 3 && isFinite(a[0] + a[1] + a[2]) ? new THREE.Vector3(+a[0], +a[1], +a[2]) : null;
}
function mpShowRemoteShot(m, avatar) {
  if (!startedOnce) return;
  var mz = new THREE.Vector3(m.x, m.y, m.z);
  var d2 = new THREE.Vector3(m.dx, m.dy, m.dz);
  // efekt, göz hizasındaki birinci şahıs noktasından değil, görünen modelin namlu ucundan çıksın
  if (avatar && avatar.gunG && avatar.gunG.visible && avatar.state === 'alive') {
    if (m.w) mpApplyRemoteWeapon(avatar, m.w, false);
    mz.copy(gunMuzzleWorld(avatar));
  }
  var end = unpackVec(m.e), wall = unpackVec(m.n);
  spawnTracer(mz, end || mz.clone().addScaledVector(d2, 60));
  if (end && wall) bulletImpact(end, wall, m.w);
  if (Array.isArray(m.ps)) m.ps.slice(0, 12).forEach(function (p) {      // pompalının öbür misketleri
    var pe = Array.isArray(p) && unpackVec(p.slice(0, 3)), pn = pe && unpackVec(p.slice(3, 6));
    if (pe) spawnTracer(mz, pe);
    if (pn) bulletImpact(pe, pn, m.w);
  });
  var pd2 = Math.sqrt(Math.pow(m.x - player.x, 2) + Math.pow(m.y - (player.y + 1.5), 2) + Math.pow(m.z - player.z, 2));
  var wid = m.w || 'rifle';
  playShot(wid, Math.max(isSilenced(wid) ? 0 : 0.05, Math.min(1, 1 - pd2 / shotRange(wid))), m.x, m.z);
  if (avatar) {
    avatar.recoil = 1; avatar.flashT = 0.06;
    if (avatar.flash && !isSilenced(wid)) { avatar.flash.position.copy(mz); avatar.flash.visible = true; }
    startSoldierBolt(avatar);              // AWP sürgüyü, pompalı pompayı çeker
  }
}
function mpShowRemoteMelee(m, avatar) {
  if (!startedOnce || !avatar || avatar.state !== 'alive') return;
  mpApplyRemoteWeapon(avatar, 'knife', false);
  avatar.meleeT = 1;
  avatar.meleeHeavy = !!(m && m.hv);
  var pd = Math.sqrt(Math.pow(avatar.group.position.x - player.x, 2) + Math.pow(avatar.group.position.z - player.z, 2));
  soundFrom(avatar.group.position.x, avatar.group.position.z, function () { playSwing(!!(m && m.hv), Math.max(0, Math.min(1, 1 - pd / 24))); });
}
function mpApplyGrenade(m) {
  if (!startedOnce || mpOldRound(m)) return;
  var gAv = m.frm ? mpAvatars[m.frm] : null;
  if (gAv && gAv.state === 'alive') { gAv.throwT = 1; gAv.primeAmt = 1; }
  launchNade(m.ty, m.kt, m.frm || null, new THREE.Vector3(m.x, m.y, m.z), new THREE.Vector3(m.vx, m.vy, m.vz));
  soundFrom(m.x, m.z, function () { playThrow(nadeVolume(m.x, m.z, 24)); });
}
