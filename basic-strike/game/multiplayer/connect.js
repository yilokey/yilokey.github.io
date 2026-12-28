/* BASIC-STRIKE · Çok oyunculu: oda aç / katıl / ayrıl
   Altı haneli oda koduyla oda açma, katılma ve ayrılma. */
'use strict';

function mpCleanup() {
  if (mpAskMode === 'pass') mpAskClose();
  var hostConn = mpHostConn;
  mpHostConn = null;               // kapanışı kopma sanıp beklemeye geçmesin
  mpWaitEnd();
  mpHoldEnd();
  if (mpPeer) {
    try { if (mpPeer.destroy) mpPeer.destroy(); else mpPeer.close(); } catch (e) {}
  }
  for (var gid in mpGuests) mpConnClose(mpGuests[gid].conn);
  mpConnClose(hostConn);
  mpPeer = null;
  mpRoomCode = ''; mpRoomBusy = ''; mpRoomTry++;
  mpConnected = false;
  mpClearAvatars();
  mpBotGhosts = {};
  mpGuests = {};
  mpKnown = {};
  mpRosterCache = [];
  mpAssignedTeam = null;
  mpHostId = null;
  mpName = null;
  mpRoomName = '';
  mpRoomPass = '';
  mpJoinPassVal = '';
  mpRoomNameView = '';
  mpRoomLockedView = false;
  if (mpRole === 'guest') friendlyFire = false;      // oda sahibinin kuralıydı
  mpRole = null;
  mpStarted = false;
  mpMatchEntered = false;
  mpAllowGuestStart = false;
  mpPingMs = null;
  mpPingMap = {};
  mpPingAcc = 1.2;
  mpApplyMpLocks();
  mpRenderRoster();
}
function mpLeave() {
  if (mpRole === 'guest') mpSendHost({ t: 'bye' });
  else if (mpRole === 'host') mpBroadcast({ t: 'bye' });
  var msg = mpRoomState() !== 'room' ? '' : (mpRole === 'host' ? 'Oda kapatıldı.' : 'Odadan ayrıldın.');
  mpCleanup();
  if (startedOnce && overlayMode === 'playing') toLobby();
  mpSetStatus(msg);
}
function mpOnDisconnect(msg) {
  if (!mpRole) return;
  if (mpRole === 'guest') chatAddSystem('Ana makine oyundan ayrıldı');
  var inMatch = startedOnce && (overlayMode === 'playing' || overlayMode === 'pause');
  mpCleanup();
  if (inMatch) toLobby();
  mpSetStatus(msg || 'Ağ bağlantısı kesildi.');
}
function mpHostAnnounce() {
  if (mpRole !== 'host') return;
  for (var id in mpGuests) {
    if (!mpGuests[id].team) continue;
    mpSendTo(id, { t: 'cfg', map: selectedMapId, bots: { blue: matchBots.blue, red: matchBots.red },
      diff: botDifficulty, kill: killLimit, time: timeLimit, balance: mpBalance });
    mpSendTo(id, mpRosterPayload());
  }
}

