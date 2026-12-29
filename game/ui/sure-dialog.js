/* BASIC-STRIKE · "Emin misin?" penceresi
   Maçı bozacak işlerden önce sorar: maç sürerken lobiye dönmek ve haritayı değiştirmek. */
'use strict';

var sureEl = document.getElementById('sureAsk'), sureTitleEl = document.getElementById('sureTitle'), sureTextEl = document.getElementById('sureText');
var sureYesEl = document.getElementById('sureYes'), sureNoEl = document.getElementById('sureNo');
var sureAny = false, sureDo = null, surePrev = null;

function matchRunning() { return startedOnce && !matchEnded; }
// ask: { title, text, yes }; onaylanırsa fn çalışır. any: maç sürmese de geçerli (dil değiştirme)
function askSure(ask, fn) {
  sureTitleEl.textContent = ask.title;
  sureTextEl.textContent = ask.text;
  sureYesEl.textContent = ask.yes;
  sureDo = fn; sureAny = !!ask.any;
  surePrev = document.activeElement;
  sureEl.classList.add('on');
  sureNoEl.focus();
}
function sureClose() {
  sureDo = null;
  if (!sureEl.classList.contains('on')) return;
  sureEl.classList.remove('on');
  try { if (surePrev) surePrev.focus(); } catch (e) {}
}
function askLobby() {
  if (!matchRunning()) { toLobby(); return; }
  askSure({
    title: txt('Lobiye dönülsün mü?'),
    text: mpRole === 'host' ? txt('Maç odadaki herkes için biter ve skorlar silinir.')
      : mpRole === 'guest' ? txt('Maçtan çıkarsın, öbür oyuncular oynamaya devam eder.') : txt('Devam eden maç biter ve skorlar silinir.'),
    yes: txt('EVET, LOBİYE DÖN')
  }, toLobby);
}
function askMap(id) {
  if (!matchRunning()) { selectMap(id, false); return; }
  if (id === currentMapId) return;                    // zaten bu haritada oynanıyor
  askSure({
    title: txt('{0} haritasına geçilsin mi?', MAP_DEFS[id].name),
    text: (mpRole === 'host' ? txt('Maç odadaki herkes için hemen bu haritaya taşınır.') : txt('Maç hemen bu haritaya taşınır.'))
      + (casualOn() || matchMode === 'casual' ? txt(' Turlar ve para sıfırdan başlar.') : ''),
    yes: txt('EVET, HARİTAYI DEĞİŞTİR')
  }, function () { selectMap(id, false); });
}
sureYesEl.addEventListener('click', function () {
  var fn = sureDo, still = matchRunning();
  sureClose();
  if (fn && (still || sureAny)) fn();                              // sorarken maç bittiyse yapılacak iş kalmamıştır
});
sureNoEl.addEventListener('click', sureClose);
sureEl.addEventListener('click', function (e) { if (e.target === sureEl) sureClose(); });
window.addEventListener('keydown', function (e) {
  if (!sureEl.classList.contains('on')) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); sureClose(); }
  else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === sureNoEl ? sureYesEl : sureNoEl).focus(); }
}, true);
