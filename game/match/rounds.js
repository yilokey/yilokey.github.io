/* BASIC-STRIKE · Casual: turlar
   Turlu takım maçı. Ölen tur bitene kadar doğmaz, turu kazanan takım bir puan alır, ilk yarıdan sonra taraflar değişir.
   Kırmızı her zaman saldırır, mavi savunur (ATTACK, DEFEND: game/core/state.js). Haritada bomba ve para olup olmadığı harita dosyasındaki "casual" satırından
   gelir; o satırı olmayan harita (Banana 1v1) bu modda oynanmaz.
   Para: money.js · Bomba: bomb.js · Ölünce izleme: game/player/spectate.js · Botların kararları: game/bots/tactics.js */
'use strict';

var ROUND_FREEZE = 8;              // tur başında yerinde bekleme ve satın alma süresi (sn); haritanın casual.freeze değeri varsa o geçerlidir
var ROUND_FREEZE_LONG = 14;        // ilk turda ve taraflar değişince
var ROUND_TIME = 120;              // turun süresi; büyük haritada harita dosyasındaki casual.time geçerlidir
var ROUND_OVER = 5;                // tur bitince yeni tura kadar geçen süre
var ROUND_BUY = 20;                // tur başladıktan sonra kaç saniye daha satın alınabilir
var ROUND_GOALS = [8, 13, 20, 30, 50];      // OYNA ekranındaki seçenekler

/* id: her turun ayrı numarası, ağda eski turdan kalan paketler bununla ayıklanır · fresh: herkes sıfırdan başlıyor
   phase: freeze bekleme, live oynanıyor, over bitti · left: bu bölümden kalan süre · half: ikinci yarı mı
   flip: sıradaki tur sıfırdan başlar (devre arası) · loss: üst üste kaybedilen tur · nextTeam, rebots: sonraki turda uygulanacak değişiklik */
function roundZero() {
  return { on: false, id: 0, n: 0, fresh: false, phase: '', left: 0, win: '', why: '', half: false, flip: false, planted: false,
    loss: { blue: 0, red: 0 }, nextTeam: '', rebots: false, tock: 0 };
}
var round = roundZero();
var roundSeq = 0;
var kitKeep = false;               // sıradaki doğuşta silahlar ve zırh kalsın mı (turu sağ bitirdin)
var spawnForce = null;             // sıradaki doğuşun yeri

function freezeTime(fresh) { return (currentMap.casual && currentMap.casual.freeze) || (fresh ? ROUND_FREEZE_LONG : ROUND_FREEZE); }
function roundTimeFor(def) { ROUND_TIME = (def.casual && def.casual.time) || 120; }
function casualMap(def) { return (def && def.casual) || null; }
// …Mode, …Map: seçili modun ve haritanın kuralı. …On: o kural şu an işliyor mu; ısınmada işlemez (warmup.js)
function casualMode() { return matchMode === 'casual' && !!casualMap(currentMap); }
function moneyMap() { return casualMode() && !!currentMap.casual.money; }
function bombMap() { return casualMode() && !!currentMap.casual.bomb; }
function casualOn() { return casualMode() && !warm.on; }
function moneyOn() { return moneyMap() && !warm.on; }
function bombOn() { return bombMap() && !warm.on; }
function roundLive() { return casualOn() && round.phase === 'live'; }
// tur başı beklemesi: yürünmez, ateş edilmez, etrafa bakılır ve silah alınır (1v1'in kısa beklemesi: duelFrozen, duel.js)
function roundFrozen() { return casualOn() && startedOnce && round.phase !== 'live' && round.phase !== 'over'; }
function roundNoFire() { return roundFrozen() || duelFrozen() || !!act.kind; }
function roundCanBuy() { return round.phase === 'freeze' || (round.phase === 'live' && round.left > ROUND_TIME - ROUND_BUY && !round.planted); }
function otherTeam(team) { return team === 'red' ? 'blue' : 'red'; }
function teamTr(team) { return team === 'red' ? txt('Kırmızı') : txt('Mavi'); }

