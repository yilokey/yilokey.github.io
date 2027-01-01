/* BASIC-STRIKE · Casual botu: silah ve alışveriş
   Bot da oyuncu gibi para kazanır ve harcar. Takım parası yetiyorsa hep birlikte tam alışveriş yapar,
   yetmiyorsa o turu tabancayla geçirip para biriktirir. Fiyatlar: game/match/money.js */
'use strict';

/* t.kit: { rifle, pistol, nades } silahların sırası (-1 yok) · t.cash para · t.armor, t.helmet · t.cutter imha kiti */
function botKit(rifle, pistol) { return { rifle: rifle, pistol: pistol, nades: { smoke: 0, flash: 0, he: 0 } }; }
function botGunIdx(t) { return t.kit ? (t.kit.rifle >= 0 ? t.kit.rifle : t.kit.pistol) : -1; }
// elindeki en iyi silahı tutar
function botHoldGun(t) {
  var i = botGunIdx(t);
  t.gunId = i >= 0 ? WEAPONS[i].id : 'knife';
  if (t.curGunId !== t.gunId) t.gunAt = performance.now() / 1000 + cockTime(t.gunId);      // oyuncu gibi: silahını kurmadan ateş edemez
  setAvatarWeapon(t, t.gunId, true);
}
// tur başı: paralı haritada yalnız tabanca, serbest haritada her şey tamam
function botPoorKit(t) {
  t.cutter = false;
  if (moneyOn()) {
    t.kit = botKit(-1, teamPistol(t.team));
    t.armor = 0; t.helmet = false;
  } else {
    var awp = mapRestricted() || Math.random() < 0.14, light = Math.random() < 0.2;
    t.kit = botKit(awp ? 2 : light ? botLightGun(t) : teamRifle(t.team), mapRestricted() || Math.random() < 0.3 ? 4 : teamPistol(t.team));
    t.armor = 100; t.helmet = true;
  }
}
// doğunca: şarjör dolu, serbest haritada bombalar yenilenir
function botRefill(t) {
  if (!moneyOn()) { t.kit.nades = { smoke: 1, flash: 1, he: 1 }; t.armor = 100; t.helmet = true; }
  t.toss = null; t.busy = ''; t.busyT = 0; t.netPrime = 0; t.target = null; t.nav = null; t.cover = null;
  botForget(t);
  t.lastSeenT = 0; t.peekUntil = 0; t.shyT = 0; t.tossAt = 0; t.nextPlan = 0; t.taskKey = ''; t.task = null; t.protectUntil = 0;
  botHoldGun(t);
  botFillMag(t);
  setAvatarGunVisible(t, true);
  drawBotBar(t);
}

