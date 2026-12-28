/* BASIC-STRIKE · Oyuncu adı ve profil */
'use strict';

function sanitizeName(v) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
}

var NAME_MIN = 2;                       // en kısa ad; en uzunu sanitizeName içinde (16)
function hasPlayerName() { return userName.length >= NAME_MIN; }
function syncProfileUI() {
  if (playerNameEl && document.activeElement !== playerNameEl) playerNameEl.value = userName;
  if (profileNameEl) profileNameEl.textContent = userName || txt('AD GİRİLMEDİ');
  syncAvatarUI();
  syncNameHint();
}
function syncNameHint() {
  if (!nameHintEl) return;
  var bad = playerNameEl && sanitizeName(playerNameEl.value).length < NAME_MIN;
  nameHintEl.textContent = bad ? txt('Ad en az {0} karakter olmalı. Yazmazsan eski adın kalır.', NAME_MIN)
    : txt('Skor tablosunda, öldürme akışında ve çok oyunculu maçta görünür.');
  nameHintEl.classList.toggle('warn', !!bad);
}
// maça ya da odaya girmeden önce çağrılır: ad yoksa isim ekranını açar
function requireProfile() {
  if (hasPlayerName()) return true;
  showNameScreen();
  return false;
}
// geçersiz (çok kısa) ad kaydedilmez, eskisi kalır
function setUserName(v, persist) {
  var name = sanitizeName(v);
  if (name.length < NAME_MIN) { syncProfileUI(); return false; }
  userName = name;
  syncProfileUI();
  if (persist) persistSettings();
  return true;
}

if (playerNameEl) {
  playerNameEl.addEventListener('input', function () {
    setUserName(playerNameEl.value, false);
    syncNameHint();
  });
  playerNameEl.addEventListener('change', function () { setUserName(playerNameEl.value, true); });
  playerNameEl.addEventListener('blur', function () { setUserName(playerNameEl.value, true); });
  playerNameEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (setUserName(playerNameEl.value, true) && !startedOnce) startMatch();
    }
  });
}
if (playerNameSaveEl) playerNameSaveEl.addEventListener('click', function () {
  initAudio();
  setUserName(playerNameEl ? playerNameEl.value : '', true);
  playTick(700, 0.04, 0.03);
});
