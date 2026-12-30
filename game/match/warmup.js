/* BASIC-STRIKE · Casual: ısınma
   Casual maç, herkes bağlanana kadar ısınmayla başlar: ölüm maçı gibi oynanır (ölünce hemen doğarsın, silah serbest),
   skor sayılmaz. Odadaki herkes bağlanınca süre WARM_READY saniyeye iner; zaten azsa kaldığı yerden sürer. Bitince
   öldürmeler sıfırlanır ve ilk tur başlar. O ana kadar bağlanamayan oyuncu tur sürerken gelirse takımını izler.
   Isınma sürerken casualOn() false döner, bu yüzden bütün kurallar ölüm maçınınkidir; mod için casualMode() sorulur.
   Kararı oda sahibi verir; konuklara 'warm' mesajı ile kalan süre gider. */
'use strict';

var WARM_TIME = 30;                // herkes bağlanana kadar en çok bu kadar (sn)
var WARM_READY = 12;               // herkes bağlanınca en çok bu kadar
var WARM_OLD = 10;                 // yüklemeyi bitirdiğini bildirmeyen ama oynayan konuk bu kadar sonra bağlı sayılır
/* left kalan süre · ready, all bağlanan ve beklenen oyuncu · at başladığı an · tellAt konuklara sıradaki bildirim */
var warm = { on: false, left: 0, ready: 0, all: 0, at: 0, tellAt: 0, tock: 0 };
var warmNet = null;                // konukta: oda sahibinin son kural paketindeki ısınma
var warmSkip = false;              // yarım kalan maç geri yükleniyor: ısınma yok

function warmPack() { return warm.on ? { left: +warm.left.toFixed(2), id: round.id } : null; }

// maç başladı ya da maçta harita değişti; doğuşlardan önce çağrılır
function warmBegin() {
  var guest = mpRole === 'guest', id, g;
  ctrlClear();
  round = roundZero();
  round.on = true;
  round.id = guest ? warmNet.id : roundSeq;            // ilk turun numarası bunun bir fazlası: geç kalan paketler ayıklanır
  warm.on = true;
  warm.left = guest ? warmNet.left : WARM_TIME;
  warm.ready = warm.all = warm.tellAt = warm.tock = 0;
  warm.at = performance.now();
  sideWish = ''; ctlSeq = 0;
  for (id in mpGuests) { g = mpGuests[id]; g.inAt = g.stAt = g.ctlSeq = 0; g.joined = false; g.nextTeam = ''; }
}
// yükleme ekranı kapanınca
function warmBanner() {
  roundBanner(txt('ISINMA'), warm.ready < warm.all ? txt('Oyuncular bekleniyor, skor sayılmaz') : txt('Maç birazdan başlıyor, skor sayılmaz'), '', 4);
}
function warmGoal() { return warm.ready < warm.all ? txt('ISINMA · {0}/{1} OYUNCU', warm.ready, warm.all) : txt('ISINMA'); }

// ---------- her karede ----------
function warmTick(dt) {
  if (!warm.on || !startedOnce || matchEnded || paused) return;
  if (mpRole !== 'guest') {
    if (loadOpen) return;
    warmCount();
  }
  warm.left = Math.max(0, warm.left - dt);
  var s = Math.ceil(warm.left);
  if (s <= 3 && s !== warm.tock) { warm.tock = s; if (s) playRoundTock(); }
  if (mpRole === 'guest') return;
  if (warm.left <= 0) warmEnd();
  else if (mpRole === 'host' && performance.now() >= warm.tellAt) warmTell(false);
}
// yüklemesini bitirip oyuna giren konuk bağlı sayılır
function warmIn(g, now) { return !!g.watch || !!g.inAt || (g.stAt > 0 && now - warm.at > WARM_OLD * 1000); }
function warmCount() {
  var now = performance.now(), n = 1, all = 1, id, was = warm.ready < warm.all || !warm.all;
  if (mpRole === 'host') for (id in mpGuests) { all++; if (warmIn(mpGuests[id], now)) n++; }
  if (n !== warm.ready || all !== warm.all) warm.tellAt = 0;
  warm.ready = n; warm.all = all;
  if (n < all || !was) return;
  warm.left = Math.min(warm.left, WARM_READY);
  if (all > 1) { warmReady(); warmTell(true); }
}
function warmTell(go) {
  warm.tellAt = performance.now() + 1000;
  mpBroadcast({ t: 'warm', left: +warm.left.toFixed(2), id: round.id, n: warm.ready, all: warm.all, go: go ? 1 : 0 });
}
function warmReady() {
  if (!loadOpen) roundBanner(txt('HERKES BAĞLANDI'), txt('Maç {0} saniye sonra başlıyor', Math.ceil(warm.left)), '', 4);
}
// konuk: oda sahibinden kalan süre
function warmMsg(m) {
  if (!warm.on || !startedOnce || matchEnded) return;
  round.id = m.id; warm.ready = m.n; warm.all = m.all;
  if (Math.abs(warm.left - m.left) > 0.3) warm.left = m.left;
  if (m.go) warmReady();
}

// ---------- bitiş ----------
// ısınmanın izleri silinir; hemen ardından tur kurulur
function warmLeave() {
  warm.on = false;
  round = roundZero();
  closeBuyMenu(true);
  stats.kills = stats.headshots = stats.deaths = stats.assists = stats.mvp = stats.k0 = 0;
  mvpNet = {}; assistLedger = {};
  clearKillFeed();
  casualClockReset();
  updateHudScore();
}
function warmEnd() {
  warmLeave();
  localBots().forEach(function (t) { t.kills = t.deaths = t.assists = t.mvp = t.k0 = 0; });
  for (var id in mpGuests) { var g = mpGuests[id]; g.kills = g.deaths = g.assists = g.mvp = g.k0 = 0; }
  casualBegin();                   // game/match/rounds.js
  warmShop();
}
// ilk turun silah menüsü kendiliğinden açılır; yükleme ekranı sürüyorsa kapanınca
function warmShop() { if (loadOpen) loadThenBuy = true; else if (!openBuyMenu(true) && lockWanted()) requestLock(true); }
