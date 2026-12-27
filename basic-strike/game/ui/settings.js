/* BASIC-STRIKE · Ayarlar
   Ayarları tarayıcıdan yükler, kaydeder ve ayar sürgülerini çalıştırır. */
'use strict';

// --- ayarlar: yükle / kaydet ---
var stored = {};
try {
  var rawSettings = localStorage.getItem('dust2-settings-r7');
  stored = JSON.parse(rawSettings || '{}') || {};
  if (!rawSettings) {
    // r6 ayarlarını koru; yeni varsayılan FOV 75 uygulanır
    var legacy = JSON.parse(localStorage.getItem('dust2-settings-r6') || '{}') || {};
    for (var lk in legacy) stored[lk] = legacy[lk];
    delete stored.fov;
  }
} catch (e) { stored = {}; }
if (typeof stored.sens === 'number') sens = stored.sens;
if (typeof stored.fov === 'number') baseFov = stored.fov;
if (typeof stored.vol === 'number') vol = stored.vol;
// eski sürümün kendiliğinden verdiği "OYUNCU42" gibi adlar girilmiş sayılmaz, oyuncuya sorulur
if (typeof stored.name === 'string' && (stored.nameSet || !/^OYUNCU\d\d$/.test(stored.name))) userName = sanitizeName(stored.name);
if (typeof stored.avatar === 'string' && avatarById(stored.avatar)) avatarId = stored.avatar;
if (typeof stored.brightness === 'number') brightness = Math.max(0.6, Math.min(1.8, stored.brightness));
if (stored.map === 'lego2') stored.map = 'awp_lego_2';
if (stored.map === 'dust2') stored.map = 'dust2_flat';
if (stored.map && MAP_DEFS[stored.map]) selectedMapId = stored.map;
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
if (typeof stored.menuStill === 'boolean') menuStill = stored.menuStill;
if (typeof stored.devconsole === 'boolean') devConsoleEnabled = stored.devconsole;
if (stored.difficulty === 'easy' || stored.difficulty === 'normal' || stored.difficulty === 'hard') botDifficulty = stored.difficulty;
if (stored.killLimit === 0 || stored.killLimit === 15 || stored.killLimit === 30 || stored.killLimit === 50) killLimit = stored.killLimit;
if (stored.timeLimit === 0 || stored.timeLimit === 5 || stored.timeLimit === 10 || stored.timeLimit === 15) timeLimit = stored.timeLimit;

clampBotCounts();

function persistSettings() {
  try {
    localStorage.setItem('dust2-settings-r7', JSON.stringify({
      sens: sens, fov: baseFov, vol: vol, god: godMode, inf: infAmmo,
      brightness: brightness, crosshair: chCfg, devconsole: devConsoleEnabled,
      map: selectedMapId, team: matchTeam, botsBlue: matchBots.blue, botsRed: matchBots.red,
      difficulty: botDifficulty, killLimit: killLimit, timeLimit: timeLimit,
      name: userName, nameSet: hasPlayerName(), avatar: avatarId, menuStill: menuStill, keys: bindSave()
    }));
  } catch (e) {}
}
function syncSettingLabels() {
  if (sensEl) sensEl.value = sens;
  if (fovEl) fovEl.value = baseFov;
  if (volEl) volEl.value = vol;
  if (brightEl) brightEl.value = brightness;
  if (sensValEl) sensValEl.textContent = sens.toFixed(2);
  if (fovValEl) fovValEl.textContent = baseFov;
  if (volValEl) volValEl.textContent = Math.round(vol * 100) + '%';
  if (brightValEl) brightValEl.textContent = brightness.toFixed(2);
}

function applySettings() {
  if (masterGain) masterGain.gain.value = vol;
  if (!scoped) { camera.fov = baseFov; camera.updateProjectionMatrix(); }
  if (renderer.domElement) renderer.domElement.style.filter = 'brightness(' + brightness.toFixed(2) + ')';
}

syncSettingLabels();
syncCrosshairUI();

// --- sınırsız şarjör / ölümsüzlük / konsol anahtarları ---
function syncToggles() {
  if (godEl) godEl.checked = godMode;
  if (infEl) infEl.checked = infAmmo;
  if (devChkEl) devChkEl.checked = devConsoleEnabled;
  if (devMsgEl) devMsgEl.textContent = devConsoleEnabled
    ? 'Oyun içinde ' + bindLabel('console') + ' tuşuyla veya yukarıdaki düğmeyle açılır.'
    : 'Kapalıyken ' + bindLabel('console') + ' tuşu çalışmaz. Önce yukarıdan aç.';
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
  sens = Math.max(0.2, Math.min(3, parseFloat(sensEl.value) || 1));
  syncSettingLabels(); persistSettings();
});
if (volEl) volEl.addEventListener('input', function () {
  vol = Math.max(0, Math.min(1, parseFloat(volEl.value)));
  if (masterGain) masterGain.gain.value = vol;
  syncSettingLabels(); persistSettings();
});
if (fovEl) fovEl.addEventListener('input', function () {
  baseFov = parseInt(fovEl.value, 10) || 75;
  applySettings();
  syncSettingLabels(); persistSettings();
});
if (brightEl) brightEl.addEventListener('input', function () {
  brightness = Math.max(0.6, Math.min(1.8, parseFloat(brightEl.value) || 1));
  applySettings();
  syncSettingLabels(); persistSettings();
});