function mpOpenRoom() {
  if (!requireProfile()) return;
  mpAskOpen('create', {
    title: 'ODA KUR',
    showName: true, showPass: true, ok: 'ODAYI AÇ', name: mpRoomName
  }, function (vals) {
    if (!vals) return;
    if (vals.map !== selectedMapId) selectMap(vals.map);
    mpOpenRoomStart(vals.name, vals.pass);
  });
}
// backCode: oda sahibi geri döndü, aynı kodla açılacak (game/multiplayer/comeback.js)
function mpOpenRoomStart(name, pass, backCode) {
  if (mpRole && !backCode) mpCleanup();
  mpRoomName = mpSanitizeRoomName(name);
  mpRoomPass = mpSanitizePass(pass);
  mpRoomBusy = 'open';
  var tryNo = ++mpRoomTry;
  mpSetStatus('');
  loadPeerJS(function (err) {
    if (tryNo !== mpRoomTry) return;            // bu arada vazgeçildi
    if (err) { mpRoomBusy = ''; mpSetStatus('Buluşma sunucusuna ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.', true); return; }
    mpRole = 'host';
    mpName = userName;
    mpSelfId = mpSelfId || mpGetClientId();
    var triesLeft = backCode ? 12 : 2;        // eski kod sunucuda birkaç saniye dolu görünebilir
    var tryOpen = function () {
      if (tryNo !== mpRoomTry) return;
      var code = backCode || mpGenCode(), retry = false;
      try { mpPeer = new Peer('d2arena-' + code, { debug: 0 }); }
      catch (e3) { mpRole = null; mpRoomBusy = ''; mpSetStatus('Oda açılamadı: ' + e3.message, true); return; }
      var opened = false;
      var peer = mpPeer;
      mpPeer.on('open', function () {
        if (opened) return;                     // kopup yeniden bağlandı: oda zaten açık
        opened = true;
        mpConnected = false;
        mpRoomCode = code; mpRoomBusy = '';
        // oda, ana makine maçtayken açıldıysa: sonradan kodla gelenler lobide beklemeden bu maça alınır
        mpStarted = startedOnce && !matchEnded;
        mpSetStatus(mpStarted ? 'Oda açık. Kodu yazan arkadaşların doğrudan maça girer.'
          : 'Oda açık. Kodu arkadaşlarına gönder, herkes gelince MAÇI BAŞLAT düğmesine bas.');
        mpRenderRoster(); mpApplyMpLocks();
      });
      mpPeer.on('connection', function (conn) { mpHostAttach(conn); });
      mpPeer.on('error', function (e5) {
        if (opened || !e5 || !e5.type) return;
        if (e5.type === 'unavailable-id' && !mpConnected) {
          if (triesLeft > 0) {
            triesLeft--;
            retry = true;
            try { if (mpPeer) mpPeer.destroy(); } catch (e6) {}
            mpPeer = null;
            setTimeout(tryOpen, backCode ? 900 : 350);
            return;
          }
          mpCleanup();
          mpSetStatus('Oda kodu buluşma sunucusunda dolu kaldı. Tekrar ODA AÇ dene.', true);
          return;
        }
        if (!opened && !mpConnected && (e5.type === 'network' || e5.type === 'server-error' || e5.type === 'socket-error' || e5.type === 'socket-closed')) {
          mpSetStatus('Buluşma sunucusu yanıt vermedi (' + e5.type + '). İnternet bağlantını kontrol edip tekrar dene.', true);
        }
      });
      mpPeer.on('disconnected', function () {
        if (retry) return;
        if (opened) { mpKeepRoom(peer); return; }
        if (!mpConnected) { mpCleanup(); mpSetStatus('Buluşma sunucusuyla bağlantı koptu. Tekrar dene.', true); }
      });
    };
    tryOpen();
  });
  mpApplyMpLocks(); mpRenderRoster();
}
function mpJoinRoom() {
  if (!requireProfile()) return;
  var raw = (mpRoomCodeEl ? mpRoomCodeEl.value : '').trim().toUpperCase().replace(/\s+/g, '');
  if (!raw) { mpSetStatus('Önce oda kodunu yaz (örn. ABC123).', true); return; }
  if (mpRole) mpCleanup();
  mpJoinPassVal = '';
  mpRoomCode = raw; mpRoomBusy = 'join';
  var tryNo = ++mpRoomTry;
  mpSetStatus('');
  loadPeerJS(function (err) {
    if (tryNo !== mpRoomTry) return;            // bu arada vazgeçildi
    mpRoomBusy = '';
    if (err) { mpRoomCode = ''; mpSetStatus('Buluşma sunucusuna ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.', true); return; }
    mpRole = 'guest';
    mpName = userName;
    mpKicked = false;
    mpMatchEntered = false;
    mpAssignedTeam = null;
    mpRosterCache = [];
    mpSetStatus('');
    try { mpPeer = new Peer({ debug: 0 }); }
    catch (e6) { mpRole = null; mpRoomCode = ''; mpSetStatus('Bağlantı başlatılamadı: ' + e6.message, true); return; }
    var joined = false;
    mpPeer.on('open', function () {
      if (joined) return;                       // yeniden bağlanmayı comeback.js yürütür
      joined = true;
      try {
        mpGuestAttach(mpPeer.connect('d2arena-' + raw, { reliable: true }));
      } catch (e7) { mpSetStatus('Bağlantı hatası: ' + e7.message, true); }
    });
    mpPeer.on('error', function (e8) {
      if (mpWait && e8 && e8.type === 'peer-unavailable') { mpWait.tryAt = performance.now() + 200; return; }
      if (!mpConnected && e8 && e8.type === 'peer-unavailable') {
        mpCleanup();
        mpSetStatus('Oda bulunamadı: "' + raw + '". Kodu kontrol et; ana makine odayı açık tutmalı.', true);
      }
    });
    mpPeer.on('disconnected', function () {
      if (!mpConnected) { mpCleanup(); mpSetStatus('Buluşma sunucusuyla bağlantı koptu. Tekrar dene.', true); }
    });
  });
  mpApplyMpLocks(); mpRenderRoster();
}
