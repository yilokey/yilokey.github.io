/* BASIC-STRIKE · Ayarlar
   Ayarları tarayıcıdan yükler, kaydeder ve ayar sürgülerini çalıştırır. */
'use strict';

// FPS sürgülerinin durakları; en küçük ve en büyük sınır da buradan gelir
var FPS_STEPS = [30, 45, 60, 75, 90, 100, 120, 144, 160, 165, 180, 200, 240, 280, 300, 320, 360, 400];
function fpsClean(v) { return Math.max(FPS_STEPS[0], Math.min(FPS_STEPS[FPS_STEPS.length - 1], Math.round(v))); }

// --- ayarlar: yükle / kaydet ---
var stored = {};
try {
  var rawSettings = localStorage.getItem('dust2-settings-r7');
  stored = JSON.parse(rawSettings || '{}') || {};
  if (!rawSettings) {
    // r6 ayarlarını koru
    var legacy = JSON.parse(localStorage.getItem('dust2-settings-r6') || '{}') || {};
    for (var lk in legacy) stored[lk] = legacy[lk];
  }
} catch (e) { stored = {}; }
if (stored.sens > 0) sens = sensClean(stored.sens);
if (typeof stored.rawMouse === 'boolean') rawMouse = stored.rawMouse;
if (typeof stored.fov === 'number' && stored.fovV === 2) baseFov = fovClean(stored.fov);      // eski sürüm 75'i herkese kendisi yazıyordu: o kayıt sayılmaz, 65'ten başlanır
if (typeof stored.vol === 'number') vol = stored.vol;
// eski sürümün kendiliğinden verdiği "OYUNCU42" gibi adlar girilmiş sayılmaz, oyuncuya sorulur
if (typeof stored.name === 'string' && (stored.nameSet || !/^OYUNCU\d\d$/.test(stored.name))) userName = sanitizeName(stored.name);
if (typeof stored.avatar === 'string' && avatarById(stored.avatar)) avatarId = stored.avatar;
if (typeof stored.brightness === 'number') brightness = Math.max(0.6, Math.min(1.8, stored.brightness));
if (stored.map === 'lego2') stored.map = 'awp_lego_2';
if (stored.map === 'dust2' || stored.map === 'dust2_flat') stored.map = 'kervan';      // kaldırılan harita
if (stored.mapFree === 'dust2_flat') stored.mapFree = 'kervan';
if (stored.map && MAP_DEFS[stored.map]) selectedMapId = stored.map;
if (stored.mapFree && MAP_DEFS[stored.mapFree] && !MAP_DEFS[stored.mapFree].duel) lastFreeMap = stored.mapFree;
if (!MAP_DEFS[selectedMapId].duel) lastFreeMap = selectedMapId;
if (stored.team === 'blue' || stored.team === 'red') matchTeam = stored.team;
player.team = matchTeam;
if (typeof stored.botsBlue === 'number') matchBots.blue = stored.botsBlue | 0;
if (typeof stored.botsRed === 'number') matchBots.red = stored.botsRed | 0;
if (stored.crosshair && typeof stored.crosshair === 'object') {
  var sc2 = stored.crosshair;
  if (typeof sc2.color === 'string') chCfg.color = sc2.color;
  if (typeof sc2.size === 'number') chCfg.size = Math.max(2, Math.min(14, sc2.size));
  if (typeof sc2.thickness === 'number') chCfg.thickness = Math.max(1, Math.min(5, sc2.thickness));
  if (typeof sc2.gap === 'number') chCfg.gap = Math.max(0, Math.min(12, sc2.gap));
  if (typeof sc2.dot === 'number') chCfg.dot = sc2.dot ? 1 : 0;
  if (typeof sc2.dynamic === 'number') chCfg.dynamic = sc2.dynamic ? 1 : 0;
}
bindLoad(stored.keys);
/* FPS sınırı ilk açılışta ekranın Hz değerine ayarlanır. Bilgisayar açılışta meşgulken ekran yavaş ölçülebilir:
   birkaç ölçümün en yükseği alınır, sonra kaydedilir ve bir daha kendiliğinden değişmez.
   Eski sürüm 120'yi herkese kendisi yazıyordu; o 120 seçilmiş sayılmaz */
