/* BASIC-STRIKE · Oyun durumu ve varsayılanlar
   Duraklatma, menü, takım, bot sayısı, zorluk, süre ve skor gibi ortak değişkenler. Varsayılan ayarlar burada. */
'use strict';

var userName = '';

var keys = {}, locked = false, sens = 1, dragFallback = false, dragging = false, dragMoved = 0;
var paused = true, menuOpen = false, startedOnce = false, menuWeapon = 0, vol = 0.5;
var chatOpen = false, chatMode = 'team', chatWasLocked = false;
var buyOpen = false, buyFirst = false;   // satın alma menüsü: açık mı, maça girişteki ilk seçim mi
var jumpLatch = false;
var godMode = false, infAmmo = false, brightness = 1;
var chCfg = { color: '#4dff88', size: 7, thickness: 2, gap: 4, dot: 0, dynamic: 1 };
var devConsoleEnabled = false, consoleOpen = false, consolePrevPaused = true;
var matchTeam = 'blue', matchBots = { blue: 4, red: 4 }, selectedMapId = 'redline';
var botDifficulty = 'normal', killLimit = 30, timeLimit = 0;
var matchScore = { blue: 0, red: 0 }, matchEnded = false, matchTimeLeft = 0, matchClock = 0;
var selectedMenuTab = 'play';
var menuStill = false;   // ayar: menüde 3B sahne yerine sabit resim (game/ui/menu-scene.js)
var overlayMode = 'lobby', leaveGuard = true;
