/* BASIC-STRIKE · Öldürme akışı ikonları
   Silah siluetleri (namlu sağa, vurulan oyuncuya bakar) ve vuruş işaretleri. Hepsi çizim (SVG), resim dosyası yok.
   w,h: çizim alanı · px: ekrandaki yükseklik · f: dolu gövde · s: ince parçalar (çizgi) · d: gövdenin üstündeki koyu ayrıntılar */
'use strict';

var FEED_ICONS = {
  // ---------- silahlar ----------
  rifle: { w: 220, h: 62, px: 19,
    f: 'M64 13L9 20Q4 21 4 25L6 41Q7 44 11 43L52 31L66 30Z M62 13Q64 9 70 9H112L114 6H122L124 10V30H62Z M69 28L60 48Q59 51 62 52L70 54Q73 54 74 51L82 30Z' +
      'M100 28H122C122 40 127 49 136 55L119 62C107 54 100 43 100 28Z M124 13L160 14L165 17L164 26L124 28Z M124 7H170L176 16H168L165 12H124Z M160 17H206V21H160Z M186 17L189 4H194L197 17Z M203 15H213L217 23H203Z',
    s: 'M80 30L83 39H98L100 30 M91 30L89 36',
    d: 'M66 17H121 M124 11V29 M128 19H160 M106 38L122 34 M111 48L126 42' },
  rifle2: { w: 214, h: 62, px: 19,
    f: 'M4 11H30L36 15V26L15 35Q10 37 8 33L4 29Z M34 14H60V22H34Z M56 11H118V29L112 32H64L56 28Z M67 30L58 50Q57 53 60 54L69 56Q72 56 73 53L81 31Z' +
      'M99 30H118C118 42 120 50 125 57L107 62C101 52 99 42 99 30Z M118 11L162 12V27L118 29Z M160 15H198V20H160Z M160 15L168 1H173L175 15V21H160Z M195 13H210V22H195Z',
    s: 'M65 11L70 4H107L110 11 M81 32L84 40H97L99 32 M92 32L90 38',
    d: 'M60 19H114 M118 12V29 M126 17H156 M126 23H156 M101 40L118 38 M14 13V32' },
  sniper: { w: 250, h: 58, px: 18,
    f: 'M4 19Q4 16 8 16L44 15Q52 15 58 20H142V31L104 35H70L62 38L57 52Q56 54 53 54H43Q40 54 41 51L44 41L10 47Q4 48 4 43Z M100 20L156 22V30L100 35Z M140 19H230V24H140Z M228 16.5H245V26.5H228Z' +
      'M82 5H138V12H82Z M70 3L84 5V12L70 14Z M134 5L150 0H154V17H150L134 12Z M105 0H113V6H105Z M90 11H96V21H90Z M124 11H130V21H124Z M100 33H118L119 45H101Z',
    s: 'M70 36L74 44H91L93 35 M83 35L81 41',
    d: 'M47 24L58 26L54 35L46 35Z M62 26H98 M86 22L78 29 M100 21V34 M104 26H152' },
  pistol: { w: 132, h: 60, px: 19,
    f: 'M7 11H66L68 13V24H5Q4 16 7 11Z M10 8H16V12H10Z M58 8H63V12H58Z M6 23H68V30L46 32H33L27 55Q26 58 23 58H7Q4 58 5 54L12 35Q7 31 6 23Z' +
      'M67 14H72V21H67Z M71 10H124Q128 10 128 13V22Q128 25 124 25H71Z',
    s: 'M31 41H44Q49 41 49 36V30 M39 31L37 37',
    d: 'M7 24H67 M13 14V21 M18 14V21 M23 14V21 M36 15H48 M77 11V24 M82 11V24 M121 11V24 M12 40L27 43 M11 48L25 51' },
  glock: { w: 78, h: 58, px: 19,
    f: 'M4 10Q4 8 6 8H69L73 11V21H4Z M7 5H12V9H7Z M64 5H68V9H64Z M5 20H73V26L50 28H31L24 52Q23 55 20 55L5 53Q2 52 3 49L11 31Q6 28 5 20Z',
    s: 'M29 37H45L50 33V27 M37 28L35 34',
    d: 'M5 21H72 M10 11V18 M15 11V18 M20 11V18 M25 11V18 M38 12H51 M11 35L25 39 M9 42L23 46' },
  pistol2: { w: 104, h: 62, px: 20,
    f: 'M8 9L48 6H95Q99 6 99 10V19L94 25H5L4 14Z M8 11L2 9L4 4L13 8Z M88 3H93V7H88Z M6 24H70L66 31L48 33H36L30 57Q29 60 26 60H7Q4 60 5 56L12 37Q7 33 6 24Z',
    s: 'M34 43H48Q54 43 54 37V31 M42 32L40 39',
    d: 'M6 25H68 M54 7L50 24 M56 13H96 M13 13V21 M18 13V21 M23 13V21 M13 42L29 46 M11 50L27 54' },
  knife: { w: 124, h: 32, px: 14,
    f: 'M10 9H40V24H10Q8 27 5 25Q2 22 4 16Q3 10 6 8Q8 7 10 9Z M39 3Q43 1 46 4L46 26Q47 30 43 31Q39 30 39 26Z M46 9H92Q108 11 120 19Q104 25 88 25H46Z',
    s: '',
    d: 'M54 14H92 M52 20H106 M15 11V22 M21 11V22 M27 11V22 M33 11V22' },
  he: { w: 48, h: 58, px: 21,
    f: 'M23 20C34 20 41 28 41 38S34 56 23 56S5 48 5 38S12 20 23 20Z M15 11H30V22H15Z M12 4H31Q41 7 44 20L45 35L40 36L38 22Q36 14 30 12H12Z',
    s: 'M12 9A5 5 0 1 0 12 17A5 5 0 0 0 12 9',
    d: 'M6 38H40 M16 21C12 32 12 44 16 55 M30 21C34 32 34 44 30 55 M15 18H30' },
  bomb: { w: 62, h: 46, px: 18,
    f: 'M4 17H54V41Q54 43 52 43H6Q4 43 4 41Z M17 7H41Q43 7 43 9V15H15V9Q15 7 17 7Z',
    s: 'M43 11H50Q57 11 57 18V27',
    d: 'M20 17V43 M38 17V43 M4 24H54 M20 11H30' },
  // ---------- vuruş işaretleri ----------
  head: { w: 24, h: 24, px: 17, title: txt('Kafadan vuruş'),
    f: 'M12 1.5C6 1.5 2.5 5.6 2.5 10.8C2.5 14.2 4 16.4 6.4 17.6V20.6Q6.4 22.5 8.3 22.5H15.7Q17.6 22.5 17.6 20.6V17.6C20 16.4 21.5 14.2 21.5 10.8C21.5 5.6 18 1.5 12 1.5Z' +
      'M8.2 9A2.6 2.6 0 1 1 8.2 14.2A2.6 2.6 0 1 1 8.2 9Z M15.8 9A2.6 2.6 0 1 1 15.8 14.2A2.6 2.6 0 1 1 15.8 9Z M12 14.2L13.5 17.2H10.5Z', s: '', d: 'M10.2 19.4V22.5 M13.8 19.4V22.5' },
  noscope: { w: 24, h: 24, px: 17, title: txt('Dürbünsüz vuruş'), f: '',
    s: 'M12 3.4A8.6 8.6 0 1 0 12 20.6A8.6 8.6 0 1 0 12 3.4 M12 1V8 M12 16V23 M1 12H8 M16 12H23', x: 'M4 4L20 20' },
  smoke: { w: 24, h: 24, px: 18, title: txt('Sisin içinden vuruş'),
    f: 'M6.2 15.2A4.4 4.4 0 0 1 5.4 6.6A6.4 6.4 0 0 1 17.6 5.2A5.1 5.1 0 0 1 17.8 15.2Z', s: 'M4 18.6H15 M18.6 18.6H20.4 M8 22H19', d: '' },
  blind: { w: 24, h: 24, px: 18, title: txt('Kör hâlde vuruş'),
    f: 'M1 12C4.4 6.6 8 4.4 12 4.4S19.6 6.6 23 12C19.6 17.4 16 19.6 12 19.6S4.4 17.4 1 12ZM12 7A5 5 0 1 0 12 17A5 5 0 1 0 12 7ZM12 9.8A2.2 2.2 0 1 1 12 14.2A2.2 2.2 0 1 1 12 9.8Z', s: '', x: 'M4 3L20 21' }
};

// x: üstten geçen çizik (olumsuzluk); koyu kenarıyla altındaki şekilden ayrılır
function feedIcon(id, title) {
  var I = FEED_ICONS[id];
  if (!I) return null;
  var line = I.w / I.h * I.px, unit = I.h / I.px, el = document.createElement('span');      // unit: 1 ekran pikseli kaç çizim birimi
  function stroke(d, color, px) {
    return d ? '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + (px * unit).toFixed(2) + '" stroke-linecap="round" stroke-linejoin="round"/>' : '';
  }
  el.className = 'kfi kfi-' + id;
  el.title = title || I.title || '';
  el.innerHTML = '<svg viewBox="0 0 ' + I.w + ' ' + I.h + '" width="' + line.toFixed(1) + '" height="' + I.px + '" aria-hidden="true">' +
    (I.f ? '<path d="' + I.f + '" fill="currentColor"' + (I.title ? ' fill-rule="evenodd"' : '') + '/>' : '') +
    stroke(I.s, 'currentColor', I.title ? 1.5 : 1.1) + stroke(I.d, 'rgba(9,11,14,.72)', 0.75) +
    stroke(I.x, '#0b0d10', 4) + stroke(I.x, 'currentColor', 1.8) + '</svg>';
  return el;
}