// takımının hafif taramalısı ya da pompalı
function botLightGun(t) { return WEAPON_ORDER.indexOf(Math.random() < 0.3 ? 'shotgun' : t.team === ATTACK ? 'smg2' : 'smg'); }
function botLight(t) { return t.kit.rifle >= 0 && !!WEAPONS[t.kit.rifle].light; }
function botPay(t, n) { if (t.cash < n) return false; t.cash -= n; return true; }
function botBuyArmor(t) {
  if (t.armor >= 100 && t.helmet) return;
  if (t.armor >= 100) { if (botPay(t, HELM_ONLY)) t.helmet = true; return; }
  if (botPay(t, shopOf.helm.price)) { t.armor = 100; t.helmet = true; }
  else if (botPay(t, shopOf.vest.price)) t.armor = 100;
}
function botBuyCutter(t, chance) { if (t.team === DEFEND && bombOn() && !t.cutter && Math.random() < chance && botPay(t, shopOf.kit.price)) t.cutter = true; }
function botBuyNades(t, keep) {
  var want = t.team === ATTACK ? ['flash', 'smoke', 'he', 'flash'] : ['smoke', 'he', 'flash'];
  want.forEach(function (id) {
    if (t.kit.nades[id] < shopOf[id].max && t.cash - shopOf[id].price >= keep && Math.random() < 0.8) { t.cash -= shopOf[id].price; t.kit.nades[id]++; }
  });
}
function botsShop() {
  if (!moneyOn()) return;
  ['blue', 'red'].forEach(function (team) {
    var bots = localBots().filter(function (t) { return t.team === team; });
    if (!bots.length) return;
    var gun = team === ATTACK ? 'rifle' : 'rifle2', price = shopOf[gun].price, first = round.n === 1 || round.n === roundGoal, ready = 0, awp = false;
    var cheap = Math.random() < 0.4;                   // tüfeğe para yetmiyorsa bu tur hep birlikte hafif silah mı, tasarruf mu
    bots.forEach(function (t) { if ((t.kit.rifle >= 0 && !botLight(t)) || t.cash >= price + 650) ready++; });
    // devre bitiyor ya da maç gidiyorsa para saklamanın anlamı yok
    var last = round.n === roundGoal - 1 || matchScore[otherTeam(team)] === roundGoal - 1, all = ready >= bots.length * 0.6;
    bots.forEach(function (t) {
      if (first) {                                     // tabanca turu
        if (Math.random() < 0.55) botBuyArmor(t); else { botBuyCutter(t, 0.4); botBuyNades(t, 0); }
        return;
      }
      var has = t.kit.rifle >= 0, idx;
      if ((!has || botLight(t)) && (all || last) && t.cash >= price + (all ? 650 : 0)) {
        if (has) botTossGun(t, 'rifle');                 // hafif silahı bırakır, tüfeğe geçer
        if (!awp && t.cash >= shopOf.sniper.price + 1000 && Math.random() < 0.4) { awp = true; t.cash -= shopOf.sniper.price; t.kit.rifle = 2; }
        else { t.cash -= price; t.kit.rifle = WEAPON_ORDER.indexOf(gun); }
        has = true;
      }
      if (!has && (last || cheap)) {                     // hafif taramalı ya da pompalı; zırha da para kalsın
        idx = botLightGun(t);
        if (t.cash >= shopOf[WEAPONS[idx].id].price + (last ? 0 : 650)) { t.cash -= shopOf[WEAPONS[idx].id].price; t.kit.rifle = idx; has = true; }
      }
      if (has) {
        botBuyArmor(t);
        botBuyCutter(t, 0.6);
        if (t.kit.rifle === 2 && t.kit.pistol !== 4 && t.cash > 2500 && botPay(t, shopOf.pistol2.price)) t.kit.pistol = 4;
        botBuyNades(t, last ? 0 : 300);
      } else if (last || t.cash >= price + 2400) {     // yarım alışveriş: Deagle ve zırh
        if (t.kit.pistol !== 4 && botPay(t, shopOf.pistol2.price)) t.kit.pistol = 4;
        botBuyArmor(t); botBuyCutter(t, 0.4); botBuyNades(t, 0);
      }
    });
    bots.forEach(function (t) { botHoldGun(t); botFillMag(t); drawBotBar(t); });
  });
}

// ---------- yerdeki silahlar ----------
function botTakeGun(t, g) {
  var cls = WEAPONS[g.w].cls;
  if (t.kit[cls] >= 0) botTossGun(t, cls);
  t.kit[cls] = g.w;
  removeGun(g.id);
  mpBroadcast({ t: 'took', id: g.id });
  botHoldGun(t);
  t.clip = Math.min(g.a || 0, botMagSize(t));
}
function botTossGun(t, cls) {
  var idx = t.kit[cls], p = t.group.position, held = WEAPONS[idx].id === t.gunId, o = gunToss(p.x, p.y + 1.0, p.z, t.group.rotation.y + 0.5, 1.4);
  o.w = idx; o.a = held ? Math.max(0, t.clip) : WEAPONS[idx].magSize; o.r = WEAPONS[idx].reserveMax; o.by = botKey(t);
  t.kit[cls] = -1;
  tossGun(o);
}
// ölen botun silahı yere düşer
function botDropOnDeath(t) {
  if (!casualOn() || !t.kit) return;
  if (t.kit.rifle >= 0) botTossGun(t, 'rifle'); else if (t.kit.pistol >= 0) botTossGun(t, 'pistol');
  setAvatarGunVisible(t, false);
  t.kit = null;
}
// tabancayla kalan bot yakındaki büyük silahı, hafif silahlı bot yakındaki tüfeği almak ister; alınacak silah varsa döner
function botGunNear(t, range) {
  if (!t.kit || (t.kit.rifle >= 0 && !botLight(t)) || mapRestricted()) return null;
  for (var i = 0, best = null, bd = range; i < guns.length; i++) {
    var g = guns[i], p = g.mesh.position;
    if (!g.rest || p.y > 0.6 || WEAPONS[g.w].cls !== 'rifle' || (t.kit.rifle >= 0 && WEAPONS[g.w].light)) continue;
    var d = distTo(t, p.x, p.z);
    if (d < bd) { bd = d; best = g; }
  }
  return best || null;
}