// ---------- kim ayakta ----------
function localBots() { return targets.filter(function (t) { return !t.isRemote && !t.isGhost; }); }
function teamCounts() {
  var c = { blue: { all: 0, up: 0 }, red: { all: 0, up: 0 } };
  function add(team, up) { var s = c[team === 'red' ? 'red' : 'blue']; s.all++; if (up) s.up++; }
  if (!watching) add(player.team, player.hp > 0);
  if (mpRole === 'host') for (var id in mpGuests) if (mpGuests[id].team && mpGuests[id].joined) add(mpGuests[id].team, mpGuestUp(mpGuests[id]));
  for (var i = 0; i < targets.length; i++) if (mpRole !== 'host' || !targets[i].isRemote) add(targets[i].team, targets[i].state === 'alive');
  return c;
}

// ---------- maç ----------
// ısınma bitti: ilk tur (tek başına oynayan ya da oda sahibi)
function casualBegin() {
  round = roundZero();
  round.on = true;
  matchScore.blue = matchScore.red = 0;
  cash = CASH_START;
  roundTimeFor(currentMap);
  for (var id in mpGuests) mpGuests[id].cash = CASH_START;
  localBots().forEach(function (t) { t.cash = CASH_START; });
  tacticsReset();
  casualStartRound();
}
function casualStop() {
  ctrlClear();
  casualRestoreSides();
  warm.on = false;
  round = roundZero();
  spawnForce = null; kitKeep = false;
  clearGuns(); bombReset(); specStop(); casualHud(); casualClockReset();
}
function casualSpots(team) {
  var all = (mapSpawns[team] && mapSpawns[team].length ? mapSpawns[team] : [teamSpawnDef(team)]).slice(0, 10), i, j, t, at = 0;
  for (i = all.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = all[i]; all[i] = all[j]; all[j] = t; }
  if (mapSpawns[team] && mapSpawns[team].length > 10) all = all.concat(mapSpawns[team].slice(10));
  return function () { return all[at++ % all.length]; };
}
function casualStartRound() {
  ctrlReleaseAll();                                  // kontrol edilen botlar kendilerine döner: game/player/control.js
  var fresh = round.n === 0 || round.flip;            // sıfırdan: herkes tabancayla başlar
  round.n++;
  round.id = ++roundSeq;
  round.fresh = fresh; round.flip = false;
  round.phase = 'freeze'; round.left = freezeTime(fresh);
  round.win = round.why = ''; round.planted = false; round.tock = 0;
  if (round.nextTeam) { sideEnter(round.nextTeam); round.nextTeam = ''; player.hp = 0; sideTell(); }
  mpHostTeamMoves();
  clearEffects(); clearGuns(); bombReset();
  assistLedger = {};
  var spot = { blue: casualSpots('blue'), red: casualSpots('red') };
  casualPlaceBots(fresh, spot);
  casualPlaceMe(spot[player.team](), fresh);
  mpHostPlaceGuests(fresh, spot);
  mpHostSendRound();                                 // konuk önce yeni turu, sonra bombayı ve takım konuşmasını alır
  bombGive();
  botsShop();
  mpHostSendCash();
  tacticsNewRound();
  casualRoundIntro(fresh);
  mvpRoundStart();
}
function casualPlaceMe(sp, fresh) {
  if (watching) { watchSit(); return; }
  kitKeep = !fresh && player.hp > 0;
  spawnForce = sp;
  respawn();
  spawnForce = null; kitKeep = false;
  specStop();
  updateHudHealth(); updateMapHud();
}
// botlar yeniden kurulmaz, yerlerine döner: adları, öldürmeleri ve paraları kalır
function casualPlaceBots(fresh, spot) {
  var bots = localBots(), n = { blue: 0, red: 0 }, nowS = performance.now() / 1000;
  bots.forEach(function (t) { n[t.team]++; });
  if (round.rebots || n.blue !== matchBots.blue || n.red !== matchBots.red) {
    round.rebots = false;
    var old = { blue: [], red: [] };
    bots.forEach(function (t) { old[t.team].push(t); });
    spawnBotsForMatch();
    mpRefreshAvatars();
    bots = localBots();
    bots.forEach(function (t) {
      var o = old[t.team].shift();
      t.cash = o ? o.cash : CASH_START;
      if (!o) { t.dead = true; t.state = 'down'; return; }
      t.name = o.name; t.kills = o.kills; t.deaths = o.deaths; t.assists = o.assists; t.mvp = o.mvp;
      t.kit = o.kit; t.armor = o.armor; t.helmet = o.helmet; t.cutter = o.cutter;
      if (o.state !== 'alive') t.state = 'down';
    });
  }
  bots.forEach(function (t) {
    var keep = !fresh && t.state === 'alive' && t.kit, armor = t.armor;
    t.spawnPos = spot[t.team]();
    t.spawnYaw = t.spawnPos.yaw;
    if (!keep) { botPoorKit(t); armor = t.armor; }
    else if (t.kit.pistol < 0) t.kit.pistol = mapRestricted() ? 4 : teamPistol(t.team);      // sen kontrol ederken tabancasını atmışsın
    reviveBotAtSpawn(t, nowS);
    t.armor = armor;
    t.target = null; t.cover = null; t.shyT = t.lostT = t.peekUntil = t.nextThink = 0; t.heardT = t.hurtT = -99;
    botRefill(t);
  });
}
// respawn() casual'da buradan giydirir
function casualKit() {
  var i;
  bought = [];
  if (!kitKeep) player.cutter = false;
  if (moneyOn()) {
    if (!kitKeep) {
      loadout.rifle = -1; loadout.pistol = teamPistol(player.team);
      player.armor = 0; player.helmet = false;
      nades.smoke = nades.flash = nades.he = 0;
    } else if (loadout.pistol < 0) loadout.pistol = teamPistol(player.team);      // sağ kaldın ama tabancanı atmışsın: tüfeğin olsa da her tura tabancayla başlarsın
  } else {                                        // serbest haritalar: seçtiğin silahlar hep seninle
    if (!kitKeep || loadout.rifle < 0) loadout.rifle = freePick.rifle;
    if (!kitKeep || loadout.pistol < 0) loadout.pistol = freePick.pistol;
    player.armor = 100; player.helmet = true;
    nades.smoke = 1; nades.flash = 2; nades.he = 1;
  }
  for (i = 0; i < WEAPONS.length; i++) { ammo[i] = WEAPONS[i].magSize; reserve[i] = WEAPONS[i].reserveMax; }
}

