/* BASIC-STRIKE · Çok oyunculu: oda penceresi
   Oda kurarken ad, şifre ve harita; girerken şifre soran pencere. */
'use strict';

var mpAskMode = null, mpAskCb = null, mpAskMap = null;

function mpAskOpen(mode, opts, cb) {
  if (!mpAskEl) { if (cb) cb(null); return; }
  mpAskMode = mode; mpAskCb = cb;
  opts = opts || {};
  mpAskEl.classList.toggle('pass', mode === 'pass');
  mpAskTitleEl.textContent = opts.title || txt('ODA KUR');
  mpAskSubEl.textContent = opts.sub || '';
  mpAskNameWrapEl.style.display = opts.showName ? 'block' : 'none';
  mpAskPassWrapEl.style.display = opts.showPass === false ? 'none' : 'block';
  mpAskPassHintEl.textContent = mode === 'pass' ? '' : txt('Boşsa kodu bilen herkes girer');
  mpAskMapWrapEl.style.display = mode === 'create' ? 'block' : 'none';
  if (mode === 'create') { mpAskBuildMaps(); mpAskPickMap(selectedMapId); }
  mpRoomNameEl.value = opts.name || '';
  mpRoomPassEl.value = '';
  mpAskOkEl.textContent = opts.ok || txt('TAMAM');
  mpAskErrEl.textContent = '';
  mpAskEl.classList.add('on');
  setTimeout(function () { (opts.showName ? mpRoomNameEl : mpRoomPassEl).focus(); }, 40);
}
// harita resimleri OYNA bölümündeki kartlardan alınır: oraya eklenen harita burada da çıkar
function mpAskBuildMaps() {
  if (mpAskMapsEl.firstChild) return;
  for (var i = 0; i < mapCards.length; i++) {
    var id = mapCards[i].getAttribute('data-map'), src = mapCards[i].querySelector('img');
    if (!MAP_DEFS[id]) continue;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'askmap';
    b.setAttribute('data-askmap', id);
    var im = document.createElement('img');
    im.alt = ''; if (src) im.src = src.src;
    var nm = document.createElement('span');
    nm.textContent = MAP_DEFS[id].name;
    b.appendChild(im); b.appendChild(nm);
    b.addEventListener('click', function () { playTick(600, 0.035, 0.03); mpAskPickMap(this.getAttribute('data-askmap')); });
    mpAskMapsEl.appendChild(b);
  }
}
function mpAskPickMap(id) {
  mpAskMap = id;
  var all = mpAskMapsEl.children;
  for (var i = 0; i < all.length; i++) {
    var on = all[i].getAttribute('data-askmap') === id;
    all[i].classList.toggle('sel', on);
    all[i].setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  mpAskRulesEl.textContent = mpRulesLine(id);
}
function mpAskClose() {
  if (mpAskEl) mpAskEl.classList.remove('on');
  if (mpAskErrEl) mpAskErrEl.textContent = '';
  mpAskMode = null;
  mpAskCb = null;
}
function mpAskCancel() {
  var cb = mpAskCb;
  mpAskClose();
  if (cb) cb(null);
}
function mpAskSubmit() {
  var mode = mpAskMode, cb = mpAskCb;
  if (!mode) return;
  var name = mpSanitizeRoomName(mpRoomNameEl.value);
  var pass = mpSanitizePass(mpRoomPassEl.value);
  if (mode === 'pass' && !pass) {
    mpAskErrEl.textContent = txt('Bu oda şifreli, şifre yazmadan girilemez.');
    mpRoomPassEl.focus();
    return;
  }
  var map = mode === 'create' ? mpAskMap : null;
  mpAskClose();
  if (cb) cb({ name: name, pass: pass, map: map });
}

if (mpAskEl) {
  mpAskOkEl.addEventListener('click', function () { initAudio(); mpAskSubmit(); });
  mpAskCancelEl.addEventListener('click', function () { playTick(260, 0.03, 0.02); mpAskCancel(); });
  mpAskEl.addEventListener('mousedown', function (e) { if (e.target === mpAskEl) mpAskCancel(); });
  mpAskEl.addEventListener('keydown', function (e) {
    // Enter yazı kutusundayken odayı açar; düğmelerin üstündeyken düğme kendi işini yapar
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); e.stopPropagation(); mpAskSubmit(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); mpAskCancel(); }
  });
}
