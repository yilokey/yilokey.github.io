/* BASIC-STRIKE · Maç sürerken taraf değiştirme ve izleyicilik
   Seçim ekranı (M): game/ui/side-menu.js · İzleme kamerası: game/player/spectate.js
   Kural moda göre: ölüm maçında yeni tarafında hemen doğarsın. Casual'da sıradaki turda geçersin; izleyiciyken
   tur başı beklemesindeyse hemen girersin. 1v1'de karşı koltuk boşsa geçilir, bota karşı oynarken bot öbür tarafa geçer.
   İzleyici olmak her modda hemen olur; izleyici takımda sayılmaz, botlar onu görmez, iki takımı da izler.
   Çok oyunculuda kararı oda sahibi verir. rec (konuk kaydı): watch izleyici mi · was izleyici olmadan önceki takımı
   izleyicinin rec.team değeri boştur; bu yüzden takıma bakan hiçbir yer onu saymaz. */
'use strict';

function matchOn() { return startedOnce && !matchEnded; }
// konuşma ve rozet için tarafın; izleyicide boş
function mySide() { return watching ? null : player.team; }
function inTeam(team) { return !watching && player.team === team; }
function sideTr(side) { return side === 'red' ? txt('kırmızı') : txt('mavi'); }
function sideNet(side) { return side === 'red' ? txtNet('kırmızı') : txtNet('mavi'); }

// izleyicilerin listesi (skor tablosu)
function watcherList() {
  var L = [], id, i, p;
  if (mpRole === 'guest') {
    for (i = 0; i < mpRosterCache.length; i++) { p = mpRosterCache[i]; if (p.watch) L.push({ name: p.name, self: p.id === mpSelfId }); }
    return L;
  }
  if (watching) L.push({ name: userName || txt('SEN'), self: true });
  for (id in mpGuests) if (mpGuests[id].watch) L.push({ name: mpGuests[id].name, self: false });
  return L;
}
// 1v1'de o koltukta başka bir oyuncu oturuyor mu (botun yeri doludan sayılmaz, bot yer değiştirir)
function sideTaken(side) {
  if (!duelMap() || !mpRole) return false;
  if (mpRole === 'guest') return mpRosterCache.some(function (p) { return p.id !== mpSelfId && p.team === side; });
  for (var id in mpGuests) if (mpGuests[id].team === side) return true;
  return false;
}
// casual'da sıradaki turda geçeceğin taraf; konukta oda sahibinin 'assigned' yanıtından
var sideWish = '';
function sidePending() { return mpRole === 'guest' ? sideWish : round.on ? round.nextTeam : ''; }

// ---------- seçim ----------
// side: 'blue', 'red' ya da 'spec'. false: olmadı
function chooseSide(side) {
  if (!matchOn()) return false;
  var now = watching ? 'spec' : player.team;
  if (side === now && !sidePending()) return true;     // zaten oradasın
  if (side !== 'spec' && side !== now && sideTaken(side)) return false;
  if (mpRole === 'guest') { mpSendHost({ t: 'team', team: side }); return true; }
  if (side === 'spec') { if (watching) sideLater(''); else watchMe(); }
  else if (casualOn() && round.on) {
    if (watching && round.phase === 'freeze') { sideEnter(side); casualPlaceMe(casualSpots(side)(), true); if (bombOn() && bomb.st === 'none') bombGive(); sideTell(); }
    else sideLater(side === now ? '' : side);
  } else {
    sideEnter(side);
    sideBots();
    respawn();
    if (duelMap() && !mpRole) duelHoldStart();
    sideTell();
  }
  return true;
}
function sideLater(side) {
  round.nextTeam = side;
  chatAddSystem(side ? txt('Sonraki turda {0} takıma geçeceksin', sideTr(side)) : watching ? txt('İzleyici olarak kalıyorsun') : txt('Takımında kalıyorsun'));
}
// o takıma geçtin; doğuş ayrıca yapılır
function sideEnter(side) {
  watching = false;
  matchTeam = player.team = side;
  specStop();
  barsRedraw();
}
// bot sayısı sınırı takımına göre değişir; gerekmiyorsa botlara dokunulmaz, sayıları ve yerleri kalır
function sideBots() {
  var b = matchBots.blue, r = matchBots.red, old;
  clampBotCounts();
  if (b === matchBots.blue && r === matchBots.red) return;
  old = localBots();
  spawnBotsForMatch();
  mpRefreshAvatars();
  localBots().forEach(function (t, i) {                // adları ve öldürmeleri kalsın
    var o = duelMap() ? old[i] : old.filter(function (x) { return x.team === t.team; })[0];
    if (!o) return;
    old[old.indexOf(o)] = {};
    t.name = o.name; t.kills = o.kills; t.deaths = o.deaths; t.assists = o.assists;
  });
}
// ekrandaki yazılar, ayarlar ve odadakiler yeni durumu öğrensin
function sideTell() {
  syncLobbyUI(); updateMapHud(); updateHudHealth();
  if (!watching) persistSettings();
  var text = watching ? txtNet('{0} izleyici oldu', userName || txtNet('OYUNCU')) : txtNet('{0} {1} takıma geçti', userName || txtNet('OYUNCU'), sideNet(player.team));
  chatAddSystem(text);
  if (mpRole !== 'host') return;
  mpBroadcast({ t: 'sys', m: text });
  mpBroadcastCfg();
  mpBroadcastRoster();
}
// can çubukları yeni duruma göre: kendi takımın, izleyiciysen herkes
function barsRedraw() {
  targets.forEach(function (t) { if (t.bar) { t.bar.lastHp = -1; drawBotBar(t); } });
}

