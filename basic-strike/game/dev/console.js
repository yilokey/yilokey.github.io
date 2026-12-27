/* BASIC-STRIKE · Geliştirici konsolu
   Konsol penceresi: yazı kutusu, öneriler, geçmiş ve çıktı. Komutların kendisi: game/dev/commands.js */
'use strict';

var dcEl = document.getElementById('devpanel');
var dcOutEl = document.getElementById('dcOut');
var dcInEl = document.getElementById('dcIn');
var dcSugEl = document.getElementById('dcSug');
var DC_LINES = 400, DC_HISTORY = 60, DC_SUG = 8;
var dcHistory = [], dcHistIdx = -1, dcDraft = '';
var dcSug = [], dcSel = -1;
var dcPrev = null;                 // konsol açılmadan önceki duraklatma ve menü durumu
var dcLastErr = '', dcErrCount = 0, dcErrRow = null;

try { dcHistory = JSON.parse(localStorage.getItem('dust2-console-r1') || '[]').filter(function (x) { return typeof x === 'string'; }).slice(-DC_HISTORY); } catch (e) { dcHistory = []; }

// ---------- çıktı ----------
// fill: satıra tıklanınca yazı kutusuna gelecek komut
function dcAdd(row, fill) {
  if (!dcOutEl) return row;
  if (fill) {
    row.classList.add('pick');
    row.addEventListener('click', function () { if (!String(window.getSelection())) dcFill(fill); });
  }
  var end = dcOutEl.scrollHeight - dcOutEl.scrollTop - dcOutEl.clientHeight < 30;
  dcOutEl.appendChild(row);
  while (dcOutEl.children.length > DC_LINES) dcOutEl.removeChild(dcOutEl.firstChild);
  if (end || row.classList.contains('cmd')) dcOutEl.scrollTop = dcOutEl.scrollHeight;
  return row;
}
// cls: cmd yazılan komut · ok sonuç · err hata · dim soluk · head başlık
function dcLog(text, cls, fill) {
  var row = document.createElement('div');
  row.className = 'dcline' + (cls ? ' ' + cls : '');
  row.textContent = text;
  return dcAdd(row, fill);
}
function dcRow(left, right, fill) {
  var row = document.createElement('div'), l = document.createElement('b'), r = document.createElement('span');
  row.className = 'dcline two';
  l.textContent = left; r.textContent = right;
  row.appendChild(l); row.appendChild(document.createTextNode(' ')); row.appendChild(r);
  return dcAdd(row, fill);
}
function dcClear() { if (dcOutEl) dcOutEl.innerHTML = ''; dcErrRow = null; dcLastErr = ''; }
function dcCopy() {
  var text = dcOutEl.innerText.trim();
  if (!text) { dcLog('Kopyalanacak yazı yok.', 'dim'); return; }
  function done(ok) { dcLog(ok ? 'Konsoldaki yazı kopyalandı.' : 'Kopyalanamadı. Yazıyı fareyle seçip Ctrl+C yap.', ok ? 'ok' : 'err'); }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(mpCopyOld(text)); });
  else done(mpCopyOld(text));
}

// ---------- aç / kapat ----------
function dcOpen() {
  if (!devConsoleEnabled || consoleOpen) return;
  closeBuyMenu(true);
  cancelNade();
  consoleOpen = true;
  dcPrev = { paused: paused, menu: menuOpen, room: !!mpRole };
  // tek başına oyun durur; çok oyunculuda maç diğerleri için sürer, yalnız sen durursun
  if (!mpRole) paused = true;
  else if (!paused) menuOpen = true;
  triggerHeld = false; triggerQueued = false; triggerHeavyQueued = false; heavyHeld = false; dragging = false;
  hideScoreboard();
  for (var k in keys) keys[k] = false;
  if (locked && document.exitPointerLock) {
    try { document.exitPointerLock(); } catch (e) {}
  }
  dcEl.classList.add('on');
  if (!dcOutEl.children.length) dcLog('Komut listesi için help yaz. Yazmaya başlayınca öneriler çıkar.', 'dim');
  dcFill('');
  dcOutEl.scrollTop = dcOutEl.scrollHeight;
  setTimeout(function () { if (consoleOpen) dcInEl.focus(); }, 0);      // açan tuş kutuya yazılmasın
}
function dcClose(noRelock) {
  if (!consoleOpen) return;
  consoleOpen = false;
  dcEl.classList.remove('on');
  dcInEl.blur();
  if (dcPrev.room) menuOpen = dcPrev.menu;
  else { paused = dcPrev.paused; menuOpen = dcPrev.menu; }
  if (!noRelock && startedOnce && !matchEnded && !paused && !menuOpen) requestLock(true);
}

