/* BASIC-STRIKE · Çok oyunculu: kopma ve geri dönüş
   Oda sahibi kopunca oyuncular hemen düşmez, dönmesini bekler (süre: state.js içindeki MP_WAIT_S).
   Beklerken dünya durur: kimse yürüyemez, ateş edemez. Sahibi oyunu bu sürede yeniden açarsa
   aynı oda ve maç, herkes olduğu yerde kalarak sürer. */
'use strict';

// ---------- DONMA: beklerken herkes olduğu yerde kalır ----------
var mpFreezeAt = 0;             // dünyanın durduğu an (0: akıyor)

function mpFrozen() { return startedOnce && !matchEnded && !!(mpWait || mpHold); }
// her karenin başında çağrılır; true: bu kare dünya ilerlemesin
function mpFreezeStep(dt) {
  var now = performance.now();
  if (!mpFrozen()) {
    if (mpFreezeAt) { mpShiftClocks(now - mpFreezeAt); mpFreezeAt = 0; }
    return false;
  }
  if (!mpFreezeAt) { cancelNade(); heavyHeld = false; mpFreezeAt = now; triggerHeld = false; triggerQueued = false; triggerHeavyQueued = false; }
  if (mpHold) mpHoldTick(now);
  if (mpWait && mpWait.back) mpNetTick(dt);      // oda sahibi yerini ve canını öğrensin
  mpPingTick(dt);
  return true;
}
// saate bağlı süreler (şarjör, doğuş koruması, silah menüsü, cesetler) duran süre kadar ötelenir
function mpShiftClocks(ms) {
  var s = ms / 1000, i, id;
  reloadAt += s; nextShotTime += s; nextThrowTime += s; player.protectUntil += s;
  for (i in shotReady) shotReady[i] += s;
  buyEndsAt += ms; buyNoteUntil += ms;
  for (i = 0; i < targets.length; i++) {
    var t = targets[i];
    t.protectUntil += s; t.downUntil += s; t.nextThink += s; t.nextShot += s; t.lastSeenT += s;
  }
  for (id in mpGuests) {
    var g = mpGuests[id];
    if (g.hpAt) g.hpAt += ms;
    if (g.deadAt) g.deadAt += ms;
    if (g.buyUntil) g.buyUntil += ms;
  }
}

// ---------- OYUNCU: oda sahibini bekleme ----------
// rejoin false: bağlantı duruyor ama ses yok. rejoin true: bağlantı koptu, aynı kodla yeniden bağlanılıyor
var mpWait = null, mpWaitTimer = 0;

