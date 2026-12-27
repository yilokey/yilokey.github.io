/* BASIC-STRIKE · Geliştirici konsolu
   " tuşuyla açılan konsol ve komutları. Yeni komut için runCommand içine bak. */
'use strict';

var dcEl = document.getElementById('devpanel');
var dcOutEl = document.getElementById('dcOut');
var dcInEl = document.getElementById('dcIn');
var dcHistory = [], dcHistIdx = -1;

function dcLog(text, cls) {
  if (!dcOutEl) return;
  var row = document.createElement('div');
  row.className = 'dcline' + (cls ? ' ' + cls : '');
  row.textContent = text;
  dcOutEl.appendChild(row);
  while (dcOutEl.children.length > 240) dcOutEl.removeChild(dcOutEl.firstChild);
  dcOutEl.scrollTop = dcOutEl.scrollHeight;
}
function dcHelp() {
  dcLog('— KOMUTLAR —', 'ok');
  dcLog('sens <0.2-3>                 fare hassasiyeti');
  dcLog('brightness <0.6-1.8>         ekran parlaklığı');
  dcLog('volume <0-1> · fov <60-120>  ses ve görüş açısı');
  dcLog('crosshair color <#hex> · size 2-14 · thickness 1-5 · gap 0-12');
  dcLog('crosshair dot 0/1 · dynamic 0/1 · reset');
  dcLog('map ' + Object.keys(MAP_DEFS).join(' | '));
  dcLog('bots blue|red <0-15> · team blue|red');
  dcLog('difficulty easy|normal|hard · killlimit 15/30/50/0 · timelimit 5/10/15/0');
  dcLog('god 0/1 · infammo 0/1 · noclip 0/1 · spawnprotect <sn>');
  dcLog('respawn · heal · kill · tp <x> <z> · scope 0|1|2 · stats');
  dcLog('give (cephane+bomba doldur)');
  dcLog('clear · exit (konsolu kapat)', 'dim');
}
function dcOpen() {
  if (!devConsoleEnabled || consoleOpen) return;
  closeBuyMenu(true);
  consoleOpen = true;
  consolePrevPaused = paused;
  paused = true;
  triggerHeld = false; triggerQueued = false;
  for (var kk3 in keys) keys[kk3] = false;
  if (dcEl) dcEl.style.display = 'flex';
  dcLog('Geliştirici konsolu açıldı. Komut listesi: help', 'ok');
  dcLog('Örnek: sens 1.2 · brightness 1.1 · crosshair color #00ff66 · map redline · bots blue 8 · team red · god 1 · tp 0 0', 'dim');
  if (dcInEl) {
    dcInEl.value = '';
    setTimeout(function () { try { dcInEl.focus(); } catch (e3) {} }, 20);
  }
}
function dcClose() {
  if (!consoleOpen) return;
  consoleOpen = false;
  if (dcEl) dcEl.style.display = 'none';
  paused = consolePrevPaused;
  if (dcInEl) dcInEl.blur();
}
function dcBool(v, cur) {
  if (v === undefined) return !cur;
  v = String(v).toLowerCase();
  return v === '1' || v === 'true' || v === 'on' || v === 'evet' || v === 'açık' || v === 'acik';
}
function dcNum(v, def) { var n = parseFloat(v); return isFinite(n) ? n : def; }
function runCommand(raw) {
  var line = String(raw || '').trim();
  if (!line) return;
  dcLog('> ' + line, 'cmd');
  var p = line.split(/\s+/), c = p[0].toLowerCase(), a = p.slice(1);
  switch (c) {
    case 'help': case '?': dcHelp(); break;
    case 'clear': if (dcOutEl) dcOutEl.innerHTML = ''; break;
    case 'exit': case 'quit': case 'close': dcClose(); break;
    case 'sens': {
      var s2 = dcNum(a[0], sens);
      sens = Math.max(0.2, Math.min(3, s2));
      syncSettingLabels(); persistSettings();
      dcLog('sens = ' + sens.toFixed(2), 'ok'); break;
    }
    case 'brightness': case 'parlaklik': {
      brightness = Math.max(0.6, Math.min(1.8, dcNum(a[0], brightness)));
      applySettings(); syncSettingLabels(); persistSettings();
      dcLog('brightness = ' + brightness.toFixed(2), 'ok'); break;
    }
    case 'volume': case 'vol': {
      vol = Math.max(0, Math.min(1, dcNum(a[0], vol)));
      if (masterGain) masterGain.gain.value = vol;
      syncSettingLabels(); persistSettings();
      dcLog('volume = ' + Math.round(vol * 100) + '%', 'ok'); break;
    }
    case 'fov': {
      baseFov = Math.max(60, Math.min(120, Math.round(dcNum(a[0], baseFov))));
      applySettings(); syncSettingLabels(); persistSettings();
      dcLog('fov = ' + baseFov, 'ok'); break;
    }
    case 'crosshair': case 'ch': {
      var sub = (a[0] || 'show').toLowerCase();
      if (sub === 'color' || sub === 'renk') {
        var col = a[1] || '#4dff88';
        if (!/^#[0-9a-f]{6}$/i.test(col)) { dcLog('Geçerli renk: #00ff66 gibi 6 haneli hex.', 'err'); break; }
        chCfg.color = col;
      } else if (sub === 'size' || sub === 'boyut') {
        chCfg.size = Math.max(2, Math.min(14, Math.round(dcNum(a[1], chCfg.size))));
      } else if (sub === 'thickness' || sub === 'thick' || sub === 'kalınlık') {
        chCfg.thickness = Math.max(1, Math.min(5, Math.round(dcNum(a[1], chCfg.thickness))));
      } else if (sub === 'gap' || sub === 'boşluk') {
        chCfg.gap = Math.max(0, Math.min(12, Math.round(dcNum(a[1], chCfg.gap))));
      } else if (sub === 'dot' || sub === 'nokta') {
        chCfg.dot = dcBool(a[1], !!chCfg.dot) ? 1 : 0;
      } else if (sub === 'dynamic' || sub === 'dinamik') {
        chCfg.dynamic = dcBool(a[1], !!chCfg.dynamic) ? 1 : 0;
      } else if (sub === 'reset' || sub === 'sifirla') {
        chCfg = { color: '#4dff88', size: 7, thickness: 2, gap: 4, dot: 0, dynamic: 1 };
      } else if (sub !== 'show') {
        dcLog('crosshair color|size|thickness|gap|dot|dynamic|reset', 'err'); break;
      }
      applyCrosshair(); syncCrosshairUI(); persistSettings();
      dcLog('crosshair: ' + chCfg.color + ' · size ' + chCfg.size + ' · thick ' + chCfg.thickness +
        ' · gap ' + chCfg.gap + ' · dot ' + chCfg.dot + ' · dynamic ' + chCfg.dynamic, 'ok');
      break;
    }
    case 'map': {
      var id2 = (a[0] || '').toLowerCase();
      if (!MAP_DEFS[id2]) { dcLog('Haritalar: ' + Object.keys(MAP_DEFS).join(', '), 'err'); break; }
      selectMap(id2, true);
      dcLog('Harita yüklendi: ' + currentMap.name + (startedOnce ? ' — botlar yeniden doğdu.' : ''), 'ok');
      break;
    }
    case 'bots': case 'bot': {
      var team2 = (a[0] || '').toLowerCase();
      var n2 = parseInt(a[1], 10);
      if ((team2 !== 'blue' && team2 !== 'red') || !isFinite(n2)) {
        dcLog('Kullanım: bots blue|red <0-15>  (senin takımında en fazla 14)', 'err'); break;
      }
      setBotCounts(team2, n2);
      dcLog(team2 + ' bot sayısı = ' + matchBots[team2] + (startedOnce ? ' (yeniden doğdular)' : ''), 'ok');
      break;
    }
    case 'team': case 'takim': {
      var tm = (a[0] || '').toLowerCase();
      if (tm !== 'blue' && tm !== 'red') { dcLog('Kullanım: team blue|red', 'err'); break; }
      setTeam(tm);
      dcLog('Takım: ' + (tm === 'blue' ? 'MAVİ' : 'KIRMIZI'), 'ok');
      break;
    }
    case 'god': case 'tanri': {
      if (mpRole === 'guest') { dcLog('Bu ayarı yalnızca lobi sahibi değiştirebilir.', 'err'); break; }
      godMode = dcBool(a[0], godMode);
      syncToggles(); persistSettings();
      dcLog('god = ' + (godMode ? 'açık' : 'kapalı'), 'ok'); break;
    }
    case 'inf': case 'infammo': case 'sınırsız': {
      if (mpRole === 'guest') { dcLog('Bu ayarı yalnızca lobi sahibi değiştirebilir.', 'err'); break; }
      infAmmo = dcBool(a[0], infAmmo);
      syncToggles(); persistSettings();
      dcLog('infammo = ' + (infAmmo ? 'açık' : 'kapalı'), 'ok'); break;
    }
    case 'respawn': case 'dog': {
      respawn();
      dcLog('Yeniden doğdun: ' + teamSpawnDef(player.team).name, 'ok'); break;
    }
    case 'heal': case 'can': {
      player.hp = 100; player.armor = 100;
      updateHudHealth();
      dcLog('Can ve zırh yenilendi.', 'ok'); break;
    }
    case 'give': case 'cephane': {
      for (var wi2 = 0; wi2 < WEAPONS.length; wi2++) {
        ammo[wi2] = WEAPONS[wi2].magSize;
        reserve[wi2] = WEAPONS[wi2].reserveMax;
      }
      nades.smoke = 1; nades.flash = 2; nades.he = 1;
      updateHudAmmo(); updateHudNades();
      dcLog('Cephane ve bombalar yenilendi.', 'ok'); break;
    }
    case 'kill': case 'oldur': {
      player.hp = 0; playerDie();
      dcLog('Öldürüldün. 5 saniye içinde yeniden doğacaksın.', 'ok'); break;
    }
    case 'tp': case 'isik': {
      var tx2 = dcNum(a[0], NaN), tz2 = dcNum(a[1], NaN);
      if (!isFinite(tx2) || !isFinite(tz2)) { dcLog('Kullanım: tp <x> <z>', 'err'); break; }
      player.x = tx2; player.z = tz2; player.y = 0; player.vx = player.vz = 0;
      dcLog('Işınlandın: ' + tx2.toFixed(1) + ', ' + tz2.toFixed(1) +
        (walkable(Math.floor(tx2), Math.floor(tz2)) ? '' : ' (dikkat: katı bölge)'), 'ok');
      break;
    }
    case 'noclip': case 'uc': {
      noclip = dcBool(a[0], noclip);
      dcLog('noclip = ' + (noclip ? 'açık' : 'kapalı'), 'ok'); break;
    }
    case 'scope': case 'zoom': {
      if (currentWeapon().id !== 'sniper') { dcLog('Dürbün sadece AWP için.', 'err'); break; }
      scopeLevel = Math.max(0, Math.min(2, Math.round(dcNum(a[0], 0))));
      applyScope();
      dcLog('scope = ' + scopeLevel + 'x', 'ok'); break;
    }
    case 'difficulty': case 'zorluk': {
      var dif = (a[0] || '').toLowerCase();
      if (!BOT_DIFF[dif]) { dcLog('Kullanım: difficulty easy|normal|hard', 'err'); break; }
      setDifficulty(dif);
      dcLog('Bot zorluğu = ' + DIFF_TR[dif] + (startedOnce ? ' (yeni davranış hemen geçerli)' : ''), 'ok');
      break;
    }
    case 'killlimit': case 'hedef': {
      var kl = parseInt(a[0], 10);
      if (kl !== 0 && kl !== 15 && kl !== 30 && kl !== 50) { dcLog('Kullanım: killlimit 15|30|50|0', 'err'); break; }
      setKillLimit(kl);
      dcLog('Öldürme hedefi = ' + (kl || 'sınırsız') + (startedOnce ? ' (skor sıfırlandı)' : ''), 'ok');
      break;
    }
    case 'timelimit': case 'süre': {
      var tl = parseInt(a[0], 10);
      if (tl !== 0 && tl !== 5 && tl !== 10 && tl !== 15) { dcLog('Kullanım: timelimit 5|10|15|0', 'err'); break; }
      setTimeLimit(tl);
      dcLog('Maç süresi = ' + (tl ? tl + ' dk' : 'sınırsız'), 'ok');
      break;
    }
    case 'endmatch': case 'bitir': {
      if (!startedOnce) { dcLog('Önce bir maç başlat.', 'err'); break; }
      dcClose();
      endMatch('Konsoldan bitirildi');
      break;
    }
    case 'spawnprotect': case 'koruma': {
      SPAWN_PROTECT = Math.max(0, Math.min(15, dcNum(a[0], SPAWN_PROTECT)));
      dcLog('Doğuş koruması = ' + SPAWN_PROTECT.toFixed(1) + ' sn', 'ok'); break;
    }
    case 'stats': case 'durum': {
      var aliveB = 0, aliveR = 0;
      for (var bi = 0; bi < targets.length; bi++) {
        if (targets[bi].state === 'alive') { if (targets[bi].team === 'blue') aliveB++; else aliveR++; }
      }
      dcLog('Harita: ' + (currentMap ? currentMap.name : '-') + ' · Takım: ' + player.team);
      dcLog('Can: ' + Math.round(player.hp) + ' · Zırh: ' + Math.round(player.armor) + ' · Koruma: ' +
        Math.max(0, player.protectUntil - performance.now() / 1000).toFixed(1) + ' sn', 'dim');
      dcLog('Bomba: sis ' + nades.smoke + ' · flaş ' + nades.flash + ' · HE ' + nades.he, 'dim');
      dcLog('Canlı botlar — mavi: ' + aliveB + ' · kırmızı: ' + aliveR + ' · FPS: ' + (typeof fpsVal === 'number' ? fpsVal.toFixed(0) : '-'), 'dim');
      break;
    }
    case 'start': case 'baslat': {
      if (!startedOnce) { dcClose(); startMatch(); } else dcLog('Maç zaten devam ediyor.', 'err');
      break;
    }
    default:
      dcLog('Bilinmeyen komut: "' + c + '". "help" yazabilirsin.', 'err');
  }
}

if (dcInEl) {
  dcInEl.addEventListener('keydown', function (e) {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      var val = dcInEl.value;
      if (val.trim()) {
        dcHistory.push(val);
        if (dcHistory.length > 60) dcHistory.shift();
        dcHistIdx = -1;
        runCommand(val);
        dcInEl.value = '';
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (dcHistory.length) {
        if (dcHistIdx < 0) dcHistIdx = dcHistory.length - 1;
        else dcHistIdx = Math.max(0, dcHistIdx - 1);
        dcInEl.value = dcHistory[dcHistIdx];
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (dcHistIdx >= 0) {
        dcHistIdx = Math.min(dcHistory.length - 1, dcHistIdx + 1);
        dcInEl.value = dcHistory[dcHistIdx];
      }
    }
  });
}
if (dcEl) dcEl.addEventListener('mousedown', function (e) {
  if (e.target === dcEl && dcInEl) dcInEl.focus();
});
window.addEventListener('keydown', function (e) {
  if (!consoleOpen) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopImmediatePropagation();
    dcClose();
    return;
  }
  var tag = (e.target && e.target.tagName) ? e.target.tagName : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return; // komut yazarken kapatma
  if (e.key === '"' || e.key === "'" || e.code === 'Quote' || e.code === 'Backquote') {
    e.preventDefault();
    e.stopImmediatePropagation();
    dcClose();
  }
}, true);

function openDevConsole() { dcOpen(); }