// ---------- öneriler ----------
function dcFill(text) {
  dcInEl.value = text;
  dcHistIdx = -1;
  dcRefresh();
  if (consoleOpen) dcInEl.focus();
}
function dcRefresh() {
  dcSug = dcHistIdx < 0 ? cmdSuggest(dcInEl.value).slice(0, DC_SUG) : [];
  if (dcSug.length === 1 && dcSug[0].text.trim() === dcInEl.value.trim() && dcSug[0].text.slice(-1) !== ' ') dcSug = [];
  dcSel = -1;
  dcSugEl.innerHTML = '';
  dcSug.forEach(function (s, i) {
    var row = document.createElement('div'), b = document.createElement('b'), t = document.createElement('span');
    row.id = 'dcSug' + i;
    row.setAttribute('role', 'option');
    b.textContent = s.show; t.textContent = s.desc;
    row.appendChild(b); row.appendChild(t);
    row.addEventListener('mousedown', function (e) { e.preventDefault(); dcPick(i); });
    dcSugEl.appendChild(row);
  });
  dcSugEl.classList.toggle('on', dcSug.length > 0);
  dcInEl.setAttribute('aria-expanded', dcSug.length ? 'true' : 'false');
  dcInEl.removeAttribute('aria-activedescendant');
}
function dcMark(i) {
  dcSel = i;
  for (var r = 0; r < dcSugEl.children.length; r++) dcSugEl.children[r].classList.toggle('sel', r === i);
  if (i >= 0) dcInEl.setAttribute('aria-activedescendant', 'dcSug' + i);
  else dcInEl.removeAttribute('aria-activedescendant');
}
// öneriyi yaz; ekleyecek değer kalmadıysa çalıştır
function dcPick(i) {
  var t = dcSug[i].text;
  if (t.slice(-1) === ' ') dcFill(t);
  else { dcInEl.value = t; dcSubmit(); }
}
function dcSubmit() {
  var val = dcInEl.value.trim();
  if (!val) return;
  if (dcHistory[dcHistory.length - 1] !== val) dcHistory.push(val);
  if (dcHistory.length > DC_HISTORY) dcHistory.shift();
  try { localStorage.setItem('dust2-console-r1', JSON.stringify(dcHistory)); } catch (e) {}
  dcFill('');
  var before = dcOutEl.lastChild;
  runCommand(val);
  var first = before ? before.nextSibling : dcOutEl.firstChild;      // uzun çıktı (help) baştan görünsün
  if (first) dcOutEl.scrollTop = first.offsetTop - dcOutEl.offsetTop - 6;
}
function dcHist(step) {
  if (!dcHistory.length || (dcHistIdx < 0 && step > 0)) return;
  if (dcHistIdx < 0) { dcDraft = dcInEl.value; dcHistIdx = dcHistory.length; }
  dcHistIdx = Math.max(0, dcHistIdx + step);
  var back = dcHistIdx >= dcHistory.length;
  dcInEl.value = back ? dcDraft : dcHistory[dcHistIdx];
  if (back) dcHistIdx = -1;
  dcRefresh();
  dcInEl.setSelectionRange(dcInEl.value.length, dcInEl.value.length);
}

if (dcInEl) {
  dcInEl.addEventListener('input', function () { dcHistIdx = -1; dcRefresh(); });
  dcInEl.addEventListener('keydown', function (e) {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      if (dcSel >= 0) dcPick(dcSel); else dcSubmit();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      if (dcSug.length) dcFill(dcSug[Math.max(0, dcSel)].text);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (dcSug.length) dcMark(Math.min(dcSug.length - 1, dcSel + 1)); else dcHist(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (dcSel >= 0) dcMark(dcSel - 1); else dcHist(-1);
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      dcOutEl.scrollTop += (e.key === 'PageUp' ? -0.8 : 0.8) * dcOutEl.clientHeight;
    }
  });
  dcEl.addEventListener('mouseup', function (e) {        // yazı seçilmediyse imleç yine kutuda
    if (!e.target.closest('button') && !String(window.getSelection())) dcInEl.focus();
  });
  document.getElementById('dcCopy').addEventListener('click', function () { dcCopy(); dcInEl.focus(); });
  document.getElementById('dcClear').addEventListener('click', function () { dcClear(); dcInEl.focus(); });
  document.getElementById('dcClose').addEventListener('click', function () { dcClose(); });
}
window.addEventListener('keydown', function (e) {
  if (!consoleOpen) return;
  var code = keyCode(e), typing = e.target === dcInEl;
  // konsol tuşu bir harf ya da rakamsa yazarken kapatmaz
  if (code === 'Escape' || (bindOf[code] === 'console' && !e.repeat && !(typing && /^(Key|Digit|Numpad|Space|Backspace|Enter|Tab|Arrow|Minus|Period|Comma)/.test(code)))) {
    e.preventDefault();
    e.stopImmediatePropagation();
    dcClose();
  }
}, true);

// ---------- oyunda çıkan hatalar konsola da yazılır ----------
function dcError(text) {
  if (text === dcLastErr && dcErrRow) { dcErrRow.textContent = text + '   (' + (++dcErrCount) + ' kez)'; return; }
  dcLastErr = text; dcErrCount = 1;
  dcErrRow = dcLog(text, 'err');
}
window.addEventListener('error', function (e) {
  if (!e.message) return;
  dcError('HATA: ' + e.message + (e.filename ? '   (' + e.filename.split('/').pop().split('?')[0] + ':' + e.lineno + ')' : ''));
});
window.addEventListener('unhandledrejection', function (e) {
  dcError('HATA: ' + (e.reason && e.reason.message || e.reason));
});
