/* BASIC-STRIKE · Casual: para ve dükkân
   Fiyatlar, tur ve öldürme parası, satın alma. Hangi takımın hangi silahı alabildiği de burada.
   Menünün görünüşü: game/ui/buy-menu.js · Botların alışverişi: game/bots/bot-shop.js */
'use strict';

var CASH_START = 800, CASH_MAX = 16000;
var CASH_WIN = 3250, CASH_WIN_BOMB = 3500;                             // turu kazanana; bombayla (patlatarak ya da imha ederek) kazanana
var CASH_LOSS = 1400, CASH_LOSS_STEP = 500, CASH_LOSS_MAX = 3400;      // kaybedene; üst üste kaybettikçe artar
var CASH_JOB = 300;                // bombayı kurana ya da imha edene
var CASH_PLANTED = 800;            // bombayı kurup yine de kaybeden takıma
var CASH_KILL = 300, CASH_KILL_BY = { sniper: 100, knife: 1500 };      // öldürme; AWP ve bıçakta farklı

/* kind gun: silah (id silahın adı), gear: zırh, bomba ve kit · team: yalnız bu takım alır · max: en çok kaç tane taşınır · bomb: yalnız bomba imhalı haritada satılır */
var SHOP = [
  { id: 'rifle', kind: 'gun', price: 2700, team: ATTACK },
  { id: 'rifle2', kind: 'gun', price: 3100, team: DEFEND },
  { id: 'sniper', kind: 'gun', price: 4750 },
  { id: 'smg', kind: 'gun', price: 1250, team: DEFEND },
  { id: 'smg2', kind: 'gun', price: 1050, team: ATTACK },
  { id: 'shotgun', kind: 'gun', price: 1300 },
  { id: 'glock', kind: 'gun', price: 200, team: ATTACK },
  { id: 'pistol', kind: 'gun', price: 200, team: DEFEND },
  { id: 'pistol2', kind: 'gun', price: 700 },
  { id: 'vest', kind: 'gear', price: 650, name: txt('Zırh'), note: txt('gövdeyi korur') },
  { id: 'helm', kind: 'gear', price: 1000, name: txt('Zırh + kask'), note: txt('gövdeyi ve kafayı korur') },
  { id: 'he', kind: 'gear', price: 300, max: 1, name: txt('El bombası'), note: txt('yakındakilere hasar verir') },
  { id: 'flash', kind: 'gear', price: 200, max: 2, name: txt('Flaş bombası'), note: txt('bakanı kör eder') },
  { id: 'smoke', kind: 'gear', price: 300, max: 1, name: txt('Sis bombası'), note: txt('görüşü kapatır') },
  { id: 'kit', kind: 'gear', price: 400, team: DEFEND, bomb: true, name: txt('İmha kiti'), note: txt('bombayı 10 yerine 6 saniyede imha eder') }
];
var HELM_ONLY = 350;               // zırhı zaten dolu olana kask
var shopOf = {};
SHOP.forEach(function (s) { shopOf[s.id] = s; });

var cash = CASH_START;
var mateCash = {};                 // konukta: takım arkadaşlarının parası, oda sahibinden gelir (skor tablosu)

function teamPistol(team) { return WEAPON_ORDER.indexOf(team === DEFEND ? 'pistol' : 'glock'); }
function teamRifle(team) { return WEAPON_ORDER.indexOf(team === DEFEND ? 'rifle2' : 'rifle'); }
function shopSells(s, team) { return (!s.team || s.team === team) && (!s.bomb || bombOn()); }
function cashText(n) { return '$' + n; }