var fpsPicked = { game: false, menu: false };
if (stored.fpsPicked && typeof stored.fpsPicked === 'object') fpsPicked = { game: !!stored.fpsPicked.game, menu: !!stored.fpsPicked.menu };
else fpsPicked = { game: stored.fpsGame > 0 && stored.fpsGame !== 120, menu: stored.fpsMenu > 0 && stored.fpsMenu !== 120 };
if (stored.fpsGame > 0) fpsGame = fpsClean(stored.fpsGame);
if (stored.fpsMenu > 0) fpsMenu = fpsClean(stored.fpsMenu);
var fpsLooks = fpsPicked.game && fpsPicked.menu ? 0 : 6, fpsBest = 60;      // kalan ölçüm, şimdiye kadarki en yüksek Hz
function fpsFromScreen() {
  fpsBest = Math.max(fpsBest, screenHzName());
  if (!fpsPicked.game) fpsGame = fpsClean(fpsBest);
  if (!fpsPicked.menu) fpsMenu = fpsClean(fpsBest);
  if (--fpsLooks <= 0) { fpsPicked.game = fpsPicked.menu = true; persistSettings(); }
  syncSettingLabels();
}
// eski sürüm her yazıyı açık kaydediyordu: o kayıttaki "açık" seçilmiş sayılmaz, "kapalı" oyuncunun seçimidir
if (stored.hudShow && typeof stored.hudShow === 'object')
  for (var hk in hudShow) if (typeof stored.hudShow[hk] === 'boolean' && (stored.hudV === 2 || !stored.hudShow[hk])) hudShow[hk] = stored.hudShow[hk];
if (typeof stored.menuStill === 'boolean') menuStill = stored.menuStill;
if (typeof stored.radarTurn === 'boolean' && stored.radarV === 2) radarTurn = stored.radarTurn;      // eski sürüm açık olarak kendi kaydediyordu
if (typeof stored.snowFall === 'boolean') snowFall = stored.snowFall;
loadAgents();
loadKnifeLook(stored.knife);      // eski sürüm seçimi buraya yazıyordu
if (typeof stored.devconsole === 'boolean') devConsoleEnabled = stored.devconsole;
if (stored.difficulty === 'easy' || stored.difficulty === 'normal' || stored.difficulty === 'hard') botDifficulty = stored.difficulty;
if (stored.killLimit === 0 || stored.killLimit === 15 || stored.killLimit === 30 || stored.killLimit === 50) killLimit = stored.killLimit;
if (stored.timeLimit === 0 || stored.timeLimit === 5 || stored.timeLimit === 10 || stored.timeLimit === 15) timeLimit = stored.timeLimit;
if (stored.mode === 'casual') matchMode = 'casual';
if (ROUND_GOALS.indexOf(stored.rounds) >= 0) roundGoal = stored.rounds;
if (MAP_DEFS[selectedMapId].duel) preDuelBots = { blue: matchBots.blue, red: matchBots.red };      // öbür haritalara dönünce geçerli olacak bot sayısı

clampBotCounts();

