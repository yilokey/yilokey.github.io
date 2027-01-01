/* BASIC-STRIKE · Satın alma menüsü
   Maça girince açılan ve doğuş bölgesinde tuşla (B) çağrılan silah seçimi.
   Süre dolarsa verilecek silahlar harita dosyasındaki "buy" satırından gelir (yoksa DEFAULT_BUY).
   Casual'ın paralı haritalarında aynı menü fiyatları gösterir; fiyatlar ve kurallar: game/match/money.js */
'use strict';

var BUY_TIME = 15;                                  // maça girişte seçim süresi (sn)
var BUY_ITEMS = RIFLE_SLOTS.concat(PISTOL_SLOTS);   // 1, 2, 3… tuşlarının sırası
var DEFAULT_BUY = { blue: ['rifle2', 'pistol'], red: ['rifle', 'pistol'] };
var buyEndsAt = 0, buyPicked = {}, buyNoteUntil = 0, buyShownLeft = -1;

var buyMenuEl = document.getElementById('buyMenu');
var buyTitleEl = document.getElementById('buyTitle');
var buyTimeEl = document.getElementById('buyTime');
var buyBarEl = document.getElementById('buyBar');
var buyInfoEl = document.getElementById('buyInfo');
var buyHintEl = document.getElementById('buyHint'), buyCashEl = document.getElementById('buyCash');
var buyCards = [];

// ---------- otomatik seçim ----------
// haritanın bu takıma önerdiği silahlar
function recommendedLoadout(team) {
  if (mapRestricted()) return { rifle: 2, pistol: 4 };
  var all = (currentMap && currentMap.buy) || DEFAULT_BUY;
  var pair = all[team] || DEFAULT_BUY[team];
  var r = WEAPON_ORDER.indexOf(pair[0]), p = WEAPON_ORDER.indexOf(pair[1]);
  return { rifle: RIFLE_SLOTS.indexOf(r) >= 0 ? r : RIFLE_SLOTS[0], pistol: PISTOL_SLOTS.indexOf(p) >= 0 ? p : PISTOL_SLOTS[0] };
}
function loadoutText() {
  return [effectiveRifle(), effectivePistol()].filter(function (i) { return i >= 0; }).map(weaponName).join(' + ') || txt('yalnız bıçak');
}

// ---------- doğuş bölgesi ----------
// bölge genişliği haritanın büyüklüğüne göre: küçük haritada 4,5 m, büyüklerde en çok 11 m
function buyRadius() {
  var b = teamSpawnDef('blue'), r = teamSpawnDef('red');
  var d = Math.sqrt((b.x - r.x) * (b.x - r.x) + (b.z - r.z) * (b.z - r.z));
  return Math.max(4.5, Math.min(11, d * 0.2));
}
function inBuyZone() {
  if (!startedOnce || matchEnded || player.hp <= 0) return false;
  var spots = mapSpawns[player.team], R = buyRadius();
  if (!spots || !spots.length) spots = [teamSpawnDef(player.team)];
  for (var i = 0; i < spots.length; i++) {
    var dx = player.x - spots[i].x, dz = player.z - spots[i].z;
    if (dx * dx + dz * dz <= R * R) return true;
  }
  return false;
}
// yükleme ekranında ve ilk seçimde hasar alınmaz
function buyShield() { return loadOpen || (buyOpen && buyFirst) || roundFrozen(); }