function mpWaitBegin(rejoin) {
  var now = performance.now();
  if (!mpWait) {
    mpWait = { until: now + MP_WAIT_S * 1000, rejoin: false, tryAt: 0, tryConn: null };
    mpWaitTimer = setInterval(mpWaitTick, 200);
  }
  if (rejoin && (!mpWait.rejoin || mpWait.back)) {      // back: dönmüştü, yeniden koptu
    mpWait.rejoin = true; mpWait.back = false;
    mpWait.until = now + MP_WAIT_S * 1000;
    mpWait.tryAt = now + 300;
  }
  mpWaitShow();
}
function mpWaitEnd() {
  if (!mpWait) return;
  var c = mpWait.tryConn;
  mpWait = null;
  clearInterval(mpWaitTimer);
  if (c && c !== mpHostConn) mpConnClose(c);
  mpWaitShow();
}
function mpWaitShow() {
  if (!mpWaitEl) return;
  mpWaitEl.classList.toggle('on', !!(mpWait || mpHold));
  if (mpHold) { mpHoldShow(); return; }
  if (!mpWait) return;
  if (mpWait.back) {
    mpWaitTextEl.textContent = txt('Oda sahibi geri döndü');
    mpWaitLeftEl.textContent = txt('Maç kaldığı yerden sürecek…');
    return;
  }
  mpWaitTextEl.textContent = mpWait.rejoin ? txt('Oda sahibinin bağlantısı koptu') : txt('Oda sahibinden yanıt gelmiyor');
  mpWaitLeftEl.textContent = txt('Dönmesi bekleniyor: {0} sn', Math.max(0, Math.ceil((mpWait.until - performance.now()) / 1000)));
}
function mpWaitTick() {
  if (!mpWait) return;
  if (mpRole !== 'guest') { mpWaitEnd(); return; }
  var now = performance.now();
  if (!mpWait.rejoin && mpCanRejoin() && mpLinkDown()) mpWaitBegin(true);
  // sürenin son anında bağlantı kurulduysa odaya girişi bitirmesine izin ver
  var late = mpWait.tryConn && mpConnOpen(mpWait.tryConn) ? 4000 : 0;
  if (now >= mpWait.until + late) {
    mpWaitEnd();
    mpOnDisconnect(txt('Oda sahibi {0} saniye içinde dönmedi.', MP_WAIT_S));
    return;
  }
  if (mpWait.rejoin && !mpWait.back && now >= mpWait.tryAt) mpRejoin(now);
  mpWaitShow();
}
function mpCanRejoin() { return !!(mpHostId && mpRoomCode && mpPeer && mpPeer.connect && !mpPeer.destroyed); }
function mpLinkDown() {
  var pc = mpHostConn && mpHostConn.peerConnection;
  return !!pc && (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'closed');
}
function mpRejoin(now) {
  mpWait.tryAt = now + 5000;
  if (mpPeer.disconnected) {                    // önce buluşma sunucusuna dön
    try { mpPeer.reconnect(); } catch (e) {}
    mpWait.tryAt = now + 800;
    return;
  }
  if (mpWait.tryConn && mpWait.tryConn !== mpHostConn) mpConnClose(mpWait.tryConn);
  mpWait.tryConn = mpPeer.connect('d2arena-' + mpRoomCode, { reliable: true });
  mpGuestAttach(mpWait.tryConn, true);
}
// beklerken oda sahibinden mesaj geldi: bekleme bitti mi?
function mpWaitHeard(m, conn) {
  if (mpWait.rejoin && conn === mpWait.tryConn) {
    if (m.t === 'welcome' && m.started && startedOnce) {
      // sahibi döndü; o diğer oyuncuları da toplayıp dünyayı akıtana kadar (ilk 'wd') yerinde kal
      mpWait.back = true;
      mpWait.until = performance.now() + MP_HOLD_S * 1000 + 6000;
      mpWaitShow();
      return;
    }
    if (m.t !== 'welcome' && !(mpWait.back && (m.t === 'wd' || m.t === 'end' || m.t === 'lobby'))) return;
    chatAddSystem(txt('Oda sahibi geri döndü'));
  } else if (mpFrozen() && m.t !== 'end' && m.t !== 'lobby' && m.t !== 'start') {
    // tek tük mesaj yetmez: dünya paketleri yeniden düzenli akınca devam et
    if (m.t !== 'wd') return;
    var now = performance.now();
    if (!mpWait.flowAt || now - mpWait.heardAt > 300) mpWait.flowAt = now;
    mpWait.heardAt = now;
    if (now - mpWait.flowAt < 150) return;
  }
  mpWaitEnd();
}
// oda sahibiyle bağlantı isteği dışında kesildi
function mpHostLost(msg) {
  if (mpRole !== 'guest' || mpKicked) return;
  if (mpCanRejoin()) mpWaitBegin(true);
  else mpOnDisconnect(msg);
}

// ---------- ODA SAHİBİ: kopan oyuncuların takımı ve sayıları ----------
function mpRemember(rec) {
  return { team: rec.team, watch: !!rec.watch, was: rec.was, kills: rec.kills || 0, deaths: rec.deaths || 0, assists: rec.assists || 0, mvp: rec.mvp || 0, k0: rec.k0 || 0, c: round.on ? mpRememberRound(rec) : null };
}
// buluşma sunucusuyla bağlantı koparsa oda kodu ölmesin: yeniden bağlan
function mpKeepRoom(peer) {
  setTimeout(function () {
    if (mpPeer !== peer || peer.destroyed || !peer.disconnected) return;
    try { peer.reconnect(); } catch (e) {}
  }, 1500);
}

// ---------- ODA SAHİBİ: geri dönünce oyuncuları toplama ----------
// herkes bağlanıp sahibi DEVAM ET'e basınca (en çok MP_HOLD_S saniye) dünya yeniden akar
var mpHold = null;

