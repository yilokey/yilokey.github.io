/* BASIC-STRIKE · Konsol komutları
   Yeni komut için COMMANDS listesine bir satır ekle; yardım, öneri ve tamamlama kendiliğinden çalışır.
   Konsol penceresi: game/dev/console.js */
'use strict';

/* name: komut · alias: aynı işi yapan adlar · args: kullanım · desc: ne işe yarar
   need: en az kaç değer ister · opts(i, a): i. değer için öneriler · now(): şu anki değer
   host: çok oyunculuda yalnız oda sahibi kullanır · match: maç gerekir · run(a): a = yazılan değerler */
var COMMANDS = [
  // ---------- ayarlar ----------
  cmdNumber('sens', [], 'fare hassasiyeti', SENS_MIN, SENS_MAX, sensText, function () { return sens; }, function (v) { sens = sensClean(v); }),
  cmdNumber('fov', [], 'görüş açısı', 60, 120, 0, function () { return baseFov; }, function (v) { baseFov = Math.round(v); }),
  cmdNumber('brightness', ['parlaklik'], 'ekran parlaklığı', 0.6, 1.8, 2, function () { return brightness; }, function (v) { brightness = v; }),
  cmdNumber('volume', ['vol', 'ses'], 'ses (0.5 ya da 50 yaz)', 0, 1, 2, function () { return vol; }, function (v) { vol = v; }, function (v) { return v > 1 ? v / 100 : v; }),
  { name: 'crosshair', alias: ['ch', 'nisan'], group: 'AYARLAR', args: '<özellik> <değer>', desc: 'nişan çizgisi',
    opts: function (i, a) {
      if (i === 0) return [['color', 'renk, #00ff66 gibi'], ['size', 'boyut 2-14'], ['thickness', 'kalınlık 1-5'], ['gap', 'boşluk 0-12'], ['dot', 'nokta 0/1'], ['dynamic', 'açılıp kapanma 0/1'], ['reset', 'varsayılana dön']];
      if (i > 1) return [];
      if (a[0] === 'dot' || a[0] === 'dynamic') return ONOFF;
      if (a[0] === 'color') return [['#4dff88', 'yeşil'], ['#00ffff', 'turkuaz'], ['#ffff00', 'sarı'], ['#ff4040', 'kırmızı'], ['#ffffff', 'beyaz']];
      return [];
    },
    now: function () { return chCfg.color + ', boyut ' + chCfg.size + ', kalınlık ' + chCfg.thickness + ', boşluk ' + chCfg.gap + ', nokta ' + chCfg.dot + ', dinamik ' + chCfg.dynamic; },
    run: cmdCrosshair },
  { name: 'keys', alias: ['tuslar', 'binds'], group: 'AYARLAR', desc: 'tuşların listesi (KONTROLLER bölümünden değişir)', run: function () {
    for (var i = 0; i < BINDS.length; i++) dcLog(BINDS[i].name + ': ' + (binds[BINDS[i].id].filter(Boolean).map(keyName).join(' / ') || 'tuş yok'));
  } },

  // ---------- maç ----------
  { name: 'map', alias: ['harita'], group: 'MAÇ', args: '<harita>', desc: 'haritayı değiştir', need: 1, host: true,
    opts: function (i) { return i ? [] : Object.keys(MAP_DEFS).map(function (id) { return [id, MAP_DEFS[id].name]; }); },
    now: function () { return currentMap ? currentMapId : '-'; },
    run: function (a) {
      var id = a[0].toLowerCase();
      if (!MAP_DEFS[id]) return cmdErr('Böyle bir harita yok. Haritalar: ' + Object.keys(MAP_DEFS).join(', '));
      if (!selectMap(id, true)) return cmdErr('Harita değiştirilemedi. Banana 1v1 en çok iki kişiyle oynanır.');
      dcLog('Harita: ' + currentMap.name + (startedOnce ? ', botlar yeniden doğdu.' : ''), 'ok');
    } },
  { name: 'team', alias: ['takim'], group: 'MAÇ', args: '<blue|red>', desc: 'takım değiştir', need: 1,
    opts: function (i) { return i ? [] : TEAMS; }, now: function () { return player.team; },
    run: function (a) {
      var t = cmdTeam(a[0]);
      if (!t) return cmdErr('Kullanım: team blue ya da team red');
      setTeam(t);
      dcLog(mpRole === 'guest' ? 'İstek oda sahibine gönderildi.' : 'Takım: ' + (t === 'blue' ? 'mavi' : 'kırmızı'), 'ok');
    } },
  { name: 'bots', alias: ['bot'], group: 'MAÇ', args: '<blue|red> <0-15>', desc: 'bot sayısı (kendi takımında en çok 14)', need: 2, host: true,
    opts: function (i) { return i === 0 ? TEAMS : []; }, now: function () { return 'mavi ' + matchBots.blue + ', kırmızı ' + matchBots.red; },
    run: function (a) {
      var t = cmdTeam(a[0]), n = parseInt(a[1], 10);
      if (!t || !isFinite(n)) return cmdErr('Kullanım: bots blue 8');
      if (!setBotCounts(t, n)) return cmdErr('Bu haritada bot sayısı değişmez.');
      dcLog((t === 'blue' ? 'Mavi' : 'Kırmızı') + ' takımda ' + matchBots[t] + ' bot' + (startedOnce ? ', yeniden doğdular.' : '.'), 'ok');
    } },
  { name: 'difficulty', alias: ['zorluk'], group: 'MAÇ', args: '<easy|normal|hard>', desc: 'bot zorluğu', need: 1, host: true,
    opts: function (i) { return i ? [] : [['easy', 'kolay'], ['normal', 'normal'], ['hard', 'zor']]; }, now: function () { return botDifficulty; },
    run: function (a) {
      if (!setDifficulty(a[0].toLowerCase())) return cmdErr('Kullanım: difficulty easy, normal ya da hard');
      dcLog('Bot zorluğu: ' + DIFF_TR[botDifficulty], 'ok');
    } },
  { name: 'killlimit', alias: ['hedef'], group: 'MAÇ', args: '<15|30|50|0>', desc: 'öldürme hedefi (0 sınırsız)', need: 1, host: true,
    opts: function (i) { return i ? [] : [['15', ''], ['30', ''], ['50', ''], ['0', 'sınırsız']]; }, now: function () { return killLimit || 'sınırsız'; },
    run: function (a) {
      if (!setKillLimit(a[0])) return cmdErr('Kullanım: killlimit 15, 30, 50 ya da 0');
      dcLog('Öldürme hedefi: ' + (killLimit || 'sınırsız') + (startedOnce ? ', skor sıfırlandı.' : ''), 'ok');
    } },
  { name: 'timelimit', alias: ['sure'], group: 'MAÇ', args: '<5|10|15|0>', desc: 'maç süresi, dakika (0 sınırsız)', need: 1, host: true,
    opts: function (i) { return i ? [] : [['5', 'dakika'], ['10', 'dakika'], ['15', 'dakika'], ['0', 'sınırsız']]; }, now: function () { return timeLimit ? timeLimit + ' dk' : 'sınırsız'; },
    run: function (a) {
      if (!setTimeLimit(a[0])) return cmdErr('Kullanım: timelimit 5, 10, 15 ya da 0');
      dcLog('Maç süresi: ' + (timeLimit ? timeLimit + ' dk' : 'sınırsız'), 'ok');
    } },
  cmdSwitch('friendlyfire', ['ff', 'mp_friendlyfire', 'dostatesi'], 'dost ateşi', function () { return friendlyFire; }, setFriendlyFire, 'MAÇ'),
  { name: 'start', alias: ['baslat'], group: 'MAÇ', desc: 'maçı başlat', run: function () {
    if (startedOnce) return cmdErr('Maç zaten sürüyor. Baştan başlatmak için: restart');
    dcClose(true); startMatch();
  } },
  { name: 'restart', alias: ['yeniden'], group: 'MAÇ', desc: 'maçı baştan başlat', host: true, match: true, run: function () { dcClose(true); startMatch(); } },
  { name: 'endmatch', alias: ['bitir'], group: 'MAÇ', desc: 'maçı bitir', host: true, match: true, run: function () { dcClose(true); endMatch('Konsoldan bitirildi'); } },
  { name: 'stats', alias: ['durum'], group: 'MAÇ', desc: 'maçın ve oyuncunun durumu', run: cmdStats },

  // ---------- deneme / hile ----------
  cmdSwitch('god', ['tanri', 'olumsuzluk'], 'ölümsüzlük', function () { return godMode; }, function (v) { godMode = v; syncToggles(); persistSettings(); }),
  cmdSwitch('infammo', ['inf', 'sinirsiz'], 'sınırsız mermi', function () { return infAmmo; }, function (v) { infAmmo = v; syncToggles(); persistSettings(); }),
  cmdSwitch('noclip', ['uc'], 'duvarlardan geç', function () { return noclip; }, function (v) { noclip = v; }),
  { name: 'give', alias: ['cephane'], group: 'DENEME', desc: 'mermi ve bombaları doldur', host: true, match: true, run: function () {
    for (var i = 0; i < WEAPONS.length; i++) { ammo[i] = WEAPONS[i].magSize; reserve[i] = WEAPONS[i].reserveMax; }
    nades.smoke = 1; nades.flash = 2; nades.he = 1;
    updateHudAmmo(); updateHudNades();
    dcLog('Mermi ve bombalar dolduruldu.', 'ok');
  } },
  { name: 'heal', alias: ['can'], group: 'DENEME', desc: 'canı ve zırhı doldur', host: true, match: true, run: function () {
    if (player.hp <= 0) return cmdErr('Ölüyken olmaz. Yeniden doğmak için: respawn');
    player.hp = 100; player.armor = 100;
    updateHudHealth();
    dcLog('Can ve zırh dolduruldu.', 'ok');
  } },
  { name: 'respawn', alias: ['dog'], group: 'DENEME', desc: 'hemen yeniden doğ', host: true, match: true, run: function () {
    respawn();
    dcLog('Yeniden doğdun: ' + teamSpawnDef(player.team).name, 'ok');
  } },
  { name: 'kill', alias: ['oldur'], group: 'DENEME', desc: 'kendini öldür', match: true, run: function () {
    if (player.hp <= 0) return cmdErr('Zaten ölüsün.');
    player.hp = 0; playerDie();
    dcLog('Öldün.', 'ok');
  } },
  { name: 'pos', alias: ['konum'], group: 'DENEME', desc: 'bulunduğun yer', run: function () {
    dcLog('tp ' + player.x.toFixed(1) + ' ' + player.z.toFixed(1), 'ok', 'tp ' + player.x.toFixed(1) + ' ' + player.z.toFixed(1));
    dcLog('yükseklik ' + player.y.toFixed(2) + ', yön ' + (((player.yaw * 180 / Math.PI) % 360 + 360) % 360).toFixed(0) + '°', 'dim');
  } },
  { name: 'tp', alias: ['isik', 'isinla'], group: 'DENEME', args: '<x> <z>', desc: 'ışınlan (yerini pos söyler)', need: 2, host: true, match: true, run: function (a) {
    var x = cmdParse(a[0]), z = cmdParse(a[1]);
    if (x === null || z === null) return cmdErr('Kullanım: tp 12 -4.5');
    player.x = x; player.z = z; player.y = 0; player.vx = player.vz = 0;
    dcLog('Işınlandın: ' + x.toFixed(1) + ', ' + z.toFixed(1), 'ok');
    if (!walkable(Math.floor(x), Math.floor(z))) dcLog('Burası duvarın içi olabilir. Çıkamazsan: noclip 1 ya da respawn', 'dim');
  } },
  { name: 'scope', alias: ['zoom'], group: 'DENEME', args: '<0|1|2>', desc: 'AWP dürbünü', need: 1, match: true,
    opts: function (i) { return i ? [] : [['0', 'kapalı'], ['1', '1x'], ['2', '2x']]; }, run: function (a) {
      if (currentWeapon().id !== 'sniper') return cmdErr('Dürbün yalnız AWP elindeyken çalışır.');
      scopeLevel = Math.max(0, Math.min(2, Math.round(cmdParse(a[0]) || 0)));
      applyScope();
      dcLog('Dürbün: ' + (scopeLevel ? scopeLevel + 'x' : 'kapalı'), 'ok');
    } },
  { name: 'spawnprotect', alias: ['koruma'], group: 'DENEME', args: '<0-15>', desc: 'doğuş koruması, saniye', need: 1, host: true,
    now: function () { return SPAWN_PROTECT + ' sn'; }, run: function (a) {
      var v = cmdParse(a[0]);
      if (v === null) return cmdErr('Kullanım: spawnprotect 3');
      SPAWN_PROTECT = Math.max(0, Math.min(15, v));
      dcLog('Doğuş koruması: ' + SPAWN_PROTECT + ' sn', 'ok');
    } },

  // ---------- konsol ----------
  { name: 'help', alias: ['?', 'yardim'], group: 'KONSOL', args: '<komut>', desc: 'komut listesi ya da bir komutun açıklaması',
    opts: function (i) { return i ? [] : COMMANDS.map(function (c) { return [c.name, c.desc]; }); }, run: cmdHelp },
  { name: 'copy', alias: ['kopyala'], group: 'KONSOL', desc: 'konsoldaki yazıyı kopyala', run: function () { dcCopy(); } },
  { name: 'clear', alias: ['temizle', 'cls'], group: 'KONSOL', desc: 'konsolu temizle', run: function () { dcClear(); } },
  { name: 'exit', alias: ['quit', 'close', 'kapat'], group: 'KONSOL', desc: 'konsolu kapat', run: function () { dcClose(); } }
];
var ONOFF = [['1', 'açık'], ['0', 'kapalı']];
var TEAMS = [['blue', 'mavi'], ['red', 'kırmızı']];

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
  return { name: name, alias: alias, group: 'AYARLAR', args: '<' + lo + '-' + hi + '>', desc: desc, now: function () { return show(get()); },
    run: function (a) {
      if (!a.length) { dcLog(name + ' = ' + show(get()) + '   (' + lo + ' ile ' + hi + ' arası)', 'ok'); return; }
      var v = cmdParse(a[0]);
      if (v === null) return cmdErr('Sayı yaz. Örnek: ' + name + ' ' + show(get()));
      if (fix) v = fix(v);
      set(Math.max(lo, Math.min(hi, v)));
      applySettings(); syncSettingLabels(); persistSettings();
      dcLog(name + ' = ' + show(get()) + (v < lo || v > hi ? '   (en az ' + lo + ', en çok ' + hi + ')' : ''), 'ok');
    } };
}
// takım arkadaşları birbirine hasar verebilsin; odadaki herkese duyurulur
function setFriendlyFire(v) {
  var was = friendlyFire;
  friendlyFire = v;
  if (mpRole !== 'host' || was === v) return;
  mpBroadcastCfg();
  var text = 'Dost ateşi ' + (v ? 'açıldı: takım arkadaşların da hasar alır' : 'kapandı');
  chatAddSystem(text);
  mpBroadcast({ t: 'sys', m: text });
}
function cmdSwitch(name, alias, desc, get, set, group) {
  return { name: name, alias: alias, group: group || 'DENEME', args: '<0|1>', desc: desc, host: true, opts: function (i) { return i ? [] : ONOFF; },
    now: function () { return get() ? 'açık' : 'kapalı'; },
    run: function (a) {
      var v = cmdOnOff(a[0], get());
      if (v === null) return cmdErr('Kullanım: ' + name + ' 1 (açık) ya da ' + name + ' 0 (kapalı)');
      set(v);
      dcLog(desc.charAt(0).toLocaleUpperCase('tr') + desc.slice(1) + ': ' + (v ? 'açık' : 'kapalı'), 'ok');
    } };
}
function cmdCrosshair(a) {
  var sub = { renk: 'color', boyut: 'size', kalinlik: 'thickness', thick: 'thickness', bosluk: 'gap', nokta: 'dot', dinamik: 'dynamic', sifirla: 'reset' };
  var s = cmdFold(a[0] || ''), v = cmdParse(a[1]), range = { size: [2, 14], thickness: [1, 5], gap: [0, 12] };
  s = sub[s] || s;
  if (s === 'color') {
    var col = String(a[1] || '').toLowerCase();
    if (/^[0-9a-f]{6}$/.test(col)) col = '#' + col;
    if (!/^#[0-9a-f]{6}$/.test(col)) return cmdErr('Renk 6 haneli olmalı. Örnek: crosshair color #00ff66');
    chCfg.color = col;
  } else if (range[s]) {
    if (v === null) return cmdErr('Sayı yaz (' + range[s][0] + '-' + range[s][1] + '). Örnek: crosshair ' + s + ' ' + chCfg[s]);
    chCfg[s] = Math.max(range[s][0], Math.min(range[s][1], Math.round(v)));
  } else if (s === 'dot' || s === 'dynamic') {
    var on = cmdOnOff(a[1], !!chCfg[s]);
    if (on === null) return cmdErr('Kullanım: crosshair ' + s + ' 1 ya da 0');
    chCfg[s] = on ? 1 : 0;
  } else if (s === 'reset') chCfg = { color: '#4dff88', size: 7, thickness: 2, gap: 4, dot: 0, dynamic: 1 };
  else if (s) return cmdErr('Özellikler: color, size, thickness, gap, dot, dynamic, reset');
  applyCrosshair(); syncCrosshairUI(); persistSettings();
  dcLog('Nişan çizgisi: ' + cmdFind('crosshair').now(), 'ok');
}
function cmdStats() {
  var alive = { blue: 0, red: 0 };
  for (var i = 0; i < targets.length; i++) if (targets[i].state === 'alive') alive[targets[i].team]++;
  dcLog('Harita: ' + (currentMap ? currentMap.name : '-') + ' · Takım: ' + (player.team === 'blue' ? 'mavi' : 'kırmızı') + ' · Skor: ' + matchScore.blue + ' - ' + matchScore.red);
  dcLog('Can: ' + Math.max(0, Math.round(player.hp)) + ' · Zırh: ' + Math.round(player.armor) + ' · Silah: ' + currentWeapon().name);
  dcLog('Bomba: sis ' + nades.smoke + ', flaş ' + nades.flash + ', el bombası ' + nades.he);
  dcLog('Ayaktaki askerler: mavi ' + alive.blue + ', kırmızı ' + alive.red + ' · FPS: ' + fpsVal.toFixed(0));
}
function cmdUsage(c) { return c.name + (c.args ? ' ' + c.args : ''); }
function cmdHelp(a) {
  if (a.length) {
    var c = cmdFind(a[0]);
    if (!c) return cmdUnknown(a[0]);
    dcLog(cmdUsage(c), 'ok', c.name + (c.args ? ' ' : ''));
    dcLog(c.desc + (c.host ? ' · çok oyunculuda yalnız oda sahibi' : ''));
    if (c.now) dcLog('şu an: ' + c.now(), 'dim');
    if (c.alias && c.alias.length) dcLog('diğer adları: ' + c.alias.join(', '), 'dim');
    return;
  }
  var group = '';
  for (var i = 0; i < COMMANDS.length; i++) {
    var k = COMMANDS[i], g = k.group;
    if (g !== group) { group = g; dcLog(g, 'head'); }
    dcRow(cmdUsage(k), k.desc, k.name + (k.args ? ' ' : ''));
  }
  dcLog('Satıra tıklayınca komut aşağıya yazılır. Birden çok komutu ; ile ayırabilirsin.', 'dim');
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
  if (best) dcLog('"' + word + '" diye bir komut yok. Şunu mu demek istedin: ' + best.name, 'err', best.name + (best.args ? ' ' : ''));
  else cmdErr('"' + word + '" diye bir komut yok. Liste için: help');
}
function runCommand(raw) {
  var parts = String(raw || '').split(';');
  for (var i = 0; i < parts.length; i++) {
    var line = parts[i].trim();
    if (!line) continue;
    dcLog(line, 'cmd');
    var a = line.split(/\s+/), c = cmdFind(a.shift());
    if (!c) { cmdUnknown(line.split(/\s+/)[0]); continue; }
    if (c.host && mpRole === 'guest') { cmdErr('Bu komutu yalnız oda sahibi kullanabilir.'); continue; }
    if (c.match && !startedOnce) { cmdErr('Bunun için önce bir maç başlat (start).'); continue; }
    if (a.length < (c.need || 0)) {
      if (!a.length && c.now) dcLog(c.name + ' = ' + c.now(), 'ok');
      dcLog('Kullanım: ' + cmdUsage(c) + '   ' + c.desc, 'dim', c.name + ' ');
      continue;
    }
    try { c.run(a); } catch (e) { cmdErr('Komut çalışmadı: ' + e.message); }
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
