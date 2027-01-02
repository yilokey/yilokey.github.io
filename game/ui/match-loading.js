/* BASIC-STRIKE · Maç yükleme ekranı
   Maça girerken ve maçta harita değişince kısa süre çıkar; haritanın ve efektlerin ilk çizimi arkasında yapılır.
   Tur bitince, yeniden doğunca ve kopup dönünce çıkmaz. Görünüş: css/loading.css */
'use strict';

var LOAD_MIN = 3, LOAD_MAX = 6;       // en az ve en çok kaç saniye durur
var loadOpen = false, loadThenBuy = false, loadPainted = false, loadFrames = 0, loadAt = 0, loadTip = -1, loadTurn = 0;
var loadEl = document.getElementById('matchLoad'), loadArtEl = document.getElementById('mlArt'), loadModeEl = document.getElementById('mlMode');
var loadMapEl = document.getElementById('mlMap'), loadTeamEl = document.getElementById('mlTeam'), loadFactsEl = document.getElementById('mlFacts');
var loadTipEl = document.getElementById('mlTip'), loadBarEl = document.getElementById('mlBar');

/* İpuçları: yeni bir satır ekleyebilirsin. when yazılırsa yalnız uygunken çıkar */
var LOAD_TIPS = [
  { text: function () { return txt('Kendi doğuş bölgende {0} ile silahını değiştirebilirsin.', bindLabel('buy')); }, when: function () { return !mapRestricted(); } },
  { text: function () { return txt('Dururken attığın ilk mermi en isabetlisidir.'); } },
  { text: function () { return txt('Zıplarken ve koşarken mermiler dağılır; ateş etmeden önce dur.'); } },
  { text: function () { return txt('Flaş patlarken arkanı dönersen kör olmazsın.'); } },
  { text: function () { return txt('Sis, botların da seni görmesini engeller.'); } },
  { text: function () { return txt('Bomba elindeyken {0} uzağa, {1} yakına atar.', bindLabel('fire'), bindLabel('alt')); } },
  { text: function () { return txt('Bıçakla arkadan vurmak çok daha fazla hasar verir.'); } },
  { text: function () { return txt('{0} ile son kullandığın iki silah arasında geçersin.', bindLabel('last')); } },
  { text: function () { return txt('Fare tekerleğini çevirerek silahların arasında geçersin.'); }, when: function () { return bindOf.WheelDown === 'next' || bindOf.WheelUp === 'prev'; } },
  { text: function () { return txt('{0} tuşuna bastıkça bombaların sırayla eline gelir: flaş, sis, el bombası.', bindLabel('nade')); } },
  { text: function () { return txt('Zıplamayı fare tekerleğine verip yere değdiğin anda zıplarsan hızın düşmez. Havada {0} ya da {1} basılıyken fareyi aynı yana çevirirsen hızlanırsın.', bindLabel('left'), bindLabel('right')); } },
  { text: function () { return txt('Bomba sendeyse {0} ile eline al, bölgede ateş tuşunu basılı tutarak kur.', bindLabel('bomb')); }, when: bombMap },
  { text: function () { return txt('Skor tablosu için {0} tuşunu basılı tut.', bindLabel('score')); } },
  { text: function () { return txt('AWP ile dürbünü açmadan ateş edersen mermi sapar.'); }, when: function () { return mapRestricted(); } },
  { text: function () { return txt('Turu sağ bitirirsen silahın ve zırhın sonraki tura kalır.'); }, when: moneyMap },
  { text: function () { return txt('Kaybeden takım üst üste kaybettikçe daha çok para alır. Bazen bir tur tabancayla oynayıp biriktirmek daha iyidir.'); }, when: moneyMap },
  { text: function () { return txt('{0} ile silahını bırakırsın; parası yetmeyen arkadaşın alabilir.', bindLabel('drop')); }, when: moneyMap },
  { text: function () { return txt('Kask yoksa kafana gelen mermiyi zırh durdurmaz.'); }, when: moneyMap },
  { text: function () { return txt('Bomba kurulunca 40 saniyen var. İmha 10 saniye, imha kitiyle 6 saniye sürer.'); }, when: bombMap },
  { text: function () { return txt('Ölen düşmanın silahını {0} ile yerden alabilirsin.', bindLabel('use')); }, when: casualMode },
  { text: function () { return txt('Her turda doğuş yerleri değişir; rakibin geldiği yolu aklında tut.'); }, when: duelMap },
  { text: function () { return txt('{0} takımına, {1} herkese yazar.', bindLabel('chatTeam'), bindLabel('chatAll')); }, when: function () { return !!mpRole; } }
];
function pickLoadTip() {
  var fit = [];
  for (var i = 0; i < LOAD_TIPS.length; i++) if (i !== loadTip && (!LOAD_TIPS[i].when || LOAD_TIPS[i].when())) fit.push(i);
  loadTip = fit[Math.floor(Math.random() * fit.length)];
  return LOAD_TIPS[loadTip].text();
}
function loadFacts() {
  var n = teamTotals(), out = [n.blue + 'v' + n.red];
  if (matchBots.blue + matchBots.red > 0) out.push(txt('{0} bot', DIFF_TR[botDifficulty]));
  if (casualMode()) out.push(txt('{0} tur kazanan maçı alır', roundGoal));
  else {
    out.push(killLimit > 0 ? txt('Hedef {0} öldürme', killLimit) : txt('Öldürme sınırı yok'));
    if (timeLimit > 0) out.push(txt('{0} dakika', timeLimit));
  }
  return out.join(' · ');
}

