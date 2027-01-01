/* BASIC-STRIKE · Konsol komutları
   Yeni komut için COMMANDS listesine bir satır ekle; yardım, öneri ve tamamlama kendiliğinden çalışır.
   Konsol penceresi: game/dev/console.js */
'use strict';

/* name: komut · alias: aynı işi yapan adlar · args: kullanım · desc: ne işe yarar
   need: en az kaç değer ister · opts(i, a): i. değer için öneriler · now(): şu anki değer
   host: çok oyunculuda yalnız oda sahibi kullanır · match: maç gerekir · run(a): a = yazılan değerler */
var COMMANDS = [
  // ---------- ayarlar ----------
  cmdNumber('sens', [], txt('fare hassasiyeti'), SENS_MIN, SENS_MAX, sensText, function () { return sens; }, function (v) { sens = sensClean(v); }),
  cmdNumber('fov', [], txt('görüş açısı'), FOV_MIN, FOV_MAX, 0, function () { return baseFov; }, function (v) { baseFov = fovClean(v); }),
  cmdNumber('brightness', ['parlaklik'], txt('ekran parlaklığı'), 0.6, 1.8, 2, function () { return brightness; }, function (v) { brightness = v; }),
  cmdNumber('volume', ['vol', 'ses'], txt('ses (0.5 ya da 50 yaz)'), 0, 1, 2, function () { return vol; }, function (v) { vol = v; }, function (v) { return v > 1 ? v / 100 : v; }),
  { name: 'crosshair', alias: ['ch', 'nisan'], group: txt('AYARLAR'), args: txt('<özellik> <değer>'), desc: txt('nişan çizgisi'),
    opts: function (i, a) {
      if (i === 0) return [['color', txt('renk, #00ff66 gibi')], ['size', txt('boyut 2-14')], ['thickness', txt('kalınlık 1-5')], ['gap', txt('boşluk 0-12')], ['dot', txt('nokta 0/1')], ['dynamic', txt('açılıp kapanma 0/1')], ['reset', txt('varsayılana dön')]];
      if (i > 1) return [];
      if (a[0] === 'dot' || a[0] === 'dynamic') return ONOFF;
      if (a[0] === 'color') return [['#4dff88', txt('yeşil')], ['#00ffff', txt('turkuaz')], ['#ffff00', txt('sarı')], ['#ff4040', txt('kırmızı')], ['#ffffff', txt('beyaz')]];
      return [];
    },
    now: function () { return txt('{0}, boyut {1}, kalınlık {2}, boşluk {3}, nokta {4}, dinamik {5}', chCfg.color, chCfg.size, chCfg.thickness, chCfg.gap, chCfg.dot, chCfg.dynamic); },
    run: cmdCrosshair },
  { name: 'keys', alias: ['tuslar', 'binds'], group: txt('AYARLAR'), desc: txt('tuşların listesi (Ayarlar → Kontroller bölümünden değişir)'), run: function () {
    for (var i = 0; i < BINDS.length; i++) dcLog(BINDS[i].name + ': ' + (binds[BINDS[i].id].filter(Boolean).map(keyName).join(' / ') || txt('tuş yok')));
  } },

  // ---------- maç ----------
  { name: 'map', alias: ['harita'], group: txt('MAÇ'), args: '<harita>', desc: txt('haritayı değiştir'), need: 1, host: true,
    opts: function (i) { return i ? [] : Object.keys(MAP_DEFS).map(function (id) { return [id, MAP_DEFS[id].name]; }); },
    now: function () { return currentMap ? currentMapId : '-'; },
    run: function (a) {
      var id = a[0].toLowerCase();
      if (!MAP_DEFS[id]) return cmdErr(txt('Böyle bir harita yok. Haritalar: {0}', Object.keys(MAP_DEFS).join(', ')));
      if (!selectMap(id, true)) return cmdErr(txt('Harita değiştirilemedi. Banana 1v1 en çok iki kişiyle oynanır.'));
      dcLog(txt('Harita: {0}{1}', currentMap.name, (startedOnce ? txt(', botlar yeniden doğdu.') : '')), 'ok');
    } },
  { name: 'team', alias: ['takim'], group: txt('MAÇ'), args: '<blue|red|spec>', desc: txt('takım değiştir ya da izleyici ol'), need: 1,
    opts: function (i) { return i ? [] : TEAMS.concat('spec'); }, now: function () { return watching ? 'spec' : player.team; },
    run: function (a) {
      if (/^(spec|izle)/i.test(a[0])) {
        if (!matchOn()) return cmdErr(txt('İzleyicilik yalnız maç sürerken seçilir.'));
        chooseSide('spec');
        dcLog(txt('İzleyicisin. Dönmek için: team blue ya da team red'), 'ok');
        return;
      }
      var t = cmdTeam(a[0]);
      if (!t) return cmdErr(txt('Kullanım: team blue ya da team red'));
      setTeam(t);
      dcLog(mpRole === 'guest' ? txt('İstek oda sahibine gönderildi.') : round.on ? txt('Takım sonraki turda: {0}', (t === 'blue' ? txt('mavi') : txt('kırmızı'))) : txt('Takım: {0}', (t === 'blue' ? txt('mavi') : txt('kırmızı'))), 'ok');
    } },
  { name: 'bots', alias: ['bot'], group: txt('MAÇ'), args: '<blue|red> <0-15>', desc: txt('bot sayısı (kendi takımında en çok 14)'), need: 2, host: true,
    opts: function (i) { return i === 0 ? TEAMS : []; }, now: function () { return txt('mavi {0}, kırmızı {1}', matchBots.blue, matchBots.red); },
    run: function (a) {
      var t = cmdTeam(a[0]), n = parseInt(a[1], 10);
      if (!t || !isFinite(n)) return cmdErr(txt('Kullanım: bots blue 8'));
      if (!setBotCounts(t, n)) return cmdErr(txt('Bu haritada bot sayısı değişmez.'));
      dcLog(txt('{0} takımda {1} bot{2}', (t === 'blue' ? txt('Mavi') : txt('Kırmızı')), matchBots[t], (round.on ? txt(', sonraki turda.') : startedOnce ? txt(', yeniden doğdular.') : '.')), 'ok');
    } },
  { name: 'difficulty', alias: ['zorluk'], group: txt('MAÇ'), args: '<easy|normal|hard>', desc: txt('bot zorluğu'), need: 1, host: true,
    opts: function (i) { return i ? [] : [['easy', 'kolay'], ['normal', 'normal'], ['hard', 'zor']]; }, now: function () { return botDifficulty; },
    run: function (a) {
      if (!setDifficulty(a[0].toLowerCase())) return cmdErr(txt('Kullanım: difficulty easy, normal ya da hard'));
      dcLog(txt('Bot zorluğu: {0}', DIFF_TR[botDifficulty]), 'ok');
    } },
  { name: 'mode', alias: ['mod'], group: txt('MAÇ'), args: '<dm|casual|1v1>', desc: txt('oyun modu (maç başlamadan)'), need: 1, host: true,
    opts: function (i) { return i ? [] : [['dm', txt('ölüm maçı')], ['casual', txt('turlu maç')], ['1v1', txt('bire bir')]]; }, now: modeName,
    run: function (a) {
      var v = cmdFold(a[0]);
      if (startedOnce && !matchEnded) return cmdErr(txt('Mod maç sürerken değişmez. Önce lobiye dön ya da: endmatch'));
      if (!setMatchMode(v === 'olum' ? 'dm' : v === '1v1' || v === 'duello' ? 'duel' : v)) return cmdErr(txt('Kullanım: mode dm, mode casual ya da mode 1v1 (odada en çok 2 kişi)'));
      dcLog(txt('Mod: {0} · {1}', modeName(), currentMap.name), 'ok');
    } },
  { name: 'rounds', alias: ['tur'], group: txt('MAÇ'), args: '<8|13|20|30|50>', desc: txt('casual: maçı almak için kazanılacak tur'), need: 1, host: true,
    opts: function (i) { return i ? [] : ROUND_GOALS.map(function (n) { return [String(n), txt('tur')]; }); }, now: function () { return roundGoal; },
    run: function (a) {
      if (!setRoundGoal(a[0])) return cmdErr(txt('Kullanım: rounds 8, 13, 20, 30 ya da 50 (casual maçı sürerken değişmez)'));
      dcLog(txt('Maçı alan: {0} tur kazanan', roundGoal), 'ok');
    } },
  { name: 'killlimit', alias: ['hedef'], group: txt('MAÇ'), args: '<15|30|50|0>', desc: txt('öldürme hedefi (0 sınırsız)'), need: 1, host: true,
    opts: function (i) { return i ? [] : [['15', ''], ['30', ''], ['50', ''], ['0', txt('sınırsız')]]; }, now: function () { return killLimit || txt('sınırsız'); },
    run: function (a) {
      if (!setKillLimit(a[0])) return cmdErr(txt('Kullanım: killlimit 15, 30, 50 ya da 0'));
      dcLog(txt('Öldürme hedefi: {0}{1}', (killLimit || txt('sınırsız')), (round.on ? txt(' (ölüm maçında geçerli, casual için: rounds)') : startedOnce ? txt(', skor sıfırlandı.') : '')), 'ok');
    } },
  { name: 'timelimit', alias: ['sure'], group: txt('MAÇ'), args: '<5|10|15|0>', desc: txt('maç süresi, dakika (0 sınırsız)'), need: 1, host: true,
    opts: function (i) { return i ? [] : [['5', txt('dakika')], ['10', txt('dakika')], ['15', txt('dakika')], ['0', txt('sınırsız')]]; }, now: function () { return timeLimit ? txt('{0} dk', timeLimit) : txt('sınırsız'); },
    run: function (a) {
      if (!setTimeLimit(a[0])) return cmdErr(txt('Kullanım: timelimit 5, 10, 15 ya da 0'));
      dcLog(txt('Maç süresi: {0}{1}', (timeLimit ? txt('{0} dk', timeLimit) : txt('sınırsız')), (round.on ? txt(' (ölüm maçında geçerli)') : '')), 'ok');
    } },
  cmdSwitch('friendlyfire', ['ff', 'mp_friendlyfire', 'dostatesi'], txt('dost ateşi'), function () { return friendlyFire; }, setFriendlyFire, txt('MAÇ')),
  { name: 'hitcheck', alias: ['vurus'], group: txt('MAÇ'), args: '<off|log|on|report|reset>', desc: txt('konukların vuruşlarını denetle'), need: 1, host: true,
    opts: function (i) { return i ? [] : [['off', txt('kapalı')], ['log', txt('yalnız kaydet')], ['on', txt('uymayanı sayma')], ['report', txt('sonuçları göster')], ['reset', txt('kaydı sil')]]; },
    now: function () { return hitMode; }, run: cmdHitCheck },
  { name: 'start', alias: ['baslat'], group: txt('MAÇ'), desc: txt('maçı başlat'), run: function () {
    if (startedOnce) return cmdErr(txt('Maç zaten sürüyor. Baştan başlatmak için: restart'));
    dcClose(true); startMatch();
  } },
  { name: 'restart', alias: ['yeniden'], group: txt('MAÇ'), desc: txt('maçı baştan başlat'), host: true, match: true, run: function () { dcClose(true); startMatch(); } },
  { name: 'endmatch', alias: ['bitir'], group: txt('MAÇ'), desc: txt('maçı bitir'), host: true, match: true, run: function () { dcClose(true); endMatch(txtNet('Konsoldan bitirildi')); } },
  { name: 'stats', alias: ['durum'], group: txt('MAÇ'), desc: txt('maçın ve oyuncunun durumu'), run: cmdStats },

  // ---------- deneme / hile ----------
  cmdSwitch('god', ['tanri', 'olumsuzluk'], txt('ölümsüzlük'), function () { return godMode; }, function (v) { godMode = v; syncToggles(); persistSettings(); }),
  cmdSwitch('infammo', ['inf', 'sinirsiz'], txt('sınırsız mermi'), function () { return infAmmo; }, function (v) { infAmmo = v; syncToggles(); persistSettings(); }),
  cmdSwitch('noclip', ['uc'], txt('duvarlardan geç'), function () { return noclip; }, function (v) { noclip = v; }),
  { name: 'give', alias: ['cephane'], group: txt('DENEME'), desc: txt('mermi ve bombaları doldur'), host: true, match: true, run: function () {
    for (var i = 0; i < WEAPONS.length; i++) { ammo[i] = WEAPONS[i].magSize; reserve[i] = WEAPONS[i].reserveMax; }
    nades.smoke = 1; nades.flash = 2; nades.he = 1;
    updateHudAmmo(); updateHudNades();
    dcLog(txt('Mermi ve bombalar dolduruldu.'), 'ok');
  } },
  { name: 'money', alias: ['para'], group: txt('DENEME'), args: '<0-16000>', desc: txt('casual: parayı ayarla'), need: 1, host: true, match: true, now: function () { return cash; }, run: function (a) {
    var v = cmdParse(a[0]);
    if (!moneyOn()) return cmdErr(txt('Para yalnız casual modunda, paralı haritalarda var (Kervan, Ayaz, Köy).'));
    if (v === null) return cmdErr(txt('Kullanım: money 16000'));
    cash = Math.max(0, Math.min(CASH_MAX, Math.round(v)));
    dcLog(txt('Para: {0}', cashText(cash)), 'ok');
  } },
  { name: 'heal', alias: ['can'], group: txt('DENEME'), desc: txt('canı ve zırhı doldur'), host: true, match: true, run: function () {
    if (player.hp <= 0) return cmdErr(txt('Ölüyken olmaz. Yeniden doğmak için: respawn'));
    player.hp = 100; player.armor = 100; player.helmet = true;
    updateHudHealth();
    dcLog(txt('Can ve zırh dolduruldu.'), 'ok');
  } },
  { name: 'respawn', alias: ['dog'], group: txt('DENEME'), desc: txt('hemen yeniden doğ'), host: true, match: true, run: function () {
    if (watching) return cmdErr(txt('İzleyiciyken olmaz. Önce takım seç: team blue'));
    if (casualOn() && round.on) casualPlaceMe(casualSpots(player.team)(), player.hp <= 0);
    else respawn();
    dcLog(txt('Yeniden doğdun: {0}', teamSpawnDef(player.team).name), 'ok');
  } },
  { name: 'kill', alias: ['oldur'], group: txt('DENEME'), desc: txt('kendini öldür'), match: true, run: function () {
    if (player.hp <= 0) return cmdErr(txt('Zaten ölüsün.'));
    player.hp = 0; playerDie();
    dcLog(txt('Öldün.'), 'ok');
  } },
  { name: 'pos', alias: ['konum'], group: txt('DENEME'), desc: txt('bulunduğun yer'), run: function () {
    dcLog('tp ' + player.x.toFixed(1) + ' ' + player.z.toFixed(1), 'ok', 'tp ' + player.x.toFixed(1) + ' ' + player.z.toFixed(1));
    dcLog(txt('yükseklik {0}, yön {1}°', player.y.toFixed(2), (((player.yaw * 180 / Math.PI) % 360 + 360) % 360).toFixed(0)), 'dim');
  } },
  { name: 'tp', alias: ['isik', 'isinla'], group: txt('DENEME'), args: '<x> <z>', desc: txt('ışınlan (yerini pos söyler)'), need: 2, host: true, match: true, run: function (a) {
    var x = cmdParse(a[0]), z = cmdParse(a[1]);
    if (x === null || z === null) return cmdErr(txt('Kullanım: tp 12 -4.5'));
    player.x = x; player.z = z; player.y = 0; player.vx = player.vz = 0;
    dcLog(txt('Işınlandın: {0}, {1}', x.toFixed(1), z.toFixed(1)), 'ok');
    if (!openAt(x, z)) dcLog(txt('Burası duvarın içi olabilir. Çıkamazsan: noclip 1 ya da respawn'), 'dim');
  } },
  { name: 'scope', alias: ['zoom'], group: txt('DENEME'), args: '<0|1|2>', desc: txt('AWP dürbünü'), need: 1, match: true,
    opts: function (i) { return i ? [] : [['0', txt('kapalı')], ['1', '1x'], ['2', '2x']]; }, run: function (a) {
      if (currentWeapon().id !== 'sniper') return cmdErr(txt('Dürbün yalnız AWP elindeyken çalışır.'));
      scopeLevel = Math.max(0, Math.min(2, Math.round(cmdParse(a[0]) || 0)));
      applyScope();
      dcLog(txt('Dürbün: {0}', (scopeLevel ? scopeLevel + 'x' : txt('kapalı'))), 'ok');
    } },
  { name: 'spawnprotect', alias: ['koruma'], group: txt('DENEME'), args: '<0-15>', desc: txt('doğuş koruması, saniye'), need: 1, host: true,
    now: function () { return txt('{0} sn', SPAWN_PROTECT); }, run: function (a) {
      var v = cmdParse(a[0]);
      if (v === null) return cmdErr(txt('Kullanım: spawnprotect 3'));
      SPAWN_PROTECT = Math.max(0, Math.min(15, v));
      dcLog(txt('Doğuş koruması: {0} sn', SPAWN_PROTECT), 'ok');
    } },

  // ---------- konsol ----------
  { name: 'help', alias: ['?', 'yardim'], group: txt('KONSOL'), args: '<komut>', desc: txt('komut listesi ya da bir komutun açıklaması'),
    opts: function (i) { return i ? [] : COMMANDS.map(function (c) { return [c.name, c.desc]; }); }, run: cmdHelp },
  { name: 'copy', alias: ['kopyala'], group: txt('KONSOL'), desc: txt('konsoldaki yazıyı kopyala'), run: function () { dcCopy(); } },
  { name: 'clear', alias: ['temizle', 'cls'], group: txt('KONSOL'), desc: txt('konsolu temizle'), run: function () { dcClear(); } },
  { name: 'exit', alias: ['quit', 'close', 'kapat'], group: txt('KONSOL'), desc: txt('konsolu kapat'), run: function () { dcClose(); } }
];
var ONOFF = [['1', txt('açık')], ['0', txt('kapalı')]];
var TEAMS = [['blue', txt('mavi')], ['red', txt('kırmızı')]];

