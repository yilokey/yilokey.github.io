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
  var msg = mpRoomState() !== 'room' ? '' : (mpRole === 'host' ? txt('Oda kapatıldı.') : txt('Odadan ayrıldın.'));
  mpCleanup();
  if (startedOnce && overlayMode === 'playing') toLobby();
  mpSetStatus(msg);
}
function mpOnDisconnect(msg) {
  if (!mpRole) return;
  if (mpRole === 'guest') chatAddSystem(txt('Lobi sahibi oyundan ayrıldı'));
  var inMatch = startedOnce && (overlayMode === 'playing' || overlayMode === 'pause');
  mpCleanup();
  if (inMatch) toLobby();
  mpSetStatus(msg || txt('Ağ bağlantısı kesildi.'));
}
function mpHostAnnounce() {
  if (mpRole !== 'host') return;
  var m = mpRulesPayload();
  m.t = 'cfg';
  for (var id in mpGuests) {
    if (!mpGuests[id].team) continue;
    mpSendTo(id, m);
    mpSendTo(id, mpRosterPayload());
  }
}

function mpOpenRoom() {
  if (!requireProfile()) return;
  mpAskOpen('create', {
    title: txt('ODA KUR'),
    showName: true, showPass: true, ok: txt('ODAYI AÇ'), name: mpRoomName
  }, function (vals) {
    if (!vals) return;
    if (vals.map !== selectedMapId) selectMap(vals.map);
    mpOpenRoomStart(vals.name, vals.pass);
  });
}
// backCode: oda sahibi geri döndü, aynı kodla açılacak (game/multiplayer/comeback.js)
function mpOpenRoomStart(name, pass, backCode) {
  if (mpRole && !backCode) mpCleanup();
  if (!backCode) chatClear();
  mpRoomName = mpSanitizeRoomName(name);
  mpRoomPass = mpSanitizePass(pass);
  mpRoomBusy = 'open';
  var tryNo = ++mpRoomTry;
  mpSetStatus('');
  loadPeerJS(function (err) {
    if (tryNo !== mpRoomTry) return;            // bu arada vazgeçildi
    if (err) { mpRoomBusy = ''; mpSetStatus(txt('Buluşma sunucusuna ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.'), true); return; }
    mpRole = 'host';
    mpName = userName;
    mpSelfId = mpSelfId || mpGetClientId();
    var triesLeft = backCode ? 12 : 2;        // eski kod sunucuda birkaç saniye dolu görünebilir
    var tryOpen = function () {
      if (tryNo !== mpRoomTry) return;
      var code = backCode || mpGenCode(), retry = false;
      try { mpPeer = new Peer('d2arena-' + code, { debug: 0 }); }
      catch (e3) { mpRole = null; mpRoomBusy = ''; mpSetStatus(txt('Oda açılamadı: {0}', e3.message), true); return; }
      var opened = false;
      var peer = mpPeer;
      mpPeer.on('open', function () {
        if (opened) return;                     // kopup yeniden bağlandı: oda zaten açık
        opened = true;
        mpConnected = false;
        mpRoomCode = code; mpRoomBusy = '';
        // oda, ana makine maçtayken açıldıysa: sonradan kodla gelenler lobide beklemeden bu maça alınır
        mpStarted = startedOnce && !matchEnded;
        mpSetStatus(mpStarted ? txt('Oda açık. Kodu yazan arkadaşların doğrudan maça girer.')
          : txt('Oda açık. Kodu arkadaşlarına gönder, herkes gelince MAÇI BAŞLAT düğmesine bas.'));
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
          mpSetStatus(txt('Oda kodu buluşma sunucusunda dolu kaldı. Tekrar ODA AÇ dene.'), true);
          return;
        }
        if (!opened && !mpConnected && (e5.type === 'network' || e5.type === 'server-error' || e5.type === 'socket-error' || e5.type === 'socket-closed')) {
          mpSetStatus(txt('Buluşma sunucusu yanıt vermedi ({0}). İnternet bağlantını kontrol edip tekrar dene.', e5.type), true);
        }
      });
      mpPeer.on('disconnected', function () {
        if (retry) return;
        if (opened) { mpKeepRoom(peer); return; }
        if (!mpConnected) { mpCleanup(); mpSetStatus(txt('Buluşma sunucusuyla bağlantı koptu. Tekrar dene.'), true); }
      });
    };
    tryOpen();
  });
  mpApplyMpLocks(); mpRenderRoster();
}
function mpJoinRoom() {
  if (!requireProfile()) return;
  var raw = (mpRoomCodeEl ? mpRoomCodeEl.value : '').trim().toUpperCase().replace(/\s+/g, '');
  if (!raw) { mpSetStatus(txt('Önce oda kodunu yaz (örn. ABC123).'), true); return; }
  if (mpRole) mpCleanup();
  chatClear();
  mpJoinPassVal = '';
  mpRoomCode = raw; mpRoomBusy = 'join';
  var tryNo = ++mpRoomTry;
  mpSetStatus('');
  loadPeerJS(function (err) {
    if (tryNo !== mpRoomTry) return;            // bu arada vazgeçildi
    mpRoomBusy = '';
    if (err) { mpRoomCode = ''; mpSetStatus(txt('Buluşma sunucusuna ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.'), true); return; }
    mpRole = 'guest';
    mpName = userName;
    mpKicked = false;
    mpMatchEntered = false;
    mpAssignedTeam = null;
    mpRosterCache = [];
    mpSetStatus('');
    try { mpPeer = new Peer({ debug: 0 }); }
    catch (e6) { mpRole = null; mpRoomCode = ''; mpSetStatus(txt('Bağlantı başlatılamadı: {0}', e6.message), true); return; }
    var joined = false;
    mpPeer.on('open', function () {
      if (joined) return;                       // yeniden bağlanmayı comeback.js yürütür
      joined = true;
      try {
        mpGuestAttach(mpPeer.connect('d2arena-' + raw, { reliable: true }));
      } catch (e7) { mpSetStatus(txt('Bağlantı hatası: {0}', e7.message), true); }
    });
    mpPeer.on('error', function (e8) {
      if (mpWait && e8 && e8.type === 'peer-unavailable') { mpWait.tryAt = performance.now() + 200; return; }
      if (!mpConnected && e8 && e8.type === 'peer-unavailable') {
        mpCleanup();
        mpSetStatus(txt('Oda bulunamadı: "{0}". Kodu kontrol et; lobi sahibi odayı açık tutmalı.', raw), true);
      }
    });
    mpPeer.on('disconnected', function () {
      if (!mpConnected) { mpCleanup(); mpSetStatus(txt('Buluşma sunucusuyla bağlantı koptu. Tekrar dene.'), true); }
    });
  });
  mpApplyMpLocks(); mpRenderRoster();
}
