/* BASIC-STRIKE · Satın alma menüsü
   Maça girince açılan ve doğuş bölgesinde tuşla (B) çağrılan silah seçimi.
   Süre dolarsa verilecek silahlar harita dosyasındaki "buy" satırından gelir (yoksa DEFAULT_BUY). */
'use strict';

var BUY_TIME = 15;                                  // maça girişte seçim süresi (sn)
var BUY_ITEMS = RIFLE_SLOTS.concat(PISTOL_SLOTS);   // 1, 2, 3… tuşlarının sırası
var DEFAULT_BUY = { blue: ['rifle', 'pistol'], red: ['rifle2', 'pistol'] };
var buyEndsAt = 0, buyPicked = {}, buyNoteUntil = 0, buyShownLeft = -1;

var buyMenuEl = document.getElementById('buyMenu');
var buyTitleEl = document.getElementById('buyTitle');
var buyTimeEl = document.getElementById('buyTime');
var buyBarEl = document.getElementById('buyBar');
var buyInfoEl = document.getElementById('buyInfo');
var buyHintEl = document.getElementById('buyHint');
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
function loadoutText() { return WEAPONS[effectiveRifle()].name + ' + ' + WEAPONS[effectivePistol()].name; }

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
function buyShield() { return loadOpen || (buyOpen && buyFirst); }

// ---------- aç / kapat ----------
function openBuyMenu(first) {
  if (buyOpen || !startedOnce || matchEnded || paused || menuOpen || consoleOpen || chatOpen) return false;
  if (!first && !inBuyZone()) {
    if (player.hp > 0) showBuyNote('Silah değiştirmek için kendi doğuş bölgene dön');
    playTick(300, 0.04, 0.04);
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
    buyMenuEl.classList.toggle('first', buyFirst);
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
  if (!setLoadoutWeapon(idx)) { playTick(300, 0.03, 0.03); return false; }
  buyPicked[WEAPONS[idx].cls] = true;
  playTick(700, 0.04, 0.03);
  renderBuyMenu();
  return true;
}
// menü açıkken basılan tuş: işlendiyse true. Kartlardaki 1-6 değişmez
function buyMenuKey(code) {
  if (bindOf[code] === 'buy' || code === 'Escape' || code === 'Enter' || code === 'NumpadEnter') { closeBuyMenu(); return true; }
  var n = parseInt((/^(?:Digit|Numpad)(\d)$/.exec(code) || [])[1], 10);
  if (n >= 1 && n <= BUY_ITEMS.length) { buyWeapon(BUY_ITEMS[n - 1]); return true; }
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
    b.innerHTML = '<kbd></kbd><span class="buyimg"><img alt=""></span><span class="buytxt"><b></b><small></small></span><em></em>';
    b.querySelector('kbd').textContent = i + 1;
    b.querySelector('b').textContent = w.name;
    b.querySelector('small').textContent = w.dmg + ' hasar · ' + w.magSize + ' mermi';
    var img = b.querySelector('img');
    if (WEAPON_IMAGES[w.id]) img.src = WEAPON_IMAGES[w.id]; else img.style.display = 'none';
    b.addEventListener('click', function () { initAudio(); buyWeapon(idx); });
    col.appendChild(b);
    buyCards.push({ idx: idx, el: b, tag: b.querySelector('em') });
  });
}
function renderBuyMenu() {
  for (var i = 0; i < buyCards.length; i++) {
    var c = buyCards[i], w = WEAPONS[c.idx];
    var mine = c.idx === (w.cls === 'rifle' ? effectiveRifle() : effectivePistol());
    var shut = !weaponAllowed(c.idx);
    c.el.classList.toggle('sel', mine);
    c.el.classList.toggle('shut', shut);
    c.tag.textContent = mine ? 'SENDE' : (shut ? 'KAPALI' : '');
    c.el.title = shut ? 'Bu haritada kullanılmaz' : '';
  }
  if (buyTitleEl) buyTitleEl.textContent = buyFirst ? 'SİLAHINI SEÇ' : 'SİLAH DEĞİŞTİR';
  if (buyInfoEl) {
    var picked = buyPicked.rifle || buyPicked.pistol;
    buyInfoEl.textContent = (buyFirst && !picked ? 'Seçmezsen bununla başlarsın: ' : 'Sende: ') + loadoutText();
  }
}
// her karede: geri sayım, bölge denetimi ve ekrandaki küçük ipucu
function updateBuyMenu() {
  if (buyOpen) {
    if (player.hp <= 0) closeBuyMenu();
    else if (!inBuyZone()) closeBuyMenu();
    else if (buyFirst) {
      var left = Math.max(0, (buyEndsAt - performance.now()) / 1000);
      if (buyBarEl) buyBarEl.style.width = (left / BUY_TIME * 100).toFixed(1) + '%';
      if (Math.ceil(left) !== buyShownLeft) {
        buyShownLeft = Math.ceil(left);
        if (buyTimeEl) buyTimeEl.textContent = buyShownLeft + ' sn';
      }
      if (left <= 0) {
        var auto = !buyPicked.rifle || !buyPicked.pistol;
        closeBuyMenu();
        if (auto) showBuyNote('Süre doldu · verilen silahlar: ' + loadoutText());
      }
    }
  }
  if (!buyHintEl) return;
  var playing = startedOnce && !matchEnded && !paused && !menuOpen && !buyOpen && !consoleOpen && !chatOpen;
  var text = '';
  if (playing && performance.now() < buyNoteUntil) text = buyHintEl.textContent;
  else {
    buyHintEl.classList.remove('note');
    if (playing && !locked && !dragFallback) text = lockTimer || lockBusy || escHeld ? '' : 'Fareyi kilitlemek için bir tuşa bas ya da tıkla';
    else if (playing && hudShow.help && inBuyZone()) text = bindLabel('buy') + ' · silah değiştir';
  }
  if (buyHintEl.textContent !== text) buyHintEl.textContent = text;
  buyHintEl.style.display = text ? 'block' : 'none';
}

buildBuyCards();
if (buyMenuEl) {
  buyMenuEl.addEventListener('mousedown', function (e) { e.preventDefault(); });   // odak düğmede kalmasın
  document.getElementById('buyDone').addEventListener('click', function () { initAudio(); closeBuyMenu(); });
}
