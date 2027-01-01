/* BASIC-STRIKE · Geliştirici kancası
   Tarayıcı konsolundan test için window.__dust2 ve silah resmi üretici. */
'use strict';

/* silah kartı görseli: modeli yandan (namlu sağa) kareye sığdırıp PNG üretir */
function renderWeaponImage(id, w, h) {
  var reg = (window.BS_WEAPONS || {})[id];
  if (!reg || !reg.build) return null;
  var iw = w || 1792, ih = h || 1024;
  var g = reg.build(WEAPON_KIT);
  var box = new THREE.Box3().setFromObject(g);
  var size = box.getSize(new THREE.Vector3());
  var center = box.getCenter(new THREE.Vector3());
  g.position.sub(center);

  var k = Math.min(iw * 0.94 / Math.max(size.z, 0.001), ih * 0.86 / Math.max(size.y, 0.001));
  var vw = iw / k, vh = ih / k;
  var cam = new THREE.OrthographicCamera(-vw / 2, vw / 2, vh / 2, -vh / 2, 0.01, 20);
  cam.position.set(8, 0, 0);
  cam.lookAt(0, 0, 0);

  var tmp = new THREE.Scene();
  tmp.add(new THREE.AmbientLight(0xffffff, 0.62));
  var key = new THREE.DirectionalLight(0xfff1dd, 1.35);
  key.position.set(4, 7, 3); tmp.add(key);
  var fill = new THREE.DirectionalLight(0xcfe0f0, 0.45);
  fill.position.set(5, -4, -5); tmp.add(fill);
  var rim = new THREE.DirectionalLight(0xffffff, 0.30);
  rim.position.set(-6, 3, -2); tmp.add(rim);
  tmp.add(g);

  var oldW = renderer.domElement.width, oldH = renderer.domElement.height, oldDpr = renderer.getPixelRatio();
  var oldClear = renderer.getClearColor(new THREE.Color()).getHex(), oldAlpha = renderer.getClearAlpha();
  renderer.setPixelRatio(1); renderer.setSize(iw, ih, false);
  renderer.setClearColor(0x000000, 1);
  renderer.render(tmp, cam);
  var url = renderer.domElement.toDataURL('image/png');
  renderer.setClearColor(oldClear, oldAlpha);
  renderer.setPixelRatio(oldDpr); renderer.setSize(oldW, oldH, false);
  camera.aspect = oldW / oldH; camera.updateProjectionMatrix();
  g.traverse(function (o) {
    if (o.geometry) o.geometry.dispose();
  });
  return url;
}