function mpHoldBegin(ids) {
  if (!ids || !ids.length) return;
  mpHold = { ids: ids, until: performance.now() + MP_WAIT_S * 1000, open: false };
  mpWaitShow();
}
function mpHoldEnd() {
  if (!mpHold) return;
  mpHold = null;
  mpWaitShow();
}
function mpHoldBack() {
  return mpHold.ids.filter(function (id) { return mpGuests[id] && mpGuests[id].last; }).length;
}
function mpHoldTick(now) {
  if (mpRole !== 'host') { mpHoldEnd(); return; }
  if (!mpHold.open && mpRoomCode && !mpRoomBusy) { mpHold.open = true; mpHold.until = now + MP_HOLD_S * 1000; }
  if (now >= mpHold.until || (mpHoldBack() >= mpHold.ids.length && overlayMode === 'playing')) { mpHoldEnd(); return; }
  mpHoldShow();
}
function mpHoldShow() {
  var back = mpHoldBack(), all = mpHold.ids.length, left = Math.max(0, Math.ceil((mpHold.until - performance.now()) / 1000));
  mpWaitTextEl.textContent = back < all ? txt('Oyuncular geri bağlanıyor: {0} / {1}', back, all) : txt('Herkes geri döndü');
  mpWaitLeftEl.textContent = back >= all && overlayMode !== 'playing' ? txt('Başlamak için DEVAM ET: {0} sn', left) : txt('Maç kaldığı yerden sürecek…');
}

// ---------- ODA SAHİBİ: sekme kapanırken odayı sakla, açılınca geri yükle ----------
var MP_ROOM_KEY = 'dust2-acik-oda';
var leaveForGood = false;       // OYUNDAN ÇIK ile çıkılıyor: oda saklanmaz, oyuncular bekletilmez