function persistSettings() {
  try {
    var bots = (duelMap() && preDuelBots) || matchBots;
    localStorage.setItem('dust2-settings-r7', JSON.stringify({
      sens: sens, rawMouse: rawMouse, fov: baseFov, fovV: 2, vol: vol, god: godMode, inf: infAmmo,
      brightness: brightness, crosshair: chCfg, devconsole: devConsoleEnabled,
      map: selectedMapId, mapFree: lastFreeMap, team: casualFlipped ? otherTeam(matchTeam) : matchTeam,           // devre arasındaki taraf değişimi ayara yazılmaz
      botsBlue: casualFlipped ? bots.red : bots.blue, botsRed: casualFlipped ? bots.blue : bots.red,
      difficulty: botDifficulty, killLimit: killLimit, timeLimit: timeLimit, mode: matchMode, rounds: roundGoal,
      name: userName, nameSet: hasPlayerName(), avatar: avatarId, menuStill: menuStill, radarTurn: radarTurn, radarV: 2, snowFall: snowFall, knife: knifeLook, keys: bindSave(),
      fpsGame: fpsGame, fpsMenu: fpsMenu, fpsPicked: fpsPicked, hudShow: hudShow, hudV: 2
    }));
  } catch (e) {}
}
function syncSettingLabels() {
  if (sensEl) sensEl.value = sens;
  if (fovEl) { fovEl.min = FOV_MIN; fovEl.max = FOV_MAX; fovEl.value = baseFov; }
  if (volEl) volEl.value = vol;
  if (brightEl) brightEl.value = brightness;
  if (sensValEl) sensValEl.value = sensText(sens);
  if (rawMouseEl) rawMouseEl.checked = rawMouse;
  if (fovValEl) fovValEl.textContent = baseFov;
  if (volValEl) volValEl.textContent = Math.round(vol * 100) + '%';
  if (brightValEl) brightValEl.textContent = brightness.toFixed(2);
  syncFpsSlider(fpsGameEl, fpsGameValEl, fpsGame);
  syncFpsSlider(fpsMenuEl, fpsMenuValEl, fpsMenu);
}
function syncFpsSlider(el, valEl, fps) {
  var at = 0;
  for (var i = 1; i < FPS_STEPS.length; i++) if (Math.abs(FPS_STEPS[i] - fps) < Math.abs(FPS_STEPS[at] - fps)) at = i;
  if (el) { el.max = FPS_STEPS.length - 1; el.value = at; el.setAttribute('aria-valuetext', fps + ' FPS'); }
  if (valEl) valEl.textContent = fps;
}
// ölçülen değeri bilinen ekran hızlarına yuvarlar (143,9 → 144)
function screenHzName() {
  var known = [60, 75, 90, 100, 120, 144, 165, 180, 200, 240, 280, 300, 360, 480];
  for (var i = 0; i < known.length; i++) if (Math.abs(known[i] - screenHz) < known[i] * 0.02) return known[i];
  return Math.round(screenHz);
}
// ayarlar ekranı açıkken: o anki FPS ve ekranın yenileme hızı
function updateFpsNow() {
  if (fpsNowEl) fpsNowEl.textContent = txt('Şu an {0} FPS · Ekranın {1} Hz', fpsVal.toFixed(0), screenHzName());
}

function applySettings() {
  if (masterGain) masterGain.gain.value = vol;
  if (!scoped) { camera.fov = baseFov; camera.updateProjectionMatrix(); }
  if (renderer.domElement) renderer.domElement.style.filter = 'brightness(' + brightness.toFixed(2) + ')';
}

syncSettingLabels();
syncCrosshairUI();

// --- ayarların bölümleri: Geliştirici, Genel, Görüntü, Fare ve nişan, Kontroller ---
var settingsPart = 'general';
function setSettingsPart(id) {
  settingsPart = id;
  var i, on, parts = document.querySelectorAll('.setpart'), btns = document.querySelectorAll('.subbtn');
  for (i = 0; i < parts.length; i++) parts[i].classList.toggle('on', parts[i].getAttribute('data-part') === id);
  for (i = 0; i < btns.length; i++) {
    on = btns[i].getAttribute('data-part') === id;
    btns[i].classList.toggle('active', on);
    btns[i].setAttribute('aria-pressed', on);
  }
  document.querySelector('.tabpane[data-pane=settings]').scrollTop = 0;
  if (id === 'dev') updateDevState();
}
Array.prototype.forEach.call(document.querySelectorAll('.subbtn'), function (b) {
  b.addEventListener('click', function () { setSettingsPart(b.getAttribute('data-part')); });
});

