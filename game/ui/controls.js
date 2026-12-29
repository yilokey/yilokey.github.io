/* BASIC-STRIKE · Kontroller ekranı
   Tuşların listesi, yeni tuş bekleyen pencere, sıfırlama ve geri alma. Tuşların kendisi: game/input/bindings.js */
'use strict';

var bindListEl = document.getElementById('bindList');
var bindMsgEl = document.getElementById('bindMsg');
var bindMsgTextEl = document.getElementById('bindMsgText');
var bindUndoEl = document.getElementById('bindUndo');
var bindResetAllEl = document.getElementById('bindResetAll');
var bindAskEl = document.getElementById('bindAsk');
var bindAskTitleEl = document.getElementById('bindAskTitle');
var bindAskNowEl = document.getElementById('bindAskNow');
var bindAskWaitEl = document.getElementById('bindAskWait');
var bindClearEl = document.getElementById('bindClear');
var bindAsk = null;           // tuş beklenen iş: { id, slot, el }
var bindBefore = null;        // GERİ AL için son değişiklikten önceki tuşlar
var bindMouseDown = '', bindCtrlTimer = 0, bindMsgTimer = 0;

// ---------- liste ----------
function renderBinds() {
  if (!bindListEl) return;
  bindListEl.innerHTML = '';
  var group = '', box = null;
  for (var i = 0; i < BINDS.length; i++) {
    var B = BINDS[i];
    if (B.group !== group) {
      group = B.group;
      box = document.createElement('div');
      box.className = 'panel bindgroup';
      box.innerHTML = txt('<div class="bindhead"><b></b><span>Tuş</span><span>İkinci tuş</span><i></i></div>');
      box.querySelector('b').textContent = group;
      bindListEl.appendChild(box);
    }
    box.appendChild(bindRow(B));
  }
  var esc = document.createElement('div');
  esc.className = 'bindrow';
  esc.innerHTML = txt('<span class="bindname">Menü<small>değiştirilemez</small></span><span class="bindkey locked">Esc</span><span></span><i></i>');
  box.appendChild(esc);
  if (bindResetAllEl) {
    var all = true;
    for (var id in binds) if (!bindIsDefault(id)) all = false;
    bindResetAllEl.disabled = all;
  }
}
function bindRow(B) {
  var row = document.createElement('div'), b = binds[B.id];
  row.className = 'bindrow' + (b[0] || b[1] ? '' : ' none');
  var name = document.createElement('span');
  name.className = 'bindname';
  name.textContent = B.name;
  if (B.note) { var n = document.createElement('small'); n.textContent = B.note; name.appendChild(n); }
  row.appendChild(name);
  for (var s = 0; s < 2; s++) row.appendChild(bindKeyButton(B, s, b[s]));
  if (bindIsDefault(B.id)) row.appendChild(document.createElement('i'));
  else {
    var r = document.createElement('button');
    r.type = 'button'; r.className = 'bindreset'; // çizim: '↺' karakteri yazı tipi aratıp menüyü 0,2 sn takıyordu
    r.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 3.5v5h5"/></svg>';
    r.title = txt('Varsayılan tuşa dön'); r.setAttribute('aria-label', txt('{0}: varsayılan tuşa dön', B.name));
    r.addEventListener('click', function () { bindResetOne(B.id); });
    row.appendChild(r);
  }
  return row;
}
function bindKeyButton(B, slot, code) {
  var k = document.createElement('button');
  k.type = 'button';
  k.className = 'bindkey' + (code ? '' : ' empty');
  k.textContent = code ? keyName(code) : (slot ? '+' : txt('tuş yok'));
  k.setAttribute('data-bind', B.id + ':' + slot);
  k.setAttribute('aria-label', B.name + (slot ? txt(', ikinci tuş: ') : txt(', tuş: ')) + (code ? keyName(code) : 'yok'));
  k.addEventListener('click', function () { bindAskOpen(B.id, slot); });
  return k;
}

// ekrandaki bütün tuş adları (data-key="iş") güncel tuşu gösterir
function syncKeyLabels() {
  var els = document.querySelectorAll('[data-key]');
  for (var i = 0; i < els.length; i++) els[i].textContent = bindLabel(els[i].getAttribute('data-key'));
  renderBinds();
  syncToggles();
  updateHudNades();
}

// ---------- değişiklik ----------
function bindChange(work) {
  var before = JSON.stringify(bindSave().b);
  var text = work();
  if (JSON.stringify(bindSave().b) === before) return;
  bindBefore = before;
  bindDone(text, true);
}
function bindDone(text, undo) {
  for (var k in keys) keys[k] = false;
  persistSettings();
  syncKeyLabels();
  bindMsgTextEl.textContent = text;
  bindUndoEl.style.display = undo ? '' : 'none';
  bindMsgEl.classList.add('on');
  clearTimeout(bindMsgTimer);
  bindMsgTimer = setTimeout(function () { bindMsgEl.classList.remove('on'); }, 12000);
}
// lost: tuşu elinden alınan işler
function bindText(text, lost) {
  if (!lost.length) return text;
  var names = lost.map(function (id) { return bindDef[id].name + (binds[id][0] || binds[id][1] ? '' : txt(' (tuşu kalmadı)')); });
  return txt('{0} Tuş şuradan alındı: {1}.', text, names.join(', '));
}
function bindAssign(id, slot, code) {
  bindChange(function () {
    var lost = bindSet(id, slot, code);
    if (!code) return txt('{0}: tuş kaldırıldı.', bindDef[id].name);
    return bindText(txt('{0} artık {1} tuşunda.', bindDef[id].name, keyName(code)), lost ? [lost] : []);
  });
}
function bindResetOne(id) {
  bindChange(function () {
    var lost = [];
    binds[id] = ['', '']; bindIndex();
    for (var s = 0; s < 2; s++) {
      var from = bindSet(id, s, bindDef[id].def[s]);
      if (from && lost.indexOf(from) < 0) lost.push(from);
    }
    return bindText(txt('{0} varsayılan tuşuna döndü.', bindDef[id].name), lost);
  });
}

