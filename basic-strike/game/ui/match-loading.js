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
  { text: function () { return 'Kendi doğuş bölgende ' + bindLabel('buy') + ' ile silahını değiştirebilirsin.'; }, when: function () { return !mapRestricted(); } },
  { text: function () { return 'Dururken attığın ilk mermi en isabetlisidir.'; } },
  { text: function () { return 'Zıplarken ve koşarken mermiler dağılır; ateş etmeden önce dur.'; } },
  { text: function () { return 'Flaş patlarken arkanı dönersen kör olmazsın.'; } },
  { text: function () { return 'Sis, botların da seni görmesini engeller.'; } },
  { text: function () { return 'Bomba elindeyken ' + bindLabel('fire') + ' uzağa, ' + bindLabel('alt') + ' yakına atar.'; } },
  { text: function () { return 'Bıçakla arkadan vurmak çok daha fazla hasar verir.'; } },
  { text: function () { return 'Skor tablosu için ' + bindLabel('score') + ' tuşunu basılı tut.'; } },
  { text: function () { return 'AWP ile dürbünü açmadan ateş edersen mermi sapar.'; }, when: function () { return mapRestricted(); } },
  { text: function () { return 'Her turda doğuş yerleri değişir; rakibin geldiği yolu aklında tut.'; }, when: duelMap },
  { text: function () { return bindLabel('chatTeam') + ' takımına, ' + bindLabel('chatAll') + ' herkese yazar.'; }, when: function () { return !!mpRole; } }
];
function pickLoadTip() {
  var fit = [];
  for (var i = 0; i < LOAD_TIPS.length; i++) if (i !== loadTip && (!LOAD_TIPS[i].when || LOAD_TIPS[i].when())) fit.push(i);
  loadTip = fit[Math.floor(Math.random() * fit.length)];
  return LOAD_TIPS[loadTip].text();
}
function loadFacts() {
  var n = teamTotals(), out = [n.blue + 'v' + n.red];
  if (matchBots.blue + matchBots.red > 0) out.push(DIFF_TR[botDifficulty] + ' bot');
  out.push(killLimit > 0 ? 'Hedef ' + killLimit + ' öldürme' : 'Öldürme sınırı yok');
  if (timeLimit > 0) out.push(timeLimit + ' dakika');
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
  loadOpen = true; loadPainted = false; loadFrames = 0; loadAt = performance.now();
  warmPending = true;                                   // efektler bu ekranın arkasında bir kez çizilir
  triggerHeld = false; triggerQueued = false; triggerHeavyQueued = false; dragging = false;
  hideScoreboard();
  var art = 'previews/' + currentMapId + '_hero.jpg';
  if (loadArtEl.getAttribute('src') !== art) loadArtEl.setAttribute('src', art);
  loadModeEl.textContent = duelMap() ? '1v1 düello' : mapRestricted() ? 'Takım ölüm maçı, yalnız AWP ve Deagle' : 'Takım ölüm maçı';
  loadMapEl.textContent = currentMap.name.toUpperCase();
  loadTeamEl.textContent = matchTeam === 'red' ? 'Kırmızı takım' : 'Mavi takım';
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
  loadEl.className = 'off';
  var turn = ++loadTurn;
  setTimeout(function () { if (turn === loadTurn) loadEl.className = ''; }, 340);
  // silah menüsü kendi korumasını kapanınca verir; açılmadıysa koruma şimdi başlar
  if (!(buy && openBuyMenu(true)) && player.hp > 0) player.protectUntil = duelMap() ? 0 : performance.now() / 1000 + SPAWN_PROTECT;
}
// maç bitti, lobiye dönüldü ya da kopan maç geri yüklendi: iz bırakmadan kapan
function cancelMatchLoad() {
  loadOpen = loadThenBuy = false;
  loadTurn++;
  loadEl.className = '';
}
