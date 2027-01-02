/* BASIC-STRIKE · Oyun durumu ve varsayılanlar
   Duraklatma, menü, takım, bot sayısı, zorluk, süre ve skor gibi ortak değişkenler. Varsayılan ayarlar burada. */
'use strict';

var userName = '';

// fare hassasiyeti: en az, en çok ve ekranda yazılışı
var SENS_MIN = 0.01, SENS_MAX = 3;
function sensClean(v) { return Math.max(SENS_MIN, Math.min(SENS_MAX, Math.round(v * 1000) / 1000)); }
function sensText(v) { return v.toFixed(3).replace(/0$/, ''); }
var rawMouse = true;      // ham fare girişi: game/input/mouse.js
var keys = {}, locked = false, sens = 1, dragFallback = false, dragging = false, dragMoved = 0;
var paused = true, menuOpen = false, startedOnce = false, vol = 0.5;
var chatOpen = false, chatMode = 'team';
var buyOpen = false, buyFirst = false;   // satın alma menüsü: açık mı, maça girişteki ilk seçim mi
var jumpLatch = false;
var jumpPressT = -1e9;              // tekerlekle son zıplama adımı (ms); klavye sayılmaz
var friendlyFire = false;   // dost ateşi: yalnız konsoldan açılır (friendlyfire), kaydedilmez
var godMode = false, infAmmo = false, brightness = 1;
var chCfg = { color: '#4dff88', size: 7, thickness: 2, gap: 4, dot: 0, dynamic: 1 };
var devConsoleEnabled = false, consoleOpen = false, consolePrevPaused = true;
var ATTACK = 'red', DEFEND = 'blue';     // bomba haritalarında kim saldırır (bombayı kurar), kim savunur (imha eder)
var matchTeam = 'blue', matchBots = { blue: 0, red: 0 }, selectedMapId = 'redline', lastFreeMap = 'redline';   // lastFreeMap: 1v1 modundan çıkınca dönülecek harita
var botDifficulty = 'normal', killLimit = 30, timeLimit = 0;
var matchMode = 'dm', roundGoal = 13;     // oyun modu: dm ölüm maçı, casual turlu maç (game/match/rounds.js); casual'da kaç tur kazanan maçı alır
var matchScore = { blue: 0, red: 0 }, matchEnded = false, matchTimeLeft = 0, matchClock = 0;
var selectedMenuTab = 'play';
var watching = false;    // izleyici misin: takımda değilsin, doğmazsın (game/match/sides.js)
var radarTurn = false;   // ayar: mini harita baktığın yöne göre dönsün mü (game/world/minimap.js)
var snowFall = true;     // ayar: karlı haritada kar yağsın mı (game/effects/snowfall.js)
var menuStill = false;   // ayar: menüde 3B sahne yerine sabit resim (game/ui/menu-scene.js)
var fpsGame = 120, fpsMenu = 120;   // ayar: maçta ve lobide en fazla FPS. İlk açılışta ekranın Hz değeri olur (fpsFromScreen, game/ui/settings.js)
var hudShow = { fps: true, place: true, team: false, help: false, score: false };   // ayar: oyun içi yazılar (game/ui/hud-options.js)
var overlayMode = 'lobby', leaveGuard = true;
