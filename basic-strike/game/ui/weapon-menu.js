/* BASIC-STRIKE · Silahlar ekranı
   Menüdeki silah inceleme kartları ve eldeki silahı değiştirme. Maçtaki seçim menüsü: buy-menu.js */
'use strict';

function updateLoadoutDetail() {
  var w = WEAPONS[menuWeapon];
  if (!w) return;
  if (loadoutNameEl) loadoutNameEl.textContent = w.name;
  if (loadoutTagEl) loadoutTagEl.textContent = WEAPON_TAGS[w.id] || '';
  if (loadoutDmgEl) loadoutDmgEl.textContent = w.dmg;
  if (loadoutRpmEl) loadoutRpmEl.textContent = w.rpm;
  if (loadoutMagEl) loadoutMagEl.textContent = w.magSize;
  var bars = document.querySelectorAll('#loadoutBars i'), vals = WEAPON_BARS[w.id] || [];
  for (var b = 0; b < bars.length; b++) bars[b].style.setProperty('--v', (vals[b] || 0) + '%');
  if (loadoutNoteEl) loadoutNoteEl.textContent = WEAPON_NOTES[w.id] || '';
  var img = WEAPON_IMAGES[w.id];
  if (wshowImageEl && img && wshowImageEl.getAttribute('src') !== img) {
    wshowImageEl.setAttribute('src', img);
    wshowImageEl.setAttribute('alt', w.name);
  }
}
function syncWeaponCards() {
  for (var i = 0; i < wcards.length; i++) {
    var wi = parseInt(wcards[i].getAttribute('data-w'), 10);
    wcards[i].classList.toggle('sel', wi === menuWeapon);
  }
  updateLoadoutDetail();
}

// --- doğum ekranı: tüfek / tabanca sınıfı seçimi ---
function chooseSpawnClass(cls) {
  if (cls !== 'rifle' && cls !== 'pistol') return false;
  spawnClass = cls;
  if (startedOnce && player.hp <= 0) {
    switchWeapon(cls === 'rifle' ? effectiveRifle() : effectivePistol(), true, true);
  }
  syncSpawnPick();
  playTick(700, 0.04, 0.03);
  return true;
}
function weaponName(idx) { return idx < 0 ? 'yok' : WEAPONS[idx].name; }
function syncSpawnPick() {
  var els = document.querySelectorAll('#spawnpick .spawnbtn');
  var lockedMap = mapRestricted();
  for (var i = 0; i < els.length; i++) {
    var cls = els[i].getAttribute('data-class');
    els[i].classList.toggle('sel', cls === spawnClass);
    var sm = els[i].querySelector('small');
    if (sm) sm.textContent = cls === 'rifle'
      ? txt('{0} · normal hız', weaponName(effectiveRifle()))
      : txt('{0} · +%10 hız', weaponName(effectivePistol()));
  }
  var note = document.getElementById('spawnnote');
  if (note) {
    note.textContent = lockedMap ? txt('Bu haritada yalnızca AWP ve Deagle kullanılır.')
      : (spawnClass === 'rifle'
        ? txt('Tüfek: {0} · normal hız', weaponName(effectiveRifle()))
        : txt('Tabanca: {0} · +%10 hız', weaponName(effectivePistol())));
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

// --- menüdeki inceleme kartları ---
function showWeaponInfo(idx) {
  if (!WEAPONS[idx]) return false;
  menuWeapon = idx;
  syncWeaponCards();
  return true;
}

wcards.forEach(function (btn) {
  btn.addEventListener('click', function () {
    initAudio();
    var wi = parseInt(btn.getAttribute('data-w'), 10);
    if (showWeaponInfo(wi)) playTick(700, 0.04, 0.03);
  });
});
var spawnBtns = document.querySelectorAll('#spawnpick .spawnbtn');
for (var sbI = 0; sbI < spawnBtns.length; sbI++) {
  (function (btn) {
    btn.addEventListener('click', function () {
      initAudio();
      chooseSpawnClass(btn.getAttribute('data-class'));
    });
  })(spawnBtns[sbI]);
}