// ---------- aç / kapat ----------
function openBuyMenu(first) {
  if (buyOpen || sideOpen || watching || !startedOnce || matchEnded || paused || menuOpen || consoleOpen || chatOpen) return false;
  if (mapRestricted()) {              // silahları sabit harita (AWP Lego 2): menü hiç açılmaz
    if (!first && player.hp > 0) { showBuyNote(txt('Bu haritada silahlar sabit: {0}', loadoutText())); uiSound('no'); }
    return false;
  }
  if (ctrlOn()) { showBuyNote(txt('Bot kontrol ederken satın alınmaz')); uiSound('no'); return false; }
  if (casualOn()) {
    first = false;                    // casual'da ayrı bir seçim süresi yok, tur başındaki bekleme var
    if (!roundCanBuy()) {
      if (player.hp > 0) showBuyNote(moneyOn() ? txt('Satın alma süresi bitti') : txt('Silah yalnız tur başında değişir'));
      uiSound('no');
      return false;
    }
  }
  if (!first && !inBuyZone()) {
    if (player.hp > 0) showBuyNote(txt('{0} için kendi doğuş bölgene dön', (moneyOn() ? txt('Satın almak') : txt('Silah değiştirmek'))));
    uiSound('no');
    return false;
  }
  buyOpen = true;
  buyFirst = !!first;
  buyPicked = {};
  buyEndsAt = performance.now() + BUY_TIME * 1000;
  buyShownLeft = -1;
  buyNoteUntil = 0;
  triggerHeld = false; triggerQueued = false; triggerHeavyQueued = false; dragging = false;
  if (scopeLevel) setScoped(false);
  hideScoreboard();
  setLockWait(false);
  freeLock();
  renderBuyMenu();
  if (buyMenuEl) {
    buyMenuEl.classList.toggle('first', buyFirst || casualOn());
    buyMenuEl.classList.toggle('money', moneyOn());
    buyMenuEl.classList.add('on');
  }
  updateBuyMenu();
  return true;
}
function closeBuyMenu(noRelock) {
  if (!buyOpen) return;
  var wasFirst = buyFirst;
  buyOpen = false; buyFirst = false;
  if (buyMenuEl) buyMenuEl.classList.remove('on');
  triggerHeld = false; triggerQueued = false; triggerHeavyQueued = false;
  if (wasFirst && player.hp > 0) player.protectUntil = duelMap() ? 0 : performance.now() / 1000 + SPAWN_PROTECT;
  if (!noRelock && !paused && !menuOpen && !consoleOpen) {
    dragFallback = false;
    requestLock(true);
  }
}
function toggleBuyMenu() { if (buyOpen) closeBuyMenu(); else openBuyMenu(false); }

function buyWeapon(idx) {
  if (!buyOpen) return false;
  if (moneyOn()) return buyFromShop(WEAPONS[idx].id);
  if (!setLoadoutWeapon(idx)) { uiSound('no'); return false; }
  buyPicked[WEAPONS[idx].cls] = true;
  uiSound('buy');
  renderBuyMenu();
  return true;
}
function buyFromShop(id) {
  uiSound(shopBuy(id) ? 'buy' : 'no');
  renderBuyMenu();
  return true;
}
// iade düğmesi: kartın içinde; karta sağ tık da iade eder
function buyBack(id) {
  uiSound(shopBack(id) ? 'sell' : 'no');
  renderBuyMenu();
}
function addBackTag(b, id) {
  var tag = document.createElement('i');
  tag.className = 'buyback';
  tag.addEventListener('click', function (e) { e.stopPropagation(); initAudio(); if (buyOpen) buyBack(id); });
  b.addEventListener('contextmenu', function (e) { e.preventDefault(); if (buyOpen && moneyOn() && refundOf(id)) buyBack(id); });
  b.appendChild(tag);
  return tag;
}
// kartların tuşu: 1…9, 0, sonra Q ve E (yürüme tuşu yapılmışsa o harf atlanır)
function buyKeyOf(i) {
  if (i < 10) return String((i + 1) % 10);
  return ['Q', 'E'].filter(function (k) { return BUY_WALK.indexOf(bindOf['Key' + k]) < 0; })[i - 10] || '';
}
// o an görünen kartlar; 1, 2, 3… tuşları bu sıraya göredir. Paralı modda yalnız takımının alabildikleri
function buyShown() {
  return buyCards.filter(function (c) { return moneyOn() ? shopSells(shopOf[c.id], player.team) : c.idx >= 0; });
}
// menü açıkken basılan tuş: işlendiyse true. Kartlardaki rakamlar değişmez
function buyMenuKey(code) {
  if (bindOf[code] === 'buy' || code === 'Escape' || code === 'Enter' || code === 'NumpadEnter') { closeBuyMenu(); return true; }
  var k = (/^(?:Digit|Numpad|Key)(\w)$/.exec(code) || [])[1], c = k && buyShown().filter(function (x, i) { return buyKeyOf(i) === k; })[0];
  if (c) { if (moneyOn()) buyFromShop(c.id); else buyWeapon(c.idx); return true; }
  return false;
}

