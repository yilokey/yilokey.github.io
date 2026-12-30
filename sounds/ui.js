/* BASIC-STRIKE · Arayüz sesleri
   Menü ve lobi düğmeleri. Bip yok: küçük anahtar, mandal ve kumaş sesleri; kısa, kuru ve alçak.
   Düğmenin hangi sesi çıkaracağını uiKind seçer; düğmeye data-snd yazılırsa o çalar. Sonucuna göre ses çıkaran
   düğmeler (satın alma, isim) kendi sesini uiSound ile çalar. */
'use strict';

var KEYCAP = [[290, 1, 0.026], [640, 0.7, 0.020], [1180, 0.45, 0.014], [2300, 0.22, 0.009]];    // sert plastik
var WOOD = [[205, 1, 0.045], [455, 0.6, 0.032], [890, 0.35, 0.020], [1650, 0.15, 0.012]];

var UI_SND = {
  // sekme, küçük seçenek: anahtar tıkı
  tap: function (s) { s.hit(0, KEYCAP, 0.8, { soft: 0.0012, bodyF: 230, body: 0.5, click: 0.35 }); return 0.085; },
  // kart, takım, mod: basma ve bırakma
  pick: function (s) { s.hit(0, KEYCAP, 0.9, { soft: 0.0012, bodyF: 190, click: 0.35 }); s.hit(0.042, KEYCAP, 0.38, { pitch: 1.22, body: 0.3, click: 0.3 }); return 0.11; },
  // onay: tok mandal
  ok: function (s) { s.hit(0, WOOD, 1, { soft: 0.001, bodyF: 120, click: 0.3 }); s.hit(0.036, LATCH, 0.16, { body: 0, pitch: 0.72 }); return 0.16; },
  // OYNA: silahın kurulması gibi iki parçalı, ağır
  start: function (s) {
    s.rub(0, 0.075, SLIDE_BIG, 0.42, { peak: 0.6, up: 1.15, pitch: 0.8 }); s.hit(0.078, SLIDE_BIG, 0.5, { bodyF: 125, pitch: 0.8, soft: 0.0012 });
    s.hit(0.165, STEEL_BIG, 0.9, { bodyF: 88, pitch: 0.82, len: 0.8, soft: 0.0010 }); s.thud(0.165, 95, 48, 0.24, 0.8);
    return 0.30;
  },
  // geri, vazgeç: aynı mandalın gevşemesi
  back: function (s) { s.hit(0, KEYCAP, 0.5, { pitch: 0.95, soft: 0.002, click: 0.15 }); s.hit(0.038, WOOD, 0.7, { pitch: 0.86, soft: 0.0025, bodyF: 125, click: 0.1 }); return 0.11; },
  // olmaz: iki boğuk vuruş
  no: function (s) { s.hit(0, WOOD, 0.9, { pitch: 0.70, soft: 0.004, bodyF: 105, click: 0 }); s.hit(0.085, WOOD, 0.7, { pitch: 0.64, soft: 0.004, bodyF: 95, click: 0 }); return 0.17; },
  // anahtar açıldı / kapandı
  on: function (s) { s.hit(0, KEYCAP, 0.45, { pitch: 0.9, body: 0.4, click: 0.2 }); s.hit(0.024, KEYCAP, 0.85, { pitch: 1.28, body: 0.5, click: 0.4 }); return 0.095; },
  off: function (s) { s.hit(0, KEYCAP, 0.45, { pitch: 1.2, body: 0.3, click: 0.3 }); s.hit(0.024, KEYCAP, 0.85, { pitch: 0.80, body: 0.7, soft: 0.002, click: 0.15 }); return 0.09; },
  // kaydırma çubuğunun dişi
  notch: function (s) { s.ring(0, KEYCAP, 0.5, { pitch: 1.35, len: 0.55, soft: 0.0008 }); s.noise(0, { type: 'bp', f: 2600, q: 0.8, a: 0.0003, d: 0.005, g: 0.25 }); return 0.040; },
  // satın alma: kumaş ve kemere takılan mandal; iade: tersi
  buy: function (s) { s.cloth(0, 0.13, 0.36, 1200); s.hit(0.085, POLY, 0.75, { bodyF: 165 }); s.hit(0.104, LATCH, 0.30, { body: 0, pitch: 0.85 }); return 0.17; },
  sell: function (s) { s.hit(0, LATCH, 0.28, { body: 0.2, pitch: 0.8 }); s.hit(0.022, POLY, 0.6, { bodyF: 150, pitch: 0.9 }); s.cloth(0.03, 0.17, 0.34, 1000); return 0.15; }
};
(function () {
  Object.keys(UI_SND).forEach(function (k) {
    sndAdd('ui:' + k, k === 'notch' ? 4 : 3, function (seed) {
      var s = new Snd(k === 'start' ? 0.60 : k === 'buy' || k === 'sell' ? 0.34 : 0.20, seed * 67 + k.length * 19), pk = UI_SND[k](s);
      return s.room(k === 'start' ? 0.16 : 0.05, k === 'start' ? 0.28 : 0.10).done(pk);
    });
  });
})();

var uiAt = 0;
function uiSound(kind) {
  uiAt = performance.now();
  playSnd('ui:' + kind, 1, { jitter: 0.025 });
}

function uiKind(b) {
  var k = b.getAttribute('data-snd');
  if (k) return k;
  if (b.id === 'nameScreenOk' || b.id === 'playerNameSave' || (b.id !== 'buyDone' && b.closest('#buyMenu'))) return '';
  if (b.id === 'play' || b.id === 'rematch' || b.classList.contains('mtp-team')) return 'start';
  if (b.hasAttribute('data-quit') || /^(toLobby|endLobby|mpLeave|quitNo|sureNo|bindCancel|mpAskCancel|mpBusyCancel|dcClose)$/.test(b.id)) return 'back';
  if (b.classList.contains('primary') || b.classList.contains('solid')) return 'ok';
  if (/\b(mcard|kcard|modebtn|tsel|avopt|askmap|spawnbtn)\b/.test(b.className)) return 'pick';
  return 'tap';
}
// bütün düğmeler buradan geçer; ses, düğmenin işi (örneğin harita yükleme) başlamadan çalar
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest ? e.target.closest('button') : null, k = b && uiKind(b);
  if (!k || performance.now() - uiAt < 30) return;
  initAudio();
  uiSound(k);
}, true);
document.addEventListener('change', function (e) {
  if (!e.target || e.target.type !== 'checkbox') return;
  initAudio();
  uiSound(e.target.checked ? 'on' : 'off');
});
document.addEventListener('input', function (e) {
  if (!e.target || e.target.type !== 'range' || performance.now() - uiAt < 38) return;
  initAudio();
  uiSound('notch');
});
