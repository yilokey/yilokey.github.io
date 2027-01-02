/* BASIC-STRIKE · Sohbet
   Maçta takım (U) ve herkes (Y) sohbeti. Ana menüdeki panel: lobby-chat.js */
'use strict';

function chatSanitize(t) {
  return String(t || '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
}
function chatAllowed() {
  return startedOnce && !paused && !menuOpen && !consoleOpen && overlayEl.style.display !== 'flex';
}

var chatHistory = [];            // son mesajlar (sohbet açılınca tekrar gösterilir)
var chatMatchNo = 0;             // yazı hangi maçta geldi: önceki maçınkiler oynarken geri çıkmaz
var chatFadeTimers = [];
var CHAT_HISTORY_MAX = 60;
var CHAT_SHOW = 4, CHAT_SHOW_MS = 8000;      // oynarken en çok kaç mesaj, ne kadar süre görünür

function chatClearFadeTimers() {
  for (var i = 0; i < chatFadeTimers.length; i++) clearTimeout(chatFadeTimers[i]);
  chatFadeTimers = [];
}
function chatBuildLine(e) {
  var line = document.createElement('div');
  if (e.sys) {
    line.className = 'chatline sys';
    var st = document.createElement('span');
    st.className = 'chat-sys';
    st.textContent = e.text;
    line.appendChild(st);
    return line;
  }
  line.className = 'chatline' + (e.mode === 'team' ? ' team' : '');
  var tag = document.createElement('span');
  tag.className = 'chat-tag';
  tag.textContent = e.mode === 'team' ? (e.team ? txt('TAKIM') : txt('İZLEYİCİ')) : txt('HERKES');
  var nm = document.createElement('span');
  nm.className = 'chat-name ' + (e.isYou ? 'you' : e.team || 'spec');
  nm.textContent = e.name || txt('OYUNCU');
  var tx = document.createElement('span');
  tx.className = 'chat-text';
  tx.textContent = ': ' + e.text;
  line.appendChild(tag); line.appendChild(nm); line.appendChild(tx);
  return line;
}
function chatFadeLine(line, delay) {
  chatFadeTimers.push(setTimeout(function () {
    line.classList.add('out');
    chatFadeTimers.push(setTimeout(function () {
      if (line.parentNode) line.parentNode.removeChild(line);
    }, 400));
  }, delay));
}
function chatRestoreTransient() {
  if (!chatLogEl) return;
  chatClearFadeTimers();
  chatLogEl.classList.remove('open');
  chatLogEl.innerHTML = '';
  var start = Math.max(0, chatHistory.length - CHAT_SHOW);
  while (start < chatHistory.length && chatHistory[start].match !== chatMatchNo) start++;
  for (var i = start; i < chatHistory.length; i++) {
    var line = chatBuildLine(chatHistory[i]);
    chatLogEl.appendChild(line);
    chatFadeLine(line, CHAT_SHOW_MS);
  }
}
function chatShowHistory() {
  if (!chatLogEl) return;
  chatClearFadeTimers();
  chatLogEl.innerHTML = '';
  chatLogEl.classList.add('open');
  for (var i = 0; i < chatHistory.length; i++) chatLogEl.appendChild(chatBuildLine(chatHistory[i]));
  chatLogEl.scrollTop = chatLogEl.scrollHeight;
}
function chatPush(entry) {
  entry.text = txtOpen(entry.text);                 // öbür oyuncudan ya da bottan gelen hazır yazı: senin dilinde
  entry.inMatch = startedOnce;
  entry.match = chatMatchNo;
  chatHistory.push(entry);
  while (chatHistory.length > CHAT_HISTORY_MAX) chatHistory.shift();
  lobbyChatAdd(entry);                               // ana menüdeki panel (lobby-chat.js)
  if (!chatLogEl) return;
  if (chatOpen) {
    var nearBottom = chatLogEl.scrollHeight - chatLogEl.scrollTop - chatLogEl.clientHeight < 30;
    chatLogEl.appendChild(chatBuildLine(entry));
    while (chatLogEl.children.length > CHAT_HISTORY_MAX) chatLogEl.removeChild(chatLogEl.firstChild);
    if (nearBottom) chatLogEl.scrollTop = chatLogEl.scrollHeight;
  } else {
    var line = chatBuildLine(entry);
    chatLogEl.appendChild(line);
    while (chatLogEl.children.length > CHAT_SHOW) chatLogEl.removeChild(chatLogEl.firstChild);
    chatFadeLine(line, CHAT_SHOW_MS);
  }
}
// yeni maç ya da başka harita: eskisinin takım, plan ve tur yazıları silinir; herkese yazılanlar sohbet geçmişinde kalır
function chatNewMatch() {
  chatMatchNo++;
  chatHistory = chatHistory.filter(lobbyChatWants);
  if (!chatOpen) chatRestoreTransient();
}
// yeni odaya girerken: önceki odanın ve maçın yazıları kalmasın
function chatClear() {
  chatHistory = [];
  chatRestoreTransient();
  lobbyChatReset();
}
function chatAddLine(name, team, text, mode, isYou) {
  chatPush({ name: name, team: team, text: text, mode: mode, isYou: !!isYou });
}
function chatAddSystem(text) {
  if (!text) return;
  chatPush({ sys: true, text: text });
}
function mpChatRelay(fromTeam, fromName, mode, msg, exceptCid) {
  if (mpRole !== 'host') return;
  for (var id in mpGuests) {
    if (exceptCid && id === exceptCid) continue;
    if (mode === 'team' && mpGuests[id].team !== fromTeam) continue;
    mpConnSend(mpGuests[id].conn, { t: 'ch', m: msg, md: mode, nm: fromName, tm: fromTeam });
  }
}
function chatSend(text, mode) {
  var msg = chatSanitize(text);
  if (!msg) return false;
  mode = mode === 'all' ? 'all' : 'team';
  chatAddLine(userName || txt('SEN'), mySide(), msg, mode, true);
  if (mpRole === 'host') mpChatRelay(mySide(), userName || txt('LOBİ SAHİBİ'), mode, msg, null);
  else if (mpRole === 'guest') mpSendHost({ t: 'ch', m: msg, md: mode });
  return true;
}
function openChat(mode) {
  if (chatOpen || !chatAllowed()) return false;
  chatMode = mode === 'all' ? 'all' : 'team';
  chatOpen = true;
  triggerHeld = false; triggerQueued = false; triggerHeavyQueued = false;
  dragging = false; dragMoved = 0;
  for (var ck in keys) keys[ck] = false;
  if (chatModeEl) {
    chatModeEl.textContent = chatMode === 'all' ? txt('HERKES') : watching ? txt('İZLEYİCİLER') : txt('TAKIM');
    chatModeEl.className = chatMode === 'all' ? 'all' : '';
  }
  if (chatBarEl) chatBarEl.classList.remove('hidden');
  if (chatInputEl) chatInputEl.value = '';
  chatShowHistory();
  hideScoreboard();
  setLockWait(false);
  freeLock();
  setTimeout(function () { if (chatInputEl && chatOpen) chatInputEl.focus(); }, 0);
  return true;
}
function closeChat(sendMsg, noRelock) {
  if (!chatOpen) return;
  var text = chatInputEl ? chatInputEl.value : '';
  var mode = chatMode;
  chatOpen = false;
  if (chatBarEl) chatBarEl.classList.add('hidden');
  if (chatInputEl) { chatInputEl.value = ''; chatInputEl.blur(); }
  if (sendMsg) chatSend(text, mode);
  chatRestoreTransient();
  if (!noRelock && lockWanted()) requestLock(true);
}

if (chatInputEl) {
  chatInputEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault(); e.stopPropagation();
      closeChat(true);
    } else if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      closeChat(false);
    }
  });
  chatInputEl.addEventListener('keyup', function (e) { e.stopPropagation(); });
}
