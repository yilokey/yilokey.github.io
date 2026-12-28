/* BASIC-STRIKE · İsim ekranı
   Oyunu ilk kez açan oyuncudan isim ister. Geçerli bir isim girilmeden menüye geçilmez. */
'use strict';

var nameScreenEl = document.getElementById('nameScreen');
var nameScreenInputEl = document.getElementById('nameScreenInput');
var nameScreenOkEl = document.getElementById('nameScreenOk');
var nameScreenMsgEl = document.getElementById('nameScreenMsg');
var lobbyUiEl = document.getElementById('lobbyUI');

function syncNameScreen() {
  var len = sanitizeName(nameScreenInputEl.value).length;
  nameScreenOkEl.disabled = len < NAME_MIN;
  nameScreenMsgEl.textContent = len < NAME_MIN ? txt('En az {0} karakter yaz.', NAME_MIN) : txt('Sonra menüden değiştirebilirsin.');
}
function showNameScreen() {
  nameScreenInputEl.value = userName;
  syncNameScreen();
  nameScreenEl.classList.add('on');
  document.body.classList.add('naming');
  lobbyUiEl.inert = true;              // arkadaki menüye fareyle ya da Tab tuşuyla geçilemesin
  setTimeout(function () { nameScreenInputEl.focus(); }, 0);
}
function hideNameScreen() {
  nameScreenEl.classList.remove('on');
  document.body.classList.remove('naming');
  lobbyUiEl.inert = false;
}
function submitNameScreen() {
  initAudio();
  if (!setUserName(nameScreenInputEl.value, true)) {
    syncNameScreen();
    nameScreenInputEl.focus();
    playTick(300, 0.04, 0.04);
    return;
  }
  hideNameScreen();
  syncLobbyUI();
  playTick(700, 0.04, 0.03);
}

nameScreenEl.addEventListener('mousedown', function (e) {
  if (e.target !== nameScreenInputEl) e.preventDefault();    // boşluğa tıklanınca yazı imleci kaybolmasın
});
nameScreenInputEl.addEventListener('input', syncNameScreen);
nameScreenInputEl.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') { e.preventDefault(); submitNameScreen(); }
});
nameScreenOkEl.addEventListener('click', submitNameScreen);