/* geliştirici kancası — konsoldan test/inceleme için */
window.__dust2 = {
  player: player, keys: keys, updatePlayer: updatePlayer, respawn: respawn,
  groundHeight: groundHeight, ramps: ramps,
  walkable: walkable, npcClear: npcClear, findPath: findPath, botMoveTo: botMoveTo, loadMap: loadMap, ROOMS: ROOMS, props: props,
  GX: GX, GZ: GZ, GW: GW, GD: GD,
  renderer: renderer, scene: scene, camera: camera,
  weapons: WEAPONS, targets: targets, stats: stats,
  switchWeapon: switchWeapon, setScoped: setScoped, cycleScope: cycleScope, reload: startReload,
  weaponGroups: weaponGroups, currentWeapon: currentWeapon,
  fire: function () { fireShot(); },
  updateWeapon: updateWeapon,
  fireHeavy: function () { fireShot(true); },
  throwSmoke: throwSmoke, throwFlash: throwFlash, throwHE: throwHE, hurt: hurtPlayer, smokes: smokes,
  grenades: grenades, nades: nades, damageTarget: damageTarget,
  startFlash: startFlash, startHE: startHE,
  mp: function () {
    var guests = [];
    for (var gidM in mpGuests) {
      var gm = mpGuests[gidM];
      guests.push({ id: gidM, name: gm.name, team: gm.team, hasAvatar: !!gm.avatar });
    }
    var remoteInfo = null;
    if (mpRemote) remoteInfo = { id: mpRemote.netId || mpRemote.id, name: mpRemote.name,
      x: +mpRemote.group.position.x.toFixed(2), z: +mpRemote.group.position.z.toFixed(2),
      hp: mpRemote.hp, st: mpRemote.state, w: mpRemote.curGunId || null,
      switchT: +(mpRemote.switchT !== undefined ? mpRemote.switchT : 1).toFixed(2) };
    return { role: mpRole, connected: mpConnected, name: mpName, selfId: mpSelfId,
      hostId: mpHostId, started: mpStarted, balance: mpBalance, assignedTeam: mpAssignedTeam,
      banned: Object.keys(mpBanned), guests: guests, roster: mpRosterCache,
      room: { name: mpRoomName, locked: !!mpRoomPass, viewName: mpRoomNameView, viewLocked: mpRoomLockedView },
      avatars: Object.keys(mpAvatars), ghosts: Object.keys(mpBotGhosts).length, remote: remoteInfo };
  },
  mpLobby: function (o) {
    if (o) {
      if (typeof o.name === 'string') mpRoomName = mpSanitizeRoomName(o.name);
      if (typeof o.pass === 'string') mpRoomPass = mpSanitizePass(o.pass);
      if (typeof o.joinPass === 'string') mpJoinPassVal = mpSanitizePass(o.joinPass);
      mpSyncRoomView();
    }
    return { name: mpRoomName, pass: mpRoomPass, joinPass: mpJoinPassVal,
      viewName: mpRoomNameView, viewLocked: mpRoomLockedView,
      code: mpRoomCode, view: mpRoomState() };
  },
  hit: function () { return { mode: hitMode, log: hitLog, trails: hitTrails }; }, hitMode: setHitMode, hitReset: hitLogReset, hitExamine: hitExamine, hitJudge: hitJudge,
  mpHandleHello: mpHostHandleHello,
  mpGuestHandle: mpGuestHandleMessage,
  mpAsk: mpAskOpen,
  mpAskDo: mpAskSubmit,
  mpAskAbort: mpAskCancel,
  mpAskState: function () {
    return { on: !!(mpAskEl && mpAskEl.classList.contains('on')),
      mode: mpAskMode,
      title: mpAskTitleEl ? mpAskTitleEl.textContent : '',
      sub: mpAskSubEl ? mpAskSubEl.textContent : '',
      nameShown: !!(mpAskNameWrapEl && mpAskNameWrapEl.style.display !== 'none'),
      passShown: !!(mpAskPassWrapEl && mpAskPassWrapEl.style.display !== 'none'),
      okLabel: mpAskOkEl ? mpAskOkEl.textContent : '',
      err: mpAskErrEl ? mpAskErrEl.textContent : '' };
  },
  openBuy: openBuyMenu, closeBuy: closeBuyMenu, buy: buyWeapon, inBuyZone: inBuyZone,
  mpHostAttach: mpHostAttach, mpHostDropGuest: mpHostDropGuest, mpHostKick: mpHostKick, mpHostStartAll: mpHostStartAll,
  mpAuthority: function () { return { guests: mpGuests, damageGuest: mpHostDamageGuest, syncGuestHp: mpHostSyncGuestHp }; },
  mpSend: mpSend, mpCreateHostStart: mpCreateHostStart, mpJoinFromCode: mpJoinFromCode, mpAcceptAnswer: mpAcceptAnswer, mpLeave: mpLeave,
  mpOpenRoom: mpOpenRoom, mpJoinRoom: mpJoinRoom,
  setGod: function (v) { if (mpRole === 'guest') return false; godMode = !!v; persistSettings(); syncToggles(); return godMode; },
  setInf: function (v) { if (mpRole === 'guest') return false; infAmmo = !!v; persistSettings(); syncToggles(); return infAmmo; },
  chooseSpawnClass: chooseSpawnClass, syncSpawnPick: syncSpawnPick,
  chooseSlot: chooseSlot, equipGadget: equipGadget,
  fov: function () { return camera.fov; },
  lobbyUiScale: applyLobbyUiScale,
  spawnPick: function () { return { cls: spawnClass, rifle: loadout.rifle, pistol: loadout.pistol, buyOpen: buyOpen, buyFirst: buyFirst }; },
  setName: function (v) { setUserName(v, true); syncLobbyUI(); },
  getName: function () { return userName; },
  showScoreboard: showScoreboard, hideScoreboard: hideScoreboard,
  beginPlay: beginPlay, openMenu: openMenu, selectMenuWeapon: setLoadoutWeapon,
  startMatch: startMatch, resume: resumeGame, toLobby: toLobby, showOverlay: showOverlay,
  selectMap: selectMap, setTeam: setTeam, setBotCounts: setBotCounts, spawnBots: spawnBotsForMatch, clearBots: clearBots,
  setDifficulty: setDifficulty, setKillLimit: setKillLimit, setTimeLimit: setTimeLimit, setMode: setMatchMode, setRoundGoal: setRoundGoal,
  casual: function () {
    return { on: casualOn(), n: round.n, phase: round.phase, left: +round.left.toFixed(2), win: round.win, why: round.why, half: round.half, goal: roundGoal, cash: cash, helmet: !!player.helmet,
      rifle: loadout.rifle, pistol: loadout.pistol, guns: guns.length, act: act.kind, spec: spec.on ? specText() : '', counts: teamCounts(),
      bomb: { st: bomb.st, by: bomb.by, site: bomb.site, left: +bomb.left.toFixed(2), x: +bomb.x.toFixed(2), z: +bomb.z.toFixed(2) },
      plans: tac ? { blue: tac.blue.plan, red: tac.red.plan, site: tac[ATTACK].site, phase: tac[ATTACK].phase } : null };
  },
  shopBuy: shopBuy, dropHeld: dropHeld, useGun: useGun, bots: localBots,
  setMenuTab: setMenuTab, syncLobbyUI: syncLobbyUI, endMatch: endMatch, checkMatchEnd: checkMatchEnd,
  getMap: function () { return currentMap; }, maps: MAP_DEFS, mapSpawns: mapSpawns,
  getTeam: function () { return matchTeam; }, getBots: function () { return matchBots; },
  getScore: function () { return { blue: matchScore.blue, red: matchScore.red, ended: matchEnded }; },
  getRules: function () { return { difficulty: botDifficulty, killLimit: killLimit, timeLimit: timeLimit }; },
  consoleOpen: function () { return consoleOpen; }, consoleRun: runCommand, consoleToggle: function () { if (consoleOpen) dcClose(); else dcOpen(); },
  mode: function () { return { locked: locked, dragFallback: dragFallback, paused: paused, menuOpen: menuOpen, chatOpen: chatOpen, overlay: overlayEl.style.display, overlayMode: overlayMode, console: consoleOpen, tab: selectedMenuTab }; },
  flashState: function () { return { blind: +flashBlind.toFixed(3), t: +flashBlindT.toFixed(3) }; },
  bloodCount: function () { var n = 0; for (var bi2 = 0; bi2 < BLOOD_N; bi2++) if (bloodLife[bi2] > 0) n++; return n; },
  drawMinimap: drawMinimap,
  renderWeaponImage: renderWeaponImage,
  previewShot: function (o) {
    o = o || {};
    var px = typeof o.px === 'number' ? o.px : 0, py = typeof o.py === 'number' ? o.py : 30, pz = typeof o.pz === 'number' ? o.pz : 40;
    var tx = typeof o.tx === 'number' ? o.tx : 0, ty = typeof o.ty === 'number' ? o.ty : 0, tz = typeof o.tz === 'number' ? o.tz : 0;
    var fov = typeof o.fov === 'number' ? o.fov : 46;
    var w = o.w || 1600, h = o.h || 900;
    var wv = {}, wi;
    for (wi in weaponGroups) { wv[wi] = weaponGroups[wi].visible; weaponGroups[wi].visible = false; }
    var oldW = renderer.domElement.width, oldH = renderer.domElement.height, oldDpr = renderer.getPixelRatio(), oldFov = camera.fov;
    renderer.setPixelRatio(1); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = fov; camera.updateProjectionMatrix();
    camera.position.set(px, py, pz); camera.lookAt(tx, ty, tz);
    renderer.render(scene, camera);
    var url = renderer.domElement.toDataURL('image/jpeg', 0.92);
    renderer.setPixelRatio(oldDpr); renderer.setSize(oldW, oldH, false);
    camera.fov = oldFov; camera.aspect = oldW / oldH; camera.updateProjectionMatrix();
    camera.position.set(player.x, player.y + EYE, player.z);
    for (wi in weaponGroups) weaponGroups[wi].visible = wv[wi];
    return url;
  },
  fpsShot: function (o) {
    o = o || {};
    var w = o.w || 1280, h = o.h || 720, steps = typeof o.steps === 'number' ? o.steps : 80, dt = o.dt || 1 / 60;
    var si;
    camera.rotation.set(player.pitch, player.yaw, 0);
    camera.position.set(player.x, player.y + EYE, player.z);
    camera.updateMatrixWorld(true);
    for (si = 0; si < steps; si++) updateWeapon(dt);
    camera.updateMatrixWorld(true);
    var oldW = renderer.domElement.width, oldH = renderer.domElement.height, oldDpr = renderer.getPixelRatio(), oldFov = camera.fov, oldAspect = camera.aspect;
    var fv = typeof o.fov === 'number' ? o.fov : camera.fov;
    renderer.setPixelRatio(1); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = fv; camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    var url = renderer.domElement.toDataURL('image/jpeg', 0.92);
    renderer.setPixelRatio(oldDpr); renderer.setSize(oldW, oldH, false);
    camera.fov = oldFov; camera.aspect = oldAspect; camera.updateProjectionMatrix();
    return url;
  },
  chat: function () { return { open: chatOpen, mode: chatMode, lines: chatLogEl ? chatLogEl.children.length : 0 }; },
  chatOpen: openChat, chatClose: closeChat, chatSend: function (mode, text) { return chatSend(text, mode); },
  chatSystem: chatAddSystem,
  setPaused: function (v) { paused = !!v; }, setSens: function (v) { sens = v; },
  spread: computeSpread,
  botFire: function (i) { return botLook(targets[i], performance.now() / 1000); },
  npcInfo: function () {
    return targets.map(function (t) {
      return { x: +t.group.position.x.toFixed(2), z: +t.group.position.z.toFixed(2), st: t.state, hp: Math.round(t.hp), armor: Math.round(t.armor), team: t.team, name: t.name,
        w: t.curGunId || null, switchT: +(t.switchT !== undefined ? t.switchT : 1).toFixed(2),
        tgt: t.target ? (t.target.kind === 'player' ? 'player' : 'bot') : null,
        tgtTeam: t.target ? (t.target.kind === 'player' ? player.team : t.target.bot.team) : null,
        prot: +Math.max(0, t.protectUntil - performance.now() / 1000).toFixed(2),
        spawn: t.spawnPos ? [+t.spawnPos.x.toFixed(1), +t.spawnPos.z.toFixed(1)] : null };
    });
  },
  tick: function (dt) {
    tickMatchClock(dt);
    if (casualOn()) casualTick(dt); else { stepGuns(dt); warmTick(dt); }
    if (deathT > 0) { deathT -= dt; if (!duelMap() && deathT <= 0) { respawn(); if (deathEl) deathEl.style.display = 'none'; updateHudHealth(); } }
    duelTick(dt);
    updateWeapon(dt); updateTargets(dt); mpNetTick(dt);
    updatePuffs(dt); updateWater(dt); updateBlood(dt); updateTracers(dt); updateFlash(dt); updateSmokes(dt);
    updateTeamScoreHud();
  },
  state: function () {
    return {
      weapon: currentWeapon().id, ammo: ammo[curW], reserve: reserve[curW],
      fov: +camera.fov.toFixed(1), speedMul: currentWeapon().speedMul || 1,
      spawnClass: spawnClass, rifle: loadout.rifle, pistol: loadout.pistol,
      buyOpen: buyOpen, name: userName,
      gadget: gadgetSel, deaths: stats.deaths,
      bloom: +bloom.toFixed(4), spread: +computeSpread().toFixed(4), reloading: reloading, scoped: scoped,
      scopeLevel: scopeLevel, bolt: +awpBoltT.toFixed(2), boltPending: awpRescopePending, god: godMode, inf: infAmmo, noclip: noclip,
      crouch: +player.crouch.toFixed(3), paused: paused, menuOpen: menuOpen, moveAmt: +moveAmt.toFixed(3),
      kills: stats.kills, headshots: stats.headshots, raise: +raiseT.toFixed(2),
      hp: Math.round(player.hp), armor: Math.round(player.armor),
      protect: +Math.max(0, player.protectUntil - performance.now() / 1000).toFixed(2),
      spawn: teamSpawnDef(player.team).name, deathT: +Math.max(0, deathT).toFixed(2),
      map: currentMapId, mapName: currentMap ? currentMap.name : '', team: player.team, watching: watching,
      botsBlue: matchBots.blue, botsRed: matchBots.red, difficulty: botDifficulty,
      scoreBlue: matchScore.blue, scoreRed: matchScore.red, matchEnded: matchEnded,
      killLimit: killLimit, timeLimit: timeLimit, matchTimeLeft: +matchTimeLeft.toFixed(1), matchClock: +matchClock.toFixed(1),
      menuTab: selectedMenuTab,
      console: consoleOpen, overlay: overlayMode,
      smokes: smokes.length, grenades: grenades.length,
      nades: { smoke: nades.smoke, flash: nades.flash, he: nades.he },
      mp: mpRole ? { role: mpRole, connected: mpConnected, started: mpStarted, balance: mpBalance,
        assignedTeam: mpAssignedTeam, guests: Object.keys(mpGuests).length,
        avatars: Object.keys(mpAvatars).length, banned: Object.keys(mpBanned).length } : null,
      targetHp: targets.map(function (t) { return Math.round(t.hp); }),
      targetArmor: targets.map(function (t) { return Math.round(t.armor); }),
      targetStates: targets.map(function (t) { return t.state; })
    };
  }
};