// ---------- kazanma ----------
function cashAdd(n, why) {
  if (!moneyOn() || !n) return;
  var was = cash;
  cash = Math.max(0, Math.min(CASH_MAX, cash + n));
  if (cash !== was) cashShow(cash - was, why);
}
// key: 'me', 'p:<oyuncu kimliği>' ya da bot kaydı (yalnız tek başına oynayan ve oda sahibi)
function payOne(key, n, why) {
  if (!moneyOn() || mpRole === 'guest') return;
  if (key === 'me') { cashAdd(n, why); return; }
  if (typeof key === 'object') { key.cash = Math.max(0, Math.min(CASH_MAX, (key.cash || 0) + n)); return; }
  var rec = mpGuests[key.slice(2)];
  if (!rec) return;
  rec.cash = Math.max(0, Math.min(CASH_MAX, (rec.cash || 0) + n));
  mpSendTo(rec.id, { t: 'cash', c: rec.cash, add: n, why: why });
}
function payTeam(team, n, why) {
  if (inTeam(team)) payOne('me', n, why);
  for (var id in mpGuests) if (mpGuests[id].team === team) payOne('p:' + id, n, why);
  localBots().forEach(function (t) { if (t.team === team) payOne(t, n); });
}
// öldürme parası; takım arkadaşını vuran aynı kadar kaybeder
function payKill(key, weaponId, own) {
  if (!moneyOn() || !round.on) return;
  payOne(key, own ? -CASH_KILL : CASH_KILL_BY[weaponId] || CASH_KILL, own ? txtNet('takım arkadaşını vurdun') : txtNet('öldürme'));
}
function payRound(win, why) {
  ['blue', 'red'].forEach(function (team) {
    if (team === win) {
      round.loss[team] = Math.max(0, round.loss[team] - 1);
      payTeam(team, why === 'bomb' || why === 'defuse' ? CASH_WIN_BOMB : CASH_WIN, txtNet('tur kazanıldı'));
      return;
    }
    var n = Math.min(CASH_LOSS_MAX, CASH_LOSS + CASH_LOSS_STEP * round.loss[team]);
    round.loss[team] = Math.min(4, round.loss[team] + 1);
    if (team === ATTACK && round.planted) n += CASH_PLANTED;
    payTeam(team, n, win ? txtNet('tur kaybedildi') : txtNet('tur berabere'));
  });
}

// ---------- satın alma ----------
// who: { armor, helmet } taşıyan herkes (oyuncu, bot, bağlı oyuncunun kaydı)
function shopPrice(id, who) { return id === 'helm' && who.armor >= 100 && !who.helmet ? HELM_ONLY : shopOf[id].price; }
// alamamanın nedeni; alınabiliyorsa boş
function shopBlock(id) {
  var s = shopOf[id];
  if (!s || !shopSells(s, player.team)) return 'yok';
  if (s.kind === 'gun') { if (loadout[WEAPON_DEFS[id].def.cls] === WEAPON_ORDER.indexOf(id)) return txt('SENDE'); }
  else if (id === 'vest') { if (player.armor >= 100) return txt('SENDE'); }
  else if (id === 'helm') { if (player.armor >= 100 && player.helmet) return txt('SENDE'); }
  else if (id === 'kit') { if (player.cutter) return txt('SENDE'); }
  else if (nades[id] >= s.max) return txt('SENDE');
  var back = s.kind === 'gun' ? refundSwap(id) : null;          // yerine geçeceği silah iade edilecek
  if (cash + (back ? back.price : 0) < shopPrice(id, player)) return txt('PARA YETMEZ');
  return '';
}
function shopBuy(id) {
  if (!moneyOn() || player.hp <= 0 || ctrlOn() || !roundCanBuy() || !inBuyZone() || shopBlock(id)) return false;
  var s = shopOf[id], price = shopPrice(id, player), idx, cls, back, old = -1;
  if (s.kind === 'gun') {                                        // elindekini de bu tur aldıysan önce o iade edilir
    idx = WEAPON_ORDER.indexOf(id); cls = WEAPONS[idx].cls; back = refundSwap(id);
    if (back) {
      old = back.old;
      if (old === idx) return shopBack(back.id);
      shopBack(back.id, true);
    }
  }
  cash -= price;
  cashShow(-price);
  if (s.kind === 'gun') {
    if (loadout[cls] >= 0) { old = loadout[cls]; dropGun(old, true); }          // eskisi yere düşer, bir arkadaşın alabilir
    boughtAdd(bought, id, price, player, old);
    setLoadoutWeapon(idx);
  } else if (isArmor(id)) {
    boughtAdd(bought, id, price, player);
    player.armor = 100;
    if (id === 'helm') player.helmet = true;
    updateHudHealth();
  } else if (id === 'kit') {
    boughtAdd(bought, id, price, player);
    player.cutter = true;
    updateHudHealth();
  } else {
    boughtAdd(bought, id, price, player);
    nades[id]++;
    updateHudNades(); updateHudAmmo();
  }
  if (mpRole === 'guest') mpSendHost({ t: 'buy', i: id });
  return true;
}