// ---------- izleyicilik ----------
// tek oyuncu ya da oda sahibi izleyici oluyor
function watchMe() {
  ctrlReturnMe();
  if (player.hp > 0) dropMineOnDeath();                // casual: silahın yerde kalır, bomba da düşer (bombHost)
  if (round.on) round.nextTeam = '';
  watching = true;
  watchSit();
  sideTell();
}
// takımdan çıkmış hâl: can yok, eller boş, kamera izlemede. Doğması gereken her yerde bunun yerine çağrılır (respawn)
function watchSit() {
  var shop = buyOpen;
  cancelReload(); cancelSniperBolt();
  if (scopeLevel) setScoped(false);
  if (gadgetSel) { gadgetSel = null; resetNade(); }
  actStop(true);
  triggerHeld = triggerQueued = triggerHeavyQueued = false;
  player.hp = 0; player.armor = 0; player.helmet = player.cutter = false; player.deathHit = null; player.protectUntil = 0; deathT = 0;
  if (deathEl) deathEl.style.display = 'none';
  closeBuyMenu(true);
  specStop(); deathClear();
  var sp = teamSpawnDef(player.team);                  // izlenecek kimse yokken bakılan yer
  player.x = sp.x; player.y = 0; player.z = sp.z; player.yaw = sp.yaw || 0; player.pitch = -0.1; stepEase = 0;
  player.vx = player.vy = player.vz = 0;
  updateViewModelVisibility();
  specBegin();
  spec.t = SPEC_WAIT;
  barsRedraw();
  updateHudHealth(); updateTeamHud();
  if (shop && lockWanted()) requestLock(true);
}
// maç kapandı: lobide herkes yeniden takımında
function watchOver() {
  watching = false; sideWish = '';
  specStop();
  for (var id in mpGuests) {
    var g = mpGuests[id];
    if (!g.watch) continue;
    g.watch = false; g.team = g.was || 'blue';
    mpSendTo(id, { t: 'assigned', team: g.team });
  }
}

// ---------- ODA SAHİBİ: izleyici konuk ----------
// back: kopup dönen izleyici
function mpHostWatch(rec, back) {
  if (!mpStarted || !matchOn()) { if (back) { rec.watch = false; mpHostAssignTeam(rec, rec.was || 'blue'); } return; }
  if (rec.watch && !back) {                            // takıma dönmekten vazgeçti ya da zaten izliyor
    mpSendTo(rec.id, { t: 'assigned', watch: 1 });
    return;
  }
  ctrlReturn(rec);
  rec.was = rec.team || rec.was || 'blue';
  rec.team = null; rec.watch = true;
  rec.joined = false; rec.nextTeam = ''; rec.dead = true; rec.hp = 0; rec.deadAt = performance.now(); rec.actK = '';
  if (rec.avatar) { mpRemoveAvatar(rec.id); rec.avatar = null; rebuildHittables(); }
  mpSendTo(rec.id, { t: 'assigned', watch: 1 });
  if (back) mpHostShowMatch(rec); else mpHostSaySide(rec);
  mpBroadcastRoster();
}
// izleyiciyi süren maça sokar
function mpHostShowMatch(rec) {
  mpSendTo(rec.id, mpStartPayload());
  if (casualOn() && round.on) mpHostShowRound(rec);    // casual-sync.js
}
function mpHostSaySide(rec) {
  var text = rec.watch ? txtNet('{0} izleyici oldu', rec.name) : txtNet('{0} {1} takıma geçti', rec.name, sideNet(rec.team));
  chatAddSystem(text);
  mpBroadcast({ t: 'sys', m: text });
}

// ---------- KONUK: oda sahibinin kararı ----------
function mpSideAssigned(m) {
  var was = watching, old = player.team;
  mpShowTeamPick(false);
  sideWish = m.next || '';
  if (m.watch) {
    if (was) return;
    if (matchOn() && player.hp > 0) dropMineOnDeath();
    ctrlClear();
    watching = true;
    if (matchOn()) watchSit();
    syncLobbyUI(); updateMapHud();
    return;
  }
  mpAssignedTeam = m.team === 'red' ? 'red' : 'blue';
  if (was) sideEnter(mpAssignedTeam); else { matchTeam = player.team = mpAssignedTeam; barsRedraw(); }
  if (matchOn() && mpMatchEntered && (was || old !== player.team)) {
    if (!casualOn()) respawn();
    else if (was) { round.id = -1; watchToWait(); }    // arkadan gelen 'rnd' seni yerine koyar ya da tur sonunu bekletir
  }
  syncLobbyUI(); updateTeamHud(); updateMapHud();
}
// izleyiciydin, takıma girdin ama tur sürüyor: yalnız kendi takımını izlersin
function watchToWait() { player.hp = 0; specBegin(); spec.t = SPEC_WAIT; }