// ---------- her karede ----------
function casualTick(dt) {
  if (!casualOn() || !startedOnce || matchEnded || !round.on) return;
  tacticsTick(performance.now() / 1000);
  stepMyAct(dt);
  stepGuns(dt);
  bombTick(dt);
  if (!paused && !(round.phase === 'freeze' && round.n === 1 && loadOpen)) {
    if (!(round.phase === 'live' && round.planted)) round.left = Math.max(0, round.left - dt);      // bomba kurulunca turun değil bombanın süresi işler
    if (round.phase === 'freeze' && round.left <= 3 && Math.ceil(round.left) !== round.tock) { round.tock = Math.ceil(round.left); if (round.tock) playRoundTock(); }
    if (mpRole !== 'guest') casualJudge();
  }
  casualHud();
}
function casualJudge() {
  if (round.phase === 'freeze') {
    if (round.left <= 0) { casualGoLive(); mpHostSendRound(); }
    return;
  }
  if (round.phase === 'over') {
    if (round.left <= 0) casualNext();
    return;
  }
  var c = teamCounts(), atkUp = c[ATTACK].up > 0, defUp = c[DEFEND].up > 0;
  if (!c.blue.all || !c.red.all) {                 // karşıda hiç kimse yok (0 bot, arkadaş bekleniyor): tur bitmez, süre başa döner
    if (round.left <= 0) round.left = ROUND_TIME;
    if (mpHostWaiting('blue') && !c.blue.all || mpHostWaiting('red') && !c.red.all || (round.nextTeam && !c[round.nextTeam].all)) { round.n--; casualStartRound(); return; }
    if ((c.blue.all || c.red.all) && !atkUp && !defUp) casualWin(round.planted ? ATTACK : '', 'draw');      // yalnız sen vardın ve öldün: sıradaki tur
    return;
  }
  if (!defUp && atkUp) casualWin(ATTACK, 'kill');
  else if (round.planted) { if (!defUp) casualWin(ATTACK, 'kill'); }          // saldıranlar bitse de savunan bombayı imha etmek zorunda
  else if (!atkUp && defUp) casualWin(DEFEND, 'kill');
  else if (!atkUp && !defUp) casualWin(bombOn() ? DEFEND : '', 'draw');
  else if (round.left <= 0) {
    if (bombOn()) casualWin(DEFEND, 'time');
    else casualWin(c.blue.up === c.red.up ? '' : c.blue.up > c.red.up ? 'blue' : 'red', 'time');
  }
}
function casualGoLive() {
  round.phase = 'live'; round.left = ROUND_TIME;
  closeBuyMenu();
  playRoundGo();
}
// team boşsa tur berabere
function casualWin(team, why) {
  if (mpRole === 'guest' || round.phase !== 'live') return;
  round.phase = 'over'; round.left = ROUND_OVER;
  round.win = team; round.why = why;
  if (team) matchScore[team]++;
  payRound(team, why);
  tacticsRoundOver(team, why);
  casualRoundOutro();
  updateTeamScoreHud();
  mpHostSendRound();
  mvpGive(team, why);
}
function casualNext() {
  var total = roundGoal * 2 - 1;
  if (matchScore.blue >= roundGoal || matchScore.red >= roundGoal) { endMatch(txtNet('{0} tur kazanıldı', roundGoal)); return; }
  if (round.n >= total) { endMatch(txtNet('{0} tur oynandı', total)); return; }
  if (round.n === roundGoal - 1) casualSwapSides();
  casualStartRound();
}