// ---------- yardımcılar ----------
function cmdErr(text) { dcLog(text, 'err'); }
// 1.2 ve 1,2 ikisi de olur; sayı değilse null
function cmdParse(v) {
  var n = parseFloat(String(v === undefined ? '' : v).replace(',', '.'));
  return isFinite(n) ? n : null;
}
// Türkçe harfsiz ve küçük: "Süre" → "sure"
function cmdFold(s) {
  var from = 'çğıöşüİÇĞÖŞÜ', to = 'cgiosuicgosu';
  return String(s).replace(/[çğıöşüİÇĞÖŞÜ]/g, function (c) { return to[from.indexOf(c)]; }).toLowerCase();
}
function cmdTeam(v) {
  v = cmdFold(v || '');
  return v === 'blue' || v === 'mavi' ? 'blue' : v === 'red' || v === 'kirmizi' ? 'red' : '';
}
// 1/0, on/off, açık/kapalı; değer yoksa tersine çevrilir; anlaşılmazsa null
function cmdOnOff(v, cur) {
  if (v === undefined) return !cur;
  v = cmdFold(v);
  if (/^(1|true|on|evet|acik|ac)$/.test(v)) return true;
  if (/^(0|false|off|hayir|kapali|kapat)$/.test(v)) return false;
  return null;
}
function cmdNumber(name, alias, desc, lo, hi, digits, get, set, fix) {
  function show(v) { return typeof digits === 'function' ? digits(v) : v.toFixed(digits); }
  return { name: name, alias: alias, group: txt('AYARLAR'), args: '<' + lo + '-' + hi + '>', desc: desc, now: function () { return show(get()); },
    run: function (a) {
      if (!a.length) { dcLog(txt('{0} = {1}   ({2} ile {3} arası)', name, show(get()), lo, hi), 'ok'); return; }
      var v = cmdParse(a[0]);
      if (v === null) return cmdErr(txt('Sayı yaz. Örnek: {0} {1}', name, show(get())));
      if (fix) v = fix(v);
      set(Math.max(lo, Math.min(hi, v)));
      applySettings(); syncSettingLabels(); persistSettings();
      dcLog(name + ' = ' + show(get()) + (v < lo || v > hi ? txt('   (en az {0}, en çok {1})', lo, hi) : ''), 'ok');
    } };
}
// takım arkadaşları birbirine hasar verebilsin; odadaki herkese duyurulur
function setFriendlyFire(v) {
  var was = friendlyFire;
  friendlyFire = v;
  if (mpRole !== 'host' || was === v) return;
  mpBroadcastCfg();
  var text = txtNet('Dost ateşi {0}', (v ? txtNet('açıldı: takım arkadaşların da hasar alır') : txtNet('kapandı')));
  chatAddSystem(text);
  mpBroadcast({ t: 'sys', m: text });
}
function cmdSwitch(name, alias, desc, get, set, group) {
  return { name: name, alias: alias, group: group || txt('DENEME'), args: '<0|1>', desc: desc, host: true, opts: function (i) { return i ? [] : ONOFF; },
    now: function () { return get() ? txt('açık') : txt('kapalı'); },
    run: function (a) {
      var v = cmdOnOff(a[0], get());
      if (v === null) return cmdErr(txt('Kullanım: {0} 1 (açık) ya da {1} 0 (kapalı)', name, name));
      set(v);
      dcLog(txtUp(desc.charAt(0)) + desc.slice(1) + ': ' + (v ? txt('açık') : txt('kapalı')), 'ok');
    } };
}
function cmdCrosshair(a) {
  var sub = { renk: 'color', boyut: 'size', kalinlik: 'thickness', thick: 'thickness', bosluk: 'gap', nokta: 'dot', dinamik: 'dynamic', sifirla: 'reset' };
  var s = cmdFold(a[0] || ''), v = cmdParse(a[1]), range = { size: [2, 14], thickness: [1, 5], gap: [0, 12] };
  s = sub[s] || s;
  if (s === 'color') {
    var col = String(a[1] || '').toLowerCase();
    if (/^[0-9a-f]{6}$/.test(col)) col = '#' + col;
    if (!/^#[0-9a-f]{6}$/.test(col)) return cmdErr(txt('Renk 6 haneli olmalı. Örnek: crosshair color #00ff66'));
    chCfg.color = col;
  } else if (range[s]) {
    if (v === null) return cmdErr(txt('Sayı yaz ({0}-{1}). Örnek: crosshair {2} {3}', range[s][0], range[s][1], s, chCfg[s]));
    chCfg[s] = Math.max(range[s][0], Math.min(range[s][1], Math.round(v)));
  } else if (s === 'dot' || s === 'dynamic') {
    var on = cmdOnOff(a[1], !!chCfg[s]);
    if (on === null) return cmdErr(txt('Kullanım: crosshair {0} 1 ya da 0', s));
    chCfg[s] = on ? 1 : 0;
  } else if (s === 'reset') chCfg = { color: '#4dff88', size: 7, thickness: 2, gap: 4, dot: 0, dynamic: 1 };
  else if (s) return cmdErr(txt('Özellikler: color, size, thickness, gap, dot, dynamic, reset'));
  applyCrosshair(); syncCrosshairUI(); persistSettings();
  dcLog(txt('Nişan çizgisi: {0}', cmdFind('crosshair').now()), 'ok');
}
// vuruş kontrolü: game/multiplayer/hit-check.js
function cmdHitCheck(a) {
  var v = a[0].toLowerCase(), L = hitLog, k;
  if (v === 'reset') { hitLogReset(); dcLog(txt('Vuruş kaydı silindi.'), 'ok'); return; }
  if (v !== 'report') {
    if (!setHitMode(v)) return cmdErr(txt('Kullanım: hitcheck off, log, on, report ya da reset'));
    dcLog(txt('Vuruş kontrolü: {0}', { off: txt('kapalı'), log: txt('yalnız kaydet'), on: txt('uymayanı sayma') }[v]), 'ok');
    return;
  }
  dcLog(txt('Vuruş kontrolü: {0} · {1} vuruş, {2} uymayan', hitMode, L.n, L.bad), 'ok');
  for (k in L.why) dcLog('  ' + HIT_WHY[k] + ': ' + L.why[k]);
  for (k in L.who) dcLog(txt('  {0}: {1} vuruşun {2} tanesi uymadı', L.who[k].name, L.who[k].n, L.who[k].bad), 'dim');
  if (L.n) dcLog(txt('Son vuruşların %99 kadarı gövdenin en çok {0} m dışında (hoş görülen {1} m)', hitOut99().toFixed(2), HIT_PAD), 'dim');
}
function cmdStats() {
  var alive = { blue: 0, red: 0 };
  for (var i = 0; i < targets.length; i++) if (targets[i].state === 'alive') alive[targets[i].team]++;
  dcLog(txt('Harita: {0} · Takım: {1} · Skor: {2} - {3}', (currentMap ? currentMap.name : '-'), (player.team === 'blue' ? txt('mavi') : txt('kırmızı')), matchScore.blue, matchScore.red));
  if (warm.on) dcLog(txt('Isınma: kalan {0} sn', Math.ceil(warm.left)));
  else if (round.on) dcLog(txt('Tur: {0} (ilk {1}) · {2} · kalan {3} sn', round.n, roundGoal, { freeze: txt('hazırlık'), live: txt('oynanıyor'), over: txt('bitti') }[round.phase], Math.ceil(round.planted ? bomb.left : round.left)) + (moneyOn() ? txt(' · Para: {0}', cashText(cash)) : ''));
  dcLog(txt('Can: {0} · Zırh: {1} · Silah: {2}', Math.max(0, Math.round(player.hp)), Math.round(player.armor), currentWeapon().name));
  dcLog(txt('Bomba: sis {0}, flaş {1}, el bombası {2}', nades.smoke, nades.flash, nades.he));
  dcLog(txt('Ayaktaki askerler: mavi {0}, kırmızı {1} · FPS: {2}', alive.blue, alive.red, fpsVal.toFixed(0)));
}
function cmdUsage(c) { return c.name + (c.args ? ' ' + c.args : ''); }
function cmdHelp(a) {
  if (a.length) {
    var c = cmdFind(a[0]);
    if (!c) return cmdUnknown(a[0]);
    dcLog(cmdUsage(c), 'ok', c.name + (c.args ? ' ' : ''));
    dcLog(c.desc + (c.host ? txt(' · çok oyunculuda yalnız oda sahibi') : ''));
    if (c.now) dcLog(txt('şu an: {0}', c.now()), 'dim');
    if (c.alias && c.alias.length) dcLog(txt('diğer adları: {0}', c.alias.join(', ')), 'dim');
    return;
  }
  var group = '';
  for (var i = 0; i < COMMANDS.length; i++) {
    var k = COMMANDS[i], g = k.group;
    if (g !== group) { group = g; dcLog(g, 'head'); }
    dcRow(cmdUsage(k), k.desc, k.name + (k.args ? ' ' : ''));
  }
  dcLog(txt('Satıra tıklayınca komut aşağıya yazılır. Birden çok komutu ; ile ayırabilirsin.'), 'dim');
}

// ---------- bulma ve çalıştırma ----------
function cmdFind(word) {
  var w = cmdFold(word);
  for (var i = 0; i < COMMANDS.length; i++) if (COMMANDS[i].name === w || COMMANDS[i].alias && COMMANDS[i].alias.indexOf(w) >= 0) return COMMANDS[i];
  return null;
}
// iki kelime arasında kaç harf fark var
function cmdDistance(a, b) {
  var row = [], i, j;
  for (j = 0; j <= b.length; j++) row[j] = j;
  for (i = 1; i <= a.length; i++) {
    var prev = row[0]; row[0] = i;
    for (j = 1; j <= b.length; j++) {
      var old = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = old;
    }
  }
  return row[b.length];
}
function cmdUnknown(word) {
  var w = cmdFold(word), best = null, bestD = 3;
  for (var i = 0; i < COMMANDS.length; i++) {
    var names = [COMMANDS[i].name].concat(COMMANDS[i].alias || []);
    for (var n = 0; n < names.length; n++) {
      var d = cmdDistance(w, names[n]);
      if (d === 2 && w.split('').sort().join('') === names[n].split('').sort().join('')) d = 1;    // yer değiştirmiş harf: mpa → map
      if (d < bestD && d < names[n].length / 2 + 0.5) { bestD = d; best = COMMANDS[i]; }
    }
  }
  if (best) dcLog(txt('"{0}" diye bir komut yok. Şunu mu demek istedin: {1}', word, best.name), 'err', best.name + (best.args ? ' ' : ''));
  else cmdErr(txt('"{0}" diye bir komut yok. Liste için: help', word));
}
function runCommand(raw) {
  var parts = String(raw || '').split(';');
  for (var i = 0; i < parts.length; i++) {
    var line = parts[i].trim();
    if (!line) continue;
    dcLog(line, 'cmd');
    var a = line.split(/\s+/), c = cmdFind(a.shift());
    if (!c) { cmdUnknown(line.split(/\s+/)[0]); continue; }
    if (c.host && mpRole === 'guest') { cmdErr(txt('Bu komutu yalnız oda sahibi kullanabilir.')); continue; }
    if (c.match && !startedOnce) { cmdErr(txt('Bunun için önce bir maç başlat (start).')); continue; }
    if (a.length < (c.need || 0)) {
      if (!a.length && c.now) dcLog(c.name + ' = ' + c.now(), 'ok');
      dcLog(txt('Kullanım: {0}   {1}', cmdUsage(c), c.desc), 'dim', c.name + ' ');
      continue;
    }
    try { c.run(a); } catch (e) { cmdErr(txt('Komut çalışmadı: {0}', e.message)); }
  }
}
// yazılana göre öneriler: { text: giriş kutusuna yazılacak, show, desc }
function cmdSuggest(text) {
  var head = text.lastIndexOf(';') + 1, pre = text.slice(0, head), line = text.slice(head).replace(/^\s+/, '');
  if (pre) pre += ' ';
  if (!line) return [];
  var words = line.split(/\s+/), last = cmdFold(words[words.length - 1]), out = [], i;
  if (words.length === 1) {
    for (i = 0; i < COMMANDS.length; i++) {
      var c = COMMANDS[i], names = [c.name].concat(c.alias || []), hit = -1;
      for (var n = 0; n < names.length; n++) if (names[n].indexOf(last) === 0) { hit = n; break; }
      if (hit < 0 && last.length > 1 && c.name.indexOf(last) > 0) hit = 9;
      if (hit >= 0) out.push({ text: pre + c.name + (c.args ? ' ' : ''), show: cmdUsage(c), desc: c.desc + (c.now ? ' · ' + c.now() : ''), rank: hit ? 1 : 0 });
    }
    out.sort(function (x, y) { return x.rank - y.rank; });
    return out;
  }
  var cmd = cmdFind(words[0]);
  if (!cmd || !cmd.opts) return [];
  var args = words.slice(1).map(cmdFold), at = args.length - 1, list = cmd.opts(at, args);
  for (i = 0; i < list.length; i++) {
    if (list[i][0].indexOf(last) !== 0) continue;
    var more = at + 1 < (cmd.need || 0) || cmd.opts(at + 1, args.slice(0, at).concat(list[i][0], '')).length || (cmd.name === 'crosshair' && !at && list[i][0] !== 'reset');
    out.push({ text: pre + words.slice(0, -1).concat(list[i][0]).join(' ') + (more ? ' ' : ''), show: list[i][0], desc: list[i][1] });
  }
  return out;
}