// ---------- yeni tuş bekleyen pencere ----------
function bindAskOpen(id, slot) {
  bindAsk = { id: id, slot: slot };
  bindAskTitleEl.textContent = bindDef[id].name;
  bindAskNowEl.textContent = binds[id][slot] ? txt('Şu anki tuş: {0}', keyName(binds[id][slot])) : txt('Şu an tuş yok');
  bindClearEl.style.display = binds[id][slot] ? '' : 'none';
  bindAskWait(txt('Yeni tuşa bas…'));
  bindMouseDown = '';
  bindAskEl.classList.add('on');
  bindAskEl.focus();
}
function bindAskWait(text, bad) {
  bindAskWaitEl.textContent = text;
  bindAskWaitEl.classList.toggle('bad', !!bad);
}
function bindAskClose() {
  if (!bindAsk) return;
  var id = bindAsk.id, slot = bindAsk.slot;
  bindAsk = null;
  clearTimeout(bindCtrlTimer);
  bindAskEl.classList.remove('on');
  var b = bindListEl.querySelector('[data-bind="' + id + ':' + slot + '"]');
  if (b) b.focus();
}
function bindTake(code) {
  if (!bindAsk) return;
  if (!code || KEYS_LOCKED.indexOf(code) >= 0) { bindAskWait(txt('{0} kullanılamaz, başka bir tuşa bas.', (keyName(code) || txt('Bu tuş'))), true); return; }
  if (/^Wheel/.test(code) && bindDef[bindAsk.id].hold) { bindAskWait(txt('Bu iş için basılı tutmak gerekir; tekerlek olmaz.'), true); return; }
  var a = bindAsk;
  bindAssign(a.id, a.slot, code);
  bindAskClose();
}

window.addEventListener('keydown', function (e) {
  if (!bindAsk) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (e.repeat) return;
  var code = keyCode(e);
  if (code === 'Escape') { bindAskClose(); return; }
  if (e.key && e.key.length === 1 && !e.shiftKey && !e.ctrlKey && !e.altKey && /^(Key|Quote|Back|Bracket|Semi|Comma|Period|Slash|Minus|Equal|Intl)/.test(code)) keyCaps[code] = e.key.toLowerCase();
  clearTimeout(bindCtrlTimer);
  // AltGr'ye basınca Windows önce sahte bir Sol Ctrl gönderir
  if (code === 'ControlLeft') bindCtrlTimer = setTimeout(function () { bindTake('ControlLeft'); }, 40);
  else bindTake(code);
}, true);
bindAskEl.addEventListener('mousedown', function (e) {
  if (e.target.closest('button')) return;
  e.preventDefault();
  bindMouseDown = 'Mouse' + e.button;
});
// bırakınca alınır: yoksa aynı tıklama arkadaki düğmeye de gider
bindAskEl.addEventListener('mouseup', function (e) {
  if (e.button > 2) e.preventDefault();
  if (bindMouseDown === 'Mouse' + e.button) { bindMouseDown = ''; bindTake('Mouse' + e.button); }
});
bindAskEl.addEventListener('wheel', function (e) {
  e.preventDefault();
  if (e.deltaY) bindTake(e.deltaY < 0 ? 'WheelUp' : 'WheelDown');
}, { passive: false });
bindClearEl.addEventListener('click', function () { var a = bindAsk; bindAssign(a.id, a.slot, ''); bindAskClose(); });
document.getElementById('bindCancel').addEventListener('click', bindAskClose);

bindResetAllEl.addEventListener('click', function () {
  bindChange(function () { bindResetAll(); return txt('Bütün tuşlar varsayılana döndü.'); });
});
bindUndoEl.addEventListener('click', function () {
  if (!bindBefore) return;
  bindLoad({ b: JSON.parse(bindBefore) });
  bindBefore = null;
  bindDone(txt('Son değişiklik geri alındı.'), false);
});

// tuşların üstündeki harfler (Türkçe Q, F, İngilizce…): tarayıcı söylüyorsa oradan alınır
if (navigator.keyboard && navigator.keyboard.getLayoutMap) {
  navigator.keyboard.getLayoutMap().then(function (map) {
    map.forEach(function (ch, code) { if (ch.length === 1) keyCaps[code] = ch; });
    syncKeyLabels();
  }).catch(function () {});
}
syncKeyLabels();
