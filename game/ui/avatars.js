/* BASIC-STRIKE · Avatarlar
   Avatar listesi, çizimleri ve seçimi. Yeni avatar eklemek için AVATARS listesine satır ekle. */
'use strict';

/* --- oyuncu avatarları (10 seçenek; seçilmezse isme göre atanır) ---
   Çizimler 64x64 karededir. Her satır bir parça: ilk harf rengi, gerisi SVG yolu.
   l açık, m avatarın ara tonu, d koyu. half yalnız sol yarıdır, sağ yarıyı kod aynalar; full olduğu gibi çizilir */
var AVATARS = [
  { id: 'kurt', name: txt('KURT'), color: '#2f5876', tone: '#9db2c0', half: [
    'lM32.3 17L25 15.5L13 4L11.5 22L5 34L11.5 37.5L11 43L17.5 45.5L26 57L32.3 60Z', 'mM32.3 17L25 15.5L19 22L25 31L29 45L32.3 47Z', 'mM13 4L11.5 22L16 24L21 17Z', 'dM15 10.5L15 21L20.5 18Z',
    'dM15.5 29.5L26 34.5L24.5 38L19 36.5Z', 'dM32.3 47L26.5 47L28 51.5L32.3 54Z'] },
  { id: 'kartal', name: 'KARTAL', color: '#6d5030', tone: '#e0a63c', full: [
    'lM22 24C24 13 34 7 44 9C55 11 60 21 59 32L62 47L54 43L56 56L46 49L43 60L35 50C29 46 25 41 22 36Z', 'mM23 23C14 22 6 27 4 36C4 42 6 47 9 50C10 45 13 41 18 40L25 39Z', 'dM5 36.5L20 33.5L19 35.5L6 39Z',
    'dM28 21L41 20C40 26 36 29 31 27.5Z', 'lM34 22.3L37.5 22C37 24 35.8 24.8 34.5 24.6Z', 'dM47 17L53 29L48 26L50 37L43 30Z'] },
  { id: 'yilan', name: txt('ENGEREK'), color: '#2c6248', tone: '#8fc49a', half: [
    'lM32.3 6C24 6 20 11 17.5 18C10 22 5.5 28 7 35C8.5 41 16 43 21 46C25 49 28 52 32.3 52Z', 'mM32.3 11L26 18L32.3 28Z', 'mM23.5 20L20 27L27.5 33.5L31 31.5Z', 'mM9.5 31C9 36 15 39.5 20 41L24 44L20 36Z',
    'dM12.5 27.5L24 32.5L22.5 37C17.5 37 13.5 33.5 12.5 27.5Z', 'lM18.2 31.2L19.6 31.8L19.4 35.6L18 34.8Z', 'dM29.8 43.5L27.5 45.8L28.6 46.8L30.8 44.8Z'], full: ['rM30.9 51H33.1V56L37.6 61.6L36 62.8L32 58L28 62.8L26.4 61.6L30.9 56Z'] },
  { id: 'kaplan', name: txt('KAPLAN'), color: '#7d5418', tone: '#e79a3c', half: [
    'mM32.3 11C26 11 22 12 19 14.5C16 8 9 7.5 7 12C5.5 16.5 7.5 20 10.5 22.5C7 30 7.5 39 11 45C15 52 23 58 32.3 59Z', 'lM32.3 30L27.5 36C21 36 15 39 11.5 45.5C16 52.5 24 58 32.3 59Z', 'dM10.5 13C13.5 11.5 15.8 14 16.5 16.8L12.6 20C10.4 18 9.4 15.5 10.5 13Z',
    'dM32.3 12L28.8 12L30.6 22L32.3 25Z', 'dM26 12.5L21.5 14.5L28.5 23.5Z', 'dM9 28.5L18.5 33L8.6 34Z', 'dM10 39.5L18.5 40L12.8 45.5Z', 'dM15.5 50L21.5 46.5L20 53.5Z',
    'dM16.5 28.5C20 25.5 25.5 28 27.5 33.5C23 34.5 18.5 33 16.5 28.5Z', 'dM32.3 41L25.8 41C26.5 45 29.5 47 32.3 47.2Z', 'dM32.3 46V51C29 54 25.5 53.5 23.6 51.4L24.8 50C27 51.6 29.6 51.2 31.2 49V46Z'] },
  { id: 'tilki', name: txt('TİLKİ'), color: '#7d3c1e', tone: '#ee9a5b', half: [
    'lM32.3 23L23.5 19L8 3C6 13 7 22 10 28L5 38L16.5 46L28 59L32.3 61Z', 'mM32.3 23L23.5 19L8 3C6 13 7 22 10 28L19.5 33.5L27.5 47L32.3 54Z', 'dM11.5 10.5L21 21L14.8 25.5C11.8 21 11 15.5 11.5 10.5Z', 'dM17 32L26.5 35.5L24.5 39L20 37.5Z', 'dM32.3 52.5L26.8 52.5L29.5 58L32.3 59.5Z'] },
  { id: 'kuru', name: txt('KURUKAFA'), color: '#4a4c54', tone: '#b9b2a2', half: [
    'lM32.3 6C16.5 6 8 17 8.5 29C8.8 36 11.5 40 16 42.5L17 50.5L22.5 51.5L23 58H32.3Z', 'mM8.5 29C8.8 36 11.5 40 16 42.5L17 50.5L22.5 51.5L21.5 43.5C14.5 41.5 10.5 36 8.5 29Z', 'dM14.5 30.5C14.5 25 21 23 26.3 26.5C28.5 29.5 28 35 26 38C21 40.5 14.5 37 14.5 30.5Z',
    'dM32.3 36.5L28 45L32.3 43.4Z', 'dM26.2 50H27.8V58H26.2Z', 'dM31.2 50H32.3V58H31.2Z'], full: ['dM38 7.5L36 14L40 17L37.6 23L39.4 23.6L42.6 16.4L38.8 13.4L40.4 8Z'] },
  { id: 'hayalet', name: txt('HAYALET'), color: '#495c6a', tone: '#a9bcc8', half: [
    'lM32.3 3C20 7.5 13.5 19 13 33C12 44 8 52 4 60H32.3Z', 'mM13 33C12 44 8 52 4 60H14C17 51 18.5 44 18 36C17.5 27 21 17 32.3 9V3C20 7.5 13.5 19 13 33Z', 'dM32.3 13C23.5 17 19.5 27 20 36.5C20.3 45 25 51 32.3 53.5Z', 'cM22.8 32L30.5 36L29.2 39.4C25.6 39.4 23.4 36.8 22.8 32Z'] },
  { id: 'makine', name: txt('MAKİNE'), color: '#34566e', tone: '#93a9b8', half: [
    'lM32.3 8H20L11 16.5V25L7 27V41L11.5 43L14 51L22.5 58H32.3Z', 'mM11 16.5V25L7 27V41L11.5 43L14 51L17.5 54V42L14.5 36V25L17 18Z', 'mM32.3 8H29V18H32.3Z', 'dM32.3 23H17.5L15 27.5L18 37H28.5L30.5 33.5H32.3Z', 'cM20 27.2H29V31.2H21.2Z',
    'dM23 44H32.3V46.4H23Z', 'dM23.8 48.6H32.3V51H23.8Z', 'dM25 53.2H32.3V55.4H25Z', 'lM31 2H32.3V9H31Z'] },
  { id: 'aslan', name: txt('ASLAN'), color: '#7a5f18', tone: '#e0ab3e', half: [
    'mM32.3 2L25 7L17.5 4L15.5 12L6.5 13L9 21.5L2.5 27.5L7 34.5L3 43L10.5 47L11.5 55.5L20 55L25 62L32.3 60Z', 'lM32.3 15C25 14 19.5 16.5 16 21C14 29 16.5 37 20.5 42C21.5 49.5 27 55 32.3 55Z', 'mM32.3 15H30L30.5 29L26.5 42H32.3Z',
    'dM18 27.5L28 31L26.3 35C21.8 34.6 19 32 18 27.5Z', 'dM32.3 41.5L25.5 41.5C26.5 46 29.5 47.5 32.3 47.6Z', 'dM32.3 46V51.4C29 54 25.6 53.2 24 50.8L25.2 49.6C27.2 51.2 29.8 51 31.3 49V46Z'] },
  { id: 'ayi', name: txt('AYI'), color: '#573d26', tone: '#b98a5c', half: [
    'mM32.3 13C27 13 23 14 19.5 16C17 8.5 7.5 8.5 6 17C5 22 8 26 11.5 27.5C8 35 9 43 13.5 49C18.5 55.5 25 59 32.3 59Z', 'lM32.3 36C23 36 18.5 41 19.5 47.5C20.8 54 26 57 32.3 57Z', 'dM12.8 14.6A3.9 3.9 0 1 0 12.9 22.4Z',
    'dM18 30C21 28 25 29.5 27 33.5C23.5 35 19.5 34 18 30Z', 'dM32.3 38.5H25.4C25 43 28.5 45.5 32.3 45.6Z', 'dM32.3 45V50.4C29 53 25.8 52.2 24.2 50L25.4 48.7C27.3 50.2 29.9 50 31.3 48V45Z'] }
];
(function drawAvatars() {
  function part(s, tone) {
    return '<path fill="' + ({ l: '#f1ead9', m: tone, d: '#14181d', r: '#d8503f', c: '#9fe3f2' })[s.charAt(0)] + '" d="' + s.slice(1) + '"/>';
  }
  AVATARS.forEach(function (a) {
    var h = (a.half || []).map(function (s) { return part(s, a.tone); }).join('');
    a.svg = '<svg viewBox="0 0 64 64" aria-hidden="true">' + (h ? h + '<g transform="matrix(-1 0 0 1 64 0)">' + h + '</g>' : '') + (a.full || []).map(function (s) { return part(s, a.tone); }).join('') + '</svg>';
  });
})();
function paintAvatar(el, a) {
  el.innerHTML = a.svg;
  el.title = a.name;
  el.style.background = a.color;
}
var avatarId = null;
var profileBigAvEl = document.getElementById('profileBigAv');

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
  if (profileAvatarEl) paintAvatar(profileAvatarEl, a);
  if (profileBigAvEl) paintAvatar(profileBigAvEl, a);
  if (avatarPickEl) {
    var opts = avatarPickEl.querySelectorAll('.avopt');
    for (var oi = 0; oi < opts.length; oi++) opts[oi].classList.toggle('sel', opts[oi].getAttribute('data-av') === a.id);
  }
  if (avatarPickStateEl) avatarPickStateEl.textContent = avatarId ? '' : txt('Adına göre seçildi');
  if (avatarAutoEl) avatarAutoEl.hidden = !avatarId;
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
      b.setAttribute('aria-label', a.name);
      paintAvatar(b, a);
      b.addEventListener('click', function () {
        avatarId = a.id;
        persistSettings();
        syncAvatarUI();
      });
      avatarPickEl.appendChild(b);
    })(AVATARS[bi]);
  }
  if (avatarAutoEl) avatarAutoEl.addEventListener('click', function () {
    avatarId = null;
    persistSettings();
    syncAvatarUI();
  });
})();
