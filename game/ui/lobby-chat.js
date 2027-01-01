/* BASIC-STRIKE · Lobi sohbeti
   Odadayken ana menüde, OYNA kutusunun üstünde duran panel. Mesajlar chat.js'teki aynı listeden gelir.
   Görünüşü css/lobby-chat.css */
'use strict';

var lobbyChatMode = 'all';

// maçtaki takım yazıları, bot planları ve tur bilgileri lobiye taşınmaz; herkese yazılanlar kalır
function lobbyChatWants(e) { return !(e.inMatch && (e.sys || e.mode === 'team')); }
// liste alttan dolar (column-reverse): en yeni satır en başa eklenir, kaydırma kendiliğinden altta durur
function lobbyChatAdd(e) {
  if (!lobbyChatWants(e)) return;
  lobbyChatLogEl.insertBefore(chatBuildLine(e), lobbyChatLogEl.firstChild);
  while (lobbyChatLogEl.children.length > CHAT_HISTORY_MAX) lobbyChatLogEl.removeChild(lobbyChatLogEl.lastChild);
}
function syncLobbyChat() {
  lobbyChatLogEl.setAttribute('data-empty', txt('Odadakilere buradan yazabilirsin.'));
  var all = lobbyChatMode === 'all';
  lobbyChatCountEl.textContent = txt('{0} OYUNCU', mpLobbyPlayers().length);
  lobbyChatModeEl.textContent = all ? txt('HERKES') : txt('TAKIM');
  lobbyChatModeEl.setAttribute('aria-label', all ? txt('Herkese yazıyorsun, takıma geç') : txt('Takımına yazıyorsun, herkese geç'));
}
function lobbyChatReset() {
  lobbyChatLogEl.textContent = '';
  lobbyChatInputEl.value = '';
  lobbyChatMode = 'all';
}

lobbyChatModeEl.addEventListener('click', function () {
  lobbyChatMode = lobbyChatMode === 'all' ? 'team' : 'all';
  syncLobbyChat();
  lobbyChatInputEl.focus();
});
lobbyChatFormEl.addEventListener('submit', function (e) {
  e.preventDefault();
  if (chatSend(lobbyChatInputEl.value, lobbyChatMode)) lobbyChatLogEl.scrollTop = 0;
  lobbyChatInputEl.value = '';
  lobbyChatInputEl.focus();
});
lobbyChatInputEl.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') { e.stopPropagation(); lobbyChatInputEl.blur(); }
});