// ---------- taraf değişimi ----------
// oyuncular ve botlar renk değiştirir, puan kişilerle birlikte gider: kırmızı hep saldıran, mavi hep savunan taraftır
function casualSwapSides() {
  ctrlReleaseAll();
  var s = matchScore.blue, b = matchBots.blue;
  matchScore.blue = matchScore.red; matchScore.red = s;
  matchBots.blue = matchBots.red; matchBots.red = b;
  matchTeam = player.team = otherTeam(player.team);
  if (round.nextTeam) round.nextTeam = otherTeam(round.nextTeam);
  localBots().forEach(function (t) { setAvatarTeam(t, otherTeam(t.team)); t.cash = CASH_START; });
  for (var id in mpGuests) { mpGuests[id].cash = CASH_START; mpHostFlip(mpGuests[id]); }
  cash = CASH_START;
  round.loss.blue = round.loss.red = 0;
  round.half = !round.half;
  round.flip = true;
  casualFlipped = !casualFlipped;
  mpHostTeamsFlipped();
}
var casualFlipped = false;         // maç başındaki taraflara göre değişmiş miyiz
// maç bitti ya da lobiye dönüldü: herkes seçtiği takıma geri döner
function casualRestoreSides() {
  if (!casualFlipped || mpRole === 'guest') { casualFlipped = false; return; }
  var b = matchBots.blue;
  matchBots.blue = matchBots.red; matchBots.red = b;
  matchTeam = player.team = otherTeam(matchTeam);
  for (var id in mpGuests) mpHostFlip(mpGuests[id]);
  casualFlipped = false;
  mpHostTeamsFlipped();
}

// ---------- yazılar ----------
var ROUND_WHY = {
  kill: txt('Karşı takımın hepsi öldü'), bomb: txt('Bomba patladı'), defuse: txt('Bomba imha edildi'), time: txt('Süre doldu'), draw: txt('Ayakta kimse kalmadı')
};
function casualRoundIntro(fresh) {
  if (watching) { roundBanner(fresh && round.n > 1 ? txt('TARAFLAR DEĞİŞTİ') : txt('TUR {0}', round.n), '', '', 4); return; }
  if (fresh && round.n > 1) {
    roundBanner(txt('TARAFLAR DEĞİŞTİ'), txt('Artık {0} · {1}', (player.team === 'blue' ? txt('mavi takımdasın') : txt('kırmızı takımdasın')), sideJob()), player.team, 6);
    chatAddSystem(txt('Taraflar değişti · {0} takımdasın', (player.team === 'blue' ? txt('mavi') : txt('kırmızı'))));
  } else roundBanner(txt('TUR {0}', round.n), sideJob(), '', 4);
}
function sideJob() {
  if (!bombOn()) return txt('Karşı takımın hepsini öldür');
  return player.team === ATTACK ? txt('Bombayı A ya da B bölgesine kur') : txt('A ve B bölgelerini koru');
}
function casualRoundOutro() {
  var mine = inTeam(round.win);
  roundBanner(round.win ? txt('{0} TAKIM TURU KAZANDI', txtUp(teamTr(round.win))) : txt('TUR BERABERE'),
    round.why === 'time' && !bombOn() ? (round.win ? txt('Süre doldu, ayakta daha çok kişisi var') : txt('Süre doldu, iki takım da eşit')) : ROUND_WHY[round.why] || '', round.win, ROUND_OVER);
  playRoundEnd(round.win && !watching ? (mine ? 1 : -1) : 0);
}
