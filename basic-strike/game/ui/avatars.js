/* BASIC-STRIKE · Avatarlar
   Avatar listesi ve seçimi. Yeni avatar eklemek için AVATARS listesine satır ekle. */
'use strict';

// --- oyuncu avatarları (10 seçenek; seçilmezse isme göre atanır) ---
var AVATARS = [
  { id: 'kurt', glyph: '🐺', name: txt('KURT'), color: '#2f5876' },
  { id: 'kartal', glyph: '🦅', name: 'KARTAL', color: '#6d5030' },
  { id: 'yilan', glyph: '🐍', name: txt('ENGEREK'), color: '#2c6248' },
  { id: 'kaplan', glyph: '🐯', name: txt('KAPLAN'), color: '#7d5418' },
  { id: 'tilki', glyph: '🦊', name: txt('TİLKİ'), color: '#7d3c1e' },
  { id: 'kuru', glyph: '💀', name: txt('KURUKAFA'), color: '#4a4c54' },
  { id: 'hayalet', glyph: '👻', name: txt('HAYALET'), color: '#495c6a' },
  { id: 'makine', glyph: '🤖', name: txt('MAKİNE'), color: '#34566e' },
  { id: 'aslan', glyph: '🦁', name: txt('ASLAN'), color: '#7a5f18' },
  { id: 'ayi', glyph: '🐻', name: txt('AYI'), color: '#573d26' }
];
var avatarId = null;

function avatarById(id) {
  for (var ai = 0; ai < AVATARS.length; ai++) if (AVATARS[ai].id === id) return AVATARS[ai];
  return null;
}
function avatarForName(name) {
  var s = String(name || txt('OYUNCU')).toUpperCase(), h = 7;
  for (var ci = 0; ci < s.length; ci++) h = (h * 31 + s.charCodeAt(ci)) % 9973;
  return AVATARS[h % AVATARS.length];
}
function avatarFor(id, name) { return avatarById(id) || avatarForName(name); }
function currentAvatar() { return avatarById(avatarId) || avatarForName(userName); }
function currentAvatarId() { return currentAvatar().id; }
function syncAvatarUI() {
  var a = currentAvatar();
  if (profileAvatarEl) {
    profileAvatarEl.textContent = a.glyph;
    profileAvatarEl.title = a.name;
    profileAvatarEl.style.background = 'linear-gradient(150deg,' + a.color + ',#0d1319)';
    profileAvatarEl.style.borderColor = player.team === 'red' ? 'rgba(255,160,145,.4)' : 'rgba(130,190,255,.32)';
    profileAvatarEl.style.color = '#f2ede2';
  }
  if (avatarPickEl) {
    var opts = avatarPickEl.querySelectorAll('.avopt');
    for (var oi = 0; oi < opts.length; oi++) opts[oi].classList.toggle('sel', opts[oi].getAttribute('data-av') === a.id);
  }
  if (avatarPickStateEl) avatarPickStateEl.textContent = avatarId ? txt('SEÇİLİ') : txt('OTOMATİK');
  if (avatarHintEl) {
    avatarHintEl.textContent = avatarId
      ? txt('{0} avatarı seçili. Değiştirmek için başka bir simgeye dokun.', a.name)
      : txt('Seçmezsen ismine göre varsayılan avatar atanır: {0}.', a.name);
  }
}

(function buildAvatarPicker() {
  if (!avatarPickEl) return;
  avatarPickEl.innerHTML = '';
  for (var bi = 0; bi < AVATARS.length; bi++) {
    (function (a) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'avopt';
      b.setAttribute('data-av', a.id);
      b.title = a.name;
      b.textContent = a.glyph;
      b.addEventListener('click', function () {
        avatarId = a.id;
        persistSettings();
        syncAvatarUI();
        playTick(700, 0.035, 0.025);
      });
      avatarPickEl.appendChild(b);
    })(AVATARS[bi]);
  }
  if (avatarAutoEl) avatarAutoEl.addEventListener('click', function () {
    avatarId = null;
    persistSettings();
    syncAvatarUI();
    playTick(620, 0.03, 0.02);
  });
})();
