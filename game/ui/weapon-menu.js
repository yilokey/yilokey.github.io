/* BASIC-STRIKE · Doğuş silahı
   Ölüyken tüfek ya da tabanca sınıfı seçme ve eldeki silahı değiştirme. Maçtaki seçim menüsü: buy-menu.js */
'use strict';

// --- doğum ekranı: tüfek / tabanca sınıfı seçimi ---
function chooseSpawnClass(cls) {
  if (cls !== 'rifle' && cls !== 'pistol') return false;
  spawnClass = cls;
  if (startedOnce && player.hp <= 0) {
    switchWeapon(cls === 'rifle' ? effectiveRifle() : effectivePistol(), true, true);
  }
  syncSpawnPick();
  return true;
}
function weaponName(idx) { return idx < 0 ? 'yok' : WEAPONS[idx].name; }
// hızlandıran silahta yüzdesi, öbürlerinde "normal hız"
function speedText(idx, plain, fast) {
  var k = idx < 0 ? 0 : Math.round(((WEAPONS[idx].speedMul || 1) - 1) * 100);
  return k ? txt(fast, weaponName(idx), k) : txt(plain, weaponName(idx));
}
function syncSpawnPick() {
  var els = document.querySelectorAll('#spawnpick .spawnbtn');
  var lockedMap = mapRestricted();
  for (var i = 0; i < els.length; i++) {
    var cls = els[i].getAttribute('data-class');
    els[i].classList.toggle('sel', cls === spawnClass);
    var sm = els[i].querySelector('small');
    if (sm) sm.textContent = cls === 'rifle'
      ? speedText(effectiveRifle(), '{0} · normal hız', '{0} · +%{1} hız')
      : speedText(effectivePistol(), '{0} · normal hız', '{0} · +%{1} hız');
  }
  var note = document.getElementById('spawnnote');
  if (note) {
    note.textContent = lockedMap ? txt('Bu haritada yalnızca AWP ve Deagle kullanılır.')
      : (spawnClass === 'rifle'
        ? speedText(effectiveRifle(), 'Tüfek: {0} · normal hız', 'Silah: {0} · +%{1} hız')
        : speedText(effectivePistol(), 'Silah: {0} · normal hız', 'Tabanca: {0} · +%{1} hız'));
  }
}

// oyuncunun tüfeğini ya da tabancasını değiştirir (dolu şarjörle)
function setLoadoutWeapon(idx) {
  idx = idx | 0;
  var w = WEAPONS[idx];
  if (!w || (w.cls !== 'rifle' && w.cls !== 'pistol') || !weaponAllowed(idx)) return false;
  loadout[w.cls] = idx;
  if (!moneyOn()) freePick[w.cls] = idx;
  if (idx === curW) reloading = false;
  uncocked[idx] = false;
  ammo[idx] = w.magSize;
  reserve[idx] = w.reserveMax;
  // tüfek hemen ele alınır; tabanca yalnızca elinde zaten tabanca varsa
  if (startedOnce && player.hp > 0) {
    if (w.cls === 'rifle' || currentWeapon().cls === 'pistol') switchWeapon(idx, false, true);
    else updateHudAmmo();
  }
  syncSpawnPick();
  return true;
}

var spawnBtns = document.querySelectorAll('#spawnpick .spawnbtn');
for (var sbI = 0; sbI < spawnBtns.length; sbI++) {
  (function (btn) {
    btn.addEventListener('click', function () {
      initAudio();
      chooseSpawnClass(btn.getAttribute('data-class'));
    });
  })(spawnBtns[sbI]);
}