function mpSaveRoom() {
  if (mpRole !== 'host' || !mpRoomCode) return;
  var guests = {}, bots = [], id;
  for (id in mpKnown) guests[id] = mpKnown[id];
  for (id in mpGuests) if (mpGuests[id].team || mpGuests[id].watch) guests[id] = mpRemember(mpGuests[id]);
  for (var i = 0; i < targets.length; i++) {
    var b = targets[i];
    if (b.isRemote || b.isGhost) continue;
    bots.push(ctrlSaved(b, { id: b.id, team: b.team, name: b.name, k: b.kills || 0, d: b.deaths || 0, a: b.assists || 0, mvp: b.mvp || 0, k0: b.k0 || 0,
      alive: b.state === 'alive', x: b.group.position.x, z: b.group.position.z, ya: b.group.rotation.y, hp: b.hp, ar: b.armor,
      cash: b.cash, kit: b.kit, he: b.helmet, cu: !!b.cutter }));
  }
  var at = meAt(), me = { x: at.x, y: at.y, z: at.z, ya: player.yaw, pi: player.pitch, hp: ctrlOn() ? 0 : player.hp, ar: player.armor,
    w: curW, ammo: ammo, reserve: reserve, nades: nades };
  try {
    localStorage.setItem(MP_ROOM_KEY, JSON.stringify({
      at: Date.now(), code: mpRoomCode, name: mpRoomName, pass: mpRoomPass, banned: mpBanned, guests: guests,
      map: selectedMapId, team: matchTeam, watch: watching, bots: matchBots, diff: botDifficulty, kill: killLimit, time: timeLimit, balance: mpBalance, ff: friendlyFire, hit: hitMode, mode: matchMode, goal: roundGoal, casual: casualSave(), warm: warm.on ? warm.left : 0,
      started: startedOnce && !matchEnded, score: matchScore, clock: matchClock, left: matchTimeLeft, stats: stats,
      botStats: bots, botSeq: botIdSeq, me: me, live: Object.keys(mpGuests).filter(function (g) { return mpGuests[g].team; }),
      loadout: loadout, swap: duelSwap, round: duelRound
    }));
  } catch (e) {}
}
function mpResumeRoom() {
  var s = null;
  try {
    s = JSON.parse(localStorage.getItem(MP_ROOM_KEY));
    localStorage.removeItem(MP_ROOM_KEY);
  } catch (e) {}
  if (!s || !s.code || !MAP_DEFS[s.map] || !hasPlayerName()) return false;
  if (!(Date.now() - s.at < MP_WAIT_S * 1000)) return false;        // çok geç: oyuncular zaten ayrıldı
  matchTeam = s.team === 'red' ? 'red' : 'blue';
  player.team = matchTeam;
  mpRole = 'host';
  mpName = userName;
  if (s.mode) matchMode = s.mode;
  if (s.goal) roundGoal = s.goal;
  selectMap(s.map);
  matchBots = { blue: s.bots.blue | 0, red: s.bots.red | 0 };
  botDifficulty = s.diff; killLimit = s.kill; timeLimit = s.time; mpBalance = !!s.balance; friendlyFire = !!s.ff; setHitMode(s.hit);
  persistSettings();
  if (s.started) { watching = !!s.watch; warmSkip = !!s.casual; startMatch(); warmSkip = false; if (warm.on && s.warm) warm.left = s.warm; mpRestoreMatch(s); mpHoldBegin(s.live); }
  else { syncLobbyUI(); setMenuTab('mp'); }
  mpKnown = s.guests || {};
  mpBanned = s.banned || {};
  mpOpenRoomStart(s.name, s.pass, s.code);
  return true;
}
function mpRestoreMatch(s) {
  cancelMatchLoad();
  closeBuyMenu(true);
  matchScore = { blue: s.score.blue | 0, red: s.score.red | 0 };
  matchClock = s.clock || 0;
  if (timeLimit > 0) matchTimeLeft = s.left;
  for (var k in stats) stats[k] = s.stats[k] || 0;
  var n = 0;
  for (var i = 0; i < targets.length; i++) {
    if (targets[i].isRemote) continue;
    var old = s.botStats[n++];
    if (!old || old.team !== targets[i].team) continue;
    targets[i].name = old.name;
    targets[i].kills = old.k; targets[i].deaths = old.d; targets[i].assists = old.a; targets[i].mvp = old.mvp || 0; targets[i].k0 = old.k0 || 0;
    targets[i].id = old.id;
    if (!old.alive) continue;                 // ölmek üzereydi: doğuş yerinden başlar
    targets[i].group.position.set(old.x, 0, old.z);
    targets[i].group.rotation.y = old.ya;
    targets[i].prevX = undefined;
    targets[i].hp = old.hp; targets[i].armor = old.ar;
    targets[i].protectUntil = 0;
  }
  botIdSeq = Math.max(botIdSeq, s.botSeq || 0);
  if (duelMap()) {
    duelSwap = s.swap ? 1 : 0; duelRound = s.round || 1;
    rebuildMapSpawns();
    respawn();
  }
  if (RIFLE_SLOTS.indexOf(s.loadout.rifle) >= 0) loadout.rifle = s.loadout.rifle;
  if (PISTOL_SLOTS.indexOf(s.loadout.pistol) >= 0) loadout.pistol = s.loadout.pistol;
  if (s.casual && casualOn()) casualRestore(s.casual, s.botStats, s.loadout);          // tur, para, bomba, yerdeki silahlar
  switchWeapon(bestGun(), true, true);
  var me = s.me;
  if (me && me.hp > 0) {                      // tam bıraktığın yerde, aynı can ve mermiyle
    player.x = me.x; player.y = me.y; player.z = me.z;
    player.yaw = me.ya; player.pitch = me.pi; clearRecoil();
    player.hp = me.hp; player.armor = me.ar; player.protectUntil = 0;
    for (var a = 0; a < WEAPONS.length; a++) { ammo[a] = me.ammo[a]; reserve[a] = me.reserve[a]; }
    for (var n2 in nades) nades[n2] = me.nades[n2];
    switchWeapon(me.w, true, true);
    updateHudHealth(); updateHudAmmo(); updateHudNades();
  }
  updateHudScore(); updateTeamScoreHud();
  lockSoft = true;                    // imleci kilitlemek için tıklama gerekir: DEVAM düğmesini bekle
  showOverlay('pause');
}