// çizgi sn saniyede part'a (0-1) kadar dolar
function loadBar(part, sn) {
  loadBarEl.style.transitionDuration = sn + 's';
  loadBarEl.style.transform = 'scaleX(' + part + ')';
}
// thenBuy: kapanınca silah seçme menüsü açılsın (maça giriş)
function showMatchLoad(thenBuy) {
  loadThenBuy = !!thenBuy || (loadOpen && loadThenBuy);
  quietWorld(true);
  loadOpen = true; loadPainted = false; loadFrames = 0; loadAt = performance.now();
  warmPending = true;                                   // efektler bu ekranın arkasında bir kez çizilir
  triggerHeld = false; triggerQueued = false; triggerHeavyQueued = false; dragging = false;
  hideScoreboard();
  var art = 'previews/' + currentMapId + '_hero.jpg';
  if (loadArtEl.getAttribute('src') !== art) loadArtEl.setAttribute('src', art);
  loadModeEl.textContent = casualMode() ? modeName() + (mapRestricted() ? txt(', yalnız AWP ve Deagle') : '') : duelMap() ? txt('1v1 düello') : mapRestricted() ? txt('Takım ölüm maçı, yalnız AWP ve Deagle') : txt('Takım ölüm maçı');
  loadMapEl.textContent = currentMap.name.toUpperCase();
  loadTeamEl.textContent = matchTeam === 'red' ? txt('Kırmızı takım') : txt('Mavi takım');
  loadTeamEl.classList.toggle('red', matchTeam === 'red');
  loadFactsEl.textContent = loadFacts();
  loadTipEl.textContent = pickLoadTip();
  loadBar(0, 0);
  loadEl.className = 'on';
  // ağır iş, ekran gerçekten göründükten sonra başlasın
  var turn = ++loadTurn;
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      if (turn !== loadTurn) return;
      loadPainted = true;
      loadBar(0.9, LOAD_MIN - 0.3);
    });
  });
}
function loadHoldsDraw() { return loadOpen && !loadPainted; }
// her karede (loop.js)
function stepMatchLoad(draw) {
  if (!loadOpen) return;
  if (!startedOnce || matchEnded) { cancelMatchLoad(); return; }
  if (draw && loadPainted && !warmPending) loadFrames++;
  var t = (performance.now() - loadAt) / 1000, ready = loadFrames > 4 || !draw;
  if (ready && t > LOAD_MIN - 0.3) loadBar(1, 0.25);
  if (mpFrozen() || (ready && t >= LOAD_MIN) || t >= LOAD_MAX) endMatchLoad();
}
function endMatchLoad() {
  var buy = loadThenBuy;
  loadOpen = loadThenBuy = false;
  quietWorld(false);
  loadEl.className = 'off';
  var turn = ++loadTurn;
  setTimeout(function () { if (turn === loadTurn) loadEl.className = ''; }, 340);
  // silah menüsü kendi korumasını kapanınca verir; açılmadıysa koruma şimdi başlar
  if (mpRole === 'guest') mpSendHost({ t: 'in' });      // oyuna girdim: ısınma herkesi bekliyor
  if (warm.on) { warmBanner(); if (player.hp > 0) player.protectUntil = performance.now() / 1000 + SPAWN_PROTECT; }
  else if (casualOn()) {
    if (round.on && round.phase === 'freeze') casualRoundIntro(false);
    if (buy) openBuyMenu(true);
  } else if (!(buy && openBuyMenu(true)) && player.hp > 0) player.protectUntil = duelMap() ? 0 : performance.now() / 1000 + SPAWN_PROTECT;
}
// maç bitti, lobiye dönüldü ya da kopan maç geri yüklendi: iz bırakmadan kapan
function cancelMatchLoad() {
  loadOpen = loadThenBuy = false;
  quietWorld(false);
  loadTurn++;
  loadEl.className = '';
}