// --- sınırsız şarjör / ölümsüzlük / konsol anahtarları ---
function syncToggles() {
  if (godEl) godEl.checked = godMode;
  if (infEl) infEl.checked = infAmmo;
  if (devChkEl) devChkEl.checked = devConsoleEnabled;
  if (devMsgEl) devMsgEl.textContent = devConsoleEnabled
    ? txt('Oyun içinde {0} tuşuyla veya yukarıdaki düğmeyle açılır.', bindLabel('console'))
    : txt('Kapalıyken {0} tuşu çalışmaz. Önce yukarıdan aç.', bindLabel('console'));
  if (openConsoleEl) openConsoleEl.disabled = !devConsoleEnabled;
  updateHudAmmo();
}

if (godEl) godEl.addEventListener('change', function () {
  if (mpRole === 'guest') { godMode = false; godEl.checked = false; return; }
  godMode = !!godEl.checked; persistSettings();
});
if (infEl) infEl.addEventListener('change', function () {
  if (mpRole === 'guest') { infAmmo = false; infEl.checked = false; return; }
  infAmmo = !!infEl.checked; persistSettings(); syncToggles();
});
if (devChkEl) devChkEl.addEventListener('change', function () {
  devConsoleEnabled = !!devChkEl.checked;
  if (!devConsoleEnabled && consoleOpen) dcClose();
  persistSettings();
  syncToggles();
});
syncToggles();

sensEl.addEventListener('input', function () {
  sens = sensClean(parseFloat(sensEl.value) || 1);
  syncSettingLabels(); persistSettings();
});
// kutuya elle de yazılır; 0,35 ile 0.35 aynıdır, sayı değilse eski değer kalır
sensValEl.addEventListener('change', function () {
  var v = parseFloat(sensValEl.value.trim().replace(',', '.'));
  if (isFinite(v)) sens = sensClean(v);
  syncSettingLabels(); persistSettings();
});
sensValEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') sensValEl.blur(); });
// yeni seçim, imleç bir sonraki kez kilitlenince geçerli olur
rawMouseEl.addEventListener('change', function () { rawMouse = rawMouseEl.checked; persistSettings(); });
if (volEl) volEl.addEventListener('input', function () {
  vol = Math.max(0, Math.min(1, parseFloat(volEl.value)));
  if (masterGain) masterGain.gain.value = vol;
  syncSettingLabels(); persistSettings();
});
if (fovEl) fovEl.addEventListener('input', function () {
  baseFov = fovClean(parseInt(fovEl.value, 10));
  applySettings();
  syncSettingLabels(); persistSettings();
});
if (brightEl) brightEl.addEventListener('input', function () {
  brightness = Math.max(0.6, Math.min(1.8, parseFloat(brightEl.value) || 1));
  applySettings();
  syncSettingLabels(); persistSettings();
});
if (fpsGameEl) fpsGameEl.addEventListener('input', function () {
  fpsGame = FPS_STEPS[+fpsGameEl.value] || 120; fpsPicked.game = true;
  syncSettingLabels(); persistSettings();
});
if (fpsMenuEl) fpsMenuEl.addEventListener('input', function () {
  fpsMenu = FPS_STEPS[+fpsMenuEl.value] || 120; fpsPicked.menu = true;
  syncSettingLabels(); persistSettings();
});

var radarTurnEl = document.getElementById('radarTurn');
radarTurnEl.checked = radarTurn;
radarTurnEl.addEventListener('change', function () { radarTurn = radarTurnEl.checked; persistSettings(); });
var snowFallEl = document.getElementById('snowFall');
snowFallEl.checked = snowFall;
snowFallEl.addEventListener('change', function () { snowFall = snowFallEl.checked; persistSettings(); });

// dil: seçilince oyun yeni dille yeniden açılır (game/ui/language.js)
Array.prototype.forEach.call(document.querySelectorAll('#langSeg .segbtn'), function (b) {
  var id = b.getAttribute('data-lang');
  b.classList.toggle('active', id === LANG);
  b.setAttribute('aria-pressed', id === LANG);
  b.addEventListener('click', function () { langSet(id); });
});