// ---------- görünüm ----------
function showBuyNote(text) {
  if (!buyHintEl) return;
  buyHintEl.textContent = text;
  buyHintEl.classList.add('note');
  buyNoteUntil = performance.now() + 2600;
}
function buildBuyCards() {
  var cols = { rifle: document.getElementById('buyRifles'), pistol: document.getElementById('buyPistols') };
  BUY_ITEMS.forEach(function (idx, i) {
    var w = WEAPONS[idx], col = cols[w.cls];
    if (!col) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'buycard'; b.tabIndex = -1;
    b.setAttribute('data-buy', idx);
    b.innerHTML = txt('<kbd></kbd><span class="buyimg"><img alt=""></span><span class="buytxt"><b></b><small></small></span><em></em>');
    b.querySelector('kbd').textContent = i + 1;
    b.querySelector('b').textContent = w.name;
    b.querySelector('small').textContent = w.pellets ? txt('{0} × {1} hasar · {2} fişek', w.pellets, w.dmg, w.magSize) : txt('{0} hasar · {1} mermi', w.dmg, w.magSize);
    var img = b.querySelector('img');
    if (WEAPON_IMAGES[w.id]) img.src = WEAPON_IMAGES[w.id]; else img.style.display = 'none';
    b.addEventListener('click', function () { initAudio(); buyWeapon(idx); });
    col.appendChild(b);
    buyCards.push({ idx: idx, id: w.id, el: b, tag: b.querySelector('em'), back: addBackTag(b, w.id) });
  });
  SHOP.forEach(function (s) {                       // zırh ve bombalar: yalnız paralı modda görünür
    if (s.kind !== 'gear') return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'buycard'; b.tabIndex = -1;
    b.setAttribute('data-shop', s.id);
    b.innerHTML = '<kbd></kbd><span class="buytxt"><b></b><small></small></span><em></em>';
    b.querySelector('b').textContent = s.name;
    b.querySelector('small').textContent = s.note;
    b.addEventListener('click', function () { initAudio(); if (buyOpen) buyFromShop(s.id); });
    document.getElementById('buyGear').appendChild(b);
    buyCards.push({ idx: -1, id: s.id, el: b, tag: b.querySelector('em'), back: addBackTag(b, s.id) });
  });
}
function renderBuyMenu() {
  var shown = buyShown();
  buyCards.forEach(function (c) { c.el.style.display = shown.indexOf(c) < 0 ? 'none' : ''; c.el.classList.remove('canback'); });
  shown.forEach(function (c, i) { var k = c.el.querySelector('kbd'); k.textContent = buyKeyOf(i); k.style.visibility = buyKeyOf(i) ? '' : 'hidden'; });
  if (moneyOn()) { renderShop(shown); return; }
  for (var i = 0; i < buyCards.length; i++) {
    var c = buyCards[i], w = WEAPONS[c.idx];
    var mine = !!w && c.idx === (w.cls === 'rifle' ? effectiveRifle() : effectivePistol());
    if (!w) continue;
    var shut = !weaponAllowed(c.idx);
    c.el.classList.remove('poor');
    c.el.classList.toggle('sel', mine);
    c.el.classList.toggle('shut', shut);
    c.tag.textContent = mine ? txt('SENDE') : (shut ? txt('KAPALI') : '');
    c.el.title = shut ? txt('Bu haritada kullanılmaz') : '';
  }
  if (buyTitleEl) buyTitleEl.textContent = buyFirst ? txt('SİLAHINI SEÇ') : txt('SİLAH DEĞİŞTİR');
  if (buyInfoEl) {
    var picked = buyPicked.rifle || buyPicked.pistol;
    buyInfoEl.textContent = (buyFirst && !picked ? txt('Seçmezsen bununla başlarsın: ') : txt('Sende: ')) + loadoutText();
  }
}
// paralı menü: fiyatlar, para ve neyin alınamadığı
function renderShop(shown) {
  shown.forEach(function (c) {
    var why = shopBlock(c.id), s = shopOf[c.id], back = refundOf(c.id);
    c.el.classList.toggle('canback', !!back);
    if (back) c.back.textContent = txt('İADE {0}', cashText(back.price));
    c.el.classList.toggle('sel', why === txt('SENDE'));
    c.el.classList.toggle('poor', why === txt('PARA YETMEZ'));
    c.el.classList.remove('shut');
    c.el.title = why === txt('PARA YETMEZ') ? txt('Paran yetmiyor') : '';
    c.tag.textContent = why === txt('SENDE') ? why : cashText(shopPrice(c.id, player));
    if (s.max > 1) c.el.querySelector('small').textContent = txt('{0} · {1}/{2} sende', s.note, nades[c.id], s.max);
  });
  buyTitleEl.textContent = txt('SATIN AL');
  buyCashEl.textContent = cashText(cash);
  buyInfoEl.textContent = txt('Sende: ') + loadoutText();
}
// her karede: geri sayım, bölge denetimi ve ekrandaki küçük ipucu
function updateBuyMenu() {
  if (buyOpen) {
    if (player.hp <= 0) closeBuyMenu();
    else if (!inBuyZone() || (casualOn() && !roundCanBuy())) closeBuyMenu();
    else if (buyFirst || casualOn()) {
      var all = !casualOn() ? BUY_TIME : round.phase === 'freeze' ? freezeTime(round.fresh) : ROUND_BUY;
      var left = casualOn() ? (round.phase === 'freeze' ? round.left : round.left - ROUND_TIME + ROUND_BUY) : Math.max(0, (buyEndsAt - performance.now()) / 1000);
      if (buyBarEl) buyBarEl.style.width = Math.min(100, left / all * 100).toFixed(1) + '%';
      if (Math.ceil(left) !== buyShownLeft) {
        buyShownLeft = Math.ceil(left);
        if (buyTimeEl) buyTimeEl.textContent = txt('{0} sn', buyShownLeft);
      }
      if (left <= 0 && !casualOn()) {
        var auto = !buyPicked.rifle || !buyPicked.pistol;
        closeBuyMenu();
        if (auto) showBuyNote(txt('Süre doldu · verilen silahlar: {0}', loadoutText()));
      }
    }
  }
  if (!buyHintEl) return;
  var playing = startedOnce && !matchEnded && !paused && !menuOpen && !buyOpen && !sideOpen && !consoleOpen && !chatOpen;
  var text = '';
  if (playing && performance.now() < buyNoteUntil) text = buyHintEl.textContent;
  else {
    buyHintEl.classList.remove('note');
    if (playing && !locked && !dragFallback) text = lockTimer || lockBusy || escHeld ? '' : txt('Fareyi kilitlemek için bir tuşa bas ya da tıkla');
    else if (playing && hudAnyShown() && !watching && !mapRestricted() && !ctrlOn() && (!casualOn() || roundCanBuy()) && inBuyZone()) text = bindLabel('buy') + (moneyOn() ? txt(' · satın al') : txt(' · silah değiştir'));
  }
  if (buyHintEl.textContent !== text) buyHintEl.textContent = text;
  buyHintEl.style.display = text ? 'block' : 'none';
}

buildBuyCards();
if (buyMenuEl) {
  buyMenuEl.addEventListener('mousedown', function (e) { e.preventDefault(); });   // odak düğmede kalmasın
  document.getElementById('buyDone').addEventListener('click', function () { initAudio(); closeBuyMenu(); });
}
